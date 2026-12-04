import { LocalizedError } from '../i18n/errors.ts';
import { messageReference } from '../i18n/index.ts';
// Conversation store kept outside React state.
//
// Performance: events arrive in batches from the desktop process; each batch
// replaces only the conversation and the items it touches (copy-on-write), so
// memoized item views re-render only when their own item changed. Listeners are
// notified at most once per animation frame, whatever the event rate.
import type { AgentEvent, ChatItem, Conversation, Provider } from './types.ts';
import { mascot } from '../mascot/store.ts';

const MAX_OUTPUT = 256 * 1024;
const MAX_RESIDENT_ITEMS = 200;
const MAX_RESIDENT_BYTES = 4 * 1024 * 1024;

export interface HistoryPage { items: ChatItem[]; before: number; hasMore: boolean }
export interface ChatHistory {
  save(id: string, items: ChatItem[]): Promise<void>;
  get(id: string, ids: string[]): Promise<ChatItem[]>;
  page(id: string, before?: number): Promise<HistoryPage>;
}

type Listener = () => void;

const schedule: (callback: () => void) => void =
  typeof requestAnimationFrame === 'function'
    ? (callback) => requestAnimationFrame(() => callback())
    : (callback) => queueMicrotask(callback);

function keepTail(text: string): string {
  return text.length > MAX_OUTPUT ? text.slice(text.length - MAX_OUTPUT) : text;
}

export class AgentStore {
  private history?: ChatHistory;
  private compacting = new Map<string, Promise<void>>();
  private receiving = new Map<string, Promise<void>>();
  private itemSizes = new WeakMap<ChatItem, number>();

  setHistory(history: ChatHistory) { this.history = history; }
  historyIdle(id: string) { return this.compacting.get(id) ?? Promise.resolve(); }
  historyPage(id: string, before?: number) { return this.history!.page(id, before); }

  /** Serialize native batches with archive reads, including late updates to old items. */
  receive(id: string, events: AgentEvent[]) {
    const previous = this.receiving.get(id) ?? Promise.resolve();
    const task = previous.then(async () => {
      const owner = this.positions.get(id);
      await this.compacting.get(id);
      if (owner && this.positions.get(id) !== owner) return;
      const current = this.get(id);
      const positions = this.positions.get(id);
      if (current?.historyArchived && this.history && positions) {
        const ids = [...new Set(events.flatMap(event => 'itemId' in event ? [event.itemId] : 'requestId' in event ? [event.requestId] : []))]
          .filter(item => !positions.has(item));
        if (ids.length) {
          let restored: ChatItem[] = [];
          while (this.positions.get(id) === positions) {
            try {
              for (let start = 0; start < ids.length; start += 32)
                restored.push(...await this.history.get(id, ids.slice(start, start + 32)));
              break;
            } catch {
              restored = [];
              this.conversations.set(id, { ...this.get(id)!, historyError: messageReference('agents', 'historyReadFailed') });
              this.changed();
              await new Promise(resolve => setTimeout(resolve, 2000));
            }
          }
          if (this.positions.get(id) !== positions) return;
          if (this.get(id)?.historyError?.key === 'historyReadFailed')
            this.conversations.set(id, { ...this.get(id)!, historyError: undefined });
          if (restored.length) {
            const latest = this.get(id)!;
            const items = [...restored, ...latest.items].sort((a,b) => (a.historyOrder ?? 0) - (b.historyOrder ?? 0));
            this.conversations.set(id, { ...latest, items });
            positions.clear(); items.forEach((item,index) => positions.set(item.id,index));
          }
        }
      }
      this.apply(id, events);
    });
    this.receiving.set(id, task);
    void task.finally(() => { if (this.receiving.get(id) === task) this.receiving.delete(id); }).catch(() => {});
    return task;
  }

  private compact(id: string) {
    if (!this.history || this.compacting.has(id)) return;
    const history = this.history;
    const positions = this.positions.get(id);
    const task = Promise.resolve().then(async () => {
      while (this.positions.get(id) === positions) {
        const current = this.get(id);
        if (!current) return;
        let bytes = 0;
        for (const item of current.items) {
          let size = this.itemSizes.get(item);
          if (size === undefined) { size = JSON.stringify(item).length * 2; this.itemSizes.set(item, size); }
          bytes += size;
        }
        let count = current.items.length;
        const candidates: ChatItem[] = [];
        for (const item of current.items.slice(0, -1)) {
          if (count <= MAX_RESIDENT_ITEMS && bytes <= MAX_RESIDENT_BYTES) break;
          if (item.streaming || item.running || item.status === 'pending' || item.status === 'ready') continue;
          if (candidates.length >= 32) break;
          candidates.push(item); count--; bytes -= this.itemSizes.get(item) ?? 0;
        }
        if (!candidates.length) return;
        try { await history.save(id, candidates); }
        catch {
          if (this.positions.get(id) === positions) {
            this.conversations.set(id, { ...this.get(id)!, historyError: messageReference('agents', 'historySaveFailed') });
            this.changed();
          }
          return; // Keep the originals in RAM when durable storage fails.
        }
        if (this.positions.get(id) !== positions) return;
        const latest = this.get(id)!;
        const removed = new Set(candidates);
        const items = latest.items.filter(item => !removed.has(item));
        positions!.clear(); items.forEach((item,index) => positions!.set(item.id,index));
        this.conversations.set(id, { ...latest, items, historyArchived: true, historyError: undefined });
        this.changed();
      }
    });
    this.compacting.set(id, task);
    void task.finally(() => { if (this.compacting.get(id) === task) this.compacting.delete(id); }).catch(() => {});
  }
  private conversations = new Map<string, Conversation>();
  private positions = new Map<string, Map<string, number>>();
  private order: string[] = [];
  private listeners = new Set<Listener>();
  private pending = false;
  private sequence = 0;
  private list: Conversation[] = [];
  /** Events received before `create` (the process can answer before the UI knows its id). */
  private early = new Map<string, AgentEvent[]>();
  // Composer state survives chat remounts without notifying every subscriber on typing.
  private drafts = new Map<string, string>();
  private imageDrafts = new Map<string, string[]>();
  getImageDraft(id: string) { return this.imageDrafts.get(id) ?? []; }
  setImageDraft(id: string, images: string[]) {
    if (images.length) this.imageDrafts.set(id, images);
    else this.imageDrafts.delete(id);
  }
  private queueSender?: (id: string, text: string) => Promise<void>;
  private queueDispatches = new Set<string>();

  /** Installed once by the agent API: queues keep running when chats unmount. */
  setQueueSender(sender: (id: string, text: string) => Promise<void>) {
    this.queueSender = sender;
  }

  enqueue(id: string, text: string) {
    const conversation = this.get(id);
    if (!conversation || conversation.state === 'exited') throw new LocalizedError(messageReference('agents', 'conversationFinished'));
    if (!text.trim()) return;
    if (conversation.queuedMessages.length >= 100)
      throw new LocalizedError(messageReference('agents', 'theQueueAlreadyContains100Messages'));
    const message = { id: `queued-${++this.sequence}`, text: text.trim() };
    this.conversations.set(id, {
      ...conversation,
      queuedMessages: [...conversation.queuedMessages, message],
    });
    this.changed();
  }

  removeQueued(id: string, messageId: string) {
    const conversation = this.get(id);
    if (!conversation) return;
    this.conversations.set(id, {
      ...conversation,
      queuedMessages: conversation.queuedMessages.filter((message) => message.id !== messageId),
    });
    this.changed();
  }

  pauseQueue(id: string, paused: boolean) {
    const conversation = this.get(id);
    if (!conversation) return;
    this.conversations.set(id, { ...conversation, queuePaused: paused });
    this.changed();
  }

  /** Reserve the turn before IPC: an idle event cannot overtake the send request. */
  sending(id: string) {
    const conversation = this.get(id);
    if (!conversation || conversation.state === 'exited') throw new LocalizedError(messageReference('agents', 'conversationFinished'));
    this.conversations.set(id, { ...conversation, busy: true });
    this.changed();
  }

  sendFailed(id: string) {
    const conversation = this.get(id);
    if (!conversation) return;
    this.conversations.set(id, {
      ...conversation,
      busy: conversation.state === 'working' || conversation.state === 'waitingApproval',
      queuePaused: true,
    });
    this.changed();
  }

  private flushQueues() {
    if (!this.queueSender) return;
    for (const conversation of this.list) {
      const { id, queuedMessages } = conversation;
      if (
        !queuedMessages.length ||
        conversation.queuePaused ||
        conversation.state !== 'idle' ||
        conversation.busy ||
        this.queueDispatches.has(id) ||
        conversation.approvals.length ||
        conversation.items.some(
          (item) => (item.kind === 'question' || item.kind === 'plan') && item.status === 'pending',
        )
      )
        continue;
      const message = queuedMessages[0];
      this.queueDispatches.add(id);
      this.conversations.set(id, {
        ...conversation,
        busy: true,
        queuedMessages: queuedMessages.slice(1),
      });
      this.changed();
      void Promise.resolve()
        .then(() => this.queueSender!(id, message.text))
        .catch((reason) => {
          const current = this.get(id);
          if (!current) return;
          this.conversations.set(id, {
            ...current,
            queuedMessages: [message, ...current.queuedMessages],
            queuePaused: true,
          });
          this.sendFailed(id);
          this.apply(id, [
            { type: 'error', message: '', messageRef: messageReference('agents', 'couldNotSendTheQueueValue', { p0: String(reason) }) },
          ]);
        })
        .finally(() => {
          this.queueDispatches.delete(id);
          this.changed();
        });
    }
  }

  onDraftChange?: () => void;

  getDraft(id: string): string {
    return this.drafts.get(id) ?? '';
  }

  setDraft(id: string, text: string) {
    if (text && this.conversations.has(id)) this.drafts.set(id, text);
    else this.drafts.delete(id);
    this.onDraftChange?.();
  }

  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Stable array, replaced only when a conversation changed. */
  getAll = () => this.list;

  get(id: string): Conversation | undefined {
    return this.conversations.get(id);
  }

  create(id: string, provider: Provider, demo = false, missionId?: string, workerParentId?: string) {
    this.conversations.set(id, {
      missionId, workerParentId,
      id,
      provider,
      demo,
      state: 'starting',
      busy: false,
      queuedMessages: [],
      queuePaused: false,
      items: [],
      approvals: [],
      costUsd: 0,
      models: [],
    });
    this.positions.set(id, new Map());
    this.order.push(id);
    const early = this.early.get(id);
    this.early.delete(id);
    if (early) this.apply(id, early);
    else this.changed();
  }

  reorder(id: string, before: string) {
    if (id === before || !this.conversations.has(id) || !this.conversations.has(before)) return;
    const target = this.order.indexOf(before);
    this.order = this.order.filter(value => value !== id);
    this.order.splice(target, 0, id);
    this.changed();
  }

  remove(id: string) {
    mascot.remove(id);
    this.drafts.delete(id);
    this.imageDrafts.delete(id);
    this.conversations.delete(id);
    this.positions.delete(id);
    this.early.delete(id);
    this.order = this.order.filter((value) => value !== id);
    this.changed();
  }

  clear() {
    mascot.clear();
    this.drafts.clear();
    this.imageDrafts.clear();
    this.early.clear();
    this.conversations.clear();
    this.positions.clear();
    this.order = [];
    this.changed();
  }

  /** Records locally how a plan or question was answered (before the agent confirms). */
  markAnswered(id: string, itemId: string, status: ChatItem['status'], answer?: string) {
    const conversation = this.conversations.get(id);
    const position = this.positions.get(id)?.get(itemId);
    if (!conversation || position === undefined) return;
    const items = conversation.items.slice();
    items[position] = { ...items[position], status, answer };
    this.conversations.set(id, { ...conversation, items });
    this.changed();
  }

  addUser(id: string, text: string, images: string[] = []) {
    this.apply(id, [], [{ id: `user-${++this.sequence}`, kind: 'user', text, images }]);
  }

  apply(id: string, events: AgentEvent[], extra: ChatItem[] = []) {
    const current = this.conversations.get(id);
    const positions = this.positions.get(id);
    if (!current || !positions) {
      const buffered = this.early.get(id) ?? [];
      if (!this.early.has(id) && this.early.size >= 32) return;
      this.early.set(id, buffered.concat(events).slice(-1000));
      return;
    }
    const next: Conversation = { ...current };
    let items: ChatItem[] | null = null;
    const writable = () => (items ??= current.items.slice());
    const upsert = (
      itemId: string,
      create: () => ChatItem,
      update: (item: ChatItem) => ChatItem,
    ) => {
      const list = writable();
      const position = positions.get(itemId);
      if (position === undefined) {
        positions.set(itemId, list.length);
        list.push(update({ ...create(), createdAt: Date.now(), historyOrder: ++this.sequence }));
      } else {
        list[position] = update(list[position]);
      }
    };
    const push = (item: Omit<ChatItem, 'id'>) => {
      const list = writable();
      const itemId = `local-${++this.sequence}`;
      positions.set(itemId, list.length);
      list.push({ id: itemId, createdAt: Date.now(), historyOrder: ++this.sequence, ...item });
    };
    for (const item of extra) push(item);
    for (const event of events) {
      switch (event.type) {
        case 'models':
          next.models = event.models;
          break;
        case 'model':
          next.model = event.model;
          break;
        case 'session':
          next.sessionId = event.sessionId;
          next.model = event.model;
          break;
        case 'state':
          next.state = event.state;
          break;
        case 'turnStarted':
          next.busy = true;
          next.turnDiff = undefined;
          break;
        case 'turnCompleted':
          next.busy = false;
          if (event.status !== 'completed') next.queuePaused = true;
          next.costUsd += event.costUsd ?? 0;
          if (event.status === 'failed')
            push({ kind: 'error', text: event.error ?? messageReference('agents', 'theTurnFailed').fallback, messageRef: event.error ? undefined : messageReference('agents', 'theTurnFailed') });
          else if (event.status === 'interrupted')
            push({ kind: 'notice', text: messageReference('agents', 'turnInterrupted').fallback, messageRef: messageReference('agents', 'turnInterrupted') });
          break;
        case 'userMessage':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'user', text: '' }),
            (item) => ({ ...item, text: event.text }),
          );
          break;
        case 'textDelta':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'assistant', text: '', streaming: true }),
            (item) => ({ ...item, text: item.text + event.text }),
          );
          break;
        case 'message':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'assistant', text: '' }),
            (item) => ({ ...item, text: event.text, streaming: false }),
          );
          break;
        case 'reasoning':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'reasoning', text: '' }),
            (item) => ({ ...item, text: event.text }),
          );
          break;
        case 'toolInput':
          upsert(event.itemId, () => ({ id: event.itemId, kind: 'tool', text: '' }),
            item => ({ ...item, input: event.input }));
          break;
        case 'toolStarted':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'tool', text: '' }),
            (item) => ({
              ...item,
              tool: event.tool,
              title: event.title,
              path: event.path,
              running: true,
            }),
          );
          break;
        case 'toolOutput':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'tool', text: '', running: true, tool: 'other' }),
            (item) => ({ ...item, output: keepTail((item.output ?? '') + event.text) }),
          );
          break;
        case 'toolCompleted':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'tool', text: '', tool: 'other' }),
            (item) => ({
              ...item,
              running: false,
              ok: event.ok,
              completedAt: item.completedAt ?? Date.now(),
              output: event.output == null ? item.output : keepTail(event.output),
            }),
          );
          break;
        case 'fileChanges':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'tool', text: '', tool: 'fileEdit' }),
            (item) => ({ ...item, changes: event.changes }),
          );
          break;
        case 'mode':
          next.mode = event.mode;
          break;
        case 'turnDiff':
          next.turnDiff = event.diff;
          break;
        case 'approval':
          next.approvals = [
            ...next.approvals.filter((approval) => approval.requestId !== event.requestId),
            {
              requestId: event.requestId,
              kind: event.kind,
              title: event.title,
              detail: event.detail,
              description: event.description,
              always: event.always,
              alwaysSuggestions: event.alwaysSuggestions,
              alwaysMessage: event.alwaysMessage,
            },
          ];
          break;
        case 'planProposal':
          upsert(
            event.requestId,
            () => ({ id: event.requestId, kind: 'plan', text: '' }),
            (item) => ({
              ...item,
              text: event.plan,
              path: event.path,
              requestId: event.requestId,
              status: 'pending',
            }),
          );
          break;
        case 'plan':
          upsert(
            event.itemId,
            () => ({ id: event.itemId, kind: 'plan', text: '' }),
            // A plan without a request (Codex, history): it can be put into action.
            (item) => ({ ...item, text: event.text, status: item.status ?? 'ready' }),
          );
          break;
        case 'question':
          upsert(
            event.requestId,
            () => ({ id: event.requestId, kind: 'question', text: '' }),
            (item) => ({
              ...item,
              questions: event.questions,
              requestId: event.requestId,
              status: 'pending',
            }),
          );
          break;
        case 'approvalResolved': {
          next.approvals = next.approvals.filter(
            (approval) => approval.requestId !== event.requestId,
          );
          const position = positions.get(event.requestId);
          const list = items ?? current.items;
          if (position !== undefined && list[position]?.status === 'pending')
            upsert(
              event.requestId,
              () => list[position],
              (item) => ({ ...item, status: 'closed' }),
            );
          break;
        }
        case 'usage':
          next.usage = {
            inputTokens: event.inputTokens,
            outputTokens: event.outputTokens,
            contextWindow: event.contextWindow,
          };
          break;
        case 'notice':
          push({ kind: 'notice', text: event.message, messageRef: event.messageRef });
          break;
        case 'error':
          next.queuePaused = true;
          push({ kind: 'error', text: event.message, messageRef: event.messageRef });
          break;
        case 'exited':
          next.state = 'exited';
          next.busy = false;
          next.queuePaused = true;
          next.approvals = [];
          next.exit = { code: event.code, stderr: event.stderr };
          if (event.code !== 0 && event.code !== null) {
            const message = messageReference('agents', 'theAgentStoppedCodeValueValue', { p0: String(event.code), p1: String(event.stderr ? `\n${event.stderr}` : '') });
            push({
              kind: 'error',
              text: message.fallback,
              messageRef: message,
            });
          }
          break;
      }
    }
    if (items) next.items = items;
    next.firstUserText ??= next.items.find(item => item.kind === 'user')?.text.slice(0, 60);
    this.conversations.set(id, next);
    mascot.onAgentEvents(id, events);
    this.changed();
    this.compact(id);
  }

  private changed() {
    this.list = this.order
      .map((id) => this.conversations.get(id))
      .filter((value): value is Conversation => !!value);
    if (this.pending) return;
    this.pending = true;
    schedule(() => {
      this.pending = false;
      for (const listener of this.listeners) listener();
      this.flushQueues();
    });
  }
}

export const agentStore = new AgentStore();
