import { fetchJSON } from './client';
import type { AgencyDebtDTO } from '../types';

export interface MobilePaymentReportRequest {
  orderId?: number;
  debtId?: number;
  amount: number;
  transferSyntax?: string;
  bankName?: string;
  bankAccountNumber?: string;
  note?: string;
}

export const debtApi = {
  getByAgency: (agencyId: number) =>
    fetchJSON<AgencyDebtDTO[]>(`/api/agency-debts/agency/${agencyId}`),
  getByCustomer: (customerId: number) =>
    fetchJSON<AgencyDebtDTO[]>(`/api/agency-debts/customer/${customerId}`),
  getAll: () => fetchJSON<AgencyDebtDTO[]>('/api/agency-debts'),
  pay: (debtId: number, amount: number) =>
    fetchJSON<AgencyDebtDTO>(`/api/agency-debts/${debtId}/pay?amount=${amount}`, {
      method: 'POST',
    }),
  reportMobilePayment: (data: MobilePaymentReportRequest) =>
    fetchJSON<any>('/api/credit/transactions/mobile-payment', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
