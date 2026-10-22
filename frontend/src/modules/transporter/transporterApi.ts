import { fetchJSON } from "@/lib/fetcher";

export interface TransporterDTO {
  id: number;
  code: string;
  name: string;
  shortName?: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  note?: string;
  addressId?: number;
  provinceCode?: number;
  wardCode?: number;
  provinceName?: string;
  wardName?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
  updatedAt?: string;
  contacts?: TransporterContactDTO[];
  routes?: TransporterRouteDTO[];
  vehicles?: VehicleDTO[];
  drivers?: DriverDTO[];
  schedules?: ScheduleDTO[];
  trips?: TripDTO[];
}

export interface TransporterContactDTO {
  id: number;
  transporterId?: number;
  name: string;
  phone?: string;
  position?: string;
  isPrimary?: boolean;
}

export interface TransporterRouteDTO {
  id: number;
  transporterId?: number;
  routeName?: string;
  originAddressId?: number;
  originProvinceCode?: number;
  originProvinceName?: string;
  originWardCode?: number;
  originWardName?: string;
  destAddressId?: number;
  destProvinceCode?: number;
  destProvinceName?: string;
  destWardCode?: number;
  destWardName?: string;
  deliveryDays?: number;
  active?: boolean;
}

export interface VehicleDTO {
  id: number;
  transporterId?: number;
  plateNumber?: string;
  vehicleType?: string;
  capacity?: number;
  isActive?: boolean;
  routeId?: number;
  routeName?: string;
  driverId?: number;
  notes?: string;
}

export interface DriverDTO {
  id: number;
  transporterId?: number;
  name: string;
  phone?: string;
  licenseNumber?: string;
  routeId?: number;
  routeName?: string;
  isActive?: boolean;
}

export interface ScheduleDTO {
  id: number;
  routeId: number;
  daysOfWeek: number; // bitmask: T2=2, T3=4, T4=8, T5=16, T6=32, T7=64, CN=1
  pickupTime: string; // e.g., "08:00"
  dropoffTime: string; // e.g., "12:00"
  etaTime: string; // e.g., "00:00"
  active: boolean;
  createdAt?: string;
}

export interface TripDTO {
  id: number;
  scheduleId: number;
  date: string; // e.g., "2026-08-13"
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  actualPickupTime?: string;
  actualDropoffTime?: string;
  actualEtaTime?: string;
  vehicleId?: number;
  driverName?: string;
  driverPhone?: string;
  orderCount: number;
  createdAt?: string;
}

export interface OrderTransporterDTO {
  id: number;
  orderId?: number;
  transporterId?: number;
  transporterCode?: string;
  transporterName?: string;
  transporterPhone?: string;
  contactName?: string;
  contactPhone?: string;
  routeId?: number;
  routeName?: string;
  originProvinceName?: string;
  originWardName?: string;
  destProvinceName?: string;
  destWardName?: string;
  plateNumber?: string;
  driverName?: string;
  driverPhone?: string;
  status?: string;
  notes?: string;
  tripId?: number;
  tripScheduleDate?: string;
}

export interface TransporterRecommendationDTO {
  transporter: TransporterDTO;
  score: number;
  reasonCodes?: string[];
  usageCount?: number;
  completedCount?: number;
  lastUsedAt?: string;
  matchedTrip?: TripDTO;
}

export interface TransporterSearchResultDTO {
  transporter: TransporterDTO;
  routes: TransporterRouteDTO[];
  matchesDestinationWard: boolean;
}

export interface PickupConfigDTO {
  provinceCode?: number;
  wardCode?: number;
}

export interface TransporterUsageDTO {
  id: number;
  customerId?: number;
  customerName?: string;
  createdById?: number;
  usageCount?: number;
  completedCount?: number;
  lastUsedAt?: string;
}

export interface TransporterQuickCreateRequest {
  name: string;
  phone?: string;
  email?: string;
  contactPerson?: string;
  provinceCode?: number;
  provinceName?: string;
  wardCode?: number;
  wardName?: string;
  routeName?: string;
  originProvinceCode?: number;
  originProvinceName?: string;
  originWardCode?: number;
  originWardName?: string;
  destProvinceCode?: number;
  destProvinceName?: string;
  destWardCode?: number;
  destWardName?: string;
  deliveryDays?: number;
  contactName?: string;
  contactPhone?: string;
  contactPosition?: string;
  driverName?: string;
  driverPhone?: string;
  driverLicense?: string;
  plateNumber?: string;
  vehicleType?: string;
  capacity?: number;
}

export interface TransporterQuickCreateResult {
  transporter: TransporterDTO;
  route: TransporterRouteDTO;
}

export interface AgencyTransporterUsageDTO {
  transporters: AgencyTransporterSummary[];
}

export interface AgencyTransporterSummary {
  transporterId?: number;
  transporterName?: string;
  transporterCode?: string;
  transporterPhone?: string;
  usageCount?: number;
  lastUsedAt?: string;
  customers?: AgencyCustomerSummary[];
}

export interface AgencyCustomerSummary {
  customerId?: number;
  customerName?: string;
  taxCode?: string;
  usageCount?: number;
  lastUsedAt?: string;
}

export const transporterApi = {
  getAll: (search?: string) =>
    fetchJSON<TransporterDTO[]>(`/api/transporters${search ? '?search=' + encodeURIComponent(search) : ''}`),
  getById: (id: number) => fetchJSON<TransporterDTO>(`/api/transporters/${id}`),
  create: (data: Partial<TransporterDTO>) =>
    fetchJSON<TransporterDTO>('/api/transporters', { method: 'POST', body: JSON.stringify(data) }),
  quickCreate: (data: TransporterQuickCreateRequest) =>
    fetchJSON<TransporterQuickCreateResult>('/api/transporters/quick-create', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<TransporterDTO>) =>
    fetchJSON<TransporterDTO>(`/api/transporters/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => fetchJSON<void>(`/api/transporters/${id}`, { method: 'DELETE' }),
  getRoutes: (id: number) => fetchJSON<TransporterRouteDTO[]>(`/api/transporters/${id}/routes`),
  createRoute: (id: number, data: Partial<TransporterRouteDTO>) =>
    fetchJSON<TransporterRouteDTO>(`/api/transporters/${id}/routes`, { method: 'POST', body: JSON.stringify(data) }),
  updateRoute: (id: number, routeId: number, data: Partial<TransporterRouteDTO>) =>
    fetchJSON<TransporterRouteDTO>(`/api/transporters/${id}/routes/${routeId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRoute: (id: number, routeId: number) =>
    fetchJSON<void>(`/api/transporters/${id}/routes/${routeId}`, { method: 'DELETE' }),
  getContacts: (id: number) => fetchJSON<TransporterContactDTO[]>(`/api/transporters/${id}/contacts`),
  createContact: (id: number, data: Partial<TransporterContactDTO>) =>
    fetchJSON<TransporterContactDTO>(`/api/transporters/${id}/contacts`, { method: 'POST', body: JSON.stringify(data) }),
  updateContact: (id: number, contactId: number, data: Partial<TransporterContactDTO>) =>
    fetchJSON<TransporterContactDTO>(`/api/transporters/${id}/contacts/${contactId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteContact: (id: number, contactId: number) =>
    fetchJSON<void>(`/api/transporters/${id}/contacts/${contactId}`, { method: 'DELETE' }),
  getVehicles: (id: number) => fetchJSON<VehicleDTO[]>(`/api/transporters/${id}/vehicles`),
  createVehicle: (id: number, data: Partial<VehicleDTO>) =>
    fetchJSON<VehicleDTO>(`/api/transporters/${id}/vehicles`, { method: 'POST', body: JSON.stringify(data) }),
  updateVehicle: (id: number, vehicleId: number, data: Partial<VehicleDTO>) =>
    fetchJSON<VehicleDTO>(`/api/transporters/${id}/vehicles/${vehicleId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteVehicle: (id: number, vehicleId: number) =>
    fetchJSON<void>(`/api/transporters/${id}/vehicles/${vehicleId}`, { method: 'DELETE' }),
  getDrivers: (id: number) => fetchJSON<DriverDTO[]>(`/api/transporters/${id}/drivers`),
  createDriver: (id: number, data: Partial<DriverDTO>) =>
    fetchJSON<DriverDTO>(`/api/transporters/${id}/drivers`, { method: 'POST', body: JSON.stringify(data) }),
  updateDriver: (id: number, driverId: number, data: Partial<DriverDTO>) =>
    fetchJSON<DriverDTO>(`/api/transporters/${id}/drivers/${driverId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDriver: (id: number, driverId: number) =>
    fetchJSON<void>(`/api/transporters/${id}/drivers/${driverId}`, { method: 'DELETE' }),
  getHistory: (id: number) => fetchJSON<TransporterUsageDTO[]>(`/api/transporters/${id}/history`),
  getRecommendations: (customerId: number) =>
    fetchJSON<TransporterRecommendationDTO[]>(`/api/orders/transporter-recommendations?customerId=${customerId}`),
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
  updatePickupConfig: (dto: PickupConfigDTO) =>
    fetchJSON<PickupConfigDTO>('/api/transporters/pickup-config', { method: 'PUT', body: JSON.stringify(dto) }),

  // Schedules for a route
  getSchedules: (routeId: number) => fetchJSON<ScheduleDTO[]>(`/api/transporters/routes/${routeId}/schedules`),
  createSchedule: (routeId: number, data: Partial<ScheduleDTO>) =>
    fetchJSON<ScheduleDTO>(`/api/transporters/routes/${routeId}/schedules`, { method: 'POST', body: JSON.stringify(data) }),
  updateSchedule: (routeId: number, scheduleId: number, data: Partial<ScheduleDTO>) =>
    fetchJSON<ScheduleDTO>(`/api/transporters/routes/${routeId}/schedules/${scheduleId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSchedule: (routeId: number, scheduleId: number) =>
    fetchJSON<void>(`/api/transporters/routes/${routeId}/schedules/${scheduleId}`, { method: 'DELETE' }),

  // Trips for a schedule (optional date filter)
  getTrips: (scheduleId: number, date?: string) =>
    fetchJSON<TripDTO[]>(`/api/transporters/schedules/${scheduleId}/trips${date ? `?date=${date}` : ''}`),
  createTrip: (scheduleId: number, data: Partial<TripDTO>) =>
    fetchJSON<TripDTO>(`/api/transporters/schedules/${scheduleId}/trips`, { method: 'POST', body: JSON.stringify(data) }),
  updateTrip: (scheduleId: number, tripId: number, data: Partial<TripDTO>) =>
    fetchJSON<TripDTO>(`/api/transporters/schedules/${scheduleId}/trips/${tripId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrip: (scheduleId: number, tripId: number) =>
    fetchJSON<void>(`/api/transporters/schedules/${scheduleId}/trips/${tripId}`, { method: 'DELETE' }),

  // Available trips for a transporter on a given date (used by the picker / "chuyến gần nhất")
  getAvailableTrips: (transporterId: number, date: string) =>
    fetchJSON<TripDTO[]>(`/api/transporters/${transporterId}/available-trips?date=${date}`),

  // Transporters used by a customer (route, trip, vehicle, driver per usage)
  getCustomerUsage: (customerId: number) =>
    fetchJSON<OrderTransporterDTO[]>(`/api/transporters/customer/${customerId}/usage`),

  // Transporters and customers used by an agency
  getAgencyUsage: (agencyId: number) =>
    fetchJSON<AgencyTransporterUsageDTO>(`/api/transporters/agency/${agencyId}/usage`),

}
