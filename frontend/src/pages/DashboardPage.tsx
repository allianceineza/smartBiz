import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { t } = useTranslation();
  const { profile, business } = useAuth();
  return (
    <section>
      <h1>{t('dashboard.welcome', { name: profile?.user.fullName })}</h1>
      <p className="muted">
        {business?.name} · {business && t('dashboard.role', { role: t(`roles.${business.role}`) })}
      </p>
      <div className="card">
        <h2>{t('dashboard.comingTitle')}</h2>
        <p>{t('dashboard.comingText')}</p>
      </div>
    </section>
  );
}
