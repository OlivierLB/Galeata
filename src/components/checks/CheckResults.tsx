import { LanguageDomain } from '../../i18n/react.tsx';
import { localeFor } from '../../i18n/index.ts';
import { t, storedMessage } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { Text, Button } from '../ui/Controls.tsx';
import { formatCommand } from '../../checks/command.ts';
import { useEffect, useState } from 'react';
import { request, subscribe } from '../../api.ts';
import { checkLabel, statusLabels, type CheckRun } from '../../checks/types.ts';

function Output({ runId, checkId }: { runId: string; checkId: string }) {
  useLocale('checks');

  const [text, setText] = useState('');
  useEffect(() => {
    let disposed = false; let pending = false; let dirty = false; let clean: (() => void) | undefined;
    const load = async () => { dirty = true; if (pending || disposed) return; pending = true;
      try { while (dirty && !disposed) {
        dirty = false;
        const value = await request<string>('checks.output', { id: runId, checkId });
        if (!disposed) setText(value);
      } }
      catch (error) { if (!disposed) setText(String(error)); } finally { pending = false; }
    };
    void load();
    void subscribe('checks:changed', () => { void load(); }).then(value => { if (disposed) value(); else { clean = value; void load(); } }).catch(error => { if (!disposed) setText(String(error)); });
    return () => { disposed = true; clean?.(); };
  }, [runId, checkId]);
  return <LanguageDomain domain="checks"><pre lang={localeFor('checks')} data-language-domain="checks" className="check-output">{text || t('checks', 'noOutputReceived')}</pre></LanguageDomain>;
}
export default function CheckResults({ runs, onCancel, onRerun, onError }: {
  runs: CheckRun[]; onCancel: (id: string) => Promise<void>; onRerun: (ids: string[]) => void; onError: (error: unknown) => void;
}) {
  useLocale('checks');

  const [expanded, setExpanded] = useState('');
  const active = runs.some(run => run.active);
  return <LanguageDomain domain="checks"><section lang={localeFor('checks')} data-language-domain="checks" className="preference-section check-results" aria-label={t('checks', 'checkResults')}>
    <h3>{t('checks', 'recentRuns')}</h3>
    {!runs.length ? <p className="muted">{t('checks', 'galeataHasNotRunAnyChecksForThisProject')}</p> : null}
    {runs.map(run => <article className="check-run" key={run.id}>
      <header><strong>{new Date(run.createdAt).toLocaleString(localeFor('checks'))}</strong>
        {run.active ? <Button className="text-button" onClick={() => void onCancel(run.id).catch(onError)}>{t('checks', 'cancelSelection')}</Button> :
          <Button className="text-button" disabled={active || !run.jobs.some(job => !['passed', 'cancelled'].includes(job.status))}
            onClick={() => onRerun(run.jobs.filter(job => !['passed', 'cancelled'].includes(job.status)).map(job => job.check.id))}>{t('checks', 'reselectFailedChecks')}</Button>}
      </header>
      {run.stale ? <Text tone="muted" className="small-copy">{t('checks', 'theProjectChangedSinceTheRunOrThisResultIsFrom')}</Text> : null}
      {run.jobs.map(job => {
        const key = `${run.id}:${job.check.id}`;
        const duration = job.startedAt && job.finishedAt ? Math.max(0, (job.finishedAt - job.startedAt) / 1000).toFixed(1) : null;
        return <div className="check-job" key={key} data-status={job.status}>
          <div><strong>{checkLabel(job.check, 'name')}</strong><span>{statusLabels[job.status] ?? job.status}{duration ? t('checks', 'valueS', { p0: String(duration) }) : ''}</span></div>
          {job.message ? <Text tone="muted" className="small-copy">{storedMessage(job.message, job.messageRef)}</Text> : null}
          {job.exitCode !== null ? <small>{t('checks', 'exitCode')} {job.exitCode}</small> : null}
          <details><summary>{t('checks', 'executedCommand')}</summary><code>{formatCommand(job.check.program, job.check.args)}</code><p>{t('checks', 'folder')} {job.check.cwd || t('checks', 'projectRoot2')} {t('checks', 'timeout')} {job.check.timeout} {t('checks', 's')}</p></details>
          {(job.hasOutput || job.status === 'running') ? <Button className="text-button" onClick={() => setExpanded(expanded === key ? '' : key)}>{expanded === key ? t('checks', 'hideOutput') : t('checks', 'viewOutput')}</Button> : null}
          {expanded === key ? <Output runId={run.id} checkId={job.check.id} /> : null}
        </div>;
      })}
    </article>)}
  </section></LanguageDomain>;
}
