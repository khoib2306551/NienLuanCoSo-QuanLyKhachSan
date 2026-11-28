import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { SESSION_DURATION_MS } from '../config/env';
import apiClient from '../services/apiClient';
import { subscribeBookingUpdates } from '../services/sseService';

const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const validId = parsed?.userId || parsed?.id || parsed?.accountId;

    if (!parsed || !validId || !parsed.expiresAt || Date.now() > parsed.expiresAt) {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredSession());

  const syncSession = useCallback(() => {
    setUser(readStoredSession());
  }, []);

  useEffect(() => {
    const intervalId = setInterval(syncSession, 60 * 1000);
    window.addEventListener('storage', syncSession);
    window.addEventListener('auth:unauthorized', syncSession);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('storage', syncSession);
      window.removeEventListener('auth:unauthorized', syncSession);
    };
  }, [syncSession]);

  useEffect(() => {
      if (!user) return;
      const verifyActiveSession = () => {
        apiClient
          .get('/auth/me')
          .then((fresh) => {
            if (fresh && fresh.name && fresh.name !== user?.name) {
              updateLocalUser({
                name: fresh.name,
                fullName: fresh.name,
                phone: fresh.phone || user?.phone
              });
            }
          })
          .catch(() => {});
      };
      verifyActiveSession();
      return subscribeBookingUpdates(verifyActiveSession);
  }, [user]);

  const login = useCallback((userData) => {
    const userWithExpiry = {
      ...userData,
      expiresAt: Date.now() + SESSION_DURATION_MS
    };
    localStorage.setItem('user', JSON.stringify(userWithExpiry));

    const token = userData?.token || userData?.accessToken;
    if (token) {
      localStorage.setItem('token', token);
    }
    setUser(userWithExpiry);
    return userWithExpiry;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  const updateLocalUser = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partial };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const value = useMemo(() => {
    const userId = user?.userId || user?.id || user?.accountId || null;
    const role = user?.role || user?.user?.role || null;
    const isAdmin = role === 'ROLE_ADMIN' || role === 'ADMIN';
    return {
      user,
      userId,
      role,
      isAuthenticated: Boolean(user && userId),
      isAdmin,
      login,
      logout,
      updateLocalUser
    };
  }, [user, login, logout, updateLocalUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
}
