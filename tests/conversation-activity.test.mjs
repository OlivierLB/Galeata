import test from 'node:test';
import assert from 'node:assert/strict';
import { conversationActivityState as state } from '../src/agents/conversationActivity.ts';
import { conversationSubagents } from '../src/agents/subagents.ts';
import { AgentStore } from '../src/agents/store.ts';
const parent = () => ({ id: 'p', state: 'idle', busy: false, approvals: [], items: [], queuedMessages: [], provider: 'codex' });
test('terminal runtime overrides stale activity through cleanup, without mutating transport', () => {
 const p = parent(); const before = structuredClone(p);
 const worker = { ...parent(), id: 'w', workerParentId: 'p', sessionId: 's', busy: true };
 assert.equal(state(p, [worker], [{ id: 's', active: true }]), 'working');
 for (const status of ['completed', 'failed', 'interrupted']) {
  const store = new AgentStore(); store.create('w', 'codex', false, 'm', 'p');
  store.apply('w', [{ type: 'turnStarted' }, { type: 'turnCompleted', status, error: null }]);
  const w = store.get('w'); w.sessionId = 's';
  assert.equal(state(p, [w], [{ id: 's', active: true }]), 'idle');
  store.apply('w', [{ type: 'exited', code: 0, stderr: null }]);
  assert.equal(state(p, [store.get('w')], [{ id: 's', active: true }]), 'idle');
 }
 assert.equal(state(p, [], []), 'idle');
 assert.deepEqual(p, before);
});
test('unrelated roots and workspaces never attach by session coincidence', () => {
 const p = parent();
 assert.equal(state(p, [{ ...parent(), id: 'other', busy: true }, { ...parent(), id: 'w', workerParentId: 'other', busy: true }], []), 'idle');
});
test('newer terminal provider observation wins over historical running report', () => {
 const p = { ...parent(), items: [{ id: 'wait', kind: 'tool', tool: 'agent', createdAt: 20, input: { action: 'wait' }, output: JSON.stringify({ agents: { child: { status: 'completed' } } }) }] };
 const reports = [{ kind: 'activity', createdAt: 10, data: { sessionId: 'child', parentId: 'p', status: 'running' }, message: '' }];
 assert.equal(state(p, [], conversationSubagents(p, reports)), 'idle');
});
