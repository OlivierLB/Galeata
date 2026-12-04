import type { ChatItem, Conversation } from './types.ts';
import type { Activity } from '../types.ts';
import { conversationSubagents, delegationExchange } from './subagents.ts';

export interface GroupEntry {
  id: string;
  source: string;
  speaker: string;
  createdAt: number;
  order: number;
  item?: ChatItem;
  text?: string;
  target?: string;
}

/** Explicit ancestry only: another conversation's worker can never enter this group. */
export function groupConversations(parent: Conversation, all: readonly Conversation[]): Conversation[] {
  const related = new Map([[parent.id, parent]]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const child of all) if (child.workerParentId && related.has(child.workerParentId) && !related.has(child.id)) {
      related.set(child.id, child); changed = true;
    }
  }
  return [...related.values()];
}

const exchanges = new WeakMap<ChatItem, ReturnType<typeof delegationExchange>>();
const compare = (a: GroupEntry, b: GroupEntry) => a.createdAt - b.createdAt || a.order - b.order || a.id.localeCompare(b.id);

/** A projection of existing items, with no copied transcripts or transport JSON bubbles. */
export function groupTimeline(parent: Conversation, sources: readonly Conversation[], events: Activity[], participants?: readonly { id: string }[]): GroupEntry[] {
  sources = groupConversations(sources.find(source => source.id === parent.id) ?? parent, sources);
  const result: GroupEntry[] = [];
  const aliases = new Map<string, string>();
  const known = new Set<string>();
  const reported = participants ?? conversationSubagents(parent, events, true);
  for (const agent of reported) known.add(agent.id);
  for (const source of sources) {
    if (source.id !== parent.id) known.add(source.id);
    for (const id of [source.id, source.sessionId, source.missionId]) if (id) aliases.set(id, source.id);
  }
  const replies = new Map<string, Set<string>>();
  const remember = (speaker: string, text: string) => {
    let seen = replies.get(speaker);
    if (!seen) replies.set(speaker, seen = new Set());
    if (seen.has(text)) return false;
    seen.add(text); return true;
  };
  // Authoritative worker messages take priority over snapshots from waits/reports.
  for (const source of sources) if (source.id !== parent.id)
    for (const item of source.items) if (item.kind === 'assistant') remember(source.id, item.text);
  const ids = new Set<string>();
  for (const source of sources) for (const [index, item] of source.items.entries()) {
    const id = `${source.id}:${item.id}`;
    if (ids.has(id)) continue;
    ids.add(id);
    const entry: GroupEntry = { id, source: source.id, speaker: item.kind === 'user' && source.workerParentId ? source.workerParentId : source.id,
      createdAt: item.createdAt ?? 0, order: item.historyOrder ?? index, item };
    if (item.kind === 'user' && source.workerParentId) entry.target = source.id;
    if (item.kind !== 'tool' || item.tool !== 'agent') { result.push(entry); continue; }
    let exchange = exchanges.get(item);
    if (!exchange) { exchange = delegationExchange(item); exchanges.set(item, exchange); }
    if (exchange.outgoing) result.push({ ...entry, id: `${id}:outgoing`, item: undefined, text: exchange.outgoing,
      target: Array.isArray(item.input?.destinations) ? item.input.destinations.filter(value => typeof value === 'string').join(', ') : undefined });
    for (const reply of exchange.replies) {
      const speaker = aliases.get(reply.id) ?? reply.id;
      if (remember(speaker, reply.text)) result.push({ ...entry, id: `${id}:reply:${reply.id}`, speaker,
        createdAt: item.completedAt ?? entry.createdAt, item: undefined, text: reply.text });
    }
    result.push(entry); // Optional command details remain available through text-only mode.
  }
  for (const event of events) {
    const identity = String(event.data.sessionId ?? '');
    const speaker = aliases.get(identity) ?? identity;
    if (event.kind !== 'activity' || (!known.has(identity) && !known.has(speaker)) || !event.message || !remember(speaker, event.message)) continue;
    const id = `activity:${event.id}`;
    if (ids.has(id)) continue;
    ids.add(id);
    result.push({ id, source: speaker, speaker, text: event.message, createdAt: event.createdAt, order: 0 });
  }
  return result.sort(compare);
}

function suffix(id: string) {
  let value = 2166136261;
  for (const character of id) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return (value >>> 0).toString(36);
}
const defaults = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega'];
/** Persistent, bounded naming registry. Late discoveries never rename existing participants. */
export function participantNames(scope: string, participants: readonly { id: string; name?: string }[], storage?: Pick<Storage, 'getItem' | 'setItem'>): Map<string, string> {
  if (!storage) { try { storage = globalThis.localStorage; } catch { /* Optional local storage. */ } }
  const key = 'galeata:group-names:v2';
  let registry: Record<string, Record<string, string>> = {};
  try { registry = JSON.parse(storage?.getItem(key) ?? '{}'); } catch { /* Optional local storage. */ }
  if (!registry || typeof registry !== 'object' || Array.isArray(registry)) registry = {};
  const saved = registry[scope];
  const names = new Map<string, string>(saved && typeof saved === 'object' ? Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === 'string') : []);
  const used = new Set(names.values());
  let changed = false;
  for (const participant of participants) {
    if (names.has(participant.id)) continue;
    const fallback = defaults.find(name => !used.has(name));
    let name = fallback;
    if (!name || used.has(name)) {
      // Keep overflow names short and stable across reloads.
      name = `${name || defaults[names.size % defaults.length]} · ${suffix(participant.id)}`;
    }
    const base = name;
    for (let collision = 2; used.has(name); collision++) name = `${base}-${collision}`;
    names.set(participant.id, name); used.add(name); changed = true;
  }
  if (changed) {
    registry[scope] = Object.fromEntries([...names].slice(-256));
    try { storage?.setItem(key, JSON.stringify(Object.fromEntries(Object.entries(registry).slice(-200)))); } catch { /* Optional local storage. */ }
  }
  return names;
}
