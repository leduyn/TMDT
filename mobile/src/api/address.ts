import { fetchJSON } from './client';
import type { CurrentRegionDTO } from '../types';

export const addressApi = {
  getCurrentProvinces: () => fetchJSON<CurrentRegionDTO[]>('/api/address/current/provinces'),
  getCurrentWards: (provinceCode: number) =>
    fetchJSON<CurrentRegionDTO[]>(`/api/address/current/wards?provinceCode=${provinceCode}`),
};
