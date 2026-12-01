import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import ResourcesPanel from '../../src/components/ResourcesPanel';
import { request } from '../../src/api';
import { saveLanguageSettings } from '../../src/i18n/index';

vi.mock('../../src/api', () => ({ desktop: true, request: vi.fn() }));
const snapshot = {
  rssBytes: 120 * 1024 * 1024, cpuPercent: 12.5, processCount: 2, partial: false,
  gpuVramBytes: null, gpuEnginePercent: null,
  processes: [{ pid: 42, name: 'galeata', rssBytes: 100 * 1024 * 1024, cpuPercent: 10 }],
};
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.mocked(request).mockImplementation(async (method) => method === 'resources.snapshot' ? snapshot : { mode: 'auto', softwareActive: false, restartRequired: false });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.clearAllMocks(); });
const settle = async () => { await act(async () => { await Promise.resolve(); }); };

test('polls only while visible, stops after close, and distinguishes missing GPU values', async () => {
  const { unmount } = render(<ResourcesPanel onClose={() => {}} />); await settle();
  expect(screen.getByText('120 MiB')).toBeTruthy();
  expect(screen.getAllByText('Indisponible').length).toBe(2);
  expect(vi.mocked(request).mock.calls.filter(([method]) => method === 'resources.snapshot')).toHaveLength(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
  expect(vi.mocked(request).mock.calls.filter(([method]) => method === 'resources.snapshot')).toHaveLength(2);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
  expect(vi.mocked(request).mock.calls.filter(([method]) => method === 'resources.snapshot')).toHaveLength(2);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  act(() => { document.dispatchEvent(new Event('visibilitychange')); }); await settle();
  expect(vi.mocked(request).mock.calls.filter(([method]) => method === 'resources.snapshot')).toHaveLength(3);
  unmount(); await vi.advanceTimersByTimeAsync(10000);
  expect(vi.mocked(request).mock.calls.filter(([method]) => method === 'resources.snapshot')).toHaveLength(3);
});

test('shows stale data after a failure and allows choosing a rendering mode with restart feedback', async () => {
  render(<ResourcesPanel onClose={() => {}} />); await settle();
  vi.mocked(request).mockRejectedValueOnce(new Error('Fixture failure'));
  await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
  expect(screen.getByText('120 MiB')).toBeTruthy();
  expect(screen.getByText(/dernière mesure réussie/)).toBeTruthy();
  expect(screen.getByRole('alert')).toBeTruthy();
  vi.mocked(request).mockResolvedValueOnce({ mode: 'software', softwareActive: false, restartRequired: true });
  fireEvent.change(screen.getByRole('combobox', { name: 'Mode de rendu' }), { target: { value: 'software' } }); await settle();
  expect(request).toHaveBeenLastCalledWith('resources.rendering', { mode: 'software' });
  expect(screen.getByText('Redémarrez Galeata pour appliquer le mode choisi.')).toBeTruthy();
});

test('switches languages without replacing the open mode selector', async () => {
  render(<ResourcesPanel onClose={() => {}} />); await settle();
  const select = screen.getByRole('combobox', { name: 'Mode de rendu' });
  for (const [locale, title] of [['en','Resources'],['es','Recursos'],['pt-BR','Recursos'],['de','Ressourcen']] as const) {
    act(() => saveLanguageSettings({ version: 1, global: locale, overrides: {} }));
    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    expect(screen.getByRole('combobox')).toBe(select);
  }
});
