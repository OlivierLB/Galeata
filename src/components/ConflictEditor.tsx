// Reuse the editor's worker setup, language registrations and Galeata themes.
import './EditorSurface.tsx';
import * as monaco from 'monaco-editor';
import { useEffect, useRef } from 'react';
import { languageFor } from '../domain.ts';
import { getActiveWorkspace } from '../api.ts';
import { readEditorPreferences } from '../editorPreferences.ts';
import { readUiNumber } from '../uiTokens.ts';
import { conflictBlocks } from '../gitConflicts.ts';

export default function ConflictEditor({ path, value, readOnly = false, label, revealOffset, onChange }: {
  path: string; value: string; readOnly?: boolean; label: string; revealOffset?: number; onChange?: (value: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const change = useRef(onChange); change.current = onChange;
  useEffect(() => {
    if (!container.current) return;
    const model = monaco.editor.createModel(value, languageFor(path, value));
    const preferences = readEditorPreferences(getActiveWorkspace()?.id ?? '');
    const instance = monaco.editor.create(container.current, {
      model, readOnly, ariaLabel: label, automaticLayout: true,
      theme: document.documentElement.dataset.theme === 'night' ? 'galeata-night' : 'galeata',
      fontSize: preferences.fontSize, fontFamily: preferences.fontFamily, tabSize: preferences.tabSize,
      lineHeight: readUiNumber('--editor-line-height'),
      minimap: { enabled: false }, scrollBeyondLastLine: false, wordWrap: preferences.wordWrap,
    });
    editor.current = instance;
    const listener = model.onDidChangeContent(() => change.current?.(model.getValue()));
    return () => { listener.dispose(); instance.dispose(); model.dispose(); editor.current = null; };
    // Each pane is keyed by file; update its model without losing undo history.
  }, []);
  useEffect(() => {
    const instance = editor.current;
    const model = instance?.getModel();
    if (!instance || !model) return;
    instance.updateOptions({ ariaLabel: label, readOnly });
    if (value !== model.getValue()) {
      instance.executeEdits('conflict-choice', [{ range: model.getFullModelRange(), text: value }]);
      instance.pushUndoStop();
    }
    const decorations = instance.createDecorationsCollection(conflictBlocks(value).map(block => ({
      range: monaco.Range.fromPositions(model.getPositionAt(block.start), model.getPositionAt(block.end)),
      options: { isWholeLine: true, className: 'merge-conflict-block' },
    })));
    return () => decorations.clear();
  }, [value, label, readOnly]);
  useEffect(() => {
    if (revealOffset === undefined) return;
    const instance = editor.current;
    const position = instance?.getModel()?.getPositionAt(revealOffset);
    if (instance && position) { instance.revealPositionInCenter(position); instance.setPosition(position); }
  }, [revealOffset]);
  return <div ref={container} className="conflict-code-editor" aria-label={label} />;
}
