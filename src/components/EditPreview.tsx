import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { useState } from 'react';
import DialogSurface from './DialogSurface.tsx';
import { Button } from './ui/Controls.tsx';
import type { ProposedFileEdit } from '../editorEdits.ts';
export default function EditPreview({ title, files, onApply, onClose, readOnly = false }: {
  readOnly?: boolean; title: string; files: ProposedFileEdit[]; onApply: (files: ProposedFileEdit[]) => Promise<void>; onClose: () => void;
}) {
  useLocale('editor');

  const [selected, setSelected] = useState(() => new Set(files.map(file => file.path)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  return <LanguageDomain domain="editor"><DialogSurface lang={localeFor('editor')} data-language-domain="editor" className="edit-preview" aria-label={title} onDismiss={() => { if (!busy) onClose(); }}><section>
    <h2>{title}</h2>{!readOnly ? <p>{t('editor', 'reviewTheChangesAndChooseWhichFilesToEditVersionsWill')}</p> : null}
    <div className="edit-preview-files">{files.map(file => <details key={file.path} open={files.length === 1}>
      <summary><label><input type="checkbox" disabled={readOnly} checked={selected.has(file.path)} onChange={event => setSelected(previous => {
        const next = new Set(previous); if (event.target.checked) next.add(file.path); else next.delete(file.path); return next;
      })} />{file.path}</label></summary>
      <div className="edit-preview-columns"><div><h3>{t('editor', 'before')}</h3><pre>{file.before}</pre></div><div><h3>{t('editor', 'after')}</h3><pre>{file.after}</pre></div></div>
    </details>)}</div>
    {error ? <p role="alert">{renderMessage(error)}</p> : null}
    <div className="dialog-actions"><Button disabled={busy} onClick={onClose}>{t('editor', 'cancel')}</Button>{!readOnly ? <Button disabled={busy || !selected.size} onClick={() => {
      setBusy(true); setError(''); void onApply(files.filter(file => selected.has(file.path))).then(onClose).catch(error => setError(errorMessage(error, 'editor'))).finally(() => setBusy(false));
    }}>{busy ? t('editor', 'applying') : t('editor', 'applyChanges')}</Button> : null}</div>
  </section></DialogSurface></LanguageDomain>;
}
