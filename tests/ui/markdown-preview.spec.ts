import { test, expect } from './fixtures.ts';

test('Markdown preview follows edits without stealing focus and strips unsafe HTML', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: 'Fichiers', exact: true }).click();
  await page.getByRole('tab', { name: 'README.md', exact: true }).click();
  const preview = page.getByRole('region', { name: 'Aperçu Markdown' });
  await expect(preview).toBeVisible();
  const editor = page.locator('.editor-split .monaco-editor').first();
  await editor.click();
  await page.keyboard.press('Control+Home');
  await page.keyboard.insertText('# Live preview\n\n<script>alert(1)</script><img src=x onerror="alert(1)">\n');
  await expect(preview.getByRole('heading', { name: 'Live preview' })).toBeVisible();
  await expect(preview.locator('script, [onerror]')).toHaveCount(0);
  expect(await editor.evaluate(el => el.contains(document.activeElement))).toBe(true);
  const left = await editor.boundingBox();
  const right = await preview.boundingBox();
  expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x + 2);
});
