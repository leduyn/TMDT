'use client';

import { useState, useEffect } from 'react';
import { transporterApi, ScheduleDTO, TripDTO, TransporterDTO, TransporterSearchResultDTO } from '@/lib/api';
import { addressApi, CurrentRegionDTO } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import TransporterQuickCreateModal from '@/components/TransporterQuickCreateModal';
import { Search, X, Check, Truck, Plus, Calendar, Clock } from 'lucide-react';

interface TransporterPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (transporter: TransporterDTO, trip: TripDTO) => void;
}

export default function TransporterPickerModal({ isOpen, onClose, onSelect }: TransporterPickerModalProps) {
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [originWards, setOriginWards] = useState<CurrentRegionDTO[]>([]);
  const [destWards, setDestWards] = useState<CurrentRegionDTO[]>([]);
  const [originProvinceCode, setOriginProvinceCode] = useState<number | undefined>();
  const [originWardCode, setOriginWardCode] = useState<number | undefined>();
  const [destProvinceCode, setDestProvinceCode] = useState<number | undefined>();
  const [destWardCode, setDestWardCode] = useState<number | undefined>();
  const [results, setResults] = useState<TransporterSearchResultDTO[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [selectedTransporter, setSelectedTransporter] = useState<TransporterDTO | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleDTO | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<TripDTO | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState<number>(0);

  const handleQuickCreated = (result: { transporter: TransporterDTO; route: any }) => {
    setShowQuickCreate(false);
    if (selectedTransporter && selectedTrip) {
      onSelect(selectedTransporter, selectedTrip);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    addressApi.getCurrentProvinces().then(setProvinces).catch(() => {});
    transporterApi.getPickupConfig().then((config: any) => {
      if (config.provinceCode) {
        setOriginProvinceCode(config.provinceCode);
        addressApi.getCurrentWards(config.provinceCode).then(setOriginWards).catch(() => {});
      }
      if (config.wardCode) setOriginWardCode(config.wardCode);
    }).catch(() => {});
    setResults(null);
    setSelectedTransporter(null);
    setSelectedSchedule(null);
    setSelectedTrip(null);
  }, [isOpen]);

  const handleOriginProvinceChange = (code: number | undefined) => {
    setOriginProvinceCode(code);
    setOriginWardCode(undefined);
    if (code) {
      addressApi.getCurrentWards(code).then(setOriginWards).catch(() => setOriginWards([]));
    } else {
      setOriginWards([]);
    }
  };

  const handleDestProvinceChange = (code: number | undefined) => {
    setDestProvinceCode(code);
    setDestWardCode(undefined);
    if (code) {
      addressApi.getCurrentWards(code).then(setDestWards).catch(() => setDestWards([]));
    } else {
      setDestWards([]);
    }
  };

  const getDayBitmask = (dow: number): number => {
    let bitmask = 0;
    if (dow >= 1 && dow <= 5) bitmask = dow + 1;
    else if (dow === 6) bitmask = 7;
    else if (dow === 7) bitmask = 1;
    return bitmask;
  };

  const getDayNames = (bitmask: number): string => {
    const days: string[] = [];
    if (bitmask & 2) days.push('T2');
    if (bitmask & 3) days.push('T3');
    if (bitmask & 4) days.push('T4');
    if (bitmask & 8) days.push('T5');
    if (bitmask & 16) days.push('T6');
    if (bitmask & 32) days.push('T7');
    if (bitmask & 1) days.push('CN');
    return days.join(', ') || 'Chọn ngày';
  };

  const handleSearch = async () => {
    setSearching(true);
    setResults(null);
    setSelectedSchedule(null);
    setSelectedTrip(null);
    try {
      const data = await transporterApi.search({
        originProvinceCode, originWardCode, destProvinceCode, destWardCode,
      });
      setResults(data);
      if (data && data.length > 0) {
        const firstTransporter = data[0].transporter;
        if (firstTransporter.routes && firstTransporter.routes.length > 0) {
          const routes = firstTransporter.routes.filter((r: any) => r.active);
          if (routes.length > 0) {
            const schedules = await transporterApi.getSchedules(routes[0].id);
            setSelectedSchedule(schedules.length > 0 ? schedules[0] : null);
            const today = new Date();
            const dow = today.getDay();
            let dowValue = dow + 1;
            if (dowValue === 7) dowValue = 1;
            setDayOfWeek(dowValue);
            if (selectedSchedule) {
              const trips = await transporterApi.getTrips(selectedSchedule.id, new Date().toISOString().split('T')[0]);
              setSelectedTrip(trips.find((t: any) => t.status === 'PENDING') || trips[0] || null);
            }
          }
        }
      }
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const renderSelect = (label: string, value: number | undefined, options: { code: number; name: string }[], onChange: (v: number | undefined) => void) => (
    <div style={{ flex: 1, minWidth: 160 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>{label}</label>
      <select
        className="form-input"
        value={value ?? ''}
        onChange={e => onChange(e.target.value ? Number(e.target.value) : undefined)}
      >
        <option value="">-- Chọn --</option>
        {options.map(o => <option key={o.code} value={o.code}>{o.name}</option>)}
      </select>
    </div>
  );

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: isOpen ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 800 }}>
        <GlassCard style={{ padding: 26 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>Tìm chành xe</h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 10, marginBottom: 16 }}>
            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 10, fontWeight: 600 }}>
              Gửi từ
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {renderSelect('Tỉnh / Thành', originProvinceCode, provinces, handleOriginProvinceChange)}
              {renderSelect('Phường / Xã', originWardCode, originWards, setOriginWardCode)}
            </div>

            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', margin: '16px 0 10px', fontWeight: 600 }}>
              Đến
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {renderSelect('Tỉnh / Thành', destProvinceCode, provinces, handleDestProvinceChange)}
              {renderSelect('Phường / Xã', destWardCode, destWards, setDestWardCode)}
            </div>

            <div style={{ marginTop: 16 }}>
              <button
                onClick={handleSearch}
                disabled={searching || !destProvinceCode}
                className="btn-primary"
                style={{ width: '100%', padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <Search size={16} />
                {searching ? 'Đang tìm...' : 'Tìm kiếm'}
              </button>
            </div>
          </div>
        </GlassCard>

        {/* Schedule/Trip selection - shown after search results */}
        {selectedTransporter && (
          <GlassCard style={{ marginTop: 24, padding: 20 }}>
            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 10, fontWeight: 600 }}>
              Lịch chạy cho tuyến {selectedTransporter.name}
            </div>
            {selectedSchedule ? (
              <div style={{ background: 'var(--bg-secondary)', padding: 12, borderRadius: 8, marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontWeight: 600 }}>Thời gian:</span>
                  <span>{selectedSchedule.pickupTime} - {selectedSchedule.dropoffTime}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span>Ngày hoạt động:</span> {getDayNames(selectedSchedule.daysOfWeek)}
                </div>
              </div>
            ) : (
              <div style={{ padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                Chưa có lịch chạy cho tuyến này.
              </div>
            )}

            {selectedSchedule && (
              <div style={{ background: 'var(--bg-secondary)', padding: 12, borderRadius: 8, marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontWeight: 600 }}>Ngày hôm nay:</span>
                  <span>{dayOfWeek ? getDayNames(getDayBitmask(dayOfWeek)).split(',')[0] || 'Chọn ngày' : 'Chọn ngày'}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span>Tìm chuyến phù hợp:</span> {selectedTrip ? (
                    <span style={{ color: '#10b981' }}>
                      <Clock size={12} /> Lịch đã cấu hình (scheduleId: {selectedTrip.scheduleId})
                    </span>
                  ) : (
                    <span>Chưa có chuyến phù hợp</span>
                  )}
                </div>
              </div>
            )}

            {selectedSchedule && selectedTrip ? (
              <div style={{ marginTop: 16 }}>
                <h4 style={{ marginBottom: 8, fontSize: 12, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Chọn chuyến</h4>
                <button
                  onClick={() => onSelect(selectedTransporter, selectedTrip)}
                  style={{
                    width: '100%', padding: 8, fontSize: 12,
                    background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 6,
                  }}
                >
                  <Check size={14} /> Chọn chuyến này
                </button>
              </div>
            ) : (
              <div style={{ padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                Chọn chuyến phù hợp theo thời gian của bạn.
              </div>
            )}
          </GlassCard>
        )}

        {/* Search results below the modal */}
        {searching ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>Đang tìm kiếm...</div>
        ) : results !== null && results.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-secondary)' }}>
            Không tìm thấy chành xe phù hợp với tuyến này
          </div>
        ) : null}
        {results !== null && results.length > 0 && !searching && results.map((result: any) => {
          const transporter = result.transporter;
          return (
            <div key={transporter.id} style={{ marginBottom: 8, padding: 8, borderRadius: 6, background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Truck size={14} style={{ color: 'var(--accent-light)' }} />
                <span style={{ fontWeight: 600 }}>{transporter.name}</span>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{transporter.phone || ''}</span>
              </div>
              <button
                style={{
                  marginTop: 4, width: '100%', padding: 6, fontSize: 11,
                  background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 4,
                }}
                onClick={() => {
                  setSelectedTransporter(transporter);
                  const routes = transporter.routes.filter((r: any) => r.active);
                  if (routes.length > 0) {
                    transporterApi.getSchedules(routes[0].id).then((schedules: any) => {
                      if (schedules && schedules.length > 0) {
                        setSelectedSchedule(schedules[0]);
                        const today = new Date();
                        const dow = today.getDay();
                        let dowValue = dow + 1;
                        if (dowValue === 7) dowValue = 1;
                        setDayOfWeek(dowValue);
                        transporterApi.getTrips(schedules[0].id, new Date().toISOString().split('T')[0]).then((trips: any) => {
                          if (trips && trips.length > 0) {
                            setSelectedTrip(trips.find((t: any) => t.status === 'PENDING') || trips[0] || null);
                          }
                        });
                      }
                    });
                  }
                }}>
                  Chọn tuyến
                </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}