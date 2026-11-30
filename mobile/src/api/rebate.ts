import { fetchJSON } from './client';
import type {
  RebateParticipantSummaryDTO,
  RebateParticipantDetailDTO,
} from '../types/rebate';

export const agencyRebateApi = {
  getMyRebates: (agencyId?: number) => {
    const q = agencyId ? `?agencyId=${agencyId}` : '';
    return fetchJSON<RebateParticipantSummaryDTO[]>(`/api/agency/rebates/my${q}`);
  },

  getMyRebateLedger: (participantId: number) => {
    return fetchJSON<RebateParticipantDetailDTO>(
      `/api/agency/rebates/my/${participantId}/ledger`
    );
  },
};
