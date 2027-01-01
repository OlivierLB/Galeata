import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import TerminalView from '../../src/components/TerminalView';

const mocks = vi.hoisted(() => ({
  request: vi.fn(), subscribe: vi.fn(), disposeInput: vi.fn(), disposeTerminal: vi.fn(),
  disconnectObserver: vi.fn(), onData: vi.fn(), write: vi.fn(),
}));
vi.mock('../../src/api', () => ({ desktop: true, request: mocks.request, subscribe: mocks.subscribe }));
vi.mock('@xterm/xterm', () => ({ Terminal: class {
  options = {};
  cols = 80;
  rows = 24;
  open() {}
  loadAddon() {}
  focus() {}
  write = mocks.write;
  writeln() {}
  onData(callback: (data: string) => void) { mocks.onData(callback); return { dispose: mocks.disposeInput }; }
  dispose = mocks.disposeTerminal;
} }));
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit() {} } }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}
const launch = { key: 'launch', kind: 'shell' };
function mount() {
  const onReady = vi.fn(), onExit = vi.fn();
  return { ...render(<TerminalView launch={launch} active={false} onReady={onReady} onExit={onExit} />), onReady, onExit };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect = mocks.disconnectObserver;
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('closing while native output subscription is pending disposes the late listener without starting a terminal', async () => {
  const subscription = deferred<() => void>();
  const stop = vi.fn();
  mocks.subscribe.mockReturnValue(subscription.promise);
  const view = mount();
  expect(mocks.subscribe).toHaveBeenCalledWith('terminal:output', expect.any(Function));
  view.unmount();
  await act(async () => subscription.resolve(stop));
  expect(stop).toHaveBeenCalledTimes(1);
  expect(mocks.disposeTerminal).toHaveBeenCalledTimes(1);
  expect(mocks.disposeInput).toHaveBeenCalledTimes(1);
  expect(mocks.disconnectObserver).toHaveBeenCalledTimes(1);
  expect(mocks.subscribe).toHaveBeenCalledTimes(1);
  expect(mocks.request).not.toHaveBeenCalled();
  expect(view.onReady).not.toHaveBeenCalled();
});

test('closing during terminal.start closes the late native session once and never acknowledges or exposes it', async () => {
  const start = deferred<{ id: string; mcpConnected: boolean }>();
  const stopOutput = vi.fn(), stopExit = vi.fn();
  mocks.subscribe.mockResolvedValueOnce(stopOutput).mockResolvedValueOnce(stopExit);
  mocks.request.mockImplementation((method: string) => method === 'terminal.start' ? start.promise : Promise.resolve({}));
  const view = mount();
  await waitFor(() => expect(mocks.request).toHaveBeenCalledWith('terminal.start', { kind: 'shell', sessionId: undefined }));
  view.unmount();
  await act(async () => start.resolve({ id: 'late', mcpConnected: true }));
  expect(stopOutput).toHaveBeenCalledTimes(1);
  expect(stopExit).toHaveBeenCalledTimes(1);
  expect(mocks.request.mock.calls).toEqual([
    ['terminal.start', { kind: 'shell', sessionId: undefined }],
    ['terminal.close', { id: 'late' }],
  ]);
  expect(view.onReady).not.toHaveBeenCalled();
  expect(view.onExit).not.toHaveBeenCalled();
});

test('closing a ready terminal cancels queued input and releases both subscriptions', async () => {
  const stopOutput = vi.fn(), stopExit = vi.fn();
  mocks.subscribe.mockResolvedValueOnce(stopOutput).mockResolvedValueOnce(stopExit);
  mocks.request.mockImplementation((method: string) => Promise.resolve(method === 'terminal.start' ? { id: 'active', mcpConnected: true } : {}));
  const view = mount();
  await waitFor(() => expect(mocks.request).toHaveBeenCalledWith('terminal.ack', { id: 'active', sequence: 0 }));
  expect(view.onReady).toHaveBeenCalledWith('launch', 'active');
  const input = mocks.onData.mock.calls[0][0];
  input('pending');
  view.unmount();
  await act(async () => {});
  expect(mocks.request.mock.calls).toEqual([
    ['terminal.start', { kind: 'shell', sessionId: undefined }],
    ['terminal.ack', { id: 'active', sequence: 0 }],
    ['terminal.close', { id: 'active' }],
  ]);
  expect(stopOutput).toHaveBeenCalledTimes(1);
  expect(stopExit).toHaveBeenCalledTimes(1);
  expect(mocks.disposeTerminal).toHaveBeenCalledTimes(1);
});
