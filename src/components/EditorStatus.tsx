import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import type { OpenFile } from '../types.ts';
import { Button } from './ui/Controls.tsx';
import { ChoicePicker } from './ChoicePicker.tsx';
import { languageExtensions } from '../domain.ts';
export default function EditorStatus({ file, editable, native, autoSave, phase, localDraftSaved, draftError, onPreferences, onRetry, onLanguage }: {
  file: OpenFile; editable: boolean; native: boolean; autoSave: boolean; phase?: 'saving' | 'error';
  localDraftSaved: boolean; draftError: string; onPreferences: () => void; onRetry: () => void; onLanguage: (language: string) => void;
}) {
  useLocale('editor');

  const dirty = file.content !== file.savedContent;
  const label = !editable ? t('editor', 'readOnly') : file.external ? t('editor', 'diskConflict') : phase === 'error' ? t('editor', 'saveFailed')
    : phase === 'saving' ? t('editor', 'saving') : !native ? dirty ? draftError ? t('editor', 'localDraftNotSaved') : localDraftSaved ? t('editor', 'localDraftSaved') : t('editor', 'savingDraft') : t('editor', 'sampleFile')
    : dirty ? t('editor', 'unsavedChanges') : t('editor', 'saved');
  return <LanguageDomain domain="editor"><footer lang={localeFor('editor')} data-language-domain="editor" className="editor-file-status" aria-label={t('editor', 'fileStatus')}>
    <div className="editor-save-state"><span role="status" aria-live="polite" title={file.path} className={phase === 'error' || file.external ? 'editor-save-error' : ''}>{label}</span>
      {editable && native && phase === 'error' ? <Button className="text-button" onClick={onRetry}>{t('editor', 'retry')}</Button> : null}
      {draftError ? <span role="alert" className="editor-save-error">{renderMessage(draftError)}</span> : null}
    </div>
    <div className="editor-file-options">
      <Button className="text-button" title={t('editor', 'projectSavePreferences')} onClick={onPreferences}>{!native ? t('editor', 'preview') : autoSave ? t('editor', 'autoSave') : t('editor', 'manualSave')}</Button>
      <ChoicePicker className="editor-language-picker" label={t('editor', 'fileLanguage')} disabled={!editable} value={file.language} options={Object.keys(languageExtensions).sort().map(language => ({ id: language, label: language }))} onChange={onLanguage} />
    </div>
  </footer></LanguageDomain>;
}
