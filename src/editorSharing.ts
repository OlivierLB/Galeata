import type { OpenFile } from './types.ts';
export interface EditorSelection { path: string; startLine: number; startColumn: number; endLine: number; endColumn: number; text?: string }
export interface AgentSharing { editor: boolean; semantic: boolean }
/** Avoid unpaired surrogates when a UTF-16 budget cuts an emoji in half. */
export function textPrefix(value: string, limit: number) {
  const prefix = value.slice(0, Math.max(0, limit));
  const last = prefix.charCodeAt(prefix.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? prefix.slice(0, -1) : prefix;
}
/** Bounded snapshot; dirty buffers and the focused file take priority. */
export function editorSnapshot(tabs: OpenFile[], activePath: string, selection: EditorSelection | null) {
  let remaining = 32_000;
  const ordered = [...tabs].sort((a, b) => Number(b.path === activePath) - Number(a.path === activePath) || Number(b.content !== b.savedContent) - Number(a.content !== a.savedContent));
  const buffers = ordered.slice(0, 20).map(file => {
    const content = textPrefix(file.content, Math.min(16_000, remaining)); remaining -= content.length;
    return { path: file.path, language: file.language, dirty: file.content !== file.savedContent, content, truncated: content.length !== file.content.length };
  });
  return { activePath: activePath || null, buffers, truncated: ordered.length > buffers.length,
    selection: selection && tabs.some(file => file.path === selection.path) ? { ...selection, text: selection.text === undefined ? undefined : textPrefix(selection.text, 4000) } : null };
}
