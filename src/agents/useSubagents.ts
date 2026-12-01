import { useEffect, useMemo, useRef, useState } from 'react';
import { request, subscribe } from '../api.ts';
import { errorMessage } from '../i18n/errors.ts';
import type { DisplayMessage } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import type { Activity } from '../types.ts';
import type { ChatItem, Conversation } from './types.ts';
import { conversationSubagents } from './subagents.ts';

export function useSubagents(conversation: Conversation | undefined) {
  const locale = useLocale('agents');
  const id = conversation?.id;
  const [snapshot, setSnapshot] = useState<{ id?: string; events: Activity[]; error: DisplayMessage }>({ events: [], error: '' });
  useEffect(() => {
    if (!id) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let generation = 0;
    const load = () => {
      const current = ++generation;
      void request<Activity[]>('activity.list', { conversationId: id }).then(events => {
        if (!disposed && current === generation) setSnapshot({ id, events, error: '' });
      }).catch(reason => {
        if (!disposed && current === generation) setSnapshot(previous => ({ id, events: previous.id === id ? previous.events : [], error: errorMessage(reason, 'agents') }));
      });
    };
    load();
    void subscribe('activity:changed', () => { clearTimeout(timer); timer = setTimeout(load, 100); })
      .then(stop => { if (disposed) stop(); else cleanup = stop; })
      .catch(reason => { if (!disposed) setSnapshot({ id, events: [], error: errorMessage(reason, 'agents') }); });
    return () => { disposed = true; clearTimeout(timer); cleanup?.(); };
  }, [id]);
  const events = snapshot.id === id ? snapshot.events : emptyEvents;
  const items = useRef<ChatItem[]>([]);
  const tools = conversation?.items.filter(item => item.kind === 'tool' && item.tool === 'agent') ?? [];
  if (tools.length !== items.current.length || tools.some((item, index) => item !== items.current[index])) items.current = tools;
  const agents = useMemo(() => conversation ? conversationSubagents({ ...conversation, items: items.current }, events, true) : [],
    [items.current, conversation?.id, conversation?.sessionId, conversation?.provider, events, locale]);
  return { agents, events, error: snapshot.id === id ? snapshot.error : '' };
}
const emptyEvents: Activity[] = [];
