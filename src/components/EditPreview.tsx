import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { useEffect, useRef, useState } from 'react';
import { Button } from './ui/Controls.tsx';
import type { ProposedFileEdit } from '../editorEdits.ts';
export default function EditPreview({ title, files, onApply, onClose }: {
  title: string; files: ProposedFileEdit[]; onApply: (files: ProposedFileEdit[]) => Promise<void>; onClose: () => void;
}) {
  useLocale('editor');

  const [selected, setSelected] = useState(() => new Set(files.map(file => file.path)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <LanguageDomain domain="editor"><dialog lang={localeFor('editor')} data-language-domain="editor" ref={dialog} className="edit-preview" aria-label={title} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}><section>
    <h2>{title}</h2><p>{t('editor', 'reviewTheChangesAndChooseWhichFilesToEditVersionsWill')}</p>
    <div className="edit-preview-files">{files.map(file => <details key={file.path} open={files.length === 1}>
      <summary><label><input type="checkbox" checked={selected.has(file.path)} onChange={event => setSelected(previous => {
        const next = new Set(previous); if (event.target.checked) next.add(file.path); else next.delete(file.path); return next;
      })} />{file.path}</label></summary>
      <div className="edit-preview-columns"><div><h3>{t('editor', 'before')}</h3><pre>{file.before}</pre></div><div><h3>{t('editor', 'after')}</h3><pre>{file.after}</pre></div></div>
    </details>)}</div>
    {error ? <p role="alert">{renderMessage(error)}</p> : null}
    <div className="dialog-actions"><Button disabled={busy} onClick={onClose}>{t('editor', 'cancel')}</Button><Button disabled={busy || !selected.size} onClick={() => {
      setBusy(true); setError(''); void onApply(files.filter(file => selected.has(file.path))).then(onClose).catch(error => setError(errorMessage(error, 'editor'))).finally(() => setBusy(false));
    }}>{busy ? t('editor', 'applying') : t('editor', 'applyChanges')}</Button></div>
  </section></dialog></LanguageDomain>;
}
