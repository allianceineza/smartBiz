import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { FormField } from '../components/FormField';
import { ErrorBanner } from '../components/ErrorBanner';
import { AuthLayout } from './AuthLayout';

export function RegisterPage() {
  const { t, i18n } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const fields = error instanceof ApiError ? error.fields : [];

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError(null);
    try {
      await register({ ...data, preferredLanguage: i18n.language });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t('auth.registerTitle')}>
      <form onSubmit={onSubmit} noValidate>
        <ErrorBanner error={error} />
        <FormField
          name="fullName"
          label={t('auth.fullName')}
          autoComplete="name"
          required
          errors={fields}
        />
        <FormField name="businessName" label={t('auth.businessName')} required errors={fields} />
        <p className="muted small">{t('auth.emailOrPhoneHint')}</p>
        <FormField
          name="email"
          type="email"
          label={t('auth.email')}
          autoComplete="email"
          errors={fields}
        />
        <FormField
          name="phone"
          type="tel"
          label={t('auth.phone')}
          hint={t('auth.phoneHint')}
          autoComplete="tel"
          errors={fields}
        />
        <FormField
          name="password"
          type="password"
          label={t('auth.password')}
          hint={t('auth.passwordHint')}
          autoComplete="new-password"
          required
          errors={fields}
        />
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? t('common.loading') : t('auth.register')}
        </button>
      </form>
      <p className="auth-switch">
        {t('auth.haveAccount')} <Link to="/login">{t('auth.goLogin')}</Link>
      </p>
    </AuthLayout>
  );
}
