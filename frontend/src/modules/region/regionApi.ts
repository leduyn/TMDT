import { fetchJSON } from "@/lib/fetcher";

export interface BusinessRegionDTO {
  id: number;
  code: string;
  name: string;
  description?: string;
  active: boolean;
  wardIds: number[];
}

export interface BusinessRegionRequest {
  code: string;
  name: string;
  description?: string;
  active: boolean;
  wardIds: number[];
  provinceIds?: number[];
}

export interface WardDTO {
  id: number;
  code: number;
  name: string;
  codename?: string;
  divisionType?: string;
  shortCodename?: string;
  districtName?: string;
  regionId?: number;
  regionName?: string;
  provinceId?: number;
  provinceName?: string;
}

export interface ProvinceDTO {
  id: number;
  code: number;
  name: string;
  codename?: string;
  divisionType?: string;
  phoneCode?: number;
  wards: WardDTO[];
}

export interface AdminProvince {
  id: number;
  code: number;
  name: string;
  codename?: string;
  divisionType?: string;
  phoneCode?: number;
}

export interface AdminWard {
  id: number;
  code: number;
  name: string;
  codename?: string;
  divisionType?: string;
  shortCodename?: string;
  districtName?: string;
  province?: { id: number };
}

export const regionApi = {
  getAll: () => fetchJSON<BusinessRegionDTO[]>('/api/regions'),
  getById: (id: number) => fetchJSON<BusinessRegionDTO>(`/api/regions/${id}`),
  create: (data: BusinessRegionRequest) => fetchJSON<BusinessRegionDTO>('/api/regions', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  update: (id: number, data: BusinessRegionRequest) => fetchJSON<BusinessRegionDTO>(`/api/regions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  delete: (id: number) => fetchJSON<void>(`/api/regions/${id}`, {
    method: 'DELETE'
  }),
  getHierarchy: () => fetchJSON<ProvinceDTO[]>('/api/locations/hierarchy'),
  syncProvinces: (wait?: boolean) =>
    fetchJSON<{message: string}>('/api/admin/regions/sync-provinces' + (wait ? '?wait=true' : ''), { method: 'POST' }),
  syncWards: (wait?: boolean) =>
    fetchJSON<{message: string}>('/api/admin/regions/sync-wards' + (wait ? '?wait=true' : ''), { method: 'POST' }),
  syncDistricts: (wait?: boolean) =>
    fetchJSON<{message: string}>('/api/admin/regions/sync-districts' + (wait ? '?wait=true' : ''), { method: 'POST' }),

  // Admin CRUD for provinces / districts / wards
  getAdminProvinces: (search?: string) =>
    fetchJSON<AdminProvince[]>(`/api/admin/provinces${search ? '?search=' + encodeURIComponent(search) : ''}`),
  getAdminProvince: (id: number) => fetchJSON<AdminProvince>(`/api/admin/provinces/${id}`),
  updateAdminProvince: (id: number, data: Partial<AdminProvince>) =>
    fetchJSON<AdminProvince>(`/api/admin/provinces/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getDistricts: (provinceId: number) =>
    fetchJSON<string[]>(`/api/admin/districts?provinceId=${provinceId}`),
  getWardsByDistrict: (provinceId: number, districtName: string) =>
    fetchJSON<AdminWard[]>(`/api/admin/districts/wards?provinceId=${provinceId}&districtName=${encodeURIComponent(districtName)}`),
  renameDistrict: (oldName: string, newName: string) =>
    fetchJSON<{message: string}>('/api/admin/districts/rename', {
      method: 'PUT', body: JSON.stringify({ oldName, newName })
    }),
  updateAdminWard: (id: number, data: Partial<AdminWard>) =>
    fetchJSON<AdminWard>(`/api/admin/wards/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
};
