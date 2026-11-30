'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  orderApi,
  OrderDTO,
  OrderStatusHistoryDTO,
  customerApi,
  inventoryApi,
  InventoryDocumentSummaryDTO,
} from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import GlassCard from '@/components/ui/GlassCard';
import Badge, { BadgeType } from '@/components/ui/Badge';
import { 
  ArrowLeft, 
  Package, 
  Truck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  MapPin, 
  User, 
  Phone,
  FileText,
  CreditCard,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Tag,
  ShoppingBag,
  Warehouse,
  Send,
  Check,
  X,
  AlertCircle
} from 'lucide-react';

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [history, setHistory] = useState<OrderStatusHistoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showHistoryDetails, setShowHistoryDetails] = useState(false);
  const [inventoryDocs, setInventoryDocs] = useState<InventoryDocumentSummaryDTO[]>([]);

  // Dialog state for approval/cancel reason
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState<'REQUEST_APPROVAL' | 'REJECT_APPROVAL' | 'CANCEL' | null>(null);
  const [dialogReason, setDialogReason] = useState('');

  // Payment Modal state for debt / credit release
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentNote, setPaymentNote] = useState<string>('');

  const isWarehouseManager = user?.roles?.some(
    (r: string) => r === 'ROLE_ADMIN' || r === 'ROLE_COMPANY'
  );

  useEffect(() => {
    if (id) fetchOrder();
  }, [id]);

  useEffect(() => {
    if (id && isWarehouseManager) {
      inventoryApi.getDocumentsByOrder(Number(id))
        .then(setInventoryDocs)
        .catch(() => setInventoryDocs([]));
    }
  }, [id, isWarehouseManager]);

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const data = await orderApi.getById(Number(id));
      setOrder(data);
      try {
        const histData = await orderApi.getHistory(Number(id));
        setHistory(histData || []);
      } catch (e) {
        console.error('Failed to fetch order history', e);
      }
    } catch (error) {
      console.error('Failed to fetch order', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    let type: BadgeType = 'info';
    let label = status;

    switch (status) {
      case 'DRAFT': type = 'info'; label = 'Nháp'; break;
      case 'PENDING_APPROVAL': type = 'warning'; label = 'Chờ duyệt'; break;
      case 'PENDING_CONFIRMATION': type = 'warning'; label = 'Chờ xác nhận'; break;
      case 'CONFIRMED': type = 'info'; label = 'Đã xác nhận'; break;
      case 'PACKING': type = 'primary'; label = 'Soạn hàng'; break;
      case 'DELIVERING':
      case 'SHIPPING': type = 'primary'; label = 'Đang giao hàng'; break;
      case 'DELIVERED':
      case 'COMPLETED': type = 'success'; label = 'Đã giao hàng'; break;
      case 'CANCELLED': type = 'error'; label = 'Đã hủy'; break;
      case 'DELETED': type = 'info'; label = 'Đã xóa'; break;
      case 'PENDING_PAYMENT': type = 'warning'; label = 'Chờ thanh toán'; break;
      case 'RETURNED': type = 'error'; label = 'Đã trả hàng'; break;
      default: type = 'info'; label = status; break;
    }
    return <Badge label={label} type={type} />;
  };

  const handleAction = async (actionType: string) => {
    if (!order) return;
    setActionLoading(true);
    try {
      switch (actionType) {
        case 'CONFIRM_DRAFT':
          await orderApi.confirmDraft(order.id);
          alert('Xác nhận đơn hàng Nháp thành công!');
          break;
        case 'APPROVE':
          await orderApi.approve(order.id);
          alert('Duyệt đơn hàng thành công!');
          break;
        case 'CONFIRM_APP_PENDING':
          await orderApi.confirmAppPending(order.id);
          alert('Xác nhận đơn hàng sau đối soát nợ thành công!');
          break;
        case 'CONFIRM_PACKING':
          await orderApi.confirmPacking(order.id);
          alert('Đơn hàng đã chuyển sang trạng thái Soạn hàng!');
          break;
        case 'CONFIRM_DELIVERING':
          await orderApi.confirmDelivering(order.id);
          alert('Đơn hàng chuyển sang Đang giao hàng & ĐÃ GHI NHẬN CÔNG NỢ thành công!');
          break;
        case 'CONFIRM_DELIVERED':
          await orderApi.confirmDelivered(order.id);
          alert('Xác nhận đã giao hàng thành công!');
          break;
        default:
          break;
      }
      fetchOrder();
    } catch (err: any) {
      alert('Thao tác thất bại: ' + (err?.message || err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDialogSubmit = async () => {
    if (!order || !dialogAction) return;
    setActionLoading(true);
    try {
      if (dialogAction === 'REQUEST_APPROVAL') {
        await orderApi.requestApproval(order.id, dialogReason);
        alert('Đã gửi yêu cầu duyệt đơn hàng!');
      } else if (dialogAction === 'REJECT_APPROVAL') {
        await orderApi.reject(order.id, dialogReason);
        alert('Đã từ chối duyệt đơn hàng!');
      } else if (dialogAction === 'CANCEL') {
        if (!dialogReason.trim()) {
          alert('Bắt buộc phải nhập lý do hủy đơn hàng!');
          setActionLoading(false);
          return;
        }
        await orderApi.cancel(order.id, dialogReason);
        alert('Đã hủy đơn hàng thành công!');
      }
      setDialogOpen(false);
      setDialogReason('');
      fetchOrder();
    } catch (err: any) {
      alert('Thao tác thất bại: ' + (err?.message || err));
    } finally {
      setActionLoading(false);
    }
  };

  const openPaymentModal = (suggestedAmount?: number, defaultNote?: string) => {
    const defaultAmt = suggestedAmount !== undefined 
      ? suggestedAmount 
      : (order?.currentOverLimitAmount && order.currentOverLimitAmount > 0 
          ? order.currentOverLimitAmount 
          : order?.totalAmount ?? 0);
    setPaymentAmount(defaultAmt);
    setPaymentNote(defaultNote ?? (order?.paymentNoticeNote || ''));
    setPaymentModalOpen(true);
  };

  const handleRecordPaymentSubmit = async () => {
    if (!order) return;
    if (!paymentAmount || paymentAmount <= 0) {
      alert('Vui lòng nhập số tiền thanh toán hợp lệ (> 0đ)!');
      return;
    }
    setActionLoading(true);
    try {
      await orderApi.recordOrderPayment(order.id, paymentAmount, paymentNote);
      alert(`Đã ghi nhận giao dịch thanh toán ${paymentAmount.toLocaleString()}đ thành công! Hạn mức khả dụng đã được giải tỏa.`);
      setPaymentModalOpen(false);
      fetchOrder();
    } catch (err: any) {
      alert('Thao tác thất bại: ' + (err?.message || err));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="container" style={{ padding: 24 }}>Đang tải chi tiết đơn hàng...</div>;
  if (!order) return <div className="container" style={{ padding: 24 }}>Không tìm thấy đơn hàng.</div>;

  const isDeliveringOrCompleted = order.status === 'DELIVERING' || order.status === 'DELIVERED' || order.status === 'COMPLETED' || order.status === 'SHIPPING';

  return (
    <div className="container" style={{ padding: '24px' }}>
      {/* Back button */}
      <div style={{ marginBottom: 20 }}>
        <button 
          onClick={() => router.back()} 
          style={{ 
            display: 'inline-flex', alignItems: 'center', gap: 8, 
            background: 'none', border: 'none', color: 'var(--text-secondary)',
            cursor: 'pointer', fontSize: '0.95rem', fontWeight: 500
          }}
        >
          <ArrowLeft size={18} />
          Quay lại danh sách đơn hàng
        </button>
      </div>

      {/* Header Info & Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>
              Đơn hàng {order.orderCode || `#${order.id}`}
            </h1>
            {getStatusBadge(order.status)}
            {order.primaryCase && (
              <Badge label={order.primaryCase} type={order.primaryCase === 'Thỏa điều kiện' ? 'success' : 'warning'} />
            )}
            {isDeliveringOrCompleted && (
              <span style={{
                background: '#dcfce7', color: '#15803d', padding: '3px 10px',
                borderRadius: 20, fontSize: '0.8rem', fontWeight: 600, border: '1px solid #bbf7d0'
              }}>
                ✓ Đã ghi nhận công nợ
              </span>
            )}
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
            Ngày đặt: <strong>{order.orderDate ? new Date(order.orderDate).toLocaleString('vi-VN') : '—'}</strong>
            {order.createdByName && <> • Người tạo: <strong>{order.createdByName}</strong></>}
            {order.orderSource && <> • Nguồn: <strong>{order.orderSource}</strong></>}
          </p>
          {order.blockingReasons && (
            <div style={{ marginTop: 8, color: '#b45309', fontSize: '0.85rem', background: '#fef3c7', padding: '4px 10px', borderRadius: 6, display: 'inline-block' }}>
              ⚠️ Trường hợp vướng: <strong>{order.blockingReasons}</strong>
            </div>
          )}
        </div>

        {/* Action Buttons Matrix */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {order.status === 'DRAFT' && (
            <>
              <button
                className="btn btn-primary"
                onClick={() => handleAction('CONFIRM_DRAFT')}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#4f46e5', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Xác nhận
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => { setDialogAction('REQUEST_APPROVAL'); setDialogOpen(true); }}
                disabled={actionLoading}
                style={{ padding: '8px 16px', borderRadius: 8, fontWeight: 500, cursor: 'pointer' }}
              >
                Yêu cầu duyệt
              </button>
            </>
          )}

          {order.status === 'PENDING_APPROVAL' && (
            <>
              <button
                className="btn btn-success"
                onClick={() => handleAction('APPROVE')}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#16a34a', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Duyệt đơn
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => { setDialogAction('REJECT_APPROVAL'); setDialogOpen(true); }}
                disabled={actionLoading}
                style={{ padding: '8px 16px', borderRadius: 8, fontWeight: 500, cursor: 'pointer' }}
              >
                Từ chối duyệt
              </button>
            </>
          )}

          {order.status === 'PENDING_CONFIRMATION' && (
            <>
              {order.paymentNotified ? (
                <button
                  className="btn btn-success"
                  onClick={() => openPaymentModal(order.paymentNotifiedAmount || order.totalAmount, order.paymentNoticeNote || 'Đại lý báo đã chuyển khoản')}
                  disabled={actionLoading}
                  style={{ padding: '8px 16px', background: '#16a34a', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
                >
                  💳 Xác nhận thanh toán ({(order.paymentNotifiedAmount || order.totalAmount).toLocaleString()}đ)
                </button>
              ) : (
                <button
                  className="btn btn-secondary"
                  onClick={() => openPaymentModal()}
                  disabled={actionLoading}
                  style={{ padding: '8px 16px', background: '#0284c7', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
                >
                  ➕ Tạo giao dịch thanh toán
                </button>
              )}
              <button
                className="btn btn-primary"
                onClick={() => handleAction('CONFIRM_APP_PENDING')}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#4f46e5', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Xác nhận (đã trả nợ)
              </button>
              <button
                className="btn btn-danger"
                onClick={() => { setDialogAction('CANCEL'); setDialogOpen(true); }}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#dc2626', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Hủy đơn
              </button>
            </>
          )}

          {order.status === 'CONFIRMED' && (
            <>
              <button
                className="btn btn-primary"
                onClick={() => handleAction('CONFIRM_PACKING')}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#4f46e5', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Xác nhận soạn hàng
              </button>
              <button
                className="btn btn-danger"
                onClick={() => { setDialogAction('CANCEL'); setDialogOpen(true); }}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#dc2626', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Hủy đơn
              </button>
            </>
          )}

          {order.status === 'PACKING' && (
            <>
              <button
                className="btn btn-primary"
                onClick={() => handleAction('CONFIRM_DELIVERING')}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#2563eb', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Xác nhận giao hàng (Ghi nhận nợ)
              </button>
              <button
                className="btn btn-danger"
                onClick={() => { setDialogAction('CANCEL'); setDialogOpen(true); }}
                disabled={actionLoading}
                style={{ padding: '8px 16px', background: '#dc2626', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Hủy đơn
              </button>
            </>
          )}

          {order.status === 'DELIVERING' && (
            <button
              className="btn btn-success"
              onClick={() => handleAction('CONFIRM_DELIVERED')}
              disabled={actionLoading}
              style={{ padding: '8px 16px', background: '#16a34a', color: '#fff', borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
            >
              Xác nhận đã giao hàng
            </button>
          )}
        </div>
      </div>

      {/* Thông báo Đại lý báo chuyển khoản */}
      {order.paymentNotified && (
        <div style={{
          marginBottom: 20,
          padding: '16px 20px',
          background: 'linear-gradient(135deg, rgba(37,99,235,0.08), rgba(59,130,246,0.15))',
          border: '1px solid #3b82f6',
          borderRadius: 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1d4ed8', fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>
              <CheckCircle2 size={22} color="#2563eb" />
              Đại lý đã báo hoàn tất chuyển khoản thanh toán
            </div>
            <div style={{ fontSize: '0.9rem', color: '#1e3a8a' }}>
              Số tiền báo: <strong style={{ fontSize: '1.05rem', color: '#2563eb' }}>{(order.paymentNotifiedAmount || order.totalAmount || 0).toLocaleString()}đ</strong>
              {order.paymentNotifiedAt && (
                <> • Thời gian báo: <strong>{new Date(order.paymentNotifiedAt).toLocaleString('vi-VN')}</strong></>
              )}
            </div>
            {order.paymentNoticeNote && (
              <div style={{ fontSize: '0.85rem', color: '#2563eb', marginTop: 4, fontStyle: 'italic' }}>
                Ghi chú từ đại lý: "{order.paymentNoticeNote}"
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={() => openPaymentModal(order.paymentNotifiedAmount || order.totalAmount, order.paymentNoticeNote)}
              style={{
                background: '#2563eb',
                color: '#fff',
                padding: '9px 18px',
                borderRadius: 8,
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <CreditCard size={16} />
              Xác nhận thanh toán ngay
            </button>
          </div>
        </div>
      )}

      {/* Tình trạng công nợ Snapshot & Realtime */}
      <GlassCard style={{ marginBottom: 20, padding: 20 }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CreditCard size={20} color="var(--primary)" />
          Tình trạng công nợ đối soát
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <div style={{ padding: 12, background: 'rgba(0,0,0,0.02)', borderRadius: 8, border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Hạn mức khả dụng hiện tại</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary)' }}>
              {(order.currentAvailableLimit || 0).toLocaleString()}đ
            </div>
          </div>
          <div style={{ padding: 12, background: 'rgba(0,0,0,0.02)', borderRadius: 8, border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Nợ quá hạn (lúc tạo đơn)</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: (order.overdueAmountSnapshot || 0) > 0 ? '#dc2626' : 'var(--text-primary)' }}>
              {(order.overdueAmountSnapshot || 0).toLocaleString()}đ
            </div>
          </div>
          <div style={{ padding: 12, background: 'rgba(0,0,0,0.02)', borderRadius: 8, border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Vượt HMKD (lúc tạo đơn)</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: (order.overLimitAmountSnapshot || 0) > 0 ? '#ea580c' : 'var(--text-primary)' }}>
              {(order.overLimitAmountSnapshot || 0).toLocaleString()}đ
            </div>
          </div>
          <div style={{ padding: 12, background: 'rgba(0,0,0,0.02)', borderRadius: 8, border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Kỳ hạn nợ của KH</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
              {order.debtTermDays != null ? `${order.debtTermDays} ngày` : '30 ngày'}
            </div>
          </div>
        </div>
      </GlassCard>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
        {/* Main Left: Danh sách sản phẩm & Thông tin vận chuyển */}
        <div>
          {/* Sản phẩm trong đơn */}
          <GlassCard style={{ marginBottom: 20, padding: 20 }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.05rem', fontWeight: 600 }}>Sản phẩm trong đơn</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {order.items?.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.productName}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Số lượng: {item.quantity} • Đơn giá: {item.price?.toLocaleString()}đ
                    </div>
                  </div>
                  <div style={{ fontWeight: 700 }}>
                    {((item.adjustedPrice || item.price) * item.quantity).toLocaleString()}đ
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Lịch sử cập nhật trạng thái */}
          <GlassCard style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Lịch sử cập nhật trạng thái</h3>
              <button
                onClick={() => setShowHistoryDetails(!showHistoryDetails)}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.85rem' }}
              >
                {showHistoryDetails ? 'Thu gọn' : 'Xem chi tiết'}
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {history.map((h) => (
                <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '6px 0', borderBottom: '1px dashed var(--border-color)' }}>
                  <div>
                    <strong>{h.toStatus}</strong> {h.note && `(${h.note})`}
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Bởi: {h.changedByName || 'Hệ thống'}</div>
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {new Date(h.changedAt).toLocaleString('vi-VN')}
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Sidebar Right: Người mua, Địa chỉ giao hàng, Tổng kết tiền */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Thông tin Người mua */}
          <GlassCard style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: 600 }}>Thông tin Người mua (XHĐ)</h4>
            <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div><strong>Đơn vị:</strong> {order.buyerName || order.invoiceName || order.customerName || '—'}</div>
              <div><strong>MST:</strong> {order.buyerTaxCode || order.invoiceTaxCode || '—'}</div>
              <div><strong>Địa chỉ:</strong> {order.buyerAddress || order.invoiceAddress || '—'}</div>
              {(order.invoiceEmail || order.buyerEmail) && <div><strong>Email nhận HĐ:</strong> {order.invoiceEmail || order.buyerEmail}</div>}
            </div>
          </GlassCard>

          {/* Địa chỉ giao hàng */}
          <GlassCard style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: 600 }}>Địa chỉ nhận hàng</h4>
            <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div><strong>Tên địa chỉ/Chành:</strong> {order.deliveryAddressName || order.shippingAddress || '—'}</div>
              <div><strong>Người liên hệ:</strong> {order.deliveryContactName || '—'}</div>
              <div><strong>SĐT:</strong> {order.deliveryPhone || '—'}</div>
              {order.deliveryType && <div><strong>Hình thức giao:</strong> {order.deliveryType}</div>}
              {order.deliveryNote && <div><strong>Ghi chú:</strong> {order.deliveryNote}</div>}
            </div>
          </GlassCard>

          {/* Giá trị đơn hàng */}
          <GlassCard style={{ padding: 20 }}>
            <h4 style={{ margin: '0 0 14px 0', fontSize: '0.95rem', fontWeight: 600 }}>Giá trị đơn hàng</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Tổng tiền hàng:</span>
                <span>{(order.totalAmount - (order.shippingFee || 0) + (order.shippingRefundAmount || 0)).toLocaleString()}đ</span>
              </div>
              {(order.discountAmount || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                  <span>Chiết khấu/Ưu đãi:</span>
                  <span>-{(order.discountAmount || 0).toLocaleString()}đ</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Phí giao hàng:</span>
                <span>{(order.shippingFee || order.deliveryFee || 0).toLocaleString()}đ</span>
              </div>
              {(order.shippingRefundAmount || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                  <span>Hoàn phí giao hàng:</span>
                  <span>-{(order.shippingRefundAmount || 0).toLocaleString()}đ</span>
                </div>
              )}
              {order.shippingRefundNote && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  ({order.shippingRefundNote})
                </div>
              )}
              <div style={{ height: 1, background: 'var(--border-color)', margin: '4px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 700 }}>
                <span>Tổng thanh toán:</span>
                <span style={{ color: 'var(--primary)' }}>{(order.totalAmount || 0).toLocaleString()}đ</span>
              </div>
            </div>
          </GlassCard>

          {/* Ghi chú & Lịch sử thanh toán nội bộ */}
          {(order.internalNote || order.appNote) && (
            <GlassCard style={{ padding: 20 }}>
              <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileText size={16} /> Ghi chú nội bộ & Đối soát
              </h4>
              {order.appNote && (
                <div style={{ fontSize: '0.85rem', marginBottom: 8, padding: 8, background: 'rgba(0,0,0,0.02)', borderRadius: 6 }}>
                  <strong>Ghi chú từ App:</strong> {order.appNote}
                </div>
              )}
              {order.internalNote && (
                <pre style={{
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: 0,
                  fontFamily: 'inherit',
                  background: 'rgba(0,0,0,0.03)',
                  padding: 8,
                  borderRadius: 6
                }}>
                  {order.internalNote}
                </pre>
              )}
            </GlassCard>
          )}
        </div>
      </div>

      {/* Modal Dialog for Request Approval / Reject / Cancel */}
      {dialogOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: 'var(--bg-card, #fff)', borderRadius: 12, padding: 24,
            maxWidth: 450, width: '90%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ margin: '0 0 12px 0' }}>
              {dialogAction === 'REQUEST_APPROVAL' && 'Yêu cầu duyệt đơn hàng'}
              {dialogAction === 'REJECT_APPROVAL' && 'Từ chối duyệt đơn hàng'}
              {dialogAction === 'CANCEL' && 'Hủy đơn hàng'}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
              {dialogAction === 'CANCEL' ? 'Vui lòng nhập lý do hủy đơn (bắt buộc):' : 'Nhập ghi chú / lý do đề xuất (tùy chọn):'}
            </p>
            <textarea
              rows={3}
              value={dialogReason}
              onChange={(e) => setDialogReason(e.target.value)}
              placeholder="Nhập nội dung..."
              style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-color)', marginBottom: 16 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button onClick={() => setDialogOpen(false)} className="btn-secondary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                Hủy bỏ
              </button>
              <button onClick={handleDialogSubmit} disabled={actionLoading} className="btn-primary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                {actionLoading ? 'Đang gửi...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Ghi nhận thanh toán / Giải tỏa công nợ */}
      {paymentModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: 'var(--bg-card, #fff)', borderRadius: 14, padding: 24,
            maxWidth: 480, width: '92%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CreditCard size={20} color="#2563eb" />
                Ghi nhận thanh toán đơn hàng
              </h3>
              <button
                onClick={() => setPaymentModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ background: 'rgba(37,99,235,0.05)', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12, marginBottom: 16, fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Đại lý:</span>
                <strong>{order.agencyName || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Mã đơn hàng:</span>
                <strong>{order.orderCode || `#${order.id}`}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Tổng giá trị đơn:</span>
                <strong style={{ color: 'var(--primary)' }}>{(order.totalAmount || 0).toLocaleString()}đ</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>HMKD hiện tại:</span>
                <strong style={{ color: (order.currentAvailableLimit || 0) < (order.totalAmount || 0) ? '#dc2626' : '#16a34a' }}>
                  {(order.currentAvailableLimit || 0).toLocaleString()}đ
                </strong>
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
                Số tiền thanh toán (VNĐ) <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="number"
                value={paymentAmount || ''}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
                placeholder="Nhập số tiền..."
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 8,
                  border: '1px solid var(--border-color)',
                  fontSize: '1rem',
                  fontWeight: 600
                }}
              />
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                Gợi ý: {(paymentAmount || 0).toLocaleString()} VNĐ
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
                Ghi chú kế toán / số chứng từ
              </label>
              <textarea
                rows={2}
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                placeholder="Ví dụ: Đã nhận UNC ngân hàng Techcombank..."
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border-color)',
                  fontSize: '0.9rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="btn-secondary"
                style={{ padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleRecordPaymentSubmit}
                disabled={actionLoading}
                className="btn-primary"
                style={{ padding: '8px 18px', borderRadius: 6, fontWeight: 600, background: '#2563eb', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                {actionLoading ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
