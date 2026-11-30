'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { orderApi, OrderDTO, OrderTimeoutConfig } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge, { BadgeType } from '@/components/ui/Badge';
import GlassCard from '@/components/ui/GlassCard';
import { Eye, Search, Filter, Plus, CheckCircle2, Truck, CreditCard, Settings, X, DollarSign } from 'lucide-react';
import Pagination from '@/components/ui/Pagination';

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterCase, setFilterCase] = useState<string>('ALL');
  const [filterSource, setFilterSource] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const canManageConfig = user?.roles.some(r => ['ROLE_ADMIN', 'ROLE_COMPANY'].includes(r));
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);
  const [timeoutConfig, setTimeoutConfig] = useState<OrderTimeoutConfig>({
    newOrderApprovalMinutes: 60,
    pendingOrderApprovalMinutes: 60,
    reorderCancelMinutes: 30,
  });
  const [timeoutLoading, setTimeoutLoading] = useState(false);
  const [timeoutSaving, setTimeoutSaving] = useState(false);
  const [timeoutError, setTimeoutError] = useState<string | null>(null);
  const [timeoutMessage, setTimeoutMessage] = useState<string | null>(null);

  const openTimeoutModal = async () => {
    setShowTimeoutModal(true);
    setTimeoutLoading(true);
    setTimeoutError(null);
    setTimeoutMessage(null);
    try {
      const cfg = await orderApi.getOrderTimeoutConfig();
      setTimeoutConfig(cfg);
    } catch (error) {
      setTimeoutError('Không thể tải cấu hình hiện tại. Vui lòng thử lại.');
    } finally {
      setTimeoutLoading(false);
    }
  };

  const handleSaveTimeout = async () => {
    if (timeoutSaving) return;
    const values = [timeoutConfig.newOrderApprovalMinutes, timeoutConfig.pendingOrderApprovalMinutes, timeoutConfig.reorderCancelMinutes];
    if (values.some(v => !Number.isInteger(v) || v < 1 || v > 1440)) {
      setTimeoutError('Vui lòng nhập giá trị từ 1 đến 1440 phút cho cả 3 mục.');
      return;
    }
    setTimeoutSaving(true);
    setTimeoutError(null);
    setTimeoutMessage(null);
    try {
      await orderApi.saveOrderTimeoutConfig(timeoutConfig);
      setTimeoutMessage('Đã lưu cấu hình thời gian chờ thành công.');
    } catch (error) {
      setTimeoutError('Lưu cấu hình thất bại: ' + error);
    } finally {
      setTimeoutSaving(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = (user.roles.includes('ROLE_ADMIN') || user.roles.includes('ROLE_COMPANY'))
        ? await orderApi.getAll()
        : await orderApi.getMyOrders();
      setOrders(data);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    let type: BadgeType = 'info';
    let label = status;

    switch (status) {
      case 'DRAFT':
        type = 'info';
        label = 'Nháp';
        break;
      case 'PENDING_APPROVAL':
        type = 'warning';
        label = 'Chờ duyệt';
        break;
      case 'PENDING_CONFIRMATION':
        type = 'warning';
        label = 'Chờ xác nhận';
        break;
      case 'CONFIRMED':
        type = 'info';
        label = 'Đã xác nhận';
        break;
      case 'PACKING':
        type = 'primary';
        label = 'Soạn hàng';
        break;
      case 'DELIVERING':
      case 'SHIPPING':
        type = 'primary';
        label = 'Đang giao hàng';
        break;
      case 'DELIVERED':
      case 'COMPLETED':
        type = 'success';
        label = 'Đã giao hàng';
        break;
      case 'CANCELLED':
        type = 'error';
        label = 'Đã hủy';
        break;
      case 'DELETED':
        type = 'info';
        label = 'Đã xóa';
        break;
      case 'PENDING_PAYMENT':
        type = 'warning';
        label = 'Chờ thanh toán';
        break;
      case 'RETURNED':
        type = 'error';
        label = 'Đã trả hàng';
        break;
      default:
        type = 'info';
        label = status;
        break;
    }
    return <Badge label={label} type={type} />;
  };

  const getCaseBadge = (primaryCase?: string) => {
    if (!primaryCase || primaryCase === 'Thỏa điều kiện') {
      return <Badge label="Thỏa điều kiện" type="success" />;
    }
    if (primaryCase === 'Nợ quá hạn') {
      return <Badge label="Nợ quá hạn" type="error" />;
    }
    if (primaryCase === 'Vượt hạn mức khả dụng') {
      return <Badge label="Vượt HMKD" type="warning" />;
    }
    if (primaryCase === 'Kỳ hạn nợ = 0') {
      return <Badge label="Kỳ hạn nợ = 0" type="warning" />;
    }
    if (primaryCase === 'Hỗ trợ phí giao hàng') {
      return <Badge label="Hỗ trợ phí ship" type="primary" />;
    }
    return <Badge label={primaryCase} type="info" />;
  };

  const getOrderSourceLabel = (source?: string) => {
    if (!source) return 'CMS';
    const normalized = source.toUpperCase();
    if (normalized === 'APP' || normalized === 'MOBILE') return 'App';
    if (normalized === 'WEB' || normalized === 'NVKD' || normalized === 'CMS') return 'CMS';
    return source;
  };

  const filteredOrders = orders.filter(o => {
    const matchesStatus = filterStatus === 'ALL' || o.status === filterStatus;
    const matchesCase = filterCase === 'ALL' || o.primaryCase === filterCase;
    const matchesSource = filterSource === 'ALL' || getOrderSourceLabel(o.orderSource) === filterSource;
    const searchLow = searchTerm.toLowerCase();
    const matchesSearch =
      o.id.toString().includes(searchLow) ||
      (o.orderCode && o.orderCode.toLowerCase().includes(searchLow)) ||
      (o.customerName && o.customerName.toLowerCase().includes(searchLow)) ||
      (o.buyerName && o.buyerName.toLowerCase().includes(searchLow)) ||
      (o.agencyName && o.agencyName.toLowerCase().includes(searchLow));
    return matchesStatus && matchesCase && matchesSource && matchesSearch;
  });

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const paginatedOrders = filteredOrders.slice(page * pageSize, (page + 1) * pageSize);

  const columns: Column<OrderDTO>[] = [
    {
      header: 'Mã đơn',
      key: 'id',
      render: (o) => (
        <div>
          <strong style={{ color: 'var(--primary)' }}>{o.orderCode || `#${o.id}`}</strong>
          {o.orderCode && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: #{o.id}</div>}
        </div>
      )
    },
    {
      header: 'Ngày đặt',
      key: 'orderDate',
      render: (o) => new Date(o.orderDate).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
    },
    {
      header: 'Khách hàng (Đại lý)',
      key: 'agencyName',
      render: (o) => o.agencyName || <span style={{ color: 'var(--text-muted)' }}>Trực tiếp</span>
    },
    {
      header: 'Người mua (NM)',
      key: 'buyerName',
      render: (o) => (
        <div>
          <div>{o.buyerName || o.customerName || '—'}</div>
          {o.buyerTaxCode && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>MST: {o.buyerTaxCode}</div>}
        </div>
      )
    },
    {
      header: 'Trường hợp',
      key: 'primaryCase',
      align: 'center',
      render: (o) => getCaseBadge(o.primaryCase)
    },
    {
      header: 'Phí ship',
      key: 'shippingFee',
      align: 'right',
      render: (o) => (
        <div>
          <span>{(o.shippingFee || o.deliveryFee || 0).toLocaleString()}đ</span>
          {o.shippingRefundAmount && o.shippingRefundAmount > 0 ? (
            <div style={{ fontSize: '0.75rem', color: 'var(--success)' }}>Hoàn: -{o.shippingRefundAmount.toLocaleString()}đ</div>
          ) : null}
        </div>
      )
    },
    {
      header: 'Tổng tiền',
      key: 'totalAmount',
      align: 'right',
      render: (o) => <strong style={{ color: 'var(--primary-dark, #4f46e5)' }}>{o.totalAmount?.toLocaleString()}đ</strong>
    },
    {
      header: 'Nguồn',
      key: 'orderSource',
      align: 'center',
      render: (o) => (
        <span style={{
          display: 'inline-block',
          padding: '2px 8px',
          borderRadius: 6,
          fontSize: '0.8rem',
          fontWeight: 600,
          background: getOrderSourceLabel(o.orderSource) === 'App' ? '#e0e7ff' : '#f3f4f6',
          color: getOrderSourceLabel(o.orderSource) === 'App' ? '#3730a3' : '#374151'
        }}>
          {getOrderSourceLabel(o.orderSource)}
        </span>
      )
    },
    {
      header: 'Trạng thái',
      key: 'status',
      align: 'center',
      render: (o) => getStatusBadge(o.status)
    },
    {
      header: 'Thao tác',
      key: 'actions',
      align: 'right',
      render: (o) => (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Link href={`/orders/${o.id}`} className="btn-icon" title="Xem chi tiết đơn hàng">
            <Eye size={18} />
          </Link>
        </div>
      )
    }
  ];

  return (
    <div className="container" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ marginBottom: 4, fontSize: '1.75rem', fontWeight: 700 }}>Quản lý đơn hàng</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Theo dõi luồng đơn hàng, trạng thái duyệt và đồng bộ công nợ</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {canManageConfig && (
            <>
              <Link
                href="/orders/shipping-fees"
                className="btn-secondary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: 8,
                  textDecoration: 'none',
                  border: '1px solid var(--border-color)',
                  fontWeight: 500
                }}
              >
                <DollarSign size={18} />
                Phí giao hàng & Hoàn phí
              </Link>
              <button
                onClick={openTimeoutModal}
                className="btn-settings"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid var(--border-color)',
                  background: 'none',
                  cursor: 'pointer',
                  fontWeight: 500
                }}
              >
                <Settings size={18} />
                Thời gian chờ
              </button>
            </>
          )}
          <Link
            href="/orders/create"
            className="btn-primary"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              borderRadius: 8,
              textDecoration: 'none',
              background: 'var(--primary, #4f46e5)',
              color: '#fff',
              fontWeight: 600
            }}
          >
            <Plus size={18} />
            Tạo đơn mới
          </Link>
        </div>
      </div>

      <GlassCard style={{ marginBottom: 20, padding: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 260, position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Tìm theo Mã đơn, Đại lý, Người mua, MST..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 38px',
                borderRadius: 8,
                border: '1px solid var(--border-color)',
                outline: 'none',
                fontSize: '0.9rem'
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Trạng thái:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid var(--border-color)',
                fontSize: '0.85rem'
              }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="DRAFT">Nháp</option>
              <option value="PENDING_APPROVAL">Chờ duyệt (CMS)</option>
              <option value="PENDING_CONFIRMATION">Chờ xác nhận (App)</option>
              <option value="CONFIRMED">Đã xác nhận</option>
              <option value="PACKING">Soạn hàng</option>
              <option value="DELIVERING">Đang giao hàng</option>
              <option value="DELIVERED">Đã giao hàng</option>
              <option value="CANCELLED">Đã hủy</option>
              <option value="DELETED">Đã xóa</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Trường hợp:</span>
            <select
              value={filterCase}
              onChange={(e) => setFilterCase(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid var(--border-color)',
                fontSize: '0.85rem'
              }}
            >
              <option value="ALL">Tất cả trường hợp</option>
              <option value="Thỏa điều kiện">Thỏa điều kiện</option>
              <option value="Nợ quá hạn">Nợ quá hạn</option>
              <option value="Vượt hạn mức khả dụng">Vượt HMKD</option>
              <option value="Kỳ hạn nợ = 0">Kỳ hạn nợ = 0</option>
              <option value="Hỗ trợ phí giao hàng">Hỗ trợ phí giao hàng</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Nguồn:</span>
            <select
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid var(--border-color)',
                fontSize: '0.85rem'
              }}
            >
              <option value="ALL">Tất cả nguồn</option>
              <option value="App">App</option>
              <option value="CMS">CMS</option>
            </select>
          </div>
        </div>
      </GlassCard>

      <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
        <DataTable
          columns={columns}
          data={paginatedOrders}
          loading={loading}
          emptyMessage="Không tìm thấy đơn hàng nào phù hợp điều kiện lọc."
        />
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </GlassCard>

      {/* Modal Timeout Config */}
      {showTimeoutModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: 'var(--bg-card, #fff)', borderRadius: 12, padding: 24,
            maxWidth: 480, width: '90%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0 }}>Cấu hình thời gian chờ đơn hàng</h3>
              <button onClick={() => setShowTimeoutModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            {timeoutError && <div style={{ color: 'red', marginBottom: 12, fontSize: '0.85rem' }}>{timeoutError}</div>}
            {timeoutMessage && <div style={{ color: 'green', marginBottom: 12, fontSize: '0.85rem' }}>{timeoutMessage}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Thời gian chờ duyệt đơn mới (phút):</label>
                <input
                  type="number"
                  value={timeoutConfig.newOrderApprovalMinutes}
                  onChange={(e) => setTimeoutConfig({ ...timeoutConfig, newOrderApprovalMinutes: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 4 }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Thời gian chờ xác nhận công nợ (phút):</label>
                <input
                  type="number"
                  value={timeoutConfig.pendingOrderApprovalMinutes}
                  onChange={(e) => setTimeoutConfig({ ...timeoutConfig, pendingOrderApprovalMinutes: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 4 }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Thời gian hủy/đặt lại từ App (phút):</label>
                <input
                  type="number"
                  value={timeoutConfig.reorderCancelMinutes}
                  onChange={(e) => setTimeoutConfig({ ...timeoutConfig, reorderCancelMinutes: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 4 }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button onClick={() => setShowTimeoutModal(false)} className="btn-secondary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                Đóng
              </button>
              <button onClick={handleSaveTimeout} disabled={timeoutSaving} className="btn-primary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                {timeoutSaving ? 'Đang lưu...' : 'Lưu cấu hình'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
