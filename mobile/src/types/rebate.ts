export type RebateTargetMetric = 'REVENUE' | 'QUANTITY';
export type RebateCalculationMethod = 'HIGHEST_TIER_FULL' | 'PROGRESSIVE_TIER';
export type RebateType = 'PERCENTAGE' | 'FIXED_PER_UNIT';
export type RebateParticipantStatus = 'IN_PROGRESS' | 'FINALIZED' | 'PARTIALLY_PAID' | 'PAID';
export type RebatePaymentMethod = 'DEBT_DEDUCTION' | 'BANK_TRANSFER' | 'CASH';

export interface RebateTierDTO {
  id?: number;
  tierIndex: number;
  minThreshold: number;
  maxThreshold?: number | null;
  rewardRate: number;
  bonusFixedAmount?: number | null;
  tierLabel?: string;
}

export interface RebateParticipantSummaryDTO {
  id: number;
  programId: number;
  programCode: string;
  programName: string;
  programStartDate?: string;
  programEndDate?: string;
  targetMetric?: RebateTargetMetric;
  calculationMethod?: RebateCalculationMethod;
  rebateType?: RebateType;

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

  nextTierLabel?: string;
  nextTierThreshold?: number;
  nextTierRate?: number;
  tiers?: RebateTierDTO[];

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
