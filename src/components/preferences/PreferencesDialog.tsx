import { LanguageDomain } from '../../i18n/react.tsx';
import { type DisplayMessage, messageReference, renderMessage } from '../../i18n/index.ts';
import { t } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import type { Theme } from '../../theme.ts';
import type { Provider } from '../../agents/types.ts';
import type { Provider as ProviderInfo } from '../../types.ts';
import ModalDialog from '../ModalDialog.tsx';
import AppearancePreferences from './AppearancePreferences.tsx';
import AgentPreferences from './AgentPreferences.tsx';
import LanguagePreferences from './LanguagePreferences.tsx';
import { useState, type ReactNode } from 'react';
import { Button } from '../ui/Controls.tsx';
import { desktop, request } from '../../api.ts';

export default function PreferencesDialog({ theme, defaultAgent, providers, onThemeChange, onAgentChange, onClose, editor, agentSharing, initialSection = 'general' }: {
  theme: Theme; defaultAgent: Provider; providers: ProviderInfo[];
  onThemeChange: (theme: Theme) => void; onAgentChange: (provider: Provider) => void; onClose: () => void;
  agentSharing?: ReactNode; editor?: ReactNode; initialSection?: 'general' | 'editor';
}) {
  useLocale('preferences');

  const [section, setSection] = useState(initialSection);
  const [installing, setInstalling] = useState(false);
  const [result, setResult] = useState<DisplayMessage>('');
  async function installLocal() {
    setInstalling(true);
    setResult(messageReference('preferences', 'installing'));
    try {
      await request('development.install_local');
      setResult(messageReference('preferences', 'installationCompletedCloseAndRestartGaleata'));
    } catch (error) { setResult(messageReference('preferences', 'installationFailedValue', { p0: String(String(error)) })); }
    finally { setInstalling(false); }
  }
  return <LanguageDomain domain="preferences"><ModalDialog className="application-preferences" title={t('preferences', 'preferences')} closeLabel={t('preferences', 'closePreferences')} onClose={onClose}>
    {editor ? <div className="preferences-tabs" role="tablist" aria-label={t('preferences', 'preferenceCategory')} onKeyDown={event => {
      if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); const next = section === 'general' ? 'editor' : 'general'; setSection(next); event.currentTarget.querySelector<HTMLButtonElement>(`[data-section="${next}"]`)?.focus(); }
    }}>{(['general', 'editor'] as const).map(id => <Button key={id} role="tab" data-section={id} aria-selected={section === id} tabIndex={section === id ? 0 : -1} onClick={() => setSection(id)}>{id === 'general' ? t('preferences', 'general') : t('preferences', 'editor')}</Button>)}</div> : null}
    {section === 'editor' && editor ? <section role="tabpanel" aria-label={t('preferences', 'editor')}>{editor}</section> : <section role="tabpanel" aria-label={t('preferences', 'general')}>
    <LanguagePreferences />
    <AppearancePreferences theme={theme} onChange={onThemeChange} />
    {agentSharing}
    {import.meta.env.DEV && desktop ? <section className="preference-section" aria-labelledby="development-title">
      <h3 id="development-title">{t('preferences', 'development')}</h3>
      <Button disabled={installing} onClick={() => void installLocal()}>{installing ? t('preferences', 'installing') : t('preferences', 'installLocalVersion')}</Button>
      <p className="muted small-copy">{t('preferences', 'buildsAndInstallsGaleataFromDevelopmentSources')}</p>
      <p role="status">{renderMessage(result)}</p>
    </section> : null}
    <AgentPreferences defaultAgent={defaultAgent} providers={providers} onChange={onAgentChange} />
    </section>}
    <footer className="preferences-footer muted small-copy">{section === 'editor' ? t('preferences', 'settingsApplyImmediatelyConfirmFieldsWithEnterOrByLeavingThe') : t('preferences', 'settingsAreSavedAutomatically')}</footer>
  </ModalDialog></LanguageDomain>;
}
