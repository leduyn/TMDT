export interface BadgeDTO {
  id: string;
  name: string;
  description: string;
  icon: string;
  colorGradient: string;
  active: boolean;
  earned: boolean;
  earnedAt?: string | null;
}

export interface CertificateDTO {
  id: number;
  title: string;
  description: string;
  awardedAt: string;
}

export interface GamificationProfileDTO {
  customerId: number;
  customerName: string;
  pointsBalance: number;
  totalEarned: number;
  levelNumber: number;
  levelName: string;
  ranking?: number;
  totalOrders: number;
  totalRevenue: number;
  nextLevelName: string | null;
  nextLevelMinPoints: number;
  nextLevelMinOrders: number;
  nextLevelMinRevenue: number;
  earnedBadges: BadgeDTO[];
  titles: string[];
  certificates: CertificateDTO[];
}

export interface LeaderboardEntryDTO {
  ranking?: number;
  customerId: number;
  agencyName?: string;
  customerName?: string;
  pointsBalance?: number;
  totalEarned: number;
  levelName: string;
  levelNumber: number;
  badgesCount?: number;
  badges?: string[];
  titles: string[];
}

export interface PointTransactionDTO {
  id: number;
  points: number;
  transactionType: 'EARN' | 'REDEEM' | 'ADJUST' | 'EXPIRE';
  description: string;
  referenceId?: string | null;
  createdAt: string;
}

export interface EvaluatedRuleDTO {
  id: string;
  name: string;
  description: string;
  eventType: string;
  conditionSpel: string;
  rewardPoints: number;
  rewardBadgeId?: string | null;
  rewardTitle?: string | null;
  active: boolean;
  conditionMet: boolean;
  alreadyRewarded: boolean;
}
