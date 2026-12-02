import TaskReliability from './TaskReliability.tsx';
import MissionContext from './MissionContext.tsx';
import { agentErrorEvent } from '../i18n/errors.ts';
import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { t, storedMessage, renderMessage, type DisplayMessage } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button, TextArea } from './ui/Controls.tsx';
import ChatMessage from './ChatMessage.tsx';
import { ChoicePicker } from './ChoicePicker.tsx';
import { memo, useMemo, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { useVisibleAgentSnapshot } from '../agents/useVisibleStore.ts';
import { agentStore, type HistoryPage } from '../agents/store.ts';
import {
  answerAgent,
  interruptAgent,
  respondToAgent,
  sendToAgent,
  setAgentMode,
  setAgentModel,
} from '../agents/api.ts';
import { agentModes } from '../agents/preferences.ts';
import { approvalLabel } from '../agents/approvalLabel.ts';
import { PlanCard, QuestionCard, type RequestActions } from './AgentRequests.tsx';
import type { Approval, ChatItem, Conversation, Decision, Provider } from '../agents/types.ts';
import { providerNames } from '../agents/types.ts';
import { Markdown } from './Markdown.tsx';
import { Icon } from './Icon.tsx';
import Subagents from './Subagents.tsx';
import ProjectMemory from './ProjectMemory.tsx';
import SubagentExchange, { SubagentMessage } from './SubagentExchange.tsx';
import { useSubagents } from '../agents/useSubagents.ts';
import { AgentComposer } from './AgentComposer.tsx';

const toolLabels: Record<string, string> = {
  get command() { return t('agents', 'command'); },
  get fileRead() { return t('agents', 'read'); },
  get fileEdit() { return t('agents', 'edit'); },
  get search() { return t('agents', 'search'); },
  get web() { return t('agents', 'web'); },
  mcp: 'MCP',
  get agent() { return t('agents', 'subagent'); },
  get other() { return t('agents', 'tool'); },
};
const stateLabels: Record<string, string> = {
  get starting() { return t('agents', 'starting2'); },
  get idle() { return t('agents', 'ready'); },
  get working() { return t('agents', 'working'); },
  get waitingApproval() { return t('agents', 'awaitingYourApproval'); },
  get exited() { return t('agents', 'stopped'); },
};

interface Actions {
  onOpenFile: (path: string, line?: number) => void;
  onShowDiff: (path: string) => void;
}
type ItemActions = Actions & RequestActions;

/** One message or tool call. Memoized on the item object: unchanged items never re-render. */
const ItemView = memo(function ItemView({
  item,
  actions,
}: {
  item: ChatItem;
  actions: ItemActions;
}) {
  useLocale('agents');
  if (item.kind === 'plan') return <LanguageDomain domain="agents"><PlanCard item={item} actions={actions} /></LanguageDomain>;
  if (item.kind === 'question') return <LanguageDomain domain="agents"><QuestionCard item={item} actions={actions} /></LanguageDomain>;
  if (item.kind === 'user')
    return (
      <LanguageDomain domain="agents"><ChatMessage side="user" createdAt={item.createdAt}>{item.text}{item.images?.map((src, index) => <img className="chat-image" key={index} src={src} alt={t('agents', 'attachedImageValue', { p0: String(index + 1) })} />)}</ChatMessage></LanguageDomain>
    );
  if (item.kind === 'assistant')
    return (
      <LanguageDomain domain="agents"><ChatMessage side="assistant" createdAt={item.createdAt}>
        {item.streaming ? (
          <div className="chat-streaming">{item.text}</div>
        ) : (
          <Markdown text={item.text} onOpenFile={actions.onOpenFile} />
        )}
      </ChatMessage></LanguageDomain>
    );
  if (item.kind === 'reasoning')
    return (
      <LanguageDomain domain="agents"><details lang={localeFor('agents')} data-language-domain="agents" className="chat-item chat-reasoning">
        <summary>{t('agents', 'reasoning')}</summary>
        <div className="chat-streaming">{item.text}</div>
      </details></LanguageDomain>
    );
  if (item.kind === 'notice' || item.kind === 'error')
    return (
      <LanguageDomain domain="agents"><div lang={localeFor('agents')} data-language-domain="agents"
        className={`chat-item chat-${item.kind}`}
        role={item.kind === 'error' ? 'alert' : undefined}
      >
        <Icon name={item.kind === 'error' ? 'warning' : 'spark'} size={13} />
        <span>{storedMessage(item.text, item.messageRef)}</span>
      </div></LanguageDomain>
    );
  const status = item.running ? 'running' : item.ok === false ? 'failed' : 'done';
  const relativePath = item.path && !item.path.startsWith('/') ? item.path : null;
  return (
    <LanguageDomain domain="agents"><details lang={localeFor('agents')} data-language-domain="agents"
      className={`chat-item chat-tool tool-${status}`}
      open={item.tool === 'command' && item.running}
    >
      <summary>
        <span className={`tool-dot ${status}`} />
        <span className="tool-kind">{toolLabels[item.tool ?? 'other']}</span>
        <span className="tool-title">{item.title || item.path || ''}</span>
        {item.createdAt ? <time className="chat-time" dateTime={new Date(item.createdAt).toISOString()} title={new Date(item.createdAt).toLocaleString(localeFor('agents'))}>{new Date(item.createdAt).toLocaleTimeString(localeFor('agents'), { hour: '2-digit', minute: '2-digit' })}</time> : null}
        {relativePath ? (
          <span className="tool-actions">
            <Button
              className="text-button"
              onClick={(event) => {
                event.preventDefault();
                actions.onOpenFile(relativePath);
              }}
            > {t('agents', 'open')} </Button>
            {item.tool === 'fileEdit' ? (
              <Button
                className="text-button"
                onClick={(event) => {
                  event.preventDefault();
                  actions.onShowDiff(relativePath);
                }}
              > {t('agents', 'diff')} </Button>
            ) : null}
          </span>
        ) : null}
      </summary>
      {item.changes?.length ? (
        <ul className="tool-changes">
          {item.changes.map((change) => (
            <li key={change.path}>
              <span className="change-kind">{change.kind}</span>
              {change.path.startsWith('/') ? (
                change.path
              ) : (
                <Button className="text-button" onClick={() => actions.onShowDiff(change.path)}>
                  {change.path}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {item.output ? <pre className="tool-output">{item.output}</pre> : null}
    </details></LanguageDomain>
  );
});

/**
 * A permission request: what the agent wants to do and why, then one obvious
 * answer. "Always" shows its real scope; refusing can tell the agent what to do.
 */
function ApprovalCard({
  id,
  approval,
  provider,
  mode,
}: {
  id: string;
  approval: Approval;
  provider: Provider;
  mode?: string;
}) {
  useLocale('agents');

  const [busy, setBusy] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState('');
  const run = (action: Promise<unknown>) => {
    setBusy(true);
    void action
      .catch((error) => agentStore.apply(id, [agentErrorEvent(error)]))
      .finally(() => setBusy(false));
  };
  const decide = (decision: Decision) => run(respondToAgent(id, approval.requestId, decision));
  const refuse = () =>
    run(answerAgent(id, approval.requestId, { kind: 'refuse', message: reason.trim() }, 'closed'));
  const name = providerNames[provider];
  const what =
    approval.kind === 'command'
      ? t('agents', 'valueWantsToRunACommand', { p0: String(name) })
      : approval.kind === 'fileChange'
        ? t('agents', approval.title.includes(',') ? 'editManyFiles' : 'editOneFile', { name })
        : t('agents', 'valueWantsToUseValue', { p0: String(name), p1: String(approval.title) });
  const offerAuto = agentModes[provider].some((m) => m.id === 'auto') && mode !== 'auto';
  return (
    <LanguageDomain domain="agents"><section lang={localeFor('agents')} data-language-domain="agents" className="chat-item approval-card" aria-label={t('agents', 'approvalRequested')}>
      <header>
        <Icon name="warning" size={14} />
        <strong>{what}</strong>
      </header>
      {approval.description ? <p className="approval-why">{approval.description}</p> : null}
      {approval.kind === 'command' ? (
        <pre className="approval-command">{approval.title}</pre>
      ) : approval.kind === 'fileChange' ? (
        <div className="approval-file">
          <Icon name="edit" size={13} /> {approval.title}
        </div>
      ) : null}
      {approval.detail ? (
        <details className="approval-detail" open={approval.detail.length < 1200}>
          <summary>{approval.kind === 'fileChange' ? t('agents', 'contents') : t('agents', 'details')}</summary>
          <pre>{approval.detail}</pre>
        </details>
      ) : null}
      {refusing ? (
        <div className="approval-refuse">
          <TextArea
            autoFocus
            rows={2}
            aria-label={t('agents', 'whatShouldTheAgentDoInstead')}
            placeholder={t('agents', 'whatShouldTheAgentDoInsteadOptional')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                refuse();
              }
            }}
          />
          <Button variant="danger" disabled={busy} onClick={refuse}> {t('agents', 'deny')} </Button>
          <Button className="text-button" onClick={() => setRefusing(false)}> {t('agents', 'cancel')} </Button>
        </div>
      ) : (
        <div className="approval-actions">
          <Button variant="primary" disabled={busy} onClick={() => decide('allow')}>
            <Icon name="check" size={14} /> {t('agents', 'allow')} </Button>
          {approval.always ? (
            <Button
              className="text-button"
              disabled={busy}
              onClick={() => decide('allowForSession')}
            >
              {approvalLabel(approval)}
            </Button>
          ) : null}
          <Button className="text-button danger" disabled={busy} onClick={() => setRefusing(true)}> {t('agents', 'deny2')} </Button>
        </div>
      )}
      {offerAuto ? (
        <p className="approval-hint"> {t('agents', 'tooManyPrompts')}{' '}
          <Button
            className="text-button"
            onClick={() =>
              void setAgentMode(id, 'auto').catch((error) =>
                agentStore.apply(id, [agentErrorEvent(error)]),
              )
            }
          > {t('agents', 'switchThisConversationToAutoMode')} </Button>
          {provider === 'claude' ? t('agents', 'yourUsualTerminalMode') : ''}
        </p>
      ) : null}
    </section></LanguageDomain>
  );
}

/** Permission mode of a conversation; Shift+Tab in the composer cycles it. */
function ModeSwitch({ id, provider, mode }: { id: string; provider: Provider; mode?: string }) {
  useLocale('agents');

  return <LanguageDomain domain="agents"><ChoicePicker label={t('agents', 'approvalMode')} title={t('agents', 'changeModeShiftTab')}
    value={mode} options={agentModes[provider]} fallback={t('agents', 'mode')}
    onChange={next => { void setAgentMode(id, next).catch(error =>
      agentStore.apply(id, [agentErrorEvent(error)])); }} /></LanguageDomain>;
}

function ModelSwitch({ conversation }: { conversation: Conversation }) {
  useLocale('agents');

  const [changing, setChanging] = useState(false);
  const { id, provider, model, models, state, busy } = conversation;
  const selected =
    models.find((option) => option.id === model) ??
    models.find((option) => option.resolvedModel === model) ??
    (!model ? models.find((option) => option.id === 'default') : undefined);
  const value = selected?.id ?? model ?? '';
  return <LanguageDomain domain="agents"><ChoicePicker className="model-choice" label={t('agents', 'modelValue', { p0: String(providerNames[provider]) })}
    title={selected?.description || t('agents', 'modelForTheNextMessage')}
    value={value} options={models.map(option => ({ ...option, hint: option.description }))}
    fallback={model || (state === 'starting' ? t('agents', 'loading') : t('agents', 'currentModel'))}
    disabled={changing || busy || state !== 'idle' || !models.length}
    onChange={next => {
      setChanging(true);
      void setAgentModel(id, next)
        .catch(error => agentStore.apply(id, [agentErrorEvent(error)]))
        .finally(() => setChanging(false));
    }} /></LanguageDomain>;
}

export default function AgentChat({
  id,
  showTools = true,
  visible = true,
  embedded = false,
  dirty = false,
  onApplied = () => {},
  ...actions
}: { id: string; showTools?: boolean; visible?: boolean; embedded?: boolean; dirty?: boolean; onApplied?: () => void } & Actions) {
  useLocale('agents');

  const conversation = useVisibleAgentSnapshot(useCallback(() => agentStore.get(id), [id]), visible);
  const [missionActivity, setMissionActivity] = useState<{ id: string; state: 'idle' | 'working' | 'waitingApproval' }>();
  const reportMissionActivity = useCallback((id: string, state: 'idle' | 'working' | 'waitingApproval') => setMissionActivity(previous => previous?.id === id && previous.state === state ? previous : { id, state }), []);
  const tracking = useSubagents(embedded ? undefined : conversation);
  const names = useMemo(() => new Map(tracking.agents.map(agent => [agent.id, agent.name])), [tracking.agents]);
  const reports = useMemo(() => tracking.events
    .filter(event => event.kind === 'activity' && names.has(String(event.data.sessionId)) && event.message)
    .sort((a, b) => a.createdAt - b.createdAt), [tracking.events, names]);
  const [archivePage, setArchivePage] = useState<HistoryPage | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<DisplayMessage>('');
  const historyRequest = useRef(0);
  const displayItems = useMemo(() => archivePage
    ? [...archivePage.items, ...(conversation?.items.filter(item => item.status === 'pending') ?? [])]
    : conversation?.items, [archivePage, conversation?.items]);
  async function loadHistory() {
    const generation = ++historyRequest.current;
    setHistoryLoading(true); setHistoryError('');
    try {
      const page = await agentStore.historyPage(id, archivePage?.before);
      if (generation === historyRequest.current) { setArchivePage(page); stick.current = false; }
    } catch (reason) { if (generation === historyRequest.current) setHistoryError(errorMessage(reason, 'agents')); }
    finally { if (generation === historyRequest.current) setHistoryLoading(false); }
  }
  const timeline = useMemo(() => {
    type Entry = { id: string; item?: ChatItem; report?: typeof reports[number] };
    const result: Entry[] = [];
    let index = 0;
    const visibleReports = archivePage ? [] : reports;
    for (const item of displayItems ?? []) {
      while (index < visibleReports.length && visibleReports[index].createdAt <= (item.createdAt ?? 0)) {
        const report = visibleReports[index++];
        result.push({ id: `activity:${report.id}`, report });
      }
      result.push({ id: item.id, item });
    }
    for (; index < visibleReports.length; index++) result.push({ id: `activity:${visibleReports[index].id}`, report: visibleReports[index] });
    return result;
  }, [displayItems, reports, archivePage]);
  const scroller = useRef<HTMLDivElement>(null);
  const [historyWindow, setHistoryWindow] = useState({ id, count: 100 });
  const visibleCount = historyWindow.id === id ? historyWindow.count : 100;
  const stick = useRef(true);
  const lastScroll = useRef(0);
  const pointerDown = useRef(false);
  const missionFile = useRef<((path: string) => void) | null>(null);
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  // Stable object so memoized items do not re-render when the parent does.
  const [stableActions] = useState<ItemActions>(() => ({
    onOpenFile: (path) => missionFile.current ? missionFile.current(path) : actionsRef.current.onOpenFile(path),
    onShowDiff: (path) => missionFile.current ? missionFile.current(path) : actionsRef.current.onShowDiff(path),
    onAnswer: (item, answer, status, summary) => {
      stick.current = true;
      // A plan that is not a request (Codex, history): nothing to answer, only mark it.
      if (item.status === 'ready') {
        void (async () => {
          if (answer.kind === 'plan' && answer.approve) {
            await setAgentMode(id, 'default');
            await sendToAgent(id, t('agents', 'implementThisPlan'));
          }
          agentStore.markAnswered(id, item.id, status, summary);
        })().catch(error => agentStore.apply(id, [agentErrorEvent(error)]));
        return;
      }
      void answerAgent(id, item.requestId ?? item.id, answer, status, summary).catch((error) =>
        agentStore.apply(id, [agentErrorEvent(error)]),
      );
    },
    onSend: (text) => {
      stick.current = true;
      void sendToAgent(id, text).catch((error) =>
        agentStore.apply(id, [agentErrorEvent(error)]),
      );
    },
  }));

  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && !archivePage && !pointerDown.current && Date.now() - lastScroll.current > 3000) {
      element.scrollTop = element.scrollHeight;
    }
  }, [conversation, showTools, archivePage]);
  useLayoutEffect(() => {
    const element = scroller.current;
    const column = element?.firstElementChild;
    if (!element || !column) return;
    const observer = new ResizeObserver(() => {
      if (stick.current && !archivePage && !pointerDown.current && Date.now() - lastScroll.current > 3000)
        element.scrollTop = element.scrollHeight;
    });
    observer.observe(column);
    return () => observer.disconnect();
  }, [id, !!conversation, archivePage]);

  if (!conversation) return null;
  return (
    <LanguageDomain domain="agents"><section lang={localeFor('agents')} data-language-domain="agents"
      className="agent-chat"
      aria-label={t('agents', 'conversationValue', { p0: String(providerNames[conversation.provider]) })}
    >
      <div
        className="chat-scroll"
        ref={scroller}
        onWheel={() => { lastScroll.current = Date.now(); }}
        onTouchMove={() => { lastScroll.current = Date.now(); }}
        onPointerDown={() => { pointerDown.current = true; lastScroll.current = Date.now(); }}
        onPointerUp={() => { pointerDown.current = false; lastScroll.current = Date.now(); }}
        onPointerCancel={() => { pointerDown.current = false; }}
        onPointerLeave={() => { pointerDown.current = false; }}
        onKeyDown={(event) => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) lastScroll.current = Date.now(); }}
        onScroll={(event) => {
          if (pointerDown.current) lastScroll.current = Date.now();
          const element = event.currentTarget;
          stick.current = element.scrollHeight - element.scrollTop - element.clientHeight < 48;
        }}
      >
        <div className="chat-column">
          {conversation.historyError ? <p role="alert" className="inline-error">{renderMessage(conversation.historyError)}</p> : null}
          {historyError ? <p role="alert" className="inline-error">{renderMessage(historyError)}</p> : null}
          {conversation.historyArchived && (!archivePage || archivePage.hasMore) ? <Button disabled={historyLoading} className="text-button" onClick={() => void loadHistory()}>{t('agents', 'historyOlder')}</Button> : null}
          {archivePage ? <Button className="text-button" onClick={() => { historyRequest.current++; setHistoryLoading(false); setArchivePage(null); setHistoryError(''); }}>{t('agents', 'historyRecent')}</Button> : null}
          {!conversation.items.length ? (
            <div className="chat-empty">
              <span className="eyebrow">{providerNames[conversation.provider].toUpperCase()}</span>
              <h2>{t('agents', 'whatWouldYouLikeToBuild')}</h2>
              <p> {t('agents', 'theAgentWorksInThisProjectApprovalForSensitiveCommandsAnd')} </p>
              {conversation.demo ? (
                <p className="muted"> {t('agents', 'demoARecordedSessionIsReplayedNoAgentIsStarted')} </p>
              ) : null}
            </div>
          ) : null}
          {timeline.length > visibleCount ? (
            <Button className="text-button" onClick={() => {
              stick.current = false;
              setHistoryWindow({ id, count: visibleCount + 100 });
            }}>{t('agents', 'show100EarlierItems')}</Button>
          ) : null}
          {timeline.filter((entry, index) => index >= timeline.length - visibleCount || entry.item?.status === 'pending').map(entry => {
            if (entry.report) return <div className="chat-item" key={entry.id}><SubagentMessage
              name={names.get(String(entry.report.data.sessionId))!} text={entry.report.message} onOpenFile={stableActions.onOpenFile} /></div>;
            const item = entry.item!;
            if (item.kind === 'tool' && item.tool === 'agent') return <SubagentExchange key={entry.id} item={item} names={names} onOpenFile={stableActions.onOpenFile} />;
            return showTools || (item.kind !== 'tool' && item.kind !== 'reasoning') ? <ItemView key={entry.id} item={item} actions={stableActions} /> : null;
          })}
          {conversation.approvals.map((approval) => (
            <ApprovalCard
              key={approval.requestId}
              id={id}
              approval={approval}
              provider={conversation.provider}
              mode={conversation.mode}
            />
          ))}
        </div>
      </div>
      <TaskReliability key={id} conversation={conversation} onDiagnostic={text => sendToAgent(id, text)} />
      {!embedded ? <AgentComposer
        conversation={conversation}
        subagents={conversation.demo ? <Subagents agents={tracking.agents} error={tracking.error} /> : <MissionContext conversationId={id} visible={visible} dirty={dirty} onApplied={onApplied} fileOpener={missionFile} onActivity={reportMissionActivity} render={(mission, content) => <Subagents agents={tracking.agents} error={tracking.error} mission={mission} missionContent={content} inspector={<ProjectMemory key={id} />} onOpenFile={path => missionFile.current?.(path)} />} />}
        onSend={async (text, images) => {
          stick.current = true;
          await sendToAgent(id, text, images);
        }}
      >
        <ModelSwitch conversation={conversation} />
        <ModeSwitch id={id} provider={conversation.provider} mode={conversation.mode} />
        <span className={`agent-state state-${tracking.state === 'waitingApproval' || (missionActivity?.id === id && missionActivity.state === 'waitingApproval') ? 'waitingApproval' : missionActivity?.id === id && missionActivity.state === 'working' ? 'working' : tracking.state}`}>
          <span className="status-dot" /> {stateLabels[tracking.state === 'waitingApproval' || (missionActivity?.id === id && missionActivity.state === 'waitingApproval') ? 'waitingApproval' : missionActivity?.id === id && missionActivity.state === 'working' ? 'working' : tracking.state]}
          {conversation.costUsd ? ` · ${conversation.costUsd.toFixed(2)} $` : ''}
        </span>
        {conversation.busy ? (
          <Button className="text-button" onClick={() => void interruptAgent(id)}> {t('agents', 'interrupt')} </Button>
        ) : null}
      </AgentComposer> : null}
    </section></LanguageDomain>
  );
}
