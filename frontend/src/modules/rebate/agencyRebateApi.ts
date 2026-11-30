function authHeader(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const ADMIN_BASE = '/api/admin/agency-rebates';
const AGENCY_BASE = '/api/agency/rebates';

export type RebateTargetMetric = 'REVENUE' | 'QUANTITY';
export type RebateCalculationMethod = 'HIGHEST_TIER_FULL' | 'PROGRESSIVE_TIER';
export type RebateType = 'PERCENTAGE' | 'FIXED_PER_UNIT';
export type RebateProgramStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'SETTLING' | 'COMPLETED' | 'CANCELLED';
export type RebateParticipantStatus = 'IN_PROGRESS' | 'FINALIZED' | 'PARTIALLY_PAID' | 'PAID';
export type RebatePaymentMethod = 'DEBT_DEDUCTION' | 'BANK_TRANSFER' | 'CASH';
export type RebateExclusionType = 'PRODUCT' | 'CATEGORY' | 'BRAND';

export interface RebateTierDTO {
  id?: number;
  tierIndex: number;
  minThreshold: number;
  maxThreshold?: number | null;
  rewardRate: number;
  bonusFixedAmount?: number | null;
  tierLabel?: string;
}

export interface RebateAudienceFilterDTO {
  id?: number;
  agencyTypes?: string; // 'ALL' or 'WHOLESALE,RETAIL'
  rankLevels?: string;  // 'ALL' or 'BRONZE,SILVER,GOLD,PLATINUM,DIAMOND'
  provinces?: string;   // 'ALL' or comma-separated names
  specificAgencyIds?: string;
  excludedAgencyIds?: string;
}

export interface RebateProductExclusionDTO {
  id?: number;
  exclusionType: RebateExclusionType;
  targetId?: number;
  targetName?: string;
  reason?: string;
}

export interface AgencyRebateProgramDTO {
  id?: number;
  code?: string;
  name: string;
  description?: string;
  startDate: string;
  endDate: string;
  targetMetric: RebateTargetMetric;
  calculationMethod: RebateCalculationMethod;
  rebateType: RebateType;
  status: RebateProgramStatus;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  tiers: RebateTierDTO[];
  audienceFilter?: RebateAudienceFilterDTO;
  exclusions?: RebateProductExclusionDTO[];
  participantCount?: number;
}

export interface RebateParticipantSummaryDTO {
  id: number;
  programId: number;
  programCode: string;
  programName: string;
  agencyId: number;
  agencyName: string;
  agencyCode: string;
  agencyPhone: string;
  province?: string;
  rankLevel?: string;
  eligibleRevenue: number;
  eligibleQuantity: number;
  orderCount: number;
  currentTierId?: number;
  currentTierLabel?: string;
  currentRebateRate: number;
  estimatedRebateAmount: number;
  finalApprovedAmount?: number;
  paidAmount: number;
  remainingPayoutAmount: number;
  status: RebateParticipantStatus;
  updatedAt?: string;
}

export interface RebateLedgerEntryDTO {
  id: number;
  orderId?: number;
  orderCode?: string;
  entryDate: string;
  transactionType: 'ORDER' | 'RETURN' | 'ADJUSTMENT';
  orderGrossAmount: number;
  eligibleAmount: number;
  eligibleQuantity: number;
  excludedAmount: number;
  excludedItemsDetail?: string;
  buyerCode?: string;
  buyerName?: string;
  note?: string;
}

export interface RebatePaymentItemDTO {
  id: number;
  paymentMethod: RebatePaymentMethod;
  amount: number;
  debtTransactionId?: number;
  paymentReference?: string;
  note?: string;
  approvedBy?: string;
  approvedAt?: string;
  status?: string;
}

export interface RebateParticipantDetailDTO {
  summary: RebateParticipantSummaryDTO;
  ledger: RebateLedgerEntryDTO[];
  payments: RebatePaymentItemDTO[];
}

export interface RebateSyncResultDTO {
  scannedOrders: number;
  syncedOrders: number;
  skippedOrders: number;
}

export interface RebatePayoutRequestDTO {
  participantId: number;
  amount?: number;
  paymentMethod: RebatePaymentMethod;
  paymentReference?: string;
  note?: string;
}

export const agencyRebateApi = {
  // Admin Endpoints
  getAllPrograms: async (): Promise<AgencyRebateProgramDTO[]> => {
    const res = await fetch(ADMIN_BASE, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải danh sách chương trình chiết khấu');
    return res.json();
  },

  getProgramById: async (id: number): Promise<AgencyRebateProgramDTO> => {
    const res = await fetch(`${ADMIN_BASE}/${id}`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải chi tiết chương trình');
    return res.json();
  },

  createProgram: async (data: AgencyRebateProgramDTO): Promise<AgencyRebateProgramDTO> => {
    const res = await fetch(ADMIN_BASE, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể tạo mới chương trình chiết khấu');
    }
    return res.json();
  },

  updateProgram: async (id: number, data: AgencyRebateProgramDTO): Promise<AgencyRebateProgramDTO> => {
    const res = await fetch(`${ADMIN_BASE}/${id}`, {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể cập nhật chương trình chiết khấu');
    }
    return res.json();
  },

  deleteProgram: async (id: number): Promise<void> => {
    const res = await fetch(`${ADMIN_BASE}/${id}`, {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) throw new Error('Không thể xóa chương trình chiết khấu');
  },

  getParticipants: async (programId: number): Promise<RebateParticipantSummaryDTO[]> => {
    const res = await fetch(`${ADMIN_BASE}/${programId}/participants`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải danh sách đại lý tham gia');
    return res.json();
  },

  getParticipantDetail: async (participantId: number): Promise<RebateParticipantDetailDTO> => {
    const res = await fetch(`${ADMIN_BASE}/participants/${participantId}`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải chi tiết lịch sử doanh số của đại lý');
    return res.json();
  },

  syncOrders: async (programId: number): Promise<RebateSyncResultDTO> => {
    const res = await fetch(`${ADMIN_BASE}/${programId}/sync-orders`, {
      method: 'POST',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể đồng bộ đơn hàng cho chương trình');
    }
    return res.json();
  },

  processPayout: async (request: RebatePayoutRequestDTO): Promise<any> => {
    const res = await fetch(`${ADMIN_BASE}/payout`, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Chi trả / cấn trừ công nợ thất bại');
    }
    return res.json();
  },

  // Agency Portal Endpoints
  getMyRebates: async (agencyId?: number): Promise<RebateParticipantSummaryDTO[]> => {
    const url = agencyId ? `${AGENCY_BASE}/my?agencyId=${agencyId}` : `${AGENCY_BASE}/my`;
    const res = await fetch(url, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải thông tin chiết khấu của đại lý');
    return res.json();
  },

  getMyRebateLedger: async (participantId: number): Promise<RebateParticipantDetailDTO> => {
    const res = await fetch(`${AGENCY_BASE}/my/${participantId}/ledger`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải bảng chi tiết đơn hàng của đại lý');
    return res.json();
  },
};
