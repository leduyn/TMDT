'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import PageHeader from '@/components/ui/PageHeader';
import GlassCard from '@/components/ui/GlassCard';
import Pagination from '@/components/ui/Pagination';
import {
  inventoryApi,
  warehouseApi,
  categoryApi,
  WarehouseItemDTO,
  CategoryDTO,
  StockReportPageDTO,
  StockReportRowDTO,
  ProductPendingOrdersDTO,
  InventoryLedgerItemDTO,
} from '@/lib/api';
import { resolveImageUrl } from '@/lib/utils';
import {
  Warehouse,
  Download,
  ArrowDownCircle,
  ArrowUpCircle,
  Search,
  Package,
  Truck,
  Clock,
  CheckCircle2,
  History,
  X,
  AlertTriangle,
} from 'lucide-react';

const startOfMonthIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};
const todayIso = () => new Date().toISOString().slice(0, 10);

export default function WarehouseInventoryPage() {
  const [warehouses, setWarehouses] = useState<WarehouseItemDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [report, setReport] = useState<StockReportPageDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Filters
  const [warehouseId, setWarehouseId] = useState<number | ''>('');
  const [fromDate, setFromDate] = useState(startOfMonthIso());
  const [toDate, setToDate] = useState(todayIso());
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stockAlert, setStockAlert] = useState('ALL');
  const [page, setPage] = useState(0);

  // Drawers: Pending Orders & Ledger
  const [pendingOrdersModal, setPendingOrdersModal] = useState<{
    data: ProductPendingOrdersDTO | null;
    loading: boolean;
    focusBucket?: 'AWAITING_DELIVERY' | 'PENDING_CONFIRM';
  }>({ data: null, loading: false });

  const [ledgerModal, setLedgerModal] = useState<{
    product: StockReportRowDTO | null;
    items: InventoryLedgerItemDTO[];
    loading: boolean;
  }>({ product: null, items: [], loading: false });

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(0);
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    warehouseApi.list(false).then(setWarehouses).catch(() => {});
    categoryApi.getByLevel(0).then(setCategories).catch(() => {});
  }, []);

  const loadReport = useCallback(() => {
    setLoading(true);
    inventoryApi.getStockReport({
      warehouseId: warehouseId === '' ? undefined : warehouseId,
      fromDate,
      toDate,
      categoryId: categoryId === '' ? undefined : categoryId,
      search: debouncedSearch || undefined,
      stockAlert,
      page,
      size: 20,
    })
      .then(setReport)
      .catch(err => console.error('Failed to load stock report:', err))
      .finally(() => setLoading(false));
  }, [warehouseId, fromDate, toDate, categoryId, debouncedSearch, stockAlert, page]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      await inventoryApi.downloadStockReportExcel({
        warehouseId: warehouseId === '' ? undefined : warehouseId,
        fromDate,
        toDate,
        categoryId: categoryId === '' ? undefined : categoryId,
        search: debouncedSearch || undefined,
        stockAlert,
      });
    } catch (err: any) {
      alert(err?.message || 'Không thể xuất Excel');
    } finally {
      setExporting(false);
    }
  };

  const openPendingOrders = async (row: StockReportRowDTO, focusBucket?: 'AWAITING_DELIVERY' | 'PENDING_CONFIRM') => {
    setPendingOrdersModal({ data: null, loading: true, focusBucket });
    try {
      const data = await inventoryApi.getProductPendingOrders(
        row.productId,
        warehouseId === '' ? undefined : warehouseId
      );
      setPendingOrdersModal({ data, loading: false, focusBucket });
    } catch (err: any) {
      alert(err?.message || 'Không thể tải đơn hàng đang giữ hàng');
      setPendingOrdersModal({ data: null, loading: false });
    }
  };

  const openLedger = async (row: StockReportRowDTO) => {
    setLedgerModal({ product: row, items: [], loading: true });
    try {
      const res = await inventoryApi.getProductLedger(
        row.productId,
        warehouseId === '' ? undefined : warehouseId,
        0,
        50
      );
      setLedgerModal({ product: row, items: res.content || [], loading: false });
    } catch (err: any) {
      alert(err?.message || 'Không thể tải thẻ kho');
      setLedgerModal({ product: null, items: [], loading: false });
    }
  };

  const s = report?.summary;

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader
          title="Quản lý Tồn kho Chuẩn"
          subtitle="Theo dõi Tồn đầu kỳ, Nhập/Xuất/Tồn trong kỳ, Tồn thực tế, Đơn chờ giao, Đơn chờ xác nhận và Tồn kho khả dụng"
          icon="Warehouse"
          actions={
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/warehouse/imports" className="btn-outline" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <ArrowDownCircle size={16} /> Nhập kho
              </Link>
              <Link href="/warehouse/exports" className="btn-outline" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <ArrowUpCircle size={16} /> Xuất kho
              </Link>
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={exporting}
                className="btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Download size={16} /> {exporting ? 'Đang xuất...' : 'Xuất Excel'}
              </button>
            </div>
          }
        />

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14, marginBottom: 20 }}>
          <GlassCard style={{ padding: 16 }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Tồn đầu kỳ</div>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, marginTop: 4 }}>{(s?.totalOpeningQty ?? 0).toLocaleString('vi-VN')}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{s?.totalSkus ?? 0} mã sản phẩm</div>
          </GlassCard>

          <GlassCard style={{ padding: 16 }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Nhập / Xuất trong kỳ</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4 }}>
              <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#34d399' }}>+{s?.totalInPeriodQty ?? 0}</span>
              <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#fb923c' }}>-{s?.totalOutPeriodQty ?? 0}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Tồn cuối kỳ lọc: <strong>{s?.totalPeriodClosingQty ?? 0}</strong>
            </div>
          </GlassCard>

          <GlassCard style={{ padding: 16, borderColor: 'rgba(99,102,241,0.35)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Tồn kho thực tế</div>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#f8fafc', marginTop: 4 }}>
              {(s?.totalActualQty ?? 0).toLocaleString('vi-VN')}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>Hàng vật lý tại kho</div>
          </GlassCard>

          <GlassCard style={{ padding: 16, borderColor: 'rgba(56,189,248,0.35)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Truck size={13} color="#38bdf8" /> Chờ giao (Đang giao)
            </div>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>
              {(s?.totalAwaitingDeliveryQty ?? 0).toLocaleString('vi-VN')}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>Đơn đang vận chuyển</div>
          </GlassCard>

          <GlassCard style={{ padding: 16, borderColor: 'rgba(245,158,11,0.35)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={13} color="#fbbf24" /> Chờ xác nhận
            </div>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#fbbf24', marginTop: 4 }}>
              {(s?.totalPendingConfirmQty ?? 0).toLocaleString('vi-VN')}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>Vướng chờ xác nhận giao</div>
          </GlassCard>

          <GlassCard style={{ padding: 16, borderColor: 'rgba(16,185,129,0.4)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={13} color="#34d399" /> Tồn kho khả dụng
            </div>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#34d399', marginTop: 4 }}>
              {(s?.totalAvailableQty ?? 0).toLocaleString('vi-VN')}
            </div>
            <div style={{ fontSize: '0.75rem', color: (s?.outOfStockCount ?? 0) > 0 ? '#f87171' : 'var(--text-muted)', marginTop: 2 }}>
              {s?.outOfStockCount ?? 0} mã hết khả dụng
            </div>
          </GlassCard>
        </div>

        {/* Filter Bar */}
        <GlassCard style={{ padding: '14px 18px', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 280 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm tên hoặc mã SP..."
                style={{
                  width: '100%', padding: '8px 12px 8px 34px', borderRadius: 10,
                  border: '1px solid var(--border)', background: 'rgba(255,255,255,0.04)',
                  color: 'var(--text-primary)', fontSize: '0.86rem'
                }}
              />
            </div>

            <select
              value={warehouseId}
              onChange={e => { setPage(0); setWarehouseId(e.target.value ? Number(e.target.value) : ''); }}
              style={{
                padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.86rem'
              }}
            >
              <option value="">Tất cả kho</option>
              {warehouses.map(w => (
                <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
              ))}
            </select>

            <select
              value={categoryId}
              onChange={e => { setPage(0); setCategoryId(e.target.value ? Number(e.target.value) : ''); }}
              style={{
                padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.86rem'
              }}
            >
              <option value="">Tất cả ngành hàng</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              <span>Kỳ:</span>
              <input
                type="date"
                value={fromDate}
                onChange={e => { setPage(0); setFromDate(e.target.value); }}
                style={{
                  padding: '7px 10px', borderRadius: 10, border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.84rem'
                }}
              />
              <span>→</span>
              <input
                type="date"
                value={toDate}
                onChange={e => { setPage(0); setToDate(e.target.value); }}
                style={{
                  padding: '7px 10px', borderRadius: 10, border: '1px solid var(--border)',
                  background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.84rem'
                }}
              />
            </div>

            <select
              value={stockAlert}
              onChange={e => { setPage(0); setStockAlert(e.target.value); }}
              style={{
                padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '0.86rem'
              }}
            >
              <option value="ALL">Tất cả trạng thái tồn</option>
              <option value="PENDING_ORDERS">Có đơn đang giữ hàng</option>
              <option value="LOW_STOCK">Dưới định mức / Sắp hết</option>
              <option value="OUT_OF_STOCK">Hết hàng khả dụng (&le; 0)</option>
            </select>
          </div>
        </GlassCard>

        {/* Main 8-column Inventory Table */}
        <GlassCard style={{ padding: 20, overflowX: 'auto' }}>
          {loading ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>Đang tính toán số liệu tồn kho...</div>
          ) : !report || report.content.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              <Warehouse size={38} style={{ opacity: 0.25, margin: '0 auto 10px' }} />
              Không có dữ liệu tồn kho phù hợp bộ lọc.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', minWidth: 1050 }}>
              <thead>
                <tr style={{ textAlign: 'right', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: 'var(--text-muted)' }}>Sản phẩm</th>
                  <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Tồn đầu kỳ</th>
                  <th style={{ padding: '12px 8px', color: '#34d399' }}>Nhập trong kỳ</th>
                  <th style={{ padding: '12px 8px', color: '#fb923c' }}>Xuất trong kỳ</th>
                  <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Tồn trong kỳ</th>
                  <th style={{ padding: '12px 8px', color: '#f8fafc' }}>Tồn kho thực tế</th>
                  <th style={{ padding: '12px 8px', color: '#38bdf8' }}>Chờ giao</th>
                  <th style={{ padding: '12px 8px', color: '#fbbf24' }}>Chờ xác nhận</th>
                  <th style={{ padding: '12px 8px', color: '#34d399' }}>Tồn khả dụng</th>
                  <th style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>Thẻ kho</th>
                </tr>
              </thead>
              <tbody>
                {report.content.map(row => {
                  const availColor =
                    row.availableQty <= 0
                      ? '#ef4444'
                      : row.lowStock
                        ? '#f59e0b'
                        : '#34d399';
                  return (
                    <tr key={row.productId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '12px 8px', textAlign: 'left' }}>
                        <Link href={`/products/${row.productId}`} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
                          {row.imageUrl ? (
                            <img
                              src={resolveImageUrl(row.imageUrl)}
                              alt={row.productName}
                              style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                            />
                          ) : (
                            <div style={{
                              width: 38, height: 38, borderRadius: 8, background: 'rgba(255,255,255,0.06)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                            }}>
                              <Package size={16} color="var(--text-muted)" />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--accent-light)' }}>{row.productName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {row.productCode}{row.categoryName ? ` • ${row.categoryName}` : ''}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right', color: 'var(--text-secondary)' }}>
                        {row.openingQty}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 600, color: row.inPeriodQty > 0 ? '#34d399' : 'var(--text-muted)' }}>
                        {row.inPeriodQty > 0 ? `+${row.inPeriodQty}` : '0'}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 600, color: row.outPeriodQty > 0 ? '#fb923c' : 'var(--text-muted)' }}>
                        {row.outPeriodQty > 0 ? `-${row.outPeriodQty}` : '0'}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 600 }}>
                        {row.periodClosingQty}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 800, color: '#f8fafc', fontSize: '0.96rem' }}>
                        {row.actualQty}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        {row.awaitingDeliveryQty > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPendingOrders(row, 'AWAITING_DELIVERY')}
                            style={{
                              padding: '3px 10px', borderRadius: 999, border: '1px solid rgba(56,189,248,0.4)',
                              background: 'rgba(56,189,248,0.12)', color: '#38bdf8', fontWeight: 700, cursor: 'pointer'
                            }}
                            title="Bấm xem các đơn hàng đang giao"
                          >
                            {row.awaitingDeliveryQty}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>0</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        {row.pendingConfirmQty > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPendingOrders(row, 'PENDING_CONFIRM')}
                            style={{
                              padding: '3px 10px', borderRadius: 999, border: '1px solid rgba(245,158,11,0.4)',
                              background: 'rgba(245,158,11,0.12)', color: '#fbbf24', fontWeight: 700, cursor: 'pointer'
                            }}
                            title="Bấm xem các đơn hàng chờ xác nhận"
                          >
                            {row.pendingConfirmQty}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>0</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '3px 10px', borderRadius: 8, fontWeight: 800, fontSize: '0.92rem',
                          background: `${availColor}18`, color: availColor, border: `1px solid ${availColor}40`
                        }}>
                          {row.availableQty <= 0 && <AlertTriangle size={12} />}
                          {row.availableQty}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => openLedger(row)}
                          className="btn-outline"
                          style={{ padding: '5px 10px', borderRadius: 8, fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <History size={13} /> Thẻ kho
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {report && <Pagination page={report.page} totalPages={report.totalPages} onPageChange={setPage} />}
        </GlassCard>

        {/* Pending Orders Modal */}
        {(pendingOrdersModal.loading || pendingOrdersModal.data) && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.72)',
              backdropFilter: 'blur(6px)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20
            }}
            onClick={() => setPendingOrdersModal({ data: null, loading: false })}
          >
            <div
              className="glass-card"
              style={{
                width: '100%', maxWidth: 760, maxHeight: '85vh', overflowY: 'auto',
                padding: 26, borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)'
              }}
              onClick={e => e.stopPropagation()}
            >
              {pendingOrdersModal.loading || !pendingOrdersModal.data ? (
                <div style={{ padding: 32, textAlign: 'center' }}>Đang tải danh sách đơn hàng...</div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div>
                      <h3 style={{ margin: 0 }}>{pendingOrdersModal.data.productName} ({pendingOrdersModal.data.productCode})</h3>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        Chờ giao (Đang giao): <strong style={{ color: '#38bdf8' }}>{pendingOrdersModal.data.awaitingDeliveryQty}</strong> •{' '}
                        Chờ xác nhận: <strong style={{ color: '#fbbf24' }}>{pendingOrdersModal.data.pendingConfirmQty}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingOrdersModal({ data: null, loading: false })}
                      className="btn-outline"
                      style={{ padding: 6 }}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Mã đơn</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Nhóm</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Trạng thái</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Khách / Đại lý</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>SL giữ</th>
                        <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Ngày đặt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingOrdersModal.data.orders.map(o => (
                        <tr
                          key={o.orderId}
                          style={{
                            borderBottom: '1px solid rgba(255,255,255,0.05)',
                            background: pendingOrdersModal.focusBucket && o.bucket === pendingOrdersModal.focusBucket
                              ? 'rgba(99,102,241,0.08)'
                              : 'transparent'
                          }}
                        >
                          <td style={{ padding: '10px 8px', fontWeight: 700 }}>
                            <Link href={`/orders/${o.orderId}`} style={{ color: 'var(--accent-light)' }}>
                              #{o.orderId}
                            </Link>
                          </td>
                          <td style={{ padding: '10px 8px' }}>
                            <span style={{
                              padding: '2px 8px', borderRadius: 999, fontSize: '0.76rem', fontWeight: 600,
                              background: o.bucket === 'AWAITING_DELIVERY' ? 'rgba(56,189,248,0.14)' : 'rgba(245,158,11,0.14)',
                              color: o.bucket === 'AWAITING_DELIVERY' ? '#38bdf8' : '#fbbf24'
                            }}>
                              {o.bucket === 'AWAITING_DELIVERY' ? 'Chờ giao' : 'Chờ xác nhận'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>{o.status}</td>
                          <td style={{ padding: '10px 8px' }}>
                            {o.customerName || o.agencyName || '---'}
                            {o.customerName && o.agencyName ? ` (${o.agencyName})` : ''}
                          </td>
                          <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700 }}>{o.quantity}</td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            {o.orderDate ? new Date(o.orderDate).toLocaleString('vi-VN') : '---'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          </div>
        )}

        {/* Ledger Modal */}
        {ledgerModal.product && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.72)',
              backdropFilter: 'blur(6px)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20
            }}
            onClick={() => setLedgerModal({ product: null, items: [], loading: false })}
          >
            <div
              className="glass-card"
              style={{
                width: '100%', maxWidth: 820, maxHeight: '86vh', overflowY: 'auto',
                padding: 26, borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)'
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0 }}>Thẻ kho: {ledgerModal.product.productName}</h3>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Mã SP: {ledgerModal.product.productCode} • Thực tế hiện tại: <strong>{ledgerModal.product.actualQty}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLedgerModal({ product: null, items: [], loading: false })}
                  className="btn-outline"
                  style={{ padding: 6 }}
                >
                  <X size={18} />
                </button>
              </div>

              {ledgerModal.loading ? (
                <div style={{ padding: 32, textAlign: 'center' }}>Đang tải lịch sử thẻ kho...</div>
              ) : ledgerModal.items.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>Chưa có biến động nào được ghi nhận.</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Thời gian</th>
                      <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Chứng từ</th>
                      <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Kho</th>
                      <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Loại</th>
                      <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>Biến động</th>
                      <th style={{ padding: '8px', color: 'var(--text-muted)', textAlign: 'right' }}>Tồn sau</th>
                      <th style={{ padding: '8px', color: 'var(--text-muted)' }}>Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerModal.items.map(tx => (
                      <tr key={tx.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '9px 8px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {new Date(tx.createdAt).toLocaleString('vi-VN')}
                        </td>
                        <td style={{ padding: '9px 8px', fontWeight: 600, color: 'var(--accent-light)' }}>
                          {tx.documentCode}
                          {tx.orderId && (
                            <span style={{ marginLeft: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>(Đơn #{tx.orderId})</span>
                          )}
                        </td>
                        <td style={{ padding: '9px 8px' }}>{tx.warehouseName}</td>
                        <td style={{ padding: '9px 8px', color: 'var(--text-secondary)' }}>{tx.txType}</td>
                        <td style={{
                          padding: '9px 8px', textAlign: 'right', fontWeight: 700,
                          color: tx.quantityChange >= 0 ? '#34d399' : '#fb923c'
                        }}>
                          {tx.quantityChange >= 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                        </td>
                        <td style={{ padding: '9px 8px', textAlign: 'right', fontWeight: 700 }}>{tx.balanceAfter}</td>
                        <td style={{ padding: '9px 8px', color: 'var(--text-muted)' }}>{tx.note || '---'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </Main>
    </>
  );
}

