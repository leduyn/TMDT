'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { orderApi, OrderDTO, OrderStatusHistoryDTO, customerApi } from '@/lib/api';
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
  ShoppingBag
} from 'lucide-react';

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [history, setHistory] = useState<OrderStatusHistoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [activatingCustomer, setActivatingCustomer] = useState(false);
  const [showHistoryDetails, setShowHistoryDetails] = useState(false);
  const [transporterStatus, setTransporterStatus] = useState('');
  const [updatingTransporter, setUpdatingTransporter] = useState(false);

  const TRANSPORTER_STATUS_OPTIONS = [
    { value: 'PENDING_PICKUP', label: 'Chờ lấy hàng' },
    { value: 'PICKED_UP', label: 'Đã lấy hàng' },
    { value: 'IN_TRANSIT', label: 'Đang vận chuyển' },
    { value: 'DELIVERED', label: 'Đã giao' },
    { value: 'CANCELLED', label: 'Hủy vận chuyển' },
  ];

  const transporterStatusBadge = (status?: string) => {
    let type: BadgeType = 'info';
    let label = status || '—';
    switch (status) {
      case 'PENDING_PICKUP': type = 'warning'; label = 'Chờ lấy hàng'; break;
      case 'PICKED_UP': type = 'primary'; label = 'Đã lấy hàng'; break;
      case 'IN_TRANSIT': type = 'primary'; label = 'Đang vận chuyển'; break;
      case 'DELIVERED': type = 'success'; label = 'Đã giao'; break;
      case 'CANCELLED': type = 'error'; label = 'Hủy vận chuyển'; break;
    }
    return <Badge label={label} type={type} />;
  };

  useEffect(() => {
    if (id) fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const data = await orderApi.getById(Number(id));
      setOrder(data);
      setTransporterStatus(data.transporter?.status || 'PENDING_PICKUP');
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

  const handleActivateCustomer = async () => {
    if (!order || !confirm('Kích hoạt khách hàng này?')) return;
    setActivatingCustomer(true);
    try {
      await customerApi.update(order.customerId, { status: 'ACTIVE' });
      fetchOrder();
    } catch (error) {
      alert('Kích hoạt thất bại: ' + error);
    } finally {
      setActivatingCustomer(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!order || !confirm(`Bạn có chắc muốn chuyển trạng thái đơn hàng sang ${newStatus}?`)) return;
    
    setUpdating(true);
    try {
      const updated = await orderApi.updateStatus(order.id, newStatus);
      setOrder(updated);
      fetchOrder();
    } catch (error) {
      alert('Cập nhật trạng thái thất bại: ' + error);
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!order || !confirm('Xác nhận thanh toán cho đơn hàng này?')) return;
    setUpdating(true);
    try {
      await orderApi.confirmPayment(order.id);
      fetchOrder();
    } catch (error) {
      alert('Xác nhận thanh toán thất bại: ' + error);
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateTransporterStatus = async () => {
    if (!order || !order.transporter) return;
    setUpdatingTransporter(true);
    try {
      await orderApi.updateTransporterStatus(order.id, { status: transporterStatus });
      const updated = await orderApi.getById(order.id);
      setOrder(updated);
      setTransporterStatus(updated.transporter?.status || '');
    } catch (error) {
      alert('Cập nhật trạng thái vận chuyển thất bại: ' + error);
    } finally {
      setUpdatingTransporter(false);
    }
  };

  const getStatusBadge = (status: string) => {
    let type: BadgeType = 'info';
    let label = status;

    switch (status) {
      case 'NEW':
      case 'PENDING': type = 'warning'; label = 'Chờ xử lý'; break;
      case 'PROCESSING': type = 'primary'; label = 'Đang xử lý'; break;
      case 'SHIPPING': type = 'primary'; label = 'Đang giao hàng'; break;
      case 'PENDING_PAYMENT': type = 'info'; label = 'Chờ thanh toán'; break;
      case 'COMPLETED': type = 'success'; label = 'Hoàn thành'; break;
      case 'CANCELLED': type = 'error'; label = 'Đã hủy'; break;
      case 'RETURNED': type = 'error'; label = 'Đã trả hàng'; break;
    }
    return <Badge label={label} type={type} />;
  };

  if (loading) return <div className="container">Đang tải chi tiết đơn hàng...</div>;
  if (!order) return <div className="container">Không tìm thấy đơn hàng.</div>;

  const canUpdateStatus = user?.roles.some(r => ['ROLE_ADMIN', 'ROLE_COMPANY'].includes(r));
  const customerNotActive = !!(order.customerStatus && order.customerStatus !== 'ACTIVE');

  const customerStatusLabel = (s: string) => {
    switch (s) {
      case 'ACTIVE': return 'Hoạt động';
      case 'INACTIVE': return 'Ngừng hoạt động';
      case 'PENDING': return 'Chờ duyệt';
      case 'REJECTED': return 'Từ chối';
      default: return s;
    }
  };

  const orderTypeLabel = (t?: string) => {
    return t === 'HEN_GIAO' ? 'Hẹn giao' : 'Giao ngay';
  };

  const orderSourceLabel = (s?: string) => {
    if (!s) return 'CMS';
    const normalized = s.toUpperCase();
    if (normalized === 'APP' || normalized === 'MOBILE') return 'App';
    if (normalized === 'WEB' || normalized === 'NVKD' || normalized === 'CMS') return 'CMS';
    return s;
  };

  // Order Stepper Status mapping
  const steps = [
    { key: 'PENDING', label: 'Chờ xử lý', desc: 'Đơn hàng đã tạo' },
    { key: 'PROCESSING', label: 'Đang xử lý', desc: 'Chuẩn bị hàng' },
    { key: 'SHIPPING', label: 'Đang giao hàng', desc: 'Đang vận chuyển' },
    { key: 'COMPLETED', label: 'Hoàn thành', desc: 'Đơn hàng hoàn tất' },
  ];

  const getStepState = (stepKey: string) => {
    const statusOrder = ['NEW', 'PENDING', 'PROCESSING', 'SHIPPING', 'COMPLETED'];
    const currentIdx = statusOrder.indexOf(order.status === 'NEW' ? 'PENDING' : order.status);
    const stepIdx = statusOrder.indexOf(stepKey);

    if (order.status === 'CANCELLED' || order.status === 'RETURNED') {
      return 'cancelled';
    }
    if (currentIdx === -1) return 'pending';
    if (stepIdx < currentIdx) return 'completed';
    if (stepIdx === currentIdx) return 'current';
    return 'pending';
  };

  const getStepTime = (stepKey: string) => {
    if (!order) return null;

    const match = history.find(h => h.toStatus === stepKey || (stepKey === 'PENDING' && h.toStatus === 'NEW'));
    if (match && match.changedAt) {
      return new Date(match.changedAt).toLocaleString('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    }

    if (stepKey === 'PENDING' && order.orderDate) {
      return new Date(order.orderDate).toLocaleString('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    }

    const state = getStepState(stepKey);
    if ((state === 'current' || state === 'completed') && order.updatedDate) {
      return new Date(order.updatedDate).toLocaleString('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    }

    return null;
  };

  return (
    <div className="container">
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

      {/* Customer Not Active Warning */}
      {customerNotActive && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          background: 'rgba(234,179,8,0.12)', border: '1px solid rgba(234,179,8,0.3)',
          borderRadius: 12, padding: '14px 20px', marginBottom: 24,
        }}>
          <AlertTriangle size={22} style={{ color: 'var(--warning)', flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, color: 'var(--warning)', marginBottom: 2 }}>Khách hàng chưa được kích hoạt</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Khách hàng đang ở trạng thái: <strong>{customerStatusLabel(order.customerStatus!)}</strong>. Cần kích hoạt trước khi xử lý đơn.
            </div>
          </div>
          <button
            className="btn btn-primary"
            onClick={handleActivateCustomer}
            disabled={activatingCustomer}
            style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            {activatingCustomer ? 'Đang kích hoạt...' : 'Kích hoạt ngay'}
          </button>
        </div>
      )}

      {/* Header Info & Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <h1 style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 12, fontSize: '1.75rem' }}>
            Đơn hàng #{order.id}
            {getStatusBadge(order.status)}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Ngày đặt: <strong>{order.orderDate ? new Date(order.orderDate).toLocaleString('vi-VN') : '—'}</strong>
            {order.createdByName && <> • Người tạo: <strong>{order.createdByName}</strong></>}
          </p>
        </div>

        {canUpdateStatus && order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && order.status !== 'RETURNED' && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {(order.status === 'PENDING' || order.status === 'NEW') && (
              <button 
                className="btn btn-primary" 
                onClick={() => handleUpdateStatus('PROCESSING')}
                disabled={updating || customerNotActive}
                title={customerNotActive ? 'Khách hàng chưa được kích hoạt' : ''}
              >
                Xác nhận & Xử lý
              </button>
            )}
            {order.status === 'PROCESSING' && (
              <button 
                className="btn btn-primary" 
                onClick={() => handleUpdateStatus('SHIPPING')}
                disabled={updating}
              >
                Giao hàng
              </button>
            )}
            {order.status === 'SHIPPING' && (
              <button 
                className="btn btn-success" 
                onClick={() => handleUpdateStatus('COMPLETED')}
                disabled={updating}
              >
                Hoàn thành đơn hàng
              </button>
            )}
            {order.status === 'PENDING_PAYMENT' && (
              <button 
                className="btn btn-primary" 
                onClick={handleConfirmPayment}
                disabled={updating}
              >
                Xác nhận thanh toán
              </button>
            )}
            <button 
              className="btn btn-error" 
              onClick={() => handleUpdateStatus('CANCELLED')}
              disabled={updating}
            >
              Hủy đơn
            </button>
          </div>
        )}
      </div>

      {/* Top Section 1: Lịch sử đơn hàng Trải ngang (Horizontal Stepper) */}
      <GlassCard style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: '1.1rem' }}>
            <Clock size={20} style={{ color: 'var(--primary)' }} />
            <span>Lịch sử & Hành trình đơn hàng</span>
          </div>
          {history.length > 0 && (
            <button 
              onClick={() => setShowHistoryDetails(!showHistoryDetails)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '6px 12px', fontSize: '0.85rem',
                color: 'var(--text-secondary)', cursor: 'pointer'
              }}
            >
              <span>{showHistoryDetails ? 'Ẩn chi tiết nhật ký' : 'Xem nhật ký thay đổi'}</span>
              {showHistoryDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          )}
        </div>

        {/* Horizontal Timeline Bar */}
        {order.status === 'CANCELLED' ? (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14,
            background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 12, padding: '16px 20px', color: '#ef4444'
          }}>
            <XCircle size={24} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>Đơn hàng đã bị HỦY</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Sản phẩm trong đơn hàng đã được hoàn trả tồn kho tự động.
              </div>
            </div>
          </div>
        ) : order.status === 'RETURNED' ? (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14,
            background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.3)',
            borderRadius: 12, padding: '16px 20px', color: '#a855f7'
          }}>
            <XCircle size={24} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>Đơn hàng ĐÃ TRẢ HÀNG</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Hàng hóa đã được nhập lại kho và ghi nhận hoàn trả.
              </div>
            </div>
          </div>
        ) : (
          <div style={{ padding: '10px 10px 20px 10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative' }}>
              {steps.map((st, index) => {
                const state = getStepState(st.key);
                const isCompleted = state === 'completed';
                const isCurrent = state === 'current';
                const isLast = index === steps.length - 1;
                const stepTime = getStepTime(st.key);

                return (
                  <React.Fragment key={st.key}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 2, flex: 1, textAlign: 'center' }}>
                      <div style={{
                        width: 42, height: 42, borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: 16, transition: 'all 0.3s',
                        background: isCompleted ? '#10b981' : isCurrent ? 'var(--primary)' : 'rgba(255,255,255,0.08)',
                        color: isCompleted || isCurrent ? 'white' : 'var(--text-muted)',
                        boxShadow: isCurrent ? '0 0 15px rgba(59, 130, 246, 0.5)' : 'none',
                        border: isCurrent ? '2px solid white' : '1px solid var(--border)'
                      }}>
                        {isCompleted ? <CheckCircle2 size={20} /> : index + 1}
                      </div>
                      <div style={{ marginTop: 10, textAlign: 'center' }}>
                        <div style={{ fontWeight: isCurrent ? 700 : 600, fontSize: '0.9rem', color: isCurrent ? 'var(--text-primary)' : isCompleted ? '#10b981' : 'var(--text-muted)' }}>
                          {st.label}
                        </div>
                        {stepTime ? (
                          <div style={{ fontSize: '0.78rem', color: isCompleted || isCurrent ? '#3b82f6' : 'var(--text-muted)', marginTop: 4, fontWeight: 600 }}>
                            {stepTime}
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            {st.desc}
                          </div>
                        )}
                      </div>
                    </div>

                    {!isLast && (
                      <div style={{
                        flex: 1, height: 3, marginTop: -24,
                        background: isCompleted ? '#10b981' : 'rgba(255,255,255,0.1)',
                        transition: 'all 0.3s'
                      }} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {/* Detailed History Log Table Expandable */}
        {showHistoryDetails && history.length > 0 && (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>Nhật ký thay đổi trạng thái:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {history.map((h) => (
                <div key={h.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 14px', background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.85rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      {h.fromStatus ? `${h.fromStatus} ➔ ${h.toStatus}` : h.toStatus}
                    </div>
                    {h.note && <span style={{ color: 'var(--text-secondary)' }}>- {h.note}</span>}
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'flex', gap: 16 }}>
                    <span>Thực hiện: <strong>{h.changedByName || 'Hệ thống'}</strong></span>
                    <span>{h.changedAt ? new Date(h.changedAt).toLocaleString('vi-VN') : '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </GlassCard>

      {/* Main Grid: LEFT Column (350px) for Buyer, Shipping Address, Additional Info. RIGHT Column (1fr) for Order Items & Debts */}
      <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: 24, alignItems: 'start' }}>
        
        {/* LEFT COLUMN: Sidebar Info (Người mua, Địa chỉ giao hàng, Thông tin bổ sung) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          {/* 1. Thông tin người mua */}
          <GlassCard title="Thông tin người mua" icon={<User size={20} />}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Tên người mua</div>
                <div style={{ fontWeight: 600, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <User size={16} style={{ color: 'var(--primary)' }} />
                  {order.customerName || 'N/A'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Trạng thái khách hàng</div>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                    background: order.customerStatus === 'ACTIVE' ? '#10b981'
                      : order.customerStatus === 'PENDING' ? 'var(--warning)'
                      : order.customerStatus === 'REJECTED' ? 'var(--error)'
                      : 'var(--text-muted)',
                  }} />
                  {customerStatusLabel(order.customerStatus || 'UNKNOWN')}
                </div>
              </div>

              {order.agencyName && (
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Khách hàng / Đại lý xử lý</div>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={16} style={{ color: 'var(--primary)' }} />
                    {order.agencyName}
                  </div>
                </div>
              )}
            </div>
          </GlassCard>

          {/* 2. Địa chỉ giao hàng */}
          <GlassCard title="Địa chỉ giao hàng" icon={<MapPin size={20} />}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <MapPin size={20} style={{ color: 'var(--primary)', marginTop: 2, flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Địa chỉ nhận hàng</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {order.shippingAddress || 'Không có thông tin địa chỉ'}
                </div>
              </div>
            </div>
          </GlassCard>

          {/* 3. Vận chuyển (Chành xe) */}
          <GlassCard title="Vận chuyển (Chành xe)" icon={<Truck size={20} />}>
            {order.transporter ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Chành xe</div>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Truck size={16} style={{ color: 'var(--primary)' }} />
                    {order.transporter.transporterName || 'N/A'}
                  </div>
                </div>
                {order.transporter.transporterPhone && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>SĐT chành:</span>
                    <span style={{ fontWeight: 600 }}>{order.transporter.transporterPhone}</span>
                  </div>
                )}
                {order.transporter.contactName && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Người liên hệ:</span>
                    <span style={{ fontWeight: 600 }}>
                      {order.transporter.contactName}
                      {order.transporter.contactPhone ? ` (${order.transporter.contactPhone})` : ''}
                    </span>
                  </div>
                )}
                {order.transporter.routeName && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Tuyến:</span>
                    <span style={{ fontWeight: 600, textAlign: 'right' }}>{order.transporter.routeName}</span>
                  </div>
                )}
                {(order.transporter.originProvinceName || order.transporter.destProvinceName) && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Lộ trình:</span>
                    <span style={{ fontWeight: 600, textAlign: 'right' }}>
                      {[order.transporter.originWardName, order.transporter.originProvinceName].filter(Boolean).join(', ')}
                      {' → '}
                      {[order.transporter.destWardName, order.transporter.destProvinceName].filter(Boolean).join(', ')}
                    </span>
                  </div>
                )}
                {order.transporter.plateNumber && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Xe:</span>
                    <span style={{ fontWeight: 600 }}>{order.transporter.plateNumber}</span>
                  </div>
                )}
                {order.transporter.driverName && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Tài xế:</span>
                    <span style={{ fontWeight: 600 }}>
                      {order.transporter.driverName}
                      {order.transporter.driverPhone ? ` (${order.transporter.driverPhone})` : ''}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Trạng thái vận chuyển:</span>
                  <span>{transporterStatusBadge(order.transporter.status)}</span>
                </div>

                {canUpdateStatus && !['DELIVERED', 'CANCELLED'].includes(order.transporter.status || '') && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                    <select className="form-input" value={transporterStatus} onChange={e => setTransporterStatus(e.target.value)}>
                      {TRANSPORTER_STATUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <button className="btn btn-primary" onClick={handleUpdateTransporterStatus} disabled={updatingTransporter}>
                      {updatingTransporter ? 'Đang cập nhật...' : 'Cập nhật trạng thái'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                Không chọn chành xe cho đơn hàng này.
              </div>
            )}
          </GlassCard>

          {/* 4. Thông tin bổ sung */}
          <GlassCard title="Thông tin bổ sung" icon={<FileText size={20} />}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Loại đơn hàng:</span>
                <span style={{ fontWeight: 600 }}>{orderTypeLabel(order.orderType)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Phương thức thanh toán:</span>
                <span style={{ fontWeight: 600 }}>{order.paymentMethod || 'Tín dụng / Công nợ'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Nguồn đơn:</span>
                <span style={{ fontWeight: 600 }}>{orderSourceLabel(order.orderSource)}</span>
              </div>
              {order.desiredDeliveryDate && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Ngày hẹn giao:</span>
                  <span style={{ fontWeight: 600 }}>{new Date(order.desiredDeliveryDate).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Mã khuyến mãi:</span>
                <span style={{ fontWeight: 600, color: order.promotionCode ? 'var(--primary)' : 'inherit' }}>{order.promotionCode || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Điểm tích lũy sử dụng:</span>
                <span style={{ fontWeight: 600 }}>{order.pointsRedeemed || 0} điểm</span>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* RIGHT COLUMN: Items Table & Debts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Products List */}
          <GlassCard title="Danh sách sản phẩm" icon={<Package size={20} />}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '12px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Sản phẩm</th>
                  <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Số lượng</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Đơn giá</th>
                  <th style={{ padding: '12px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {item.productImageUrl ? (
                          <img src={item.productImageUrl} alt={item.productName} style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: 44, height: 44, background: 'rgba(255,255,255,0.05)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Package size={20} style={{ opacity: 0.4 }} />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.productName}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Mã SP: {item.productId}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'center', fontWeight: 600 }}>x{item.quantity}</td>
                    <td style={{ padding: '14px 12px', textAlign: 'right' }}>{(item.price ?? 0).toLocaleString()}đ</td>
                    <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 700 }}>{((item.price ?? 0) * (item.quantity ?? 0)).toLocaleString()}đ</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Calculations Summary */}
            <div style={{ padding: '20px 12px 10px 12px', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', gap: 40, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <span>Tạm tính (tiền hàng):</span>
                <span style={{ minWidth: 120, textAlign: 'right', fontWeight: 500 }}>{((order.totalAmount ?? 0) - (order.deliveryFee ?? 0) + (order.discountAmount ?? 0)).toLocaleString()}đ</span>
              </div>
              {(order.discountAmount ?? 0) > 0 && (
                <div style={{ display: 'flex', gap: 40, color: 'var(--error)', fontSize: '0.9rem' }}>
                  <span>Giảm giá ({order.promotionCode || 'Loyalty'}):</span>
                  <span style={{ minWidth: 120, textAlign: 'right', fontWeight: 600 }}>-{(order.discountAmount ?? 0).toLocaleString()}đ</span>
                </div>
              )}
              <div style={{ display: 'flex', gap: 40, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <span>Phí vận chuyển:</span>
                <span style={{ minWidth: 120, textAlign: 'right', fontWeight: 500 }}>{(order.deliveryFee ?? 0).toLocaleString()}đ</span>
              </div>
              <div style={{ display: 'flex', gap: 40, fontSize: '1.25rem', fontWeight: 800, marginTop: 6, paddingTop: 10, borderTop: '1px solid var(--border)', width: '100%', justifyContent: 'flex-end' }}>
                <span>Tổng cộng thanh toán:</span>
                <span className="gradient-text" style={{ minWidth: 120, textAlign: 'right' }}>{(order.totalAmount ?? 0).toLocaleString()}đ</span>
              </div>
            </div>
          </GlassCard>

          {/* Order Debts Section */}
          {order.status === 'COMPLETED' && (
            <OrderDebtsSection orderId={order.id} />
          )}
        </div>

      </div>
    </div>
  );
}

function OrderDebtsSection({ orderId }: { orderId: number }) {
  const [debts, setDebts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [payModal, setPayModal] = useState<any | null>(null);
  const [amount, setAmount] = useState('');
  const { user } = useAuth();
  const isAdmin = user?.roles.some(r => ['ROLE_ADMIN', 'ROLE_COMPANY', 'ROLE_ACCOUNTANT'].includes(r));

  const load = async () => {
    try {
      const { agencyDebtApi } = await import('@/lib/api');
      const data = await agencyDebtApi.getByOrderId(orderId);
      setDebts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [orderId]);

  const handlePay = async () => {
    if (!payModal) return;
    try {
      const { agencyDebtApi } = await import('@/lib/api');
      await agencyDebtApi.payDebt(payModal.id, parseFloat(amount));
      setPayModal(null);
      load();
    } catch (e) {
      alert('Thanh toán thất bại');
    }
  };

  if (loading) return <GlassCard title="Đang tải thông tin công nợ..." icon={<Clock size={20} />} />;
  if (debts.length === 0) return null;

  return (
    <>
      <GlassCard title="Thông tin công nợ" icon={<CreditCard size={20} />}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', fontSize: '0.9rem', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '10px', textAlign: 'left' }}>Mã công nợ</th>
                <th style={{ padding: '10px', textAlign: 'left' }}>Hạng mục</th>
                <th style={{ padding: '10px', textAlign: 'center' }}>Kỳ hạn</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>Giá trị nợ</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>Còn lại</th>
                <th style={{ padding: '10px', textAlign: 'center' }}>Ngày tới hạn</th>
                {isAdmin && <th style={{ padding: '10px', textAlign: 'right' }}>Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {debts.map(debt => (
                <tr key={debt.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 10px' }}><code>{debt.debtCode}</code></td>
                  <td style={{ padding: '12px 10px' }}>{debt.jobCategory}</td>
                  <td style={{ padding: '12px 10px', textAlign: 'center' }}>{debt.debtTermDays} ngày</td>
                  <td style={{ padding: '12px 10px', textAlign: 'right' }}>{(debt.value ?? 0).toLocaleString()}đ</td>
                  <td style={{ padding: '12px 10px', textAlign: 'right', fontWeight: 600, color: (debt.remainingToCollect ?? 0) > 0 ? 'var(--error)' : 'inherit' }}>
                    {(debt.remainingToCollect ?? 0).toLocaleString()}đ
                  </td>
                  <td style={{ padding: '12px 10px', textAlign: 'center' }}>{debt.dueDate ? new Date(debt.dueDate).toLocaleDateString('vi-VN') : '—'}</td>
                  {isAdmin && (
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      {debt.remainingToCollect > 0 && (
                        <button 
                          className="btn-pay-sm"
                          onClick={() => { setPayModal(debt); setAmount(debt.remainingToCollect.toString()); }}
                        >
                          Thanh toán
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {payModal && (
        <div className="modal-overlay">
          <GlassCard style={{ maxWidth: 400, width: '100%', padding: 24 }}>
            <h3 style={{ marginBottom: 16 }}>Thanh toán nợ</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Thanh toán cho khoản nợ: <strong>{payModal.debtCode}</strong>
            </p>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 6 }}>Số tiền (đ)</label>
              <input 
                type="number" 
                className="form-input" 
                value={amount} 
                onChange={e => setAmount(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button style={{ flex: 1, padding: '10px', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text-primary)', cursor: 'pointer' }} onClick={() => setPayModal(null)}>Hủy</button>
              <button 
                style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: 'white', fontWeight: 600, cursor: 'pointer' }} 
                onClick={handlePay}
              >
                Xác nhận
              </button>
            </div>
          </GlassCard>
        </div>
      )}

      <style jsx>{`
        .btn-pay-sm {
          background: var(--primary);
          color: white;
          border: none;
          padding: 4px 10px;
          border-radius: 4px;
          font-size: 11px;
          cursor: pointer;
        }
        .modal-overlay {
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.6); display: flex; align-items: center;
          justify-content: center; z-index: 1000; padding: 20px;
        }
        .form-input {
          width: 100%; padding: 10px; background: rgba(255,255,255,0.05);
          border: 1px solid var(--border); border-radius: 8px; color: white;
        }
      `}</style>
    </>
  );
}
