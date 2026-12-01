import { test, expect } from '@playwright/test';

for (const [locale, title] of [['en','Resources'],['fr','Ressources'],['es','Recursos'],['pt-BR','Recursos'],['de','Ressourcen']]) {
  test(`resource monitor opens and closes in ${locale}`, async ({ page }) => {
    await page.addInitScript(locale => localStorage.setItem('galeata:i18n',JSON.stringify({ version:1, global:locale, overrides:{} })),locale);
    await page.goto('/');
    const trigger = page.locator('.statusbar').getByRole('button',{name:title,exact:true});
    await trigger.click();
    const dialog = page.getByRole('dialog',{name:title,exact:true});
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('select')).toHaveCount(0); // Preview never invents measurements.
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test('native resource contract, rendering choice and narrow German layout',async ({page},testInfo) => {
  await page.addInitScript(() => {
    const fixture = window as any;
    fixture.resourceSamples = 0;
    fixture.renderMode = 'auto';
    fixture.__TAURI_INTERNALS__ = {
      invoke: async (command:string,args:any) => {
        if (command !== 'request') return null;
        if (args.method === 'resources.snapshot') {
          fixture.resourceSamples++;
          return { rssBytes:192*1024*1024, cpuPercent:12.5, processCount:2, partial:false,
            gpuVramBytes:null,gpuEnginePercent:null,
            processes:[{pid:42,name:'galeata',rssBytes:80*1024*1024,cpuPercent:2.5},{pid:43,name:'WebKitWebProcess',rssBytes:112*1024*1024,cpuPercent:10}] };
        }
        if (args.method === 'resources.rendering') {
          fixture.renderMode = args.args.mode ?? fixture.renderMode;
          return { mode:fixture.renderMode, softwareActive:false, restartRequired:fixture.renderMode==='software' };
        }
        throw new Error(`Unexpected ${args.method}`);
      },
    };
  });
  await page.goto('/');
  await page.evaluate(async () => {
    const react = await import('/node_modules/.vite/deps/react.js');
    const client = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { default: ResourcesPanel } = await import('/src/components/ResourcesPanel.tsx');
    const { setActiveWorkspace } = await import('/src/api.ts');
    const { saveLanguageSettings } = await import('/src/i18n/index.ts');
    saveLanguageSettings({version:1,global:'de',overrides:{}});
    setActiveWorkspace({id:'fixture',name:'Fixture',root:'/fixture'});
    const container = document.createElement('div');document.body.append(container);
    const createRoot = client.createRoot ?? client.default.createRoot;
    const root = createRoot(container);
    root.render((react.createElement ?? react.default.createElement)(ResourcesPanel,{onClose:() => root.unmount()}));
  });
  const dialog = page.getByRole('dialog',{name:'Ressourcen',exact:true});
  await expect(dialog.getByText('192 MiB',{exact:true})).toBeVisible();
  await expect(dialog.getByText('Nicht verfügbar',{exact:true})).toHaveCount(2);
  await dialog.getByRole('combobox').selectOption('software');
  await expect(dialog).toContainText('Starten Sie Galeata neu');
  await expect.poll(() => page.evaluate(() => (window as any).renderMode)).toBe('software');
  await dialog.locator('summary').click();
  await expect(dialog.getByRole('cell',{name:'WebKitWebProcess',exact:true})).toBeVisible();
  await page.setViewportSize({width:420,height:800});
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth+1)).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).resourceSamples)).toBeGreaterThan(1);
  await page.screenshot({path:testInfo.outputPath('resources-de.png')});
  await dialog.getByRole('button',{name:'Ressourcenanzeige schließen'}).click();
  const samples = await page.evaluate(() => (window as any).resourceSamples);
  await page.waitForTimeout(2200);
  expect(await page.evaluate(() => (window as any).resourceSamples)).toBe(samples);
});
