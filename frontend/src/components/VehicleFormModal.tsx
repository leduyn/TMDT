'use client';

import { useState, useEffect } from 'react';
import GlassCard from '@/components/ui/GlassCard';
import { transporterApi, VehicleDTO, TransporterRouteDTO } from '@/lib/api';
import { X, Truck } from 'lucide-react';

interface VehicleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transporterId: number;
  vehicle?: VehicleDTO | null;
  routes?: TransporterRouteDTO[];
}

const inputStyle = {
  width: '100%', padding: '10px 12px', background: 'var(--bg-secondary)',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)',
  fontSize: 14, boxSizing: 'border-box',
} as const;

export default function VehicleFormModal({ isOpen, onClose, onSuccess, transporterId, vehicle, routes }: VehicleFormModalProps) {
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [capacity, setCapacity] = useState('' as any);
  const [isActive, setIsActive] = useState(true);
  const [routeId, setRouteId] = useState('' as any);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setPlateNumber(vehicle?.plateNumber || '');
    setVehicleType(vehicle?.vehicleType || '');
    setCapacity(vehicle?.capacity != null ? vehicle.capacity : '');
    setIsActive(vehicle?.isActive !== false);
    setRouteId(vehicle?.routeId != null ? String(vehicle.routeId) : '');
  }, [isOpen, vehicle]);

  const handleSave = async () => {
    if (!plateNumber.trim()) {
      setError('Biển số xe là bắt buộc');
      return;
    }
    setSaving(true);
    setError('');
    const payload: any = {
      plateNumber: plateNumber.trim(),
      vehicleType: vehicleType || undefined,
      capacity: capacity ? Number(capacity) : undefined,
      isActive,
      routeId: routeId ? Number(routeId) : undefined,
    };
    try {
      if (vehicle) {
        await transporterApi.updateVehicle(transporterId, vehicle.id, payload);
      } else {
        await transporterApi.createVehicle(transporterId, payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Lưu xe thất bại');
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
              <Truck size={20} style={{ color: 'var(--accent-light)' }} />
              {vehicle ? 'Sửa xe' : 'Thêm xe'}
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Biển số *</label>
              <input className="form-input" style={inputStyle} value={plateNumber} onChange={e => setPlateNumber(e.target.value)} placeholder="VD: 29C-123.45" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Loại xe</label>
                <input className="form-input" style={inputStyle} value={vehicleType} onChange={e => setVehicleType(e.target.value)} placeholder="VD: Xe 5 tấn" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tải trọng (tấn)</label>
                <input className="form-input" style={inputStyle} type="number" value={capacity ?? ''} onChange={e => setCapacity(e.target.value ? Number(e.target.value) : '')} placeholder="VD: 5" />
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
              {saving ? 'Đang lưu...' : vehicle ? 'Cập nhật' : 'Thêm xe'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
