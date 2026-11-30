import { fetchJSON } from './client';

export interface UpgradeTerms {
  content: string;
  version: string;
}

export interface UpgradeRequestDTO {
  id: number;
  agencyId: number;
  agencyName?: string;
  agencyCode?: string;
  oldType: string;
  newType: string;
  direction?: 'UPGRADE' | 'DOWNGRADE' | string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | string;
  changedByName?: string;
  requestedByName?: string;
  reviewedByName?: string;
  reason?: string;
  requestReason?: string;
  rejectReason?: string;
  termsVersion?: number | string;
  debtSnapshot?: number;
  guaranteeSnapshot?: number;
  reviewedAt?: string;
  createdAt: string;
}

export interface AccountTypeImpactSummary {
  totalDebt: number;
  guaranteeBalance: number;
  estimatedOffsetAmount: number;
  remainingDebtAfterOffset: number;
  activeOrderCount: number;
  activeRebateProgramCount: number;
}

export interface UpgradeStatusResponse {
  type: 'RETAIL' | 'WHOLESALE' | string;
  upgradeStatus: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | string;
  pendingRequest?: UpgradeRequestDTO | null;
  lastRejectedRequest?: UpgradeRequestDTO | null;
  canRequest?: boolean;
  impactSummary?: AccountTypeImpactSummary;
  history: UpgradeRequestDTO[];
}

export interface TypeChangeSubmitPayload {
  targetType: 'WHOLESALE' | 'RETAIL';
  agreedToTerms: boolean;
  termsVersion: string;
  requestReason?: string;
}

export const upgradeApi = {
  getTerms: () => fetchJSON<UpgradeTerms>('/api/terms/customer-upgrade'),

  getDowngradeTerms: () => fetchJSON<UpgradeTerms>('/api/terms/customer-downgrade'),

  requestUpgrade: (agreedToTerms: boolean, termsVersion: string, requestReason?: string) =>
    fetchJSON<{ message: string; request?: UpgradeRequestDTO }>('/api/agencies/me/type-change-request', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'WHOLESALE',
        agreedToTerms,
        termsVersion,
        requestReason,
      }),
    }),

  requestTypeChange: (payload: TypeChangeSubmitPayload) =>
    fetchJSON<{ message: string; request?: UpgradeRequestDTO }>('/api/agencies/me/type-change-request', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  cancelRequest: (historyId: number) =>
    fetchJSON<{ message: string }>(`/api/agencies/me/type-change-request/${historyId}`, {
      method: 'DELETE',
    }),

  getUpgradeStatus: () =>
    fetchJSON<UpgradeStatusResponse>('/api/agencies/me/upgrade-status'),
};
