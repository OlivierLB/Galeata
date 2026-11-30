import { errorMessage } from '../i18n/errors.ts';
import { type DisplayMessage, renderMessage } from '../i18n/index.ts';
import { sharedText, localeFor } from '../i18n/index.ts';
import { useLocale } from '../i18n/react.tsx';
import { Button, Select, TextArea, TextInput } from './ui/Controls.tsx';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon.tsx';

export interface DialogField {
  name: string;
  label: DisplayMessage;
  value?: string;
  placeholder?: DisplayMessage;
  type?: string;
  required?: boolean;
  options?: { value: string; label: DisplayMessage }[];
}
export interface DialogSpec {
  title: DisplayMessage;
  description?: DisplayMessage;
  fields: DialogField[];
  submit?: DisplayMessage;
  danger?: boolean;
  onSubmit: (values: Record<string, string>) => Promise<void>;
}
export default function Dialog({ spec, onClose }: { spec: DialogSpec; onClose: () => void }) {
  const domain = typeof spec.title === 'string' ? 'general' : spec.title.domain;
  useLocale(domain);

  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      spec.fields.map((field) => [field.name, field.value ?? field.options?.[0]?.value ?? '']),
    ),
  );
  const updateField = (name: string, value: string) =>
    setValues(previous => ({ ...previous, [name]: value }));
  const [error, setError] = useState<DisplayMessage>('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      lang={localeFor(domain)}
      ref={dialog}
      className="dialog"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          setError('');
          void spec
            .onSubmit(values)
            .then(onClose)
            .catch((e) => setError(errorMessage(e, domain)))
            .finally(() => setBusy(false));
        }}
      >
        <div className="dialog-heading">
          <h2>{renderMessage(spec.title)}</h2>
          <Button
            type="button"
            variant="icon"
            aria-label={sharedText(domain, 'close')}
            onClick={onClose}
            disabled={busy}
          >
            <Icon name="close" />
          </Button>
        </div>
        {spec.description ? <p className="dialog-description">{renderMessage(spec.description)}</p> : null}
        {spec.fields.map((field) => (
          <label key={field.name} className="form-field">
            <span>{renderMessage(field.label)}</span>
            {field.options ? (
              <Select
                value={values[field.name]}
                onChange={(event) =>
                  updateField(field.name, event.target.value)
                }
              >
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {renderMessage(option.label)}
                  </option>
                ))}
              </Select>
            ) : field.type === 'textarea' ? (
              <TextArea
                value={values[field.name]}
                required={field.required}
                placeholder={field.placeholder ? renderMessage(field.placeholder) : undefined}
                onChange={(event) =>
                  updateField(field.name, event.target.value)
                }
                rows={4}
              />
            ) : (
              <TextInput
                type={field.type ?? 'text'}
                value={values[field.name]}
                required={field.required}
                placeholder={field.placeholder ? renderMessage(field.placeholder) : undefined}
                autoComplete="off"
                onChange={(event) =>
                  updateField(field.name, event.target.value)
                }
              />
            )}
          </label>
        ))}
        {error ? (
          <p role="alert" className="inline-error">
            {renderMessage(error)}
          </p>
        ) : null}
        <div className="dialog-actions">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}> {sharedText(domain, 'cancel')} </Button>
          <Button className={`button ${spec.danger ? 'danger' : ''}`} disabled={busy}>
            {busy ? sharedText(domain, 'working') : spec.submit ? renderMessage(spec.submit) : sharedText(domain, 'save')}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
