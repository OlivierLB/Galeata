import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import ProjectMemory from '../../src/components/ProjectMemory';
import { saveLanguageSettings } from '../../src/i18n/index';

HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };

const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../src/api', () => ({ request: mocks.request }));
afterEach(() => { cleanup(); mocks.request.mockReset(); });

test('loads notes only when opened and offers read-only inspection', async () => {
  saveLanguageSettings({version: 1, global: 'en', overrides: {}});
  mocks.request.mockResolvedValue([
    { text: 'Use smoke checks', automatic: true, inactive: false },
    { text: 'Earlier draft', source: 'docs/notes.md', automatic: false, inactive: true },
  ]);
  render(<ProjectMemory />);
  expect(mocks.request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Memory' }));
  expect(await screen.findByText('Use smoke checks')).toBeTruthy();
  expect(screen.getByText('Source: Project conversation')).toBeTruthy();
  expect(screen.getByText(/Source: docs\/notes.md/)).toBeTruthy();
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.getByRole('dialog').querySelectorAll('button')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Close project memory' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(mocks.request.mock.calls).toEqual([['project_memory.inspect']]);
});
