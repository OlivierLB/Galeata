import { LanguageDomain } from '../../i18n/react.tsx';
import { localeFor } from '../../i18n/index.ts';
import { t } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { useEffect, useState } from 'react';
import { request } from '../../api.ts';
import { Button, Text } from '../ui/Controls.tsx';
import { desktop } from '../../api.ts';
import { providerNames, type Provider } from '../../agents/types.ts';
import type { Provider as ProviderInfo } from '../../types.ts';
import { ChoiceGroup } from '../ChoicePicker.tsx';

export default function AgentPreferences({ defaultAgent, providers, onChange }: {
  defaultAgent: Provider; providers: ProviderInfo[]; onChange: (provider: Provider) => void;
}) {
  useLocale('preferences');
  const [metadataSource, setMetadataSource] = useState('');
  const [metadataSaved, setMetadataSaved] = useState<boolean | null>(null);
  useEffect(() => { let active = true; if (desktop) void request<{path: string}>('model_metadata.configuration').then(result => { if (active) setMetadataSource(result.path); }).catch(() => {}); return () => { active = false; }; }, []);

  return <LanguageDomain domain="preferences"><section lang={localeFor('preferences')} data-language-domain="preferences" className="preference-section" aria-labelledby="agent-preferences-title">
    <h3 id="agent-preferences-title">{t('preferences', 'conversations')}</h3>
    <div className="preference-field">
      <h4>{t('preferences', 'defaultAgent')}</h4>
      <Text tone="muted" className="small-copy">{t('preferences', 'suggestedForNewConversationsIfThisAgentIsUnavailableTheOther')}</Text>
      <ChoiceGroup className="segmented" label={t('preferences', 'defaultAgent')} value={defaultAgent}
        options={(['claude', 'codex'] as const).map(id => {
          const info = providers.find(provider => provider.id === id);
          return { id, label: providerNames[id] + (desktop && info && !info.available ? ` · ${t('preferences', 'unavailable')}` : ''), hint: info?.error ?? undefined };
        })}
        onChange={value => onChange(value as Provider)} />
    </div>
    <div className="preference-field">
      <h4>{t('preferences', 'metadataSource')}</h4>
      <Text tone="muted">{t('preferences', 'metadataSourceHelp')}</Text>
      <input aria-label={t('preferences', 'metadataSource')} value={metadataSource} onChange={event => { setMetadataSource(event.target.value); setMetadataSaved(null); }} />
      <Button onClick={() => { void request<{saved: boolean}>('model_metadata.configure', { path: metadataSource }).then(result => setMetadataSaved(result.saved)).catch(() => setMetadataSaved(false)); }}>{t('preferences', 'metadataSourceSave')}</Button>
      {metadataSaved !== null ? <Text>{t('preferences', metadataSaved ? 'metadataSourceSaved' : 'metadataSourceFailed')}</Text> : null}
    </div>
  </section></LanguageDomain>;
}
