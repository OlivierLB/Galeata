import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button, TextInput } from './ui/Controls.tsx';
import { useMemo, useState, type MouseEvent } from 'react';
import { nextStatus, progress, relativeTime, statusLabels } from '../domain.ts';
import type { Activity, Plan, Step } from '../types.ts';
import { Icon } from './Icon.tsx';
import { planSections } from '../planDocument.ts';

/** Who last touched the plan, in words. */
function authorName(author: string): string {
  if (author === 'vous') return t('plans', 'you');
  if (author === 'agent:claude') return t('plans', 'claudeCode');
  if (author === 'agent:codex') return t('plans', 'codex');
  if (author.startsWith('agent')) return t('plans', 'theAgent');
  return author;
}

function StepIcon({ status }: { status: Step['status'] }) {
  if (status === 'done') return <LanguageDomain domain="plans"><Icon name="check" size={12} /></LanguageDomain>;
  if (status === 'blocked') return <LanguageDomain domain="plans"><Icon name="warning" size={12} /></LanguageDomain>;
  if (status === 'in_progress') return <LanguageDomain domain="plans"><span lang={localeFor('plans')} data-language-domain="plans" className="active-step-dot" /></LanguageDomain>;
  return null;
}

/**
 * "Avancement": the task's plan as the agent keeps it (proposed plan, steps
 * started and finished), editable by hand. The current step stands out.
 */
export default function PlanPanel({
  plan,
  activities,
  onSave,
  onStep,
  onHistory,
  onEdit,
  onAskProgress,
  width,
}: {
  plan: Plan;
  activities: Activity[];
  onSave: (plan: Plan) => Promise<void>;
  onStep: (step: Step, status: Step['status']) => void;
  onHistory: () => void;
  onEdit: () => void;
  /** Asks the running conversation to report the real state of each step. */
  onAskProgress?: () => void;
  width?: number;
}) {
  useLocale('plans');

  // A plan taken from an older conversation: Galeata never saw it being carried
  // out, so it shows no progress rather than a false "0 / n".
  const untracked = plan.tracked === false;
  const [newStep, setNewStep] = useState('');
  const [adding, setAdding] = useState(false);
  const done = plan.steps.filter((step) => step.status === 'done').length;
  const verifications = activities.filter((event) => event.kind === 'verification');
  const latest = plan.steps.reduce<Step | null>(
    (last, step) => (!last || step.updatedAt > last.updatedAt ? step : last),
    null,
  );
  const current = untracked ? undefined : plan.steps.find((step) => step.status === 'in_progress');
  // The plan's full text, with each step's state where the step is described.
  const sections = useMemo(
    () => (plan.document ? planSections(plan.document, plan.steps, plan.objective) : null),
    [plan.document, plan.steps, plan.objective],
  );
  const shown = new Set(
    sections?.flatMap((section) => (section.kind === 'step' ? [section.step.id] : [])),
  );
  // Steps the text does not describe (added by hand or by the agent) stay listed.
  const listed = sections ? plan.steps.filter((step) => !shown.has(step.id)) : plan.steps;
  const noNavigation = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest('a')) event.preventDefault();
  };
  async function add() {
    if (!newStep.trim()) return;
    await onSave({
      ...plan,
      steps: [
        ...plan.steps,
        {
          id: crypto.randomUUID(),
          title: newStep.trim(),
          status: 'pending',
          note: '',
          author: 'vous',
          updatedAt: Date.now(),
        },
      ],
    });
    setNewStep('');
    setAdding(false);
  }
  return (
    <LanguageDomain domain="plans"><aside lang={localeFor('plans')} data-language-domain="plans" className="plan-panel progress-panel" aria-label={t('plans', 'plan')} style={{ width }}>
      <div className="panel-heading">
        <span className="heading-with-icon">
          <Icon name="plan" size={16} /> {t('plans', 'plan')} </span>
        <span className="panel-heading-actions">
          <Button
            variant="icon"
            onClick={onHistory}
            title={t('plans', 'planChangeHistory')}
            aria-label={t('plans', 'planHistory')}
          >
            <Icon name="history" size={15} />
          </Button>
        </span>
      </div>
      <div className="plan-scroll">
        <header className="progress-goal">
          <h2>{plan.objective || t('plans', 'noActiveTask')}</h2>
          <Button
            className="icon-button goal-edit"
            onClick={onEdit}
            aria-label={t('plans', 'editObjective')}
            title={t('plans', 'editObjective')}
          >
            <Icon name="edit" size={13} />
          </Button>
          {untracked ? (
            <p className="progress-source"> {t('plans', 'resumedFromAConversation')} {plan.proposedAt && !Number.isNaN(Date.parse(plan.proposedAt))
                ? t('plans', 'planProposedOnValue', { p0: String(new Date(plan.proposedAt).toLocaleString(localeFor('plans'), {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })) })
                : ''}
            </p>
          ) : latest ? (
            <p className="progress-source">
              {authorName(latest.author)} {t('plans', 'updated')} {relativeTime(latest.updatedAt)}
            </p>
          ) : null}
        </header>

        {plan.steps.length ? (
          <>
            {untracked ? (
              <section className="progress-unknown" aria-label={t('plans', 'progressNotTracked')}>
                <p>
                  <strong>{t('plans', 'progressNotTracked2')}</strong> {t('plans', 'thisPlanComesFromAResumedConversationGaleataDidNotObserve')} </p>
                {onAskProgress ? (
                  <Button className="text-button" onClick={onAskProgress}>
                    <Icon name="refresh" size={13} /> {t('plans', 'reportProgressNow')} </Button>
                ) : null}
              </section>
            ) : (
              <div
                className="progress-count"
                aria-label={t('plans', 'valueOfValueStepsCompleted', { p0: String(done), p1: String(plan.steps.length) })}
              >
                <div className="progress-track">
                  <div style={{ width: `${progress(plan)}%` }} />
                </div>
                <span>
                  {done} / {plan.steps.length}
                </span>
              </div>
            )}
            {current ? (
              <section className="current-step" aria-label={t('plans', 'currentStep')}>
                <span className="current-label">
                  <span className="active-step-dot" /> {t('plans', 'inProgress')} </span>
                <strong>{current.title}</strong>
                {current.note ? <p>{current.note}</p> : null}
              </section>
            ) : null}
            {sections ? (
              <div className="plan-document markdown" onClick={noNavigation}>
                {sections.map((section, index) =>
                  section.kind === 'text' ? (
                    <div key={index} dangerouslySetInnerHTML={{ __html: section.html }} />
                  ) : (
                    <section
                      key={section.step.id}
                      className={`doc-step ${untracked ? 'unknown' : section.step.status}`}
                      aria-label={t('plans', 'stepValue', { p0: String(section.step.title) })}
                    >
                      <div className="doc-step-heading">
                        <Button
                          className={`step-check ${untracked ? 'unknown' : section.step.status}`}
                          title={
                            untracked
                              ? t('plans', 'unknownStatusClickToSetIt')
                              : t('plans', 'valueClickToChange', { p0: String(statusLabels[section.step.status]) })
                          }
                          aria-label={`${section.step.title} : ${untracked ? t('plans', 'unknownStatus') : statusLabels[section.step.status]}`}
                          onClick={() => onStep(section.step, nextStatus(section.step.status))}
                        >
                          {untracked ? <Icon name="question" size={12} /> : <StepIcon status={section.step.status} />}
                        </Button>
                        <h3>{section.step.title}</h3>
                        {untracked ? null : section.step.status === 'in_progress' ? (
                          <span className="doc-step-badge">{t('plans', 'inProgress')}</span>
                        ) : section.step.status === 'blocked' ? (
                          <span className="doc-step-badge blocked">{t('plans', 'blocked')}</span>
                        ) : null}
                      </div>
                      {section.step.note ? (
                        <p className="doc-step-note">{section.step.note}</p>
                      ) : null}
                      <div dangerouslySetInnerHTML={{ __html: section.html }} />
                    </section>
                  ),
                )}
              </div>
            ) : null}
            <ol className="step-list">
              {listed.map((step) => (
                <li key={step.id} className={`step-row ${untracked ? 'unknown' : step.status}`}>
                  <Button
                    className={`step-check ${untracked ? 'unknown' : step.status}`}
                    title={
                      untracked
                        ? t('plans', 'unknownStatusClickToSetIt')
                        : t('plans', 'valueClickToChange', { p0: String(statusLabels[step.status]) })
                    }
                    aria-label={`${step.title} : ${untracked ? t('plans', 'unknownStatus') : statusLabels[step.status]}`}
                    onClick={() => onStep(step, nextStatus(step.status))}
                  >
                    {untracked ? <Icon name="question" size={12} /> : <StepIcon status={step.status} />}
                  </Button>
                  <div
                    className="step-text"
                    title={`${authorName(step.author)} · ${relativeTime(step.updatedAt)}`}
                  >
                    <h3>{step.title}</h3>
                    {step.note && step.status !== 'in_progress' ? <p>{step.note}</p> : null}
                  </div>
                  {step.status === 'in_progress' ? (
                    <Button
                      className="icon-button step-block"
                      title={t('plans', 'reportABlocker')}
                      aria-label={t('plans', 'reportABlockerValue', { p0: String(step.title) })}
                      onClick={() => onStep(step, 'blocked')}
                    >
                      <Icon name="warning" size={13} />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <div className="empty-plan">
            <p> {t('plans', 'thePlanWillAppearHereWhenTheAgentProposesOneOr')} </p>
          </div>
        )}

        {adding ? (
          <form
            className="add-step-form"
            onSubmit={(event) => {
              event.preventDefault();
              void add().catch(() => {});
            }}
          >
            <TextInput
              aria-label={t('plans', 'newStep')}
              autoFocus
              placeholder={t('plans', 'stepToAdd')}
              value={newStep}
              maxLength={1000}
              onChange={(event) => setNewStep(event.target.value)}
            />
            <div>
              <Button type="button" className="text-button" onClick={() => setAdding(false)}> {t('plans', 'cancel')} </Button>
              <Button className="button small" disabled={!newStep.trim()}> {t('plans', 'add')} </Button>
            </div>
          </form>
        ) : (
          <Button className="add-step" onClick={() => setAdding(true)}>
            <Icon name="plus" size={14} /> {t('plans', 'addAStep')} </Button>
        )}
        {verifications.length ? (
          <Button className="text-button progress-checks" onClick={onHistory}>
            <Icon name="check" size={13} /> {verifications.length} {t('plans', 'recordedVerificationS')} </Button>
        ) : null}
      </div>
    </aside></LanguageDomain>
  );
}
