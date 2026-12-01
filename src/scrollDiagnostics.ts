type Probe = { kind: string; target: string; hit: string; prevented: boolean; dx: number; dy: number; before: number; after: number };

const targetName = (node: EventTarget | null): string => {
  if (!(node instanceof Element)) return 'other';
  if (node.closest('.splitter')) return 'splitter';
  if (node.closest('.chat-scroll')) return 'chat-scroll';
  if (node.closest('.plan-scroll')) return 'plan-scroll';
  if (node.closest('.workspace-layout')) return 'workspace-layout';
  if (node.closest('.app-shell')) return 'app-shell';
  return 'other';
};

export class ScrollProbeBudget {
  private readonly sent = { ready: 0, wheel: 0, click: 0, scroll: 0 };
  take(kind: string): boolean {
    const key = kind === 'dom-ready' ? 'ready' : kind === 'dom-wheel' ? 'wheel' : kind === 'dom-click' ? 'click' : 'scroll';
    const limit = key === 'ready' ? 1 : key === 'wheel' ? 24 : key === 'click' ? 4 : 8;
    if (this.sent[key] >= limit) return false;
    this.sent[key] += 1;
    return true;
  }
}
const sent = new ScrollProbeBudget();
function send(probe: Probe): boolean {
  if (!sent.take(probe.kind)) return false;
  const internals = (window as Window & { __TAURI_INTERNALS__?: { invoke?: (cmd: string, args: object) => Promise<unknown> } }).__TAURI_INTERNALS__;
  void internals?.invoke?.('scroll_probe', probe).catch(() => {});
  return true;
}

send({ kind: 'dom-ready', target: 'other', hit: 'other', prevented: false, dx: 0, dy: 0, before: 0, after: 0 });
window.addEventListener('wheel', (event) => {
  const target = event.target;
  const scrollable = target instanceof Element ? target.closest<HTMLElement>('.chat-scroll, .plan-scroll, .resource-table-scroll, .activity-list, .file-tree, .git-panel, .editor-surface') : null;
  const before = scrollable?.scrollTop ?? 0;
  const hit = targetName(document.elementFromPoint?.(event.clientX, event.clientY) ?? null);
  const metadata = { kind: 'dom-wheel', target: targetName(target), hit, prevented: event.defaultPrevented, dx: event.deltaX, dy: event.deltaY, before, after: before };
  if (!sent.take(metadata.kind)) return;
  setTimeout(() => {
    const internals = (window as Window & { __TAURI_INTERNALS__?: { invoke?: (cmd: string, args: object) => Promise<unknown> } }).__TAURI_INTERNALS__;
    void internals?.invoke?.('scroll_probe', { ...metadata, prevented: event.defaultPrevented, after: scrollable?.scrollTop ?? before }).catch(() => {});
  }, 100);
}, { capture: true, passive: true });
window.addEventListener('pointerdown', (event) => {
  send({ kind: 'dom-click', target: targetName(event.target), hit: targetName(document.elementFromPoint?.(event.clientX, event.clientY) ?? null), prevented: event.defaultPrevented, dx: 0, dy: 0, before: 0, after: 0 });
}, { capture: true, passive: true });
window.addEventListener('scroll', (event) => {
  const element = event.target instanceof HTMLElement ? event.target : null;
  send({ kind: 'dom-scroll', target: targetName(event.target), hit: 'other', prevented: false, dx: 0, dy: 0, before: element?.scrollTop ?? 0, after: element?.scrollTop ?? 0 });
}, { capture: true, passive: true });
