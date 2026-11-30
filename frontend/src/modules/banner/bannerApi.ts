import { fetchJSON } from '@/lib/fetcher';

export type BannerPlacementType =
  | 'APP_LAUNCH_PRE_AUTH'
  | 'APP_LAUNCH_POST_AUTH'
  | 'HOME'
  | 'PAGE_OPEN';

export type BannerDisplayMode =
  | 'POPUP_MODAL'
  | 'CAROUSEL'
  | 'INLINE_BANNER'
  | 'STICKY_STRIP';

export type BannerSizeMode =
  | 'DEFAULT'
  | 'FULL_SCREEN'
  | 'FIXED_WH'
  | 'ASPECT_RATIO';

export type BannerActionType =
  | 'NONE'
  | 'SCREEN'
  | 'URL'
  | 'PRODUCT'
  | 'CATEGORY'
  | 'PROMOTION';

export type BannerFrequencyType =
  | 'ALWAYS'
  | 'ONCE_EVER'
  | 'ONCE_PER_DAY'
  | 'ONCE_PER_SESSION'
  | 'COOLDOWN_HOURS';

export type BannerAudienceMode =
  | 'ALL'
  | 'GUEST_ONLY'
  | 'AUTHENTICATED_ONLY'
  | 'FILTERED';

export type BannerMatchMode = 'ALL' | 'ANY';
export type BannerPlatform = 'ALL' | 'MOBILE' | 'WEB';
export type BannerMediaType = 'IMAGE' | 'VIDEO';

export interface BannerSlideDTO {
  id?: number;
  slideOrder: number;
  mediaType: BannerMediaType;
  imageUrl?: string;
  mobileImageUrl?: string;
  videoUrl?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  ctaLabel?: string;
  actionType: BannerActionType;
  actionTarget?: string;
  active: boolean;
}

export interface BannerAudienceRuleDTO {
  roles: string[];
  agencyTypes: string[];
  rankLevels: string[];
  customerGroupIds: number[];
  provinces: string[];
  agencyStatuses: string[];
  customerStatuses: string[];
  hasHmn?: boolean | null;
  minHmnAmount?: number | null;
  includedUserIds: number[];
  excludedUserIds: number[];
  includedAgencyIds: number[];
  excludedAgencyIds: number[];
}

export interface BannerDTO {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  mobileImageUrl?: string;
  ctaLabel?: string;
  actionType: BannerActionType;
  actionTarget?: string;
  placementType: BannerPlacementType;
  slotCode?: string;
  pageKey?: string;
  contextTargetId?: string;
  displayMode: BannerDisplayMode;
  sizeMode: BannerSizeMode;
  bannerWidth?: number | null;
  bannerHeight?: number | null;
  aspectRatio?: string | null;
  widthPercent?: number | null;
  platform: BannerPlatform;
  priority: number;
  active: boolean;
  startDate?: string;
  endDate?: string;
  frequencyType: BannerFrequencyType;
  cooldownHours?: number | null;
  maxImpressionsPerUser?: number | null;
  delaySeconds?: number;
  dismissible: boolean;
  autoPlay?: boolean;
  slideIntervalSeconds?: number;
  slides?: BannerSlideDTO[];
  audienceMode: BannerAudienceMode;
  conditionMatchMode: BannerMatchMode;
  audienceRule?: BannerAudienceRuleDTO;
  totalImpressions: number;
  totalClicks: number;
  totalDismisses: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BannerRequest {
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  mobileImageUrl?: string;
  ctaLabel?: string;
  actionType: BannerActionType;
  actionTarget?: string;
  placementType: BannerPlacementType;
  slotCode?: string;
  pageKey?: string;
  contextTargetId?: string;
  displayMode: BannerDisplayMode;
  sizeMode: BannerSizeMode;
  bannerWidth?: number | null;
  bannerHeight?: number | null;
  aspectRatio?: string | null;
  widthPercent?: number | null;
  platform: BannerPlatform;
  priority: number;
  active: boolean;
  startDate?: string | null;
  endDate?: string | null;
  frequencyType: BannerFrequencyType;
  cooldownHours?: number | null;
  maxImpressionsPerUser?: number | null;
  delaySeconds?: number;
  dismissible: boolean;
  autoPlay?: boolean;
  slideIntervalSeconds?: number;
  slides?: BannerSlideDTO[];
  audienceMode: BannerAudienceMode;
  conditionMatchMode: BannerMatchMode;
  audienceRule?: BannerAudienceRuleDTO;
}

export interface BannerFilterOptionsDTO {
  customerGroups: { id: number; label: string; extra?: string }[];
  provinces: string[];
  rankLevels: string[];
  agencies: { id: number; label: string; extra?: string }[];
  users: { id: number; label: string; extra?: string }[];
}

export interface AudiencePreviewRequest {
  placementType: BannerPlacementType;
  audienceMode: BannerAudienceMode;
  conditionMatchMode: BannerMatchMode;
  audienceRule?: BannerAudienceRuleDTO;
}

export interface AudiencePreviewResponse {
  matchedAgencies: number;
  matchedUsers: number;
  totalMatched: number;
  includesGuests: boolean;
  samples: { type: string; id: number; name: string; detail: string }[];
}

export const bannerApi = {
  getAll: (params?: { placementType?: BannerPlacementType; active?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.placementType) query.set('placementType', params.placementType);
    if (params?.active !== undefined) query.set('active', String(params.active));
    const qs = query.toString();
    return fetchJSON<BannerDTO[]>(`/api/admin/banners${qs ? `?${qs}` : ''}`);
  },

  getById: (id: number) => fetchJSON<BannerDTO>(`/api/admin/banners/${id}`),

  getFilterOptions: () => fetchJSON<BannerFilterOptionsDTO>('/api/admin/banners/filter-options'),

  create: (data: BannerRequest) =>
    fetchJSON<BannerDTO>('/api/admin/banners', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: BannerRequest) =>
    fetchJSON<BannerDTO>(`/api/admin/banners/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggleActive: (id: number) =>
    fetchJSON<BannerDTO>(`/api/admin/banners/${id}/toggle`, {
      method: 'PATCH',
    }),

  delete: (id: number) =>
    fetchJSON<{ message: string }>(`/api/admin/banners/${id}`, {
      method: 'DELETE',
    }),

  previewAudience: (data: AudiencePreviewRequest) =>
    fetchJSON<AudiencePreviewResponse>('/api/admin/banners/preview-audience', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

