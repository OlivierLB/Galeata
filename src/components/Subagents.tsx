import { LanguageDomain } from '../i18n/react.tsx';
import { errorMessage } from '../i18n/errors.ts';
import { type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button, Checkbox } from './ui/Controls.tsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { request, subscribe } from '../api.ts';
import { conversationSubagents } from '../agents/subagents.ts';
import type { ChatItem, Conversation } from '../agents/types.ts';
import type { Activity } from '../types.ts';
import ModalDialog from './ModalDialog.tsx';
import { Icon } from './Icon.tsx';

export default function Subagents({ conversation }: { conversation: Conversation }) {
  useLocale('agents');

  const [events, setEvents] = useState<Activity[]>([]);
  const [error, setError] = useState<DisplayMessage>('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [includeDone, setIncludeDone] = useState(false);
  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => { void request<Activity[]>('activity.list', { conversationId: conversation.id })
      .then(value => { if (!disposed) { setEvents(value); setError(''); } })
      .catch(reason => { if (!disposed) setError(errorMessage(reason, 'agents')); }); };
    load();
    void subscribe('activity:changed', () => { clearTimeout(timer); timer = setTimeout(load, 100); })
      .then(stop => { if (disposed) stop(); else cleanup = stop; })
      .catch(reason => { if (!disposed) setError(errorMessage(reason, 'agents')); });
    return () => { disposed = true; clearTimeout(timer); cleanup?.(); };
  }, [conversation.id]);
  const delegationItems = useRef<ChatItem[]>([]);
  const tools = conversation.items.filter(item => item.kind === 'tool' && item.tool === 'agent');
  if (tools.length !== delegationItems.current.length || tools.some((item, index) => item !== delegationItems.current[index])) delegationItems.current = tools;
  const agents = useMemo(() => conversationSubagents({ ...conversation, items: delegationItems.current }, events, true),
    [conversation.id, conversation.sessionId, conversation.provider, delegationItems.current, events]);
  const active = agents.filter(agent => agent.active);
  const shown = includeDone ? agents : active;
  const current = shown.find(agent => agent.id === selected) ?? shown[0];
  return <LanguageDomain domain="agents"><>
    <Button className="text-button subagents-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog">
      <Icon name="agents" size={13} /> {t('agents', 'subagents')} {active.length} {t('agents', 'active')}{active.length === 1 ? '' : 's'} · {agents.length} {t('agents', 'used')}{agents.length === 1 ? '' : 's'}
    </Button>
    {open ? <ModalDialog title={t('agents', 'subagentsInThisConversation')} closeLabel={t('agents', 'closeSubagents')}
      className="subagents-dialog" onClose={() => setOpen(false)}>
      <div className="subagents-content">
        <label><Checkbox checked={includeDone} onChange={event => setIncludeDone(event.target.checked)} /> {t('agents', 'includeFinished')}</label>
        {error ? <p role="alert">{t('agents', 'couldNotLoadReportedTracking')} {renderMessage(error)}</p> : null}
        <div className="subagent-tabs" role="tablist" aria-label={t('agents', 'subagents2')}>
          {shown.map((agent, index) => <Button key={agent.id} id={`subagent-tab-${index}`} role="tab"
            aria-selected={agent.id === current?.id} aria-controls="subagent-details"
            onClick={() => setSelected(agent.id)} onKeyDown={event => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? shown.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : shown.length - 1)) % shown.length;
              setSelected(shown[next].id); document.getElementById(`subagent-tab-${next}`)?.focus();
            }} tabIndex={agent.id === current?.id ? 0 : -1}>
            {agent.name} <small>{agent.status}</small>
          </Button>)}
        </div>
        {current ? <section id="subagent-details" role="tabpanel" aria-labelledby={`subagent-tab-${shown.indexOf(current)}`}>
          <p className="muted">{current.id} · {current.status}</p>
          <h3>{t('agents', 'initialPrompt')}</h3>
          <pre>{current.prompt || t('agents', 'theProviderDidNotSendTheInitialPrompt')}</pre>
          <h3>{t('agents', 'currentTasks')}</h3>
          {current.active && current.tasks.length ? <ul>{current.tasks.map((task, index) => <li key={index}>{task}</li>)}</ul>
            : <p>{current.active ? t('agents', 'noTaskDetailsReportedYet') : t('agents', 'noActiveTasks')}</p>}
          {current.updates.length ? <><h3>{t('agents', 'updates')}</h3>{current.updates.map((update, index) => <pre key={index}>{update}</pre>)}</> : null}
          {current.result ? <><h3>{t('agents', 'lastReportedResult')}</h3><pre>{current.result}</pre></> : null}
        </section> : <p>{t('agents', 'noSubagents')} {includeDone ? t('agents', 'used') : 'actif'} {t('agents', 'inThisConversation')}</p>}
      </div>
    </ModalDialog> : null}
  </></LanguageDomain>;
}
