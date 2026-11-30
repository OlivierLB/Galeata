import { test, expect } from '@playwright/test';

test('a conversation draft and its input survive language changes from another window', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'New demo conversation', exact: true }).click();
  const input = page.locator('.agent-chat textarea').first();
  await input.fill('Brouillon utilisateur / user draft');
  const original = await input.elementHandle();
  const second = await context.newPage();
  await second.goto('/');
  await second.getByRole('button', { name: 'Preferences', exact: true }).click();
  const preferences = second.getByRole('dialog');
  await preferences.locator('#application-language').selectOption('fr');
  await expect(page.getByRole('textbox', { name: 'Message à l’agent', exact: true })).toHaveValue('Brouillon utilisateur / user draft');
  expect(await input.evaluate((node, previous) => node === previous, original)).toBe(true);
  await preferences.locator('.domain-language-settings > summary').click();
  await preferences.locator('#language-agents').selectOption('en');
  await expect(page.getByRole('textbox', { name: 'Message to agent', exact: true })).toHaveValue('Brouillon utilisateur / user draft');
  await expect(page.getByRole('button', { name: 'Préférences', exact: true })).toBeVisible();
});
