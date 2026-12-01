import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api, ApiError, type Role } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FormField } from '../components/FormField';
import { ErrorBanner } from '../components/ErrorBanner';

interface Member {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: Role;
  isActive: boolean;
}

const ROLES: Role[] = ['OWNER', 'MANAGER', 'SALES', 'ACCOUNTANT'];

/** Owner-only staff management (FR-03). */
export function UsersPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);

  const load = useCallback(async () => {
    try {
      setMembers((await api<{ data: Member[] }>('/users')).data);
    } catch (e) {
      setError(e);
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function update(id: number, path: 'role' | 'status', body: object) {
    setError(null);
    setNotice('');
    try {
      await api(`/users/${id}/${path}`, { method: 'PATCH', body });
      setNotice(t('users.updated'));
      await load();
    } catch (e) {
      setError(e);
    }
  }

  async function onCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setFormError(null);
    try {
      await api('/users', { method: 'POST', body: Object.fromEntries(new FormData(formEl)) });
      formEl.reset();
      setShowForm(false);
      setNotice(t('users.created'));
      await load();
    } catch (err) {
      setFormError(err);
    }
  }

  const fields = formError instanceof ApiError ? formError.fields : [];

  return (
    <section>
      <div className="page-head">
        <h1>{t('users.title')}</h1>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? t('common.cancel') : t('users.add')}
        </button>
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}
      <ErrorBanner error={error} />

      {showForm && (
        <form className="card form-grid" onSubmit={onCreate} noValidate>
          <ErrorBanner error={formError} />
          <FormField name="fullName" label={t('auth.fullName')} required errors={fields} />
          <FormField name="email" type="email" label={t('auth.email')} errors={fields} />
          <FormField
            name="phone"
            type="tel"
            label={t('auth.phone')}
            hint={t('auth.phoneHint')}
            errors={fields}
          />
          <FormField
            name="password"
            type="password"
            label={t('users.tempPassword')}
            hint={t('auth.passwordHint')}
            autoComplete="new-password"
            required
            errors={fields}
          />
          <div className="field">
            <label htmlFor="f-role">{t('users.role')}</label>
            <select id="f-role" name="role" defaultValue="SALES">
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary">{t('common.save')}</button>
          </div>
        </form>
      )}

      {!members ? (
        <p className="muted">{t('common.loading')}</p>
      ) : members.length === 0 ? (
        <p className="muted">{t('users.empty')}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('users.name')}</th>
                <th>{t('users.contact')}</th>
                <th>{t('users.role')}</th>
                <th>{t('users.status')}</th>
                <th aria-label="actions" />
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const isMe = m.id === profile?.user.id;
                return (
                  <tr key={m.id} className={m.isActive ? '' : 'row-inactive'}>
                    <td data-label={t('users.name')}>
                      {m.fullName} {isMe && <span className="muted">{t('users.you')}</span>}
                    </td>
                    <td data-label={t('users.contact')}>{m.email ?? m.phone}</td>
                    <td data-label={t('users.role')}>
                      {isMe ? (
                        t(`roles.${m.role}`)
                      ) : (
                        <select
                          aria-label={t('users.role')}
                          value={m.role}
                          onChange={(e) => void update(m.id, 'role', { role: e.target.value })}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {t(`roles.${r}`)}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td data-label={t('users.status')}>
                      <span className={`badge ${m.isActive ? 'badge-ok' : 'badge-muted'}`}>
                        {m.isActive ? t('users.active') : t('users.inactive')}
                      </span>
                    </td>
                    <td>
                      {!isMe && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => void update(m.id, 'status', { isActive: !m.isActive })}
                        >
                          {m.isActive ? t('users.deactivate') : t('users.activate')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
