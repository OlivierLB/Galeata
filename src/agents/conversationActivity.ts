import type { Conversation } from './types.ts';
import type { Subagent } from './subagents.ts';

/** Presentation only: never changes transport availability or queue decisions. */
export function conversationActivityState(parent: Conversation, conversations: readonly Conversation[], agents: readonly Subagent[]): Conversation['state'] {
  const related = new Map<string, Conversation>([[parent.id, parent]]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const worker of conversations) {
      if (worker.workerParentId && related.has(worker.workerParentId) && !related.has(worker.id)) {
        related.set(worker.id, worker); changed = true;
      }
    }
  }
  const live = [...related.values()].filter(worker => worker.state !== 'exited');
  if (live.some(worker => worker.state === 'waitingApproval' || worker.approvals.length > 0)) return 'waitingApproval';
  const identities = new Set([...related.values()].flatMap(worker => [worker.id, worker.sessionId, worker.missionId].filter(Boolean)));
  if (live.some(worker => worker.busy || worker.state === 'working') || agents.some(agent => agent.active && !identities.has(agent.id))) return 'working';
  return parent.state;
}
