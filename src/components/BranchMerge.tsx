import { useEffect, useState } from 'react';
import { request } from '../api.ts';
import type { GitBranch, GitComparison, GitStatus } from '../types.ts';
import { t } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { renderMessage } from '../i18n/index.ts';
import { Button, Select } from './ui/Controls.tsx';

const key = (branch: GitBranch) => `${branch.remote ? 'remote' : 'local'}:${branch.name}`;

export default function BranchMerge({ branches, initialSource, git, disabled, onMerge, onClose }: {
  branches: GitBranch[]; initialSource: GitBranch; git: GitStatus; disabled: boolean;
  onMerge: (args: Record<string, unknown>) => Promise<boolean>; onClose: () => void;
}) {
  const [sourceKey, setSourceKey] = useState(key(initialSource));
  const [destination, setDestination] = useState(git.detached ? '' : git.branch);
  const [preview, setPreview] = useState<GitComparison | null>(null);
  const [failure, setFailure] = useState<ReturnType<typeof errorMessage> | null>(null);
  const [revision, setRevision] = useState(0);
  const source = branches.find(branch => key(branch) === sourceKey);
  const target = branches.find(branch => !branch.remote && branch.name === destination);
  const sameBranch = !!source && !source.remote && source.name === destination;
  useEffect(() => {
    let cancelled = false;
    setPreview(null); setFailure(null);
    if (!source || !target || sameBranch) return;
    const timer = setTimeout(() => {
      void request<GitComparison>('git.compare', { name: source.name, remote: source.remote, destination })
        .then(value => { if (!cancelled) setPreview(value); })
        .catch(error => { if (!cancelled) setFailure(errorMessage(error, 'git')); });
    }, 150);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [sourceKey, source?.name, source?.remote, destination, !!target, sameBranch, revision]);
  const clean = !git.files.length;
  return <section className="branch-merge" aria-label={t('git', 'mergeBranches')}>
    <div className="section-line"><h3>{t('git', 'mergeBranches')}</h3>
      <Button disabled={disabled} className="text-button" onClick={onClose}>{t('git', 'back')}</Button></div>
    <div className="branch-merge-selectors">
      <label>{t('git', 'mergeSourceLabel')}<Select value={sourceKey} disabled={disabled} onChange={event => setSourceKey(event.target.value)}>
        {branches.map(branch => <option key={key(branch)} value={key(branch)}>{branch.name}</option>)}
      </Select></label>
      <label>{t('git', 'mergeDestinationLabel')}<Select value={destination} disabled={disabled} onChange={event => setDestination(event.target.value)}>
        <option value="" disabled>{t('git', 'chooseDestination')}</option>
        {branches.filter(branch => !branch.remote).map(branch => <option key={branch.name} value={branch.name} disabled={branch.inWorktree}>{branch.name}{branch.inWorktree ? ` · ${t('git', 'usedInAnotherWorktree')}` : ''}</option>)}
      </Select></label>
    </div>
    {sameBranch ? <p className="git-notice">{t('git', 'errorGitSameBranch')}</p> : null}
    {!clean ? <p className="git-notice">{t('git', 'errorGitMergeRequiresCleanTree')}</p> : null}
    {failure ? <p role="alert" className="inline-error">{renderMessage(failure)}</p> : null}
    {!sameBranch && source && target && !preview && !failure ? <p role="status">{t('git', 'loadingComparison')}</p> : null}
    {preview ? <>
      <p role="status">{t('git', 'comparisonSummary', { commits: String(preview.count), files: String(preview.files.length) })}</p>
      <p className="small-copy muted">{t('git', 'comparisonScope')}</p>
      <details><summary>{t('git', 'incomingCommits')}</summary>
        <ul className="branch-commit-list">{preview.commits.map(commit => <li key={commit.oid}><code>{commit.oid}</code> {commit.subject}</li>)}</ul>
        {preview.count > preview.commits.length ? <p className="muted">{t('git', 'firstHundredCommits')}</p> : null}
      </details>
      <details><summary>{t('git', 'compareFiles')}</summary>
        <ul className="branch-commit-list">{preview.files.map(path => <li key={path}>{path}</li>)}</ul>
        <pre className="branch-comparison-patch" tabIndex={0}>{preview.patch || t('git', 'noLocalChanges')}</pre>
      </details>
    </> : null}
    <p>{t('git', 'activeAfterMerge', { branch: destination || '—' })}</p>
    <div className="dialog-actions">
      <Button variant="secondary" disabled={disabled} onClick={() => setRevision(value => value + 1)}>{t('git', 'refresh')}</Button>
      <Button variant="primary" disabled={disabled || !clean || !preview || !source || !target || target.inWorktree || sameBranch || preview.count === 0}
        onClick={async () => {
          if (!preview || !source) return;
          const done = await onMerge({ name: source.name, remote: source.remote, destination, sourceOid: preview.sourceOid, destinationOid: preview.destinationOid });
          if (done) onClose(); else setRevision(value => value + 1);
        }}>{t('git', 'mergeIntoValue', { p0: destination || '—' })}</Button>
    </div>
  </section>;
}
