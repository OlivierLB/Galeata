// Capture the browser preview with demo data only, never a user's desktop.
import { createServer } from 'vite';
import { chromium, expect } from '@playwright/test';
const server = await createServer({server:{host:'127.0.0.1',port:1431,strictPort:true}});
await server.listen();
let browser;
try {
 browser = await chromium.launch({headless:true});
 const page = await browser.newPage({viewport:{width:1440,height:950}});
 // A deterministic preview scenario, scoped to this disposable browser only.
 // Conversation IDs are generated at runtime, so provide the fixture for each
 // preview plan key without changing the application's normal preview state.
 await page.addInitScript(() => {
  const demoPlan = JSON.stringify({revision:1,objective:'Publish a multilingual website for Galeata',steps:[
   {id:'inspect',title:'Inspect the project and define the public content',status:'done',note:'Repository documentation reviewed',author:'Claude Code',updatedAt:Date.now()},
   {id:'website',title:'Build the website in five languages',status:'in_progress',note:'Connect the documentation, screenshots and release notes',author:'Claude Code',updatedAt:Date.now()},
   {id:'verify',title:'Check SEO, accessibility and internal links',status:'pending',note:'',author:'Claude Code',updatedAt:Date.now()},
   {id:'publish',title:'Publish automatically from GitHub',status:'pending',note:'',author:'Claude Code',updatedAt:Date.now()},
  ]});
  const getItem = Storage.prototype.getItem;
  Storage.prototype.getItem = function(key) {
   if(key.startsWith('galeata:preview-plan:')) return getItem.call(this,key) ?? demoPlan;
   return getItem.call(this,key);
  };
 });
 await page.goto('http://127.0.0.1:1431');
 await page.getByRole('button',{name:'New demo conversation',exact:true}).click();
 const composer = page.getByRole('textbox',{name:'Message to agent',exact:true});
 await composer.fill('Ready to build the public website? Reply exactly: ok');
 await composer.press('Enter');
 await expect(page.locator('.chat-assistant .chat-bubble').last()).toHaveText('ok');
 await expect(page.getByRole('button',{name:'Send',exact:true})).toBeDisabled();
 await expect(page.getByRole('button',{name:'Interrupt',exact:true})).toHaveCount(0);
 await composer.fill('Continue with the active task and keep the plan updated.');
 const plan = page.getByRole('complementary',{name:'Plan',exact:true});
 await expect(plan).toContainText('Build the website in five languages');
 await expect(plan).toContainText('Publish a multilingual website for Galeata');
 await expect(plan.getByText('In progress',{exact:true})).toBeVisible();
 await page.screenshot({path:'site/workspace.png'});
} finally { await browser?.close(); await server.close(); }
