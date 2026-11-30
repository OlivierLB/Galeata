import { t } from '../i18n/index.ts';
import { readPreference, writePreference } from '../storage.ts';
import type { Provider } from './types.ts';

const KEY = 'galeata:default-agent';
const SHOW_TOOLS_KEY = 'galeata:show-tools';

/** Display preference only: agent events are retained while tool cards are hidden. */
export function readShowTools(): boolean {
  return readPreference(SHOW_TOOLS_KEY) !== 'false';
}

export function writeShowTools(show: boolean) {
  writePreference(SHOW_TOOLS_KEY, String(show));
}

/** The agent started by "+", as chosen in the preferences (per machine). */
export function readDefaultAgent(): Provider {
  return readPreference(KEY) === 'codex' ? 'codex' : 'claude';
}

export function writeDefaultAgent(provider: Provider) {
  writePreference(KEY, provider);
}

/** Preferred agent if installed, otherwise the other one, otherwise none. */
export function resolveAgent(preferred: Provider, available: Provider[]): Provider | null {
  if (available.includes(preferred)) return preferred;
  return available[0] ?? null;
}

/**
 * Permission modes per agent, from the strictest to "no limit" (same ids for
 * both agents). `danger` modes are never reached by Shift+Tab.
 */
export const agentModes: Record<
  Provider,
  { id: string; label: string; hint: string; danger?: boolean }[]
> = {
  claude: [
    {
      id: 'plan',
      get label() { return t('agents', 'plan'); },
      get hint() { return t('agents', 'readOnlyClaudeExploresAndProposesAPlanBeforeActing'); },
    },
    {
      id: 'default',
      get label() { return t('agents', 'ask'); },
      get hint() { return t('agents', 'askBeforeAnyActionNotCoveredByYourRules'); },
    },
    {
      id: 'acceptEdits',
      get label() { return t('agents', 'autoEdits'); },
      get hint() { return t('agents', 'acceptFileEditsAskBeforeCommands'); },
    },
    {
      id: 'auto',
      get label() { return t('agents', 'auto'); },
      get hint() { return t('agents', 'claudeHandlesSafeActionsAndAsksAboutTheRestYourUsual'); },
    },
    {
      id: 'bypassPermissions',
      get label() { return t('agents', 'noLimits'); },
      get hint() { return t('agents', 'noPromptsClaudeExecutesEverythingIncludingRiskyCommandsUseOnlyIn'); },
      danger: true,
    },
  ],
  codex: [
    {
      id: 'plan',
      get label() { return t('agents', 'plan'); },
      get hint() { return t('agents', 'codexExploresAndPreparesAPlanInNativePlanModeBefore'); },
    },
    { id: 'default', get label() { return t('agents', 'ask'); }, get hint() { return t('agents', 'askBeforeAnyCommandThatIsNotSafe'); } },
    {
      id: 'auto',
      get label() { return t('agents', 'auto'); },
      get hint() { return t('agents', 'actWithinTheProjectAskBeforeGoingOutsideIt'); },
    },
    {
      id: 'bypassPermissions',
      get label() { return t('agents', 'fullAccess'); },
      get hint() { return t('agents', 'noPromptsAndNoSandboxCodexCanAccessTheEntireMachine'); },
      danger: true,
    },
  ],
};

const MODE_KEY = (provider: Provider) => `galeata:${provider}-mode`;

/** Mode used when a conversation starts (default: Auto, like the terminal). */
export function readStartMode(provider: Provider): string {
  const stored = readPreference(MODE_KEY(provider));
  return stored && agentModes[provider].some(mode => mode.id === stored) ? stored : 'auto';
}

export function writeStartMode(provider: Provider, mode: string) {
  writePreference(MODE_KEY(provider), mode);
}
