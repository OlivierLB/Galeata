import { test, expect } from '@playwright/test';

async function openPreferences(page: import('@playwright/test').Page, domains = false) {
  await page.getByRole('button', {name: /^(Preferences|Préférences)$/}).click();
  if (domains) await page.locator('.domain-language-settings > summary').click();
  return page.getByRole('dialog');
}
test('English is the first-run default even in a French browser', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'language', { value: 'fr-FR' }));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.getByRole('button',{name:'Preferences',exact:true})).toBeVisible();
  await expect(page).toHaveTitle('Galeata — your development workspace');
  const preferences=await openPreferences(page);
  await expect(preferences.locator('#application-language')).toHaveValue('en');
  await expect(preferences.locator('select[id^="language-"]')).toHaveCount(10);
  await expect(preferences.locator('#language-git')).not.toBeVisible();
  await preferences.locator('.domain-language-settings > summary').click();
  await expect(preferences.locator('#language-git')).toBeVisible();
});
test('global French with English Git, immediate updates, persistence and resetting inheritance', async ({ page }) => {
  await page.goto('/');
  let preferences=await openPreferences(page, true);
  await preferences.locator('#application-language').selectOption('fr');
  await preferences.locator('#language-git').selectOption('en');
  await expect(preferences.getByRole('heading',{name:'Préférences',exact:true})).toBeVisible();
  await preferences.getByRole('button',{name:'Fermer les préférences'}).click();
  await page.locator('.activity-rail').getByRole('button',{name:'Git',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Changes',exact:true,level:1})).toBeVisible();
  await expect(page.locator('.commit-input')).toHaveAttribute('aria-label','Commit message');
  await expect(page.getByRole('button',{name:'Branches and synchronization'})).toBeVisible();
  await expect(page.locator('.git-overview')).toHaveAttribute('lang','en');
  await expect(page.getByRole('button',{name:'Préférences',exact:true})).toBeVisible();
  await page.reload();
  preferences=await openPreferences(page, true);
  await expect(preferences.locator('#application-language')).toHaveValue('fr');
  await expect(preferences.locator('#language-git')).toHaveValue('en');
  await preferences.getByRole('button',{name:'Utiliser la langue globale partout'}).click();
  await expect(preferences.locator('#language-git')).toHaveValue('inherit');
  await preferences.getByRole('button',{name:'Fermer les préférences'}).click();
  await page.locator('.activity-rail').getByRole('button',{name:'Git',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Changements',exact:true,level:1})).toBeVisible();
});
test('English global with French Git survives window synchronization without losing an open confirmation', async ({ page, context }) => {
  await page.goto('/');
  await page.locator('.activity-rail').getByRole('button',{name:'Git',exact:true}).click();
  await page.getByRole('button',{name:'Branches and synchronization'}).click();
  const manager=page.getByRole('dialog');
  await manager.getByRole('button',{name:'Switch to feature/interface',exact:true}).click();
  const second=await context.newPage();await second.goto('/');
  const preferences=await openPreferences(second, true);await preferences.locator('#language-git').selectOption('fr');
  await expect(manager.getByRole('heading',{name:'Passer sur feature/interface'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Preferences',exact:true})).toBeVisible();
  await manager.getByRole('button',{name:'Retour',exact:true}).click();
  await manager.locator('#new-git-branch').fill('feature/my-draft');
  await preferences.locator('#application-language').selectOption('fr');
  await preferences.locator('#language-git').selectOption('en');
  await expect(manager.locator('#new-git-branch')).toHaveValue('feature/my-draft');
  await expect(manager.getByRole('heading',{name:'Local branches',exact:true})).toBeVisible();
});
test('editor content and conversation draft survive global language changes', async ({ page, context }) => {
  await page.goto('/');
  await page.locator('.activity-rail').getByRole('button',{name:'Files',exact:true}).click();
  await page.getByRole('treeitem',{name:/App.tsx/}).click();
  await expect(page.locator('.monaco-editor').first()).toBeVisible();
  const input=page.locator('.monaco-editor textarea.inputarea').first();
  await input.focus();await page.keyboard.press('Control+a');await page.keyboard.insertText('const preserved = "content utilisateur";');
  const second=await context.newPage();await second.goto('/');const preferences=await openPreferences(second);
  await preferences.locator('#application-language').selectOption('fr');
  await expect(page.locator('html')).toHaveAttribute('lang','fr');
  await expect(page.locator('.view-lines').first()).toContainText('const preserved = "content utilisateur";');
});
