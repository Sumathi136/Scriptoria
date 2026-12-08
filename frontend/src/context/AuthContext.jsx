import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const STORAGE_USER_KEY = 'scriptoria_user';
const STORAGE_TOKEN_KEY = 'scriptoria_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  }, [user]);

  const login = async ({ email, password }) => {
    if (!email || !password) {
      throw new Error('Email and password are required.');
    }
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user: loggedUser, token } = res.data;
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      setUser(loggedUser);
      return loggedUser;
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'Login failed.';
      throw new Error(message);
    }
  };

  const register = async ({ name, email, password }) => {
    if (!name || !email || !password) {
      throw new Error('Name, email, and password are required.');
    }
    try {
      const res = await api.post('/auth/register', { name, email, password });
      const { user: newUser, token } = res.data;
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      setUser(newUser);
      return newUser;
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'Registration failed.';
      throw new Error(message);
    }
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
