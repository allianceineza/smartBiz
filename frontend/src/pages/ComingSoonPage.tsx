import { useTranslation } from 'react-i18next';

export function ComingSoonPage({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation();
  return (
    <section>
      <h1>{t(titleKey)}</h1>
      <div className="card empty-state">
        <strong>{t('common.comingSoon')}</strong>
        <p className="muted">{t('common.comingSoonText')}</p>
      </div>
    </section>
  );
}
