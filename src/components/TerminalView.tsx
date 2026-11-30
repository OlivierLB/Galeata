import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { errorMessage } from '../i18n/errors.ts';
import { type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Icon } from './Icon.tsx';
import { readUiNumber, readUiToken } from '../uiTokens.ts';
import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { desktop, request, subscribe } from '../api.ts';

export interface TerminalLaunch {
  key: string;
  kind: string;
  sessionId?: string;
}
export default function TerminalView({
  launch,
  onReady,
  onExit,
  active,
}: {
  launch: TerminalLaunch;
  onReady: (key: string, id: string) => void;
  onExit: (key: string) => void;
  active: boolean;
}) {
  useLocale('general');

  const container = useRef<HTMLDivElement>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const [error, setError] = useState<DisplayMessage>('');
  const callbacks = useRef({ onReady, onExit });
  callbacks.current = { onReady, onExit };
  useEffect(() => {
    if (!desktop || !container.current) return;
    let disposed = false;
    let id = '';
    let cleanOutput: (() => void) | undefined;
    let cleanExit: (() => void) | undefined;
    const pending: { id: string; data: string }[] = [];
    const pendingExits: { id: string; code: number }[] = [];
    const term = new Terminal({
      cursorBlink: true,
      fontSize: readUiNumber('--terminal-font-size', container.current),
      fontFamily: readUiToken('--font-family-terminal', container.current),
      scrollback: 5000,

    });
    const syncTheme = () => {
      const night = document.documentElement.dataset.theme === 'night';
      term.options.theme = {
        background: night ? '#282725' : '#faf6eb', foreground: night ? '#eee6d5' : '#292c27',
        cursor: night ? '#c7d8a8' : '#46614b', selectionBackground: '#82976860',
        black: night ? '#919783' : '#292c27', red: night ? '#f0aba0' : '#a34136',
        green: night ? '#b8d2aa' : '#42694b', yellow: night ? '#e6c48a' : '#88601f',
        blue: night ? '#afc8da' : '#3c5b70', magenta: night ? '#d3badf' : '#71517e',
        cyan: night ? '#a6d2ca' : '#386960', white: night ? '#eee6d5' : '#514f46',
      };
    };
    syncTheme();
    window.addEventListener('galeata:theme', syncTheme);
    const fit = new FitAddon();
    fitRef.current = fit;
    term.loadAddon(fit);
    term.open(container.current);
    const resize = () => {
      try {
        fit.fit();
        if (id)
          void request('terminal.resize', { id, cols: term.cols, rows: term.rows }).catch(() => {});
      } catch {
        /* Hidden tabs have no layout. */
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container.current);
    let inputQueue: Promise<unknown> = Promise.resolve();
    const input = term.onData((data) => {
      if (!id) return;
      for (let start = 0; start < data.length; ) {
        let end = Math.min(start + 8192, data.length);
        if (
          end < data.length &&
          data.charCodeAt(end - 1) >= 0xd800 &&
          data.charCodeAt(end - 1) <= 0xdbff
        )
          end--;
        const part = data.slice(start, end);
        start = end;
        inputQueue = inputQueue
          .then(() => (disposed ? undefined : request('terminal.input', { id, data: part })))
          .catch((e) => {
            if (!disposed) setError(errorMessage(e, 'general'));
          });
      }
    });
    void (async () => {
      cleanOutput = await subscribe<{ id: string; data: string }>('terminal:output', (event) => {
        if (!id) {
          if (pending.length < 200) pending.push(event);
        } else if (event.id === id) term.write(event.data);
      });
      if (disposed) {
        cleanOutput();
        return;
      }
      const exited = (event: { id: string; code: number }) => {
        if (!id) {
          pendingExits.push(event);
          return;
        }
        if (event.id === id) {
          term.writeln(t('general', '90mprocessFinishedCodeValue0m', { p0: String(event.code) }));
          callbacks.current.onExit(launch.key);
        }
      };
      cleanExit = await subscribe<{ id: string; code: number }>('terminal:exit', exited);
      if (disposed) {
        cleanExit();
        return;
      }
      const result = await request<{ id: string; mcpConnected: boolean }>('terminal.start', {
        kind: launch.kind,
        sessionId: launch.sessionId,
      });
      id = result.id;
      if (disposed) {
        void request('terminal.close', { id });
        return;
      }
      callbacks.current.onReady(launch.key, id);
      if (launch.kind !== 'shell' && !result.mcpConnected)
        term.writeln(t('general', '33minternalMcpUnavailableCompileTheGaleataMcpBinary0m'));
      pending.filter((event) => event.id === id).forEach((event) => term.write(event.data));
      pending.length = 0;
      resize();
      term.focus();
      pendingExits.forEach(exited);
      pendingExits.length = 0;
    })().catch((e) => {
      if (!disposed) setError(errorMessage(e, 'general'));
    });
    return () => {
      disposed = true;
      cleanOutput?.();
      cleanExit?.();
      observer.disconnect();
      input.dispose();
      window.removeEventListener('galeata:theme', syncTheme);
      term.dispose();
      if (id) void request('terminal.close', { id }).catch(() => {});
    };
  }, [launch]);
  useEffect(() => {
    if (active)
      requestAnimationFrame(() => {
        try {
          fitRef.current?.fit();
        } catch {
          /* Layout settles on next resize. */
        }
      });
  }, [active]);
  if (!desktop)
    return (
      <LanguageDomain domain="general"><div lang={localeFor('general')} data-language-domain="general" className="terminal-placeholder">
        <Icon name="chevron" size={14} className="prompt-symbol" />
        <span>{t('general', 'theTerminalAndAgentsAreAvailableInTheDesktopApplication')}</span>
      </div></LanguageDomain>
    );
  return (
    <LanguageDomain domain="general"><div lang={localeFor('general')} data-language-domain="general" className="terminal-view">
      {error ? (
        <div className="inline-error" role="alert">
          {renderMessage(error)}
        </div>
      ) : null}
      <div ref={container} className="terminal-container" />
    </div></LanguageDomain>
  );
}
