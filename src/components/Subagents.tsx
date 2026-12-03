import { LanguageDomain } from '../i18n/react.tsx';
import { type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button } from './ui/Controls.tsx';
import { type ReactNode, useId, useState } from 'react';
import ModalDialog from './ModalDialog.tsx';
import { Icon } from './Icon.tsx';

import AgentChat from './AgentChat.tsx';
import { agentStore } from '../agents/store.ts';
import type { Subagent } from '../agents/subagents.ts';

export default function Subagents({ agents: reported, error, mission, missionContent, inspector, onOpenFile }: { agents: Subagent[]; error: DisplayMessage; mission?: { id: string; agentId?: string; objective: string; modelMetadata?: { status?: string; version?: string; provenance?: string; cached?: boolean }; modelReason?: string; escalationReason?: string; status: string; runtime?: { model?: string; busy?: boolean; awaiting?: boolean; summary?: string } } | null; onOpenFile?: (path: string) => void; missionContent?: ReactNode; inspector?: ReactNode }) {
  useLocale('agents');

  const missionId = mission?.agentId || mission?.id;
  const agents = mission ? [...reported.filter(agent => agent.id !== mission.id && agent.id !== mission.agentId), { id: missionId!, name: reported.find(agent => agent.id === mission.agentId)?.name || mission.objective, prompt: mission.objective, status: t('agents', mission.runtime?.busy ? 'running' : 'finished'), active: !!mission.runtime?.busy, tasks: [], updates: [], result: mission.runtime?.summary || '' }] : reported;
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'finished'>('all');
  const active = agents.filter(agent => agent.active);
  const shown = agents.filter(agent => filter === 'all' || (filter === 'active' ? agent.active : !agent.active));
  const current = shown.find(agent => agent.id === selected) ?? shown[0];
  return <LanguageDomain domain="agents"><>
    <div className="composer-inspectors">
      <Button className="subagents-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon name="delegation" size={13} /> {t('agents', 'subagents2')} <strong>{agents.length}</strong><span className="subagent-status" data-active={active.length > 0}>{t('agents', 'subagentActiveCount', { count: String(active.length) })}</span>
      </Button>
      {inspector}
    </div>
    {mission?.runtime?.awaiting && !open ? missionContent : null}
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
            <span className="subagent-identity"><Icon name="delegation" size={16} /><strong>{agent.name}</strong></span>
            <span className="subagent-status" data-active={agent.active}>{agent.status}</span>
            <small>{agent.tasks[0] || agent.prompt}</small>
          </Button>)}
        </div>
        {current ? <section id={`${uid}-details`} role="tabpanel" aria-labelledby={`${uid}-tab-${shown.indexOf(current)}`}>
          <h3 className="subagent-identity"><Icon name="delegation" /><span>{current.name}</span><span className="subagent-status" data-active={current.active}>{current.status}</span></h3><p className="muted subagent-id">{current.id}</p>
          {current.id === missionId && mission?.modelMetadata ? <p>{t('agents', 'modelMetadata', { status: t('agents', mission.modelMetadata.status === 'fresh' ? 'metadata_fresh' : mission.modelMetadata.status === 'stale' ? 'metadata_stale' : mission.modelMetadata.status === 'invalid' ? 'metadata_invalid' : 'metadata_missing'), version: mission.modelMetadata.version || '—', source: mission.modelMetadata.provenance || '—' })}</p> : null}
          {current.id === missionId && mission?.runtime?.model ? <p>{t('agents', 'effectiveMissionModel', { model: mission.runtime.model })} — {t('agents', mission.modelReason === 'parent_profile' ? 'modelReason_parent_profile' : mission.modelReason === 'explicit' ? 'modelReason_explicit' : mission.modelReason === 'policy_economical' ? 'modelReason_policy_economical' : mission.modelReason === 'provider_economical' ? 'modelReason_provider_economical' : 'modelReason_parent_fallback')}</p> : null}
          {current.id === missionId && mission?.escalationReason ? <p>{mission.escalationReason}</p> : null}
          {current.id === missionId ? missionContent : agentStore.get(current.id)?.workerParentId ? <AgentChat id={current.id} embedded visible onOpenFile={path => onOpenFile?.(path)} onShowDiff={path => onOpenFile?.(path)} /> : null}
          <h3>{t('agents', 'initialPrompt')}</h3>
          <pre>{current.prompt || t('agents', 'theProviderDidNotSendTheInitialPrompt')}</pre>
          <h3>{t('agents', 'currentTasks')}</h3>
          {current.active && current.tasks.length ? <ul>{current.tasks.map((task, index) => <li key={index}>{task}</li>)}</ul>
            : <p>{current.active ? t('agents', 'noTaskDetailsReportedYet') : t('agents', 'noActiveTasks')}</p>}
          {current.updates.length ? <><h3>{t('agents', 'updates')}</h3>{current.updates.map((update, index) => <pre key={index}>{update}</pre>)}</> : null}
          {current.result && current.id !== missionId ? <><h3>{t('agents', 'lastReportedResult')}</h3><pre>{current.result}</pre></> : null}
        </section> : <p className="subagent-empty">{t('agents', filter === 'all' ? 'subagentEmpty' : filter === 'active' ? 'subagentEmptyActive' : 'subagentEmptyFinished')}</p>}
      </div></div>
    </ModalDialog> : null}
  </></LanguageDomain>;
}
