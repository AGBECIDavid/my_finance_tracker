import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { formatMoney } from '../lib/format.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.auth
      .me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));

    // Une requête a reçu 401 : la session a expiré → retour à l'écran de connexion
    const onExpired = () => setUser(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (email, password, remember = true) => {
    const { user } = await api.auth.login({ email, password, remember });
    setUser(user);
  }, []);

  const register = useCallback(async (name, email, password, country) => {
    const { user } = await api.auth.register({ name, email, password, country });
    setUser(user);
  }, []);

  const logout = useCallback(async () => {
    await api.auth.logout().catch(() => {});
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}

/** Formate un montant dans la devise de l'utilisateur connecté. */
export function useMoney() {
  const { user } = useAuth();
  return useCallback(
    (amount) => formatMoney(amount, { currency: user?.currency, country: user?.country }),
    [user?.currency, user?.country]
  );
}
