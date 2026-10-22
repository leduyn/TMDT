import { fetchJSON } from './client';
import type {
  TransporterRecommendationDTO,
  TransporterSearchResultDTO,
  PickupConfigDTO,
  OrderTransporterDTO,
  CurrentRegionDTO,
  TransporterQuickCreateRequest,
  TransporterQuickCreateResult,
} from '../types';

export const transporterApi = {
  getRecommendations: (customerId: number) =>
    fetchJSON<TransporterRecommendationDTO[]>(
      `/api/orders/transporter-recommendations?customerId=${customerId}`
    ),
  search: (params: {
    originProvinceCode?: number;
    originWardCode?: number;
    destProvinceCode?: number;
    destWardCode?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.originProvinceCode !== undefined) qs.set('originProvinceCode', String(params.originProvinceCode));
    if (params.originWardCode !== undefined) qs.set('originWardCode', String(params.originWardCode));
    if (params.destProvinceCode !== undefined) qs.set('destProvinceCode', String(params.destProvinceCode));
    if (params.destWardCode !== undefined) qs.set('destWardCode', String(params.destWardCode));
    return fetchJSON<TransporterSearchResultDTO[]>(`/api/transporters/search?${qs}`);
  },
  getPickupConfig: () => fetchJSON<PickupConfigDTO>('/api/transporters/pickup-config'),
  quickCreate: (data: TransporterQuickCreateRequest) =>
    fetchJSON<TransporterQuickCreateResult>('/api/transporters/quick-create', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getOrderTransporter: (orderId: number) =>
    fetchJSON<OrderTransporterDTO>(`/api/orders/${orderId}/transporter`),
  updateOrderTransporterStatus: (orderId: number, data: { status?: string; notes?: string }) =>
    fetchJSON<OrderTransporterDTO>(`/api/orders/${orderId}/transporter-status`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const addressApi = {
  getCurrentProvinces: () => fetchJSON<CurrentRegionDTO[]>('/api/address/current/provinces'),
  getCurrentWards: (provinceCode: number) =>
    fetchJSON<CurrentRegionDTO[]>(`/api/address/current/wards?provinceCode=${provinceCode}`),
};