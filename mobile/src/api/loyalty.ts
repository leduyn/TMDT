import { fetchJSON } from './client';
import type {
  GamificationProfileDTO,
  LeaderboardEntryDTO,
  PointTransactionDTO,
  BadgeDTO,
  EvaluatedRuleDTO,
} from '../types/loyalty';

export const loyaltyApi = {
  getProfile: (agencyId: number) =>
    fetchJSON<GamificationProfileDTO>(`/api/gamification/profile/${agencyId}`),

  getBalance: (agencyId: number) =>
    fetchJSON<{ customerId: number; pointsBalance: number; totalEarned: number }>(
      `/api/gamification/points/${agencyId}`
    ),

  getHistory: (agencyId: number, page: number = 0, size: number = 20) =>
    fetchJSON<{
      content: PointTransactionDTO[];
      totalElements: number;
      totalPages: number;
      number: number;
    }>(`/api/gamification/points/${agencyId}/history?page=${page}&size=${size}`),

  getAllBadges: (agencyId?: number) =>
    fetchJSON<BadgeDTO[]>(
      `/api/gamification/badges${agencyId ? `?customerId=${agencyId}` : ''}`
    ),

  getLeaderboard: (limit: number = 50) =>
    fetchJSON<LeaderboardEntryDTO[]>(`/api/gamification/leaderboard?limit=${limit}`),

  getEvaluatedRules: (agencyId: number) =>
    fetchJSON<EvaluatedRuleDTO[]>(`/api/gamification/rules/evaluated/${agencyId}`),
};
