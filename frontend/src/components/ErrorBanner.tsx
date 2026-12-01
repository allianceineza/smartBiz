import { useTranslation } from 'react-i18next';
import { ApiError } from '../services/api';

export function ErrorBanner({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (!error) return null;
  const code = error instanceof ApiError ? error.code : 'UNKNOWN';
  return (
    <div className="alert alert-error" role="alert">
      {t(`errors.${code}`, { defaultValue: t('errors.UNKNOWN') })}
    </div>
  );
}
