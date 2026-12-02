import { useEffect, useState } from 'react';
import { request } from '../api.ts';
import { errorMessage } from '../i18n/errors.ts';
import { renderMessage, t, type DisplayMessage } from '../i18n/index.ts';
import { LanguageDomain, useLocale } from '../i18n/react.tsx';
import { Icon } from './Icon.tsx';
import ModalDialog from './ModalDialog.tsx';
import { Button } from './ui/Controls.tsx';

type Note = { text: string; source?: string; automatic: boolean; inactive: boolean };

export default function ProjectMemory() {
  useLocale('agents');
  const [open, setOpen] = useState(false);
  return <LanguageDomain domain="agents">
    <Button className="subagents-trigger project-memory-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog">
      <Icon name="note" size={13} /> {t('agents', 'projectMemory')}
    </Button>
    {open ? <MemoryDialog onClose={() => setOpen(false)} /> : null}
  </LanguageDomain>;
}


function MemoryDialog({ onClose }: { onClose: () => void }) {
  const [notes, setNotes] = useState<Note[]>();
  const [error, setError] = useState<DisplayMessage>('');
  useEffect(() => {
    let active = true;
    void request<Note[]>('project_memory.inspect').then(
      result => { if (active) setNotes(result ?? []); },
      reason => { if (active) setError(errorMessage(reason, 'agents')); },
    );
    return () => { active = false; };
  }, []);
  return <ModalDialog title={t('agents', 'projectMemoryTitle')} closeLabel={t('agents', 'closeProjectMemory')}
    className="subagents-dialog" onClose={onClose}>
    <div className="subagents-content">
      {error ? <p role="alert">{renderMessage(error)}</p> : notes === undefined ?
        <p role="status">{t('agents', 'projectMemoryLoading')}</p> : notes.length === 0 ?
        <p>{t('agents', 'projectMemoryEmpty')}</p> :
        <ul className="project-memory-notes">{notes.map((note, index) => <li key={index}>
          <div>{note.text}</div>
          <small className="muted">{t('agents', 'projectMemorySource', {
            source: note.source || t('agents', note.automatic ? 'projectMemoryConversation' : 'projectMemoryLegacy'),
          })}{note.inactive ? <> · {t('agents', 'projectMemoryInactive')}</> : null}</small>
        </li>)}</ul>}
    </div>
  </ModalDialog>;
}
