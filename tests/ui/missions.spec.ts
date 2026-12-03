import { test, expect } from './fixtures';
for (const locale of ['en', 'fr', 'es', 'pt-BR', 'de']) {
  test(`agents remain the only entry for isolated work: ${locale}`, async ({ page }) => {
    await page.addInitScript(locale => localStorage.setItem('galeata:i18n', JSON.stringify({ version: 1, global: locale, overrides: {} })), locale);
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto('/');
    await expect(page.locator('.agent-home')).toBeVisible();
    await expect(page.locator('.activity-rail button').filter({ has: page.locator('[data-icon="checklist"]') })).toHaveCount(0);
    await expect(page.locator('.mission-form')).toHaveCount(0);
    expect(await page.locator('.central-workspace').evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  });
}

test('a normal message creates isolated work in the same conversation and routes executor approvals', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('galeata:i18n', JSON.stringify({ version: 1, global: 'en', overrides: {} }));
    const fixture = window as any;
    const callbacks = new Map<number, Function>();
    const listeners = new Map<number, { event: string; handler: number }>();
    let next = 0;
    let mission: any = null;
    const emit = (event: string, payload: any) => { for (const [id, listener] of listeners) if (listener.event === event) callbacks.get(listener.handler)?.({ event, id, payload }); };
    const root = (events: any[]) => emit('agent:events', { agentId: 'parent', events });
    const child = (events: any[]) => emit('mission:worker', { parentId: 'parent', agentId: 'executor', missionId: 'automatic', provider: 'codex', events });
    const changed = () => emit('mission:changed', { conversationId: 'parent' });
    fixture.integrate = () => { mission.status = 'cleaned'; mission.proposed = false; mission.runtime.summary = 'Automatically integrated'; changed(); };
    fixture.sentTo = [];
    fixture.sentInputs = [];
    fixture.stage = (stage: string) => {
      mission.runtime = { busy: stage === 'working', awaiting: stage === 'waiting' };
      mission.alive = stage !== 'done';
      child(stage === 'done' ? [{ type: 'turnCompleted', status: 'completed', error: null }, { type: 'exited', code: 0, stderr: null }] : [{ type: 'state', state: stage === 'waiting' ? 'waitingApproval' : 'working' }]);
      changed();
    };
    fixture.__TAURI_INTERNALS__ = {
      transformCallback: (callback: Function) => { const id = ++next; callbacks.set(id, callback); return id; },
      unregisterCallback: (id: number) => callbacks.delete(id),
      invoke: async (command: string, args: any) => {
        if (command === 'startup_project') return null;
        if (command === 'plugin:event|listen') { const id = ++next; listeners.set(id, args); return id; }
        if (command === 'plugin:event|unlisten') { listeners.delete(args.eventId); return null; }
        if (command !== 'request') return null;
        const input = args.args;
        if (args.method === 'mission.status') return structuredClone(mission);
        if (args.method === 'activity.list') return mission ? [{ id: 'report', kind: 'activity', createdAt: 1, message: 'Working', data: { sessionId: 'executor', parentId: 'parent', status: 'running' } }] : [];
        if (args.method === 'agent.skills') return [];
        if (args.method === 'project_memory.inspect') return [{ text: 'Use focused checks for project updates', automatic: true, inactive: false }];
        if (args.method === 'agent.send') {
          fixture.sentTo.push(input.id);
          fixture.sentInputs.push(input.text);
          if (fixture.sentTo.length > 1) { setTimeout(() => root([{ type: 'turnCompleted', status: 'completed', error: null }]), 0); return null; }
          mission = { id: 'automatic', objective: 'Update the project', status: 'running', provider: 'codex', agentId: 'executor', alive: true, runtime: { busy: true, awaiting: true } };
          setTimeout(() => {
            root([{ type: 'turnStarted' }, { type: 'state', state: 'working' }]);
            child([{ type: 'turnStarted' }, { type: 'state', state: 'working' }, { type: 'approval', requestId: 'permission', kind: 'command', title: 'Run isolated check', detail: 'node --test', description: null, always: null }]);
            changed();
            root([{ type: 'message', itemId: `reply-${fixture.sentTo.length}`, text: 'Work is running in its private copy.' }, { type: 'state', state: 'idle' }, { type: 'turnCompleted', status: 'completed', error: null, costUsd: null, inputTokens: null, outputTokens: null }]);
          }, 0);
          return null;
        }
        if (args.method === 'agent.respond') {
          fixture.approvedExecutor = input.id;
          mission.runtime = { busy: false, awaiting: false, turnStatus: 'completed' };
          mission.status = 'review'; mission.proposed = true; mission.updated = 1; mission.alive = false;
          child([{ type: 'approvalResolved', requestId: 'permission' }, { type: 'message', itemId: 'result', text: 'Private changes are ready.' }, { type: 'state', state: 'idle' }, { type: 'turnCompleted', status: 'completed', error: null, costUsd: null, inputTokens: null, outputTokens: null }]);
          changed(); return null;
        }
        if (args.method === 'mission.review' || args.method === 'mission.results') {
          mission.status = 'review'; mission.alive = false;
          return { items: [{ path: 'result.txt', kind: 'added', conflict: false }], total: 1, fingerprint: 'reviewed' };
        }
        if (args.method === 'mission.apply') { fixture.applied = input; mission = null; changed(); return {}; }
        throw new Error(`Unexpected ${args.method}`);
      },
    };
  });
  await page.goto('/');
  await page.evaluate(async () => {
    const react = await import('/node_modules/.vite/deps/react.js');
    const client = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { default: AgentWorkspace } = await import('/src/components/AgentWorkspace.tsx');
    const { agentStore } = await import('/src/agents/store.ts');
    const { setActiveWorkspace } = await import('/src/api.ts');
    setActiveWorkspace({ id: 'fixture', root: '/fixture', name: 'Fixture' });
    agentStore.create('parent', 'codex');
    agentStore.apply('parent', [{ type: 'state', state: 'idle' }]);
    const container = document.createElement('div'); container.id = 'mission-fixture'; document.body.append(container);
    (client.createRoot ?? client.default.createRoot)(container).render((react.createElement ?? react.default.createElement)(AgentWorkspace, {
      workspaceId: 'fixture', providers: [{ id: 'codex', available: true }], sessions: [], defaultAgent: 'codex', visible: true,
      onOpenFile: () => {}, onShowDiff: () => {}, onOpenTerminal: () => {}, onOpenPreferences: () => {}, onError: () => {}, onRefreshProviders: () => {}, onActiveChange: () => {},
    }));
  });
  const area = page.locator('#mission-fixture');
  const composer = area.locator('.chat-composer textarea');
  await composer.fill('Update the project'); await composer.press('Enter');
  await expect(area.getByText('Update the project', { exact: true }).last()).toBeVisible();
  await expect(area.getByText('Run isolated check', { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).sentInputs[0])).toBe('Update the project');
  const memory = area.getByRole('button', { name: 'Memory', exact: true });
  await expect(area.locator('.subagents-trigger + .project-memory-trigger')).toBeVisible();
  await memory.focus();
  await page.keyboard.press('Enter');
  const inspector = page.getByRole('dialog', { name: 'Project memory' });
  await expect(inspector.getByText('Use focused checks for project updates')).toBeVisible();
  await expect(inspector.getByText('Source: Project conversation')).toBeVisible();
  await expect(inspector.locator('input, textarea, form')).toHaveCount(0);
  await expect(inspector.getByRole('button')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(memory).toBeFocused();
  const setLocale = (locale: 'en' | 'de') => page.evaluate(async global => {
    const { saveLanguageSettings } = await import('/src/i18n/index.ts');
    saveLanguageSettings({ version: 1, global, overrides: {} });
  }, locale);
  await page.setViewportSize({ width: 720, height: 800 });
  await setLocale('de');
  await area.getByRole('button', { name: 'Gedächtnis', exact: true }).click();
  const germanInspector = page.getByRole('dialog', { name: 'Projektgedächtnis' });
  await expect(germanInspector.getByText('Quelle: Projektgespräch')).toBeVisible();
  expect(await germanInspector.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  await setLocale('en');
  await page.setViewportSize({ width: 1500, height: 950 });
  expect(await page.evaluate(() => (window as any).sentTo)).toEqual(['parent']);
  await expect(area.locator('[role="tab"]')).toHaveCount(1);
  await expect(area.locator('.chat-composer')).toHaveCount(1);
  await expect(area.locator('.chat-user')).toHaveCount(1);
  await expect(area.locator('.mission-form')).toHaveCount(0);
  await expect(area.locator('.agent-state').last()).toContainText('Awaiting your approval');
  await composer.fill('Correction while the driver is idle'); await composer.press('Enter');
  await expect.poll(() => page.evaluate(() => (window as any).sentTo)).toEqual(['parent', 'parent']);
  await area.getByRole('button', { name: 'Allow', exact: true }).click();
  await expect(area.locator('.agent-state').last()).toContainText('Ready');
  await page.evaluate(() => (window as any).stage('working'));
  await expect(area.locator('.agent-state').last()).toContainText('Working');
  await page.evaluate(() => (window as any).stage('done'));
  await expect(area.locator('.agent-state').last()).toContainText('Ready');
  await expect.poll(() => page.evaluate(() => (window as any).approvedExecutor)).toBe('executor');
  await expect(area.locator('.chat-scroll > .chat-column > .mission-context')).toHaveCount(0);
  await expect(area.locator('.subagents-trigger strong')).toHaveText('1');
  await area.locator('.subagents-trigger:not(.project-memory-trigger)').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('tab')).toHaveCount(1);
  await expect(dialog.getByText('Project memory', { exact: true })).toHaveCount(0);
  await expect(area.getByText('Delivery report', { exact: true })).toHaveCount(0);
  await expect(area.getByRole('checkbox', { name: 'result.txt', exact: true })).toHaveCount(0);
  await expect(dialog.locator('.mission-context')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Review changes', exact: true }).click();
  await expect(dialog.getByText('1 changed files', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'result.txt', exact: true })).toBeVisible();
  await expect(area.getByRole('checkbox')).toHaveCount(0);
  await expect(area.getByRole('button', { name: 'Apply selected files', exact: true })).toHaveCount(0);
  await page.evaluate(() => (window as any).integrate());
  await expect(area.locator('.agent-state').last()).toContainText('Ready');
  await expect(dialog.getByText('Automatically integrated', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('tab')).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).sentTo)).toEqual(['parent', 'parent']);
});
