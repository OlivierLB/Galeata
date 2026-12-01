import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { request } from '../api.ts';
import type { GitBranch, GitOverview, GitStatus } from '../types.ts';
import { t, renderMessage } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { LanguageDomain, useLocale } from '../i18n/react.tsx';
import ModalDialog from './ModalDialog.tsx';
import { Button, TextInput } from './ui/Controls.tsx';
import { Icon } from './Icon.tsx';
import type { GitTab } from './GitManager.tsx';

const branchKey = (branch: GitBranch) => `${branch.remote ? 'remote' : 'local'}:${branch.name}`;
function readList(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, 30) : [];
  } catch { return []; }
}

export default function BranchPicker({ workspaceId, git, busy, dirty, onClose, onManage, onMerge, onMutate }: {
  workspaceId: string; git: GitStatus; busy: boolean; dirty: boolean; onClose: () => void;
  onManage: (tab: GitTab) => void; onMerge: (branch: GitBranch) => void;
  onMutate: (action: string, args?: Record<string, unknown>) => Promise<void>;
}) {
  useLocale('git');
  const id = useId();
  const favoriteKey = `galeata:branch-favorites:${workspaceId}`;
  const recentKey = `galeata:branch-recents:${workspaceId}`;
  const [favorites, setFavorites] = useState(() => readList(favoriteKey));
  const [recents, setRecents] = useState(() => readList(recentKey));
  const [branches, setBranches] = useState<GitBranch[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [failure, setFailure] = useState<ReturnType<typeof errorMessage> | null>(null);
  const running = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let cancelled = false;
    void request<GitOverview>('git.overview').then(value => {
      if (!cancelled) { setBranches(value.branches); setLoading(false); input.current?.focus(); }
    }).catch(error => { if (!cancelled) { setFailure(errorMessage(error, 'git')); setLoading(false); } });
    return () => { cancelled = true; };
  }, [workspaceId]);
  const visible = useMemo(() => branches.filter(branch => branch.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => {
      const rank = (branch: GitBranch) => favorites.includes(branchKey(branch)) ? 0 : recents.includes(branchKey(branch)) ? 1 : branch.remote ? 3 : 2;
      return rank(a) - rank(b) || a.name.localeCompare(b.name);
    }), [branches, query, favorites, recents]);
  const activeKey = visible.some(branch => branchKey(branch) === selected) ? selected : visible[0] ? branchKey(visible[0]) : '';
  const branch = visible.find(item => branchKey(item) === activeKey);
  const blocked = busy || working;
  const canChange = !blocked && !dirty && !git.merging && !git.files.some(file => file.conflicted);
  async function switchTo(target: GitBranch) {
    if (running.current || !canChange || target.current || target.inWorktree) return;
    running.current = true; setWorking(true); setFailure(null);
    try {
      await onMutate('switch', { name: target.name, remote: target.remote });
      const next = [branchKey(target), ...recents.filter(value => value !== branchKey(target))].slice(0, 10);
      setRecents(next);
      try { localStorage.setItem(recentKey, JSON.stringify(next)); } catch { /* Switching remains available without storage. */ }
      onClose();
    } catch (error) { setFailure(errorMessage(error, 'git')); }
    finally { running.current = false; setWorking(false); }
  }
  return <LanguageDomain domain="git"><ModalDialog title={t('git', 'branches')} closeLabel={t('git', 'closeGitManager')} className="branch-picker" onClose={() => { if (!blocked) onClose(); }}>
    <p className="branch-picker-current"><Icon name="branch" size={15} /><strong>{git.branch}</strong><small>{t('git', 'syncCounts', { ahead: String(git.ahead ?? 0), behind: String(git.behind ?? 0) })}</small></p>
    <TextInput ref={input} role="combobox" aria-label={t('git', 'filterBranches')} aria-expanded="true" aria-controls={`${id}-list`} aria-autocomplete="list"
      aria-activedescendant={branch ? `${id}-${visible.indexOf(branch)}` : undefined} value={query} onChange={event => setQuery(event.target.value)} placeholder={t('git', 'filterBranches2')}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const index = visible.findIndex(item => branchKey(item) === activeKey);
          const next = visible[(index + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length];
          if (next) { setSelected(branchKey(next)); document.getElementById(`${id}-${visible.indexOf(next)}`)?.scrollIntoView({ block: 'nearest' }); }
        } else if (event.key === 'Enter' && branch) { event.preventDefault(); void switchTo(branch); }
      }} />
    {loading ? <p role="status">{t('git', 'loadingBranches')}</p> : null}
    <div id={`${id}-list`} role="listbox" aria-label={t('git', 'branches')} className="branch-picker-list">
      {visible.map((item, index) => {
        const key = branchKey(item);
        return <Button key={key} id={`${id}-${index}`} role="option" tabIndex={-1} aria-selected={key === activeKey} className="branch-picker-row"
          onClick={() => { setSelected(key); input.current?.focus(); }} onDoubleClick={() => void switchTo(item)}>
          <Icon name={item.current ? 'check' : 'branch'} size={14} /><span><strong>{item.name}</strong>
            <small>{item.inWorktree ? t('git', 'usedInAnotherWorktree') : favorites.includes(key) ? t('git', 'favoriteBranches') : recents.includes(key) ? t('git', 'recentBranches') : item.remote ? t('git', 'remoteBranch') : t('git', 'local')}</small></span>
        </Button>;
      })}
    </div>
    {!loading && !visible.length ? <p>{t('git', 'noBranches')}</p> : null}
    {dirty ? <p className="git-notice">{t('git', 'someTabsContainUnsavedTextSaveOrCloseThemBeforeChanging')}</p> : null}
    {git.merging || git.files.some(file => file.conflicted) ? <Button variant="secondary" onClick={() => onManage('conflicts')}>{t('git', 'trackResolution')}</Button> : null}
    {failure ? <p role="alert" className="inline-error">{renderMessage(failure)}</p> : null}
    {branch ? <div className="branch-picker-actions">
      <Button variant="primary" disabled={!canChange || branch.current || branch.inWorktree} onClick={() => void switchTo(branch)}>{t('git', 'switchToValue', { p0: branch.name })}</Button>
      <Button variant="secondary" disabled={!canChange} onClick={() => onMerge(branch)}>{t('git', 'mergeOrCompare')}</Button>
      <Button className="text-button" onClick={() => {
        const next = favorites.includes(activeKey) ? favorites.filter(value => value !== activeKey) : [...favorites, activeKey];
        setFavorites(next);
        try { localStorage.setItem(favoriteKey, JSON.stringify(next)); } catch { /* Favorites can remain session-local. */ }
      }}>{t('git', favorites.includes(activeKey) ? 'removeFavorite' : 'addFavorite')}</Button>
    </div> : null}
    <Button className="text-button" disabled={blocked} onClick={() => onManage('branches')}>{t('git', 'openBranchManager')}</Button>
  </ModalDialog></LanguageDomain>;
}
