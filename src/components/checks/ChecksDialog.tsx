import { LanguageDomain } from '../../i18n/react.tsx';
import { errorMessage } from '../../i18n/errors.ts';
import { type DisplayMessage, messageReference } from '../../i18n/index.ts';
import { t, renderMessage, storedMessage } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { Text, Button, Select, TextInput, Checkbox } from '../ui/Controls.tsx';
import { formatCommand } from '../../checks/command.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { desktop, request } from '../../api.ts';
import { useCheckRuns } from '../../checks/useCheckRuns.ts';
import type { CheckCatalogue, CheckConfiguration, CheckDefinition } from '../../checks/types.ts';
import { checkLabel } from '../../checks/types.ts';
import ModalDialog from '../ModalDialog.tsx';
import CheckEditor from './CheckEditor.tsx';
import CheckResults from './CheckResults.tsx';

export default function ChecksDialog({ workspaceId, dirty = false, onClose }: {
  workspaceId: string; dirty?: boolean; onClose: () => void;
}) {
  useLocale('checks');

  const [catalogue, setCatalogue] = useState<CheckCatalogue | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const { runs, error: runError, refresh: refreshRuns } = useCheckRuns(workspaceId);
  const [query, setQuery] = useState('');
  const [profile, setProfile] = useState('');
  const [configuration, setConfiguration] = useState<CheckConfiguration>({});
  const configRef = useRef<CheckConfiguration>({});
  const committed = useRef<CheckConfiguration>({});
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const [editor, setEditor] = useState<CheckDefinition | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  const onError = useCallback((reason: unknown) => setError(errorMessage(reason, 'checks')), []);
  const save = (next: CheckConfiguration) => {
    configRef.current = next; setConfiguration(next);
    const operation = saving.current.catch(() => {}).then(() => request('checks.configure', next as Record<string, unknown>))
      .then(value => { committed.current = next; return value; })
      .catch(reason => {
        if (configRef.current === next) {
          configRef.current = committed.current; setConfiguration(committed.current);
          setSelected(committed.current.selected ?? []);
        }
        throw reason;
      });
    saving.current = operation;
    return operation;
  };
  const loadCatalogue = useCallback(async () => {
    const value = await request<CheckCatalogue>('checks.catalog');
    setCatalogue(value);
    const config = value.configuration ?? {};
    configRef.current = config; committed.current = config; setConfiguration(config);
    setSelected((config.selected ?? []).filter(id => value.checks.some(check => check.definition.id === id)));
  }, []);
  useEffect(() => { void loadCatalogue().catch(onError); }, [loadCatalogue, onError]);
  const choose = (ids: string[]) => {
    if (ids.length > 32) { setError(messageReference('checks', 'youCanSelectUpTo32Checks')); return; }
    setSelected(ids); setError('');
    void save({ ...configRef.current, selected: ids }).catch(onError);
  };
  const active = runs.some(run => run.active);
  const profileNames = Object.keys(configuration.profiles ?? {});
  const filtered = catalogue?.checks.filter(item => `${checkLabel(item.definition, 'name')} ${item.definition.cwd} ${checkLabel(item.definition, 'category')}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())) ?? [];
  return <LanguageDomain domain="checks"><ModalDialog title={t('checks', 'testsAndChecks')} closeLabel={t('checks', 'closeTestsAndChecks')} className="checks-dialog" onClose={onClose}>
    {!desktop ? <Text tone="muted" className="small-copy">{t('checks', 'previewSamplesAreConfigurableNoCommandsAreExecuted')}</Text> : null}
    {dirty ? <p className="inline-error">{t('checks', 'someFilesAreNotSavedChecksUseTheContentsCurrentlyOn')}</p> : null}
    {error || runError ? <p role="alert" className="inline-error">{renderMessage(error || runError)}</p> : null}
    <section className="preference-section">
      <div className="checks-toolbar"><h3>{t('checks', 'projectChecks')}</h3>
        <Button className="text-button" disabled={busy} onClick={() => void saving.current.then(loadCatalogue).catch(onError)}>{t('checks', 'refresh')}</Button>
        <Button className="text-button" onClick={() => setEditor('new')}>{t('checks', 'addCheck')}</Button>
      </div>
      <TextInput className="checks-search" aria-label={t('checks', 'searchChecks')} placeholder={t('checks', 'searchForACheckOrSubproject')} value={query} onChange={event => setQuery(event.target.value)} />
      <div className="checks-toolbar">
        <Button className="text-button" onClick={() => choose(filtered.filter(item => item.available).map(item => item.definition.id).slice(0, 32))}>{t('checks', 'selectVisibleChecks')}</Button>
        <Button className="text-button" onClick={() => choose([])}>{t('checks', 'deselectAll')}</Button>
        <Select aria-label={t('checks', 'loadACheckProfile')} disabled={!profileNames.length} value="" onChange={event => {
          const ids = configuration.profiles?.[event.target.value] ?? [];
          const known = ids.filter(id => catalogue?.checks.some(item => item.definition.id === id));
          choose(known);
          if (known.length !== ids.length) setError(messageReference('checks', 'someChecksInThisProfileNoLongerExistReviewTheSelection'));
        }}><option value="">{profileNames.length ? t('checks', 'loadAProfile') : t('checks', 'noSavedProfiles')}</option>{profileNames.map(name => <option key={name} value={name}>{name}</option>)}</Select>
      </div>
      {!catalogue ? <p className="muted">{t('checks', 'readingProjectConfigurations')}</p> : null}
      <div className="checks-catalogue">
        {filtered.map(({ definition: check, available }) => <article key={check.id} className="check-option">
          <div><label><Checkbox checked={selected.includes(check.id)} disabled={!available} onChange={event => choose(event.target.checked ? [...selected, check.id] : selected.filter(id => id !== check.id))} />
            <strong>{checkLabel(check, 'name')}</strong></label><span className="muted small-copy">{check.cwd || t('checks', 'root')} · {checkLabel(check, 'category')} · {available ? t('checks', 'programAvailable') : t('checks', 'programNotFoundValue', { p0: String(check.program) })}</span></div>
          <details><summary>{t('checks', 'commandAndSource')}</summary><code>{formatCommand(check.program, check.args)}</code>
            <p className="small-copy">{t('checks', 'source')} {checkLabel(check, 'origin')} {t('checks', 'timeout')} {check.timeout} {t('checks', 'sCheckDependenciesAreVerifiedAtRuntime')}</p>
            <Button className="text-button" onClick={() => setEditor(check)}>{t('checks', 'editThisCheck')}</Button>
            {(configuration.custom ?? []).some(value => value.id === check.id) ? <Button className="text-button" onClick={() => {
              void save({ ...configRef.current, custom: configRef.current.custom?.filter(value => value.id !== check.id) }).then(loadCatalogue).catch(onError);
            }}>{t('checks', 'removeCustomization')}</Button> : null}
          </details>
        </article>)}
        {catalogue && !filtered.length ? <p className="muted">{t('checks', 'noChecksFoundAddYourToolSCommand')}</p> : null}
      </div>
      {catalogue ? <Text tone="muted" className="small-copy">{storedMessage(catalogue.scope, catalogue.scopeMessage)}</Text> : null}
      <h3>{t('checks', 'saveAProfile')}</h3>
      <Text tone="muted" className="small-copy">{t('checks', 'aProfileRemembersTheSelectedChecksForOneClickAccessSelect')}</Text>
      <div className="checks-toolbar"><TextInput aria-label={t('checks', 'checkProfileName')} placeholder={t('checks', 'profileNameQuickBeforeCommit')} maxLength={60} value={profile} onChange={event => setProfile(event.target.value)} />
        <Button className="text-button" disabled={!profile.trim() || !selected.length} onClick={() => {
          const profiles = { ...configRef.current.profiles, [profile.trim()]: selected };
          if (Object.keys(profiles).length > 20) { setError(messageReference('checks', 'youCanSaveUpTo20Profiles')); return; }
          void save({ ...configRef.current, profiles }).then(() => setProfile('')).catch(onError);
        }}>{t('checks', 'saveProfile')}</Button>
      </div>
    </section>
    {editor ? <CheckEditor initial={editor === 'new' ? undefined : editor} onCancel={() => setEditor(null)} onSave={async check => {
      const custom = [...(configRef.current.custom ?? []).filter(value => value.id !== check.id), check];
      await save({ ...configRef.current, custom }); await loadCatalogue(); setEditor(null);
    }} /> : null}
    <div className="checks-launch">
      <Text tone="muted" className="small-copy">{t('checks', 'runLocallyByGaleataOneCommandAtATimeAcrossWindows')}</Text>
      <Button variant="primary" disabled={!desktop || busy || active || !selected.length} onClick={() => {
        setBusy(true); setError('');
        void saving.current.catch(() => {}).then(() => request('checks.start', { ids: selected }))
          .then(() => refreshRuns(true))
          .catch(onError).finally(() => setBusy(false));
      }}>{busy ? t('checks', 'preparing') : active ? t('checks', 'currentSelection') : t('checks', 'runValueValue', { p0: String(selected.length), p1: String(selected.length === 1 ? t('checks', 'check') : t('checks', 'checks')) })}</Button>
      <Text tone="muted" className="small-copy">{t('checks', 'closingThisWindowLeavesChecksRunningResultsRemainAvailableHere')}</Text>
    </div>
    <CheckResults runs={runs} onError={onError} onRerun={choose} onCancel={async id => { await request('checks.cancel', { id }); }} />
  </ModalDialog></LanguageDomain>;
}
