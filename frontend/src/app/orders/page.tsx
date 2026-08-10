'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { orderApi, OrderDTO, OrderTimeoutConfig } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge, { BadgeType } from '@/components/ui/Badge';
import GlassCard from '@/components/ui/GlassCard';
import { Eye, Search, Filter, Plus, CheckCircle2, Truck, CreditCard, Settings, X } from 'lucide-react';
import Pagination from '@/components/ui/Pagination';

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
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
      // If Admin/Company, we can get all. But getMyOrders should also work and handle role-based filtering on backend.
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
      case 'NEW':
      case 'PENDING':
        type = 'warning';
        label = 'Chờ xử lý';
        break;
      case 'PROCESSING':
        type = 'primary';
        label = 'Đang xử lý';
        break;
      case 'SHIPPING':
        type = 'primary';
        label = 'Đang giao hàng';
        break;
      case 'PENDING_PAYMENT':
        type = 'info';
        label = 'Chờ thanh toán';
        break;
      case 'COMPLETED':
        type = 'success';
        label = 'Hoàn thành';
        break;
      case 'CANCELLED':
        type = 'error';
        label = 'Đã hủy';
        break;
      case 'RETURNED':
        type = 'error';
        label = 'Đã trả hàng';
        break;
    }
    return <Badge label={label} type={type} />;
  };

  const getOrderTypeLabel = (type?: string) => {
    return type === 'HEN_GIAO' ? 'Hẹn giao' : 'Giao ngay';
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
    const matchesSearch = o.id.toString().includes(searchTerm) ||
      o.customerName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const paginatedOrders = filteredOrders.slice(page * pageSize, (page + 1) * pageSize);

  const columns: Column<OrderDTO>[] = [
    { header: 'Mã đơn', key: 'id', render: (o) => <strong>#{o.id}</strong> },
    { header: 'Ngày đặt', key: 'orderDate', render: (o) => new Date(o.orderDate).toLocaleDateString('vi-VN') },
    { header: 'Người mua', key: 'customerName' },
    { header: 'Khách hàng xử lý', key: 'agencyName', render: (o) => o.agencyName || <span style={{ color: 'var(--text-muted)' }}>Trực tiếp</span> },
    { header: 'Người tạo', key: 'createdByName', render: (o) => o.createdByName || 'N/A' },
    { header: 'Nguồn', key: 'orderSource', align: 'center', render: (o) => getOrderSourceLabel(o.orderSource) },
    { header: 'Loại', key: 'orderType', align: 'center', render: (o) => getOrderTypeLabel(o.orderType) },
    { header: 'Tổng tiền', key: 'totalAmount', align: 'right', render: (o) => <span style={{ fontWeight: 600 }}>{o.totalAmount?.toLocaleString()}đ</span> },
    { header: 'Trạng thái', key: 'status', align: 'center', render: (o) => getStatusBadge(o.status) },
    {
      header: 'Cập nhật',
      key: 'updatedDate',
      render: (o) => o.updatedDate ? new Date(o.updatedDate).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '---'
    },
    {
      header: 'Thao tác',
      key: 'actions',
      align: 'right',
      render: (o) => {
        const canUpdate = user?.roles.some(r => ['ROLE_ADMIN', 'ROLE_COMPANY'].includes(r));
        return (
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            {canUpdate && (o.status === 'PENDING' || o.status === 'NEW') && (
              <button
                onClick={() => handleUpdateStatus(o.id, 'PROCESSING')}
                className="btn-quick-success"
                title="Xác nhận & Xử lý"
              >
                <CheckCircle2 size={16} />
              </button>
            )}
            {canUpdate && o.status === 'PROCESSING' && (
              <button
                onClick={() => handleUpdateStatus(o.id, 'COMPLETED')}
                className="btn-quick-success"
                title="Hoàn thành"
              >
                <Truck size={16} />
              </button>
            )}
            {canUpdate && o.status === 'PENDING_PAYMENT' && (
              <button
                onClick={() => handleConfirmPayment(o.id)}
                className="btn-quick-success"
                title="Xác nhận thanh toán"
              >
                <CreditCard size={16} />
              </button>
            )}
            <Link href={`/orders/${o.id}`} className="btn-icon" title="Xem chi tiết">
              <Eye size={18} />
            </Link>
          </div>
        );
      }
    }
  ];

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    if (!confirm(`Bạn có chắc muốn chuyển trạng thái đơn hàng sang ${newStatus}?`)) return;
    try {
      await orderApi.updateStatus(id, newStatus);
      fetchOrders();
    } catch (error) {
      alert('Cập nhật thất bại: ' + error);
    }
  };

  const handleConfirmPayment = async (id: number) => {
    if (!confirm('Xác nhận thanh toán cho đơn hàng này?')) return;
    try {
      await orderApi.confirmPayment(id);
      fetchOrders();
    } catch (error) {
      alert('Xác nhận thanh toán thất bại: ' + error);
    }
  };

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Quản lý đơn hàng</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Theo dõi và xử lý đơn hàng của hệ thống</p>
        </div>
        {(canManageConfig || user?.roles.includes('ROLE_COMPANY') || user?.roles.includes('ROLE_AGENCY') || user?.roles.includes('ROLE_ADMIN')) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {canManageConfig && (
              <button
                onClick={openTimeoutModal}
                className="btn-settings"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Settings size={18} />
                Thiết lập thời gian chờ
              </button>
            )}
            {(user?.roles.includes('ROLE_COMPANY') || user?.roles.includes('ROLE_AGENCY') || user?.roles.includes('ROLE_ADMIN')) && (
              <Link href="/orders/create" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={18} />
                Tạo đơn mới
              </Link>
            )}
          </div>
        )}
      </div>

      <GlassCard style={{ padding: 20, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Tìm theo mã đơn, Người mua..."
              className="form-input"
              style={{ paddingLeft: 40 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Filter size={18} style={{ color: 'var(--text-muted)' }} />
            <select
              className="form-input"
              style={{ width: 180 }}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="NEW">Mới / Chờ xử lý</option>
              <option value="PROCESSING">Đang xử lý</option>
              <option value="SHIPPING">Đang giao hàng</option>
              <option value="PENDING_PAYMENT">Chờ thanh toán</option>
              <option value="COMPLETED">Hoàn thành</option>
              <option value="CANCELLED">Đã hủy</option>
              <option value="RETURNED">Đã trả hàng</option>
            </select>
          </div>
        </div>
      </GlassCard>

      <DataTable
        data={paginatedOrders}
        columns={columns}
        loading={loading}
        emptyMessage="Không tìm thấy đơn hàng nào"
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {showTimeoutModal && (
        <div className="modal-overlay" onClick={() => !timeoutSaving && setShowTimeoutModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                  Thiết lập thời gian chờ đơn hàng
                </h3>
                <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Cấu hình thời gian hệ thống tự động duyệt hoặc hủy đơn hàng
                </p>
              </div>
              <button
                onClick={() => setShowTimeoutModal(false)}
                className="modal-close"
                disabled={timeoutSaving}
                title="Đóng"
              >
                <X size={20} />
              </button>
            </div>

            {timeoutLoading ? (
              <div className="modal-loading">
                <div className="spinner" />
              </div>
            ) : (
              <div className="modal-body">
                {timeoutError && !timeoutMessage && (
                  <div className="modal-alert error">{timeoutError}</div>
                )}
                {timeoutMessage && (
                  <div className="modal-alert success">{timeoutMessage}</div>
                )}

                <div className="timeout-field">
                  <label className="timeout-label">
                    Thời gian duyệt đơn chờ xác nhận <span className="timeout-unit">(phút)</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    className="form-input"
                    value={timeoutConfig.newOrderApprovalMinutes}
                    onChange={e => setTimeoutConfig({ ...timeoutConfig, newOrderApprovalMinutes: Number(e.target.value) })}
                  />
                  <p className="timeout-hint">
                    Đơn ở trạng thái <strong>chờ xác nhận</strong> quá thời gian này đơn sẽ tự động hủy và hoàn kho.
                  </p>
                </div>

                <div className="timeout-field">
                  <label className="timeout-label">
                    Thời gian duyệt đơn chờ duyệt <span className="timeout-unit">(phút)</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    className="form-input"
                    value={timeoutConfig.pendingOrderApprovalMinutes}
                    onChange={e => setTimeoutConfig({ ...timeoutConfig, pendingOrderApprovalMinutes: Number(e.target.value) })}
                  />
                  <p className="timeout-hint">
                    Đơn ở trạng thái <strong>chờ duyệt</strong> quá thời gian này sẽ được tự động hủy và hoàn kho.
                  </p>
                </div>

                <div className="timeout-field">
                  <label className="timeout-label">
                    Thời gian hủy đặt lại từ App <span className="timeout-unit">(phút)</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    className="form-input"
                    value={timeoutConfig.reorderCancelMinutes}
                    onChange={e => setTimeoutConfig({ ...timeoutConfig, reorderCancelMinutes: Number(e.target.value) })}
                  />
                  <p className="timeout-hint">
                    Khoảng thời gian cho phép khách hàng <strong>Đặt lại</strong> (hủy đơn cũ & copy sang giỏ hàng)
                    trên App kể từ lúc đặt hàng.
                  </p>
                </div>
              </div>
            )}

            <div className="modal-footer">
              <button
                onClick={() => setShowTimeoutModal(false)}
                className="modal-btn cancel"
                disabled={timeoutSaving}
              >
                Hủy
              </button>
              <button
                onClick={handleSaveTimeout}
                className="modal-btn save"
                disabled={timeoutSaving || timeoutLoading}
              >
                {timeoutSaving ? 'Đang lưu...' : 'Lưu cài đặt'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .btn-primary {
          padding: 10px 20px;
          background: var(--primary);
          color: white;
          border: none;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          text-decoration: none;
        }
        .btn-primary:hover {
          background: var(--primary-dark);
        }
        .btn-settings {
          padding: 10px 20px;
          background: rgba(99,102,241,0.1);
          color: var(--accent);
          border: 1px solid rgba(99,102,241,0.3);
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-settings:hover {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.55);
          backdrop-filter: blur(2px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 16px;
        }
        .modal-box {
          width: 100%;
          max-width: 520px;
          max-height: 90vh;
          overflow-y: auto;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 16px;
          box-shadow: 0 24px 48px rgba(0,0,0,0.45);
        }
        .modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border);
        }
        .modal-close {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: var(--bg-secondary);
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s;
        }
        .modal-close:hover {
          background: rgba(239,68,68,0.1);
          color: #ef4444;
          border-color: rgba(239,68,68,0.4);
        }
        .modal-body {
          padding: 20px 24px;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .modal-loading {
          padding: 40px;
          display: flex;
          justify-content: center;
        }
        .spinner {
          width: 28px;
          height: 28px;
          border: 3px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        .modal-alert {
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 500;
        }
        .modal-alert.error {
          background: rgba(239,68,68,0.12);
          border: 1px solid rgba(239,68,68,0.3);
          color: #ef4444;
        }
        .modal-alert.success {
          background: rgba(16,185,129,0.12);
          border: 1px solid rgba(16,185,129,0.3);
          color: #10b981;
        }
        .timeout-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .timeout-label {
          font-size: 0.88rem;
          font-weight: 600;
          color: var(--text-primary);
        }
        .timeout-unit {
          color: var(--text-muted);
          font-weight: 500;
        }
        .timeout-hint {
          margin: 0;
          font-size: 0.78rem;
          color: var(--text-secondary);
          line-height: 1.5;
        }
        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 16px 24px;
          border-top: 1px solid var(--border);
        }
        .modal-btn {
          padding: 10px 24px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .modal-btn.cancel {
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          color: var(--text-secondary);
        }
        .modal-btn.cancel:hover {
          color: var(--text-primary);
          border-color: var(--text-muted);
        }
        .modal-btn.save {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border: none;
          color: white;
          box-shadow: 0 4px 14px rgba(99,102,241,0.4);
        }
        .modal-btn.save:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          box-shadow: none;
        }
        .modal-btn.cancel:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .modal-box .form-input {
          width: 100%;
          padding: 10px 14px;
          border-radius: 8px;
          border: 1.5px solid var(--border);
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 0.95rem;
          outline: none;
          transition: border-color 0.2s;
        }
        .modal-box .form-input:focus {
          border-color: var(--accent);
        }
        .modal-box .form-input::placeholder {
          color: var(--text-muted);
        }
        .btn-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--border);
          color: var(--text-secondary);
          transition: all 0.2s;
        }
        .btn-icon:hover {
          background: var(--primary-light);
          color: white;
          border-color: var(--primary);
        }
        .btn-quick-success {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: rgba(34, 197, 94, 0.1);
          border: 1px solid rgba(34, 197, 94, 0.2);
          color: #22c55e;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-quick-success:hover {
          background: #22c55e;
          color: white;
          border-color: #22c55e;
        }
      `}</style>
    </div>
  );
}

