import { fetchJSON } from './client';
import type {
  ActivationIncentiveDTO,
  ActivationParticipantDetailDTO,
} from '../types/activationIncentive';

export const activationIncentiveApi = {
  getMyIncentive: (agencyId?: number) => {
    const q = agencyId ? `?agencyId=${agencyId}` : '';
    return fetchJSON<ActivationIncentiveDTO>(`/api/app/activation-incentives/my-incentive${q}`);
  },

  getMyIncentiveLedger: (agencyId?: number) => {
    const q = agencyId ? `?agencyId=${agencyId}` : '';
    return fetchJSON<ActivationParticipantDetailDTO>(
      `/api/app/activation-incentives/my-incentive/ledger${q}`
    );
  },
};
