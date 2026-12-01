import { expect, test, type Locator, type Page } from './fixtures.ts';

async function clickOutside(page: Page, dialog: Locator) {
  const box = (await dialog.boundingBox())!;
  await page.mouse.click(box.x > 5 ? box.x - 3 : box.x + box.width + 3, box.y + box.height / 2);
}

test('preferences, quick branches, Git manager and forms close on backdrop clicks', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Préférences', exact: true }).click();
  const preferences = page.getByRole('dialog', { name: 'Préférences', exact: true });
  await preferences.getByRole('heading', { name: 'Préférences', exact: true }).click();
  await expect(preferences).toBeVisible();
  await clickOutside(page, preferences);
  await expect(preferences).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Préférences', exact: true })).toBeFocused();

  await page.locator('footer').getByRole('button').first().click();
  const picker = page.locator('.branch-picker');
  await expect(picker).toBeVisible();
  await clickOutside(page, picker);
  await expect(picker).not.toBeVisible();

  await page.getByRole('button', { name: 'Git', exact: true }).click();
  await page.getByRole('button', { name: 'Branches et synchronisation', exact: true }).click();
  const manager = page.locator('.git-manager');
  await expect(manager).toBeVisible();
  await clickOutside(page, manager);
  await expect(manager).not.toBeVisible();

  await page.getByRole('button', { name: 'Créer un worktree', exact: true }).click();
  const form = page.getByRole('dialog');
  await expect(form).toBeVisible();
  await form.getByRole('textbox').first().fill('feature/draft');
  await expect(form).toBeVisible();
  await clickOutside(page, form);
  await expect(form).not.toBeVisible();
});

test('dialog padding and dragging from inside to outside do not dismiss it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Préférences', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const box = (await dialog.boundingBox())!;
  await page.mouse.click(box.x + 3, box.y + 3);
  await expect(dialog).toBeVisible();
  await page.mouse.move(box.x + 30, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x - 3, box.y + 30);
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await clickOutside(page, dialog);
  await expect(dialog).not.toBeVisible();
});

// Exercise the real preview component with an intentionally pending application.
test('edit preview closes outside but remains open while applying changes', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const react = await import('/node_modules/.vite/deps/react.js');
    const client = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { default: EditPreview } = await import('/src/components/EditPreview.tsx');
    const React = react.default ?? react;
    const container = document.createElement('div'); document.body.append(container);
    const root = (client.createRoot ?? client.default.createRoot)(container);
    const fixture = window as any;
    fixture.showPreview = () => root.render(React.createElement(EditPreview, {
      key: Math.random(), title: 'Preview fixture', files: [{ path: 'example.ts', before: 'old', after: 'new' }],
      onClose: () => root.render(null),
      onApply: () => new Promise<void>(resolve => { fixture.finishApplying = resolve; }),
    }));
    fixture.showPreview();
  });
  const preview = page.getByRole('dialog', { name: 'Preview fixture', exact: true });
  await expect(preview).toBeVisible();
  await clickOutside(page, preview);
  await expect(preview).not.toBeVisible();
  await page.evaluate(() => (window as any).showPreview());
  await preview.getByRole('button', { name: 'Appliquer les changements', exact: true }).click();
  await clickOutside(page, preview);
  await expect(preview).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(preview).toBeVisible();
  await page.evaluate(() => (window as any).finishApplying());
  await expect(preview).not.toBeVisible();
});

test('dismissing a nested dialog preserves its parent and its close guard', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const react = await import('/node_modules/.vite/deps/react.js');
    const client = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { default: ModalDialog } = await import('/src/components/ModalDialog.tsx');
    const React = react.default ?? react;
    const container = document.createElement('div'); document.body.append(container);
    const root = (client.createRoot ?? client.default.createRoot)(container);
    function Fixture() {
      const [child, setChild] = React.useState(false);
      const [guard, setGuard] = React.useState(false);
      const [open, setOpen] = React.useState(true);
      return open ? React.createElement(ModalDialog, { title: 'Parent fixture', closeLabel: 'Close parent', onClose: () => setOpen(false) },
        React.createElement('button', { onClick: () => setChild(true) }, 'Open child'),
        child ? React.createElement(ModalDialog, { title: 'Child fixture', closeLabel: 'Close child', onClose: () => setGuard(true) },
          guard ? React.createElement('button', { onClick: () => setChild(false) }, 'Discard draft') : 'Draft contents') : null) : null;
    }
    root.render(React.createElement(Fixture));
  });
  const parent = page.getByRole('dialog', { name: 'Parent fixture', exact: true });
  await parent.getByRole('button', { name: 'Open child' }).click();
  const child = page.getByRole('dialog', { name: 'Child fixture', exact: true });
  await expect(child).toBeVisible();
  await clickOutside(page, child);
  await expect(child.getByRole('button', { name: 'Discard draft' })).toBeVisible();
  await expect(parent).toBeVisible();
  await child.getByRole('button', { name: 'Discard draft' }).click();
  await expect(child).not.toBeVisible();
  await expect(parent).toBeVisible();
  await expect(parent.getByRole('button', { name: 'Open child' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(parent).not.toBeVisible();
});
