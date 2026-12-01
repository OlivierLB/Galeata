import { useCallback, useRef, useSyncExternalStore } from 'react';
import { agentStore } from './store.ts';

const noop = () => () => {};
const subscribeVisibility = (listener: () => void) => {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
};
const pageVisible = () => !document.hidden;

/** Freeze visual snapshots while hidden; native events and queues keep running. */
export function useVisibleAgentSnapshot<T>(read: () => T, visible: boolean): T {
  const foreground = useSyncExternalStore(subscribeVisibility, pageVisible);
  const active = visible && foreground;
  const cached = useRef<T>(read());
  const get = useCallback(() => {
    if (active) cached.current = read();
    return cached.current;
  }, [active, read]);
  return useSyncExternalStore(active ? agentStore.subscribe : noop, get);
}
