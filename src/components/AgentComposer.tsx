import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { LocalizedError, errorMessage } from '../i18n/errors.ts';
import { messageReference, type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button, TextArea, TextInput } from './ui/Controls.tsx';
import Subagents from './Subagents.tsx';
import MessageQueue from './MessageQueue.tsx';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { request } from '../api.ts';
import { compactAgent, listAgentSkills, setAgentMode, type SkillOption } from '../agents/api.ts';
import { agentStore } from '../agents/store.ts';
import { agentModes } from '../agents/preferences.ts';
import type { Conversation } from '../agents/types.ts';
import { mascot } from '../mascot/store.ts';
import { Icon } from './Icon.tsx';

type Menu = 'commands' | 'files' | 'skills';
type Choice = { id: string; label: string; detail: string; disabled?: boolean; run: () => void };

/** Completion is local to this composer, including in split view. */
export function AgentComposer({
  conversation,
  onSend,
  children,
}: {
  conversation: Conversation;
  onSend: (text: string, images?: string[]) => Promise<void>;
  children: ReactNode;
}) {
  useLocale('agents');

  const { id, provider, state, busy, mode } = conversation;
  const [draft, setDraft] = useState(() => agentStore.getDraft(id));
  const [images, setImages] = useState<string[]>(() => agentStore.getImageDraft(id));
  useEffect(() => { agentStore.setImageDraft(id, images); }, [id, images]);
  const imageInput = useRef<HTMLInputElement>(null);
  async function addImages(files: File[]) {
    try {
      if (files.length + images.length > 4) throw new LocalizedError(messageReference('agents', 'upTo4ImagesPerMessage'));
      const added = await Promise.all(files.map(file => new Promise<string>((resolve, reject) => {
        if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
          reject(new LocalizedError(messageReference('agents', 'pngJpegWebpOrGifImagesUpTo5Mb'))); return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new LocalizedError(messageReference('agents', 'couldNotReadTheImage')));
        reader.readAsDataURL(file);
      })));
      setImages(previous => [...previous, ...added].slice(0, 4));
    } catch (reason) { setError(errorMessage(reason, 'agents')); }
  }
  const [menu, setMenu] = useState<Menu | null>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [skills, setSkills] = useState<SkillOption[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<DisplayMessage>('');
  const [sending, setSending] = useState(false);
  const [compacting, setCompacting] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const palette = useRef<HTMLElement>(null);
  const range = useRef<{ start: number; end: number } | null>(null);
  const listId = useId();
  const exited = state === 'exited';
  const canCompact = state === 'idle' && !busy && !compacting;

  useEffect(() => input.current?.focus(), [id]);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !palette.current?.contains(event.target)) {
        setMenu(null);
      }
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [menu]);
  useEffect(() => {
    if (!menu || menu === 'commands') return;
    let cancelled = false;
    setLoading(true);
    setError('');
    const timer = window.setTimeout(
      () => {
        const action =
          menu === 'skills'
            ? listAgentSkills(provider).then((items) => {
                if (!cancelled) setSkills(items);
              })
            : request<{ items: { path: string }[] }>('workspace.search_files', { query }).then(
                (result) => {
                  if (!cancelled) setFiles(result.items.map((item) => item.path));
                },
              );
        void action
          .catch((reason) => {
            if (!cancelled) setError(errorMessage(reason, 'agents'));
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      },
      menu === 'files' ? 120 : 0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [menu, menu === 'files' ? query : '', provider]);

  function update(text: string) {
    agentStore.setDraft(id, text);
    setDraft(text);
    if (text) mascot.react('text-edit', id);
  }
  function close() {
    setMenu(null);
    setError('');
  }
  function open(next: Menu, start?: number) {
    range.current = {
      start: start ?? input.current?.selectionStart ?? draft.length,
      end: input.current?.selectionEnd ?? draft.length,
    };
    setMenu(next);
    setQuery('');
    setSelected(0);
    setError('');
    if (next === 'files') setFiles([]);
    if (start === undefined) window.requestAnimationFrame(() => search.current?.focus());
  }
  function insert(text: string) {
    const at = range.current ?? { start: draft.length, end: draft.length };
    const prefix = draft.slice(0, at.start);
    const value = `${prefix}${prefix && !/\s$/.test(prefix) ? ' ' : ''}${text} `;
    update(value + draft.slice(at.end));
    close();
    window.requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(value.length, value.length);
    });
  }
  function consumeCommand() {
    const at = range.current;
    if (menu === 'commands' && at && draft[at.start] === '/') {
      update(draft.slice(0, at.start) + draft.slice(at.end));
    }
  }
  async function changeMode(next: string) {
    consumeCommand();
    close();
    try {
      await setAgentMode(id, next);
    } catch (reason) {
      setError(errorMessage(reason, 'agents'));
    }
    input.current?.focus();
  }
  async function compact() {
    if (!canCompact) return;
    consumeCommand();
    close();
    setCompacting(true);
    try {
      await compactAgent(id);
    } catch (reason) {
      setError(errorMessage(reason, 'agents'));
    } finally {
      setCompacting(false);
      input.current?.focus();
    }
  }
  const commands: Choice[] = [
    {
      id: 'compact',
      label: t('agents', 'compact'),
      detail: t('agents', 'compactContextCtrlAltC'),
      disabled: !canCompact,
      run: () => void compact(),
    },
    {
      id: 'plan',
      label: t('agents', 'plan2'),
      detail: t('agents', 'prepareAPlanBeforeActingCtrlAltP'),
      run: () => void changeMode('plan'),
    },
    {
      id: 'files',
      label: t('agents', 'file'),
      detail: t('agents', 'referenceAProjectFileCtrlAltF'),
      run: () => open('files', range.current?.start),
    },
    {
      id: 'skills',
      label: t('agents', 'skill'),
      detail: t('agents', 'invokeAnInstalledSkillCtrlAltS'),
      run: () => open('skills', range.current?.start),
    },
  ];
  const choices: Choice[] =
    menu === 'files'
      ? files.map((path) => ({
          id: path,
          label: path,
          detail: t('agents', 'projectFile'),
          run: () => insert(`[${path.replaceAll(']', '\\]')}](<${path.replaceAll('>', '%3E')}>)`),
        }))
      : menu === 'skills'
        ? skills
            .filter((skill) =>
              `${skill.name} ${skill.description}`.toLowerCase().includes(query.toLowerCase()),
            )
            .map((skill) => ({
              id: skill.path,
              label: skill.name,
              detail: skill.description || skill.path,
              run: () =>
                insert(
                  t('agents', 'useTheSkillValueValueForThisRequest', { p0: String(skill.name.replaceAll(']', '\\]')), p1: String(skill.path.replaceAll('>', '%3E')) }),
                ),
            }))
        : commands.filter((command) =>
            `${command.label} ${command.detail}`.toLowerCase().includes(query.toLowerCase()),
          );
  const index = Math.min(selected, Math.max(0, choices.length - 1));
  useEffect(() => {
    if (menu) document.getElementById(`${listId}-${index}`)?.scrollIntoView({ block: 'nearest' });
  }, [menu, listId, index]);

  async function send() {
    const text = draft.trim();
    if ((!text && !images.length) || exited || sending) return;
    if (text === '/compact') {
      if (canCompact) {
        update('');
        await compact();
      }
      return;
    }
    if (text === '/plan') {
      update('');
      await changeMode('plan');
      return;
    }
    setSending(true);
    setError('');
    update('');
    close();
    try {
      await onSend(text, images);
      setImages([]);
    } catch (reason) {
      if (!agentStore.getDraft(id)) update(text);
      setError(errorMessage(reason, 'agents'));
    } finally {
      setSending(false);
    }
  }
  function enqueue() {
    if (!draft.trim() || images.length || exited || sending) return;
    try {
      agentStore.enqueue(id, draft);
      update('');
      close();
      input.current?.focus();
    } catch (reason) {
      setError(errorMessage(reason, 'agents'));
    }
  }
  function keys(event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (
      event.key === 'Tab' &&
      !event.shiftKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      event.currentTarget === input.current &&
      draft.trim()
    ) {
      event.preventDefault();
      enqueue();
      return;
    }
    if (event.ctrlKey && event.altKey && !event.metaKey) {
      const shortcut = event.key.toLowerCase();
      if (['f', 's', 'p', 'c', '/'].includes(shortcut)) {
        event.preventDefault();
        event.stopPropagation();
        if (shortcut === 'f') open('files');
        if (shortcut === 's') open('skills');
        if (shortcut === '/') open('commands');
        if (shortcut === 'p') void changeMode(mode === 'plan' ? 'auto' : 'plan');
        if (shortcut === 'c') void compact();
        return;
      }
    }
    if (menu) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
        input.current?.focus();
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setSelected(
          (index + (event.key === 'ArrowDown' ? 1 : choices.length - 1)) %
            Math.max(choices.length, 1),
        );
        return;
      }
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        if (!loading && !choices[index]?.disabled) choices[index]?.run();
        return;
      }
    }
    if (event.key === 'Tab' && event.shiftKey) {
      event.preventDefault();
      const modes = agentModes[provider].filter((option) => !option.danger);
      void changeMode(
        modes[(modes.findIndex((option) => option.id === mode) + 1) % modes.length].id,
      );
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey && event.currentTarget === input.current) {
      event.preventDefault();
      void send();
    }
  }
  return (
    <LanguageDomain domain="agents"><div lang={localeFor('agents')} data-language-domain="agents" className={`chat-composer ${mode === 'plan' ? 'composer-planning' : ''}`}
      onDragOver={event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
      onDrop={event => { event.preventDefault(); if (!exited && !sending) void addImages(Array.from(event.dataTransfer.files)); }}
      onPaste={event => {
        const files = Array.from(event.clipboardData.files);
        if (files.length && !exited && !sending) { event.preventDefault(); void addImages(files); }
      }}>
      <input type="file" ref={imageInput} hidden accept="image/png,image/jpeg,image/webp,image/gif" multiple onChange={event => { void addImages(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
      {images.length ? <div className="composer-images">{images.map((src, index) => <div key={index}><img src={src} alt={t('agents', 'attachedImageValue', { p0: String(index + 1) })} /><Button aria-label={t('agents', 'removeImageValue', { p0: String(index + 1) })} onClick={() => setImages(previous => previous.filter((_, i) => i !== index))}>{t('agents', 'remove')}</Button></div>)}</div> : null}
      {conversation.queuedMessages.length ? (
        <MessageQueue messages={conversation.queuedMessages} paused={conversation.queuePaused} exited={exited}
          onPause={paused => agentStore.pauseQueue(id, paused)}
          onRemove={messageId => agentStore.removeQueued(id, messageId)} />
      ) : null}
      {menu ? (
        <section
          className="composer-palette"
          ref={palette}
          aria-label={
            menu === 'files'
              ? t('agents', 'referenceAFile')
              : menu === 'skills'
                ? t('agents', 'invokeASkill')
                : t('agents', 'messageCommands')
          }
        >
          <header>
            <strong>
              {menu === 'files'
                ? t('agents', 'projectFiles')
                : menu === 'skills'
                  ? t('agents', 'installedSkills')
                  : t('agents', 'commands')}
            </strong>
            <Button
              className="text-button"
              onClick={() => {
                close();
                input.current?.focus();
              }}
              aria-label={t('agents', 'closeSuggestions')}
            > {t('agents', 'esc')} </Button>
          </header>
          <TextInput
            ref={search}
            aria-label={t('agents', 'searchSuggestions')}
            placeholder={
              menu === 'files'
                ? t('agents', 'searchFiles')
                : menu === 'skills'
                  ? t('agents', 'searchSkills')
                  : t('agents', 'searchCommands')
            }
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={keys}
            aria-controls={listId}
            aria-activedescendant={choices[index] ? `${listId}-${index}` : undefined}
          />
          <div id={listId} role="listbox" aria-label={t('agents', 'suggestions')}>
            {loading ? (
              <p role="status">{t('agents', 'searching')}</p>
            ) : choices.length ? (
              choices.map((choice, i) => (
                <Button
                  key={choice.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === index}
                  disabled={choice.disabled}
                  onMouseEnter={() => setSelected(i)}
                  onClick={choice.run}
                >
                  <strong>{choice.label}</strong>
                  <span>{choice.detail}</span>
                </Button>
              ))
            ) : (
              <p role="status">
                {menu === 'skills'
                  ? t('agents', 'noSkillsFoundInThisAgentSFolders')
                  : t('agents', 'noResults')}
              </p>
            )}
          </div>
          <footer> {t('agents', 'browseEnterSelectEscClose')} {menu === 'skills' ? t('agents', 'instructionsAddedToTheMessage') : ''}
          </footer>
        </section>
      ) : null}
      {mode === 'plan' ? (
        <div className="composer-plan-hint">
          <Icon name="spark" size={12} /> {t('agents', 'planModeExploreClarifyAndProposeBeforeActing')} </div>
      ) : null}
      <div className="composer-input-row">
        <TextArea
          ref={input}
          aria-label={t('agents', 'messageToAgent')}
          placeholder={
            exited ? t('agents', 'conversationFinished') : t('agents', 'describeTheTaskCommandsFileSkill')
          }
          value={draft}
          disabled={exited || sending}
          rows={Math.min(8, Math.max(2, draft.split('\n').length))}
          onKeyDown={keys}
          onChange={(event) => {
            const text = event.target.value;
            update(text);
            const caret = event.target.selectionStart;
            const match = /(?:^|\s)([@$\/])([^\s]*)$/.exec(text.slice(0, caret));
            if (match) {
              const start = caret - match[2].length - 1;
              range.current = { start, end: caret };
              setMenu(match[1] === '@' ? 'files' : match[1] === '$' ? 'skills' : 'commands');
              setQuery(match[2]);
              setSelected(0);
              setError('');
            } else close();
          }}
          aria-controls={menu ? listId : undefined}
          aria-expanded={!!menu}
          aria-activedescendant={menu && choices[index] ? `${listId}-${index}` : undefined}
        />
      </div>
      {error ? (
        <p className="composer-error" role="alert">
          {renderMessage(error)}
        </p>
      ) : null}
      <div className="composer-bar">
        <div className="composer-tools" aria-label={t('agents', 'messageActions')}>
          <Button disabled={exited || sending || images.length >= 4} onClick={() => imageInput.current?.click()}>{t('agents', 'image')}</Button>
          <Button
            type="button"
            disabled={exited}
            onClick={() => open('commands')}
            title={t('agents', 'commandsCtrlAlt')}
          >
            <span>/</span> {t('agents', 'commands')} </Button>
          <Button
            type="button"
            disabled={exited}
            onClick={() => open('files')}
            title={t('agents', 'referenceAFileCtrlAltF')}
          >
            <span>@</span> {t('agents', 'file2')} </Button>
          <Button
            type="button"
            disabled={exited}
            onClick={() => open('skills')}
            title={t('agents', 'invokeASkillCtrlAltS')}
          >
            <Icon name="spark" size={13} /> {t('agents', 'skill2')} </Button>
        </div>
        {children}
        <Button
          className="text-button composer-context"
          disabled={!canCompact}
          onClick={() => void compact()}
          title={
            canCompact
              ? t('agents', 'compactContextCtrlAltC2')
              : t('agents', 'compactionAvailableWhenTheTurnFinishes')
          }
          aria-label={t('agents', 'compactContext')}
        >
          {compacting
            ? t('agents', 'compacting')
            : conversation.usage?.contextWindow
              ? t('agents', 'contextValue', { p0: String(Math.round((conversation.usage.inputTokens / conversation.usage.contextWindow) * 100)) })
              : t('agents', 'context')}
        </Button>
        <div className="composer-send-actions">
          <Button
            className="text-button"
            title={t('agents', 'sendAfterThePreviousTurnFullyFinishesTab')}
            disabled={!draft.trim() || images.length > 0 || exited || sending}
            onClick={enqueue}
          > {t('agents', 'queueMessage')} <kbd>{t('agents', 'tab')}</kbd>
          </Button>
          <Button
            variant="primary"
            disabled={(!draft.trim() && !images.length) || exited || sending}
            onClick={() => void send()}
          > {t('agents', 'send')} <Icon name="arrow" size={14} />
          </Button>
        </div>
      </div>
      <div className="composer-meta">
        <Subagents conversation={conversation} />
        <details className="composer-help">
          <summary>{t('agents', 'shortcuts')}</summary>
          <p> {t('agents', 'shiftEnterNewLineShiftTabMode')} <br /> {t('agents', 'ctrlAltFFileCtrlAltSSkill')} <br /> {t('agents', 'ctrlAltPPlanCtrlAltCCompact')} </p>
        </details>
      </div>
    </div></LanguageDomain>
  );
}
