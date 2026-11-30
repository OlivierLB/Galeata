import { test, expect } from '@playwright/test';

for (const { locale, preferences, changes } of [
  { locale: 'es', preferences: 'Preferencias', changes: 'Cambios' },
  { locale: 'pt-BR', preferences: 'Preferências', changes: 'Alterações' },
  { locale: 'de', preferences: 'Einstellungen', changes: 'Änderungen' },
]) test(`${locale}: global language, Git override, persistence and another window`, async ({page,context}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await page.getByRole('button',{name:'Preferences',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.locator('#application-language option')).toHaveCount(5);
  await dialog.locator('#application-language').selectOption(locale);
  await expect(dialog.getByRole('heading',{name:preferences,exact:true})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang',locale);
  await expect(dialog.locator('.domain-language-settings')).not.toHaveAttribute('open');
  await dialog.locator('.domain-language-settings > summary').click();
  await dialog.locator('#language-git').selectOption('en');
  await page.keyboard.press('Escape');
  await page.locator('.activity-rail').getByRole('button',{name:'Git',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Changes',level:1,exact:true})).toBeVisible();
  const second=await context.newPage();await second.goto('/');
  await second.getByRole('button',{name:preferences,exact:true}).click();
  const other=second.getByRole('dialog');
  await expect(other.locator('#application-language')).toHaveValue(locale);
  await other.locator('.domain-language-settings > summary').click();
  await expect(other.locator('#language-git')).toHaveValue('en');
  await other.locator('#language-git').selectOption('inherit');
  await expect(page.getByRole('heading',{name:changes,level:1,exact:true})).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang',locale);
  await page.getByRole('button',{name:preferences,exact:true}).click();
  await page.getByRole('dialog').locator('#application-language').selectOption('en');
  await expect(page.getByRole('dialog').getByRole('heading',{name:'Preferences',exact:true})).toBeVisible();
});

test('German long labels fit all preferences, including expanded domains, on a narrow screen', async ({page}) => {
  await page.goto('/');await page.getByRole('button',{name:'Preferences',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await dialog.locator('#application-language').selectOption('de');
  await dialog.locator('.domain-language-settings > summary').click();
  const fits=()=>dialog.evaluate(element=>{
    const bounds=element.getBoundingClientRect();
    return element.scrollWidth<=element.clientWidth+1 && [...element.querySelectorAll<HTMLElement>('button,select,input,summary')]
      .filter(node=>node.getClientRects().length>0).every(node=>{
        const rect=node.getBoundingClientRect();
        // Editable values may scroll inside their field; labels and buttons must fit.
        return rect.left>=bounds.left && rect.right<=bounds.right+1 && (node instanceof HTMLInputElement || node.scrollWidth<=node.clientWidth+1);
      });
  });
  expect(await fits()).toBe(true);
  await dialog.screenshot({path:'/tmp/galeata-german-preferences.png'});
  for(const width of [600,360]) {
    await page.setViewportSize({width,height:800});expect(await fits()).toBe(true);
  }
  await dialog.getByRole('tab',{name:'Editor',exact:true}).click();
  for(const details of await dialog.locator('details').all()) await details.locator('summary').click();
  expect(await fits()).toBe(true);
  await dialog.screenshot({path:'/tmp/galeata-german-editor-narrow.png'});
});

test('German Git confirmations and agent controls remain usable with long labels', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('galeata:i18n',JSON.stringify({version:1,global:'de',overrides:{}})));
  await page.goto('/');
  await page.locator('.activity-rail').getByRole('button',{name:'Git',exact:true}).click();
  await page.getByRole('button',{name:'Branches und Synchronisierung',exact:true}).click();
  const manager=page.getByRole('dialog');
  await manager.getByRole('button',{name:'Zu feature/interface wechseln',exact:true}).click();
  await expect(manager.getByRole('heading',{name:'Zu feature/interface wechseln',exact:true})).toBeVisible();
  const fits=()=>manager.evaluate(element=>element.scrollWidth<=element.clientWidth+1);
  expect(await fits()).toBe(true);
  await page.setViewportSize({width:960,height:800});expect(await fits()).toBe(true);
  await manager.screenshot({path:'/tmp/galeata-german-git.png'});
  await page.keyboard.press('Escape');
  await page.locator('.activity-rail').getByRole('button',{name:'Agenten und Sitzungen',exact:true}).click();
  await page.getByRole('button',{name:'Neue Demo-Unterhaltung',exact:true}).click();
  const chat=page.locator('.agent-chat');
  await chat.getByRole('textbox',{name:'Nachricht an den Agenten',exact:true}).fill('Mein Entwurf bleibt erhalten.');
  const toolbar=chat.locator('.composer-tools');
  expect(await toolbar.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
  await page.screenshot({path:'/tmp/galeata-german-chat.png'});
  await page.getByRole('button',{name:'Einstellungen',exact:true}).click();
  await page.getByRole('dialog').locator('#application-language').selectOption('es');
  await page.keyboard.press('Escape');
  await expect(chat.locator('textarea').first()).toHaveValue('Mein Entwurf bleibt erhalten.');
});
