import { fetchJSON } from "@/lib/fetcher";

export interface OverdueDebtInfo {
  id: number;
  orderId: number;
  customerId?: number;
  customerName?: string;
  principalAmount: number;
  interestAccrued: number;
  status: 'ACTIVE' | 'CLOSED';
  startDate: string;
  lastCalculatedAt?: string;
}

export interface LedgerEntry {
  id: number;
  type: 'DEBT' | 'PAYMENT' | 'INTEREST' | 'HOLD' | 'REFUND';
  amount: number;
  referenceId?: string;
  receiverType?: string;
  createdAt: string;
}

export interface AgencyDebtDTO {
  id: number;
  agencyId: number;
  customerId?: number;
  orderId?: number;
  agencyCode?: string;
  agencyName?: string;
  customerCode?: string;
  customerName?: string;
  customerLevel?: string;
  debtCode: string;
  debtType: string;
  jobCategory?: string;
  debtTermDays: number;
  value: number;
  paidValue: number;
  guaranteeOffsetValue?: number;
  guaranteeRestoredValue?: number;
  buyerDebtToCustomer?: number;
  agencyTypeSnapshot?: string;
  paymentDate?: string;
  recordingDate: string;
  dueDate: string;
  remainingToCollect: number;
  aCoin?: number;
}

export interface CustomerDebtInfo {
  customerId: number;
  customerName: string;
  totalDebt: number;
}

export interface DepositContractInfo {
  id: number;
  contractNumber: string;
  depositAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: string;
}

export interface CreditDetail {
  agencyId: number;
  creditLimit: number;
  totalDebt: number;
  guaranteeDebt: number;
  vtcAvailable: number;
  vtcHold: number;
  hmkd: number;
  pendingOrdersAmount?: number;
  totalDepositedAmount?: number;
  debtTermDays: number;
  updatedAt: string;
  overdueDebts: OverdueDebtInfo[];
  ledgerHistory: LedgerEntry[];
  customerDebts: CustomerDebtInfo[];
  depositContract?: DepositContractInfo | null;
}

export interface AgencyCreditSummary {
  agencyId: number;
  agencyName: string;
  agencyPhone?: string;
  agencyAddress?: string;
  creditLimit: number;
  totalDebt: number;
  vtcAvailable: number;
  vtcHold: number;
  hmkd: number;
  pendingOrdersAmount?: number;
  totalDepositedAmount?: number;
  debtTermDays: number;
  activeOverdueCount: number;
  updatedAt?: string;
  creditInitialized: boolean;
}

// ── V9 Credit Module Types ───────────────────────────────────────────────────

export type CreditSettingStatus = 'DRAFT' | 'PENDING_EFFECTIVE' | 'ACTIVE' | 'INACTIVE' | 'CANCELLED';

export interface CustomerCreditSettingDTO {
  id: number;
  agencyId: number;
  agencyCode?: string;
  agencyName?: string;
  creditLimit: number;
  debtTermDays: number;
  effectiveFrom: string;
  effectiveTo?: string;
  status: CreditSettingStatus;
  note?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerCreditSettingRequest {
  agencyId: number;
  agencyCode?: string;
  agencyName?: string;
  creditLimit: number;
  debtTermDays: number;
  effectiveFrom?: string;
  note?: string;
}

export type DebtTransactionType = 'PAYMENT' | 'ADJUSTMENT' | 'SURCHARGE';
export type DebtTypeCategory = 'ORDER_DEBT' | 'INCREASE_DEBT' | 'DECREASE_DEBT';
export type ImpactType = 'NONE' | 'INCREASE' | 'DECREASE';
export type TransactionStatus = 'DRAFT' | 'CONFIRMED' | 'REJECTED';

export interface DebtTransactionDTO {
  id: number;
  transactionCode: string;
  agencyId: number;
  customerId?: number;
  agencyCode?: string;
  agencyName?: string;
  customerCode?: string;
  customerName?: string;
  transactionType: DebtTransactionType;
  debtType: DebtTypeCategory;
  jobCategory: string;
  amount: number;
  affectsRevenue: ImpactType;
  affectsCashInflow: ImpactType;
  agencyTypeSnapshot: string;
  status: TransactionStatus;
  content?: string;
  rejectReason?: string;
  paymentSourceType?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankReferenceCode?: string;
  receiptAttachmentUrl?: string;
  allocationMode?: string;
  orderId?: number;
  targetDebtId?: number;
  isFromMobile?: boolean;
  confirmedAt?: string;
  confirmedBy?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DebtTransactionRequest {
  transactionCode?: string;
  agencyId: number;
  customerId?: number | null;
  transactionType?: DebtTransactionType;
  debtType?: DebtTypeCategory;
  jobCategory?: string;
  amount: number;
  affectsRevenue?: ImpactType;
  affectsCashInflow?: ImpactType;
  content?: string;
  paymentSourceType?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankReferenceCode?: string;
  receiptAttachmentUrl?: string;
  allocationMode?: string;
  specificDebtIds?: number[];
}

export interface DebtPaymentAllocationDTO {
  id: number;
  transactionId?: number;
  debtId: number;
  orderId?: number;
  paymentSourceType: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankReferenceCode?: string;
  receiptAttachmentUrl?: string;
  allocatedAmount: number;
  debtRemainingBefore: number;
  debtRemainingAfter: number;
  createdAt: string;
  createdBy?: string;
}

export interface FinancialAuditLedgerDTO {
  id: number;
  postingDate: string;
  periodMonth: string;
  agencyId: number;
  agencyCode?: string;
  agencyName?: string;
  customerId?: number;
  customerCode?: string;
  customerName?: string;
  refType: string;
  refId?: number;
  refCode?: string;
  jobCategory?: string;
  debtDelta: number;
  netRevenueDelta: number;
  cashInflowDelta: number;
  nonCashOffsetDelta: number;
  accumulatedDebtBalance: number;
  notes?: string;
  createdBy?: string;
  createdAt: string;
}

export interface ReconciliationSummaryDTO {
  netRevenue: number;
  cashInflow: number;
  nonCashOffset: number;
  debtChange: number;
  uncollectedGap: number;
}

export type GuaranteeTransactionType = 'INCREASE_TBL' | 'DECREASE_TBL';
export type GuaranteeJobCategory = 'DEPOSIT' | 'RESTORE' | 'ADJUST_DECREASE' | 'REFUND' | 'OFFSET';

export interface GuaranteeTransactionDTO {
  id: number;
  transactionCode: string;
  agencyId: number;
  customerId?: number;
  agencyCode?: string;
  agencyName?: string;
  customerCode?: string;
  customerName?: string;
  debtCode?: string;
  transactionType: GuaranteeTransactionType;
  jobCategory: GuaranteeJobCategory;
  amount: number;
  affectsCashInflow: ImpactType;
  content?: string;
  status: TransactionStatus;
  rejectReason?: string;
  confirmedAt?: string;
  confirmedBy?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GuaranteeTransactionRequest {
  transactionCode?: string;
  agencyId: number;
  customerId?: number | null;
  transactionType?: GuaranteeTransactionType;
  jobCategory?: GuaranteeJobCategory;
  amount: number;
  content?: string;
}

export interface RankingSettingDTO {
  id: number;
  appliedPeriodMonths: number;
  nextPeriodMonths: number;
  updatedAt: string;
}

export interface CustomerRankHistoryDTO {
  id: number;
  agencyId: number;
  agencyCode?: string;
  agencyName?: string;
  oldRank?: string;
  newRank: string;
  revenueEvaluated: number;
  source: 'REACH_REVENUE' | 'YEAR_END_RESET' | 'INITIAL' | 'TYPE_CHANGE';
  note?: string;
  changedAt: string;
}

export interface PendingOrderBreakdownItem {
  id: number;
  orderCode: string;
  status: string;
  amount: number;
  autoCancelAt?: string;
  createdAt?: string;
}

export interface OverdueDebtBreakdownItem {
  id: number;
  orderId?: number;
  orderCode?: string;
  debtCode?: string;
  amount: number;
  dueDate?: string;
  daysOverdue: number;
}

export interface GracePeriodDebtBreakdownItem {
  id: number;
  orderId?: number;
  orderCode?: string;
  debtCode?: string;
  amount: number;
  dueDate?: string;
  daysPastDue: number;
  remainingGraceDays: number;
}

export interface SettledDebtBreakdownItem {
  id: number;
  debtCode?: string;
  orderId?: number;
  orderCode?: string;
  jobCategory?: string;
  originalValue: number;
  paidValue: number;
  guaranteeOffsetValue: number;
  remainingToCollect: number;
  recordingDate?: string;
  paymentDate?: string;
  settlementType: string;
}

export interface CreditBreakdownDTO {
  agencyId: number;
  agencyName?: string;
  creditLimit: number;
  vtcAvailable: number;
  totalDebt: number;
  guaranteeDebt: number;
  pendingOrdersAmount: number;
  excessPayments: number;
  totalDepositedAmount: number;
  hmkd: number;
  pendingOrdersList: PendingOrderBreakdownItem[];
  overdueDebtsList: OverdueDebtBreakdownItem[];
  gracePeriodDebtsList: GracePeriodDebtBreakdownItem[];
  settledDebtsList?: SettledDebtBreakdownItem[];
  formulaExplanation: string;
}

export interface CreditPolicyConfigDTO {
  id?: number;
  policyCode: string;
  dailyOverdueInterestRate: number;
  gracePeriodDays: number;
  defaultDebtTermDays: number;
  pendingOrderHoldTimeoutHours: number;
  acoinConversionRate: number;
  notes?: string;
  updatedAt?: string;
}

// ── Legacy Credit APIs ────────────────────────────────────────────────────────

export const creditApi = {
  getHmkd: (agencyId: number) =>
    fetchJSON<{ agencyId: number; hmkd: number }>(`/api/credit/agents/${agencyId}/hmkd`),

  getDetail: (agencyId: number) =>
    fetchJSON<CreditDetail>(`/api/credit/agents/${agencyId}/detail`),

  getBreakdown: (agencyId: number) =>
    fetchJSON<CreditBreakdownDTO>(`/api/credit/agents/${agencyId}/breakdown`),

  getAllSummaries: () =>
    fetchJSON<AgencyCreditSummary[]>('/api/credit/admin/summaries'),

  updateTerms: (agencyId: number, data: { creditLimit?: number; debtTermDays?: number; initialVtc?: number }) =>
    fetchJSON<{ message: string }>(`/api/credit/agents/${agencyId}/terms`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateLimit: (agencyId: number, creditLimit: number) =>
    fetchJSON<{ message: string; creditLimit: number }>(`/api/credit/agents/${agencyId}/limit`, {
      method: 'PUT',
      body: JSON.stringify({ creditLimit }),
    }),

  depositVtc: (agencyId: number, amount: number, contractId?: number, notes?: string) =>
    fetchJSON<any>(`/api/credit/agents/${agencyId}/deposit`, {
      method: 'POST',
      body: JSON.stringify({ amount, contractId, notes }),
    }),
  recalculate: (agencyId: number) =>
    fetchJSON<{ message: string }>(`/api/credit/admin/recalculate/${agencyId}`, { method: 'POST' }),

  payDebt: (agentId: number, amount: number, orderId?: number) =>
    fetchJSON<{ message: string }>('/api/credit/payments', {
      method: 'POST',
      body: JSON.stringify({ agentId, amount, orderId }),
    }),

  triggerInterest: () =>
    fetchJSON<{ message: string }>('/api/credit/admin/trigger-interest', { method: 'POST' }),
  triggerOverdue: () =>
    fetchJSON<{ message: string }>('/api/credit/admin/trigger-overdue', { method: 'POST' }),

  getDepositContracts: (agencyId: number) =>
    fetchJSON<any[]>('/api/credit/deposit-contracts/agency/' + agencyId),

  getDepositContractDetail: (id: number) =>
    fetchJSON<any>('/api/credit/deposit-contracts/' + id),
};

export const agencyDebtApi = {
  getAll: () =>
    fetchJSON<AgencyDebtDTO[]>('/api/agency-debts'),
  getByAgencyId: (agencyId: number) =>
    fetchJSON<AgencyDebtDTO[]>(`/api/agency-debts/agency/${agencyId}`),
  getByCustomerId: (customerId: number) =>
    fetchJSON<AgencyDebtDTO[]>(`/api/agency-debts/customer/${customerId}`),
  getByOrderId: (orderId: number) =>
    fetchJSON<AgencyDebtDTO[]>(`/api/agency-debts/order/${orderId}`),
  payDebt: (debtId: number, amount: number) =>
    fetchJSON<AgencyDebtDTO>(`/api/agency-debts/${debtId}/pay?amount=${amount}`, {
      method: 'POST'
    }),
};

// ── V9 Dedicated Credit APIs ─────────────────────────────────────────────────

export const customerCreditSettingApi = {
  getAll: (agencyId?: number) =>
    fetchJSON<CustomerCreditSettingDTO[]>(`/api/credit/settings${agencyId ? `?agencyId=${agencyId}` : ''}`),

  createDraft: (data: CustomerCreditSettingRequest) =>
    fetchJSON<CustomerCreditSettingDTO>('/api/credit/settings/draft', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  importExcel: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return fetch('/api/credit/settings/import', {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    }).then(async res => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message || 'Lỗi import Excel');
      }
      return res.json() as Promise<CustomerCreditSettingDTO[]>;
    });
  },

  updateDraft: (id: number, data: CustomerCreditSettingRequest) =>
    fetchJSON<CustomerCreditSettingDTO>(`/api/credit/settings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  approve: (ids: number[]) =>
    fetchJSON<{ message: string; count: number }>('/api/credit/settings/approve', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),

  cancel: (ids: number[]) =>
    fetchJSON<{ message: string; count: number }>('/api/credit/settings/cancel', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),

  delete: (ids: number[]) =>
    fetchJSON<{ message: string; count: number }>('/api/credit/settings', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    }),
};

export const debtTransactionApi = {
  getAll: (agencyId?: number) =>
    fetchJSON<DebtTransactionDTO[]>(`/api/credit/transactions${agencyId ? `?agencyId=${agencyId}` : ''}`),

  createPayment: (data: DebtTransactionRequest) =>
    fetchJSON<DebtTransactionDTO>('/api/credit/transactions/payment', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createAdjustment: (data: DebtTransactionRequest) =>
    fetchJSON<DebtTransactionDTO>('/api/credit/transactions/adjustment', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createSurcharge: (data: DebtTransactionRequest) =>
    fetchJSON<DebtTransactionDTO>('/api/credit/transactions/surcharge', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  approve: (id: number) =>
    fetchJSON<DebtTransactionDTO>(`/api/credit/transactions/${id}/approve`, {
      method: 'POST',
    }),

  reject: (id: number, reason: string) =>
    fetchJSON<DebtTransactionDTO>(`/api/credit/transactions/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};

export const guaranteeDepositApi = {
  getAll: (agencyId?: number) =>
    fetchJSON<GuaranteeTransactionDTO[]>(`/api/credit/guarantees${agencyId ? `?agencyId=${agencyId}` : ''}`),

  createDeposit: (data: GuaranteeTransactionRequest) =>
    fetchJSON<GuaranteeTransactionDTO>('/api/credit/guarantees/deposit', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createReduction: (data: GuaranteeTransactionRequest) =>
    fetchJSON<GuaranteeTransactionDTO>('/api/credit/guarantees/reduction', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  approve: (id: number) =>
    fetchJSON<GuaranteeTransactionDTO>(`/api/credit/guarantees/${id}/approve`, {
      method: 'POST',
    }),

  reject: (id: number, reason: string) =>
    fetchJSON<GuaranteeTransactionDTO>(`/api/credit/guarantees/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};

export const customerRankingApi = {
  getSetting: () =>
    fetchJSON<RankingSettingDTO>('/api/credit/rankings/setting'),

  updateSetting: (nextPeriodMonths: number) =>
    fetchJSON<RankingSettingDTO>('/api/credit/rankings/setting', {
      method: 'PUT',
      body: JSON.stringify({ nextPeriodMonths }),
    }),

  getHistories: (agencyId?: number) =>
    fetchJSON<CustomerRankHistoryDTO[]>(`/api/credit/rankings/histories${agencyId ? `?agencyId=${agencyId}` : ''}`),

  evaluate: (isYearEnd: boolean = false) =>
    fetchJSON<{ message: string }>(`/api/credit/rankings/evaluate?isYearEnd=${isYearEnd}`, {
      method: 'POST',
    }),
};

export const creditPolicyApi = {
  getPolicy: () => fetchJSON<CreditPolicyConfigDTO>('/api/credit/policy'),
  updatePolicy: (data: Partial<CreditPolicyConfigDTO>) =>
    fetchJSON<CreditPolicyConfigDTO>('/api/credit/policy', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const reconciliationApi = {
  getSummary: (params?: { agencyId?: number; customerId?: number; from?: string; to?: string }) => {
    const q = new URLSearchParams();
    if (params?.agencyId) q.append('agencyId', String(params.agencyId));
    if (params?.customerId) q.append('customerId', String(params.customerId));
    if (params?.from) q.append('from', params.from);
    if (params?.to) q.append('to', params.to);
    return fetchJSON<ReconciliationSummaryDTO>(`/api/credit/reconciliation/summary?${q.toString()}`);
  },

  getLedger: (params?: { agencyId?: number; customerId?: number; from?: string; to?: string; page?: number; size?: number }) => {
    const q = new URLSearchParams();
    if (params?.agencyId) q.append('agencyId', String(params.agencyId));
    if (params?.customerId) q.append('customerId', String(params.customerId));
    if (params?.from) q.append('from', params.from);
    if (params?.to) q.append('to', params.to);
    if (params?.page != null) q.append('page', String(params.page));
    if (params?.size != null) q.append('size', String(params.size));
    return fetchJSON<{
      content: FinancialAuditLedgerDTO[];
      totalElements: number;
      totalPages: number;
      number: number;
      size: number;
    }>(`/api/credit/reconciliation/ledger?${q.toString()}`);
  },

  getThreeWay: (params?: { agencyId?: number; from?: string; to?: string }) => {
    const q = new URLSearchParams();
    if (params?.agencyId) q.append('agencyId', String(params.agencyId));
    if (params?.from) q.append('from', params.from);
    if (params?.to) q.append('to', params.to);
    return fetchJSON<any[]>(`/api/credit/reconciliation/three-way?${q.toString()}`);
  },

  getAllocations: (params?: { debtId?: number; transactionId?: number; agencyId?: number }) => {
    const q = new URLSearchParams();
    if (params?.debtId) q.append('debtId', String(params.debtId));
    if (params?.transactionId) q.append('transactionId', String(params.transactionId));
    if (params?.agencyId) q.append('agencyId', String(params.agencyId));
    return fetchJSON<DebtPaymentAllocationDTO[]>(`/api/credit/reconciliation/allocations?${q.toString()}`);
  },

  syncHistorical: () =>
    fetchJSON<{ status: string; syncedDebts?: number; syncedTransactions?: number; existingRecords?: number }>('/api/credit/reconciliation/sync-historical', {
      method: 'POST',
    }),
};
