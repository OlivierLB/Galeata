import { storedMessage, t } from '../i18n/index.ts';
import type { Approval } from './types.ts';

/** Provider suggestions remain structured: scopes never depend on matching a translated sentence. */
export function approvalLabel(approval: Approval): string {
  if (approval.alwaysMessage) return storedMessage(approval.always ?? '', approval.alwaysMessage);
  const suggestions = approval.alwaysSuggestions?.flatMap(suggestion => {
    const destination = suggestion.destination;
    const scope = t('agents', destination === 'localSettings' ? 'scopeLocal' : destination === 'projectSettings' ? 'scopeProject' : destination === 'userSettings' ? 'scopeUser' : 'scopeSession');
    if (suggestion.type === 'addRules' && Array.isArray(suggestion.rules)) {
      const rules = suggestion.rules.map(rule => typeof rule.toolName === 'string' ? rule.toolName + (typeof rule.ruleContent === 'string' ? `(${rule.ruleContent})` : '') : '').filter(Boolean).join(', ');
      return rules ? [t('agents', 'alwaysRules', { rules, scope })] : [];
    }
    if (suggestion.type === 'setMode' && typeof suggestion.mode === 'string') return [suggestion.mode === 'acceptEdits'
      ? t('agents', 'alwaysEdits', { scope }) : t('agents', 'alwaysMode', { mode: suggestion.mode, scope })];
    if (suggestion.type === 'addDirectories') return [t('agents', 'alwaysDirectory', { scope })];
    return [];
  });
  return suggestions?.length ? suggestions.join(' ; ') : approval.always ?? '';
}
