import { useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    let active = true;
    api
      .get('/auth/profile')
      .then((res) => {
        if (active) setAdmin(res.data?.data?.admin || null);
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
    const res = await api.post('/auth/login', { identifier, password });
    const { token, admin: profile } = res.data.data;
    localStorage.setItem(TOKEN_KEY, token);
    setAdmin(profile);
    return profile;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
