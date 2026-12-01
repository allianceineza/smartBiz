import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api, ApiError } from '../services/api';
import { FormField } from '../components/FormField';
import { ErrorBanner } from '../components/ErrorBanner';

interface Business {
  name: string;
  phone: string | null;
  address: string | null;
  tin: string | null;
  allowNegativeStock: boolean;
}

export function SettingsPage() {
  const { t } = useTranslation();
  const [business, setBusiness] = useState<Business | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<Business>('/businesses/current').then(setBusiness).catch(setError);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setSaved(false);
    try {
      const updated = await api<Business>('/businesses/current', {
        method: 'PATCH',
        body: {
          name: form.get('name'),
          phone: form.get('phone'),
          address: form.get('address'),
          tin: form.get('tin'),
          allowNegativeStock: form.get('allowNegativeStock') === 'on',
        },
      });
      setBusiness(updated);
      setSaved(true);
    } catch (err) {
      setError(err);
    }
  }

  if (!business)
    return error ? <ErrorBanner error={error} /> : <p className="muted">{t('common.loading')}</p>;
  const fields = error instanceof ApiError ? error.fields : [];

  return (
    <section>
      <h1>{t('settings.title')}</h1>
      <form className="card form-grid" onSubmit={onSubmit} noValidate>
        {saved && (
          <div className="alert alert-success" role="status">
            {t('settings.saved')}
          </div>
        )}
        <ErrorBanner error={error} />
        <FormField
          name="name"
          label={t('auth.businessName')}
          defaultValue={business.name}
          required
          errors={fields}
        />
        <FormField
          name="phone"
          type="tel"
          label={t('auth.phone')}
          defaultValue={business.phone ?? ''}
          hint={t('auth.phoneHint')}
          errors={fields}
        />
        <FormField
          name="address"
          label={t('settings.address')}
          defaultValue={business.address ?? ''}
          errors={fields}
        />
        <FormField
          name="tin"
          label={t('settings.tin')}
          defaultValue={business.tin ?? ''}
          hint={t('settings.tinHint')}
          inputMode="numeric"
          errors={fields}
        />
        <label className="checkbox">
          <input
            type="checkbox"
            name="allowNegativeStock"
            defaultChecked={business.allowNegativeStock}
          />
          {t('settings.allowNegativeStock')}
        </label>
        <div className="form-actions">
          <button className="btn btn-primary">{t('common.save')}</button>
        </div>
      </form>
    </section>
  );
}
