import { LanguageDomain } from '../../i18n/react.tsx';
import { localeFor } from '../../i18n/index.ts';
import { renderMessage } from '../../i18n/index.ts';
import { t } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import type { AgentSharing } from '../../editorSharing.ts';
export default function AgentSharingPreferences({ project, value, onChange, error, saving }: {
  project: string; value: AgentSharing; onChange: (patch: Partial<AgentSharing>) => Promise<void>; error: string; saving: boolean;
}) {
  useLocale('preferences');

  return <LanguageDomain domain="preferences"><section lang={localeFor('preferences')} data-language-domain="preferences" className="preference-section" aria-labelledby="agent-sharing-title">
    <h3 id="agent-sharing-title">{t('preferences', 'agentContext')} {project}</h3>
    <label className="preference-toggle"><input type="checkbox" aria-label={t('preferences', 'shareEditorContextWithAgents')} aria-describedby="editor-sharing-description" disabled={saving} checked={value.editor} onChange={event => void onChange({ editor: event.target.checked })} /><span>{t('preferences', 'shareEditorContextWithAgents')}<small id="editor-sharing-description">{t('preferences', 'grantsAccessToTheActiveFileSelectionAndOpenBuffersIncluding')}</small></span></label>
    <label className="preference-toggle"><input type="checkbox" aria-label={t('preferences', 'allowSemanticNavigationForAgents')} aria-describedby="semantic-sharing-description" disabled={saving} checked={value.semantic} onChange={event => void onChange({ semantic: event.target.checked })} /><span>{t('preferences', 'allowSemanticNavigationForAgents')}<small id="semantic-sharing-description">{t('preferences', 'allowsLocalLanguageServersToStartForReadingSymbolsDefinitionsReferences')}</small></span></label>
    <p className="muted small-copy">{t('preferences', 'thesePermissionsAreSavedForThisProjectOnly')}</p>
    {error ? <p role="alert">{renderMessage(error)}</p> : null}
  </section></LanguageDomain>;
}
