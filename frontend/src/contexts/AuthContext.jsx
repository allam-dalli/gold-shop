import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

const getApi = async () => (await import('../services/api')).default;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('access_token');
      if (token) {
        try {
          const api = await getApi();
          const res = await api.get('/accounts/me/');
          setUser(res.data);
        } catch {
          localStorage.clear();
        }
      }
      setLoading(false);
    };
    fetchUser();
  }, []);

  const login = async (phone, password) => {
    const api = await getApi();
    const res = await api.post('/auth/token/', { phone, password });
    localStorage.setItem('access_token', res.data.access);
    localStorage.setItem('refresh_token', res.data.refresh);
    setUser(res.data.user); // 👈 مستقیم از پاسخ، بدون درخواست دوم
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
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, loginWithOtp, register, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);