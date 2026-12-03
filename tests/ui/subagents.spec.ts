import { test, expect } from './fixtures.ts';

test('composer opens conversation-scoped subagent tabs with complete prompts and live states', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('complementary', { name: 'Plan', exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const { agentStore } = await import('/src/agents/store.ts');
    agentStore.create('parent-a', 'codex', true);
    agentStore.create('parent-b', 'codex', true);
    agentStore.apply('parent-a', [
      { type: 'toolInput', itemId: 'spawn-a', input: { action: 'spawn_agent', prompt: 'Mission A complète : analyser les permissions et vérifier les règles.', destinations: ['child-a'] } },
      { type: 'toolStarted', itemId: 'spawn-a', tool: 'agent', title: 'spawn_agent', path: null },
      { type: 'toolCompleted', itemId: 'spawn-a', ok: true, output: JSON.stringify({ agents: { 'child-a': { status: 'running' } } }) },
      { type: 'toolInput', itemId: 'spawn-c', input: { action: 'spawn_agent', prompt: 'Mission C : tester les commandes.', destinations: ['child-c'] } },
      { type: 'toolStarted', itemId: 'spawn-c', tool: 'agent', title: 'spawn_agent', path: null },
      { type: 'toolCompleted', itemId: 'spawn-c', ok: true, output: JSON.stringify({ agents: { 'child-c': { status: 'running' } } }) },
    ]);
    agentStore.apply('parent-b', [
      { type: 'toolInput', itemId: 'spawn-b', input: { action: 'spawn_agent', prompt: 'Mission B secrète.', destinations: ['child-b'] } },
      { type: 'toolStarted', itemId: 'spawn-b', tool: 'agent', title: 'spawn_agent', path: null },
      { type: 'toolCompleted', itemId: 'spawn-b', ok: true, output: JSON.stringify({ agents: { 'child-b': { status: 'running' } } }) },
    ]);
  });
  await page.getByRole('tab', { name: 'Codex 1', exact: true }).click();
  await expect(page.locator('.agent-monitor')).toHaveCount(0);
  await expect(page.getByText('Entrée pour envoyer · Tab pour mettre en file', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /Sous-agents 2.*En cours : 2/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Sous-agents de cette conversation' });
  await expect(dialog.getByRole('tab')).toHaveCount(2);
  await expect(dialog.getByRole('tab', { name: /^Agent Alpha En cours/ })).toBeVisible();
  await expect(dialog.getByRole('tabpanel').locator('pre').first()).toHaveText('Mission A complète : analyser les permissions et vérifier les règles.');
  await expect(dialog.getByRole('tabpanel').locator('.subagent-id')).toHaveText('child-a');
  await expect(dialog).not.toContainText('Mission B secrète');
  await dialog.getByRole('tab', { name: /^Agent Beta En cours/ }).click();
  await expect(dialog.getByRole('tabpanel').locator('pre').first()).toHaveText('Mission C : tester les commandes.');
  await expect(dialog.getByRole('tabpanel').locator('.subagent-id')).toHaveText('child-c');
  await page.evaluate(async () => {
    const { agentStore } = await import('/src/agents/store.ts');
    agentStore.apply('parent-a', [
      { type: 'toolStarted', itemId: 'wait-c', tool: 'agent', title: 'wait', path: null },
      { type: 'toolCompleted', itemId: 'wait-c', ok: true, output: JSON.stringify({ agents: { 'child-c': { status: 'completed', message: 'Tests réussis' } } }) },
    ]);
  });
  await expect(dialog.getByRole('tab')).toHaveCount(2);
  await expect(dialog.getByRole('checkbox')).toHaveCount(0);
  await expect(dialog.getByRole('tabpanel')).toContainText('Tests réussis');
  await dialog.getByRole('button', { name: 'En cours 1', exact: true }).click();
  await expect(dialog.getByRole('tab')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Terminés 1', exact: true }).click();
  await expect(dialog.getByRole('tab')).toHaveCount(1);
  await dialog.getByRole('tab', { name: /^Agent Beta Terminé/ }).click();
  await expect(dialog.getByRole('tabpanel')).toContainText('Tests réussis');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  const chat = page.locator('.agent-panes > .agent-chat');
  const reply = chat.locator('.group-entry[data-speaker="Agent Beta"]').filter({ hasText: 'Tests réussis' });
  await expect(reply).toHaveCount(1);
  await expect(reply.locator('.group-speaker')).toContainText('Agent Beta');
  await expect(reply.locator('.markdown')).toContainText('Tests réussis');
  await expect(chat.locator('[data-speaker="principal"] .group-speaker strong')).toHaveCount(0);
  await page.locator('.agent-view-toggle').click();
  await expect(reply).toBeVisible();
  await expect(reply).toContainText('Tests réussis');
  await page.getByRole('tab', { name: 'Codex 2', exact: true }).click();
  await page.getByRole('button', { name: /Sous-agents 1.*En cours : 1/ }).click();
  await expect(page.getByRole('dialog').getByRole('tab')).toHaveCount(1);
  await expect(page.getByRole('dialog').getByRole('tab', { name: /^Agent Alpha En cours/ })).toBeVisible();
  await expect(page.getByRole('tabpanel').locator('pre').first()).toHaveText('Mission B secrète.');
  await expect(page.getByRole('tabpanel').locator('.subagent-id')).toHaveText('child-b');
  await expect(chat.getByText('Tests réussis', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('subagents-desktop.png') });
  await page.evaluate(async () => {
    const { saveLanguageSettings } = await import('/src/i18n/settings.ts');
    saveLanguageSettings({ version: 1, global: 'de', overrides: {} });
  });
  await page.setViewportSize({ width: 640, height: 900 });
  const germanDialog = page.getByRole('dialog');
  await expect(germanDialog.getByRole('button', { name: 'Abgeschlossen 0', exact: true })).toBeVisible();
  await germanDialog.getByRole('button', { name: 'Abgeschlossen 0', exact: true }).click();
  await expect(germanDialog).toContainText('Keine abgeschlossenen Subagenten.');
  await germanDialog.getByRole('button', { name: 'Alle 1', exact: true }).click();
  await expect(germanDialog.getByRole('tabpanel')).toContainText('Wird ausgeführt');
  await expect(germanDialog).toHaveJSProperty('scrollWidth', await germanDialog.evaluate(element => element.clientWidth));
  await page.screenshot({ path: testInfo.outputPath('subagents-german-narrow.png') });
});
