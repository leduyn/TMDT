import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationApi } from '../api/notification';
import { useAuth } from './AuthContext';
import {
  configureForegroundPushHandler,
  registerForExpoPushTokenAsync,
  subscribePushListeners,
} from '../services/pushNotifications';
import type { NotificationDTO } from '../types';

const PUSH_TOKEN_STORAGE_KEY = '@app_expo_push_token';
const POLL_INTERVAL_MS = 30000;

interface NotificationContextType {
  notifications: NotificationDTO[];
  unreadCount: number;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  activeCategory: string;
  latestToast: NotificationDTO | null;
  refreshNotifications: (category?: string) => Promise<void>;
  loadMoreNotifications: () => Promise<void>;
  setCategoryFilter: (category: string) => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: (category?: string) => Promise<void>;
  dismissToast: () => void;
  registerPushTapHandler: (handler: (data: Record<string, any>) => void) => () => void;
}

const NotificationContext = createContext<NotificationContextType>({} as NotificationContextType);

configureForegroundPushHandler();

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, token } = useAuth();

  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [latestToast, setLatestToast] = useState<NotificationDTO | null>(null);

  const prevLatestIdRef = useRef<number | null>(null);
  const prevUnreadRef = useRef<number>(0);
  const pushTapHandlerRef = useRef<((data: Record<string, any>) => void) | null>(null);
  const wasAuthenticatedRef = useRef<boolean>(false);

  const fetchNotificationsPage = useCallback(
    async (targetCategory: string, targetPage: number, append: boolean, triggerToastIfNew = false) => {
      if (!isAuthenticated) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await notificationApi.getPage({
          category: targetCategory,
          page: targetPage,
          size: 25,
        });
        const list = res?.content || [];
        const nextUnread = typeof res?.unreadCount === 'number' ? res.unreadCount : list.filter((n) => !n.read).length;

        if (!append && targetCategory === 'ALL' && list.length > 0) {
          const newest = list[0];
          if (triggerToastIfNew && prevLatestIdRef.current !== null && newest.id !== prevLatestIdRef.current && !newest.read) {
            setLatestToast(newest);
          }
          prevLatestIdRef.current = newest.id;
        }

        setNotifications((prev) => (append ? [...prev, ...list] : list));
        setUnreadCount(nextUnread);
        prevUnreadRef.current = nextUnread;
        setPage(res?.page ?? targetPage);
        setHasMore(Boolean(res?.hasMore));
      } catch (e: any) {
        if (!append) {
          setError(e?.message || 'Không thể tải danh sách thông báo');
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [isAuthenticated],
  );

  const refreshNotifications = useCallback(
    async (categoryOverride?: string) => {
      const cat = categoryOverride ?? activeCategory;
      await fetchNotificationsPage(cat, 0, false, false);
    },
    [activeCategory, fetchNotificationsPage],
  );

  const setCategoryFilter = useCallback(
    async (category: string) => {
      setActiveCategory(category);
      await fetchNotificationsPage(category, 0, false, false);
    },
    [fetchNotificationsPage],
  );

  const loadMoreNotifications = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;
    await fetchNotificationsPage(activeCategory, page + 1, true, false);
  }, [loading, loadingMore, hasMore, activeCategory, page, fetchNotificationsPage]);

  // Auth lifecycle: load real notifications & register/unregister Expo push token
  useEffect(() => {
    if (isAuthenticated && token) {
      wasAuthenticatedRef.current = true;
      fetchNotificationsPage('ALL', 0, false, false);

      registerForExpoPushTokenAsync().then(async (info) => {
        if (info?.token) {
          try {
            await AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, info.token);
            await notificationApi.registerDeviceToken({
              expoPushToken: info.token,
              platform: info.platform,
              deviceName: info.deviceName,
            });
          } catch (err) {
            console.log('Failed saving push token to backend:', (err as any)?.message);
          }
        }
      });
    } else if (wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
      AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY)
        .then((storedToken) => {
          if (storedToken) {
            notificationApi.unregisterDeviceToken(storedToken).catch(() => {});
          }
        })
        .catch(() => {});
      setNotifications([]);
      setUnreadCount(0);
      setLatestToast(null);
      prevLatestIdRef.current = null;
      prevUnreadRef.current = 0;
    }
  }, [isAuthenticated, token, fetchNotificationsPage]);

  // Subscribe to native Expo push foreground receive & user tap events
  useEffect(() => {
    if (!isAuthenticated) return;
    return subscribePushListeners({
      onReceiveForeground: () => {
        fetchNotificationsPage(activeCategory, 0, false, true);
      },
      onTapResponse: (data) => {
        fetchNotificationsPage(activeCategory, 0, false, false);
        pushTapHandlerRef.current?.(data);
      },
    });
  }, [isAuthenticated, activeCategory, fetchNotificationsPage]);

  // Smart foreground polling (every 30s when app is active)
  useEffect(() => {
    if (!isAuthenticated) return;

    const pollUnread = async () => {
      try {
        const res = await notificationApi.getUnreadCount();
        const nextUnread = res?.unreadCount ?? 0;
        if (nextUnread > prevUnreadRef.current) {
          await fetchNotificationsPage(activeCategory, 0, false, true);
        } else if (nextUnread !== prevUnreadRef.current) {
          setUnreadCount(nextUnread);
          prevUnreadRef.current = nextUnread;
        }
      } catch {
        // Silent fail on background poll
      }
    };

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        pollUnread();
      }
    }, POLL_INTERVAL_MS);

    const appSub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        pollUnread();
      }
    });

    return () => {
      clearInterval(interval);
      appSub.remove();
    };
  }, [isAuthenticated, activeCategory, fetchNotificationsPage]);

  const markAsRead = useCallback(async (id: number) => {
    let wasUnread = false;
    setNotifications((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          if (!item.read) wasUnread = true;
          return { ...item, read: true };
        }
        return item;
      }),
    );
    if (wasUnread) {
      setUnreadCount((c) => {
        const next = Math.max(0, c - 1);
        prevUnreadRef.current = next;
        return next;
      });
    }
    try {
      await notificationApi.markRead(id);
    } catch {
      // Optimistic UI stays consistent
    }
  }, []);

  const markAllAsRead = useCallback(
    async (category?: string) => {
      const targetCat = category ?? activeCategory;
      setNotifications((prev) =>
        prev.map((item) =>
          targetCat === 'ALL' || item.category === targetCat ? { ...item, read: true } : item,
        ),
      );
      if (targetCat === 'ALL') {
        setUnreadCount(0);
        prevUnreadRef.current = 0;
      }
      try {
        await notificationApi.markAllRead(targetCat);
        if (targetCat !== 'ALL') {
          const res = await notificationApi.getUnreadCount();
          const next = res?.unreadCount ?? 0;
          setUnreadCount(next);
          prevUnreadRef.current = next;
        }
      } catch {
        // Ignore network error
      }
    },
    [activeCategory],
  );

  const dismissToast = useCallback(() => setLatestToast(null), []);

  const registerPushTapHandler = useCallback((handler: (data: Record<string, any>) => void) => {
    pushTapHandlerRef.current = handler;
    return () => {
      if (pushTapHandlerRef.current === handler) {
        pushTapHandlerRef.current = null;
      }
    };
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        loadingMore,
        hasMore,
        error,
        activeCategory,
        latestToast,
        refreshNotifications,
        loadMoreNotifications,
        setCategoryFilter,
        markAsRead,
        markAllAsRead,
        dismissToast,
        registerPushTapHandler,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
