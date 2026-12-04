import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { desktop, request, subscribe } from '../api.ts';
import { agentStore } from '../agents/store.ts';
import type { Provider } from '../agents/types.ts';
import { t, translate, renderMessage, type DisplayMessage } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { Button } from './ui/Controls.tsx';
import AgentChat from './AgentChat.tsx';
import EditPreview from './EditPreview.tsx';
import type { ProposedFileEdit } from '../editorEdits.ts';
interface Mission { id: string; objective: string; modelMetadata?: { status?: string; version?: string; provenance?: string; cached?: boolean }; modelReason?: string; escalationReason?: string; status: string; updated?: number; proposed?: boolean; agentId?: string; provider?: Provider; alive?: boolean; runtime?: { model?: string; busy?: boolean; awaiting?: boolean; summary?: string; turnStatus?: string } }
interface Change { path: string; kind: string; conflict: boolean }
interface Results { items: Change[]; total: number; fingerprint: string }
interface Preview { before: { text?: string; binary?: boolean } | null; after: { text?: string; binary?: boolean } | null }
export default function MissionContext({ conversationId, visible, dirty, onApplied, fileOpener, render, onActivity }: { onActivity?: (id: string, state: 'idle' | 'working' | 'waitingApproval') => void; render?: (mission: Mission | null, content: ReactNode) => ReactNode; conversationId: string; visible: boolean; dirty: boolean; onApplied: () => void; fileOpener: { current: ((path: string) => void) | null } }) {
  const workers = useSyncExternalStore(agentStore.subscribe, agentStore.getAll);
  const [mission, setMission] = useState<Mission | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [results, setResults] = useState<Results | null>(null);
  const [preview, setPreview] = useState<ProposedFileEdit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  const live = useRef(false);
  const generation = useRef(0);
  const reviewedProposal = useRef('');
  const previousMission = useRef('');
  async function load() {
    const token = ++generation.current;
    const value = await request<Mission | null>('mission.status', { conversationId });
    if (!live.current || token !== generation.current) return;
    if (previousMission.current !== (value?.id ?? '') || value?.runtime?.busy) { setResults(null);  setPreview([]); }
    previousMission.current = value?.id ?? '';
    setMission(value);
    const proposalKey = value ? `${value.id}:${value.updated}` : '';
    if (value?.proposed && !value.runtime?.busy && reviewedProposal.current !== proposalKey) {
      const changes = await request<Results>('mission.results', { conversationId });
      if (!live.current || token !== generation.current) return;
      reviewedProposal.current = proposalKey; setResults(changes); 
    }
    if (value?.agentId && value.provider && !agentStore.get(value.agentId)) agentStore.create(value.agentId, value.provider, false, value.id, conversationId);
  }
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); } catch (reason) { if (live.current) setError(errorMessage(reason, 'agents')); }
    finally { if (live.current) { setBusy(false); await load().catch(reason => setError(errorMessage(reason, 'agents'))); } }
  }
  async function open(path: string) {
    const value = await request<Preview>('mission.file', { conversationId, path });
    if (!live.current) return;
    if (value.before?.binary || value.after?.binary) { setError(t('agents', 'missionBinary')); return; }
    setPreview([{ path, before: value.before?.text ?? '', after: value.after?.text ?? '', stamp: '' }]);
  }
  useEffect(() => {
    if (!desktop || !visible) return;
    live.current = true;
    let cleanup: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void load().catch(reason => { if (live.current) setError(errorMessage(reason, 'agents')); });
    void subscribe<{ conversationId: string }>('mission:changed', event => {
      if (event.conversationId !== conversationId) return;
      if (timer) return;
      timer = setTimeout(() => { timer = undefined; void load().catch(reason => { if (live.current) setError(errorMessage(reason, 'agents')); }); }, 150);
    }).then(stop => { if (!live.current) stop(); else cleanup = stop; }).catch(reason => { if (live.current) setError(errorMessage(reason, 'agents')); });
    return () => { live.current = false; generation.current++; clearTimeout(timer); cleanup?.(); fileOpener.current = null; };
  }, [conversationId, visible]);
  useEffect(() => {
    fileOpener.current = mission ? path => { void run(() => open(path)); } : null;
    return () => { fileOpener.current = null; };
  }, [mission, busy]);
  useEffect(() => {
    onActivity?.(conversationId, mission?.alive && mission.runtime?.awaiting ? 'waitingApproval' : mission?.alive && mission.runtime?.busy ? 'working' : 'idle');
  }, [conversationId, mission, onActivity]);
  if (!mission) return render ? render(null, null) : error ? <p role="alert" className="inline-error">{renderMessage(error)}</p> : null;
  const worker = workers.find(value => value.id === mission.agentId);
  const awaiting = !!worker?.approvals.length || !!mission.runtime?.awaiting;
  const workerBusy = mission.runtime?.busy && mission.alive;
  const stateKey = mission.status === 'integrating' ? 'missionIntegrating' : workerBusy ? 'missionRunning' : 'missionReview';
  const content = <section className="mission-context chat-item" aria-label={t('agents', 'missionWork')} aria-busy={busy}>
    <header className="mission-actions"><strong>{mission.objective}</strong><span>{translate('agents', stateKey)}</span></header>
    {mission.runtime?.summary ? <pre>{mission.runtime.summary}</pre> : null}
    {results ? <p>{t('agents', 'missionFileCount', { p0: String(results.total) })}</p> : null}
    {mission.agentId && agentStore.get(mission.agentId) ? <details open={expanded || awaiting} onToggle={event => setExpanded(event.currentTarget.open)}><summary>{t('agents', 'missionExecution')}</summary>{expanded || awaiting ? <div className="mission-executor"><AgentChat id={mission.agentId} embedded visible={visible} onOpenFile={path => void run(() => open(path))} onShowDiff={path => void run(() => open(path))} /></div> : null}</details> : null}
    {dirty ? <p role="status">{t('agents', 'missionBuffers')}</p> : null}
    {error ? <p role="alert" className="inline-error">{renderMessage(error)}</p> : null}
    <div className="mission-actions">
      {workerBusy ? <Button disabled={busy} onClick={() => void run(async () => { await request('mission.interrupt', { conversationId }); })}>{t('agents', 'interrupt')}</Button> : null}
      <Button disabled={busy || !!workerBusy || mission.status === 'integrating'} onClick={() => void run(async () => { const data = await request<Results>('mission.review', { conversationId }); setResults(data);  setReviewOpen(true); })}>{t('agents', 'missionResults')}</Button>
      {mission.status === 'integrating' ? <Button disabled={busy || dirty} onClick={() => void run(async () => { await request('mission.recover', { conversationId }); onApplied(); })}>{t('agents', 'missionRecover')}</Button> : null}
      <details><summary>{t('agents', 'missionDetails')}</summary><p className="muted">{t('agents', 'missionIsolation')}</p>
      {!workerBusy && !mission.alive && mission.status !== 'integrating' ? <Button variant="danger" disabled={busy} onClick={() => { if (window.confirm(t('agents', 'missionConfirm'))) void run(async () => { await request('mission.abandon', { conversationId }); setResults(null); }); }}>{t('agents', 'missionClean')}</Button> : null}</details>
    </div>
    {results && reviewOpen ? <div>
      {!results.total ? <p>{t('agents', 'missionNoChanges')}</p> : null}
      {results.total > 500 ? <p>{t('agents', 'missionPartial')}</p> : null}
      {results.items.map(change => <div className="mission-change" key={change.path}>
        <Button disabled={busy} onClick={() => void run(() => open(change.path))}>{change.path}</Button>
        <span>{translate('agents', ({ added: 'missionAdded', deleted: 'missionDeleted', modified: 'missionModified' } as Record<string, string>)[change.kind])}</span>
        {change.conflict ? <strong>{t('agents', 'missionConflict')}</strong> : null}
      </div>)}

    </div> : null}
    {preview.length ? <EditPreview readOnly title={t('agents', 'missionResults')} files={preview} onClose={() => setPreview([])} onApply={async () => {}} /> : null}
  </section>;
  return render ? render({ ...mission, runtime: { ...mission.runtime, awaiting } }, content) : content;
}
