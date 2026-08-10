import { fetchJSON } from "@/lib/fetcher";

export interface AgencyStaffDTO {
  id: number;
  agencyId: number;
  agencyName?: string;
  agencyCode?: string;
  agencyStatus?: string;
  fullName: string;
  phone: string;
  active: boolean;
  canCreateOrder: boolean;
  canViewPrices: boolean;
  canViewPromotions: boolean;
  createdAt?: string;
}

export interface CreateAgencyStaffRequest {
  agencyId?: number;
  fullName: string;
  phone: string;
  password: string;
  canCreateOrder: boolean;
  canViewPrices: boolean;
  canViewPromotions: boolean;
}

export interface UpdateAgencyStaffRequest {
  fullName: string;
  phone: string;
  password?: string;
  active?: boolean;
  canCreateOrder?: boolean;
  canViewPrices?: boolean;
  canViewPromotions?: boolean;
}

export const agencyStaffApi = {
  getAll: () => fetchJSON<AgencyStaffDTO[]>('/api/agency-staff'),
  getByAgency: (agencyId: number) =>
    fetchJSON<AgencyStaffDTO[]>(`/api/agency-staff/by-agency/${agencyId}`),
  getMe: () => fetchJSON<AgencyStaffDTO>('/api/agency-staff/me'),
  create: (data: CreateAgencyStaffRequest) =>
    fetchJSON<AgencyStaffDTO>('/api/agency-staff', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: UpdateAgencyStaffRequest) =>
    fetchJSON<AgencyStaffDTO>(`/api/agency-staff/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: number) =>
    fetchJSON<{ message: string }>(`/api/agency-staff/${id}`, {
      method: 'DELETE',
    }),
};
