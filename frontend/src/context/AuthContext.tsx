import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError, setCurrentBusiness, type Profile } from '../services/api';
import i18n, { rememberLanguage, type Language } from '../i18n';

interface AuthState {
  profile: Profile | null;
  business: Profile['businesses'][number] | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (data: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  changeLanguage: (lang: Language) => Promise<void>;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const applyProfile = useCallback((p: Profile | null) => {
    setProfile(p);
    // Version 1 uses the user's first business; a business switcher can come later.
    setCurrentBusiness(p?.businesses[0]?.id ?? null);
    if (p) {
      void i18n.changeLanguage(p.user.preferredLanguage);
      rememberLanguage(p.user.preferredLanguage);
    }
  }, []);

  // Restore the session once on page load (the cookie is httpOnly, so ask the server).
  // applyProfile is stable, so this does not re-run when the language changes.
  useEffect(() => {
    api<Profile>('/auth/me')
      .then(applyProfile)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) console.error(e);
        applyProfile(null);
      })
      .finally(() => setLoading(false));
  }, [applyProfile]);

  const value = useMemo<AuthState>(() => {
    const business = profile?.businesses[0] ?? null;
    return {
      profile,
      business,
      loading,
      async login(identifier, password) {
        applyProfile(
          await api<Profile>('/auth/login', { method: 'POST', body: { identifier, password } }),
        );
      },
      async register(data) {
        applyProfile(await api<Profile>('/auth/register', { method: 'POST', body: data }));
      },
      async logout() {
        await api('/auth/logout', { method: 'POST' });
        applyProfile(null);
      },
      async changeLanguage(lang) {
        await i18n.changeLanguage(lang);
        rememberLanguage(lang);
        if (profile) {
          await api('/auth/me/language', { method: 'PATCH', body: { preferredLanguage: lang } });
          setProfile({ ...profile, user: { ...profile.user, preferredLanguage: lang } });
        }
      },
      can: (permission) => business?.permissions.includes(permission) ?? false,
    };
  }, [profile, loading, applyProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
