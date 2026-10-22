'use client';

import { useState, useEffect } from 'react';
import GlassCard from '@/components/ui/GlassCard';
import { transporterApi, DriverDTO, TransporterRouteDTO } from '@/lib/api';
import { X, User } from 'lucide-react';

interface DriverFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transporterId: number;
  driver?: DriverDTO | null;
  routes?: TransporterRouteDTO[];
}

const inputStyle = {
  width: '100%', padding: '10px 12px', background: 'var(--bg-secondary)',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)',
  fontSize: 14, boxSizing: 'border-box',
} as const;

export default function DriverFormModal({ isOpen, onClose, onSuccess, transporterId, driver, routes }: DriverFormModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [routeId, setRouteId] = useState('' as any);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setName(driver?.name || '');
    setPhone(driver?.phone || '');
    setLicenseNumber(driver?.licenseNumber || '');
    setIsActive(driver?.isActive !== false);
    setRouteId(driver?.routeId != null ? String(driver.routeId) : '');
  }, [isOpen, driver]);

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Tên tài xế là bắt buộc');
      return;
    }
    setSaving(true);
    setError('');
    const payload: any = {
      name: name.trim(),
      phone: phone || undefined,
      licenseNumber: licenseNumber || undefined,
      isActive,
      routeId: routeId ? Number(routeId) : undefined,
    };
    try {
      if (driver) {
        await transporterApi.updateDriver(transporterId, driver.id, payload);
      } else {
        await transporterApi.createDriver(transporterId, payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Lưu tài xế thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: isOpen ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 520 }}>
        <GlassCard style={{ padding: 26 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
              <User size={20} style={{ color: 'var(--accent-light)' }} />
              {driver ? 'Sửa tài xế' : 'Thêm tài xế'}
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tên tài xế *</label>
              <input className="form-input" style={inputStyle} value={name} onChange={e => setName(e.target.value)} placeholder="VD: Nguyễn Văn B" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Số điện thoại</label>
                <input className="form-input" style={inputStyle} value={phone} onChange={e => setPhone(e.target.value)} placeholder="SĐT" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Số bằng lái</label>
                <input className="form-input" style={inputStyle} value={licenseNumber} onChange={e => setLicenseNumber(e.target.value)} placeholder="VD: B2-12345" />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tuyến gán</label>
                <select className="form-input" style={inputStyle} value={routeId ?? ''} onChange={e => setRouteId(e.target.value)}>
                  <option value="">-- Không gán --</option>
                  {(routes || []).map(r => (
                    <option key={r.id} value={r.id}>{r.routeName || `Tuyến #${r.id}`}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
                  Đang hoạt động
                </label>
              </div>
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 10, background: '#fee2e2', borderRadius: 8, color: '#dc2626', fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <button onClick={onClose} className="btn-outline">Hủy</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Đang lưu...' : driver ? 'Cập nhật' : 'Thêm tài xế'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
