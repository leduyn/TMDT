import { fetchJSON } from '@/lib/fetcher';

export type VisibilityAction = 'SHOW' | 'HIDE';
export type VisibilityChannel = 'ALL' | 'WEB' | 'APP';
export type VisibilityScopeType = 'ALL' | 'CATEGORY' | 'PRODUCT';
export type VisibilityTargetType = 'PRODUCT' | 'CATEGORY';
export type VisibilityScheduleStatus = 'PENDING' | 'EXECUTED' | 'CANCELLED';

export interface IdNameDTO {
  id: number;
  code?: string;
  name: string;
}

export interface ProductVisibilityRuleDTO {
  id: number;
  name: string;
  description?: string;
  action: VisibilityAction;
  channel: VisibilityChannel;
  scopeType: VisibilityScopeType;
  active: boolean;
  startDate?: string;
  endDate?: string;

  customerChannels: string[];
  rankLevels: string[];
  customerGroupIds: number[];
  businessRegionIds: number[];
  legacyProvinceCodes: string[];
  currentProvinceCodes: string[];

  productIds: number[];
  categoryIds: number[];
  includedAgencyIds: number[];
  includedCustomerIds: number[];

  products: IdNameDTO[];
  categories: IdNameDTO[];
  agencies: IdNameDTO[];
  customers: IdNameDTO[];

  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductVisibilityRuleRequest {
  name: string;
  description?: string;
  action: VisibilityAction;
  channel: VisibilityChannel;
  scopeType: VisibilityScopeType;
  active: boolean;
  startDate?: string | null;
  endDate?: string | null;

  customerChannels?: string[];
  rankLevels?: string[];
  customerGroupIds?: number[];
  businessRegionIds?: number[];
  legacyProvinceCodes?: string[];
  currentProvinceCodes?: string[];

  productIds?: number[];
  categoryIds?: number[];
  includedAgencyIds?: number[];
  includedCustomerIds?: number[];
}

export interface VisibilitySimulationRequest {
  productId: number;
  agencyId?: number | null;
  customerId?: number | null;
  channel?: VisibilityChannel;
  customerChannel?: string;
  rankLevel?: string;
  businessRegionId?: number | null;
  legacyProvinceCode?: string;
  currentProvinceCode?: string;
}

export interface MatchedRuleTrace {
  ruleId: number;
  ruleName: string;
  action: VisibilityAction;
  directPriority: number;
  priority1Score?: number;
  priority2Score?: number;
  priorityLabel?: string;
  scopeRank: number;
  matchedConditionCount: number;
  effectiveStart?: string;
  winner: boolean;
  reason: string;
}

export interface VisibilitySimulationResponse {
  productId: number;
  productName: string;
  visible: boolean;
  decisionSource: 'RULE' | 'DEFAULT_PRODUCT';
  winningRuleId?: number;
  winningRuleName?: string;
  winningAction?: VisibilityAction;
  resolvedContextSummary: string;
  matchedRules: MatchedRuleTrace[];
}

export interface ProvinceOptionDTO {
  id: number;
  code: number;
  name: string;
}

export interface VisibilityProfileItemDTO {
  id: number;
  targetType: VisibilityTargetType;
  targetId: number;
  targetCode?: string;
  targetName: string;
  action: VisibilityAction;
  effectiveAt?: string;
  lastScheduleId?: number;
}

export interface VisibilityProfileDTO {
  id: number;
  name: string;
  description?: string;
  channel: VisibilityChannel;
  active: boolean;
  customerChannels: string[];
  rankLevels: string[];
  customerGroupIds: number[];
  businessRegionIds: number[];
  legacyProvinceCodes: string[];
  currentProvinceCodes: string[];
  includedAgencyIds: number[];
  includedCustomerIds: number[];
  agencies: IdNameDTO[];
  customers: IdNameDTO[];
  items: VisibilityProfileItemDTO[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VisibilityProfileRequest {
  name: string;
  description?: string;
  channel: VisibilityChannel;
  active: boolean;
  customerChannels?: string[];
  rankLevels?: string[];
  customerGroupIds?: number[];
  businessRegionIds?: number[];
  legacyProvinceCodes?: string[];
  currentProvinceCodes?: string[];
  includedAgencyIds?: number[];
  includedCustomerIds?: number[];
}

export interface VisibilityScheduleItemDTO {
  id: number;
  targetType: VisibilityTargetType;
  targetId: number;
  targetCode?: string;
  targetName: string;
  action: VisibilityAction;
  note?: string;
}

export interface VisibilityScheduleDTO {
  id: number;
  code: string;
  name: string;
  note?: string;
  profileId: number;
  profileName: string;
  scheduledAt: string;
  status: VisibilityScheduleStatus;
  executedAt?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  items: VisibilityScheduleItemDTO[];
}

export interface VisibilityScheduleItemRequest {
  targetType: VisibilityTargetType;
  targetId: number;
  action: VisibilityAction;
  note?: string;
}

export interface VisibilityScheduleRequest {
  name: string;
  note?: string;
  profileId: number;
  scheduledAt: string;
  executeImmediately?: boolean;
  items: VisibilityScheduleItemRequest[];
}

export const visibilityApi = {
  getAllRules: () =>
    fetchJSON<ProductVisibilityRuleDTO[]>('/api/admin/product-visibility-rules'),
  getRuleById: (id: number) =>
    fetchJSON<ProductVisibilityRuleDTO>(`/api/admin/product-visibility-rules/${id}`),
  createRule: (data: ProductVisibilityRuleRequest) =>
    fetchJSON<ProductVisibilityRuleDTO>('/api/admin/product-visibility-rules', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateRule: (id: number, data: ProductVisibilityRuleRequest) =>
    fetchJSON<ProductVisibilityRuleDTO>(`/api/admin/product-visibility-rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  toggleRule: (id: number) =>
    fetchJSON<ProductVisibilityRuleDTO>(`/api/admin/product-visibility-rules/${id}/toggle`, {
      method: 'PATCH',
    }),
  deleteRule: (id: number) =>
    fetchJSON<void>(`/api/admin/product-visibility-rules/${id}`, {
      method: 'DELETE',
    }),
  simulate: (data: VisibilitySimulationRequest) =>
    fetchJSON<VisibilitySimulationResponse>('/api/admin/product-visibility-rules/simulate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getLegacyProvinces: () =>
    fetchJSON<ProvinceOptionDTO[]>('/api/address/legacy/provinces'),
  getCurrentProvinces: () =>
    fetchJSON<ProvinceOptionDTO[]>('/api/address/current/provinces'),

  // Profiles (Thiết lập đối tượng)
  getAllProfiles: () =>
    fetchJSON<VisibilityProfileDTO[]>('/api/admin/visibility-profiles'),
  getProfileById: (id: number) =>
    fetchJSON<VisibilityProfileDTO>(`/api/admin/visibility-profiles/${id}`),
  createProfile: (data: VisibilityProfileRequest) =>
    fetchJSON<VisibilityProfileDTO>('/api/admin/visibility-profiles', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateProfile: (id: number, data: VisibilityProfileRequest) =>
    fetchJSON<VisibilityProfileDTO>(`/api/admin/visibility-profiles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  toggleProfile: (id: number) =>
    fetchJSON<VisibilityProfileDTO>(`/api/admin/visibility-profiles/${id}/toggle`, {
      method: 'PATCH',
    }),
  deleteProfile: (id: number) =>
    fetchJSON<void>(`/api/admin/visibility-profiles/${id}`, {
      method: 'DELETE',
    }),
  removeProfileItem: (profileId: number, itemId: number) =>
    fetchJSON<void>(`/api/admin/visibility-profiles/${profileId}/items/${itemId}`, {
      method: 'DELETE',
    }),

  // Schedules (Phiếu hẹn giờ cập nhật)
  getAllSchedules: () =>
    fetchJSON<VisibilityScheduleDTO[]>('/api/admin/visibility-schedules'),
  createSchedule: (data: VisibilityScheduleRequest) =>
    fetchJSON<VisibilityScheduleDTO>('/api/admin/visibility-schedules', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateSchedule: (id: number, data: VisibilityScheduleRequest) =>
    fetchJSON<VisibilityScheduleDTO>(`/api/admin/visibility-schedules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  executeScheduleNow: (id: number) =>
    fetchJSON<VisibilityScheduleDTO>(`/api/admin/visibility-schedules/${id}/execute-now`, {
      method: 'POST',
    }),
  cancelSchedule: (id: number) =>
    fetchJSON<VisibilityScheduleDTO>(`/api/admin/visibility-schedules/${id}/cancel`, {
      method: 'POST',
    }),
};

