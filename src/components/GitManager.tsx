import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { type DisplayMessage, messageReference, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Text, Button, Select, TextInput } from './ui/Controls.tsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../api.ts';
import type { GitBranch, GitOverview, GitStatus } from '../types.ts';
import { Icon } from './Icon.tsx';

export type GitTab = 'branches' | 'stashes';
type Operation = {
  action: string;
  args: Record<string, unknown>;
  title: DisplayMessage;
  description: DisplayMessage;
  submit: DisplayMessage;
};

export function GitToolbar({
  git,
  busy,
  onManage,
  onMutate,
}: {
  git: GitStatus;
  busy: boolean;
  onManage: (tab: GitTab) => void;
  onMutate: (action: string) => void;
}) {
  useLocale('git');

  if (!git.isRepo) return null;
  return (
    <LanguageDomain domain="git"><div lang={localeFor('git')} data-language-domain="git" className="git-toolbar" aria-label={t('git', 'gitActions')}>
      <div className="git-toolbar-group">
        <Button className="button secondary small" onClick={() => onManage('branches')}>
          <Icon name="branch" size={14} /> {t('git', 'branches')} </Button>
        <Button className="button secondary small" onClick={() => onManage('stashes')}>
          <Icon name="history" size={14} /> {t('git', 'stash')} </Button>
      </div>
      <div className="git-toolbar-group">
        <Button
          className="text-button"
          disabled={busy}
          title={t('git', 'fetchRetrieveReferencesFromAllRemotesWithoutChangingYourFiles')}
          onClick={() => onMutate('fetch')}
        > {t('git', 'fetch')} </Button>
        <Button
          className="text-button"
          disabled={busy || !git.upstream || git.merging}
          title={t('git', 'pullUpdateTheActiveBranchFastForwardOnly')}
          onClick={() => onMutate('pull')}
        > {t('git', 'pull')} </Button>
        <Button
          className="text-button"
          disabled={busy || git.merging || git.detached}
          title={t('git', 'pushPublishCommitsFromTheActiveBranch')}
          onClick={() => (git.upstream ? onMutate('push') : onManage('branches'))}
        > {t('git', 'push')} </Button>
      </div>
    </div></LanguageDomain>
  );
}

export default function GitManager({
  git,
  workspaceId,
  initialTab,
  dirty,
  busy,
  onClose,
  onMutate,
}: {
  git: GitStatus;
  workspaceId: string;
  initialTab: GitTab;
  dirty: boolean;
  busy: boolean;
  onClose: () => void;
  onMutate: (action: string, args?: Record<string, unknown>) => Promise<void>;
}) {
  useLocale('git');

  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState(initialTab);
  const [data, setData] = useState<GitOverview>({ branches: [], stashes: [], remotes: [] });
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  const [feedback, setFeedback] = useState<DisplayMessage>('');
  const [filter, setFilter] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [remote, setRemote] = useState('');
  const [pending, setPending] = useState<Operation | null>(null);
  const generation = useRef(0);
  const running = useRef(false);
  const [working, setWorking] = useState(false);
  const blocked = busy || working;
  // Status requests return fresh objects even when nothing in Git has changed.
  const gitRevision = JSON.stringify(git);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const load = useCallback(async () => {
    const expected = ++generation.current;
    setLoading(true);
    try {
      const result = await request<GitOverview>('git.overview');
      if (expected !== generation.current) return;
      setData(result);
      setLoaded(true);
      setRemote((current) =>
        result.remotes.includes(current)
          ? current
          : result.remotes.includes('origin')
            ? 'origin'
            : result.remotes[0] ?? '',
      );
    } catch (value) {
      if (expected === generation.current) setError(errorMessage(value, 'git'));
    } finally {
      if (expected === generation.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    return () => {
      generation.current++;
    };
  }, [load, workspaceId, gitRevision]);

  async function perform(
    action: string,
    args: Record<string, unknown> = {},
    success: DisplayMessage = messageReference('git', 'operationCompleted'),
  ) {
    if (running.current || busy) return;
    running.current = true;
    setWorking(true);
    setError('');
    setFeedback('');
    try {
      await onMutate(action, args);
      setPending(null);
      setName('');
      setMessage('');
      setFeedback(success);
    } catch (value) {
      setError(errorMessage(value, 'git'));
    } finally {
      await load();
      running.current = false;
      setWorking(false);
    }
  }
  function switchBranch(branch: GitBranch) {
    setPending({
      action: 'switch',
      args: { name: branch.name, remote: branch.remote },
      title: messageReference('git', 'switchToValue', { p0: String(branch.name) }),
      description: branch.remote
        ? messageReference('git', 'activateTheLocalBranchTrackingValueOrCreateItIfIt', { p0: String(branch.name) })
        : messageReference('git', 'switchTheActiveBranchFromValueToValueGitWillRefuse', { p0: String(git.branch), p1: String(branch.name) }),
      submit: messageReference('git', 'switchBranch'),
    });
  }
  function mergeBranch(branch: GitBranch) {
    setPending({
      action: 'merge',
      args: { name: branch.name, remote: branch.remote },
      title: messageReference('git', 'mergeBranches'),
      description: messageReference('git', 'sourceValueDestinationValueActiveBranchCommitsFromValueWillBe', { p0: String(branch.name), p1: String(git.branch), p2: String(branch.name), p3: String(git.branch) }),
      submit: messageReference('git', 'mergeIntoValue', { p0: String(git.branch) }),
    });
  }
  const conflicts = git.files.filter((file) => file.conflicted).length;
  const branches = data.branches.filter((branch) =>
    branch.name.toLowerCase().includes(filter.toLowerCase()),
  );
  const canChange = !blocked && !loading && !dirty && !git.merging && !conflicts;
  return (
    <LanguageDomain domain="git"><dialog lang={localeFor('git')} data-language-domain="git"
      ref={dialog}
      className="dialog git-manager"
      aria-labelledby="git-manager-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!blocked) onClose();
      }}
    >
      <div className="dialog-heading">
        <div>
          <span className="eyebrow">{t('git', 'manageRepository')}</span>
          <h2 id="git-manager-title">{t('git', 'branchesAndStashes')}</h2>
        </div>
        <Button
          variant="icon"
          disabled={blocked}
          aria-label={t('git', 'closeGitManager')}
          onClick={onClose}
        >
          <Icon name="close" />
        </Button>
      </div>
      <div className="git-current-branch">
        <Icon name="branch" size={18} />
        <div>
          <strong>{git.branch}</strong>
          <small>
            {git.detached
              ? t('git', 'detachedHeadChooseABranch')
              : git.upstream || t('git', 'localBranchNoUpstream')}
          </small>
        </div>
        <span>
          {git.ahead ?? 0} {t('git', 'toPush')} {git.behind ?? 0} {t('git', 'toFetch')} </span>
      </div>
      {dirty ? (
        <p className="git-notice"> {t('git', 'someTabsContainUnsavedTextSaveOrCloseThemBeforeChanging')} </p>
      ) : null}
      {git.merging || conflicts ? (
        <div className="git-notice">
          <strong>{conflicts ? t('git', 'valueConflictingFileS', { p0: String(conflicts) }) : t('git', 'mergeInProgress')}</strong>
          <p> {t('git', 'resolveConflictsInTheFilesThenStageTheFixesFromThe')}{!git.merging ? t('git', 'theStashIsKeptIfRestoringItFails') : ''}
          </p>
          {git.merging ? (
            <div className="git-toolbar-group">
              <Button
                className="button secondary small"
                disabled={blocked || dirty || !!conflicts}
                onClick={() => void perform('mergeContinue', {}, messageReference('git', 'mergeCompleted'))}
              > {t('git', 'completeMerge')} </Button>
              <Button
                className="text-button"
                disabled={blocked || dirty}
                onClick={() =>
                  setPending({
                    action: 'mergeAbort',
                    args: {},
                    title: messageReference('git', 'abortMerge'),
                    description:
                      messageReference('git', 'returnToTheStateBeforeTheMergeFixesMadeToResolve'),
                    submit: messageReference('git', 'abortMerge'),
                  })
                }
              > {t('git', 'abortMerge')} </Button>
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="git-manager-tabs" role="tablist" aria-label={t('git', 'repositoryManagement')}>
        {(['branches', 'stashes'] as const).map((value) => (
          <Button
            key={value}
            role="tab"
            aria-selected={tab === value}
            disabled={blocked}
            onClick={() => {
              setTab(value);
              setPending(null);
              setError('');
            }}
          >
            {value === 'branches'
              ? t('git', 'branchesValue', { p0: String(data.branches.length) })
              : t('git', 'stashesValue', { p0: String(data.stashes.length) })}
          </Button>
        ))}
        <Button
          variant="icon"
          aria-label={t('git', 'refreshBranchesAndStashes')}
          disabled={blocked || loading}
          onClick={() => void load()}
        >
          <Icon name="refresh" size={15} />
        </Button>
      </div>
      {error ? (
        <p role="alert" className="inline-error git-operation-error">
          {renderMessage(error)}
        </p>
      ) : null}
      {feedback ? (
        <p role="status" className="git-feedback">
          <Icon name="check" size={15} />
          {renderMessage(feedback)}
        </p>
      ) : null}
      {pending ? (
        <section className="git-operation-confirm">
          <h3>{renderMessage(pending.title)}</h3>
          <p>{renderMessage(pending.description)}</p>
          <div className="dialog-actions">
            <Button
              variant="secondary"
              disabled={blocked}
              onClick={() => {
                setPending(null);
                setError('');
              }}
            > {t('git', 'back')} </Button>
            <Button
              variant="primary"
              disabled={blocked || dirty}
              onClick={() => void perform(pending.action, pending.args)}
            >
              {blocked ? t('git', 'working') : renderMessage(pending.submit)}
            </Button>
          </div>
        </section>
      ) : tab === 'branches' ? (
        <>
          <form
            className="git-inline-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canChange || !name.trim()) return;
              void perform('branch', { name: name.trim() }, messageReference('git', 'branchCreatedAndCheckedOut'));
            }}
          >
            <label htmlFor="new-git-branch">{t('git', 'newBranchFrom')} {git.branch}</label>
            <div>
              <TextInput
                id="new-git-branch"
                required
                value={name}
                placeholder={t('git', 'featureMyTask')}
                disabled={!canChange}
                onChange={(event) => setName(event.target.value)}
              />
              <Button type="submit" className="button small" disabled={!canChange || !name.trim()}> {t('git', 'createAndSwitch')} </Button>
            </div>
          </form>
          <div className="git-sync-actions">
            <Button
              className="button secondary small"
              disabled={blocked}
              onClick={() =>
                void perform(
                  'fetch',
                  {},
                  messageReference('git', 'remoteReferencesRefreshedYourFilesHaveNotChanged'),
                )
              }
            > {t('git', 'fetch2')} </Button>
            <Button
              className="button secondary small"
              disabled={!canChange || !git.upstream}
              onClick={() => void perform('pull', {}, messageReference('git', 'branchUpdatedWithAFastForwardMerge'))}
            > {t('git', 'pull2')} </Button>
            {!git.upstream && data.remotes.length ? (
              <label> {t('git', 'remote')} <Select
                  aria-label={t('git', 'remoteToPushTo')}
                  value={remote}
                  onChange={(event) => setRemote(event.target.value)}
                  disabled={blocked}
                >
                  {data.remotes.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </Select>
              </label>
            ) : null}
            <Button
              className="button secondary small"
              disabled={blocked || !data.remotes.length || git.detached || git.merging}
              onClick={() =>
                void perform('push', git.upstream ? {} : { remote }, messageReference('git', 'commitsPushed'))
              }
            > {t('git', 'push2')} </Button>
          </div>
          <p className="small-copy muted"> {t('git', 'toMergeIntoAnotherDestinationActivateItFirstThenChooseThe')} </p>
          <div className="search-input">
            <Icon name="search" size={15} />
            <TextInput
              aria-label={t('git', 'filterBranches')}
              value={filter}
              placeholder={t('git', 'filterBranches2')}
              onChange={(event) => setFilter(event.target.value)}
            />
          </div>
          <div className="git-branch-list" aria-busy={loading}>
            {loading && !loaded ? (
              <p className="muted">{t('git', 'loadingBranches')}</p>
            ) : (
              (['local', 'remote'] as const).map((kind) => (
                <section key={kind}>
                  <h3>{kind === 'local' ? t('git', 'localBranches') : t('git', 'remoteBranches')}</h3>
                  {branches
                    .filter((branch) => branch.remote === (kind === 'remote'))
                    .map((branch) => (
                      <div
                        className={`git-branch-row ${branch.current ? 'current' : ''}`}
                        key={`${kind}:${branch.name}`}
                      >
                        <Icon name="branch" size={14} />
                        <div>
                          <strong>{branch.name}</strong>
                          <small>
                            {branch.current
                              ? t('git', 'active')
                              : branch.inWorktree
                                ? t('git', 'usedInAnotherWorktree')
                                : branch.upstream ||
                                  (branch.remote ? t('git', 'remoteBranch') : t('git', 'local'))}
                          </small>
                        </div>
                        {!branch.current ? (
                          <div className="git-toolbar-group">
                            <Button
                              className="text-button"
                              disabled={!canChange || branch.inWorktree}
                              aria-label={t('git', 'switchToValue2', { p0: String(branch.name) })}
                              onClick={() => switchBranch(branch)}
                            > {t('git', 'switch')} </Button>
                            <Button
                              className="text-button"
                              disabled={!canChange || git.detached}
                              aria-label={t('git', 'mergeValueIntoValue', { p0: String(branch.name), p1: String(git.branch) })}
                              onClick={() => mergeBranch(branch)}
                            > {t('git', 'merge')} </Button>
                          </div>
                        ) : (
                          <Icon name="check" size={16} />
                        )}
                      </div>
                    ))}
                  {!branches.some((branch) => branch.remote === (kind === 'remote')) ? (
                    <Text tone="muted" className="small-copy"> {t('git', filter ? kind === 'local' ? 'noMatchingLocalBranches' : 'noMatchingRemoteBranches' : kind === 'local' ? 'noLocalBranches' : 'noRemoteBranches')}
                    </Text>
                  ) : null}
                </section>
              ))
            )}
          </div>
        </>
      ) : (
        <>
          <form
            className="git-inline-form"
            onSubmit={(event) => {
              event.preventDefault();
              void perform('stash', { message }, messageReference('git', 'changesStashed'));
            }}
          >
            <label htmlFor="new-git-stash">{t('git', 'stashChanges')}</label>
            <Text tone="muted" className="small-copy"> {t('git', 'includesTrackedAndUntrackedFilesExceptThoseIgnoredByGitYou')} </Text>
            <div>
              <TextInput
                id="new-git-stash"
                value={message}
                placeholder={t('git', 'optionalStashDescription')}
                disabled={!canChange}
                onChange={(event) => setMessage(event.target.value)}
              />
              <Button className="button small" disabled={!canChange || !git.files.length}> {t('git', 'createStash')} </Button>
            </div>
          </form>
          <div className="git-stash-list" aria-busy={loading}>
            {loading && !loaded ? (
              <p className="muted">{t('git', 'loadingStashes')}</p>
            ) : (
              data.stashes.map((stash) => (
                <article className="git-stash-row" key={stash.oid}>
                  <code>{stash.id}</code>
                  <p>{stash.message}</p>
                  <div className="git-toolbar-group">
                    <Button
                      className="button secondary small"
                      disabled={!canChange}
                      onClick={() =>
                        setPending({
                          action: 'stashApply',
                          args: { oid: stash.oid },
                          title: messageReference('git', 'applyStash'),
                          description: messageReference('git', 'valueRestoreFilesOnValueAndKeepTheStashInThe', { p0: String(stash.message), p1: String(git.branch) }),
                          submit: messageReference('git', 'applyAndKeep'),
                        })
                      }
                    > {t('git', 'applyAndKeep')} </Button>
                    <Button
                      className="button secondary small"
                      disabled={!canChange}
                      onClick={() =>
                        setPending({
                          action: 'stashPop',
                          args: { oid: stash.oid },
                          title: messageReference('git', 'restoreStash'),
                          description: messageReference('git', 'valueRestoreFilesOnValueAndRemoveThisStashIfSuccessful', { p0: String(stash.message), p1: String(git.branch) }),
                          submit: messageReference('git', 'restoreAndRemove'),
                        })
                      }
                    > {t('git', 'restoreAndRemovePop')} </Button>
                  </div>
                </article>
              ))
            )}
            {loaded && !data.stashes.length ? (
              <div className="git-clean">
                <Icon name="history" size={28} />
                <h3>{t('git', 'noPendingStashes')}</h3>
                <p>{t('git', 'stashYourChangesToSwitchBranchesWithoutLosingThem')}</p>
              </div>
            ) : null}
          </div>
        </>
      )}
      <div className="dialog-actions">
        <Button variant="secondary" disabled={blocked} onClick={onClose}> {t('git', 'close')} </Button>
      </div>
    </dialog></LanguageDomain>
  );
}
