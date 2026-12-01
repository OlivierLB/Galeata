import { LanguageDomain } from '../i18n/react.tsx';
import { type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button } from './ui/Controls.tsx';
import { useId, useState } from 'react';
import ModalDialog from './ModalDialog.tsx';
import { Icon } from './Icon.tsx';

import type { Subagent } from '../agents/subagents.ts';

export default function Subagents({ agents, error }: { agents: Subagent[]; error: DisplayMessage }) {
  useLocale('agents');

  const uid = useId();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'finished'>('all');
  const active = agents.filter(agent => agent.active);
  const shown = agents.filter(agent => filter === 'all' || (filter === 'active' ? agent.active : !agent.active));
  const current = shown.find(agent => agent.id === selected) ?? shown[0];
  return <LanguageDomain domain="agents"><>
    <Button className="subagents-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog">
      <Icon name="agents" size={13} /> {t('agents', 'subagents2')} <strong>{agents.length}</strong><span className="subagent-status" data-active={active.length > 0}>{t('agents', 'subagentActiveCount', { count: String(active.length) })}</span>
    </Button>
    {open ? <ModalDialog title={t('agents', 'subagentsInThisConversation')} closeLabel={t('agents', 'closeSubagents')}
      className="subagents-dialog" onClose={() => setOpen(false)}>
      <div className="subagents-content">
        <div className="subagent-filters" role="group" aria-label={t('agents', 'filterSubagents')}>
          {(['all', 'active', 'finished'] as const).map(value => <Button key={value} aria-pressed={filter === value}
            onClick={() => setFilter(value)}>{t('agents', `subagentFilter_${value}`)} <strong>{value === 'all' ? agents.length : value === 'active' ? active.length : agents.length - active.length}</strong></Button>)}
        </div>
        {error ? <p role="alert">{t('agents', 'couldNotLoadReportedTracking')} {renderMessage(error)}</p> : null}
        <div className="subagents-layout"><div className="subagent-tabs" role="tablist" aria-orientation="vertical" aria-label={t('agents', 'subagents2')}>
          {shown.map((agent, index) => <Button key={agent.id} id={`${uid}-tab-${index}`} role="tab"
            aria-selected={agent.id === current?.id} aria-controls={`${uid}-details`}
            onClick={() => setSelected(agent.id)} onKeyDown={event => {
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? shown.length - 1
                : (index + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : shown.length - 1)) % shown.length;
              setSelected(shown[next].id); document.getElementById(`${uid}-tab-${next}`)?.focus();
            }} tabIndex={agent.id === current?.id ? 0 : -1}>
            <span className="subagent-identity"><Icon name="agents" size={16} /><strong>{agent.name}</strong></span>
            <span className="subagent-status" data-active={agent.active}>{agent.status}</span>
            <small>{agent.tasks[0] || agent.prompt}</small>
          </Button>)}
        </div>
        {current ? <section id={`${uid}-details`} role="tabpanel" aria-labelledby={`${uid}-tab-${shown.indexOf(current)}`}>
          <h3 className="subagent-identity"><Icon name="agents" /><span>{current.name}</span><span className="subagent-status" data-active={current.active}>{current.status}</span></h3><p className="muted subagent-id">{current.id}</p>
          <h3>{t('agents', 'initialPrompt')}</h3>
          <pre>{current.prompt || t('agents', 'theProviderDidNotSendTheInitialPrompt')}</pre>
          <h3>{t('agents', 'currentTasks')}</h3>
          {current.active && current.tasks.length ? <ul>{current.tasks.map((task, index) => <li key={index}>{task}</li>)}</ul>
            : <p>{current.active ? t('agents', 'noTaskDetailsReportedYet') : t('agents', 'noActiveTasks')}</p>}
          {current.updates.length ? <><h3>{t('agents', 'updates')}</h3>{current.updates.map((update, index) => <pre key={index}>{update}</pre>)}</> : null}
          {current.result ? <><h3>{t('agents', 'lastReportedResult')}</h3><pre>{current.result}</pre></> : null}
        </section> : <p className="subagent-empty">{t('agents', filter === 'all' ? 'subagentEmpty' : filter === 'active' ? 'subagentEmptyActive' : 'subagentEmptyFinished')}</p>}
      </div></div>
    </ModalDialog> : null}
  </></LanguageDomain>;
}
