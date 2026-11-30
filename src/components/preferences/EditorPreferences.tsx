import { LanguageDomain } from '../../i18n/react.tsx';
import { localeFor } from '../../i18n/index.ts';
import { errorMessage, LocalizedError } from '../../i18n/errors.ts';
import { type DisplayMessage, renderMessage, messageReference } from '../../i18n/index.ts';
import { t } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { useEffect, useState } from 'react';
import { Button, Checkbox, TextArea, TextInput } from '../ui/Controls.tsx';
import { ChoiceGroup } from '../ChoicePicker.tsx';
import { defaultEditorPreferences, type EditorPreferences as Settings } from '../../editorPreferences.ts';
import { desktop, request } from '../../api.ts';
import type { LanguageConfiguration } from '../../languageTypes.ts';

function CommittedInput({ label, value, onCommit, numeric = false }: {
  label: string; value: string; onCommit: (value: string) => void; numeric?: boolean;
}) {
  const [draft, setDraft] = useState(value), [error, setError] = useState<DisplayMessage>('');
  useEffect(() => { setDraft(value); setError(''); }, [value]);
  return <LanguageDomain domain="preferences"><label lang={localeFor('preferences')} data-language-domain="preferences" className="editor-preference-field"><span>{label}</span>
    <TextInput aria-label={label} value={draft} inputMode={numeric ? 'numeric' : undefined} aria-invalid={!!error}
      onChange={event => { setDraft(event.target.value); setError(''); }}
      onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }}
      onBlur={() => { try { onCommit(draft.trim()); setError(''); } catch (error) { setError(errorMessage(error, 'preferences')); } }} />
    {error ? <small role="alert">{renderMessage(error)}</small> : null}
  </label></LanguageDomain>;
}
export default function EditorPreferences({ project, value, autoSave, language, languageInfo, error, onChange, onAutoSave }: {
  project: string; value: Settings; autoSave: boolean; language?: string; languageInfo?: string; error: string;
  onChange: (patch: Partial<Settings>) => boolean; onAutoSave: (enabled: boolean) => boolean;
}) {
  useLocale('preferences');

  const [configuration, setConfiguration] = useState<string | null>(null);
  const [toolStatus, setToolStatus] = useState<DisplayMessage>('');
  const [toolError, setToolError] = useState<DisplayMessage>('');
  const [busy, setBusy] = useState(false);
  const shortcutNames: Record<keyof Settings['shortcuts'], string> = { definition: t('preferences', 'definition'), rename: t('preferences', 'rename'), format: t('preferences', 'formatting'), completion: t('preferences', 'completion') };
  return <LanguageDomain domain="preferences"><div lang={localeFor('preferences')} data-language-domain="preferences" className="editor-preferences">
    <p className="muted small-copy">{t('preferences', 'project')} <strong>{project}</strong>{t('preferences', 'theseSettingsApplyToThisProjectOnly')}</p>
    {error ? <p role="alert" className="inline-error">{renderMessage(error)}</p> : null}
    <section className="preference-section" aria-labelledby="editor-save-title">
      <h3 id="editor-save-title">{t('preferences', 'saving')}</h3>
      <label className="preference-toggle"><Checkbox aria-label={t('preferences', 'saveAutomatically')} checked={autoSave} onChange={event => onAutoSave(event.target.checked)} /><span>{t('preferences', 'saveAutomatically')}<small>{t('preferences', 'afterOneSecondWithoutTypingCtrlSRemainsAvailableAtAny')}</small></span></label>
      <label className="preference-toggle"><Checkbox checked={value.formatOnSave} onChange={event => onChange({ formatOnSave: event.target.checked })} /><span>{t('preferences', 'formatOnSave')}<small>{t('preferences', 'usesTheProjectSFormatterWhenAvailable')}</small></span></label>
      <p className="muted small-copy">{t('preferences', 'draftsCanBeRecoveredAfterAnUnexpectedCloseADiskConflict')}</p>
      {!desktop ? <p className="muted small-copy">{t('preferences', 'thisPreviewOnlyKeepsLocalDraftsNoFilesOnYourMachine')}</p> : null}
    </section>
    <section className="preference-section" aria-labelledby="editor-text-title">
      <h3 id="editor-text-title">{t('preferences', 'readingAndTyping')}</h3>
      <div className="editor-preference-grid">
        <CommittedInput label={t('preferences', 'codeFont')} value={value.fontFamily} onCommit={fontFamily => { if (!fontFamily || fontFamily.length > 255) throw new LocalizedError(messageReference('preferences', 'enterAValidFont')); onChange({ fontFamily }); }} />
        <CommittedInput label={t('preferences', 'textSize')} numeric value={String(value.fontSize)} onCommit={text => { const fontSize = Number(text); if (!Number.isInteger(fontSize) || fontSize < 10 || fontSize > 32) throw new LocalizedError(messageReference('preferences', 'chooseASizeBetween10And32')); onChange({ fontSize }); }} />
      </div>
      <div className="editor-preference-field"><span>{t('preferences', 'defaultIndentation')}</span><ChoiceGroup className="segmented" label={t('preferences', 'indentation')} value={String(value.tabSize)} options={[2, 4, 8].map(size => ({ id: String(size), label: t('preferences', 'valueSpaces', { p0: String(size) }) }))} onChange={size => onChange({ tabSize: Number(size) })} /><small className="muted">{t('preferences', 'theProjectSEditorconfigFileTakesPrecedence')}</small></div>
      <label className="preference-toggle"><Checkbox checked={value.wordWrap === 'on'} onChange={event => onChange({ wordWrap: event.target.checked ? 'on' : 'off' })} /><span>{t('preferences', 'wordWrap')}<small>{t('preferences', 'fitsTheDisplayToTheWidthWithoutChangingTheCode')}</small></span></label>
    </section>
    <details className="preference-section editor-advanced"><summary>{t('preferences', 'editorShortcuts')}</summary>
      <p className="muted small-copy">{t('preferences', 'examplesF12CtrlSpaceAltShiftFConfirmWithEnterOr')}</p>
      <div className="editor-preference-grid">{(Object.keys(shortcutNames) as (keyof Settings['shortcuts'])[]).map(key => <CommittedInput key={key} label={t('preferences', 'shortcutValue', { p0: String(shortcutNames[key].toLowerCase()) })} value={value.shortcuts[key]} onCommit={shortcut => {
        const parts = shortcut.split('+'); const keyName = parts.pop() ?? '';
        if (!parts.every(part => /^(Ctrl|Alt|Shift)$/i.test(part)) || !/^(F(?:[1-9]|1[0-9]|2[0-4])|[a-z]|Space|Enter|Tab|Escape|Delete|Backspace|Home|End|PageUp|PageDown|LeftArrow|RightArrow|UpArrow|DownArrow)$/i.test(keyName)) throw new LocalizedError(messageReference('preferences', 'invalidShortcutExampleCtrlAltF'));
        if (/^ctrl\+(s|p)$/i.test(shortcut)) throw new LocalizedError(messageReference('preferences', 'ctrlSAndCtrlPAreReservedForSavingAndSearching'));
        onChange({ shortcuts: { ...value.shortcuts, [key]: shortcut } });
      }} />)}</div>
    </details>
    <details className="preference-section editor-advanced"><summary>{t('preferences', 'languageTools')}</summary>
      <p className="small-copy">{language ? `${language} · ${languageInfo ?? t('preferences', 'loadedOnDemand')}` : t('preferences', 'openAFileToInspectItsLanguageTool')}</p>
      <p className="muted small-copy">{t('preferences', 'advancedConfigurationForExternalServersAndFormattersItIsNotNeeded')}</p>
      <div className="editor-tool-actions"><Button variant="secondary" disabled={!desktop || busy} onClick={() => {
        setBusy(true); setToolError(''); void request<LanguageConfiguration | null>('language.configuration.get').then(config => setConfiguration(JSON.stringify(config ?? {}, null, 2))).catch(error => setToolError(errorMessage(error, 'preferences'))).finally(() => setBusy(false));
      }}>{t('preferences', 'configureTools')}</Button><Button variant="secondary" disabled={!desktop || !language || busy} onClick={() => {
        setBusy(true); setToolError(''); void request('language.request', { language, method: 'stop' }).then(async () => { const client = await import('../../languageClient.ts'); client.restartLanguageServices(); setToolStatus(messageReference('preferences', 'theToolWillRestartOnTheNextRequest')); }).catch(error => setToolError(errorMessage(error, 'preferences'))).finally(() => setBusy(false));
      }}>{t('preferences', 'restartTool')}</Button></div>
      {configuration !== null ? <div className="editor-tool-config"><label className="editor-preference-field"><span>{t('preferences', 'languageJsonConfiguration')}</span><TextArea aria-label={t('preferences', 'languageConfiguration')} rows={8} value={configuration} onChange={event => { setConfiguration(event.target.value); setToolStatus(''); }} /></label><p className="muted small-copy">{t('preferences', 'saveThisConfigurationExplicitlyToApplyIt')}</p><Button variant="primary" disabled={busy} onClick={() => {
        setBusy(true); setToolError(''); void Promise.resolve().then(() => request('language.configuration.save', { configuration: JSON.parse(configuration) })).then(async () => { const client = await import('../../languageClient.ts'); client.restartLanguageServices(); setToolStatus(messageReference('preferences', 'configurationSaved')); }).catch(error => setToolError(errorMessage(error, 'preferences'))).finally(() => setBusy(false));
      }}>{t('preferences', 'saveConfiguration')}</Button></div> : null}
      {toolError ? <p role="alert" className="inline-error">{renderMessage(toolError)}</p> : null}{toolStatus ? <p role="status">{renderMessage(toolStatus)}</p> : null}
    </details>
    <Button variant="secondary" onClick={() => { if (onChange(defaultEditorPreferences)) onAutoSave(true); }}>{t('preferences', 'restoreEditorSettings')}</Button>
  </div></LanguageDomain>;
}
