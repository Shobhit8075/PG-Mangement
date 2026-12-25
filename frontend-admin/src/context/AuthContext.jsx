import { useCallback, useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [platformName, setPlatformName] = useState('StayEase');
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const refreshProfile = useCallback(async () => {
    const res = await api.get('/owner/auth/me');
    const profile = res.data?.data || null;
    setAdmin(profile);
    return profile;
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const res = await api.get('/owner/platform-name');
        const name = res.data?.data?.platformName;
        if (active && typeof name === 'string' && name.trim()) {
          setPlatformName(name.trim());
        }
      } catch (error) {
        if (active) console.error('Unable to load platform name:', error);
      }
    };
    refresh();
    window.addEventListener('focus', refresh);
    const refreshTimer = window.setInterval(refresh, 60_000);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      window.clearInterval(refreshTimer);
    };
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
    <AuthContext.Provider value={{ admin, loading, platformName, login, logout, setAdmin, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
