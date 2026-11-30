import { t } from '../i18n/index.ts';
import { Button } from './ui/Controls.tsx';
import { Component, type ReactNode } from 'react';
import { useLocale } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';

function FailureScreen() {
  useLocale('general');
  return <main lang={localeFor('general')} className="welcome" style={{ minHeight: '100dvh' }}>
    <span className="eyebrow">{t('general', 'galeata2')}</span>
    <h1>{t('general', 'aComponentCouldNotStart')}</h1>
    <p>{t('general', 'yourSavedPlanIsPreservedReloadingWillDiscardUnsavedFileChanges')}</p>
    <Button variant="primary" style={{ marginTop: 'var(--space-section)' }} onClick={() => window.location.reload()}>{t('general', 'reloadApplication')}</Button>
  </main>;
}

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return <FailureScreen />;
    return this.props.children;
  }
}
