import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { saveLanguageSettings } from '../../src/i18n/index';
import MissionContext from '../../src/components/MissionContext';
const mocks = vi.hoisted(() => ({ request: vi.fn(), subscribe: vi.fn() }));
vi.mock('../../src/api', () => ({ desktop: true, request: mocks.request, subscribe: mocks.subscribe }));
vi.mock('../../src/components/AgentChat', () => ({ default: () => null }));
const mission = { id: 'm1', objective: 'Fix search', status: 'review', runtime: { busy: false } };
beforeEach(() => {
  saveLanguageSettings({ version: 1, global: 'en', overrides: {} });
  mocks.request.mockReset(); mocks.subscribe.mockResolvedValue(() => {});
  mocks.request.mockImplementation(async (method: string) => {
    if (method === 'mission.status') return mission;
    if (method === 'mission.review') return { items: [{ path: 'a.ts', kind: 'modified', conflict: false }, { path: 'b.ts', kind: 'modified', conflict: true }], total: 2, fingerprint: 'reviewed' };
    return {};
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
function mount(dirty = false) { return render(<MissionContext conversationId="parent" visible dirty={dirty} onApplied={vi.fn()} fileOpener={{ current: null }} />); }
test('current conversation work has no objective form or second agent launcher', async () => {
  mount(); await screen.findByText('Fix search');
  expect(screen.getByText('Fix search')).toBeTruthy();
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Prepare a local mission' })).toBeNull();
  expect(mocks.request).toHaveBeenCalledWith('mission.status', { conversationId: 'parent' });
});
test('review is optional and never offers file selection or approval', async () => {
  mount(); fireEvent.click(await screen.findByRole('button', { name: 'Review changes' }));
  await screen.findByRole('button', { name: 'a.ts' });
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Apply selected files' })).toBeNull();
  expect(mocks.request.mock.calls.some(call => call[0] === 'mission.apply')).toBe(false);
});
test('cancelled abandonment never discards isolated work', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  mount(); fireEvent.click(await screen.findByRole('button', { name: 'Clean private files' }));
  expect(mocks.request.mock.calls.some(call => call[0] === 'mission.abandon')).toBe(false);
});

test('an agent proposal opens its results without a separate user preparation step', async () => {
  mocks.request.mockImplementation(async (method: string) => {
    if (method === 'mission.status') return { ...mission, proposed: true, updated: 1 };
    if (method === 'mission.results') return { items: [{ path: 'ready.ts', kind: 'added', conflict: false }], total: 1, fingerprint: 'proposed' };
    return {};
  });
  mount();
  await screen.findByText('1 changed files');
  expect(screen.queryByRole('checkbox', { name: 'ready.ts' })).toBeNull();
  expect(mocks.request).toHaveBeenCalledWith('mission.results', { conversationId: 'parent' });
});
