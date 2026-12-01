import { fetchJSON } from './client';
import type {
  NotificationDTO,
  NotificationDetailDTO,
  NotificationPageResponse,
  DashboardDTO,
} from '../types';

export const dashboardApi = {
  getDashboard: () => fetchJSON<DashboardDTO>('/api/dashboard'),
};

export const notificationApi = {
  getPage: (params?: { category?: string; unreadOnly?: boolean; page?: number; size?: number }) => {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== 'ALL') sp.set('category', params.category);
    if (params?.unreadOnly) sp.set('unreadOnly', 'true');
    sp.set('page', String(params?.page ?? 0));
    sp.set('size', String(params?.size ?? 30));
    return fetchJSON<NotificationPageResponse>(`/api/notifications?${sp.toString()}`);
  },

  getAll: async (): Promise<NotificationDTO[]> => {
    const res = await fetchJSON<NotificationPageResponse | NotificationDTO[]>('/api/notifications');
    if (Array.isArray(res)) return res;
    return res?.content || [];
  },

  getDetail: (id: number) =>
    fetchJSON<NotificationDetailDTO>(`/api/notifications/${id}/detail`),

  getUnreadCount: () =>
    fetchJSON<{ unreadCount: number }>('/api/notifications/unread-count'),

  markRead: (id: number) =>
    fetchJSON<NotificationDTO>(`/api/notifications/${id}/read`, { method: 'PUT' }),

  markAllRead: (category?: string) => {
    const q = category && category !== 'ALL' ? `?category=${encodeURIComponent(category)}` : '';
    return fetchJSON<{ updatedCount: number }>(`/api/notifications/read-all${q}`, { method: 'PUT' });
  },

  registerDeviceToken: (payload: { expoPushToken: string; platform: string; deviceName?: string }) =>
    fetchJSON<{ status: string }>('/api/notifications/device-tokens', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  unregisterDeviceToken: (expoPushToken: string) =>
    fetchJSON<{ status: string }>('/api/notifications/device-tokens', {
      method: 'DELETE',
      body: JSON.stringify({ expoPushToken }),
    }),
};
