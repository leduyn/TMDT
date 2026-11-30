'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  orderApi,
  ShippingFeeSettingDTO,
  ShippingRefundPolicyDTO,
} from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import Badge, { BadgeType } from '@/components/ui/Badge';
import {
  ArrowLeft,
  DollarSign,
  Plus,
  Edit2,
  CheckCircle,
  StopCircle,
  XCircle,
  History,
  X,
  ShieldAlert
} from 'lucide-react';

export default function ShippingFeesPage() {
  const router = useRouter();

  // Shipping Fee State
  const [currentFee, setCurrentFee] = useState<ShippingFeeSettingDTO | null>(null);
  const [feeHistory, setFeeHistory] = useState<ShippingFeeSettingDTO[]>([]);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [newFeeAmount, setNewFeeAmount] = useState<number>(0);
  const [feeUpdating, setFeeUpdating] = useState(false);

  // Refund Policy State
  const [policies, setPolicies] = useState<ShippingRefundPolicyDTO[]>([]);
  const [policyLoading, setPolicyLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Policy Modal
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Partial<ShippingRefundPolicyDTO> | null>(null);
  const [policySaving, setPolicySaving] = useState(false);

  const RANKS = [
    { value: 'ALL', label: 'Tất cả cấp bậc' },
    { value: 'CHUA_XEP_HANG', label: 'Chưa xếp hạng' },
    { value: 'THACH_ANH', label: 'Thạch Anh' },
    { value: 'HO_PHACH', label: 'Hổ Phách' },
    { value: 'NGOC_BICH', label: 'Ngọc Bích' },
    { value: 'HONG_NGOC', label: 'Hồng Ngọc' },
    { value: 'THIEN_THACH', label: 'Thiên Thạch' },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const fee = await orderApi.getCurrentShippingFee();
      setCurrentFee(fee);
      const history = await orderApi.getShippingFeeHistory();
      setFeeHistory(history);

      const pols = await orderApi.getAllRefundPolicies();
      setPolicies(pols);
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu phí giao hàng & hoàn phí', err);
    } finally {
      setPolicyLoading(false);
    }
  };

  const handleUpdateShippingFee = async () => {
    if (newFeeAmount < 0) {
      alert('Phí giao hàng không được âm');
      return;
    }
    setFeeUpdating(true);
    try {
      await orderApi.updateShippingFee(newFeeAmount);
      alert('Cập nhật phí giao hàng thành công!');
      setShowFeeModal(false);
      loadData();
    } catch (err: any) {
      alert('Cập nhật thất bại: ' + (err?.message || err));
    } finally {
      setFeeUpdating(false);
    }
  };

  const handleSavePolicy = async () => {
    if (!editingPolicy?.name || !editingPolicy?.effectiveFrom) {
      alert('Vui lòng nhập tên thiết lập và ngày áp dụng!');
      return;
    }
    setPolicySaving(true);
    try {
      if (editingPolicy.id) {
        await orderApi.updateRefundPolicy(editingPolicy.id, editingPolicy);
        alert('Cập nhật chính sách thành công!');
      } else {
        await orderApi.createRefundPolicy(editingPolicy);
        alert('Tạo mới chính sách hoàn phí thành công!');
      }
      setShowPolicyModal(false);
      setEditingPolicy(null);
      loadData();
    } catch (err: any) {
      alert('Lưu chính sách thất bại: ' + (err?.message || err));
    } finally {
      setPolicySaving(false);
    }
  };

  const handlePolicyAction = async (id: number, action: 'APPROVE' | 'STOP' | 'CANCEL') => {
    if (!confirm('Bạn có chắc muốn thực hiện thao tác này?')) return;
    try {
      if (action === 'APPROVE') await orderApi.approveRefundPolicy(id);
      if (action === 'STOP') await orderApi.stopRefundPolicy(id);
      if (action === 'CANCEL') await orderApi.cancelRefundPolicy(id);
      loadData();
    } catch (err: any) {
      alert('Thao tác thất bại: ' + (err?.message || err));
    }
  };

  const getPolicyStatusBadge = (status: string) => {
    let type: BadgeType = 'info';
    let label = status;
    switch (status) {
      case 'DRAFT': type = 'info'; label = 'Nháp'; break;
      case 'PENDING': type = 'warning'; label = 'Chờ áp dụng'; break;
      case 'ACTIVE': type = 'success'; label = 'Đang áp dụng'; break;
      case 'INACTIVE': type = 'error'; label = 'Ngưng áp dụng'; break;
      case 'CANCELLED': type = 'error'; label = 'Đã hủy'; break;
    }
    return <Badge label={label} type={type} />;
  };

  const filteredPolicies = policies.filter(p => statusFilter === 'ALL' || p.status === statusFilter);

  return (
    <div className="container" style={{ padding: '24px' }}>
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
          Quay lại Đơn hàng
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>
            Phí giao hàng và Điều kiện hoàn phí
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
            Quản lý mức phí chung toàn hệ thống và các chính sách hoàn phí theo cấp bậc khách hàng
          </p>
        </div>
      </div>

      {/* 1. Mức phí giao hàng toàn hệ thống */}
      <GlassCard style={{ marginBottom: 24, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12, background: 'rgba(79, 70, 229, 0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)'
            }}>
              <DollarSign size={24} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Mức phí giao hàng áp dụng hiện tại</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--primary)' }}>
                {(currentFee?.feeAmount || 0).toLocaleString()} VNĐ
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Áp dụng từ: {currentFee?.effectiveDate ? new Date(currentFee.effectiveDate).toLocaleString('vi-VN') : 'Mặc định'}
                {currentFee?.updatedBy && ` • Cập nhật bởi: ${currentFee.updatedBy}`}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setNewFeeAmount(currentFee?.feeAmount || 0);
              setShowFeeModal(true);
            }}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 8, fontWeight: 600 }}
          >
            <Edit2 size={16} />
            Điều chỉnh phí giao hàng
          </button>
        </div>
      </GlassCard>

      {/* 2. Danh sách điều kiện hoàn phí giao hàng */}
      <GlassCard style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>Chính sách hoàn phí theo cấp bậc</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-color)', fontSize: '0.85rem' }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang áp dụng</option>
              <option value="PENDING">Chờ áp dụng</option>
              <option value="DRAFT">Nháp</option>
              <option value="INACTIVE">Ngưng áp dụng</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
            <button
              onClick={() => {
                setEditingPolicy({
                  name: '',
                  targetRank: 'ALL',
                  appEnabled: true,
                  minOrderValueApp: 10000000,
                  refundNoteApp: 'Miễn phí giao hàng',
                  cmsEnabled: true,
                  minOrderValueCms: 10000000,
                  refundNoteCms: 'Miễn phí giao hàng',
                  effectiveFrom: new Date().toISOString().slice(0, 16),
                });
                setShowPolicyModal(true);
              }}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, fontWeight: 600 }}
            >
              <Plus size={16} />
              Tạo thiết lập mới
            </button>
          </div>
        </div>

        {/* Table policies */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '10px 12px' }}>Tên thiết lập</th>
                <th style={{ padding: '10px 12px' }}>Đối tượng áp dụng</th>
                <th style={{ padding: '10px 12px' }}>Kênh áp dụng</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Giá trị từ (App / CMS)</th>
                <th style={{ padding: '10px 12px' }}>Thời gian áp dụng</th>
                <th style={{ padding: '10px 12px', textAlign: 'center' }}>Trạng thái</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredPolicies.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '12px' }}>
                    <strong>{p.name}</strong>
                    {p.refundNoteApp && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nội dung: {p.refundNoteApp}</div>}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ fontWeight: 600, color: p.targetRank === 'ALL' ? 'inherit' : 'var(--primary)' }}>
                      {RANKS.find(r => r.value === p.targetRank)?.label || p.targetRank}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {p.appEnabled && <Badge label="App" type="info" />}
                      {p.cmsEnabled && <Badge label="CMS" type="info" />}
                    </div>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'right', fontWeight: 600 }}>
                    {p.minOrderValueApp?.toLocaleString()}đ / {p.minOrderValueCms?.toLocaleString()}đ
                  </td>
                  <td style={{ padding: '12px', fontSize: '0.85rem' }}>
                    <div>Từ: {new Date(p.effectiveFrom).toLocaleDateString('vi-VN')}</div>
                    {p.effectiveTo && <div>Đến: {new Date(p.effectiveTo).toLocaleDateString('vi-VN')}</div>}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    {getPolicyStatusBadge(p.status)}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {p.status === 'DRAFT' && (
                        <button
                          onClick={() => handlePolicyAction(p.id, 'APPROVE')}
                          title="Duyệt áp dụng"
                          style={{ padding: '4px 8px', borderRadius: 6, background: '#16a34a', color: '#fff', border: 'none', cursor: 'pointer' }}
                        >
                          <CheckCircle size={14} />
                        </button>
                      )}
                      {p.status === 'ACTIVE' && (
                        <button
                          onClick={() => handlePolicyAction(p.id, 'STOP')}
                          title="Dừng áp dụng"
                          style={{ padding: '4px 8px', borderRadius: 6, background: '#ea580c', color: '#fff', border: 'none', cursor: 'pointer' }}
                        >
                          <StopCircle size={14} />
                        </button>
                      )}
                      {(p.status === 'DRAFT' || p.status === 'PENDING') && (
                        <button
                          onClick={() => handlePolicyAction(p.id, 'CANCEL')}
                          title="Hủy bỏ"
                          style={{ padding: '4px 8px', borderRadius: 6, background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer' }}
                        >
                          <XCircle size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => { setEditingPolicy(p); setShowPolicyModal(true); }}
                        title="Chỉnh sửa"
                        style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'none', cursor: 'pointer' }}
                      >
                        <Edit2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredPolicies.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                    Chưa có thiết lập hoàn phí nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Modal Cập nhật Phí giao hàng */}
      {showFeeModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: 'var(--bg-card, #fff)', borderRadius: 12, padding: 24,
            maxWidth: 420, width: '90%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ margin: '0 0 16px 0' }}>Điều chỉnh Phí giao hàng hệ thống</h3>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Mức phí mới (VNĐ):</label>
              <input
                type="number"
                value={newFeeAmount}
                onChange={(e) => setNewFeeAmount(parseFloat(e.target.value) || 0)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-color)', marginTop: 6 }}
              />
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Nếu để 0 đ, hệ thống xem như không tính phí ship.
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button onClick={() => setShowFeeModal(false)} className="btn-secondary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                Hủy bỏ
              </button>
              <button onClick={handleUpdateShippingFee} disabled={feeUpdating} className="btn-primary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                {feeUpdating ? 'Đang lưu...' : 'Lưu áp dụng ngay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tạo/Sửa Chính sách hoàn phí */}
      {showPolicyModal && editingPolicy && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: 'var(--bg-card, #fff)', borderRadius: 12, padding: 24,
            maxWidth: 580, width: '90%', maxHeight: '90vh', overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ margin: '0 0 16px 0' }}>
              {editingPolicy.id ? 'Chỉnh sửa chính sách hoàn phí' : 'Tạo mới thiết lập hoàn phí'}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Tên thiết lập (*):</label>
                <input
                  type="text"
                  value={editingPolicy.name || ''}
                  onChange={(e) => setEditingPolicy({ ...editingPolicy, name: e.target.value })}
                  placeholder="Ví dụ: Miễn phí vận chuyển cho cấp Hổ Phách từ 10tr"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Đối tượng áp dụng (Cấp bậc):</label>
                <select
                  value={editingPolicy.targetRank || 'ALL'}
                  onChange={(e) => setEditingPolicy({ ...editingPolicy, targetRank: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 4 }}
                >
                  {RANKS.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Thời gian áp dụng (*):</label>
                  <input
                    type="datetime-local"
                    value={editingPolicy.effectiveFrom ? editingPolicy.effectiveFrom.slice(0, 16) : ''}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, effectiveFrom: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 4 }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Thời gian kết thúc (tùy chọn):</label>
                  <input
                    type="datetime-local"
                    value={editingPolicy.effectiveTo ? editingPolicy.effectiveTo.slice(0, 16) : ''}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, effectiveTo: e.target.value ? e.target.value : undefined })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 4 }}
                  />
                </div>
              </div>

              {/* Cấu hình kênh App */}
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 12, background: 'rgba(0,0,0,0.01)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    id="appEnabled"
                    checked={editingPolicy.appEnabled ?? true}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, appEnabled: e.target.checked })}
                  />
                  <label htmlFor="appEnabled" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Áp dụng cho đơn hàng App</label>
                </div>
                {editingPolicy.appEnabled && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: '0.8rem' }}>Giá trị từ (VNĐ):</label>
                      <input
                        type="number"
                        value={editingPolicy.minOrderValueApp || 0}
                        onChange={(e) => setEditingPolicy({ ...editingPolicy, minOrderValueApp: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 2 }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem' }}>Nội dung hoàn phí:</label>
                      <input
                        type="text"
                        value={editingPolicy.refundNoteApp || ''}
                        onChange={(e) => setEditingPolicy({ ...editingPolicy, refundNoteApp: e.target.value })}
                        placeholder="Miễn phí giao hàng"
                        style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 2 }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Cấu hình kênh CMS */}
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 8, padding: 12, background: 'rgba(0,0,0,0.01)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    id="cmsEnabled"
                    checked={editingPolicy.cmsEnabled ?? true}
                    onChange={(e) => setEditingPolicy({ ...editingPolicy, cmsEnabled: e.target.checked })}
                  />
                  <label htmlFor="cmsEnabled" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Áp dụng cho đơn hàng CMS</label>
                </div>
                {editingPolicy.cmsEnabled && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: '0.8rem' }}>Giá trị từ (VNĐ):</label>
                      <input
                        type="number"
                        value={editingPolicy.minOrderValueCms || 0}
                        onChange={(e) => setEditingPolicy({ ...editingPolicy, minOrderValueCms: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 2 }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem' }}>Nội dung hoàn phí:</label>
                      <input
                        type="text"
                        value={editingPolicy.refundNoteCms || ''}
                        onChange={(e) => setEditingPolicy({ ...editingPolicy, refundNoteCms: e.target.value })}
                        placeholder="Miễn phí giao hàng"
                        style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)', marginTop: 2 }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button onClick={() => { setShowPolicyModal(false); setEditingPolicy(null); }} className="btn-secondary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                Hủy bỏ
              </button>
              <button onClick={handleSavePolicy} disabled={policySaving} className="btn-primary" style={{ padding: '8px 16px', borderRadius: 6 }}>
                {policySaving ? 'Đang lưu...' : 'Lưu thiết lập'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
