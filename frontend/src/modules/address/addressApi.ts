import { fetchJSON } from "@/lib/fetcher";

export interface AddressConvertRequest {
  address: string;
  direction?: 'LEGACY_TO_CURRENT' | 'CURRENT_TO_LEGACY';
}

export interface AddressConvertResponse {
  originalAddress: string;
  convertedAddress: string | null;
  success: boolean;
  message: string;
  targetProvince: string | null;
  targetDistrict: string | null;
  targetWard: string | null;
  targetProvinceCode: number | null;
  targetDistrictCode: number | null;
  targetWardCode: number | null;
  originalProvince: string | null;
  originalDistrict: string | null;
  originalWard: string | null;
  originalProvinceCode: number | null;
  originalDistrictCode: number | null;
  originalWardCode: number | null;
  candidateLegacyWards?: CandidateLegacyWard[];
  candidateCurrentWards?: CurrentRegionDTO[];
}

export interface CandidateLegacyWard {
  code: number;
  name: string;
  districtCode: number | null;
  districtName: string;
  provinceCode: number | null;
  provinceName: string;
}

export interface AddressSearchResponse {
  type: 'PROVINCE' | 'DISTRICT' | 'WARD';
  name: string;
  code: number;
  fullName: string;
  parentName: string;
}

export interface AddressDTO {
  id: number;
  fullAddress: string;
  streetAddress: string | null;
  wardName: string | null;
  wardCode: number | null;
  districtName: string | null;
  districtCode: number | null;
  provinceName: string | null;
  provinceCode: number | null;
  legacyFullAddress?: string | null;
  legacyWardName?: string | null;
  legacyWardCode?: number | null;
  legacyDistrictName?: string | null;
  legacyDistrictCode?: number | null;
  legacyProvinceName?: string | null;
  legacyProvinceCode?: number | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface EntityAddressMappingRequest {
  entityType: 'CUSTOMER' | 'AGENCY';
  entityId: number;
  addressId?: number;
  fullAddress?: string;
  streetAddress?: string;
  wardName?: string;
  wardCode?: number;
  districtName?: string;
  districtCode?: number;
  provinceName?: string;
  provinceCode?: number;
  legacyFullAddress?: string;
  legacyWardName?: string;
  legacyWardCode?: number;
  legacyDistrictName?: string;
  legacyDistrictCode?: number;
  legacyProvinceName?: string;
  legacyProvinceCode?: number;
  latitude?: number;
  longitude?: number;
  addressType?: string;
  receiverName?: string;
  receiverPhone?: string;
  isDefault?: boolean;
}

export interface CurrentRegionDTO {
  id: number;
  code: number;
  name: string;
  codename?: string;
  divisionType?: string;
  nameSearch?: string;
}

export interface LegacyRegionDTO {
  id: number;
  code: number;
  name: string;
  codename?: string;
  divisionType?: string;
  nameSearch?: string;
  legacyCode?: string;
}

export interface SyncStatusDTO {
  running: boolean;
  status: string;
  totalRecords: number;
}

export interface SyncHistoryDTO {
  id: number;
  syncType: string;
  status: string;
  startedAt: string;
  completedAt?: string;
  totalRecords: number;
  errorMessage?: string;
  triggeredBy?: string;
}

export interface UnifiedSuggestionDTO {
  id?: number;
  fullAddress: string;
  streetAddress?: string | null;
  wardName?: string | null;
  wardCode?: number | null;
  districtName?: string | null;
  districtCode?: number | null;
  provinceName?: string | null;
  provinceCode?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  name?: string | null;
  source: 'address' | 'geojson';
  housenumber?: string | null;
  street?: string | null;
  subdistrict?: string | null;
  district?: string | null;
  structuredAddress?: string | null;
}

export interface LegacyMappingDTO {
  legacyWardCode: number;
  legacyWardName: string;
  currentWardCode: number | null;
  currentWardName: string | null;
  districtName: string;
  provinceName: string;
}

export interface ProvinceMappingDTO {
  id: number;
  legacyProvinceCode: number;
  legacyProvinceName: string;
  legacyDivisionType: string;
  currentProvinceCode: number;
  currentProvinceName: string;
  currentDivisionType: string;
  createdAt: string;
}

// --- OSM Sync Types ---

export interface OsmProvinceStatusDTO {
  provinceCode: number;
  provinceName: string;
  status: 'NOT_SYNCED' | 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED';
  totalElements?: number;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface OsmAddressDTO {
  osmId: string;
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  housenumber?: string;
  street?: string;
  ward?: string;
  district?: string;
  city?: string;
}

export interface PaginatedAddressesDTO {
  elements: OsmAddressDTO[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface WardMappingDTO {
  id: number;
  legacyWardCode: number;
  legacyWardName: string;
  legacyDivisionType: string;
  currentWardCode: number;
  currentWardName: string;
  currentDivisionType: string;
  currentProvinceName: string;
  currentProvinceCode: number;
  createdAt: string;
}

export const addressApi = {
  convert: (params: { address: string; direction?: string }) => {
    const qs = new URLSearchParams({ address: params.address });
    if (params.direction) qs.set('direction', params.direction);
    return fetchJSON<AddressConvertResponse>(`/api/address/convert?${qs}`);
  },

  search: (q: string) => {
    return fetchJSON<AddressSearchResponse[]>(`/api/address/search?q=${encodeURIComponent(q)}`);
  },

  autocomplete: (q: string, provinceCode?: number) => {
    let url = `/api/address/autocomplete?q=${encodeURIComponent(q)}`;
    if (provinceCode) url += `&provinceCode=${provinceCode}`;
    return fetchJSON<AddressSearchResponse[]>(url);
  },

  getCurrentProvinces: () => {
    return fetchJSON<CurrentRegionDTO[]>('/api/address/current/provinces');
  },

  getCurrentWards: (provinceCode: number) => {
    return fetchJSON<CurrentRegionDTO[]>(`/api/address/current/wards?provinceCode=${provinceCode}`);
  },

  getLegacyProvinces: () => {
    return fetchJSON<LegacyRegionDTO[]>('/api/address/legacy/provinces');
  },

  getLegacyDistricts: (provinceCode: number) => {
    return fetchJSON<LegacyRegionDTO[]>(`/api/address/legacy/districts?provinceCode=${provinceCode}`);
  },

  getLegacyWards: (districtCode: number) => {
    return fetchJSON<LegacyRegionDTO[]>(`/api/address/legacy/wards?districtCode=${districtCode}`);
  },

  // --- Master Address APIs ---

  suggestAll: (q: string, limit?: number) => {
    const qs = new URLSearchParams({ q });
    if (limit) qs.set('limit', String(limit));
    return fetchJSON<UnifiedSuggestionDTO[]>(`/api/address/suggest-all?${qs}`);
  },

  suggestAddresses: (q?: string, provinceCode?: number, wardCode?: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (provinceCode) qs.set('provinceCode', String(provinceCode));
    if (wardCode) qs.set('wardCode', String(wardCode));
    return fetchJSON<AddressDTO[]>(`/api/address/suggestions?${qs}`);
  },

  saveAddress: (dto: AddressDTO) => {
    return fetchJSON<AddressDTO>('/api/address/save', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  mapAddressToEntity: (request: EntityAddressMappingRequest) => {
    return fetchJSON<AddressDTO>('/api/address/map-to-entity', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getCustomerAddresses: (customerId: number) => {
    return fetchJSON<AddressDTO[]>(`/api/address/customer/${customerId}`);
  },

  getAgencyAddresses: (agencyId: number) => {
    return fetchJSON<AddressDTO[]>(`/api/address/agency/${agencyId}`);
  },

  getGeoJsonStatus: () => {
    return fetchJSON<{ loaded: boolean; featureCount: number; resolvedPath: string; configuredPath: string; userDir: string; loadError: string }>('/api/address/geojson-status');
  },

  // --- Admin/Sync APIs ---

  triggerSync: () => {
    return fetchJSON<{ status: string; message: string }>('/api/admin/address/sync', { method: 'POST' });
  },

  getSyncStatus: () => {
    return fetchJSON<SyncStatusDTO>('/api/admin/address/sync/status');
  },

  getSyncHistory: () => {
    return fetchJSON<SyncHistoryDTO[]>('/api/admin/address/sync/history');
  },

  getUnmappedLegacyWards: (provinceCode?: number) => {
    let url = '/api/admin/address/unmapped-legacy-wards';
    if (provinceCode) url += `?provinceCode=${provinceCode}`;
    return fetchJSON<LegacyMappingDTO[]>(url);
  },

  suggestCurrentWards: (legacyWardCode: number, provinceCode?: number) => {
    let url = `/api/admin/address/suggest-current-wards?legacyWardCode=${legacyWardCode}`;
    if (provinceCode) url += `&provinceCode=${provinceCode}`;
    return fetchJSON<CurrentRegionDTO[]>(url);
  },

  createWardMapping: (legacyWardCode: number, currentWardCode: number) => {
    return fetchJSON<{ status: string; message: string }>('/api/admin/address/map-ward', {
      method: 'POST',
      body: JSON.stringify({ legacyWardCode, currentWardCode }),
    });
  },

  // --- Province Mapping CRUD ---

  getProvinceMappings: () => {
    return fetchJSON<ProvinceMappingDTO[]>('/api/admin/address/province-mappings');
  },

  createProvinceMapping: (legacyProvinceCode: number, currentProvinceCode: number) => {
    return fetchJSON<{ status: string; message: string; data: ProvinceMappingDTO }>('/api/admin/address/province-mappings', {
      method: 'POST',
      body: JSON.stringify({ legacyProvinceCode, currentProvinceCode }),
    });
  },

  deleteProvinceMapping: (id: number) => {
    return fetchJSON<{ status: string; message: string }>(`/api/admin/address/province-mappings/${id}`, {
      method: 'DELETE',
    });
  },

  // --- Ward Mapping CRUD ---

  getWardMappings: () => {
    return fetchJSON<WardMappingDTO[]>('/api/admin/address/ward-mappings');
  },

  deleteWardMapping: (id: number) => {
    return fetchJSON<{ status: string; message: string }>(`/api/admin/address/ward-mappings/${id}`, {
      method: 'DELETE',
    });
  },

  // --- OSM Sync ---

  startOsmSync: (params?: { provinceCodes?: number[] }) => {
    return fetchJSON<{ status: string; taskCount: number }>('/api/admin/address/osm/sync', {
      method: 'POST',
      body: params ? JSON.stringify(params) : undefined,
    });
  },

  getOsmSyncStatus: () => {
    return fetchJSON<OsmProvinceStatusDTO[]>('/api/admin/address/osm/status');
  },

  getOsmAddresses: (provinceCode: number, page: number, size: number) => {
    return fetchJSON<PaginatedAddressesDTO>(
      `/api/admin/address/osm/addresses?provinceCode=${provinceCode}&page=${page}&size=${size}`
    );
  },
};
