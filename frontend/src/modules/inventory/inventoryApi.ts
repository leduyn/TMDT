import { fetchJSON } from '@/lib/fetcher';
import type { PageResponse } from '@/modules/product/productApi';

export type InventoryDocType = 'IMPORT' | 'EXPORT' | 'TRANSFER' | 'ADJUST';
export type InventoryReasonType =
  | 'OPENING_BALANCE'
  | 'PURCHASE'
  | 'CUSTOMER_RETURN'
  | 'SALE_ORDER'
  | 'DAMAGED_LOSS'
  | 'INTERNAL_USE'
  | 'TRANSFER'
  | 'STOCK_COUNT';
export type InventoryDocStatus = 'DRAFT' | 'COMPLETED' | 'CANCELLED';

export interface WarehouseItemDTO {
  id: number;
  code: string;
  name: string;
  address?: string | null;
  provinceName?: string | null;
  managerName?: string | null;
  phone?: string | null;
  isDefault: boolean;
  active: boolean;
  note?: string | null;
  skuCount: number;
  totalOnHand: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface WarehouseRequestDTO {
  code: string;
  name: string;
  address?: string;
  provinceName?: string;
  managerName?: string;
  phone?: string;
  isDefault?: boolean;
  active?: boolean;
  note?: string;
}

export interface InventoryDocumentItemViewDTO {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
  imageUrl?: string | null;
  quantity: number;
  unitCost?: number | null;
  beforeQuantity?: number | null;
  afterQuantity?: number | null;
  note?: string | null;
}

export interface InventoryDocumentSummaryDTO {
  id: number;
  code: string;
  docType: InventoryDocType;
  reasonType: InventoryReasonType;
  warehouseId: number;
  warehouseName: string;
  targetWarehouseId?: number | null;
  targetWarehouseName?: string | null;
  orderId?: number | null;
  status: InventoryDocStatus;
  docDate: string;
  note?: string | null;
  createdByName?: string | null;
  confirmedByName?: string | null;
  confirmedAt?: string | null;
  createdAt: string;
  itemCount: number;
  totalQuantity: number;
}

export interface InventoryDocumentDetailDTO {
  id: number;
  code: string;
  docType: InventoryDocType;
  reasonType: InventoryReasonType;
  warehouseId: number;
  warehouseName: string;
  targetWarehouseId?: number | null;
  targetWarehouseName?: string | null;
  orderId?: number | null;
  status: InventoryDocStatus;
  docDate: string;
  note?: string | null;
  createdByName?: string | null;
  confirmedByName?: string | null;
  confirmedAt?: string | null;
  createdAt: string;
  items: InventoryDocumentItemViewDTO[];
}

export interface CreateInventoryDocumentRequest {
  docType: InventoryDocType;
  reasonType: InventoryReasonType;
  warehouseId?: number;
  targetWarehouseId?: number;
  orderId?: number;
  docDate?: string;
  note?: string;
  confirmImmediately?: boolean;
  items: {
    productId: number;
    quantity: number;
    unitCost?: number;
    note?: string;
  }[];
}

export interface StockReportRowDTO {
  productId: number;
  productCode: string;
  productName: string;
  imageUrl?: string | null;
  categoryName?: string | null;
  unit?: string | null;
  openingQty: number;
  inPeriodQty: number;
  outPeriodQty: number;
  periodNetQty: number;
  periodClosingQty: number;
  actualQty: number;
  awaitingDeliveryQty: number;
  pendingConfirmQty: number;
  availableQty: number;
  minStockThreshold: number;
  lowStock: boolean;
}

export interface StockReportSummaryDTO {
  totalSkus: number;
  totalOpeningQty: number;
  totalInPeriodQty: number;
  totalOutPeriodQty: number;
  totalPeriodClosingQty: number;
  totalActualQty: number;
  totalAwaitingDeliveryQty: number;
  totalPendingConfirmQty: number;
  totalAvailableQty: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface StockReportPageDTO {
  summary: StockReportSummaryDTO;
  content: StockReportRowDTO[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ProductWarehouseBalanceDTO {
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  isDefault: boolean;
  onHandQty: number;
  awaitingDeliveryQty: number;
  pendingConfirmQty: number;
  availableQty: number;
  minStockThreshold: number;
}

export interface PendingOrderRowDTO {
  orderId: number;
  status: string;
  bucket: 'AWAITING_DELIVERY' | 'PENDING_CONFIRM' | string;
  orderDate: string;
  warehouseId?: number | null;
  quantity: number;
  customerName?: string | null;
  agencyName?: string | null;
}

export interface ProductPendingOrdersDTO {
  productId: number;
  productCode: string;
  productName: string;
  pendingConfirmQty: number;
  awaitingDeliveryQty: number;
  orders: PendingOrderRowDTO[];
}

export interface InventoryLedgerItemDTO {
  id: number;
  warehouseId: number;
  warehouseName: string;
  documentId: number;
  documentCode: string;
  orderId?: number | null;
  txType: string;
  quantityChange: number;
  balanceAfter: number;
  actorName?: string | null;
  note?: string | null;
  createdAt: string;
}

function buildStockReportQuery(params: {
  warehouseId?: number;
  fromDate?: string;
  toDate?: string;
  categoryId?: number;
  search?: string;
  stockAlert?: string;
  page?: number;
  size?: number;
}): string {
  const sp = new URLSearchParams();
  if (params.warehouseId !== undefined) sp.set('warehouseId', String(params.warehouseId));
  if (params.fromDate) sp.set('fromDate', params.fromDate);
  if (params.toDate) sp.set('toDate', params.toDate);
  if (params.categoryId !== undefined) sp.set('categoryId', String(params.categoryId));
  if (params.search?.trim()) sp.set('search', params.search.trim());
  if (params.stockAlert) sp.set('stockAlert', params.stockAlert);
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.size !== undefined) sp.set('size', String(params.size));
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const warehouseApi = {
  list: (activeOnly = false) =>
    fetchJSON<WarehouseItemDTO[]>(`/api/warehouses${activeOnly ? '?activeOnly=true' : ''}`),

  create: (data: WarehouseRequestDTO) =>
    fetchJSON<WarehouseItemDTO>('/api/warehouses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: WarehouseRequestDTO) =>
    fetchJSON<WarehouseItemDTO>(`/api/warehouses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggleStatus: (id: number, active: boolean) =>
    fetchJSON<WarehouseItemDTO>(`/api/warehouses/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),
};

export const inventoryApi = {
  getStockReport: (params: {
    warehouseId?: number;
    fromDate?: string;
    toDate?: string;
    categoryId?: number;
    search?: string;
    stockAlert?: string;
    page?: number;
    size?: number;
  }) => fetchJSON<StockReportPageDTO>(`/api/inventory/stock-report${buildStockReportQuery(params)}`),

  downloadStockReportExcel: async (params: {
    warehouseId?: number;
    fromDate?: string;
    toDate?: string;
    categoryId?: number;
    search?: string;
    stockAlert?: string;
  }) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const res = await fetch(`/api/inventory/stock-report/export${buildStockReportQuery(params)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Không thể xuất báo cáo tồn kho');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-ton-kho-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  getProductWarehouseBalances: (productId: number) =>
    fetchJSON<ProductWarehouseBalanceDTO[]>(`/api/inventory/products/${productId}/warehouses`),

  getProductPendingOrders: (productId: number, warehouseId?: number) =>
    fetchJSON<ProductPendingOrdersDTO>(
      `/api/inventory/products/${productId}/pending-orders${warehouseId !== undefined ? `?warehouseId=${warehouseId}` : ''}`
    ),

  getProductLedger: (productId: number, warehouseId?: number, page = 0, size = 20) => {
    const sp = new URLSearchParams({ page: String(page), size: String(size) });
    if (warehouseId !== undefined) sp.set('warehouseId', String(warehouseId));
    return fetchJSON<PageResponse<InventoryLedgerItemDTO>>(`/api/inventory/products/${productId}/ledger?${sp.toString()}`);
  },

  listDocuments: (params: {
    docType?: InventoryDocType;
    status?: InventoryDocStatus;
    warehouseId?: number;
    fromDate?: string;
    toDate?: string;
    search?: string;
    page?: number;
    size?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params.docType) sp.set('docType', params.docType);
    if (params.status) sp.set('status', params.status);
    if (params.warehouseId !== undefined) sp.set('warehouseId', String(params.warehouseId));
    if (params.fromDate) sp.set('fromDate', params.fromDate);
    if (params.toDate) sp.set('toDate', params.toDate);
    if (params.search?.trim()) sp.set('search', params.search.trim());
    sp.set('page', String(params.page ?? 0));
    sp.set('size', String(params.size ?? 20));
    return fetchJSON<PageResponse<InventoryDocumentSummaryDTO>>(`/api/inventory/documents?${sp.toString()}`);
  },

  getDocumentDetail: (id: number) =>
    fetchJSON<InventoryDocumentDetailDTO>(`/api/inventory/documents/${id}`),

  getDocumentsByOrder: (orderId: number) =>
    fetchJSON<InventoryDocumentSummaryDTO[]>(`/api/inventory/documents/by-order/${orderId}`),

  createDocument: (data: CreateInventoryDocumentRequest) =>
    fetchJSON<InventoryDocumentDetailDTO>('/api/inventory/documents', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  confirmDocument: (id: number) =>
    fetchJSON<InventoryDocumentDetailDTO>(`/api/inventory/documents/${id}/confirm`, {
      method: 'POST',
    }),

  cancelDocument: (id: number) =>
    fetchJSON<{ message: string }>(`/api/inventory/documents/${id}/cancel`, {
      method: 'POST',
    }),
};

