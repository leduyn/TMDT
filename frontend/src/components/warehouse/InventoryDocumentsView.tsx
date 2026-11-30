'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import PageHeader from '@/components/ui/PageHeader';
import GlassCard from '@/components/ui/GlassCard';
import Badge, { BadgeType } from '@/components/ui/Badge';
import Pagination from '@/components/ui/Pagination';
import {
  inventoryApi,
  warehouseApi,
  productApi,
  InventoryDocType,
  InventoryDocStatus,
  InventoryReasonType,
  InventoryDocumentSummaryDTO,
  InventoryDocumentDetailDTO,
  WarehouseItemDTO,
  ProductDTO,
} from '@/lib/api';
import {
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  ArrowDownCircle,
  ArrowUpCircle,
  ArrowLeftRight,
  Package,
  X,
} from 'lucide-react';

interface InventoryDocumentsViewProps {
  mode: 'IMPORT' | 'EXPORT';
}

const REASON_OPTIONS: Record<'IMPORT' | 'EXPORT', { value: InventoryReasonType; label: string }[]> = {
  IMPORT: [
    { value: 'PURCHASE', label: 'Nhập mua nhà cung cấp' },
    { value: 'CUSTOMER_RETURN', label: 'Nhập hàng khách hoàn trả' },
    { value: 'OPENING_BALANCE', label: 'Nhập tồn đầu kỳ' },
    { value: 'STOCK_COUNT', label: 'Nhập điều chỉnh kiểm kê' },
  ],
  EXPORT: [
    { value: 'SALE_ORDER', label: 'Xuất bán theo đơn hàng' },
    { value: 'INTERNAL_USE', label: 'Xuất sử dụng nội bộ / Khác' },
    { value: 'DAMAGED_LOSS', label: 'Xuất hủy / Hư hỏng / Hao hụt' },
    { value: 'STOCK_COUNT', label: 'Xuất điều chỉnh kiểm kê' },
  ],
};

const REASON_LABELS: Record<string, string> = {
  OPENING_BALANCE: 'Tồn đầu kỳ',
  PURCHASE: 'Nhập mua NCC',
  CUSTOMER_RETURN: 'Khách trả hàng',
  SALE_ORDER: 'Xuất bán đơn hàng',
  DAMAGED_LOSS: 'Xuất hủy / Hao hụt',
  INTERNAL_USE: 'Xuất nội bộ / Khác',
  TRANSFER: 'Điều chuyển kho',
  STOCK_COUNT: 'Điều chỉnh kiểm kê',
};

const STATUS_BADGE: Record<InventoryDocStatus, { label: string; type: BadgeType }> = {
  DRAFT: { label: 'Nháp', type: 'warning' },
  COMPLETED: { label: 'Đã ghi sổ kho', type: 'success' },
  CANCELLED: { label: 'Đã hủy', type: 'error' },
};

interface DraftLine {
  productId: number;
  productCode: string;
  productName: string;
  availableStock: number;
  quantity: number;
  unitCost: string;
  note: string;
}

export default function InventoryDocumentsView({ mode }: InventoryDocumentsViewProps) {
  const isImport = mode === 'IMPORT';
  const [warehouses, setWarehouses] = useState<WarehouseItemDTO[]>([]);
  const [docs, setDocs] = useState<InventoryDocumentSummaryDTO[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters
  const [docTypeFilter, setDocTypeFilter] = useState<InventoryDocType | ''>(mode);
  const [statusFilter, setStatusFilter] = useState<InventoryDocStatus | ''>('');
  const [warehouseFilter, setWarehouseFilter] = useState<number | ''>('');
  const [search, setSearch] = useState('');

  // Detail modal
  const [detailDoc, setDetailDoc] = useState<InventoryDocumentDetailDTO | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [createDocType, setCreateDocType] = useState<InventoryDocType>(mode);
  const [createWarehouseId, setCreateWarehouseId] = useState<number | ''>('');
  const [createTargetWarehouseId, setCreateTargetWarehouseId] = useState<number | ''>('');
  const [createReasonType, setCreateReasonType] = useState<InventoryReasonType>(
    isImport ? 'PURCHASE' : 'INTERNAL_USE'
  );
  const [createOrderId, setCreateOrderId] = useState('');
  const [createNote, setCreateNote] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState<ProductDTO[]>([]);
  const [searchingProducts, setSearchingProducts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadWarehouses = useCallback(() => {
    warehouseApi.list(false).then(list => {
      setWarehouses(list || []);
      const def = list?.find(w => w.isDefault) || list?.[0];
      if (def) {
        setCreateWarehouseId(prev => prev || def.id);
      }
    }).catch(() => {});
  }, []);

  const loadDocuments = useCallback(() => {
    setLoading(true);
    inventoryApi.listDocuments({
      docType: docTypeFilter || undefined,
      status: statusFilter || undefined,
      warehouseId: warehouseFilter === '' ? undefined : warehouseFilter,
      search: search || undefined,
      page,
      size: 20,
    })
      .then(res => {
        setDocs(res.content || []);
        setTotalPages(res.totalPages || 0);
        setTotalElements(res.totalElements || 0);
      })
      .catch(err => console.error('Failed to load documents:', err))
      .finally(() => setLoading(false));
  }, [docTypeFilter, statusFilter, warehouseFilter, search, page]);

  useEffect(() => {
    loadWarehouses();
  }, [loadWarehouses]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  useEffect(() => {
    if (!showCreate) return;
    const timer = setTimeout(() => {
      setSearchingProducts(true);
      productApi.getPage({ page: 0, size: 12, search: productSearch.trim() || undefined })
        .then(res => setProductResults(res.content || []))
        .catch(() => setProductResults([]))
        .finally(() => setSearchingProducts(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [showCreate, productSearch]);

  const openCreateModal = (typeOverride?: InventoryDocType) => {
    const t = typeOverride || mode;
    setCreateDocType(t);
    setCreateReasonType(t === 'TRANSFER' ? 'TRANSFER' : t === 'IMPORT' ? 'PURCHASE' : 'INTERNAL_USE');
    setCreateTargetWarehouseId('');
    setCreateOrderId('');
    setCreateNote('');
    setLines([]);
    setProductSearch('');
    setShowCreate(true);
  };

  const addProductLine = (p: ProductDTO) => {
    setLines(prev => {
      const idx = prev.findIndex(l => l.productId === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: p.id,
          productCode: p.productCode || '',
          productName: p.name,
          availableStock: p.stockQuantity ?? 0,
          quantity: 1,
          unitCost: '',
          note: '',
        },
      ];
    });
  };

  const handleSubmitCreate = async (confirmImmediately: boolean) => {
    if (!createWarehouseId) {
      alert('Vui lòng chọn kho');
      return;
    }
    if (createDocType === 'TRANSFER' && !createTargetWarehouseId) {
      alert('Vui lòng chọn kho nhận');
      return;
    }
    if (lines.length === 0) {
      alert('Vui lòng chọn ít nhất 1 sản phẩm');
      return;
    }
    if (lines.some(l => !l.quantity || l.quantity <= 0)) {
      alert('Số lượng từng sản phẩm phải lớn hơn 0');
      return;
    }

    setSubmitting(true);
    try {
      await inventoryApi.createDocument({
        docType: createDocType,
        reasonType: createReasonType,
        warehouseId: Number(createWarehouseId),
        targetWarehouseId: createDocType === 'TRANSFER' && createTargetWarehouseId ? Number(createTargetWarehouseId) : undefined,
        orderId: createOrderId.trim() ? Number(createOrderId.trim()) : undefined,
        note: createNote.trim() || undefined,
        confirmImmediately,
        items: lines.map(l => ({
          productId: l.productId,
          quantity: Number(l.quantity),
          unitCost: l.unitCost ? Number(l.unitCost) : undefined,
          note: l.note.trim() || undefined,
        })),
      });
      setShowCreate(false);
      loadDocuments();
      loadWarehouses();
    } catch (err: any) {
      alert(err?.message || 'Lỗi tạo phiếu kho');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDoc = async (docId: number) => {
    if (!confirm('Xác nhận ghi sổ kho cho phiếu này? Số lượng tồn thực tế sẽ được cập nhật ngay.')) return;
    try {
      const updated = await inventoryApi.confirmDocument(docId);
      setDetailDoc(updated);
      loadDocuments();
      loadWarehouses();
    } catch (err: any) {
      alert(err?.message || 'Không thể duyệt phiếu kho');
    }
  };

  const handleCancelDoc = async (docId: number) => {
    if (!confirm('Hủy phiếu nháp này?')) return;
    try {
      await inventoryApi.cancelDocument(docId);
      setDetailDoc(null);
      loadDocuments();
    } catch (err: any) {
      alert(err?.message || 'Không thể hủy phiếu kho');
    }
  };

  const openDetail = async (docId: number) => {
    setDetailLoading(true);
    try {
      const d = await inventoryApi.getDocumentDetail(docId);
      setDetailDoc(d);
    } catch (err: any) {
      alert(err?.message || 'Không thể tải chi tiết phiếu');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader
          title={isImport ? 'Quản lý Nhập kho' : 'Quản lý Xuất kho'}
          subtitle={
            isImport
              ? 'Lập phiếu nhập hàng nhà cung cấp, nhập hoàn trả hoặc kiểm kê tăng tồn kho thực tế'
              : 'Lập phiếu xuất bán, xuất hủy, xuất nội bộ hoặc điều chuyển giữa các kho'
          }
          icon={isImport ? 'ArrowDownCircle' : 'ArrowUpCircle'}
          actions={
            <div style={{ display: 'flex', gap: 10 }}>
              <Link href="/warehouse/inventory" className="btn-outline" style={{ textDecoration: 'none' }}>
                Xem Bảng tồn kho
              </Link>
              {!isImport && (
                <button
                  type="button"
                  onClick={() => openCreateModal('TRANSFER')}
                  className="btn-outline"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <ArrowLeftRight size={16} /> Chuyển kho
                </button>
              )}
              <button
                type="button"
                onClick={() => openCreateModal(mode)}
                className="btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Plus size={18} />
                {isImport ? 'Tạo phiếu nhập' : 'Tạo phiếu xuất'}
              </button>
            </div>
          }
        />

        {/* Filters */}
        <GlassCard style={{ padding: '14px 20px', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 320 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={search}
                onChange={e => { setPage(0); setSearch(e.target.value); }}
                placeholder="Tìm mã phiếu hoặc ghi chú..."
                style={{
                  width: '100%', padding: '8px 12px 8px 34px', borderRadius: 10,
                  border: '1px solid var(--border)', background: 'rgba(255,255,255,0.04)',
                  color: 'var(--text-primary)', fontSize: '0.88rem'
                }}
              />
            </div>

            {!isImport && (
              <select
                value={docTypeFilter}
                onChange={e => { setPage(0); setDocTypeFilter(e.target.value as any); }}
                style={{
                  padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.88rem'
                }}
              >
                <option value="EXPORT">Phiếu xuất kho</option>
                <option value="TRANSFER">Phiếu chuyển kho</option>
              </select>
            )}

            <select
              value={warehouseFilter}
              onChange={e => { setPage(0); setWarehouseFilter(e.target.value ? Number(e.target.value) : ''); }}
              style={{
                padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.88rem'
              }}
            >
              <option value="">Tất cả kho</option>
              {warehouses.map(w => (
                <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={e => { setPage(0); setStatusFilter(e.target.value as any); }}
              style={{
                padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.88rem'
              }}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="DRAFT">Nháp</option>
              <option value="COMPLETED">Đã ghi sổ kho</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>

            <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {totalElements} phiếu
            </span>
          </div>
        </GlassCard>

        {/* Table */}
        <GlassCard style={{ padding: 20, overflowX: 'auto' }}>
          {loading ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              Đang tải danh sách phiếu kho...
            </div>
          ) : docs.length === 0 ? (
            <div style={{ padding: 56, textAlign: 'center', color: 'var(--text-muted)' }}>
              {isImport ? <ArrowDownCircle size={40} style={{ opacity: 0.25, margin: '0 auto 12px' }} /> : <ArrowUpCircle size={40} style={{ opacity: 0.25, margin: '0 auto 12px' }} />}
              <p style={{ margin: 0 }}>Chưa có phiếu kho nào phù hợp.</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)' }}>Mã phiếu</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)' }}>Kho</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)' }}>Lý do</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)' }}>Đơn liên kết</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)', textAlign: 'right' }}>Tổng SL</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)' }}>Trạng thái</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)' }}>Ngày chứng từ</th>
                  <th style={{ padding: '12px 10px', color: 'var(--text-muted)', textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {docs.map(doc => {
                  const st = STATUS_BADGE[doc.status];
                  return (
                    <tr key={doc.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '12px 10px', fontWeight: 700, color: 'var(--accent-light)' }}>
                        {doc.code}
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        {doc.warehouseName}
                        {doc.targetWarehouseName && (
                          <span style={{ color: 'var(--text-muted)' }}> → {doc.targetWarehouseName}</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 10px', color: 'var(--text-secondary)' }}>
                        {REASON_LABELS[doc.reasonType] || doc.reasonType}
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        {doc.orderId ? (
                          <Link href={`/orders/${doc.orderId}`} style={{ color: 'var(--accent)', fontWeight: 600 }}>
                            Đơn #{doc.orderId}
                          </Link>
                        ) : '---'}
                      </td>
                      <td style={{ padding: '12px 10px', textAlign: 'right', fontWeight: 700 }}>
                        {doc.totalQuantity} <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 400 }}>({doc.itemCount} SP)</span>
                      </td>
                      <td style={{ padding: '12px 10px' }}>
                        <Badge label={st.label} type={st.type} />
                      </td>
                      <td style={{ padding: '12px 10px', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                        {doc.docDate ? new Date(doc.docDate).toLocaleString('vi-VN') : '---'}
                      </td>
                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => openDetail(doc.id)}
                            className="btn-outline"
                            style={{ padding: '5px 10px', fontSize: '0.8rem', borderRadius: 8 }}
                            title="Xem chi tiết"
                          >
                            <Eye size={14} />
                          </button>
                          {doc.status === 'DRAFT' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleConfirmDoc(doc.id)}
                                className="btn-primary"
                                style={{ padding: '5px 10px', fontSize: '0.8rem', borderRadius: 8, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                title="Duyệt ghi sổ"
                              >
                                <CheckCircle2 size={14} /> Duyệt
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelDoc(doc.id)}
                                className="btn-outline"
                                style={{ padding: '5px 10px', fontSize: '0.8rem', borderRadius: 8, color: '#ef4444' }}
                                title="Hủy phiếu"
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </GlassCard>

        {/* Create Modal */}
        {showCreate && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.72)',
              backdropFilter: 'blur(6px)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20
            }}
            onClick={() => setShowCreate(false)}
          >
            <div
              className="glass-card"
              style={{
                width: '100%', maxWidth: 920, maxHeight: '90vh', overflowY: 'auto',
                padding: 28, borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)'
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
                  {createDocType === 'TRANSFER'
                    ? 'Lập phiếu chuyển kho'
                    : createDocType === 'IMPORT'
                      ? 'Lập phiếu nhập kho'
                      : 'Lập phiếu xuất kho'}
                </h2>
                <button type="button" onClick={() => setShowCreate(false)} className="btn-outline" style={{ padding: 6 }}>
                  <X size={18} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                    {createDocType === 'TRANSFER' ? 'Kho xuất (Nguồn) *' : 'Kho thực hiện *'}
                  </label>
                  <select
                    value={createWarehouseId}
                    onChange={e => setCreateWarehouseId(e.target.value ? Number(e.target.value) : '')}
                    style={{
                      width: '100%', padding: '9px 12px', borderRadius: 10,
                      border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                    }}
                  >
                    {warehouses.filter(w => w.active).map(w => (
                      <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                    ))}
                  </select>
                </div>

                {createDocType === 'TRANSFER' ? (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                      Kho nhận (Đích) *
                    </label>
                    <select
                      value={createTargetWarehouseId}
                      onChange={e => setCreateTargetWarehouseId(e.target.value ? Number(e.target.value) : '')}
                      style={{
                        width: '100%', padding: '9px 12px', borderRadius: 10,
                        border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                      }}
                    >
                      <option value="">-- Chọn kho đích --</option>
                      {warehouses
                        .filter(w => w.active && w.id !== createWarehouseId)
                        .map(w => (
                          <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                      Lý do {createDocType === 'IMPORT' ? 'nhập' : 'xuất'} kho *
                    </label>
                    <select
                      value={createReasonType}
                      onChange={e => setCreateReasonType(e.target.value as InventoryReasonType)}
                      style={{
                        width: '100%', padding: '9px 12px', borderRadius: 10,
                        border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                      }}
                    >
                      {REASON_OPTIONS[createDocType === 'IMPORT' ? 'IMPORT' : 'EXPORT'].map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                    ID Đơn hàng liên kết (tùy chọn)
                  </label>
                  <input
                    type="number"
                    value={createOrderId}
                    onChange={e => setCreateOrderId(e.target.value)}
                    placeholder="VD: 1024"
                    style={{
                      width: '100%', padding: '9px 12px', borderRadius: 10,
                      border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                  Ghi chú chứng từ
                </label>
                <input
                  type="text"
                  value={createNote}
                  onChange={e => setCreateNote(e.target.value)}
                  placeholder="Nhập mã vận đơn NCC, lý do xuất hủy, người bàn giao..."
                  style={{
                    width: '100%', padding: '9px 12px', borderRadius: 10,
                    border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                  }}
                />
              </div>

              {/* Product picker */}
              <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', marginBottom: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <Search size={16} color="var(--text-muted)" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                    placeholder="Tìm sản phẩm theo tên hoặc mã SKU để thêm vào phiếu..."
                    style={{
                      flex: 1, padding: '8px 10px', borderRadius: 8,
                      border: '1px solid var(--border)', background: 'rgba(15,23,42,0.8)', color: 'white'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxHeight: 140, overflowY: 'auto' }}>
                  {searchingProducts ? (
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Đang tìm sản phẩm...</span>
                  ) : productResults.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addProductLine(p)}
                      className="btn-outline"
                      style={{ padding: '6px 10px', borderRadius: 8, fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <Plus size={13} />
                      <span>{p.productCode} - {p.name}</span>
                      <span style={{ color: 'var(--accent-light)', fontWeight: 700 }}>(KD: {p.stockQuantity ?? 0})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Lines */}
              {lines.length > 0 ? (
                <div style={{ overflowX: 'auto', marginBottom: 20 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Sản phẩm</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>Tồn khả dụng</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', width: 120 }}>Số lượng *</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', width: 150 }}>Đơn giá vốn</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Ghi chú dòng</th>
                        <th style={{ padding: '8px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line, idx) => (
                        <tr key={line.productId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '8px' }}>
                            <div style={{ fontWeight: 600 }}>{line.productName}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{line.productCode}</div>
                          </td>
                          <td style={{ padding: '8px', textAlign: 'right', color: 'var(--accent-light)', fontWeight: 600 }}>
                            {line.availableStock}
                          </td>
                          <td style={{ padding: '8px' }}>
                            <input
                              type="number"
                              min={1}
                              value={line.quantity}
                              onChange={e => {
                                const val = Number(e.target.value);
                                setLines(prev => prev.map((it, i) => i === idx ? { ...it, quantity: val } : it));
                              }}
                              style={{
                                width: '100%', padding: '6px 8px', borderRadius: 8,
                                border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                              }}
                            />
                          </td>
                          <td style={{ padding: '8px' }}>
                            <input
                              type="number"
                              min={0}
                              value={line.unitCost}
                              placeholder="Tùy chọn"
                              onChange={e => {
                                const val = e.target.value;
                                setLines(prev => prev.map((it, i) => i === idx ? { ...it, unitCost: val } : it));
                              }}
                              style={{
                                width: '100%', padding: '6px 8px', borderRadius: 8,
                                border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                              }}
                            />
                          </td>
                          <td style={{ padding: '8px' }}>
                            <input
                              type="text"
                              value={line.note}
                              placeholder="Ghi chú..."
                              onChange={e => {
                                const val = e.target.value;
                                setLines(prev => prev.map((it, i) => i === idx ? { ...it, note: val } : it));
                              }}
                              style={{
                                width: '100%', padding: '6px 8px', borderRadius: 8,
                                border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)'
                              }}
                            />
                          </td>
                          <td style={{ padding: '8px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => setLines(prev => prev.filter((_, i) => i !== idx))}
                              className="btn-outline"
                              style={{ padding: 6, color: '#ef4444' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', border: '1px dashed var(--border)', borderRadius: 12, marginBottom: 20 }}>
                  <Package size={28} style={{ opacity: 0.3, margin: '0 auto 6px' }} />
                  Hãy chọn sản phẩm ở khung tìm kiếm phía trên để thêm vào phiếu.
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowCreate(false)} className="btn-outline" disabled={submitting}>
                  Đóng
                </button>
                <button type="button" onClick={() => handleSubmitCreate(false)} className="btn-outline" disabled={submitting || lines.length === 0}>
                  Lưu nháp
                </button>
                <button type="button" onClick={() => handleSubmitCreate(true)} className="btn-primary" disabled={submitting || lines.length === 0}>
                  {submitting ? 'Đang xử lý...' : 'Lưu & Ghi sổ kho'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Detail Modal */}
        {(detailDoc || detailLoading) && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.72)',
              backdropFilter: 'blur(6px)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20
            }}
            onClick={() => setDetailDoc(null)}
          >
            <div
              className="glass-card"
              style={{
                width: '100%', maxWidth: 780, maxHeight: '88vh', overflowY: 'auto',
                padding: 28, borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)'
              }}
              onClick={e => e.stopPropagation()}
            >
              {detailLoading || !detailDoc ? (
                <div style={{ padding: 32, textAlign: 'center' }}>Đang tải chi tiết phiếu...</div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <h2 style={{ margin: 0 }}>{detailDoc.code}</h2>
                        <Badge label={STATUS_BADGE[detailDoc.status].label} type={STATUS_BADGE[detailDoc.status].type} />
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        Kho: {detailDoc.warehouseName}
                        {detailDoc.targetWarehouseName ? ` → ${detailDoc.targetWarehouseName}` : ''} •{' '}
                        {REASON_LABELS[detailDoc.reasonType] || detailDoc.reasonType}
                      </div>
                    </div>
                    <button type="button" onClick={() => setDetailDoc(null)} className="btn-outline" style={{ padding: 6 }}>
                      <X size={18} />
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', marginBottom: 18, fontSize: '0.86rem' }}>
                    <div><span style={{ color: 'var(--text-muted)' }}>Người lập:</span> <strong>{detailDoc.createdByName || '---'}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Người duyệt:</span> <strong>{detailDoc.confirmedByName || 'Chưa duyệt'}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Ngày chứng từ:</span> <strong>{new Date(detailDoc.docDate).toLocaleString('vi-VN')}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Ghi chú:</span> <strong>{detailDoc.note || '---'}</strong></div>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', marginBottom: 20 }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Sản phẩm</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>Số lượng</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>Tồn trước</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>Tồn sau</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>Đơn giá</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailDoc.items.map(it => (
                        <tr key={it.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '10px 8px' }}>
                            <div style={{ fontWeight: 600 }}>{it.productName}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{it.productCode}</div>
                          </td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700 }}>{it.quantity}</td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', color: 'var(--text-muted)' }}>{it.beforeQuantity ?? '---'}</td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', color: 'var(--accent-light)', fontWeight: 600 }}>{it.afterQuantity ?? '---'}</td>
                          <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                            {it.unitCost != null ? it.unitCost.toLocaleString('vi-VN') + 'đ' : '---'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {detailDoc.status === 'DRAFT' && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                      <button type="button" onClick={() => handleCancelDoc(detailDoc.id)} className="btn-outline" style={{ color: '#ef4444' }}>
                        Hủy phiếu
                      </button>
                      <button type="button" onClick={() => handleConfirmDoc(detailDoc.id)} className="btn-primary">
                        Duyệt &amp; Ghi sổ kho
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </Main>
    </>
  );
}
