import { LanguageDomain } from '../../i18n/react.tsx';
import { localeFor } from '../../i18n/index.ts';
import { t } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { ChoiceGroup } from '../ChoicePicker.tsx';
import type { Theme } from '../../theme.ts';

export default function AppearancePreferences({ theme, onChange }: {
  theme: Theme; onChange: (theme: Theme) => void;
}) {
  useLocale('preferences');

  return <LanguageDomain domain="preferences"><section lang={localeFor('preferences')} data-language-domain="preferences" className="preference-section" aria-labelledby="appearance-title">
    <h3 id="appearance-title">{t('preferences', 'appearance')}</h3>
    <ChoiceGroup className="segmented" label={t('preferences', 'appearance')} value={theme}
      options={[{ id: 'paper', label: t('preferences', 'paper') }, { id: 'night', label: t('preferences', 'charcoal') }]}
      onChange={value => onChange(value as Theme)} />
  </section></LanguageDomain>;
}
