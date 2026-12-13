import { useCallback, useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const refreshProfile = useCallback(async () => {
    const res = await api.get('/owner/auth/me');
    const profile = res.data?.data || null;
    setAdmin(profile);
    return profile;
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    let active = true;
    api
      .get('/owner/auth/me')
      .then((res) => {
        if (active) setAdmin(res.data?.data || null);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        if (active) setAdmin(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (identifier, password) => {
    const res = await api.post('/owner/auth/login', { identifier, password });
    const { token, user } = res.data;
    localStorage.setItem(TOKEN_KEY, token);
    setAdmin(user);
    return user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, setAdmin, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
