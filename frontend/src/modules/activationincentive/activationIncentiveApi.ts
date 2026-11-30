function authHeader(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const BASE = '/api/admin/activation-incentives';

export interface ProgramResponse {
  id: number;
  code: string;
  name: string;
  appDisplayName?: string;
  customerType: string;
  startDate: string;
  endDate: string;
  description?: string;
  evaluationDays: number;
  minOrders: number;
  rewardRate: number;
  maxRewardAmount?: number;
  status: 'DRAFT' | 'ACTIVATED' | 'RUNNING' | 'STOPPED' | 'CANCELLED';
  createdBy?: number;
  createdByName?: string;
  createdAt: string;
  updatedAt?: string;
  regionIds: number[];
  provinceNames: string[];
  excludedAgencyIds: number[];
}

export interface ProgramRequest {
  name: string;
  appDisplayName: string;
  customerType: string;
  startDate: string;
  endDate: string;
  description?: string;
  evaluationDays: number;
  minOrders: number;
  rewardRate: number;
  maxRewardAmount?: number;
  regionIds: number[];
  provinceNames: string[];
  excludedAgencyIds: number[];
  notes?: string;
}

export interface ProgramSummaryStats {
  totalParticipants: number;
  totalAchieved: number;
  totalOrders: number;
  totalAccumulatedRevenue: number;
  totalEstimatedReward: number;
  totalEligibleReward: number;
  totalPaidReward: number;
  totalPendingReward: number;
}

export interface ParticipantStats {
  id: number;
  agencyId: number;
  agencyCode: string;
  agencyName: string;
  agencyPhone: string;
  agencyProvince?: string;
  businessRegionName?: string;
  startDate: string;
  endDate: string;
  evaluationDays: number;
  minOrders: number;
  participatingOrders: number;
  accumulatedRevenue: number;
  rewardRate: number;
  maxRewardAmount?: number;
  estimatedReward: number;
  eligibleReward: number;
  validityStatus: 'ACTIVE' | 'EXPIRED';
  processingStatus: 'ACCUMULATING' | 'PENDING_PAYOUT' | 'PAID' | 'FAILED';
  payoutConfirmedAt?: string;
  payoutConfirmedByName?: string;
  createdAt: string;
}

export interface ParticipantDetail {
  participant: ParticipantStats;
  ledgerEntries: LedgerItem[];
}

export interface LedgerItem {
  id: number;
  entryDate: string;
  type: 'ORDER' | 'DEBT_INCREASE' | 'DEBT_DECREASE';
  typeLabel: string;
  orderId?: number;
  orderCode?: string;
  debtTransactionId?: number;
  debtCode?: string;
  amount: number;
  accumulatedRevenueSnapshot: number;
  buyerCode?: string;
  buyerName?: string;
  note?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export const activationIncentiveApi = {
  getAllPrograms: async (): Promise<ProgramResponse[]> => {
    const res = await fetch(BASE, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải danh sách chương trình ưu đãi kích hoạt');
    return res.json();
  },

  getProgramById: async (id: number): Promise<ProgramResponse> => {
    const res = await fetch(`${BASE}/${id}`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải chi tiết chương trình');
    return res.json();
  },

  createProgram: async (data: ProgramRequest): Promise<ProgramResponse> => {
    const res = await fetch(BASE, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể tạo mới chương trình');
    }
    return res.json();
  },

  updateProgram: async (id: number, data: ProgramRequest): Promise<ProgramResponse> => {
    const res = await fetch(`${BASE}/${id}`, {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể điều chỉnh chương trình');
    }
    return res.json();
  },

  activateProgram: async (id: number): Promise<ProgramResponse> => {
    const res = await fetch(`${BASE}/${id}/activate`, {
      method: 'PATCH',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể kích hoạt chương trình');
    }
    return res.json();
  },

  cancelProgram: async (id: number): Promise<ProgramResponse> => {
    const res = await fetch(`${BASE}/${id}/cancel`, {
      method: 'PATCH',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể hủy chương trình');
    }
    return res.json();
  },

  stopProgram: async (id: number): Promise<ProgramResponse> => {
    const res = await fetch(`${BASE}/${id}/stop`, {
      method: 'PATCH',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể dừng chương trình');
    }
    return res.json();
  },

  duplicateProgram: async (id: number): Promise<ProgramResponse> => {
    const res = await fetch(`${BASE}/${id}/duplicate`, {
      method: 'POST',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể nhân bản chương trình');
    }
    return res.json();
  },

  deleteProgram: async (id: number): Promise<void> => {
    const res = await fetch(`${BASE}/${id}`, {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể xóa chương trình');
    }
  },

  getProgramHistories: async (id: number): Promise<any[]> => {
    const res = await fetch(`${BASE}/${id}/histories`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải lịch sử điều chỉnh');
    return res.json();
  },

  getSummaryStats: async (id: number): Promise<ProgramSummaryStats> => {
    const res = await fetch(`${BASE}/${id}/stats`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải thống kê KPI');
    return res.json();
  },

  getParticipants: async (
    id: number,
    params?: {
      processingStatus?: string;
      validityStatus?: string;
      search?: string;
      page?: number;
      size?: number;
      sortBy?: string;
      direction?: string;
    }
  ): Promise<PageResponse<ParticipantStats>> => {
    const q = new URLSearchParams();
    if (params?.processingStatus) q.append('processingStatus', params.processingStatus);
    if (params?.validityStatus) q.append('validityStatus', params.validityStatus);
    if (params?.search) q.append('search', params.search);
    if (params?.page !== undefined) q.append('page', params.page.toString());
    if (params?.size !== undefined) q.append('size', params.size.toString());
    if (params?.sortBy) q.append('sortBy', params.sortBy);
    if (params?.direction) q.append('direction', params.direction);

    const res = await fetch(`${BASE}/${id}/participants?${q.toString()}`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải danh sách đại lý tham gia');
    return res.json();
  },

  getParticipantDetail: async (programId: number, participantId: number): Promise<ParticipantDetail> => {
    const res = await fetch(`${BASE}/${programId}/participants/${participantId}`, { headers: authHeader() });
    if (!res.ok) throw new Error('Không thể tải chi tiết tiến trình đại lý');
    return res.json();
  },

  confirmPayout: async (programId: number, participantIds: number[]): Promise<void> => {
    const res = await fetch(`${BASE}/${programId}/payout/confirm`, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantIds }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Không thể xác nhận chi ưu đãi');
    }
  },

  exportCsv: async (programId: number, params?: any): Promise<Blob> => {
    const q = new URLSearchParams();
    if (params?.processingStatus) q.append('processingStatus', params.processingStatus);
    if (params?.validityStatus) q.append('validityStatus', params.validityStatus);
    if (params?.search) q.append('search', params.search);

    const res = await fetch(`${BASE}/${programId}/payout/export?${q.toString()}`, {
      headers: authHeader(),
    });
    if (!res.ok) throw new Error('Không thể xuất file CSV');
    return res.blob();
  },
};
