import { test, expect } from './fixtures.ts';

test('group messages are readable inline, stream in place and remain isolated after tab changes', async ({page}) => {
 await page.goto('/');
 await page.evaluate(async () => {
  const {agentStore} = await import('/src/agents/store.ts');
  agentStore.create('group-main','codex',true);
  agentStore.create('group-worker','codex',true,'group-mission','group-main');
  agentStore.create('group-other','codex',true);
  agentStore.create('other-worker','codex',true,'other-mission','group-other');
  agentStore.apply('group-main',[
   {type:'state',state:'idle'},
   {type:'message',itemId:'principal',text:'Principal group message'},
   {type:'toolStarted',itemId:'spawn',tool:'agent',title:'spawn_agent',path:null},
   {type:'toolInput',itemId:'spawn',input:{prompt:'Inspect the module',name:'Ada'}},
   {type:'toolCompleted',itemId:'spawn',ok:true,output:JSON.stringify({agent_id:'ada'})},
   {type:'toolStarted',itemId:'wait',tool:'agent',title:'wait',path:null},
   {type:'toolCompleted',itemId:'wait',ok:true,output:JSON.stringify({agents:{ada:{status:'completed',message:'Inline Ada response'}}})},
  ]);
  agentStore.apply('group-worker',[{type:'textDelta',itemId:'live',text:'Streaming worker'}]);
  agentStore.apply('other-worker',[{type:'message',itemId:'secret',text:'Other conversation secret'}]);
 });
 await page.getByRole('tab',{name:/Codex 1/}).click();
 const chat=page.locator('.agent-panes > .agent-chat');
 await expect(chat.locator('[data-speaker="principal"]').filter({hasText:'Principal group message'})).toBeVisible();
 await expect(chat.locator('[data-speaker="Agent Alpha"]').filter({hasText:'Inline Ada response'})).toBeVisible();
 await expect(chat.getByText('Inspect the module',{exact:true})).toBeVisible();
 const worker=chat.locator('.group-entry').filter({hasText:'Streaming worker'});
 await expect(worker).toHaveAttribute('data-speaker','Agent Beta');
 await expect(chat.getByText('Other conversation secret',{exact:true})).toHaveCount(0);
 await page.evaluate(async()=>{
  const {agentStore}=await import('/src/agents/store.ts');
  agentStore.apply('group-worker',[{type:'textDelta',itemId:'live',text:' completed'},{type:'message',itemId:'live',text:'Streaming worker completed'}]);
 });
 await expect(chat.getByText('Streaming worker completed',{exact:true})).toHaveCount(1);
 await page.getByRole('tab',{name:/Codex 2/}).click();
 await expect(chat.getByText('Other conversation secret',{exact:true})).toBeVisible();
 await expect(chat.getByText('Inline Ada response',{exact:true})).toHaveCount(0);
 await page.getByRole('tab',{name:/Codex 1/}).click();
 await page.setViewportSize({width:700,height:900});
 await page.evaluate(async()=>{const {saveLanguageSettings}=await import('/src/i18n/index.ts');saveLanguageSettings({version:1,global:'de',overrides:{}});});
 await expect(chat.locator('[data-speaker="Agent Beta"]').filter({hasText:'Streaming worker completed'})).toBeVisible();
 await expect(chat.locator('.group-speaker').filter({hasText:'Missionsausführer'})).toBeVisible();
 await expect(page.getByRole('dialog')).toHaveCount(0);
});


test('loads bounded worker history in the global conversation and restores recent streaming', async ({page}) => {
 await page.goto('/');
 await page.evaluate(async () => {
  const {agentStore}=await import('/src/agents/store.ts');
  const saved=new Map<string, Map<string, unknown>>();
  agentStore.setHistory({
   async save(id,items) { const owner=saved.get(id) ?? new Map(); for(const item of items) owner.set(item.id,structuredClone(item)); saved.set(id,owner); },
   async get(id,ids) {return ids.flatMap(item=>saved.get(id)?.has(item)?[saved.get(id)!.get(item) as never]:[]);},
   async page(id,before=Infinity) {const all=[...(saved.get(id)?.values() ?? [])] as {historyOrder:number}[]; const older=all.filter(item=>item.historyOrder<before).sort((a,b)=>a.historyOrder-b.historyOrder);const items=older.slice(-50);return {items:items as never[],before:items[0]?.historyOrder ?? before,hasMore:older.length>50};},
  });
  agentStore.create('history-parent','codex',true);
  agentStore.create('history-worker','codex',true,'history-mission','history-parent');
  agentStore.apply('history-parent',[{type:'message',itemId:'first',text:'Parent history fixture'}]);
  agentStore.apply('history-worker',Array.from({length:260},(_,i)=>({type:'message' as const,itemId:`worker-${i}`,text:`Worker archive entry ${i}`})));
  await new Promise(resolve=>setTimeout(resolve,30));
 });
 await page.getByRole('tab',{name:/Codex/}).click();
 const chat=page.locator('.agent-panes > .agent-chat');
 await expect(chat.getByText('Worker archive entry 259',{exact:true})).toBeVisible();
 await chat.getByRole('button',{name:'Lire les messages archivés plus anciens',exact:true}).click();
 await expect(chat.getByText('Worker archive entry 159',{exact:true})).toBeVisible();
 await expect(chat.getByText('Worker archive entry 259',{exact:true})).toHaveCount(0);
 await chat.getByRole('button',{name:'Lire les messages archivés plus anciens',exact:true}).click();
 await expect(chat.getByText('Worker archive entry 59',{exact:true})).toBeVisible();
 await expect(chat.getByText('Worker archive entry 59',{exact:true})).toHaveCount(1);
 await chat.getByRole('button',{name:'Revenir aux messages récents',exact:true}).click();
 await page.evaluate(async()=>{const {agentStore}=await import('/src/agents/store.ts');agentStore.apply('history-worker',[{type:'message',itemId:'new-live',text:'Worker after archive'}]);});
 await expect(chat.getByText('Worker after archive',{exact:true})).toBeVisible();
});
