import { fetchJSON } from "@/lib/fetcher";
import { OrderTransporterDTO } from "@/modules/transporter/transporterApi";

export interface OrderItemDTO {
  id: number;
  productId: number;
  productName: string;
  productImageUrl?: string;
  quantity: number;
  price: number;
  adjustedPrice?: number;
}

export type OrderStatusType =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PACKING'
  | 'DELIVERING'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'DELETED'
  | 'NEW'
  | 'PENDING'
  | 'PROCESSING'
  | 'SHIPPING'
  | 'COMPLETED'
  | 'PENDING_PAYMENT'
  | 'RETURNED';

export interface OrderDTO {
  id: number;
  orderCode?: string;
  customerId: number;
  customerCode?: string;
  customerName: string;
  customerStatus?: string;
  agencyId?: number;
  agencyName?: string;
  totalAmount: number;
  discountAmount: number;
  deliveryFee: number;
  status: OrderStatusType;
  orderType?: string;
  shippingAddress?: string;
  promotionCode?: string;
  pointsRedeemed?: number;
  orderDate: string;
  items: OrderItemDTO[];
  priceListId?: number;
  receiverType?: string;
  paymentMethod?: string;
  orderSource?: string;
  createdByName?: string;
  updatedDate?: string;
  desiredDeliveryDate?: string;
  transporter?: OrderTransporterDTO;
  warehouseId?: number;
  warehouseName?: string;
  debtTermDays?: number;

  // V10 Credit Alignment Fields
  blockingReasons?: string;
  primaryCase?: string;
  overdueAmountSnapshot?: number;
  overLimitAmountSnapshot?: number;
  debtTermDaysSnapshot?: number;
  isShippingFeeSupported?: boolean;
  shippingFee?: number;
  shippingRefundAmount?: number;
  shippingRefundPolicyId?: number;
  shippingRefundNote?: string;
  autoCancelAt?: string;
  appCancellableUntil?: string;

  buyerName?: string;
  buyerTaxCode?: string;
  buyerAddress?: string;
  buyerEmail?: string;
  invoiceName?: string;
  invoiceTaxCode?: string;
  invoiceAddress?: string;
  invoiceEmail?: string;

  deliveryAddressName?: string;
  deliveryContactName?: string;
  deliveryPhone?: string;
  deliveryType?: string;
  deliveryNote?: string;
  internalNote?: string;
  appNote?: string;
  cancelReason?: string;

  // Realtime Credit details
  currentAvailableLimit?: number;
  currentPeriodDebt?: number;
  currentOverdueAmount?: number;
  currentOverLimitAmount?: number;

  paymentNotified?: boolean;
  paymentNotifiedAmount?: number;
  paymentNotifiedAt?: string;
  paymentNoticeNote?: string;
}

export interface OrderRequest {
  agencyId?: number;
  customerId?: number;
  newCustomerInfo?: {
    name: string;
    phone: string;
    shippingAddress: string;
    invoiceName?: string;
    invoiceTaxCode?: string;
    invoiceAddress?: string;
    invoiceEmail?: string;
  };
  shippingAddress?: string;
  items: { productId: number; quantity: number }[];
  orderType?: 'DROPSHIP' | 'MARKETPLACE' | 'HEN_GIAO';
  promotionCode?: string;
  pointsToRedeem?: number;
  deliveryFee?: number;
  paymentMethod?: string;
  orderSource?: string;
  transporterId?: number;
  tripId?: number;
  warehouseId?: number;
  transporterRouteId?: number;
  vehicleId?: number;
  driverId?: number;

  // V10 Fields
  isShippingFeeSupported?: boolean;
  shippingFee?: number;
  shippingRefundAmount?: number;
  shippingRefundPolicyId?: number;
  shippingRefundNote?: string;

  buyerName?: string;
  buyerTaxCode?: string;
  buyerAddress?: string;
  buyerEmail?: string;
  invoiceName?: string;
  invoiceTaxCode?: string;
  invoiceAddress?: string;
  invoiceEmail?: string;

  deliveryAddressName?: string;
  deliveryContactName?: string;
  deliveryPhone?: string;
  deliveryType?: string;
  deliveryNote?: string;
  internalNote?: string;
  appNote?: string;
}

export interface OrderStatusHistoryDTO {
  id: number;
  orderId: number;
  fromStatus?: string;
  toStatus: string;
  changedByName?: string;
  note?: string;
  changedAt: string;
}

export interface OrderTimeoutConfig {
  newOrderApprovalMinutes: number;
  pendingOrderApprovalMinutes: number;
  reorderCancelMinutes: number;
}

export interface TransporterStatusUpdateRequest {
  status?: string;
  notes?: string;
}

export interface ShippingFeeSettingDTO {
  id: number;
  feeAmount: number;
  effectiveDate: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShippingRefundPolicyDTO {
  id: number;
  name: string;
  effectiveFrom: string;
  effectiveTo?: string;
  targetRank: string;
  appEnabled: boolean;
  minOrderValueApp: number;
  refundNoteApp?: string;
  cmsEnabled: boolean;
  minOrderValueCms: number;
  refundNoteCms?: string;
  status: 'DRAFT' | 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'CANCELLED';
  createdBy?: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShippingRefundPolicyHistoryDTO {
  id: number;
  policyId: number;
  action: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  updatedBy?: string;
  note?: string;
  status?: string;
  createdAt: string;
}

export const orderApi = {
  getAll: () => fetchJSON<OrderDTO[]>('/api/orders'),
  getMyOrders: () => fetchJSON<OrderDTO[]>('/api/orders/my-orders'),
  getByCustomerId: (customerId: number) => fetchJSON<OrderDTO[]>(`/api/orders/customer/${customerId}`),
  getByAgencyId: (agencyId: number) => fetchJSON<OrderDTO[]>(`/api/orders/agency/${agencyId}`),
  getById: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}`),
  getHistory: (id: number) => fetchJSON<OrderStatusHistoryDTO[]>(`/api/orders/${id}/history`),
  create: (data: OrderRequest) => fetchJSON<{ message: string }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  createByAgency: (data: OrderRequest) => fetchJSON<{ message: string }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  createByEmployee: async (data: OrderRequest) => {
    try {
      return await fetchJSON<{ message: string; orderId?: number; orderCode?: string }>('/api/orders/by-employee', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    } catch (e: any) {
      if (e?.message?.includes('not supported') || e?.status === 405) {
        return await fetchJSON<{ message: string; orderId?: number; orderCode?: string }>('/api/orders', {
          method: 'POST',
          body: JSON.stringify(data)
        });
      }
      throw e;
    }
  },
  confirmPayment: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}/confirm-payment`, {
    method: 'POST'
  }),
  updateStatus: (id: number, status: string, note?: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note })
  }),
  cancel: (id: number, reason: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason })
  }),
  reorder: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}/reorder`, {
    method: 'POST'
  }),
  getTimeoutConfig: () => fetchJSON<OrderTimeoutConfig>('/api/orders/timeout-config'),
  getOrderTimeoutConfig: () => fetchJSON<OrderTimeoutConfig>('/api/orders/timeout-config'),
  saveOrderTimeoutConfig: (data: OrderTimeoutConfig) => fetchJSON<OrderTimeoutConfig>('/api/orders/timeout-config', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  updateTransporterStatus: (id: number, data: TransporterStatusUpdateRequest) => 
    fetchJSON<OrderDTO>(`/api/orders/${id}/transporter-status`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  // V10 Action Endpoints
  confirmDraft: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}/confirm-draft`, { method: 'POST' }),
  requestApproval: (id: number, note?: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/request-approval`, {
    method: 'POST',
    body: JSON.stringify({ note })
  }),
  approve: (id: number, note?: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({ note })
  }),
  reject: (id: number, reason?: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ note: reason })
  }),
  confirmAppPending: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}/confirm-app-pending`, { method: 'POST' }),
  notifyTransfer: (id: number, amount?: number, note?: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/notify-transfer`, {
    method: 'POST',
    body: JSON.stringify({ amount, note })
  }),
  recordOrderPayment: (id: number, amount?: number, note?: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/record-payment`, {
    method: 'POST',
    body: JSON.stringify({ amount, note })
  }),
  confirmPacking: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}/confirm-packing`, { method: 'POST' }),
  confirmDelivering: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}/confirm-delivering`, { method: 'POST' }),
  confirmDelivered: (id: number) => fetchJSON<OrderDTO>(`/api/orders/${id}/confirm-delivered`, { method: 'POST' }),

  // Shipping Fee APIs
  getCurrentShippingFee: () => fetchJSON<ShippingFeeSettingDTO>('/api/shipping-fees'),
  getShippingFeeHistory: () => fetchJSON<ShippingFeeSettingDTO[]>('/api/shipping-fees/history'),
  updateShippingFee: (feeAmount: number) => fetchJSON<ShippingFeeSettingDTO>('/api/shipping-fees', {
    method: 'POST',
    body: JSON.stringify({ feeAmount })
  }),

  // Shipping Refund Policy APIs
  getAllRefundPolicies: () => fetchJSON<ShippingRefundPolicyDTO[]>('/api/shipping-refund-policies'),
  getRefundPolicyById: (id: number) => fetchJSON<ShippingRefundPolicyDTO>(`/api/shipping-refund-policies/${id}`),
  createRefundPolicy: (data: Partial<ShippingRefundPolicyDTO>) => fetchJSON<ShippingRefundPolicyDTO>('/api/shipping-refund-policies', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateRefundPolicy: (id: number, data: Partial<ShippingRefundPolicyDTO>, note?: string) => 
    fetchJSON<ShippingRefundPolicyDTO>(`/api/shipping-refund-policies/${id}${note ? `?note=${encodeURIComponent(note)}` : ''}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  approveRefundPolicy: (id: number) => fetchJSON<ShippingRefundPolicyDTO>(`/api/shipping-refund-policies/${id}/approve`, { method: 'POST' }),
  stopRefundPolicy: (id: number) => fetchJSON<ShippingRefundPolicyDTO>(`/api/shipping-refund-policies/${id}/stop`, { method: 'POST' }),
  cancelRefundPolicy: (id: number) => fetchJSON<ShippingRefundPolicyDTO>(`/api/shipping-refund-policies/${id}/cancel`, { method: 'POST' }),
  getRefundPolicyHistory: (id: number) => fetchJSON<ShippingRefundPolicyHistoryDTO[]>(`/api/shipping-refund-policies/${id}/history`)
};
