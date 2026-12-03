import type { ChatItem, Conversation } from './types.ts';
import type { HistoryPage } from './store.ts';

export interface GroupPage { sources: Conversation[]; hasMore: boolean }
const compare = (a: ChatItem, b: ChatItem) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || (a.historyOrder ?? 0) - (b.historyOrder ?? 0) || a.id.localeCompare(b.id);

/** K-way archive merge. At most one archive page per participant is buffered. */
export class GroupHistory {
  private cursors: { source: Conversation; items: ChatItem[]; before?: number; hasMore: boolean }[];
  private read: (id: string, before?: number) => Promise<HistoryPage>;
  private cutoff?: { createdAt: number; order: number; id: string };
  constructor(sources: readonly Conversation[], read: (id: string, before?: number) => Promise<HistoryPage>, cutoff?: { createdAt: number; order: number; id: string }) {
    this.read = read; this.cutoff = cutoff;
    this.cursors = sources.map(source => ({ source: { ...source, items: [] }, items: [...source.items].sort(compare), hasMore: !!source.historyArchived }));
  }
  async next(count = 100): Promise<GroupPage> {
    const selected = new Map<string, ChatItem[]>();
    for (let index = 0; index < count; index++) {
      await Promise.all(this.cursors.map(async cursor => {
        if (cursor.items.length || !cursor.hasMore) return;
        const page = await this.read(cursor.source.id, cursor.before);
        cursor.items = [...page.items].sort(compare);
        cursor.before = page.before;
        cursor.hasMore = page.hasMore;
      }));
      const cursor = this.cursors.filter(value => value.items.length).sort((a, b) => ((b.items.at(-1)!.createdAt ?? 0) - (a.items.at(-1)!.createdAt ?? 0) || (b.items.at(-1)!.historyOrder ?? 0) - (a.items.at(-1)!.historyOrder ?? 0) || `${b.source.id}:${b.items.at(-1)!.id}`.localeCompare(`${a.source.id}:${a.items.at(-1)!.id}`)))[0];
      if (!cursor) break;
      const items = selected.get(cursor.source.id) ?? [];
      const item = cursor.items.pop()!;
      if (this.cutoff && ((item.createdAt ?? 0) > this.cutoff.createdAt ||
        ((item.createdAt ?? 0) === this.cutoff.createdAt && ((item.historyOrder ?? 0) > this.cutoff.order ||
          ((item.historyOrder ?? 0) === this.cutoff.order && `${cursor.source.id}:${item.id}` >= this.cutoff.id))))) { index--; continue; }
      items.push(item); selected.set(cursor.source.id, items);
    }
    return { sources: this.cursors.map(cursor => ({ ...cursor.source, items: (selected.get(cursor.source.id) ?? []).reverse() })),
      hasMore: this.cursors.some(cursor => cursor.items.length || cursor.hasMore) };
  }
}
