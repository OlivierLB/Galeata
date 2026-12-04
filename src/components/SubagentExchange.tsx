import { memo, useMemo, useState } from 'react';
import type { ChatItem } from '../agents/types.ts';
import { delegationExchange } from '../agents/subagents.ts';
import { t } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Icon } from './Icon.tsx';
import { Markdown } from './Markdown.tsx';

export const SubagentMessage = memo(function SubagentMessage({ name, text, outgoing = false, onOpenFile }: {
  name: string; text: string; outgoing?: boolean; onOpenFile: (path: string, line?: number) => void;
}) {
  useLocale('agents');
  const [expanded, setExpanded] = useState(false);
  const label = t('agents', outgoing ? 'messageToSubagent' : 'messageFromSubagent', { name });
  const preview = text.slice(0, 240).replace(/\s+/g, ' ').trim();
  return <section className={`subagent-message ${outgoing ? 'outgoing' : 'incoming'}`} aria-label={label}>
    <details onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary><Icon name="delegation" size={16} /><strong>{label}</strong><span className="subagent-preview">{preview}</span></summary>
      {expanded ? <Markdown text={text} onOpenFile={onOpenFile} /> : null}
    </details>
  </section>;
});

export default memo(function SubagentExchange({ item, names, onOpenFile }: {
  item: ChatItem; names: ReadonlyMap<string, string>; onOpenFile: (path: string, line?: number) => void;
}) {
  useLocale('agents');
  const exchange = useMemo(() => delegationExchange(item), [item]);
  const destinations = Array.isArray(item.input?.destinations) ? item.input.destinations.filter((id): id is string => typeof id === 'string') : [];
  const targets = destinations.map(id => names.get(id) || id).join(', ') || String(item.input?.name || item.input?.task_name || item.input?.description || t('agents', 'subagent'));
  return <div className="chat-item subagent-exchange">
    <details className="subagent-delegation"><summary><Icon name="delegation" size={16} />
      <strong>{targets}</strong><span>{item.title || t('agents', 'subagents2')}</span>
      <span className="subagent-status" data-active={!!item.running}>{t('agents', item.running ? 'running' : item.ok === false ? 'error' : 'delegationCallCompleted')}</span>
    </summary>
      {exchange.outgoing ? <SubagentMessage name={targets} text={exchange.outgoing} outgoing onOpenFile={onOpenFile} /> : null}
      {item.ok === false && item.output ? <pre>{item.output}</pre> : null}
      {exchange.replies.map(reply => <SubagentMessage key={reply.id} name={names.get(reply.id) || reply.id} text={reply.text} onOpenFile={onOpenFile} />)}
    </details>
  </div>;
});
