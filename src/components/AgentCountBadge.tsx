import { useLocale } from '../i18n/react.tsx';
import { t } from '../i18n/index.ts';
import { useCallback, useSyncExternalStore } from 'react';
import { agentStore } from '../agents/store.ts';
import { countAgents } from '../agents/count.ts';
import type { Activity } from '../types.ts';
import { CountBadge } from './CountBadge.tsx';

export default function AgentCountBadge({ events }: { events: Activity[] }) {
  useLocale('agents');

  const snapshot = useCallback(() => countAgents(agentStore.getAll(), events).total, [events]);
  const total = useSyncExternalStore(agentStore.subscribe, snapshot);
  return total ? <CountBadge count={total} label={t('agents', 'activeAgentsAndSubagents')} placement="navigation" /> : null;
}
