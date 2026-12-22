import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

const getApi = async () => (await import('../services/api')).default;

const clearAuthTokens = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchUser = async () => {
      const token = localStorage.getItem('access_token');

      if (!token) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const api = await getApi();
        const res = await api.get('/accounts/me/');
        if (!cancelled) setUser(res.data);
      } catch {
        clearAuthTokens();
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchUser();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (phone, password) => {
    const api = await getApi();
    const res = await api.post('/auth/token/', { phone, password });
    localStorage.setItem('access_token', res.data.access);
    localStorage.setItem('refresh_token', res.data.refresh);
    setUser(res.data.user);
  };

  const loginWithOtp = async (phone, otp) => {
    const api = await getApi();
    const res = await api.post('/accounts/verify-otp/', { phone, otp });
    localStorage.setItem('access_token', res.data.access);
    localStorage.setItem('refresh_token', res.data.refresh);
    const userRes = await api.get('/accounts/me/');
    setUser(userRes.data);
  };

  const register = async (phone, full_name, password) => {
    const api = await getApi();
    await api.post('/accounts/register/', { phone, full_name, password });
    await login(phone, password);
  };

  const logout = () => {
    clearAuthTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, loginWithOtp, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
