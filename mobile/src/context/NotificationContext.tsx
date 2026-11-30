import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationApi } from '../api/notification';
import type { NotificationDTO } from '../types';

interface NotificationContextType {
  notifications: NotificationDTO[];
  unreadCount: number;
  loading: boolean;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType>({} as NotificationContextType);

const READ_STORAGE_KEY = '@app_read_notification_ids';

const DEFAULT_SAMPLE_NOTIFICATIONS: NotificationDTO[] = [
  {
    id: 1,
    title: 'Chào mừng bạn đến với hệ thống Tân Thịnh B2B!',
    body: 'Hệ thống đã nâng cấp chính sách công nợ và theo dõi đơn hàng mới nhất.',
    type: 'SYSTEM',
    read: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: 'Chính sách hỗ trợ phí vận chuyển',
    body: 'Đơn hàng đạt giá trị tối thiểu sẽ được áp dụng hỗ trợ hoàn phí giao vận theo quy định.',
    type: 'PROMOTION',
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
];

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const storedReadIdsRaw = await AsyncStorage.getItem(READ_STORAGE_KEY);
      const readIds: number[] = storedReadIdsRaw ? JSON.parse(storedReadIdsRaw) : [];

      let list: NotificationDTO[] = [];
      try {
        const remoteData = await notificationApi.getAll();
        if (Array.isArray(remoteData) && remoteData.length > 0) {
          list = remoteData;
        }
      } catch {
        // Fallback gracefully to default notifications if backend endpoint is unavailable
      }

      if (list.length === 0) {
        list = DEFAULT_SAMPLE_NOTIFICATIONS;
      }

      // Merge local read status
      const merged = list.map(item => ({
        ...item,
        read: item.read || readIds.includes(item.id),
      }));

      setNotifications(merged);
    } catch (e) {
      console.warn('Error loading notifications:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = useCallback(async (id: number) => {
    try {
      try {
        await notificationApi.markRead(id);
      } catch {
        // Ignore backend error for local-only updates
      }

      const storedReadIdsRaw = await AsyncStorage.getItem(READ_STORAGE_KEY);
      const readIds: number[] = storedReadIdsRaw ? JSON.parse(storedReadIdsRaw) : [];
      if (!readIds.includes(id)) {
        readIds.push(id);
        await AsyncStorage.setItem(READ_STORAGE_KEY, JSON.stringify(readIds));
      }

      setNotifications(prev =>
        prev.map(item => (item.id === id ? { ...item, read: true } : item))
      );
    } catch (e) {
      console.warn('Error markAsRead:', e);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const allIds = notifications.map(n => n.id);
      await AsyncStorage.setItem(READ_STORAGE_KEY, JSON.stringify(allIds));
      setNotifications(prev => prev.map(item => ({ ...item, read: true })));
    } catch (e) {
      console.warn('Error markAllAsRead:', e);
    }
  }, [notifications]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        refreshNotifications: loadNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);

