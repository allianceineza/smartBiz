import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

/** Navigation items; `permission` hides items the role cannot use. */
export const NAV_ITEMS = [
  { to: '/', key: 'dashboard' },
  { to: '/pos', key: 'pos', permission: 'sales.create' },
  { to: '/products', key: 'products', permission: 'products.view' },
  { to: '/inventory', key: 'inventory', permission: 'products.view' },
  { to: '/customers', key: 'customers', permission: 'customers.view' },
  { to: '/suppliers', key: 'suppliers', permission: 'suppliers.view' },
  { to: '/purchases', key: 'purchases', permission: 'purchases.manage' },
  { to: '/customer-credits', key: 'customerCredits', permission: 'customerPayments.record' },
  { to: '/supplier-credits', key: 'supplierCredits', permission: 'supplierPayments.record' },
  { to: '/reports', key: 'reports', permission: 'reports.salesOwn' },
  { to: '/assistant', key: 'assistant', permission: 'assistant.use' },
  { to: '/users', key: 'users', permission: 'users.manage' },
  { to: '/settings', key: 'settings', permission: 'business.manage' },
] as const;

export function AppLayout() {
  const { t } = useTranslation();
  const { profile, business, logout, can } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="shell">
      <header className="topbar">
        <button
          className="menu-btn"
          aria-label={t('nav.menu')}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          ☰
        </button>
        <div className="brand">
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <span>{t('app.name')}</span>
        </div>
        <div className="business-name" title={business?.name}>
          {business?.name}
        </div>
        <LanguageSwitcher />
      </header>

      <nav className={`sidebar${open ? ' open' : ''}`} onClick={() => setOpen(false)}>
        <ul>
          {NAV_ITEMS.filter((i) => !('permission' in i) || can(i.permission)).map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.to === '/'}>
                {t(`nav.${item.key}`)}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="sidebar-footer">
          <div className="user-chip">
            <strong>{profile?.user.fullName}</strong>
            <span>{business && t(`roles.${business.role}`)}</span>
          </div>
          <button className="btn btn-ghost" onClick={() => void handleLogout()}>
            {t('nav.logout')}
          </button>
        </div>
      </nav>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
