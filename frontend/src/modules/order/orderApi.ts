import { fetchJSON } from "@/lib/fetcher";
import { OrderTransporterDTO } from "@/modules/transporter/transporterApi";

export interface OrderItemDTO {
  id: number;
  productId: number;
  productName: string;
  productImageUrl?: string;
  quantity: number;
  price: number;
}

export interface OrderDTO {
  id: number;
  customerId: number;
  customerName: string;
  customerStatus?: string;
  agencyId?: number;
  agencyName?: string;
  totalAmount: number;
  discountAmount: number;
  deliveryFee: number;
  status: 'NEW' | 'PENDING' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED' | 'PENDING_PAYMENT' | 'RETURNED';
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
  tripId?: number; // New: ID of the selected trip (contains schedule info)
  transporterRouteId?: number; // Kept for backward compatibility
  vehicleId?: number;
  driverId?: number;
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
  createByAgency: (data: OrderRequest) => fetchJSON<{ message: string }>('/api/orders/by-agency', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  createByEmployee: (data: OrderRequest) => fetchJSON<{ message: string }>('/api/orders/by-employee', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateStatus: (id: number, status: string) => fetchJSON<OrderDTO>(`/api/orders/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify(status)
  }),
  confirmPayment: (id: number) => fetchJSON<{ message: string }>(`/api/orders/${id}/confirm-payment`, {
    method: 'POST'
  }),
  getOrderTransporter: (id: number) => fetchJSON<OrderTransporterDTO>(`/api/orders/${id}/transporter`),
  updateTransporterStatus: (id: number, data: TransporterStatusUpdateRequest) =>
    fetchJSON<OrderTransporterDTO>(`/api/orders/${id}/transporter-status`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  getOrderTimeoutConfig: () => fetchJSON<OrderTimeoutConfig>('/api/config/order-timeouts'),
  saveOrderTimeoutConfig: (data: OrderTimeoutConfig) => fetchJSON<void>('/api/config/order-timeouts', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
};
