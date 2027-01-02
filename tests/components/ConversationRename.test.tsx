import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import AgentWorkspace from '../../src/components/AgentWorkspace.tsx';
import { agentStore } from '../../src/agents/store.ts';
import { t } from '../../src/i18n/index.ts';

vi.mock('../../src/components/AgentChat.tsx', () => ({ default: () => null }));
vi.mock('../../src/agents/api.ts', () => ({
  closeAgent: vi.fn(),
  listenToAgents: vi.fn().mockResolvedValue(() => {}),
  startAgent: vi.fn(),
}));

beforeEach(() => {
  localStorage.removeItem('galeata:conversation-names');
  agentStore.clear();
  agentStore.create('first', 'codex');
  agentStore.addUser('first', 'First');
  agentStore.create('second', 'codex');
  agentStore.addUser('second', 'Second');
  vi.useFakeTimers();
  render(<AgentWorkspace providers={[]} sessions={[]} defaultAgent="codex"
    onOpenFile={vi.fn()} onShowDiff={vi.fn()} onOpenTerminal={vi.fn()}
    onOpenPreferences={vi.fn()} onError={vi.fn()} onRefreshProviders={vi.fn()}
    onActiveChange={vi.fn()} />);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  agentStore.clear();
});

function openRename(name: string) {
  fireEvent.click(screen.getByRole('button', { name: t('agents', 'renameValue', { p0: name }) }));
  return screen.getByRole('textbox', { name: t('agents', 'conversationName') }) as HTMLInputElement;
}
function flushBlur() { act(() => vi.runOnlyPendingTimers()); }
function tab(name: string) { return screen.getByRole('tab', { name }); }

test('a transient blur does not remove a refocused rename field', () => {
  const input = openRename('First');
  expect(document.activeElement).toBe(input);
  fireEvent.change(input, { target: { value: 'Draft' } });
  // WebKit's accessibility focus operation emits blur and then refocuses
  // the same field. Nothing should remove that field during the operation.
  fireEvent.blur(input);
  expect(input.isConnected).toBe(true);
  fireEvent.focus(input);
  flushBlur();
  expect(input.isConnected).toBe(true);
  expect(input.value).toBe('Draft');
  expect(tab('First')).toBeDefined();
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(tab('Draft')).toBeDefined();
  expect(input.isConnected).toBe(false);
});

test('a genuine blur commits once, Escape cancels a queued blur', () => {
  const input = openRename('First');
  fireEvent.change(input, { target: { value: 'Saved' } });
  act(() => tab('Second').focus());
  expect(input.isConnected).toBe(true);
  flushBlur();
  expect(tab('Saved')).toBeDefined();
  expect(input.isConnected).toBe(false);
  const cancelled = openRename('Saved');
  fireEvent.change(cancelled, { target: { value: 'Cancelled' } });
  fireEvent.blur(cancelled);
  fireEvent.keyDown(cancelled, { key: 'Escape' });
  flushBlur();
  expect(tab('Saved')).toBeDefined();
  expect(screen.queryByRole('tab', { name: 'Cancelled' })).toBeNull();
});

test('switching directly to another rename field preserves the first draft', () => {
  const first = openRename('First');
  fireEvent.change(first, { target: { value: 'First saved' } });
  fireEvent.blur(first);
  const second = openRename('Second');
  flushBlur();
  expect(tab('First saved')).toBeDefined();
  expect(second.isConnected).toBe(true);
  fireEvent.change(second, { target: { value: 'Second saved' } });
  fireEvent.keyDown(second, { key: 'Enter' });
  expect(tab('Second saved')).toBeDefined();
});
