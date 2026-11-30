export interface ActivationIncentiveDTO {
  hasIncentive: boolean;
  message?: string;
  participantId?: number;
  programId?: number;
  programCode?: string;
  programName?: string;
  evaluationDays?: number;
  minOrders?: number;
  rewardRate?: number;
  maxRewardAmount?: number;
  startDate?: string;
  endDate?: string;
  daysRemaining?: number;
  participatingOrders?: number;
  accumulatedRevenue?: number;
  estimatedReward?: number;
  eligibleReward?: number;
  validityStatus?: 'ACTIVE' | 'EXPIRED';
  processingStatus?: 'ACCUMULATING' | 'PENDING_PAYOUT' | 'PAID' | 'FAILED';
  payoutConfirmedBy?: number;
  payoutConfirmedAt?: string;
}

export interface ActivationLedgerItemDTO {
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

export interface ActivationParticipantDetailDTO {
  participant: any;
  ledgerEntries: ActivationLedgerItemDTO[];
}
