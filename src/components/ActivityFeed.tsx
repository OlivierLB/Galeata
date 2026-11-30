import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { t, storedMessage } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { renderMessage } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button } from './ui/Controls.tsx';
import { relativeTime } from '../domain.ts';
import type { Activity, Plan } from '../types.ts';
import { Icon } from './Icon.tsx';

export default function ActivityFeed({
  events,
  checksOnly,
  plan,
  onOpen,
  onDiff,
  onProposal,
}: {
  events: Activity[];
  checksOnly: boolean;
  plan: Plan;
  onOpen: (path: string) => void;
  onDiff: (path: string) => void;
  onProposal: (event: Activity) => void;
}) {
  useLocale('plans');

  const visible = events.filter((event) => !checksOnly || event.kind === 'verification');
  return (
    <LanguageDomain domain="plans"><div lang={localeFor('plans')} data-language-domain="plans" className="activity-list">
      {visible.map((event) => {
        const step = plan.steps.find((candidate) => candidate.id === event.data.stepId);
        const files = Array.isArray(event.data.files)
          ? event.data.files.filter((path): path is string => typeof path === 'string')
          : [];
        const command =
          event.data.command ??
          (event.data.program
            ? `${event.data.program} ${Array.isArray(event.data.args) ? event.data.args.join(' ') : ''}`
            : '');
        return (
          <article className="activity-event" key={event.id}>
            <span className={`event-icon ${event.kind}`}>
              <Icon
                name={
                  event.kind === 'verification'
                    ? 'check'
                    : event.kind === 'proposal'
                      ? 'warning'
                      : event.kind === 'plan'
                        ? 'plan'
                        : 'history'
                }
                size={14}
              />
            </span>
            <div>
              <div>
                <strong>{storedMessage(event.message, event.data._message)}</strong>
                <span className="event-meta">
                  {event.author} · {relativeTime(event.createdAt)}
                </span>
              </div>
              {step ? (
                <span className="activity-step">
                  <Icon name="plan" size={10} />
                  {step.title}
                </span>
              ) : null}
              {event.data.sessionId ? (
                <span className="event-meta"> {t('plans', 'session')} {String(event.data.sessionId).slice(0, 12)}
                </span>
              ) : null}
              {event.kind === 'verification' ? (
                <p className="muted">
                  {event.data.provenance === 'galeata_observed'
                    ? t('plans', 'runByGaleata')
                    : t('plans', 'reportedResult')}
                  {event.data.exitCode !== undefined ? (
                    <span className={event.data.exitCode === 0 ? 'exit-success' : 'exit-failure'}>
                      {' '} {t('plans', 'code')} {String(event.data.exitCode)}
                    </span>
                  ) : null}{' '}
                  <code>{String(command)}</code>
                </p>
              ) : null}
              {event.data.error ? <p className="exit-failure">{renderMessage(errorMessage(event.data.error, 'plans'))}</p> : null}
              {event.kind === 'handoff' ? (
                <p className="muted">{t('plans', 'suite')} {String(event.data.nextAction ?? '')}</p>
              ) : null}
              {files.length ? (
                <div className="activity-files">
                  {files.slice(0, 8).map((path) => (
                    <span key={path}>
                      <Button
                        className="text-button"
                        title={t('plans', 'openValue', { p0: String(path) })}
                        onClick={() => onOpen(path)}
                      >
                        <Icon name="files" size={11} />
                        {path}
                      </Button>
                      <Button
                        variant="icon"
                        title={t('plans', 'diffOfValue', { p0: String(path) })}
                        aria-label={t('plans', 'diffOfValue', { p0: String(path) })}
                        onClick={() => onDiff(path)}
                      >
                        <Icon name="git" size={11} />
                      </Button>
                    </span>
                  ))}
                  {files.length > 8 ? (
                    <small>+ {files.length - 8} {files.length - 8 === 1 ? t('plans', 'reportedFile') : t('plans', 'reportedFiles')}</small>
                  ) : null}
                </div>
              ) : null}
              {event.kind === 'proposal' ? (
                <div className="proposal-actions">
                  <span>{String(event.data.objective ?? '')}</span>
                  <Button className="text-button" onClick={() => onProposal(event)}> {t('plans', 'reviewAndAccept')} </Button>
                </div>
              ) : null}
              {event.data.output ? (
                <details>
                  <summary>{t('plans', 'viewOutput')}</summary>
                  <pre>{String(event.data.output)}</pre>
                </details>
              ) : null}
            </div>
          </article>
        );
      })}
      {!visible.length ? (
        <div className="empty-activity">
          <Icon name={checksOnly ? 'check' : 'history'} size={22} />
          <p>
            {checksOnly
              ? t('plans', 'noVerificationsRecordedForThisProject')
              : t('plans', 'yourProjectSStoryStartsHere')}
          </p>
          <span>{t('plans', 'eventsWillAppearAsYouWork')}</span>
        </div>
      ) : null}
    </div></LanguageDomain>
  );
}
