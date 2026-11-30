import { LanguageDomain } from '../../i18n/react.tsx';
import { useSyncExternalStore } from 'react';
import { domains, locales, localeNames, getLanguageSettings, hasLanguageStorageError, localeFor, saveLanguageSettings, subscribeLanguage, t, type Domain, type Locale } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { Button, Select, Text } from '../ui/Controls.tsx';

const labels = { general: 'domainGeneral', preferences: 'domainPreferences', files: 'domainFiles', editor: 'domainEditor',
  git: 'domainGit', agents: 'domainAgents', plans: 'domainPlans', checks: 'domainChecks', pages: 'domainPages', integrations: 'domainIntegrations' } as const;

export default function LanguagePreferences() {
  useLocale('preferences');
  const settings = useSyncExternalStore(subscribeLanguage, getLanguageSettings, getLanguageSettings);
  const failed = useSyncExternalStore(subscribeLanguage, hasLanguageStorageError, hasLanguageStorageError);
  function updateDomain(domain: Domain, value: string) {
    const overrides = { ...settings.overrides };
    if (value === 'inherit') delete overrides[domain];
    else overrides[domain] = value as Locale;
    saveLanguageSettings({ ...settings, overrides });
  }
  return <LanguageDomain domain="preferences"><section lang={localeFor('preferences')} data-language-domain="preferences" className="preference-section language-preferences" aria-labelledby="language-preferences-title">
    <h3 id="language-preferences-title">{t('preferences', 'language')}</h3>
    <Text tone="muted" className="small-copy">{t('preferences', 'languageScope')}</Text>
    <label className="language-preference-row" htmlFor="application-language">
      <span>{t('preferences', 'applicationLanguage')}</span>
      <Select id="application-language" value={settings.global} onChange={event => saveLanguageSettings({ ...settings, global: event.target.value as Locale })}>
        {locales.map(locale => <option key={locale} value={locale}>{localeNames[locale]}</option>)}
      </Select>
    </label>
    <details className="domain-language-settings"><summary>{t('preferences', 'domainLanguages')}</summary>
      {domains.map(domain => <div key={domain} className="language-preference-row">
        <label htmlFor={`language-${domain}`}>{t('preferences', labels[domain])}</label>
        <div><Select id={`language-${domain}`} value={settings.overrides[domain] ?? 'inherit'} onChange={event => updateDomain(domain, event.target.value)}>
          <option value="inherit">{t('preferences', 'followGlobal')}</option>{locales.map(locale => <option key={locale} value={locale}>{localeNames[locale]}</option>)}
        </Select><small className="muted">{t('preferences', 'effectiveLanguage', { language: localeNames[localeFor(domain)] })}</small></div>
      </div>)}
    <Text tone="muted" className="small-copy">{t('preferences', 'monacoLanguage')}</Text>
    <div className="language-reset-actions">
      <Button variant="secondary" onClick={() => saveLanguageSettings({ ...settings, overrides: {} })}>{t('preferences', 'clearOverrides')}</Button>
    </div>
    </details>
    <div className="language-reset-actions">
      <Button className="text-button" onClick={() => saveLanguageSettings({ version: 1, global: 'en', overrides: {} })}>{t('preferences', 'resetLanguages')}</Button>
    </div>
    {failed ? <Text tone="error" role="alert">{t('preferences', 'storageError')}</Text> : null}
  </section></LanguageDomain>;
}
