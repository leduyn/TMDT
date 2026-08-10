import { fetchJSON } from './client';
import type { PromotionDTO } from '../types';

export const promotionApi = {
  getAll: () => fetchJSON<PromotionDTO[]>('/api/promotions'),
  getPlatform: () => fetchJSON<PromotionDTO[]>('/api/promotions/platform'),
  getByAgency: (agencyId: number) =>
    fetchJSON<PromotionDTO[]>(`/api/promotions/agency/${agencyId}`),
  getForAgencyAndPlatform: async (agencyId?: number) => {
    const [platform, agency] = await Promise.all([
      promotionApi.getPlatform().catch(() => [] as PromotionDTO[]),
      agencyId ? promotionApi.getByAgency(agencyId).catch(() => [] as PromotionDTO[]) : Promise.resolve([] as PromotionDTO[]),
    ]);
    const seen = new Set<number>();
    return [...platform, ...agency].filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  },
  validate: (code: string) =>
    fetchJSON<PromotionDTO>(`/api/promotions/validate?code=${encodeURIComponent(code)}`),
};
