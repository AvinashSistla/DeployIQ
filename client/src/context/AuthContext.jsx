import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_KEY, USER_KEY } from '../api/client';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);

  const persist = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('deployiq:unauthorized', onUnauthorized);
    return () => window.removeEventListener('deployiq:unauthorized', onUnauthorized);
  }, [logout]);

  // Validate a stored token on first load and refresh the cached user profile.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api
      .get('/auth/me')
      .then((res) => {
        if (cancelled) return;
        const freshUser = res.data.data.user;
        localStorage.setItem(USER_KEY, JSON.stringify(freshUser));
        setUser(freshUser);
      })
      .catch(() => {
        // 401 responses are handled by the axios interceptor; network errors keep the session.
      });
    return () => {
      cancelled = true;
    };
    // Only run when the token identity changes.
  }, [token]);

  const login = useCallback(
    async (email, password) => {
      const res = await api.post('/auth/login', { email, password });
      const { token: nextToken, user: nextUser } = res.data.data;
      persist(nextToken, nextUser);
      return nextUser;
    },
    [persist]
  );

  const register = useCallback(
    async (name, email, password) => {
      const res = await api.post('/auth/register', { name, email, password });
      const { token: nextToken, user: nextUser } = res.data.data;
      persist(nextToken, nextUser);
      return nextUser;
    },
    [persist]
  );

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), login, register, logout }),
    [token, user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
}
