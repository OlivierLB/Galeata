import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { t, plural, formatNumber } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button, TextInput } from './ui/Controls.tsx';
import { useMemo, useRef, useState } from 'react';
import type { GitStatus, SearchHit, Workspace } from '../types.ts';
import { Icon } from './Icon.tsx';
import { globMatches } from '../editorEdits.ts';

export function FilesHome({ workspace, git, onFind, onCreate, onOpen }: {
  workspace: Workspace;
  git: GitStatus;
  onFind: () => void;
  onCreate: () => void;
  onOpen: (path: string) => void;
}) {
  useLocale('files');

  return (
    <LanguageDomain domain="files"><div lang={localeFor('files')} data-language-domain="files" className="workspace-page files-home">
      <header className="page-intro">
        <span className="page-emblem"><Icon name="folder" size={28} /></span>
        <span className="eyebrow">{t('files', 'exploreEditBuild')}</span>
        <h1>{t('files', 'filesIn')} {workspace.name}</h1>
        <p>{t('files', 'openAFileInTheExplorerYourTabsAndChangesStay')}</p>
      </header>
      <div className="page-actions">
        <Button variant="primary" onClick={onFind}><Icon name="search" size={16} /> {t('files', 'findAFile')} <kbd>{t('files', 'ctrlP')}</kbd></Button>
        <Button variant="secondary" onClick={onCreate}><Icon name="plus" size={16} /> {t('files', 'createFile')}</Button>
      </div>
      <section className="page-card">
        <div className="page-section-heading"><h2>{t('files', 'withinReach')}</h2><span>{git.files.length ? t('files', 'modifiedFilesInTheProject') : t('files', 'yourWorkspace')}</span></div>
        {git.files.length ? git.files.slice(0, 8).map((file) => (
          <Button className="page-file-link" key={file.path} onClick={() => onOpen(file.path)}>
            <Icon name="files" size={16} /><span>{file.path}</span><Icon name="arrow" size={15} />
          </Button>
        )) : <div className="page-hint"><Icon name="files" size={22} /><p>{t('files', 'noFilesOpenYetTheExplorerOnTheLeftShowsThe')}</p></div>}
      </section>
      <p className="page-footnote"><Icon name="save" size={14} /> {t('files', 'ctrlSToSaveCtrlPToOpenAnotherFile')}</p>
    </div></LanguageDomain>
  );
}

export function FileSearch({ query, hits, searching, hasMore, onQuery, onOpen, onMore, onReplace }: {
  query: string;
  hits: SearchHit[];
  searching: boolean;
  hasMore: boolean;
  onQuery: (query: string) => void;
  onOpen: (hit: SearchHit) => void;
  onMore: () => void;
  onReplace: (query: string, replacement: string, include: string, exclude: string) => void;
}) {
  useLocale('files');

  const [include, setInclude] = useState('');
  const [exclude, setExclude] = useState('');
  const [replacement, setReplacement] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const groups = useMemo(() => {
    const result = new Map<string, SearchHit[]>();
    const included = include.split(';').map(pattern => pattern.trim()).filter(Boolean);
    const excluded = exclude.split(';').map(pattern => pattern.trim()).filter(Boolean);
    for (const hit of hits) {
      if ((included.length && !included.some(pattern => globMatches(hit.path, pattern))) || excluded.some(pattern => globMatches(hit.path, pattern))) continue;
      const group = result.get(hit.path);
      if (group) group.push(hit);
      else result.set(hit.path, [hit]);
    }
    return [...result.entries()];
  }, [hits, include, exclude]);
  const trimmed = query.trim();
  const count = groups.reduce((count, [, matches]) => count + matches.length, 0);
  function highlight(text: string) {
    if (!trimmed) return text;
    const parts = []; let cursor = 0;
    const folded = text.toLocaleLowerCase(), term = trimmed.toLocaleLowerCase();
    let at = folded.indexOf(term);
    while (at >= 0) {
      parts.push(text.slice(cursor, at), <mark key={at}>{text.slice(at, at + trimmed.length)}</mark>);
      cursor = at + trimmed.length; at = folded.indexOf(term, cursor);
    }
    parts.push(text.slice(cursor)); return parts;
  }
  return (
    <LanguageDomain domain="files"><section lang={localeFor('files')} data-language-domain="files" className="file-content-search" aria-label={t('files', 'searchInFiles')}>
      <div className="file-search-controls">
        <div className="file-search-row">
          <Button variant="icon" aria-label={t('files', 'replaceInFiles')} title={t('files', 'replaceInFiles')} aria-expanded={replaceOpen} aria-controls="project-replace" onClick={() => setReplaceOpen(open => !open)}><Icon name={replaceOpen ? 'arrow-single-down' : 'arrow-single-right'} size={14} /></Button>
          <div className="search-input"><Icon name="search" size={14} />
            <TextInput ref={input} autoFocus id="project-content-search" aria-label={t('files', 'searchContents')} placeholder={t('files', 'search2')} value={query} onChange={event => onQuery(event.target.value)} onKeyDown={event => {
              if (event.key === 'Enter' && !searching && groups.length) { event.preventDefault(); onOpen(groups[0][1][0]); }
              if (event.key === 'Escape' && query) { event.preventDefault(); event.stopPropagation(); onQuery(''); }
            }} />
            {query ? <Button variant="icon" aria-label={t('files', 'clearSearch')} onClick={() => { onQuery(''); input.current?.focus(); }}><Icon name="close" size={14} /></Button> : null}
          </div>
          <Button variant="icon" className={include || exclude ? 'has-filters' : ''} aria-label={t('files', 'filterFiles')} title={t('files', 'filterFiles')} aria-expanded={filtersOpen} aria-controls="project-search-filters" onClick={() => setFiltersOpen(open => !open)}><Icon name="filter" size={14} /></Button>
        </div>
        {replaceOpen ? <div id="project-replace" className="file-search-row file-search-replace">
          <TextInput aria-label={t('files', 'replacementText')} placeholder={t('files', 'replaceWith')} value={replacement} onChange={event => setReplacement(event.target.value)} />
          <Button variant="icon" disabled={!trimmed || searching} aria-label={t('files', 'previewReplacement')} title={t('files', 'previewReplacement')} onClick={() => onReplace(trimmed, replacement, include, exclude)}><Icon name="edit" size={14} /></Button>
        </div> : null}
        {filtersOpen ? <div id="project-search-filters" className="file-search-filters">
          <TextInput aria-label={t('files', 'filesToInclude')} placeholder={t('files', 'includeTs')} value={include} onChange={event => setInclude(event.target.value)} />
          <TextInput aria-label={t('files', 'filesToExclude')} placeholder={t('files', 'excludeTest')} value={exclude} onChange={event => setExclude(event.target.value)} />
        </div> : null}
      </div>
      <p role="status" className="file-search-count">{searching ? t('files', 'searching') : trimmed ? count ? t('files', plural('files', count, { one: 'searchCountOne', other: 'searchCountOther' }), { count: formatNumber('files', count) + (hasMore ? '+' : ''), files: t('files', plural('files', groups.length, { one: 'fileCountOne', other: 'fileCountOther' }), { count: formatNumber('files', groups.length) }) }) : t('files', 'noMatches') : ''}</p>
      <div className="file-search-results" aria-busy={searching}>
        {groups.map(([path, matches]) => <details open className="file-search-group" key={path}>
          <summary title={path}><Icon name="chevron" size={12} /><Icon name="files" size={14} /><strong>{path.split('/').pop()}</strong><small>{path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : ''}</small><span className="file-search-badge">{matches.length}</span></summary>
          {matches.map((hit, index) => <Button className="file-search-match" key={`${hit.line}:${index}`} title={hit.text.trim()} onClick={() => onOpen(hit)} aria-label={`${path}, ligne ${hit.line}`}><span>{hit.line}</span><code>{highlight(hit.text.trim())}</code></Button>)}
        </details>)}
        {hasMore ? <Button variant="secondary" className="load-results" disabled={searching} onClick={onMore}>{t('files', 'loadMore')}</Button> : null}
      </div>
    </section></LanguageDomain>
  );
}

export function GitOverview({ git, onDiff, onRefresh, onTerminal }: {
  git: GitStatus;
  onDiff: (path: string, staged?: boolean) => void;
  onRefresh: () => void;
  onTerminal: () => void;
}) {
  useLocale('git');

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const groups = {
    all: { label: t('git', 'all'), files: git.files },
    staged: { label: t('git', 'staged'), files: git.files.filter(file => file.index !== ' ' && file.index !== '?') },
    unstaged: { label: t('git', 'modified'), files: git.files.filter(file => file.worktree !== ' ' && file.worktree !== '?') },
    untracked: { label: t('git', 'new'), files: git.files.filter(file => file.index === '?' || file.worktree === '?') },
    conflicts: { label: t('git', 'conflicts'), files: git.files.filter(file => file.conflicted) },
  };
  const selected = groups[filter as keyof typeof groups];
  const folded = query.trim().toLocaleLowerCase();
  const visible = selected.files.filter(file => file.path.toLocaleLowerCase().includes(folded));
  return (
    <LanguageDomain domain="git"><div lang={localeFor('git')} data-language-domain="git" className="workspace-page git-overview">
      <header className="git-review-toolbar">
        <h1>{t('git', 'changes')}</h1>
        <span className="git-review-branch"><Icon name="branch" size={14} />{git.branch || t('git', 'noRepository')}</span>
        <Button className="text-button" onClick={onRefresh}><Icon name="refresh" size={14} /> {t('git', 'refresh')}</Button>
      </header>
      {git.isRepo ? <>
        <div className="git-review-filters" aria-label={t('git', 'filterChanges')}>
          {Object.entries(groups).map(([key, group]) => key !== 'conflicts' || group.files.length ?
            <Button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {group.label} <span>{group.files.length}</span>
            </Button> : null)}
          <TextInput aria-label={t('git', 'filterGitFiles')} placeholder={t('git', 'filterFiles')} value={query} onChange={event => setQuery(event.target.value)} />
        </div>
        <section className="page-card git-change-list">

          {git.files.length ? <>
            <div className="git-change-columns"><span>{t('git', 'file')}</span><span>{t('git', 'comparison')}</span></div>
            {visible.map((file) => {
              const indexed = file.index !== ' ' && file.index !== '?';
              const working = file.worktree !== ' ';
              const status = file.conflicted ? t('git', 'conflict') : file.index === '?' ? t('git', 'new2') : (file.worktree === 'D' || file.index === 'D') ? t('git', 'deleted') : (file.index === 'A' ? t('git', 'added') : t('git', 'modified2'));
              return <div className="git-change-row" key={file.path}>
                <Button className="git-change-path" onClick={() => onDiff(file.path, !working && indexed)}><Icon name="files" size={16} /><span>{file.path}</span><small>{status}</small></Button>
                <div className="git-compare-actions">{indexed ? <Button onClick={() => onDiff(file.path, true)}>{t('git', 'index')}</Button> : null}{working ? <Button onClick={() => onDiff(file.path, false)}>{t('git', 'workingTree')}</Button> : null}</div>
              </div>;
            })}
            {!visible.length ? <p className="git-filter-empty">{t('git', 'noFilesMatchThisFilter')}</p> : null}
          </> : <div className="git-clean"><Icon name="check" size={34} /><h2>{t('git', 'everythingIsUpToDate')}</h2><p>{t('git', 'noLocalChangesToReviewYourNextChangesWillAppearHere')}</p></div>}
        </section>
      </> : <div className="page-card git-clean"><Icon name="git" size={36} /><h2>{t('git', 'startTheProjectSHistory')}</h2><p>{t('git', 'openTheTerminalAndRun')} <code>{t('git', 'gitInit')}</code>{t('git', 'thenRefreshThisPage')}</p><div className="page-actions"><Button variant="primary" onClick={onTerminal}><Icon name="terminal" size={16} /> {t('git', 'showTerminal')}</Button><Button variant="secondary" onClick={onRefresh}>{t('git', 'refresh')}</Button></div></div>}
    </div></LanguageDomain>
  );
}
