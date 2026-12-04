import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { saveLanguageSettings, t } from '../../src/i18n/index';
import Subagents from '../../src/components/Subagents';
vi.mock('../../src/components/AgentChat', () => ({ default: () => null }));
HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
afterEach(cleanup);
for (const locale of ['en', 'fr', 'es', 'pt-BR', 'de'] as const) {
  test(`shows effective model and reason in the existing entry (${locale})`, () => {
    saveLanguageSettings({ version: 1, global: locale, overrides: {} });
    render(<Subagents agents={[]} error={null} mission={{ id: 'm', agentId: 'worker', objective: 'Task', status: 'ready', modelReason: 'provider_economical', runtime: { model: 'actual-model', busy: false } }} />);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getAllByRole('tab')).toHaveLength(1);
    expect(screen.getByText(content => content.includes(t('agents', 'effectiveMissionModel', { model: 'actual-model' })) && content.includes(t('agents', 'modelReason_provider_economical')))).toBeTruthy();
  });
}
