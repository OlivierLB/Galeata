import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { textPrefix } from '../editorSharing.ts';
import { getActiveWorkspace } from '../api.ts';
import { TextArea } from './ui/Controls.tsx';
import { useRef } from 'react';
import type { OpenFile } from '../types.ts';

/** Recovery view if a worker or editor asset cannot load. Never discards the open buffer. */
export default function SimpleEditor({
  file,
  diff,
  onChange,
}: {
  file: OpenFile;
  diff?: { original: string; modified: string };
  onChange: (content: string) => void;
  onSave: () => void;
  line?: number;
}) {
  useLocale('editor');

  const numbers = useRef<HTMLPreElement>(null);
  if (diff)
    return (
      <LanguageDomain domain="editor"><div lang={localeFor('editor')} data-language-domain="editor" className="simple-diff">
        <p className="editor-fallback-notice">{t('editor', 'simpleEditorMonacoCouldNotBeLoaded')}</p>
        <div>
          <section>
            <h3>{t('editor', 'originalVersion')}</h3>
            <pre>{diff.original}</pre>
          </section>
          <section>
            <h3>{t('editor', 'modifiedVersion')}</h3>
            <pre>{diff.modified}</pre>
          </section>
        </div>
      </div></LanguageDomain>
    );
  return (
    <LanguageDomain domain="editor"><div lang={localeFor('editor')} data-language-domain="editor" className="simple-editor">
      <div className="editor-fallback-notice"> {t('editor', 'simpleEditorMonacoCouldNotBeLoaded')} </div>
      <div className="simple-editor-body">
        <pre ref={numbers} aria-hidden="true">
          {file.content
            .split('\n')
            .map((_, index) => index + 1)
            .join('\n')}
        </pre>
        <TextArea
          spellCheck={false}
          aria-label={t('editor', 'editorValue', { p0: String(file.path) })}
          value={file.content}
          onScroll={(event) => {
            if (numbers.current) numbers.current.scrollTop = event.currentTarget.scrollTop;
          }}
          onSelect={event => {
            const input = event.currentTarget;
            const position = (offset: number) => { const lines = input.value.slice(0, offset).split('\n'); return { line: lines.length, column: lines[lines.length - 1].length + 1 }; };
            const start = position(input.selectionStart), end = position(input.selectionEnd);
            window.dispatchEvent(new CustomEvent('galeata:editor-context', { detail: {
              workspaceId: getActiveWorkspace()?.id, path: file.path, startLine: start.line, startColumn: start.column,
              endLine: end.line, endColumn: end.column, text: textPrefix(input.value.slice(input.selectionStart, input.selectionEnd), 4000),
            } }));
          }}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div></LanguageDomain>
  );
}
