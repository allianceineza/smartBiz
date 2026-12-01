import type { InputHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import type { FieldError } from '../services/api';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label: string;
  hint?: string;
  errors?: FieldError[];
}

/** Labelled input that shows translated validation errors returned by the API. */
export function FormField({ name, label, hint, errors = [], ...input }: Props) {
  const { t } = useTranslation();
  const error = errors.find((e) => e.field === name);
  const id = `f-${name}`;
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>
        {label}
        {!input.required && <span className="muted"> ({t('common.optional')})</span>}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        {...input}
      />
      {(error || hint) && (
        <small id={`${id}-msg`} className={error ? 'error-text' : 'muted'}>
          {error ? t(`errors.${error.code}`, { defaultValue: t('errors.UNKNOWN') }) : hint}
        </small>
      )}
    </div>
  );
}
