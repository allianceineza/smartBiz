import { Navigate, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ permission }: { permission?: string }) {
  const { profile, loading, can } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();

  if (loading) return <div className="page-loading">{t('common.loading')}</div>;
  if (!profile) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // Hiding pages is only for convenience; the API enforces every permission.
  if (permission && !can(permission)) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { profile, loading } = useAuth();
  if (loading) return null;
  return profile ? <Navigate to="/" replace /> : <Outlet />;
}
