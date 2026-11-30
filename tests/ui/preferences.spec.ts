import { expect, test } from './fixtures.ts';

test('preferences are a modal over the current view with only settings', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: 'Fichiers', exact: true }).click();
  const files = page.getByRole('region', { name: 'Fichiers du projet' });
  await expect(files.getByRole('tab', { name: 'README.md', exact: true })).toBeVisible();
  const trigger = page.getByRole('button', { name: 'Préférences', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Préférences', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveJSProperty('open', true);
  expect(await dialog.evaluate(element => element.matches(':modal'))).toBe(true);
  await expect(dialog.getByRole('radiogroup')).toHaveCount(2);
  await expect(dialog).not.toContainText('MCP interne');
  await expect(dialog).not.toContainText('Raccourcis');
  await expect(dialog).not.toContainText('Un espace local');
  await expect(dialog.getByRole('button', { name: /le plan/ })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Fermer les préférences' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(files.getByRole('tab', { name: 'README.md', exact: true })).toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole('button', { name: 'Fermer les préférences' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(files).toBeVisible();
});

test('preferences retain appearance and default agent settings', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Préférences', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Préférences', exact: true });
  const agents = dialog.getByRole('radiogroup', { name: 'Agent par défaut' });
  await agents.getByRole('radio', { name: 'Codex', exact: true }).click();
  await expect(agents.getByRole('radio', { name: 'Codex', exact: true })).toHaveAttribute('aria-checked', 'true');
  await dialog.getByRole('radio', { name: 'Charbon', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await trigger.click();
  await expect(dialog.getByRole('radio', { name: 'Charbon', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(agents.getByRole('radio', { name: 'Codex', exact: true })).toHaveAttribute('aria-checked', 'true');
  await agents.getByRole('radio', { name: 'Claude Code', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await trigger.click();
  await expect(agents.getByRole('radio', { name: 'Claude Code', exact: true })).toHaveAttribute('aria-checked', 'true');
});


test('all preferences follow shared sizing tokens and fit narrow windows', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Préférences', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const style = (selector: string, property: string) => dialog.locator(selector).first().evaluate((element, property) => getComputedStyle(element).getPropertyValue(property), property);
  expect(await style('h2', 'font-size')).toBe('15px');
  expect(await style('h3', 'font-size')).toBe('13px');
  expect(await style('#application-language', 'font-size')).toBe('12px');
  expect(await style('#application-language', 'height')).toBe('32px');
  expect(await style('.segmented button', 'min-height')).toBe('28px');
  await dialog.screenshot({ path: '/tmp/galeata-preferences-general.png' });
  await page.evaluate(() => {
    const root = document.documentElement.style;
    for (const [key, value] of Object.entries({
      '--font-size-body': '14px', '--font-size-compact': '12px', '--font-size-heading': '18px',
      '--control-height': '38px', '--control-height-compact': '34px', '--radius-control': '9px',
      '--space-xl': '22px', '--size-15': '18px',
    })) root.setProperty(key, value);
  });
  expect(await style('h2', 'font-size')).toBe('18px');
  expect(await style('#application-language', 'font-size')).toBe('14px');
  expect(await style('#application-language', 'height')).toBe('38px');
  expect(await style('#application-language', 'border-radius')).toBe('9px');
  expect(await style('.segmented button', 'min-height')).toBe('34px');
  expect(await style('.small-copy', 'font-size')).toBe('12px');
  expect(await style('.preference-section', 'padding-top')).toBe('22px');
  expect(await style('.preference-toggle input', 'width')).toBe('18px');
  await dialog.getByRole('tab', { name: 'Éditeur', exact: true }).click();
  expect(await style('.editor-preference-field input', 'font-size')).toBe('14px');
  expect(await style('.editor-preference-field input', 'height')).toBe('38px');
  expect(await style('.preference-toggle small', 'font-size')).toBe('12px');
  await dialog.screenshot({ path: '/tmp/galeata-preferences-editor.png' });
  await page.setViewportSize({ width: 360, height: 640 });
  const fits = () => dialog.evaluate(element => element.scrollWidth <= element.clientWidth);
  expect(await fits()).toBe(true);
  await dialog.getByRole('tab', { name: 'Général', exact: true }).click();
  await dialog.locator('.domain-language-settings > summary').click();
  for (const language of ['en', 'fr']) {
    await dialog.locator('#application-language').selectOption(language);
    expect(await fits()).toBe(true);
    for (const control of await dialog.locator('select').all()) {
      const box = await control.boundingBox(), bounds = await dialog.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(bounds!.x);
      expect(box!.x + box!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width);
    }
  }
});
