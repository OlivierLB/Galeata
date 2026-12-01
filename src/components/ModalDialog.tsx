import { Button } from './ui/Controls.tsx';
import { useId, type ReactNode } from 'react';
import DialogSurface from './DialogSurface.tsx';
import { Icon } from './Icon.tsx';
import { useDomain } from '../i18n/react.tsx';
import { localeFor } from '../i18n/index.ts';

/** Native modal shared by Preferences and project controls. */
export default function ModalDialog({ title, closeLabel, className = '', onClose, children }: {
  title: string; closeLabel: string; className?: string; onClose: () => void; children: ReactNode;
}) {
  const domain = useDomain();
  const heading = useId();
  return <DialogSurface lang={localeFor(domain)} className={`dialog preferences-dialog ${className}`} aria-labelledby={heading}
    onDismiss={onClose}
    onKeyDown={event => {
      if (event.key !== 'Tab' || (event.target as Element).closest('dialog') !== event.currentTarget) return;
      const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]',
      )).filter(element => element.getClientRects().length > 0);
      const first = elements[0], last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
    <div className="dialog-heading"><h2 id={heading}>{title}</h2>
      <Button autoFocus variant="icon" aria-label={closeLabel} onClick={onClose}><Icon name="close" /></Button>
    </div>
    {children}
  </DialogSurface>;
}
