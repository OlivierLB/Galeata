import { useState } from 'react';
import { t } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { renderMessage, type DisplayMessage } from '../i18n/index.ts';
import { delivery, repeatedFailure, repeatedObservation } from '../agents/taskReliability.ts';
import type { Conversation } from '../agents/types.ts';
import { Button } from './ui/Controls.tsx';
export default function TaskReliability({ conversation, onDiagnostic }: { conversation: Conversation; onDiagnostic: (text: string) => Promise<void> }) {
  const [reportOpen, setReportOpen] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [redirected, setRedirected] = useState<string[]>([]);
  const failed = repeatedFailure(conversation.items);
  const failure = failed ?? repeatedObservation(conversation.items);
  const task = conversation.items.slice(-64).reverse().find(item => item.kind === 'user')?.id ?? conversation.id;
  const signal = `${task}:${failure}`;
  const report = delivery(conversation.items);
  return <div className="task-reliability">
    {failure && !dismissed.includes(signal) ? <div role="status"><p>{t('agents', failed ? 'reliabilityLoop' : 'reliabilityObservation')}</p><code>{failure}</code><Button onClick={() => setDismissed(values => [...values.slice(-15), signal])}>{t('agents', 'reliabilityDismiss')}</Button><Button disabled={redirected.includes(signal) || conversation.busy} onClick={() => { setRedirected(values => [...values.slice(-15), signal]); void onDiagnostic(t('agents', failed ? 'reliabilityDiagnostic' : 'reliabilityDiagnosticObservation') + '\n' + failure).catch(reason => setError(errorMessage(reason, 'agents'))); }}>{t('agents', 'reliabilityRedirect')}</Button></div> : null}
    {report.checks.length ? <details onToggle={event => { if (event.target === event.currentTarget) setReportOpen(event.currentTarget.open); }}><summary>{t('agents', 'reliabilityReport')}</summary>
      {reportOpen ? <><p>{t('agents', 'reliabilityChecks')}</p>
      {report.checks.map(item => <details key={item.id}><summary>{item.title ?? item.text} · {t('agents', item.ok ? 'delegationCallCompleted' : 'callFailed')}</summary><pre>{item.output?.slice(-2000)}</pre></details>)}
      </> : null}
    </details> : null}
    {error ? <p role="alert">{renderMessage(error)}</p> : null}
  </div>;
}
