import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { FormField } from '../components/FormField';
import { ErrorBanner } from '../components/ErrorBanner';
import { AuthLayout } from './AuthLayout';

export function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await login(String(form.get('identifier')), String(form.get('password')));
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(from, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t('auth.loginTitle')}>
      <form onSubmit={onSubmit} noValidate>
        <ErrorBanner error={error} />
        <FormField
          name="identifier"
          label={t('auth.identifier')}
          autoComplete="username"
          required
          errors={error instanceof ApiError ? error.fields : []}
        />
        <FormField
          name="password"
          type="password"
          label={t('auth.password')}
          autoComplete="current-password"
          required
          errors={error instanceof ApiError ? error.fields : []}
        />
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? t('common.loading') : t('auth.login')}
        </button>
      </form>
      <p className="auth-switch">
        {t('auth.noAccount')} <Link to="/register">{t('auth.goRegister')}</Link>
      </p>
    </AuthLayout>
  );
}
