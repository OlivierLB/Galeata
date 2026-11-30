import { LanguageDomain } from '../../i18n/react.tsx';
import { localeFor } from '../../i18n/index.ts';
import { errorMessage } from '../../i18n/errors.ts';
import { type DisplayMessage, renderMessage } from '../../i18n/index.ts';
import { t } from '../../i18n/index.ts';
import { useLocale } from '../../i18n/react.tsx';
import { Text, Button, TextArea, TextInput } from '../ui/Controls.tsx';
import { useState } from 'react';
import type { CheckDefinition } from '../../checks/types.ts';

export default function CheckEditor({ initial, onSave, onCancel }: {
  initial?: CheckDefinition; onSave: (check: CheckDefinition) => Promise<void>; onCancel: () => void;
}) {
  useLocale('checks');

  const [name, setName] = useState(initial?.name ?? '');
  const [program, setProgram] = useState(initial?.program ?? '');
  const [args, setArgs] = useState(initial?.args.join('\n') ?? '');
  const [cwd, setCwd] = useState(initial?.cwd ?? '');
  const [timeout, setTimeoutValue] = useState(initial?.timeout ?? 600);
  const [error, setError] = useState<DisplayMessage>('');
  const [busy, setBusy] = useState(false);
  return <LanguageDomain domain="checks"><form lang={localeFor('checks')} data-language-domain="checks" className="check-editor preference-section" onSubmit={event => {
    event.preventDefault(); setBusy(true); setError('');
    void onSave({ id: initial?.id ?? `custom:${crypto.randomUUID()}`, name: name.trim(), program: program.trim(),
      args: args.split('\n').filter(value => value.length > 0), cwd: cwd.trim(), timeout,
      category: initial?.category ?? t('checks', 'custom'), origin: t('checks', 'customConfiguration') })
      .catch(reason => setError(errorMessage(reason, 'checks'))).finally(() => setBusy(false));
  }}>
    <h3>{initial ? t('checks', 'editCheck') : t('checks', 'addCheck')}</h3>
    <label className="form-field"><span>{t('checks', 'checkName')}</span><TextInput required maxLength={160} value={name} onChange={event => setName(event.target.value)} /></label>
    <label className="form-field"><span>{t('checks', 'program')}</span><TextInput required placeholder={t('checks', 'python3')} value={program} onChange={event => setProgram(event.target.value)} /></label>
    <label className="form-field"><span>{t('checks', 'argumentsOnePerLine')}</span><TextArea rows={4} placeholder={'-m\npytest\n-q'} value={args} onChange={event => setArgs(event.target.value)} /></label>
    <label className="form-field"><span>{t('checks', 'folderRelativeToProject')}</span><TextInput placeholder={t('checks', 'projectRoot')} value={cwd} onChange={event => setCwd(event.target.value)} /></label>
    <label className="form-field"><span>{t('checks', 'timeoutInSeconds')}</span><TextInput type="number" min={1} max={3600} value={timeout} onChange={event => setTimeoutValue(Number(event.target.value))} /></label>
    <Text tone="muted" className="small-copy">{t('checks', 'theProgramRunsDirectlyWithoutInterpretingShellOperatorsProjectScriptsMay')}</Text>
    {error ? <p role="alert" className="inline-error">{renderMessage(error)}</p> : null}
    <div className="dialog-actions"><Button type="button" variant="secondary" onClick={onCancel}>{t('checks', 'cancel')}</Button><Button variant="primary" disabled={busy}>{t('checks', 'saveCheck')}</Button></div>
  </form></LanguageDomain>;
}
