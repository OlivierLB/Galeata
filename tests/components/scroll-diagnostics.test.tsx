import { describe, expect, it } from 'vitest';
import { ScrollProbeBudget } from '../../src/scrollDiagnostics.ts';

describe('scroll probe budget', () => {
  it('caps wheel samples while retaining small click and readiness quotas', () => {
    const budget = new ScrollProbeBudget();
    expect(Array.from({ length: 30 }, () => budget.take('dom-wheel')).filter(Boolean)).toHaveLength(24);
    expect(Array.from({ length: 5 }, () => budget.take('dom-click')).filter(Boolean)).toHaveLength(4);
    expect(budget.take('dom-ready')).toBe(true);
    expect(budget.take('dom-ready')).toBe(false);
  });
  it('does not cancel wheel events', () => {
    const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 1 });
    expect(window.dispatchEvent(event)).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });
});
