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
import { agentStore } from '../agents/store.ts';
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
import { GroupHistory, type GroupPage } from '../agents/groupHistory.ts';
import { groupConversations, groupTimeline, participantNames } from '../agents/groupTimeline.ts';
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

const delegatedItems = new WeakMap<ChatItem, ChatItem>();
function delegatedItem(item: ChatItem) {
  let value = delegatedItems.get(item);
  if (!value) { value = { ...item, kind: 'assistant' }; delegatedItems.set(item, value); }
  return value;
}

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
  const locale = useLocale('agents');

  const conversation = useVisibleAgentSnapshot(useCallback(() => agentStore.get(id), [id]), visible);
  const [missionActivity, setMissionActivity] = useState<{ id: string; state: 'idle' | 'working' | 'waitingApproval' }>();
  const reportMissionActivity = useCallback((id: string, state: 'idle' | 'working' | 'waitingApproval') => setMissionActivity(previous => previous?.id === id && previous.state === state ? previous : { id, state }), []);
  const tracking = useSubagents(embedded ? undefined : conversation, visible);
  const sources = useMemo(() => conversation ? groupConversations(conversation, tracking.workers) : [], [conversation, tracking.workers]);
  const [archivePage, setArchivePage] = useState<GroupPage | null>(null);
  const archiveReader = useRef<GroupHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<DisplayMessage>('');
  const historyRequest = useRef(0);
  const displayItems = useMemo(() => archivePage
    ? [...(archivePage.sources.find(source => source.id === id)?.items ?? []), ...(conversation?.items.filter(item => item.status === 'pending') ?? [])]
    : conversation?.items, [archivePage, conversation?.items]);
  async function loadHistory() {
    const generation = ++historyRequest.current;
    setHistoryLoading(true); setHistoryError('');
    try {
      // A single conversation has a separate control for earlier resident items:
      // its archive control must start on disk and keep the native 50-item pages.
      // Groups also merge resident tails to bridge participants' archive cutoffs.
      const grouped = sources.length > 1;
      const reader = archiveReader.current ??= new GroupHistory(
        grouped ? sources : sources.map(source => ({ ...source, items: [] })),
        (owner, before) => agentStore.historyPage(owner, before),
        grouped ? entries[Math.max(0, entries.length - visibleCount)] : undefined,
      );
      const page = await reader.next(grouped ? 100 : 50);
      if (generation === historyRequest.current) { setArchivePage(page); stick.current = false; }
    } catch (reason) { if (generation === historyRequest.current) setHistoryError(errorMessage(reason, 'agents')); }
    finally { if (generation === historyRequest.current) setHistoryLoading(false); }
  }
  const timeline = useMemo(() => conversation ? groupTimeline(
    { ...conversation, items: displayItems ?? [] },
    (archivePage?.sources ?? sources).map(source => source.id === id ? { ...source, items: displayItems ?? [] } : source),
    archivePage ? (() => {
      const times = archivePage.sources.flatMap(source => source.items.map(item => item.createdAt ?? 0));
      const start = Math.min(...times), end = Math.max(...times);
      return tracking.events.filter(event => event.createdAt >= start && event.createdAt <= end);
    })() : tracking.events,
    tracking.agents,
  ) : [], [conversation, sources, displayItems, tracking.events, tracking.agents, id, archivePage]);
  const entries = useMemo(() => timeline.filter(entry => embedded
    ? entry.item?.kind === 'tool' || entry.item?.kind === 'reasoning'
    : showTools || (entry.item?.kind !== 'tool' && entry.item?.kind !== 'reasoning')), [timeline, embedded, showTools]);
  const participantSignature = [...tracking.agents.map(agent => [agent.id, agent.name]), ...sources.map(source => [source.id, source.missionId]), ...new Set(timeline.map(entry => entry.speaker))].map(value => JSON.stringify(value)).join('|');
  const names = useMemo(() => {
    const participants = [...tracking.agents, ...sources.filter(source => source.id !== id).map(source => ({ id: source.id, name: tracking.agents.find(agent => [source.id, source.sessionId, source.missionId].includes(agent.id))?.name })),
      ...timeline.filter(entry => entry.speaker !== id).map(entry => ({ id: entry.speaker }))];
    const canonical = (identity: string) => sources.find(source => source.id === identity)?.missionId || identity;
    const stored = participantNames(`${conversation?.provider}:${conversation?.sessionId ?? id}`, participants.map(participant => ({ ...participant, id: canonical(participant.id) })));
    return new Map(participants.map(participant => [participant.id, t('agents', 'groupParticipantName', { letter: stored.get(canonical(participant.id))! })]));
  }, [participantSignature, conversation?.sessionId, conversation?.provider, id, locale]);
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

  const workerActions = useRef(new Map<string, ItemActions>());
  function actionsFor(owner: string) {
    if (owner === id) return stableActions;
    let value = workerActions.current.get(owner);
    if (!value) {
      value = { onOpenFile: stableActions.onOpenFile, onShowDiff: stableActions.onShowDiff,
        onSend: text => { void sendToAgent(owner, text).catch(error => agentStore.apply(owner, [agentErrorEvent(error)])); },
        onAnswer: (item, answer, status, summary) => {
          void (async () => {
            if (item.status === 'ready') {
              if (answer.kind === 'plan' && answer.approve) { await setAgentMode(owner, 'default'); await sendToAgent(owner, t('agents', 'implementThisPlan')); }
              agentStore.markAnswered(owner, item.id, status, summary);
            } else await answerAgent(owner, item.requestId ?? item.id, answer, status, summary);
          })().catch(error => agentStore.apply(owner, [agentErrorEvent(error)]));
        },
      };
      workerActions.current.set(owner, value);
    }
    return value;
  }

  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && !archivePage && !pointerDown.current && Date.now() - lastScroll.current > 3000) {
      element.scrollTop = element.scrollHeight;
    }
  }, [timeline, showTools, archivePage]);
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
          {sources.some(source => source.historyArchived) && (!archivePage || archivePage.hasMore) ? <Button disabled={historyLoading} className="text-button" onClick={() => void loadHistory()}>{t('agents', 'historyOlder')}</Button> : null}
          {archivePage ? <Button className="text-button" onClick={() => { historyRequest.current++; setHistoryLoading(false); setArchivePage(null); archiveReader.current = null; setHistoryError(''); }}>{t('agents', 'historyRecent')}</Button> : null}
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
          {entries.length > visibleCount ? (
            <Button className="text-button" onClick={() => {
              stick.current = false;
              setHistoryWindow({ id, count: visibleCount + 100 });
            }}>{t('agents', 'show100EarlierItems')}</Button>
          ) : null}
          {entries.filter((entry, index) => index >= entries.length - visibleCount || entry.item?.status === 'pending').map(entry => {
            const item = entry.item;
            if (item && !showTools && (item.kind === 'tool' || item.kind === 'reasoning')) return null;
            const speaker = entry.speaker === id ? '' : names.get(entry.speaker) || entry.speaker;
            const role = entry.speaker === id ? 'groupPrincipal' : sources.some(source => source.id === entry.speaker) ? 'groupExecutor' : 'subagent';
            const target = entry.target ? entry.target.split(', ').map(value => names.get(value) || value).join(', ') : '';
            return <div key={entry.id} className="group-entry" data-speaker={speaker || 'principal'}>
              {item?.kind !== 'user' || entry.target ? <header className="group-speaker"><Icon name="delegation" size={13} />{speaker ? <strong>{speaker}</strong> : null}<span>{t('agents', role)}</span>{target ? <span>{t('agents', 'groupRecipient', { name: target })}</span> : null}</header> : null}
              {item ? <ItemView item={entry.target && item.kind === 'user' ? delegatedItem(item) : item} actions={actionsFor(entry.source)} /> : <ChatMessage side="assistant" createdAt={entry.createdAt}><Markdown text={entry.text || ''} onOpenFile={stableActions.onOpenFile} /></ChatMessage>}
            </div>;
          })}
          {(embedded ? [] : sources).flatMap(source => source.approvals.map((approval) => (
            <ApprovalCard
              key={`${source.id}:${approval.requestId}`}
              id={source.id}
              approval={approval}
              provider={source.provider}
              mode={source.mode}
            />
          )))}
        </div>
      </div>
      {!embedded ? <TaskReliability key={id} conversation={conversation} onDiagnostic={text => sendToAgent(id, text)} /> : null}
      {!embedded ? <AgentComposer
        conversation={conversation}
        subagents={conversation.demo ? <Subagents agents={tracking.agents.map(agent => ({ ...agent, name: names.get(agent.id) || agent.name }))} error={tracking.error} /> : <MissionContext conversationId={id} visible={visible} dirty={dirty} onApplied={onApplied} fileOpener={missionFile} onActivity={reportMissionActivity} render={(mission, content) => <Subagents agents={tracking.agents.map(agent => ({ ...agent, name: names.get(agent.id) || agent.name }))} error={tracking.error} mission={mission} missionContent={content} inspector={<ProjectMemory key={id} />} onOpenFile={path => missionFile.current?.(path)} />} />}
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
