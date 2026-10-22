'use client';

import { useState, useEffect } from 'react';
import GlassCard from '@/components/ui/GlassCard';
import { transporterApi, ScheduleDTO } from '@/lib/api';
import { X, CalendarClock } from 'lucide-react';

interface ScheduleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  routeId: number;
  schedule?: ScheduleDTO | null;
}

const DAY_OPTIONS = [
  { bit: 1, label: 'CN' },
  { bit: 2, label: 'T2' },
  { bit: 4, label: 'T3' },
  { bit: 8, label: 'T4' },
  { bit: 16, label: 'T5' },
  { bit: 32, label: 'T6' },
  { bit: 64, label: 'T7' },
];

const inputStyle = {
  width: '100%', padding: '10px 12px', background: 'var(--bg-secondary)',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)',
  fontSize: 14, boxSizing: 'border-box',
} as const;

export default function ScheduleFormModal({ isOpen, onClose, onSuccess, routeId, schedule }: ScheduleFormModalProps) {
  const [daysOfWeek, setDaysOfWeek] = useState(0);
  const [pickupTime, setPickupTime] = useState('08:00');
  const [dropoffTime, setDropoffTime] = useState('12:00');
  const [etaTime, setEtaTime] = useState('00:00');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (schedule) {
      setDaysOfWeek(schedule.daysOfWeek || 0);
      setPickupTime(schedule.pickupTime || '08:00');
      setDropoffTime(schedule.dropoffTime || '12:00');
      setEtaTime(schedule.etaTime || '00:00');
      setActive(schedule.active !== false);
    } else {
      setDaysOfWeek(0);
      setPickupTime('08:00');
      setDropoffTime('12:00');
      setEtaTime('00:00');
      setActive(true);
    }
  }, [isOpen, schedule]);

  const toggleDay = (bit: number) => {
    setDaysOfWeek(prev => (prev & bit ? prev & ~bit : prev | bit));
  };

  const handleSave = async () => {
    if (daysOfWeek === 0) {
      setError('Vui lòng chọn ít nhất một ngày chạy');
      return;
    }
    if (!pickupTime || !dropoffTime) {
      setError('Giờ nhận và giờ trả là bắt buộc');
      return;
    }
    setSaving(true);
    setError('');
    const payload: Partial<ScheduleDTO> = { daysOfWeek, pickupTime, dropoffTime, etaTime, active };
    try {
      if (schedule) {
        await transporterApi.updateSchedule(routeId, schedule.id, payload);
      } else {
        await transporterApi.createSchedule(routeId, payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Lưu lịch chạy thất bại');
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
              <CalendarClock size={20} style={{ color: 'var(--accent-light)' }} />
              {schedule ? 'Sửa lịch chạy' : 'Thêm lịch chạy'}
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Ngày chạy trong tuần *</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {DAY_OPTIONS.map(d => {
                  const selected = (daysOfWeek & d.bit) !== 0;
                  return (
                    <button
                      key={d.bit}
                      type="button"
                      onClick={() => toggleDay(d.bit)}
                      style={{
                        width: 44, height: 40, borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13,
                        background: selected ? 'var(--accent)' : 'var(--bg-secondary)',
                        color: selected ? '#fff' : 'var(--text-primary)',
                        border: `1px solid ${selected ? 'var(--accent)' : 'var(--border)'}`,
                      }}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Giờ nhận *</label>
                <input type="time" className="form-input" style={inputStyle} value={pickupTime} onChange={e => setPickupTime(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Giờ trả</label>
                <input type="time" className="form-input" style={inputStyle} value={dropoffTime} onChange={e => setDropoffTime(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Thời gian dự kiến</label>
                <input type="time" className="form-input" style={inputStyle} value={etaTime} onChange={e => setEtaTime(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" id="schedule-active" checked={active} onChange={e => setActive(e.target.checked)} />
              <label htmlFor="schedule-active" style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Đang hoạt động</label>
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 10, background: '#fee2e2', borderRadius: 8, color: '#dc2626', fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <button onClick={onClose} className="btn-outline">Hủy</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Đang lưu...' : schedule ? 'Cập nhật' : 'Tạo lịch chạy'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
