import { messageReference, type DisplayMessage } from '../i18n/index.ts';
import { mascot, type MascotSnapshot, type MascotStore } from './store.ts';

type RequestReaction = { start: MascotSnapshot; completed: MascotSnapshot };
function gitLabels(): Record<string, [DisplayMessage, DisplayMessage]> { return {
  fetch: [messageReference('git', 'fetchingRemoteBranches'), messageReference('git', 'gitReferencesRefreshed')],
  pull: [messageReference('git', 'updatingBranch'), messageReference('git', 'branchUpdated')],
  push: [messageReference('git', 'pushingCommits'), messageReference('git', 'commitsPushed2')],
  commit: [messageReference('git', 'creatingCommit'), messageReference('git', 'commitCreated')],
  branch: [messageReference('git', 'creatingBranch'), messageReference('git', 'newBranchCheckedOut')],
  switch: [messageReference('git', 'switchingBranch'), messageReference('git', 'branchCheckedOut')],
  merge: [messageReference('git', 'mergingBranches'), messageReference('git', 'mergeCompleted')],
  mergeAbort: [messageReference('git', 'abortingMerge'), messageReference('git', 'mergeAborted')],
  mergeContinue: [messageReference('git', 'completingMerge'), messageReference('git', 'mergeCompleted')],
  stash: [messageReference('git', 'stashingChanges'), messageReference('git', 'changesStashed')],
  stashApply: [messageReference('git', 'applyingStash'), messageReference('git', 'stashAppliedAndKept')],
  stashPop: [messageReference('git', 'restoringStash'), messageReference('git', 'stashRestored')],
  stage: [messageReference('git', 'stagingFile'), messageReference('git', 'fileStaged')],
  unstage: [messageReference('git', 'removingFileFromIndex'), messageReference('git', 'fileUnstaged')],
  worktree: [messageReference('git', 'creatingWorktree'), messageReference('git', 'worktreeCreated')],
}; }

function reactionFor(method: string, args: Record<string, unknown>): RequestReaction | undefined {
  const missions: Record<string, MascotSnapshot['animation']> = {
    'mission.ensure': 'thinking',
    'mission.send': 'responding',
    'mission.interrupt': 'waiting',
    'mission.status': 'thinking',
    'mission.results': 'responding',
    'mission.propose_integration': 'goal',
  };
  if (missions[method]) return {
    start: { animation: missions[method], label: messageReference('general', 'atWork') },
    completed: { animation: missions[method], label: messageReference('general', 'operationCompleted') },
  };
  if (method === 'git.mutate') {
    const action = String(args.action);
    const [start, completed] = gitLabels()[action] ?? [
      messageReference('git', 'gitCommandRunning'),
      messageReference('git', 'gitCommandCompleted'),
    ];
    return {
      start: { animation: 'working', label: start },
      completed: {
        animation: ['commit', 'push', 'merge', 'mergeContinue'].includes(action) ? 'goal' : 'step',
        label: completed,
      },
    };
  }
  const files: Record<string, [DisplayMessage, DisplayMessage]> = {
    'workspace.write': [messageReference('general', 'savingFile'), messageReference('general', 'fileSaved')],
    'workspace.create': [
      args.directory ? messageReference('general', 'creatingFolder') : messageReference('general', 'creatingFile'),
      args.directory ? messageReference('general', 'folderCreated') : messageReference('general', 'fileCreated'),
    ],
    'workspace.rename': [messageReference('general', 'renamingFile'), messageReference('general', 'fileRenamed')],
    'workspace.delete': [messageReference('general', 'deletingFile'), messageReference('general', 'fileDeleted')],
  };
  if (files[method])
    return {
      start: { animation: 'responding', label: files[method][0] },
      completed: { animation: 'step', label: files[method][1] },
    };
  if (method === 'workspace.search_files' || method === 'workspace.search_text')
    return {
      start: { animation: 'thinking', label: messageReference('general', 'searchingProject') },
      completed: { animation: 'idle', label: messageReference('general', 'searchResultsReady') },
    };
  if (method === 'git.diff')
    return {
      start: { animation: 'thinking', label: messageReference('general', 'readingDifferences') },
      completed: { animation: 'idle', label: messageReference('general', 'comparisonReady') },
    };
  if (method === 'verification.run')
    return {
      start: { animation: 'working', label: messageReference('general', 'verificationRunning') },
      completed: { animation: 'success', label: messageReference('general', 'verificationPassed') },
    };
  if (method === 'terminal.start')
    return {
      start: { animation: 'working', label: messageReference('general', 'openingTerminal') },
      completed: { animation: 'success', label: messageReference('general', 'terminalOpened') },
    };
  // Background polling (status, overview, file reads, preferences…) stays quiet.
}

/** One connection point for real requests, with an operation lasting until completion. */
export async function trackMascotRequest<T>(
  method: string,
  args: Record<string, unknown>,
  run: () => Promise<T> | T,
  store: MascotStore = mascot,
): Promise<T> {
  const reaction = reactionFor(method, args);
  if (!reaction) return run();
  const finish = store.begin(reaction.start, reaction.completed);
  try {
    const result = await run();
    const data = (result as { data?: { exitCode?: number; error?: unknown } } | null)?.data;
    const failed =
      method === 'verification.run' && (!data || data.error !== undefined || data.exitCode !== 0);
    finish(failed ? 'error' : 'success');
    return result;
  } catch (error) {
    finish('error');
    throw error;
  }
}
