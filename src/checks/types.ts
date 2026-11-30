import { t, storedMessage, type MessageReference } from '../i18n/index.ts';
export interface CheckDefinition {
  id: string; name: string; program: string; args: string[]; cwd: string; timeout: number; origin: string; category: string;
  nameMessage?: MessageReference; categoryMessage?: MessageReference; originMessage?: MessageReference;
}
export function checkLabel(check: CheckDefinition, field: 'name' | 'category' | 'origin') {
  return storedMessage(check[field], field === 'name' ? check.nameMessage : field === 'category' ? check.categoryMessage : check.originMessage);
}
export interface CheckConfiguration {
  custom?: CheckDefinition[]; selected?: string[]; profiles?: Record<string, string[]>;
}
export interface CheckCatalogue {
  checks: { available: boolean; definition: CheckDefinition }[];
  configuration: CheckConfiguration | null; scope: string; scopeMessage?: MessageReference;
}
export interface CheckJob {
  check: CheckDefinition; status: string; startedAt: number | null; finishedAt: number | null;
  exitCode: number | null; message: string; messageRef?: MessageReference; hasOutput: boolean;
}
export interface CheckRun { id: string; createdAt: number; stale: boolean; active: boolean; jobs: CheckJob[] }
export const statusLabels: Record<string, string> = {
  get queued() { return t('checks', 'pending'); }, get waiting() { return t('checks', 'waitingForASlot'); }, get running() { return t('checks', 'running'); }, get passed() { return t('checks', 'passed'); }, get failed() { return t('checks', 'failed'); },
  get blocked() { return t('checks', 'missingPrerequisite'); }, get timeout() { return t('checks', 'timedOut'); }, get cancelled() { return t('checks', 'cancelled'); }, get interrupted() { return t('checks', 'interrupted'); },
  get no_tests() { return t('checks', 'noTestsFound'); }, get output_limit() { return t('checks', 'outputLimitReached'); },
};
