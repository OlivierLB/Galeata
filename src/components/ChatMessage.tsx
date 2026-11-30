import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import type { ReactNode } from 'react';

/** Shared message shell: outgoing on the right, incoming on the left. */
export default function ChatMessage({ side, children, createdAt }: { side: 'user' | 'assistant'; children: ReactNode; createdAt?: number }) {
  useLocale('agents');

  return <LanguageDomain domain="agents"><div lang={localeFor('agents')} data-language-domain="agents" className={`chat-item chat-message chat-${side}`} aria-label={side === 'user' ? t('agents', 'yourMessage') : t('agents', 'agentMessage')}>
    <div className="chat-bubble">{children}</div>
    {createdAt ? <time className="chat-time" dateTime={new Date(createdAt).toISOString()} title={new Date(createdAt).toLocaleString(localeFor('agents'))}>{new Date(createdAt).toLocaleTimeString(localeFor('agents'), { hour: '2-digit', minute: '2-digit' })}</time> : null}
  </div></LanguageDomain>;
}
