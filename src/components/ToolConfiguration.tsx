import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { type DisplayMessage, renderMessage, messageReference } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Text, Button, Select, TextArea, TextInput } from './ui/Controls.tsx';
import { useEffect, useRef, useState } from 'react';
import { desktop, request } from '../api.ts';

function scopeLabel(scope: string) {
  return scope === 'project' ? t('integrations', 'project') : scope === 'user' ? t('integrations', 'user') : scope === 'project-shared' ? t('integrations', 'projectShared') : scope === 'user-shared' ? t('integrations', 'userShared') : scope === 'plugin' ? t('integrations', 'installedPlugins') : scope;
}
interface Source { id: string; name: string; path: string; scope: string; category: string; editable: boolean; reason: string }
interface Document { content: string; stamp: string }
const categories: Record<string, string> = { get settings() { return t('integrations', 'settingsHooksAndMcp'); }, get skills() { return t('integrations', 'skills'); }, get agents() { return t('integrations', 'agents'); }, get hooks() { return t('integrations', 'hooks'); }, get commands() { return t('integrations', 'commands'); }, get rules() { return t('integrations', 'rules'); }, get instructions() { return t('integrations', 'instructions'); }, mcp: 'MCP', get plugins() { return t('integrations', 'plugins'); } };

export default function ToolConfiguration({ onConnect }: { onConnect: (provider: string) => void }) {
  useLocale('integrations');

  const [provider, setProvider] = useState('codex');
  const [entries, setEntries] = useState<Source[]>([]);
  const [selected, setSelected] = useState<Source | null>(null);
  const [document, setDocument] = useState<Document | null>(null);
  const [content, setContent] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [scope, setScope] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  const [notice, setNotice] = useState<DisplayMessage>('');
  const [limited, setLimited] = useState(false);
  const generation = useRef(0);
  const dirty = document !== null && content !== document.content;
  const discard = () => !dirty || window.confirm(t('integrations', 'discardUnsavedChanges'));
  const fail = (reason: unknown) => setError(errorMessage(reason, 'integrations'));
  const refresh = async (tool = provider) => {
    const version = ++generation.current;
    setLoading(true); setError(''); setSelected(null); setDocument(null); setContent(''); setNotice('');
    try {
      const result = await request<{ entries: Source[]; limited: boolean }>('tools.config.list', { provider: tool });
      if (version !== generation.current) return;
      setEntries(result.entries); setLimited(result.limited);
    } catch (reason) { if (version === generation.current) fail(reason); }
    finally { if (version === generation.current) setLoading(false); }
  };
  useEffect(() => { void refresh(); return () => { generation.current++; }; }, []);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty]);
  const open = async (source: Source) => {
    if (saving || !discard()) return;
    const version = ++generation.current;
    setSelected(source); setDocument(null); setContent(''); setError(''); setNotice(''); setLoading(true);
    try {
      const value = await request<Document>('tools.config.read', { provider, id: source.id });
      if (version === generation.current) { setDocument(value); setContent(value.content); }
    } catch (reason) { if (version === generation.current) fail(reason); }
    finally { if (version === generation.current) setLoading(false); }
  };
  const filtered = entries.filter(source => (!category || source.category === category)
    && (!scope || source.scope.startsWith(scope))
    && `${source.name} ${source.path}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <LanguageDomain domain="integrations"><section lang={localeFor('integrations')} data-language-domain="integrations" className="tool-configuration" aria-label={t('integrations', 'aiToolConfiguration')}>
    <header><h1>{t('integrations', 'aiTools')}</h1><p className="muted">{t('integrations', 'inspectInstalledSourcesAndEditYourCodexAndClaudeCodeConfigurations')}</p></header>
    {!desktop ? <p className="muted">{t('integrations', 'previewSampleFilesNoLocalConfigurationIsChanged')}</p> : null}
    <section aria-label={t('integrations', 'connectAiTools')}>
      <h2>{t('integrations', 'connection')}</h2>
      <p className="muted">{t('integrations', 'oneToolIsEnoughSignInThroughTheIntegratedTerminalThen')}</p>
      {['codex', 'claude'].map(tool => <Button key={tool} variant="primary" disabled={!desktop} onClick={() => onConnect(tool)}> {t('integrations', 'signInTo')} {tool === 'codex' ? t('integrations', 'codex') : t('integrations', 'claudeCode')}
      </Button>)}
      <Text tone="muted" className="small-copy">{t('integrations', 'theToolMustBeInstalledFollowTheLinkAndInstructionsIn')}</Text>
    </section>
    <div className="tools-filters">
      <label>{t('integrations', 'tool')}<Select aria-label={t('integrations', 'toolToConfigure')} value={provider} disabled={saving} onChange={event => {
        if (!discard()) return; setProvider(event.target.value); void refresh(event.target.value);
      }}><option value="codex">{t('integrations', 'codex')}</option><option value="claude">{t('integrations', 'claudeCode')}</option></Select></label>
      <label>{t('integrations', 'type')}<Select aria-label={t('integrations', 'configurationType')} value={category} onChange={event => setCategory(event.target.value)}><option value="">{t('integrations', 'allTypes')}</option>{Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></label>
      <label>{t('integrations', 'scope')}<Select aria-label={t('integrations', 'configurationScope')} value={scope} onChange={event => setScope(event.target.value)}><option value="">{t('integrations', 'allScopes')}</option><option value="project">{t('integrations', 'project')}</option><option value="user">{t('integrations', 'user')}</option><option value="plugin">{t('integrations', 'installedPlugins')}</option></Select></label>
      <TextInput aria-label={t('integrations', 'searchConfigurations')} placeholder={t('integrations', 'searchForANameOrPath')} value={query} onChange={event => setQuery(event.target.value)} />
      <Button className="text-button" disabled={loading || saving} onClick={() => { if (discard()) void refresh(); }}>{t('integrations', 'refresh')}</Button>
    </div>
    <Text tone="muted" className="small-copy">{t('integrations', 'hooksAndMcpServersCanBeDefinedInSettingsThisList')}</Text>
    {limited ? <p role="status">{t('integrations', 'inventoryLimitedTo600FilesAnd4000FoldersSomeSources')}</p> : null}
    {error ? <p role="alert" className="inline-error">{renderMessage(error)}</p> : null}
    {notice ? <p role="status">{renderMessage(notice)}</p> : null}
    <div className="tools-browser">
      <div className="tools-sources" aria-label={t('integrations', 'configurationSources')}>
        {loading && !selected ? <p className="muted">{t('integrations', 'findingConfigurationSources')}</p> : null}
        {filtered.map(source => <Button className={`tool-source ${selected?.id === source.id ? 'active' : ''}`} key={source.id} disabled={saving} aria-pressed={selected?.id === source.id} onClick={() => void open(source)}>
          <strong>{source.name}</strong><span>{categories[source.category] ?? source.category} · {scopeLabel(source.scope)}</span><small>{source.path}</small>{!source.editable ? <small>{t('integrations', 'readOnly')}</small> : null}
        </Button>)}
        {!loading && !filtered.length ? <p className="muted">{t('integrations', 'noSourcesMatchTheseCriteria')}</p> : null}
      </div>
      <section className="tools-document" aria-label={t('integrations', 'configurationFile')}>
        {selected ? <>
          <h2>{selected.name}</h2><p className="small-copy tools-path">{selected.path}</p>
          <Text tone="muted" className="small-copy">{scopeLabel(selected.scope)}{!selected.editable ? ` · ${t('integrations', 'readonlyReason')}` : t('integrations', 'saveExplicitlyToTheSourceFile')}</Text>
          {loading ? <p>{t('integrations', 'readingFile')}</p> : null}
          {document ? <>
            <label className="tools-content-label">{t('integrations', 'fileContents')}<TextArea aria-label={t('integrations', 'configurationContents')} spellCheck={false} readOnly={!selected.editable || saving} value={content} onChange={event => { setContent(event.target.value); setNotice(''); }} /></label>
            <div className="tools-filters"><Button variant="primary" disabled={!dirty || saving || !selected.editable} onClick={() => {
              setSaving(true); setError('');
              void request<Document>('tools.config.write', { provider, id: selected.id, content, stamp: document.stamp })
                .then(value => { setDocument(value); setContent(value.content); setNotice(messageReference('integrations', 'fileSavedOpenANewToolSessionToApplyTheChanges')); })
                .catch(fail).finally(() => setSaving(false));
            }}>{saving ? t('integrations', 'saving') : t('integrations', 'save')}</Button>
            <Button className="text-button" disabled={saving} onClick={() => void open(selected)}>{t('integrations', 'reloadFile')}</Button>
            {dirty ? <span className="muted small-copy">{t('integrations', 'unsavedChanges')}</span> : null}</div>
            <Text tone="muted" className="small-copy">{t('integrations', 'jsonAndTomlAreValidatedBeforeWritingOptionCompatibilityDependsOn')}</Text>
          </> : null}
        </> : <p className="muted">{t('integrations', 'chooseASourceToInspectItsContentsScopeAndEditingOptions')}</p>}
      </section>
    </div>
  </section></LanguageDomain>;
}
