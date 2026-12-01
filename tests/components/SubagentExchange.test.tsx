import { afterEach, expect, test } from 'vitest';
import { cleanup, render, screen, act, fireEvent } from '@testing-library/react';
import SubagentExchange, { SubagentMessage } from '../../src/components/SubagentExchange';
import { saveLanguageSettings } from '../../src/i18n/settings';

afterEach(() => {
  cleanup();
  saveLanguageSettings({ version: 1, global: 'fr', overrides: {} });
});

test('parallel replies retain their own identity and translated headers', () => {
  const { container } = render(<SubagentExchange item={{ id: 'wait', kind: 'tool', tool: 'agent', text: '', running: false,
    output: JSON.stringify({ agents: { alpha: { message: 'Alpha result' }, beta: { message: 'Beta result' } } }) }}
    names={new Map([['alpha', 'Reviewer'], ['beta', 'Tester']])} onOpenFile={() => {}} />);
  const branch = container.querySelector('details')!;
  expect(branch.open).toBe(false);
  fireEvent.click(branch.querySelector('summary')!);
  expect(screen.getByRole('region', { name: 'Sous-agent · Reviewer' }).textContent).toContain('Alpha result');
  expect(screen.getByRole('region', { name: 'Sous-agent · Tester' }).textContent).toContain('Beta result');
  act(() => { saveLanguageSettings({ version: 1, global: 'de', overrides: {} }); });
  expect(screen.getByRole('region', { name: 'Von Subagent · Reviewer' }).textContent).toContain('Alpha result');
  expect(screen.getByText('Aufruf abgeschlossen')).toBeTruthy();
});

test('messages start compact and mount the full content only on expansion', () => {
  const text = 'Short preview. ' + 'Long content '.repeat(40) + 'Full result end.';
  const { container } = render(<SubagentMessage name="Reviewer" text={text} onOpenFile={() => {}} />);
  const details = container.querySelector('details')!;
  expect(details.open).toBe(false);
  expect(container.textContent).toContain('Short preview.');
  expect(container.textContent).not.toContain('Full result end.');
  act(() => { details.open = true; fireEvent(details, new Event('toggle')); });
  expect(container.textContent).toContain('Full result end.');
  act(() => { details.open = false; fireEvent(details, new Event('toggle')); });
  expect(container.textContent).not.toContain('Full result end.');
});

test('running delegations stay collapsed by default', () => {
  const { container } = render(<SubagentExchange item={{ id: 'spawn', kind: 'tool', tool: 'agent', text: '', running: true,
    input: { task_name: 'Reviewer', message: 'Inspect the changes' } }} names={new Map()} onOpenFile={() => {}} />);
  expect(container.querySelector('details')!.open).toBe(false);
  expect(container.querySelector('summary')!.textContent).toContain('Reviewer');
});
