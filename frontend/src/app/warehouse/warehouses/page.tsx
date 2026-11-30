'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import PageHeader from '@/components/ui/PageHeader';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import { warehouseApi, WarehouseItemDTO, WarehouseRequestDTO } from '@/lib/api';
import { Building2, Edit, MapPin, Phone, Plus, User, X } from 'lucide-react';

export default function WarehouseListPage() {
  const [warehouses, setWarehouses] = useState<WarehouseItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<WarehouseItemDTO | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<WarehouseRequestDTO>({
    code: '',
    name: '',
    address: '',
    provinceName: '',
    managerName: '',
    phone: '',
    isDefault: false,
    active: true,
    note: '',
  });

  const loadWarehouses = () => {
    setLoading(true);
    warehouseApi.list(false)
      .then(setWarehouses)
      .catch(err => console.error('Failed to load warehouses:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadWarehouses();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      address: '',
      provinceName: '',
      managerName: '',
      phone: '',
      isDefault: false,
      active: true,
      note: '',
    });
    setShowModal(true);
  };

  const openEdit = (w: WarehouseItemDTO) => {
    setEditing(w);
    setForm({
      code: w.code,
      name: w.name,
      address: w.address || '',
      provinceName: w.provinceName || '',
      managerName: w.managerName || '',
      phone: w.phone || '',
      isDefault: w.isDefault,
      active: w.active,
      note: w.note || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await warehouseApi.update(editing.id, form);
      } else {
        await warehouseApi.create(form);
      }
      setShowModal(false);
      loadWarehouses();
    } catch (err: any) {
      alert(err?.message || 'Lỗi lưu kho hàng');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (w: WarehouseItemDTO) => {
    try {
      await warehouseApi.toggleStatus(w.id, !w.active);
      loadWarehouses();
    } catch (err: any) {
      alert(err?.message || 'Không thể thay đổi trạng thái kho');
    }
  };

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader
          title="Danh sách Kho hàng"
          subtitle="Quản lý các điểm kho lưu trữ, người phụ trách và thiết lập kho xuất mặc định"
          icon="Building2"
          actions={
            <button type="button" onClick={openCreate} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Plus size={18} /> Thêm kho mới
            </button>
          }
        />

        {loading ? (
          <GlassCard style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải danh sách kho...</GlassCard>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
            {warehouses.map(w => (
              <GlassCard key={w.id} style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '1.1rem' }}>{w.name}</strong>
                      {w.isDefault && <Badge label="Mặc định" type="info" />}
                      <Badge label={w.active ? 'Hoạt động' : 'Tạm ngưng'} type={w.active ? 'success' : 'error'} />
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--accent-light)', marginTop: 4, fontWeight: 600 }}>
                      Mã kho: {w.code}
                    </div>
                  </div>
                  <button type="button" onClick={() => openEdit(w)} className="btn-outline" style={{ padding: 6 }}>
                    <Edit size={15} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(99,102,241,0.08)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Số mã sản phẩm</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--accent-light)' }}>{w.skuCount}</div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(16,185,129,0.08)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tổng tồn thực tế</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#34d399' }}>{w.totalOnHand.toLocaleString('vi-VN')}</div>
                  </div>
                </div>

                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={14} color="var(--text-muted)" />
                    <span>{w.address || w.provinceName || 'Chưa cập nhật địa chỉ'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <User size={14} color="var(--text-muted)" />
                    <span>Phụ trách: {w.managerName || '---'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Phone size={14} color="var(--text-muted)" />
                    <span>SĐT: {w.phone || '---'}</span>
                  </div>
                </div>

                {!w.isDefault && (
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="button" onClick={() => handleToggleActive(w)} className="btn-outline" style={{ padding: '5px 12px', fontSize: '0.8rem' }}>
                      {w.active ? 'Ngưng hoạt động' : 'Kích hoạt lại'}
                    </button>
                  </div>
                )}
              </GlassCard>
            ))}
          </div>
        )}

        {showModal && (
          <div
            style={{
              position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.72)',
              backdropFilter: 'blur(6px)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20
            }}
            onClick={() => setShowModal(false)}
          >
            <form
              onSubmit={handleSave}
              className="glass-card"
              style={{
                width: '100%', maxWidth: 540, padding: 28, borderRadius: 20,
                background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)', display: 'flex', flexDirection: 'column', gap: 14
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem' }}>{editing ? 'Cập nhật kho hàng' : 'Thêm kho hàng mới'}</h2>
                <button type="button" onClick={() => setShowModal(false)} className="btn-outline" style={{ padding: 6 }}>
                  <X size={18} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Mã kho *</label>
                  <input
                    required
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value })}
                    placeholder="KHO-HN"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Tên kho *</label>
                  <input
                    required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Kho Hà Nội"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Người phụ trách</label>
                  <input
                    value={form.managerName || ''}
                    onChange={e => setForm({ ...form, managerName: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Số điện thoại</label>
                  <input
                    value={form.phone || ''}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Tỉnh / Thành phố</label>
                <input
                  value={form.provinceName || ''}
                  onChange={e => setForm({ ...form, provinceName: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Địa chỉ chi tiết</label>
                <input
                  value={form.address || ''}
                  onChange={e => setForm({ ...form, address: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.9rem' }}>
                <input
                  type="checkbox"
                  checked={!!form.isDefault}
                  onChange={e => setForm({ ...form, isDefault: e.target.checked })}
                />
                Đặt làm kho mặc định khi tạo đơn hàng mới
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn-outline">Hủy</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Đang lưu...' : 'Lưu thông tin'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Main>
    </>
  );
}

