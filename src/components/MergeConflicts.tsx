import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { request } from '../api.ts';
import type { GitConflict } from '../types.ts';
import { conflictBlocks, hasConflictMarkers, resolveBlock } from '../gitConflicts.ts';
import { t, renderMessage } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { Button, Select } from './ui/Controls.tsx';
import ModalDialog from './ModalDialog.tsx';

const ConflictEditor = lazy(() => import('./ConflictEditor.tsx'));

export default function MergeConflicts({ path, blocked, onResolve, onClose }: {
  path: string; blocked: boolean;
  onResolve: (args: Record<string, unknown>) => Promise<void>; onClose: () => void;
}) {
  const [data, setData] = useState<GitConflict | null>(null);
  const [result, setResult] = useState('');
  const [failure, setFailure] = useState<ReturnType<typeof errorMessage> | null>(null);
  const [working, setWorking] = useState(false);
  const [confirmation, setConfirmation] = useState<'destination' | 'source' | 'close' | null>(null);
  const [active, setActive] = useState(0);
  const [visibleSide, setVisibleSide] = useState<'destination' | 'source'>('destination');
  const [revision, setRevision] = useState(0);
  const running = useRef(false);
  useEffect(() => {
    let cancelled = false;
    setData(null); setFailure(null);
    void request<GitConflict>('git.conflict', { path }).then(value => {
      if (!cancelled) { setData(value); setResult(value.content); setActive(0); }
    }).catch(error => { if (!cancelled) setFailure(errorMessage(error, 'git')); });
    return () => { cancelled = true; };
  }, [path, revision]);
  const blocks = useMemo(() => conflictBlocks(result), [result]);
  const current = blocks[Math.min(active, Math.max(0, blocks.length - 1))];
  const busy = blocked || working;
  function close() {
    if (busy) return;
    if (data && result !== data.content) setConfirmation('close'); else onClose();
  }
  async function resolve(choice: 'result' | 'destination' | 'source') {
    if (!data || running.current || busy) return;
    running.current = true; setWorking(true); setFailure(null);
    try {
      await onResolve({ path, token: data.token, choice, ...(choice === 'result' ? { content: result } : {}) });
      onClose();
    } catch (error) { setFailure(errorMessage(error, 'git')); }
    finally { running.current = false; setWorking(false); setConfirmation(null); }
  }
  const destination = data?.destinationName || t('git', 'mergeDestinationLabel');
  const source = data?.sourceName || t('git', 'mergeSourceLabel');
  return <ModalDialog title={t('git', 'resolveFile', { path })} closeLabel={t('git', 'closeConflictEditor')} className="merge-conflicts-dialog" onClose={close}>
    {failure ? <div role="alert" className="inline-error"><p>{renderMessage(failure)}</p>
      <Button disabled={busy} variant="secondary" onClick={() => {
        // Keep the draft until the user explicitly agrees to discard it.
        if (data && result !== data.content) setConfirmation('close');
        else setRevision(value => value + 1);
      }}>{t('git', 'refresh')}</Button></div> : null}
    {!data && !failure ? <p role="status">{t('git', 'loadingConflict')}</p> : null}
    {data ? <>
      <div className="conflict-toolbar">
        <span role="status">{t('git', 'remainingConflicts', { count: String(blocks.length) })}</span>
        <Button variant="secondary" disabled={busy || !blocks.length} onClick={() => setActive(value => Math.max(0, value - 1))}>{t('git', 'previousConflict')}</Button>
        <Button variant="secondary" disabled={busy || !blocks.length} onClick={() => setActive(value => Math.min(blocks.length - 1, value + 1))}>{t('git', 'nextConflict')}</Button>
        <label className="conflict-side-toggle">{t('git', 'comparison')}<Select value={visibleSide} onChange={event => setVisibleSide(event.target.value as 'destination' | 'source')}>
          <option value="destination">{destination}</option><option value="source">{source}</option>
        </Select></label>
      </div>
      {data.binary ? <p className="git-notice">{t('git', 'binaryConflictHelp')}</p> : <>
        {current ? <div className="conflict-block-actions">
          <span>{t('git', 'currentConflict', { current: String(Math.min(active, blocks.length - 1) + 1), total: String(blocks.length) })}</span>
          {(['destination', 'source', 'both'] as const).map(choice => <Button key={choice} variant="secondary" disabled={busy}
            onClick={() => setResult(value => resolveBlock(value, current, choice))}>{choice === 'both' ? t('git', 'keepBothBlocks') : t('git', 'keepBlockFrom', { branch: choice === 'destination' ? destination : source })}</Button>)}
        </div> : null}
        <div className={`conflict-panes show-${visibleSide}`}>
          <Suspense fallback={<p>{t('git', 'loadingConflict')}</p>}>
            <section className="conflict-pane conflict-destination"><h3>{destination} <small>{t('git', 'mergeDestinationLabel')}</small></h3>
              {!data.destinationExists ? <p>{t('git', 'deletedOnThisSide')}</p> : null}
              <ConflictEditor path={path} value={data.destination ?? ''} readOnly label={t('git', 'versionFrom', { branch: destination })} />
            </section>
            <section className="conflict-pane conflict-result"><h3>{t('git', 'mergeResult')}</h3>
              <ConflictEditor path={path} value={result} readOnly={busy} label={t('git', 'mergeResult')} revealOffset={current?.start} onChange={setResult} />
            </section>
            <section className="conflict-pane conflict-source"><h3>{source} <small>{t('git', 'mergeSourceLabel')}</small></h3>
              {!data.sourceExists ? <p>{t('git', 'deletedOnThisSide')}</p> : null}
              <ConflictEditor path={path} value={data.source ?? ''} readOnly label={t('git', 'versionFrom', { branch: source })} />
            </section>
          </Suspense>
        </div>
        <details className="conflict-base"><summary>{t('git', 'commonAncestor')}</summary><pre>{data.base ?? t('git', 'deletedOnThisSide')}</pre></details>
      </>}
      {confirmation ? <section className="git-operation-confirm" role="alert">
        <p>{confirmation === 'close' ? t('git', 'discardConflictDraft') : t('git', 'replaceWholeFile', { branch: confirmation === 'destination' ? destination : source })}</p>
        <div className="dialog-actions"><Button disabled={busy} variant="secondary" onClick={() => setConfirmation(null)}>{t('git', 'back')}</Button>
          <Button disabled={busy} variant="danger" onClick={() => { if (confirmation === 'close') onClose(); else void resolve(confirmation); }}>{t('git', 'continue')}</Button></div>
      </section> : <div className="conflict-footer">
        <div>{(['destination', 'source'] as const).map(side => <Button key={side} disabled={busy} variant="secondary" onClick={() => setConfirmation(side)}>{t('git', data[side === 'destination' ? 'destinationExists' : 'sourceExists'] ? 'keepWholeVersion' : 'acceptDeletionFrom', { branch: side === 'destination' ? destination : source })}</Button>)}</div>
        {!data.binary ? <Button disabled={busy || hasConflictMarkers(result)} variant="primary" onClick={() => void resolve('result')}>{t('git', 'saveAndResolve')}</Button> : null}
      </div>}
    </> : null}
  </ModalDialog>;
}
