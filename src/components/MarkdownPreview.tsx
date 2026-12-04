import { memo, useDeferredValue } from 'react';
import { useLocale } from '../i18n/react.tsx';
import { t } from '../i18n/index.ts';
import { Markdown } from './Markdown.tsx';

export const MarkdownPreview = memo(function MarkdownPreview({ text }: { text: string }) {
  useLocale('editor');
  const deferred = useDeferredValue(text);
  return <section className="file-markdown-preview" aria-label={t('editor', 'markdownPreview')}>
    <Markdown text={deferred} />
  </section>;
});
