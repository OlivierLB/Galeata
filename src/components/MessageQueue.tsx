import { LanguageDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button } from './ui/Controls.tsx';
import { Icon } from './Icon.tsx';

export default function MessageQueue({ messages, paused, exited, onPause, onRemove }: {
  messages: readonly { id: string; text: string }[]; paused: boolean; exited: boolean;
  onPause: (paused: boolean) => void; onRemove: (id: string) => void;
}) {
  useLocale('agents');

  if (!messages.length) return null;
  return <LanguageDomain domain="agents"><section lang={localeFor('agents')} data-language-domain="agents" className="composer-queue" aria-label={t('agents', 'messageQueue')} data-paused={paused || exited}>
    <header>
      <div className="queue-heading">
        <strong>{t('agents', 'queue')} <span className="queue-total">{String(messages.length).padStart(2, '0')}</span></strong>
        <span role="status">{exited ? t('agents', 'agentStopped') : paused ? t('agents', 'paused') : t('agents', 'sendAtEndOfTurn')}</span>
      </div>
      <Button type="button" className="queue-toggle" disabled={exited}
        aria-label={paused ? t('agents', 'resumeQueue') : t('agents', 'pauseQueue')} onClick={() => onPause(!paused)}>
        {paused ? t('agents', 'resume') : t('agents', 'pause')}
      </Button>
    </header>
    <ol>{messages.map((message, index) => <li key={message.id}>
      <span className="queue-order" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <p>{message.text}</p>
      <Button type="button" className="icon-button queue-remove" aria-label={t('agents', 'removeMessageValueFromQueue', { p0: String(index + 1) })}
        onClick={() => onRemove(message.id)}><Icon name="close" size={14} /></Button>
    </li>)}</ol>
  </section></LanguageDomain>;
}
