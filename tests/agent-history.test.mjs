import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentStore } from '../src/agents/store.ts';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
function fixture() {
  const saved = new Map();
  const history = {
    async save(id, items) { for (const item of items) saved.set(`${id}:${item.id}`, structuredClone(item)); },
    async get(id, ids) { return ids.flatMap(item => saved.has(`${id}:${item}`) ? [structuredClone(saved.get(`${id}:${item}`))] : []); },
    async page(id, before = Infinity) {
      const all = [...saved.values()].filter(item => item.historyOrder < before).sort((a,b) => a.historyOrder-b.historyOrder);
      const items = all.slice(-50);
      return { items, before: items[0]?.historyOrder ?? before, hasMore: all.length > 50 };
    },
  };
  const store = new AgentStore(); store.setHistory(history); store.create('a', 'codex');
  return { store, history, saved };
}
function fill(store, count = 350) {
  store.apply('a', Array.from({ length: count }, (_, index) => ({ type: 'message', itemId: `m${index}`, text: `Message ${index}` })));
}

test('completed history leaves RAM only after saving, and remains readable in bounded pages', async () => {
  const { store, saved } = fixture(); fill(store);
  assert.equal(store.get('a').items.length,350);
  await flush();
  assert.equal(store.get('a').items.length,200);
  assert.equal(saved.size,150);
  const page = await store.historyPage('a');
  assert.equal(page.items.length,50); assert.equal(page.hasMore,true);
  assert.equal(page.items[0].id,'m100'); assert.equal(page.items.at(-1).id,'m149');
  const older = await store.historyPage('a',page.before);
  assert.equal(older.items[0].id,'m50');
});

test('memory budget evicts large completed outputs but preserves running and pending cards', async () => {
  const { store, saved } = fixture();
  store.apply('a', [
    { type: 'textDelta', itemId: 'live', text: 'streaming' },
    { type: 'toolStarted', itemId: 'running', tool: 'command', title: 'build', path: null },
    { type: 'planProposal', requestId: 'pending', plan: 'Approve', path: null },
    ...Array.from({ length: 40 }, (_,index) => ({ type: 'toolCompleted', itemId:`tool${index}`, ok:true, output:'x'.repeat(256*1024) })),
  ]);
  await flush();
  const resident = store.get('a').items;
  assert.ok(JSON.stringify(resident).length*2 < 4*1024*1024);
  for (const id of ['live','running','pending']) assert.ok(resident.some(item => item.id === id));
  assert.ok(saved.size > 30);
});

test('failed archive writes keep every original item in memory', async () => {
  const { store, history } = fixture(); history.save = async () => { throw new Error('disk full'); };
  fill(store); await flush();
  assert.equal(store.get('a').items.length,350);
  assert.equal(store.get('a').historyArchived,undefined);
  assert.equal(store.get('a').historyError.key,'historySaveFailed');
});

test('an item updated during a save is saved again before eviction', async () => {
  const { store, history, saved } = fixture();
  const save = history.save;
  let release; const barrier = new Promise(resolve => { release = resolve; });
  let started; const writing = new Promise(resolve => { started = resolve; });
  let calls = 0;
  history.save = async (id, items) => { if (!calls++) { started(); await barrier; } await save(id,items); };
  fill(store); await writing;
  store.apply('a',[{ type:'message', itemId:'m0', text:'Updated while saving' }]);
  release(); await flush();
  assert.equal(saved.get('a:m0').text,'Updated while saving');
  assert.equal(store.get('a').items.length,200);
});

test('late updates hydrate archived items and preserve their original fields and order', async () => {
  const { store, saved } = fixture();
  store.apply('a',[
    { type:'toolStarted', itemId:'old', tool:'command', title:'Original command', path:'src/main.rs' },
    { type:'toolCompleted', itemId:'old', ok:true, output:'before' },
  ]);
  fill(store); await flush();
  assert.ok(saved.has('a:old'));
  await store.receive('a',[{ type:'toolCompleted', itemId:'old', ok:true, output:'after' }]);
  await flush();
  assert.equal(saved.get('a:old').title,'Original command');
  assert.equal(saved.get('a:old').output,'after');
  assert.equal(saved.get('a:old').historyOrder,1);
});

test('closing a conversation during archival never recreates it', async () => {
  const { store, history } = fixture();
  let release; const barrier = new Promise(resolve => { release = resolve; });
  history.save = async () => barrier;
  fill(store); await flush(); store.remove('a'); release(); await flush();
  assert.equal(store.get('a'),undefined);
});
