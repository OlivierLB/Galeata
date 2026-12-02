import type { ChatItem } from './types.ts';
/** Only explicit failures with identical command labels; no inference about semantic progress. */
export function repeatedFailure(items: ChatItem[]): string | null {
  const counts = new Map<string, number>();
  for (const item of currentTask(items)) {
    if (item.changes?.length || item.tool === 'fileEdit') counts.clear();
    if (item.kind !== 'tool' || item.tool !== 'command' || item.running || item.ok === undefined) continue;
    const key = (item.title ?? item.text).trim();
    if (!key || key.length > 1000) continue;
    if (item.ok) counts.delete(key);
    else counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].find(([, count]) => count >= 3)?.[0] ?? null;
}
/** Repeated identical read/search observations are a diagnostic hint, not proof of no progress. */
export function repeatedObservation(items: ChatItem[]): string | null {
  const counts = new Map<string, number>();
  if (!repeatedFailure(items)) return null;
  for (const item of currentTask(items)) {
    if (item.changes?.length || item.tool === 'fileEdit') counts.clear();
    if (!['fileRead', 'search'].includes(item.tool ?? '') || item.running || item.ok !== true || !item.output) continue;
    const title = (item.title ?? item.text).slice(0, 1000);
    const key = JSON.stringify([title, item.output.slice(-2000)]);
    counts.set(key, (counts.get(key) ?? 0) + 1);

  }
  const found = [...counts].find(([,count]) => count >= 6);
  return found ? (JSON.parse(found[0]) as string[])[0] : null;
}
function currentTask(items: ChatItem[]): ChatItem[] {
  const bounded = items.slice(-64);
  const user = bounded.map(item => item.kind).lastIndexOf('user');
  return bounded.slice(user < 0 ? 0 : user + 1);
}
export function delivery(items: ChatItem[]) {
  return { checks: currentTask(items).filter(item => item.kind === 'tool' && item.tool === 'command'
    && !item.running && item.ok !== undefined && !!item.output?.trim()
    && /^(?:rtk\s+)?(?:npm (?:test|run (?:test[\w:-]*|build|check|i18n:check))|cargo (?:test|check|clippy)|python3? -m (?:pytest|unittest)|npx (?:vitest|playwright) test)(?:\s|$)/.test((item.title ?? item.text).trim())).slice(-8) };
}
