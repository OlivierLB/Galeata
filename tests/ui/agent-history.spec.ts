import { test, expect } from './fixtures.ts';

test('archived history is paged without growing the DOM and pending requests stay available',async ({page}) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const {agentStore} = await import('/src/agents/store.ts');
    const saved = new Map<string,any>();
    agentStore.setHistory({
      async save(id:string,items:any[]) { for(const item of items) saved.set(item.id,structuredClone(item)); },
      async get(id:string,ids:string[]) { return ids.flatMap(item => saved.has(item) ? [saved.get(item)] : []); },
      async page(id:string,before = Infinity) {
        const all = [...saved.values()].filter(item => item.historyOrder < before).sort((a,b) => a.historyOrder-b.historyOrder);
        const items = all.slice(-50);
        return {items,before:items[0]?.historyOrder ?? before,hasMore:all.length>50};
      },
    });
    agentStore.create('history-fixture','codex',true);
    agentStore.apply('history-fixture',[
      {type:'state',state:'idle'},
      ...Array.from({length:350},(_,index) => ({type:'message' as const,itemId:`history-${index}`,text:`Archived message ${index}`})),
      {type:'question',requestId:'pending',questions:[{id:'choice',header:'Choice',question:'Pending choice remains available',options:[],multiSelect:false,allowOther:true}]},
    ]);
    await agentStore.historyIdle('history-fixture');
  });
  await page.getByRole('tab',{name:/Codex/}).click();
  await expect(page.getByText('Archived message 349',{exact:true})).toBeVisible();
  const messages = page.locator('.chat-item .markdown p');
  const expectedMessages = (start:number, end:number) => Array.from({length:end-start+1},(_,index) => `Archived message ${start+index}`);
  // Resident messages remain reachable through their own control. Archives must
  // not replay this tail or replace the 50-item archive budget with 100 items.
  await page.getByRole('button',{name:'Afficher 100 éléments précédents'}).click();
  await expect(messages).toHaveText(expectedMessages(151,349));
  await page.getByRole('button',{name:'Lire les messages archivés plus anciens'}).click();
  await expect(page.getByText('Archived message 150',{exact:true})).toBeVisible();
  await expect(messages).toHaveText(expectedMessages(101,150));
  await expect(page.locator('.question-card')).toContainText('Pending choice remains available');
  expect(await page.locator('.chat-item').count()).toBeLessThanOrEqual(51);
  await page.getByRole('button',{name:'Lire les messages archivés plus anciens'}).click();
  await expect(page.getByText('Archived message 100',{exact:true})).toBeVisible();
  await expect(messages).toHaveText(expectedMessages(51,100));
  expect(await page.locator('.chat-item').count()).toBeLessThanOrEqual(51);
  await page.getByRole('button',{name:'Lire les messages archivés plus anciens'}).click();
  await expect(messages).toHaveText(expectedMessages(1,50));
  expect(await page.locator('.chat-item').count()).toBeLessThanOrEqual(51);
  await page.getByRole('button',{name:'Lire les messages archivés plus anciens'}).click();
  await expect(messages).toHaveText(expectedMessages(0,0));
  await expect(page.getByRole('button',{name:'Lire les messages archivés plus anciens'})).toHaveCount(0);
  await expect(page.locator('.question-card')).toContainText('Pending choice remains available');
  await page.getByRole('button',{name:'Revenir aux messages récents'}).click();
  await expect(page.getByText('Archived message 349',{exact:true})).toBeVisible();
});
