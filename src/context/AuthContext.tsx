import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, NotificationItem } from '../types/index.ts';
import { api, getStoredToken, setStoredToken, removeStoredToken } from '../services/api.ts';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    role: 'organizer' | 'worker';
    name: string;
    phone?: string;
    organizationName?: string;
    city?: string;
    aadhaarNumber?: string;
  }) => Promise<void>;
  logout: () => void;
  demoSwitch: (role: 'organizer' | 'worker' | 'admin') => Promise<void>;
  refreshUser: () => Promise<void>;
  notifications: NotificationItem[];
  unreadCount: number;
  fetchNotifications: () => Promise<void>;
  markNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const fetchNotifications = async () => {
    if (!getStoredToken()) return;
    try {
      const list = await api.getNotifications();
      if (Array.isArray(list)) {
        setNotifications(list);
      } else {
        setNotifications([]);
      }
    } catch {
      // ignore in background, ensure state remains valid array
      setNotifications(prev => (Array.isArray(prev) ? prev : []));
    }
  };

  const refreshUser = async () => {
    try {
      const res = await api.getMe();
      setUser(res.user);
      await fetchNotifications();
    } catch {
      removeStoredToken();
      setUser(null);
    }
  };

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      refreshUser().finally(() => setLoading(false));
    } else {
      // Default to Organizer demo user on first load so user immediately sees rich, interactive features
      api.demoSwitch('organizer')
        .then((res) => {
          setStoredToken(res.token);
          setUser(res.user);
          fetchNotifications();
        })
        .catch(() => {
          // ignore
        })
        .finally(() => setLoading(false));
    }
  }, []);

  // Poll notifications periodically (every 15s)
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      fetchNotifications();
    }, 15000);
    return () => clearInterval(interval);
  }, [user]);

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    setUser(res.user);
    await fetchNotifications();
  };

  const register = async (data: any) => {
    const res = await api.register(data);
    setStoredToken(res.token);
    setUser(res.user);
    await fetchNotifications();
  };

  const logout = () => {
    removeStoredToken();
    setUser(null);
    setNotifications([]);
  };

  const demoSwitch = async (role: 'organizer' | 'worker' | 'admin') => {
    setLoading(true);
    try {
      const res = await api.demoSwitch(role);
      setStoredToken(res.token);
      setUser(res.user);
      await fetchNotifications();
    } finally {
      setLoading(false);
    }
  };

  const markNotificationRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
    } catch {
      // ignore
    }
    setNotifications(prev => (Array.isArray(prev) ? prev.map(n => n.id === id ? { ...n, isRead: true } : n) : []));
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();
    } catch {
      // ignore
    }
    setNotifications(prev => (Array.isArray(prev) ? prev.map(n => ({ ...n, isRead: true })) : []));
  };

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadCount = safeNotifications.filter(n => n && !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        demoSwitch,
        refreshUser,
        notifications: safeNotifications,
        unreadCount,
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
