import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentStore } from '../src/agents/store.ts';
import { countAgents } from '../src/agents/count.ts';

const activity = (id, parentId, createdAt = 1) => ({ id: String(createdAt), kind: 'activity', createdAt,
  data: { sessionId: id, parentId, status: 'running' } });

test('counts only active roots, excluding exited and idle conversations', () => {
  const store = new AgentStore();
  store.create('a', 'codex'); store.create('b', 'claude');
  store.apply('a', [{ type: 'exited', code: 0, stderr: null }]);
  assert.deepEqual(countAgents(store.getAll(), [activity('unrelated', 'other')]), { tabs: 1, subagents: 0, total: 1 });
  store.apply('b', [{ type: 'state', state: 'idle' }]);
  assert.equal(countAgents(store.getAll(), []).total, 0);
});
test('deduplicates tool reports, mission updates, nested children and children opened as tabs', () => {
  const store = new AgentStore(); store.create('parent', 'codex');
  store.apply('parent', [
    { type: 'session', sessionId: 'session-parent', model: null },
    ...['spawn', 'wait'].flatMap(itemId => [
      { type: 'toolStarted', itemId, tool: 'agent', title: itemId, path: null },
      { type: 'toolCompleted', itemId, ok: true, output: JSON.stringify({ agents: { child: { status: 'completed' } }, destinations: ['child'] }) },
    ]),
  ]);
  // These live reports follow the completed tool snapshots. Older activity
  // must not resurrect a child after a newer completion (covered below).
  const updatedAt = Math.max(...store.get('parent').items.map(item => item.createdAt ?? 0)) + 1;
  const events = [activity('child', 'session-parent', updatedAt), activity('child', 'session-parent', updatedAt + 1), activity('grandchild', 'child', updatedAt + 2)];
  assert.deepEqual(countAgents(store.getAll(), events), { tabs: 1, subagents: 2, total: 3 });
  store.create('child-tab', 'codex');
  store.apply('child-tab', [{ type: 'session', sessionId: 'child', model: null }]);
  assert.deepEqual(countAgents(store.getAll(), events), { tabs: 2, subagents: 1, total: 3 });
  store.remove('parent'); store.remove('child-tab');
  assert.equal(countAgents(store.getAll(), events).total, 0);
});
test('supports mixed providers without counting control calls or double-counting Claude declarations', () => {
  const store = new AgentStore(); store.create('codex', 'codex'); store.create('claude', 'claude');
  for (const [parent, itemId, title, output] of [
    ['codex', 'one', 'spawnAgent', JSON.stringify({ agents: { known: {} } })],
    ['codex', 'control', 'wait', '{}'],
    ['claude', 'two', 'Analyser les tests', 'Résultat de la tâche'],
  ]) store.apply(parent, [
    { type: 'toolStarted', itemId, title, tool: 'agent', path: null },
    { type: 'toolCompleted', itemId, ok: true, output },
  ]);
  assert.equal(countAgents(store.getAll(), []).total, 3);
  assert.equal(countAgents(store.getAll(), [activity('claude-child', 'claude')]).total, 4);
});

test('mission worker and activity session aliases count once and completed store wins', () => {
  const store = new AgentStore();
  store.create('parent', 'codex');
  store.apply('parent', [{ type: 'state', state: 'idle' }]);
  store.create('worker', 'claude', false, 'mission', 'parent');
  store.apply('worker', [{ type: 'session', sessionId: 'native', model: 'model' }, { type: 'turnStarted' }]);
  const events = [activity('worker', 'parent'), activity('native', 'parent'), activity('mission', 'parent')];
  assert.deepEqual(countAgents(store.getAll(), events), { tabs: 0, subagents: 1, total: 1 });
  store.apply('worker', [{ type: 'turnCompleted', status: 'completed' }]);
  assert.equal(countAgents(store.getAll(), events).total, 0);
});


test('older activity cannot resurrect a child after a newer tool completion', () => {
  const store = new AgentStore(); store.create('parent', 'codex');
  store.apply('parent', [
    { type: 'toolStarted', itemId: 'wait', tool: 'agent', title: 'wait', path: null },
    { type: 'toolCompleted', itemId: 'wait', ok: true, output: JSON.stringify({ agents: { child: { status: 'completed' } } }) },
  ]);
  assert.deepEqual(countAgents(store.getAll(), [activity('child', 'parent', 1)]), { tabs: 1, subagents: 0, total: 1 });
});
