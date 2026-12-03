import { describe, expect, it } from 'vitest';
import { conversationActivityState } from '../../src/agents/conversationActivity.ts';
import type { Conversation } from '../../src/agents/types.ts';
const conversation = (id: string, extra: Partial<Conversation> = {}) => ({ id, state: 'idle', busy: false, approvals: [], ...extra }) as Conversation;
describe('conversation activity presentation', () => {
  it('follows descendants without changing driver availability', () => {
    const parent = conversation('p');
    const child = conversation('c', { workerParentId: 'p' });
    const grandchild = conversation('g', { workerParentId: 'c', busy: true });
    expect(conversationActivityState(parent, [grandchild, child], [])).toBe('working');
    expect(parent.busy).toBe(false);
    expect(conversationActivityState(parent, [grandchild], [])).toBe('idle');
  });
  it('prioritizes approval and clears activity on completion, interruption and exit', () => {
    const parent = conversation('p');
    for (const state of ['idle', 'exited'] as const) {
      expect(conversationActivityState(parent, [conversation('c', { workerParentId: 'p', state })], [])).toBe('idle');
    }
    expect(conversationActivityState(parent, [conversation('c', { workerParentId: 'p', state: 'waitingApproval' })], [])).toBe('waitingApproval');
  });
  it('uses provider activity but lets canonical workers override duplicate reports', () => {
    const parent = conversation('p');
    const agent = { id: 'session', active: true } as any;
    expect(conversationActivityState(parent, [], [agent])).toBe('working');
    expect(conversationActivityState(parent, [conversation('c', { workerParentId: 'p', sessionId: 'session' })], [agent])).toBe('idle');
    expect(conversationActivityState(parent, [], [{ ...agent, active: false }])).toBe('idle');
  });
});
