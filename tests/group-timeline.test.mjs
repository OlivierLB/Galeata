import test from 'node:test';
import assert from 'node:assert/strict';
import { groupConversations, groupTimeline, participantNames } from '../src/agents/groupTimeline.ts';
import { GroupHistory } from '../src/agents/groupHistory.ts';
import { AgentStore } from '../src/agents/store.ts';
const item = (id, createdAt, text = id) => ({ id, kind: 'assistant', text, createdAt, historyOrder: createdAt });
const conversation = (id, items = [], workerParentId) => ({ id, provider: 'codex', items, workerParentId });
const delegation = (id, createdAt, replies) => ({ id, kind: 'tool', tool: 'agent', text: '', createdAt, completedAt: createdAt + 1, input: { action: 'wait', destinations: Object.keys(replies) }, output: JSON.stringify({ agents: Object.fromEntries(Object.entries(replies).map(([id, message]) => [id, {message}])) }) });
const report = (id, parentId, text, time) => ({ id: `${id}-${time}`, kind: 'activity', message: text, createdAt: time, data: { sessionId: id, parentId } });

test('merges principal, workers and nested workers chronologically, isolated by explicit ancestry', () => {
 const a = conversation('a', [item('same', 1), item('last', 7)]);
 const worker = conversation('w', [item('same', 3)], 'a');
 const nested = conversation('n', [item('nested', 4)], 'w');
 const other = conversation('other', [item('secret', 2)], 'b');
 const sources = groupConversations(a, [other, nested, worker]);
 const rows = groupTimeline(a, sources, [report('foreign', 'b', 'private', 5)]);
 assert.deepEqual(rows.map(row => row.id), ['a:same', 'w:same', 'n:nested', 'a:last']);
 assert.deepEqual(rows.map(row => row.speaker), ['a','w','n','a']);
 assert.equal(rows[1].item, worker.items[0]);
 assert.deepEqual(groupTimeline(a, [...sources].reverse(), []), groupTimeline(a, sources, []));
});

test('repeated waits and reports do not repeat authoritative worker replies', () => {
 const a = conversation('a', [delegation('wait1', 4, {w:'Result', child:'Other result'}), delegation('wait2', 6, {w:'Result', child:'Other result'})]);
 const w = {...conversation('w', [item('reply', 3, 'Result')], 'a'), missionId:'mission'};
 const rows = groupTimeline(a, [a,w], [report('mission', 'a', 'Result', 5), report('child', 'a', 'Other result', 8)]);
 assert.equal(rows.filter(row => (row.text ?? row.item?.text) === 'Result').length,1);
 assert.equal(rows.filter(row => row.text === 'Other result').length,1);
 assert.equal(new Set(rows.map(row => row.id)).size,rows.length);
});

test('instructions and replies are individual messages, with replies dated at completion', () => {
 const call = {...delegation('call', 1, {child:'Done'}), completedAt:10, input:{prompt:'Inspect', destinations:['child']}};
 const a = conversation('a', [call, item('middle',5)]);
 const rows = groupTimeline(a,[a],[]);
 assert.deepEqual(rows.filter(row => row.text).map(row => [row.speaker,row.text,row.createdAt]), [['a','Inspect',1],['child','Done',10]]);
 assert.equal(rows.filter(row => row.text === 'Inspect')[0].target,'child');
});

test('stream updates replace one row and preserve stable identity/order and untouched item references', () => {
 const store = new AgentStore(); store.create('a','codex'); store.create('w','codex',false,'mission','a');
 store.apply('a',[{type:'message',itemId:'first',text:'First'}]);
 store.apply('w',[{type:'textDelta',itemId:'reply',text:'Hel'}]);
 const before = groupTimeline(store.get('a'),groupConversations(store.get('a'),store.getAll()),[]);
 store.apply('w',[{type:'textDelta',itemId:'reply',text:'lo'},{type:'message',itemId:'reply',text:'Hello'}]);
 const after = groupTimeline(store.get('a'),groupConversations(store.get('a'),store.getAll()),[]);
 assert.deepEqual(after.map(row => row.id),before.map(row => row.id));
 assert.equal(after[0].item,before[0].item); assert.equal(after[1].item.text,'Hello');
 assert.equal(after[1].item.streaming,false);
});

test('names survive reloads, late participants and overflow without collisions', () => {
 const data = new Map(); const storage = { getItem:key=>data.get(key), setItem:(key,value)=>data.set(key,value) };
 const participants = Array.from({length:27},(_,i)=>({id:`child-${i}`}));
 const first = participantNames('scope',participants,storage);
 assert.deepEqual([...first.values()].slice(0,4),['Alpha','Beta','Gamma','Delta']);
 assert.equal(new Set(first.values()).size,27);
 const reloaded = participantNames('scope',[{id:'early'},{id:'named',name:'Ada'},...participants.reverse()],storage);
 for (const [id,name] of first) assert.equal(reloaded.get(id),name);
 assert.ok(reloaded.get('named'));
 assert.equal(participantNames('another',[{id:'new'}],storage).get('new'),'Alpha');
 assert.equal(participantNames('scope',[{id:'child-0',name:'Reviewer'}],storage).get('child-0'),'Alpha');
});

test('archive pages merge all owners without gaps or duplicates and keep bounded pages', async () => {
 const a = {...conversation('a',[item('a9',9),item('a11',11)]),historyArchived:true};
 const w = {...conversation('w',[item('w10',10)],'a'),historyArchived:true};
 const archive = {a:[item('a1',1),item('a3',3),item('a7',7)],w:[item('w2',2),item('w4',4),item('w8',8)]};
 const reader = new GroupHistory([a,w],async (id,before=Infinity) => {
   const all = archive[id].filter(item=>item.historyOrder<before); const items=all.slice(-2);
   return {items,before:items[0]?.historyOrder ?? before,hasMore:all.length>2};
 });
 const seen=[]; let more=true;
 while(more) {const page=await reader.next(2); const rows=groupTimeline(a,page.sources,[]); assert.ok(rows.length<=2); seen.unshift(...rows.map(row=>row.createdAt)); more=page.hasMore;}
 assert.deepEqual(seen,[1,2,3,4,7,8,9,10,11]);
 assert.equal(new Set(seen).size,seen.length);
});

test('history starts before the visible boundary and uses namespaced ties', async () => {
 const a=conversation('a',[item('one',1),item('two',2),item('three',3)]);
 const reader=new GroupHistory([a],async()=>{throw new Error('unexpected read');},{createdAt:3,order:3,id:'a:three'});
 assert.deepEqual((await reader.next()).sources[0].items.map(item=>item.id),['one','two']);
});


test('equal timestamp archive ties match the global namespaced order', async () => {
 const a=conversation('a',[item('z',1)]), z=conversation('z',[item('a',1)],'a');
 const reader=new GroupHistory([a,z],async()=>{throw new Error('unexpected read');});
 const newest=await reader.next(1), oldest=await reader.next(1);
 assert.equal(newest.sources.find(source=>source.items.length).id,'z');
 assert.equal(oldest.sources.find(source=>source.items.length).id,'a');
 assert.deepEqual(groupTimeline(a,[a,z],[]).map(row=>row.source),['a','z']);
});


test('live worker aliases retain attributed activity updates and unrelated sources are discarded', () => {
 const a=conversation('a'), worker={...conversation('w',[],'a'),sessionId:'session-w',missionId:'mission'};
 const other=conversation('foreign',[item('secret',1)],'another');
 const rows=groupTimeline(a,[a,worker,other],[report('session-w','a','Progress update',2)], [{id:'w'}]);
 assert.deepEqual(rows.map(row=>[row.speaker,row.text]),[['w','Progress update']]);
});
