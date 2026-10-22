'use client';

import { useState, useEffect } from 'react';
import GlassCard from '@/components/ui/GlassCard';
import { transporterApi, TripDTO } from '@/lib/api';
import { X, Truck } from 'lucide-react';

interface TripFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  scheduleId: number;
  trip?: TripDTO | null;
}

const STATUS_OPTIONS: { value: TripDTO['status']; label: string }[] = [
  { value: 'PENDING', label: 'Chờ xử lý' },
  { value: 'IN_PROGRESS', label: 'Đang chạy' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const inputStyle = {
  width: '100%', padding: '10px 12px', background: 'var(--bg-secondary)',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)',
  fontSize: 14, boxSizing: 'border-box',
} as const;

export default function TripFormModal({ isOpen, onClose, onSuccess, scheduleId, trip }: TripFormModalProps) {
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<TripDTO['status']>('PENDING');
  const [vehicleId, setVehicleId] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (trip) {
      setDate(trip.date || '');
      setStatus(trip.status || 'PENDING');
      setVehicleId(trip.vehicleId != null ? String(trip.vehicleId) : '');
      setDriverName(trip.driverName || '');
      setDriverPhone(trip.driverPhone || '');
    } else {
      setDate(new Date().toISOString().split('T')[0]);
      setStatus('PENDING');
      setVehicleId('');
      setDriverName('');
      setDriverPhone('');
    }
  }, [isOpen, trip]);

  const handleSave = async () => {
    if (!date) {
      setError('Ngày chuyến là bắt buộc');
      return;
    }
    setSaving(true);
    setError('');
    const payload: Partial<TripDTO> = {
      date,
      status,
      vehicleId: vehicleId ? Number(vehicleId) : undefined,
      driverName: driverName || undefined,
      driverPhone: driverPhone || undefined,
    };
    try {
      if (trip) {
        await transporterApi.updateTrip(scheduleId, trip.id, payload);
      } else {
        await transporterApi.createTrip(scheduleId, payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Lưu chuyến thất bại');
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
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 560 }}>
        <GlassCard style={{ padding: 26 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Truck size={20} style={{ color: 'var(--accent-light)' }} />
              {trip ? 'Sửa chuyến' : 'Thêm chuyến'}
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Ngày chuyến *</label>
              <input type="date" className="form-input" style={inputStyle} value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Trạng thái</label>
              <select className="form-input" style={inputStyle} value={status} onChange={e => setStatus(e.target.value as TripDTO['status'])}>
                {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Mã xe</label>
              <input className="form-input" style={inputStyle} value={vehicleId} onChange={e => setVehicleId(e.target.value)} placeholder="VD: 12" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tài xế</label>
              <input className="form-input" style={inputStyle} value={driverName} onChange={e => setDriverName(e.target.value)} placeholder="Tên tài xế" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>SĐT tài xế</label>
              <input className="form-input" style={inputStyle} value={driverPhone} onChange={e => setDriverPhone(e.target.value)} placeholder="Số điện thoại" />
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 10, background: '#fee2e2', borderRadius: 8, color: '#dc2626', fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <button onClick={onClose} className="btn-outline">Hủy</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Đang lưu...' : trip ? 'Cập nhật' : 'Tạo chuyến'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
