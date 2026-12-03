import { test, expect } from './fixtures.ts';
test('bounded failure signal and delivery remain usable in a narrow German view', async ({page}) => {
 await page.goto('/');
 await page.evaluate(async () => {
  const {saveLanguageSettings} = await import('/src/i18n/index.ts');
  saveLanguageSettings({version:1,global:'de',overrides:{}});
  const {agentStore} = await import('/src/agents/store.ts');
  agentStore.create('reliability-fixture','codex',true);
  agentStore.apply('reliability-fixture',[
   {type:'state',state:'idle'},
   ...Array.from({length:3},(_,i) => [
    {type:'toolStarted',itemId:String(i),tool:'command',title:'npm test',path:null},
    {type:'toolCompleted',itemId:String(i),ok:false,output:'fixture failure'},
   ]).flat(),
   {type:'message',itemId:'delivery',text:'Reported fixture result'},
  ]);
 });
 await page.getByRole('tab',{name:/Codex/}).click();
 await page.setViewportSize({width:700,height:900});
 const panel = page.locator('.task-reliability').last();
 await expect(panel.getByRole('status')).toContainText('Wiederholte Befehlsfehler');
 await panel.getByText('Lieferbericht',{exact:true}).click();
 const checks = panel.locator('details details');
 await expect(checks).toHaveCount(3);
 await checks.first().locator('summary').click();
 await expect(checks.first().locator('pre')).toHaveText('fixture failure');
 await expect(panel.getByText('Reported fixture result',{exact:true})).toHaveCount(0);
 await expect(page.getByText('Reported fixture result',{exact:true})).toBeVisible();
 await panel.getByRole('button',{name:'Ausblenden'}).click();
 await expect(panel.getByRole('status')).toHaveCount(0);
});
