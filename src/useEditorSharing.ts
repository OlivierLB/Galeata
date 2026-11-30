import { errorMessage } from './i18n/errors.ts';
import { type DisplayMessage } from './i18n/index.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getActiveWorkspace, request } from './api.ts';
import { editorSnapshot, type AgentSharing, type EditorSelection } from './editorSharing.ts';
import type { OpenFile, Workspace } from './types.ts';
const disabled: AgentSharing = { editor: false, semantic: false };
export function useEditorSharing(workspace: Workspace | null, tabs: OpenFile[], activePath: string) {
  const [state, setState] = useState({ workspaceId: '', settings: disabled });
  const [error, setError] = useState<DisplayMessage>('');
  const [saving, setSaving] = useState(false);
  const selection = useRef<EditorSelection | null>(null);
  const focusedPath = useRef('');
  const current = useRef({ tabs, activePath }); current.current = { tabs, activePath };
  const workspaceId = workspace?.id ?? '';
  const settings = state.workspaceId === workspaceId ? state.settings : disabled;
  useEffect(() => {
    let disposed = false; selection.current = null; focusedPath.current = ''; setError('');
    if (workspaceId) void request<AgentSharing | null>('editor.sharing.get').then(value => {
      if (!disposed) setState({ workspaceId, settings: { editor: value?.editor === true, semantic: value?.semantic === true } });
    }).catch(reason => { if (!disposed) setError(errorMessage(reason, 'editor')); });
    return () => { disposed = true; };
  }, [workspaceId]);
  useEffect(() => {
    focusedPath.current = activePath;
    if (selection.current?.path !== activePath) selection.current = null;
  }, [activePath, workspaceId]);
  const update = useCallback(async (patch: Partial<AgentSharing>) => {
    if (!workspaceId || getActiveWorkspace()?.id !== workspaceId || saving) return;
    setSaving(true);
    try {
      const value = await request<AgentSharing>('editor.sharing.set', { ...settings, ...patch });
      if (getActiveWorkspace()?.id === workspaceId) { setState({ workspaceId, settings: value }); setError(''); }
    } catch (reason) { setError(errorMessage(reason, 'editor')); }
    finally { setSaving(false); }
  }, [workspaceId, settings, saving]);
  useEffect(() => {
    if (!settings.editor || !workspaceId) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const publish = () => {
      if (disposed || getActiveWorkspace()?.id !== workspaceId) return;
      const { tabs, activePath } = current.current;
      const focused = tabs.some(file => file.path === focusedPath.current) ? focusedPath.current : activePath;
      void request('editor.publish_context', { snapshot: editorSnapshot(tabs, focused, selection.current) }).catch(reason => { if (!disposed) setError(errorMessage(reason, 'editor')); });
    };
    const changed = (event: Event) => {
      const detail = (event as CustomEvent<EditorSelection & { workspaceId: string }>).detail;
      if (detail.workspaceId !== workspaceId) return;
      selection.current = detail; focusedPath.current = detail.path;
      clearTimeout(timer); timer = setTimeout(publish, 250);
    };
    timer = setTimeout(publish, 250);
    const heartbeat = setInterval(publish, 10_000);
    window.addEventListener('galeata:editor-context', changed);
    return () => { disposed = true; clearTimeout(timer); clearInterval(heartbeat); window.removeEventListener('galeata:editor-context', changed); };
  }, [workspaceId, settings.editor]);
  useEffect(() => {
    if (!settings.editor || !workspaceId) return;
    const timer = setTimeout(() => {
      if (getActiveWorkspace()?.id !== workspaceId) return;
      const { tabs, activePath } = current.current;
      const focused = tabs.some(file => file.path === focusedPath.current) ? focusedPath.current : activePath;
      void request('editor.publish_context', { snapshot: editorSnapshot(tabs, focused, selection.current) }).catch(reason => setError(errorMessage(reason, 'editor')));
    }, 300);
    return () => clearTimeout(timer);
  }, [tabs, activePath, settings.editor, workspaceId]);
  return { settings, update, error, saving };
}
