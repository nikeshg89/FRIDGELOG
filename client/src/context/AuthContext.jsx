import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi, notificationApi } from '../services/api';

const AuthContext = createContext(null);

export function applyTheme(theme = 'light') {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.toggle('dark', prefersDark);
  } else {
    root.classList.remove('dark');
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const data = await notificationApi.list({ sync: 'false' });
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore silent badge refresh failures
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await authApi.me();
        if (active) {
          setUser(data.user);
          applyTheme(data.user?.preferences?.theme || 'light');
        }
      } catch {
        if (active) {
          setUser(null);
          applyTheme(localStorage.getItem('fridgelog_theme') || 'light');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      applyTheme(user.preferences?.theme || 'light');
      localStorage.setItem('fridgelog_theme', user.preferences?.theme || 'light');
      refreshUnreadCount();
    }
  }, [user, refreshUnreadCount]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
    setUnreadCount(0);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    applyTheme(updatedUser?.preferences?.theme || 'light');
    localStorage.setItem('fridgelog_theme', updatedUser?.preferences?.theme || 'light');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        unreadCount,
        setUnreadCount,
        refreshUnreadCount,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
