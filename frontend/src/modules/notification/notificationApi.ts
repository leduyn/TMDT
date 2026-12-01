import { fetchJSON } from '@/lib/fetcher';

export type NotificationCategoryType =
  | 'PROMOTION'
  | 'ORDER'
  | 'DEBT'
  | 'REGISTRATION'
  | 'SYSTEM';

export type NotificationCampaignStatusType =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'SENDING'
  | 'SENT'
  | 'CANCELLED'
  | 'FAILED';

export interface NotificationCampaignDTO {
  id: number;
  title: string;
  body: string;
  detailContent?: string;
  imageUrl?: string;
  category: NotificationCategoryType;
  targetType: 'ALL_AGENCIES' | 'BY_AGENCY_TYPE' | 'SPECIFIC_AGENCIES';
  targetAgencyType?: 'WHOLESALE' | 'RETAIL';
  targetAgencyIds: number[];
  actionType: 'NONE' | 'PRODUCT_LIST' | 'CATEGORY_LIST' | 'PROMOTION' | 'URL' | 'SCREEN';
  actionTarget?: string;
  attachedProductIds: number[];
  attachedCategoryIds: number[];
  linkedPromotionType?: 'PROMOTION' | 'REBATE' | 'ACTIVATION_INCENTIVE';
  linkedPromotionId?: number;
  linkedPromotionName?: string;
  status: NotificationCampaignStatusType;
  scheduledAt?: string;
  sentAt?: string;
  totalRecipients: number;
  sentPushCount: number;
  failedPushCount: number;
  readCount: number;
  openRate: number;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationCampaignRequest {
  title: string;
  body: string;
  detailContent?: string;
  imageUrl?: string;
  category: NotificationCategoryType;
  targetType: 'ALL_AGENCIES' | 'BY_AGENCY_TYPE' | 'SPECIFIC_AGENCIES';
  targetAgencyType?: 'WHOLESALE' | 'RETAIL';
  targetAgencyIds?: number[];
  actionType: 'NONE' | 'PRODUCT_LIST' | 'CATEGORY_LIST' | 'PROMOTION' | 'URL' | 'SCREEN';
  actionTarget?: string;
  attachedProductIds?: number[];
  attachedCategoryIds?: number[];
  linkedPromotionType?: 'PROMOTION' | 'REBATE' | 'ACTIVATION_INCENTIVE';
  linkedPromotionId?: number | null;
  sendNow?: boolean;
  scheduledAt?: string | null;
}

export interface AdminNotificationLogDTO {
  id: number;
  campaignId?: number;
  recipientType: string;
  recipientId: number;
  agencyId?: number;
  agencyName?: string;
  category: string;
  eventCode: string;
  title: string;
  body: string;
  read: boolean;
  readAt?: string;
  pushStatus: 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED';
  pushError?: string;
  createdAt: string;
}

export interface NotificationOverviewStatsDTO {
  totalCampaigns: number;
  totalNotifications: number;
  totalPushSent: number;
  totalPushFailed: number;
  totalRead: number;
  averageOpenRate: number;
  activeDeviceTokens: number;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export const adminNotificationApi = {
  getStats: () =>
    fetchJSON<NotificationOverviewStatsDTO>('/api/admin/notifications/stats'),

  listCampaigns: (params?: { status?: string; category?: string; search?: string; page?: number; size?: number }) => {
    const sp = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params?.category && params.category !== 'ALL') sp.set('category', params.category);
    if (params?.search) sp.set('search', params.search);
    sp.set('page', String(params?.page ?? 0));
    sp.set('size', String(params?.size ?? 20));
    return fetchJSON<SpringPage<NotificationCampaignDTO>>(`/api/admin/notifications/campaigns?${sp.toString()}`);
  },

  getCampaign: (id: number) =>
    fetchJSON<NotificationCampaignDTO>(`/api/admin/notifications/campaigns/${id}`),

  createCampaign: (req: NotificationCampaignRequest) =>
    fetchJSON<NotificationCampaignDTO>('/api/admin/notifications/campaigns', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  updateCampaign: (id: number, req: NotificationCampaignRequest) =>
    fetchJSON<NotificationCampaignDTO>(`/api/admin/notifications/campaigns/${id}`, {
      method: 'PUT',
      body: JSON.stringify(req),
    }),

  deleteCampaign: (id: number) =>
    fetchJSON<void>(`/api/admin/notifications/campaigns/${id}`, { method: 'DELETE' }),

  sendNow: (id: number) =>
    fetchJSON<NotificationCampaignDTO>(`/api/admin/notifications/campaigns/${id}/send`, { method: 'POST' }),

  cancelCampaign: (id: number) =>
    fetchJSON<NotificationCampaignDTO>(`/api/admin/notifications/campaigns/${id}/cancel`, { method: 'POST' }),

  duplicateCampaign: (id: number) =>
    fetchJSON<NotificationCampaignDTO>(`/api/admin/notifications/campaigns/${id}/duplicate`, { method: 'POST' }),

  estimateRecipients: (req: Partial<NotificationCampaignRequest>) =>
    fetchJSON<{ estimatedRecipients: number }>('/api/admin/notifications/campaigns/estimate-recipients', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  getLogs: (params?: { agencyId?: number; category?: string; pushStatus?: string; campaignId?: number; page?: number; size?: number }) => {
    const sp = new URLSearchParams();
    if (params?.agencyId) sp.set('agencyId', String(params.agencyId));
    if (params?.category && params.category !== 'ALL') sp.set('category', params.category);
    if (params?.pushStatus && params.pushStatus !== 'ALL') sp.set('pushStatus', params.pushStatus);
    if (params?.campaignId) sp.set('campaignId', String(params.campaignId));
    sp.set('page', String(params?.page ?? 0));
    sp.set('size', String(params?.size ?? 30));
    return fetchJSON<SpringPage<AdminNotificationLogDTO>>(`/api/admin/notifications/logs?${sp.toString()}`);
  },
};
