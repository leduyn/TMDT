'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import { agencyStaffApi, AgencyStaffDTO, CreateAgencyStaffRequest, UpdateAgencyStaffRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

import PageHeader from '@/components/ui/PageHeader';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import { Users, UserPlus, Edit, Trash2, X } from 'lucide-react';

export default function AgencyStaffPage() {
  const { user, isLoading: authLoading, isStaff } = useAuth();
  const [staffList, setStaffList] = useState<AgencyStaffDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<AgencyStaffDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    password: '',
    canCreateOrder: true,
    canViewPrices: true,
    canViewPromotions: true,
    active: true,
  });

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        window.location.href = '/login';
        return;
      }
      if (!user.roles?.includes('ROLE_AGENCY')) {
        setError('Bạn không có quyền truy cập trang này.');
        setIsLoading(false);
        return;
      }
      if (isStaff) {
        setError('Tài khoản nhân viên không có quyền quản lý tài khoản.');
        setIsLoading(false);
        return;
      }
      fetchStaff();
    }
  }, [user, authLoading, isStaff]);

  const fetchStaff = async () => {
    const agencyId = user?.agencyId;
    if (!agencyId) {
      setError('Không tìm thấy thông tin Đại lý cho tài khoản này.');
      setIsLoading(false);
      return;
    }
    try {
      setError('');
      setIsLoading(true);
      const data = await agencyStaffApi.getByAgency(agencyId);
      setStaffList(data || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Lỗi khi tải danh sách tài khoản.');
    } finally {
      setIsLoading(false);
    }
  };

  const openAdd = () => {
    setEditingStaff(null);
    setForm({ fullName: '', phone: '', password: '', canCreateOrder: true, canViewPrices: true, canViewPromotions: true, active: true });
    setShowModal(true);
  };

  const openEdit = (staff: AgencyStaffDTO) => {
    setEditingStaff(staff);
    setForm({ fullName: staff.fullName, phone: staff.phone, password: '', canCreateOrder: staff.canCreateOrder, canViewPrices: staff.canViewPrices, canViewPromotions: staff.canViewPromotions, active: staff.active });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.fullName.trim() || !form.phone.trim()) {
      setError('Vui lòng nhập đầy đủ Họ tên và Số điện thoại');
      return;
    }
    if (!editingStaff && form.password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingStaff) {
        const body: UpdateAgencyStaffRequest = {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          password: form.password || undefined,
          active: form.active,
          canCreateOrder: form.canCreateOrder,
          canViewPrices: form.canViewPrices,
          canViewPromotions: form.canViewPromotions,
        };
        await agencyStaffApi.update(editingStaff.id, body);
      } else {
        const body: CreateAgencyStaffRequest = {
          agencyId: user?.agencyId,
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          password: form.password,
          canCreateOrder: form.canCreateOrder,
          canViewPrices: form.canViewPrices,
          canViewPromotions: form.canViewPromotions,
        };
        await agencyStaffApi.create(body);
      }
      setShowModal(false);
      fetchStaff();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu tài khoản.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (staff: AgencyStaffDTO) => {
    if (!window.confirm(`Xóa tài khoản của ${staff.fullName}?`)) return;
    try {
      setError('');
      await agencyStaffApi.remove(staff.id);
      fetchStaff();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi xóa tài khoản.');
    }
  };

  const permLabel = (staff: AgencyStaffDTO) => {
    const perms: string[] = [];
    if (staff.canCreateOrder) perms.push('Tạo đơn');
    if (staff.canViewPrices) perms.push('Xem giá');
    if (staff.canViewPromotions) perms.push('CTKM');
    return perms;
  };

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader
          title="Quản lý tài khoản nhân viên"
          subtitle="Tạo và phân quyền tài khoản đăng nhập cho nhân viên của Đại lý"
          icon="Users"
        />

        {error && !isLoading && (
          <div className="error-message" style={{ marginBottom: 16, padding: 12, background: '#fee2e2', borderRadius: 8, color: '#dc2626' }}>
            {error}
          </div>
        )}

        {!isLoading && !error && (
          <GlassCard style={{ padding: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10, color: 'var(--accent-light)' }}>
                <Users size={20} /> Tài khoản nhân viên
              </h3>
              <button
                onClick={openAdd}
                className="btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 12, cursor: 'pointer' }}
              >
                <UserPlus size={16} /> Thêm tài khoản
              </button>
            </div>

            {staffList.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '12px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Họ tên</th>
                      <th style={{ padding: '12px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Số điện thoại</th>
                      <th style={{ padding: '12px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Quyền</th>
                      <th style={{ padding: '12px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Trạng thái</th>
                      <th style={{ padding: '12px 8px', color: 'var(--text-muted)', fontWeight: 600 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map((staff) => {
                      const perms = permLabel(staff);
                      return (
                        <tr key={staff.id} style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.2s' }}>
                          <td style={{ padding: '16px 8px', fontWeight: 600 }}>{staff.fullName}</td>
                          <td style={{ padding: '16px 8px' }}>{staff.phone}</td>
                          <td style={{ padding: '16px 8px' }}>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {perms.map(p => (
                                <Badge
                                  key={p}
                                  label={p}
                                  type={p === 'Tạo đơn' ? 'primary' : p === 'Xem giá' ? 'success' : 'warning'}
                                />
                              ))}
                              {perms.length === 0 && (
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Không có quyền</span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '16px 8px' }}>
                            <Badge label={staff.active ? 'Hoạt động' : 'Vô hiệu'} type={staff.active ? 'success' : 'error'} />
                          </td>
                          <td style={{ padding: '16px 8px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                              <button onClick={() => openEdit(staff)} className="btn-outline" style={{ padding: '8px 12px', borderRadius: 8, cursor: 'pointer' }}>
                                <Edit size={15} />
                              </button>
                              <button onClick={() => handleDelete(staff)} className="btn-outline" style={{ padding: '8px 12px', borderRadius: 8, cursor: 'pointer', color: '#ef4444' }}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 0', border: '1px dashed var(--border)', borderRadius: 12 }}>
                <Users size={40} style={{ marginBottom: 16, opacity: 0.2 }} />
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>Chưa có tài khoản nhân viên nào</p>
              </div>
            )}
          </GlassCard>
        )}

        {showModal && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 1000, padding: 20
          }}>
            <div className="glass-card fade-in-up" style={{
              width: '100%', maxWidth: '480px', maxHeight: '90vh',
              overflowY: 'auto', padding: 32, borderRadius: 24,
              border: '1px solid rgba(255, 255, 255, 0.1)',
              position: 'relative',
              background: 'rgba(25, 25, 35, 0.95)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
            }}>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  position: 'absolute', top: 20, right: 20,
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)', transition: 'color 0.2s'
                }}
              >
                <X size={24} />
              </button>

              <h2 style={{ margin: '0 0 16px 0', fontSize: '1.4rem', fontWeight: 700, color: '#818cf8', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Users size={24} /> {editingStaff ? 'Cập nhật tài khoản' : 'Tạo tài khoản nhân viên'}
              </h2>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Họ tên</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="input-field"
                  placeholder="Nhập họ tên"
                />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Số điện thoại</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input-field"
                  placeholder="SĐT dùng để đăng nhập"
                />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  {editingStaff ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu'}
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-field"
                  placeholder={editingStaff ? 'Để trống nếu giữ nguyên' : 'Ít nhất 6 ký tự'}
                />
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.85rem' }}>Phân quyền</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {([
                    ['canCreateOrder', 'Tạo đơn hàng'],
                    ['canViewPrices', 'Xem giá sản phẩm'],
                    ['canViewPromotions', 'Xem thông tin CTKM'],
                  ] as const).map(([key, label]) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.95rem' }}>
                      <input
                        type="checkbox"
                        checked={form[key]}
                        onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                        style={{ width: 17, height: 17, accentColor: 'var(--accent)' }}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {editingStaff && (
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.95rem' }}>
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                      style={{ width: 17, height: 17, accentColor: 'var(--accent)' }}
                    />
                    Hoạt động
                  </label>
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button onClick={() => setShowModal(false)} className="btn-outline" style={{ padding: '10px 24px', borderRadius: 12, cursor: 'pointer' }}>Hủy</button>
                <button onClick={handleSave} disabled={saving}
                  style={{
                    padding: '10px 24px', borderRadius: 12, cursor: 'pointer', border: 'none',
                    background: saving ? 'rgba(99,102,241,0.5)' : 'var(--accent)', color: 'white', fontWeight: 600,
                    display: 'flex', alignItems: 'center', gap: 8
                  }}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </div>
          </div>
        )}
      </Main>
    </>
  );
}
