'use client';

import { useState, useEffect, useCallback } from 'react';
import { transporterApi, TransporterDTO, ScheduleDTO, TripDTO, TransporterContactDTO, TransporterRouteDTO, VehicleDTO, DriverDTO } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Truck, Phone, Mail, User, MapPin, Calendar, Route as RouteIcon, Users, Truck as TruckIcon, IdCard, Plus, Pencil, Trash2, Clock, ChevronDown, ChevronRight } from 'lucide-react';
import GlassCard from '@/components/ui/GlassCard';
import Badge, { BadgeType } from '@/components/ui/Badge';
import ContactFormModal from '@/components/ContactFormModal';
import RouteFormModal from '@/components/RouteFormModal';
import VehicleFormModal from '@/components/VehicleFormModal';
import DriverFormModal from '@/components/DriverFormModal';
import ScheduleFormModal from '@/components/schedule/ScheduleFormModal';
import TripFormModal from '@/components/trip/TripFormModal';
import TransporterQuickCreateModal from '@/components/TransporterQuickCreateModal';

const DAY_LIST = [
  { bit: 2, label: 'T2' },
  { bit: 4, label: 'T3' },
  { bit: 8, label: 'T4' },
  { bit: 16, label: 'T5' },
  { bit: 32, label: 'T6' },
  { bit: 64, label: 'T7' },
  { bit: 1, label: 'CN' },
];

function formatDays(bitmask: number): string {
  if (!bitmask) return '—';
  const parts = DAY_LIST.filter(d => (bitmask & d.bit) !== 0).map(d => d.label);
  return parts.length ? parts.join(', ') : '—';
}

function tripStatusBadge(status: TripDTO['status']): { label: string; type: BadgeType } {
  switch (status) {
    case 'PENDING': return { label: 'Chờ xử lý', type: 'warning' };
    case 'IN_PROGRESS': return { label: 'Đang chạy', type: 'info' };
    case 'COMPLETED': return { label: 'Hoàn thành', type: 'success' };
    case 'CANCELLED': return { label: 'Đã hủy', type: 'error' };
    default: return { label: status, type: 'info' };
  }
}

const rowBtn = {
  background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
  padding: 4, borderRadius: 6, display: 'inline-flex',
} as const;

export default function TransporterDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { user } = useAuth();

  const [transporter, setTransporter] = useState<TransporterDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const [schedulesByRoute, setSchedulesByRoute] = useState<Record<number, ScheduleDTO[]>>({});
  const [tripsBySchedule, setTripsBySchedule] = useState<Record<number, TripDTO[]>>({});
  const [expandedSchedules, setExpandedSchedules] = useState<Record<number, boolean>>({});

  const [contactModal, setContactModal] = useState<{ open: boolean; item?: TransporterContactDTO | null }>({ open: false });
  const [routeModal, setRouteModal] = useState<{ open: boolean; item?: TransporterRouteDTO | null }>({ open: false });
  const [vehicleModal, setVehicleModal] = useState<{ open: boolean; item?: VehicleDTO | null }>({ open: false });
  const [driverModal, setDriverModal] = useState<{ open: boolean; item?: DriverDTO | null }>({ open: false });
  const [scheduleModal, setScheduleModal] = useState<{ open: boolean; routeId?: number; item?: ScheduleDTO | null }>({ open: false });
  const [tripModal, setTripModal] = useState<{ open: boolean; scheduleId?: number; item?: TripDTO | null }>({ open: false });
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);

  const isManager = user?.roles?.includes('ROLE_ADMIN') || user?.roles?.includes('ROLE_COMPANY');

  const loadSchedulesAndTrips = useCallback(async (routes: TransporterRouteDTO[]) => {
    const scheduleMap: Record<number, ScheduleDTO[]> = {};
    const tripMap: Record<number, TripDTO[]> = {};
    const schedulePromises = routes.map(async (route) => {
      try {
        const schedules = await transporterApi.getSchedules(route.id);
        scheduleMap[route.id] = schedules;
        const tripPromises = schedules.map(async (s) => {
          try {
            const trips = await transporterApi.getTrips(s.id);
            tripMap[s.id] = trips;
          } catch { tripMap[s.id] = []; }
        });
        await Promise.all(tripPromises);
      } catch { scheduleMap[route.id] = []; }
    });
    await Promise.all(schedulePromises);
    setSchedulesByRoute(scheduleMap);
    setTripsBySchedule(tripMap);
  }, []);

  const reload = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await transporterApi.getById(Number(id));
      setTransporter(data);
      setError('');
      await loadSchedulesAndTrips(data.routes || []);
    } catch (err: any) {
      setError(err.message || 'Lỗi tải thông tin chành xe');
    } finally {
      setLoading(false);
    }
  }, [id, loadSchedulesAndTrips]);

  useEffect(() => { reload(); }, [reload]);

  const toggleExpand = async (scheduleId: number) => {
    const willExpand = !expandedSchedules[scheduleId];
    setExpandedSchedules(prev => ({ ...prev, [scheduleId]: willExpand }));
    if (willExpand && tripsBySchedule[scheduleId] === undefined) {
      try {
        const trips = await transporterApi.getTrips(scheduleId);
        setTripsBySchedule(prev => ({ ...prev, [scheduleId]: trips }));
      } catch { setTripsBySchedule(prev => ({ ...prev, [scheduleId]: [] })); }
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
        <Truck size={48} style={{ margin: '0 auto 16px', opacity: 0.4 }} />
        <p>Đang tải thông tin chành xe...</p>
      </div>
    );
  }

  if (error || !transporter) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
        <p style={{ color: '#dc2626' }}>{error || 'Không tìm thấy chành xe'}</p>
        <button className="btn-outline" style={{ marginTop: 16 }} onClick={() => router.push('/transporters')}>
          Quay lại danh sách
        </button>
      </div>
    );
  }

  const statusType: BadgeType = transporter.status === 'ACTIVE' ? 'success' : 'error';
  const statusLabel = transporter.status === 'ACTIVE' ? 'Hoạt động' : 'Ngừng hoạt động';
  const routes = transporter.routes || [];
  const transporterId = transporter.id;

  const InfoRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ color: 'var(--text-muted)', display: 'flex' }}>{icon}</span>
      <span style={{ minWidth: 130, color: 'var(--text-secondary)', fontSize: 13 }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{value || '—'}</span>
    </div>
  );

  const Section = ({ icon, title, count, action, children }: { icon: React.ReactNode; title: string; count?: number; action?: React.ReactNode; children: React.ReactNode }) => (
    <GlassCard style={{ padding: 20, marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <span style={{ color: 'var(--accent-light)', display: 'flex' }}>{icon}</span>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>{title}</h3>
        {count !== undefined && <Badge label={String(count)} type="info" />}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>{action}</div>
      </div>
      {children}
    </GlassCard>
  );

  const empty = <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Chưa có dữ liệu.</p>;

  const handleDelete = async (label: string, fn: () => Promise<void>) => {
    if (!confirm(`Xác nhận xóa ${label}?`)) return;
    try {
      await fn();
      await reload();
    } catch (err: any) {
      alert(err.message || 'Xóa thất bại');
    }
  };

  const addBtn = (label: string, onClick: () => void) => (
    <button className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }} onClick={onClick}>
      <Plus size={15} /> {label}
    </button>
  );
  const editBtn = (onClick: () => void) => (
    <button style={rowBtn} title="Sửa" onClick={onClick}><Pencil size={15} /></button>
  );
  const delBtn = (onClick: () => void) => (
    <button style={{ ...rowBtn, color: '#dc2626' }} title="Xóa" onClick={onClick}><Trash2 size={15} /></button>
  );

  return (
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <button onClick={() => router.push('/transporters')} className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={16} /> Quay lại
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Truck size={24} style={{ color: 'var(--accent-light)' }} />
          <div>
            <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{transporter.name}</h1>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'monospace' }}>{transporter.code}</span>
          </div>
        </div>
        <Badge label={statusLabel} type={statusType} />
        {isManager && (
          <button className="btn-outline" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setQuickCreateOpen(true)}>
            <Plus size={15} /> Tạo nhanh chành xe
          </button>
        )}
      </div>

      <GlassCard style={{ padding: 20 }}>
        <h3 style={{ marginTop: 0, fontSize: '1rem', marginBottom: 8 }}>Thông tin chung</h3>
        <InfoRow icon={<IdCard size={16} />} label="Tên chành xe" value={transporter.name} />
        <InfoRow icon={<IdCard size={16} />} label="Tên viết tắt" value={transporter.shortName} />
        <InfoRow icon={<Phone size={16} />} label="Số điện thoại" value={transporter.phone} />
        <InfoRow icon={<Mail size={16} />} label="Email" value={transporter.email} />
        <InfoRow icon={<User size={16} />} label="Người liên hệ" value={transporter.contactPerson} />
        <InfoRow icon={<MapPin size={16} />} label="Địa chỉ" value={[transporter.wardName, transporter.provinceName].filter(Boolean).join(', ')} />
        <InfoRow icon={<Calendar size={16} />} label="Ngày tạo" value={transporter.createdAt ? new Date(transporter.createdAt).toLocaleDateString('vi-VN') : undefined} />
        {transporter.note && <InfoRow icon={<User size={16} />} label="Ghi chú" value={transporter.note} />}
      </GlassCard>

      <Section
        icon={<RouteIcon size={18} />}
        title="Tuyến đường"
        count={routes.length}
        action={isManager ? addBtn('Thêm tuyến', () => setRouteModal({ open: true })) : undefined}
      >
        {routes.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {routes.map(r => (
              <div key={r.id} style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontWeight: 600 }}>{r.routeName || 'Tuyến'}</div>
                  {r.active === false && <Badge label="Ngừng" type="warning" />}
                  {isManager && (
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
                      {editBtn(() => setRouteModal({ open: true, item: r }))}
                      {delBtn(() => handleDelete('tuyến đường', () => transporterApi.deleteRoute(transporterId, r.id)))}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {[r.originProvinceName, r.originWardName].filter(Boolean).join(', ') || '—'} →{' '}
                  {[r.destProvinceName, r.destWardName].filter(Boolean).join(', ') || '—'}
                </div>
                {r.deliveryDays != null && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Thời gian giao: {r.deliveryDays} ngày</div>
                )}
              </div>
            ))}
          </div>
        ) : empty}
      </Section>

      <Section
        icon={<Users size={18} />}
        title="Người liên hệ"
        count={transporter.contacts?.length}
        action={isManager ? addBtn('Thêm liên hệ', () => setContactModal({ open: true })) : undefined}
      >
        {transporter.contacts && transporter.contacts.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {transporter.contacts.map(c => (
              <div key={c.id} style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontWeight: 600 }}>{c.name}{c.isPrimary ? ' (chính)' : ''}</div>
                  {isManager && (
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
                      {editBtn(() => setContactModal({ open: true, item: c }))}
                      {delBtn(() => handleDelete('người liên hệ', () => transporterApi.deleteContact(transporterId, c.id)))}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {c.position ? `${c.position} • ` : ''}{c.phone || '—'}
                </div>
              </div>
            ))}
          </div>
        ) : empty}
      </Section>

      <Section
        icon={<TruckIcon size={18} />}
        title="Xe"
        count={transporter.vehicles?.length}
        action={isManager ? addBtn('Thêm xe', () => setVehicleModal({ open: true })) : undefined}
      >
        {transporter.vehicles && transporter.vehicles.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {transporter.vehicles.map(v => (
              <div key={v.id} style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontWeight: 600 }}>{v.plateNumber || '—'}</div>
                  {v.isActive === false && <Badge label="Ngừng" type="warning" />}
                  {isManager && (
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
                      {editBtn(() => setVehicleModal({ open: true, item: v }))}
                      {delBtn(() => handleDelete('xe', () => transporterApi.deleteVehicle(transporterId, v.id)))}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {[v.vehicleType, v.capacity ? `${v.capacity} tạ` : null, v.routeName ? `Tuyến: ${v.routeName}` : null].filter(Boolean).join(' • ') || '—'}
                </div>
              </div>
            ))}
          </div>
        ) : empty}
      </Section>

      <Section
        icon={<User size={18} />}
        title="Tài xế"
        count={transporter.drivers?.length}
        action={isManager ? addBtn('Thêm tài xế', () => setDriverModal({ open: true })) : undefined}
      >
        {transporter.drivers && transporter.drivers.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {transporter.drivers.map(d => (
              <div key={d.id} style={{ padding: 12, background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontWeight: 600 }}>{d.name}</div>
                  {d.isActive === false && <Badge label="Ngừng" type="warning" />}
                  {isManager && (
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
                      {editBtn(() => setDriverModal({ open: true, item: d }))}
                      {delBtn(() => handleDelete('tài xế', () => transporterApi.deleteDriver(transporterId, d.id)))}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {[d.phone, d.licenseNumber, d.routeName ? `Tuyến: ${d.routeName}` : null].filter(Boolean).join(' • ') || '—'}
                </div>
              </div>
            ))}
          </div>
        ) : empty}
      </Section>

      <Section
        icon={<Calendar size={18} />}
        title="Lịch chạy & Chuyến"
        count={routes.reduce((acc, r) => acc + (schedulesByRoute[r.id]?.length || 0), 0)}
        action={isManager ? addBtn('Thêm lịch chạy', () => { if (routes.length) setScheduleModal({ open: true, routeId: routes[0].id }); else alert('Vui lòng tạo tuyến đường trước'); }) : undefined}
      >
        {routes.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Chưa có tuyến đường để thêm lịch chạy.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {routes.map(r => {
              const schedules = schedulesByRoute[r.id] || [];
              return (
                <div key={r.id} style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: 'var(--bg-secondary)', fontSize: 14, fontWeight: 600 }}>
                    <RouteIcon size={15} style={{ color: 'var(--accent-light)' }} />
                    {r.routeName || `Tuyến #${r.id}`}
                    <span style={{ fontWeight: 400, fontSize: 12, color: 'var(--text-muted)' }}>
                      ({[r.originProvinceName].filter(Boolean).join(', ')} → {[r.destProvinceName].filter(Boolean).join(', ')})
                    </span>
                    {isManager && (
                      <button className="btn-outline" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '4px 8px' }} onClick={() => setScheduleModal({ open: true, routeId: r.id })}>
                        <Plus size={13} /> Lịch
                      </button>
                    )}
                  </div>
                  {schedules.length === 0 ? (
                    <div style={{ padding: '10px 12px', fontSize: 13, color: 'var(--text-muted)' }}>Chưa có lịch chạy.</div>
                  ) : (
                    schedules.map(s => {
                      const trips = tripsBySchedule[s.id] || [];
                      const expanded = expandedSchedules[s.id];
                      return (
                        <div key={s.id} style={{ borderTop: '1px solid var(--border)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px' }}>
                            <button onClick={() => toggleExpand(s.id)} style={{ ...rowBtn, color: 'var(--text-primary)' }}>
                              {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                            <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                            <span style={{ fontSize: 13, fontWeight: 600 }}>{formatDays(s.daysOfWeek)}</span>
                            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                              {s.pickupTime}–{s.dropoffTime}
                              {s.etaTime && s.etaTime !== '00:00' ? ` (ETA ${s.etaTime})` : ''}
                            </span>
                            <Badge label={`${trips.length} chuyến`} type="info" />
                            {s.active === false && <Badge label="Ngừng" type="warning" />}
                            {isManager && (
                              <div style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
                                {editBtn(() => setScheduleModal({ open: true, routeId: r.id, item: s }))}
                                {delBtn(() => handleDelete('lịch chạy', () => transporterApi.deleteSchedule(r.id, s.id).then(() => reload())))}
                              </div>
                            )}
                          </div>
                          {expanded && (
                            <div style={{ padding: '4px 12px 12px 40px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                              {isManager && (
                                <button className="btn-outline" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '4px 8px' }} onClick={() => setTripModal({ open: true, scheduleId: s.id })}>
                                  <Plus size={13} /> Thêm chuyến
                                </button>
                              )}
                              {trips.length === 0 ? (
                                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chưa có chuyến.</div>
                              ) : (
                                trips.map(t => {
                                  const sb = tripStatusBadge(t.status);
                                  return (
                                    <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 13 }}>
                                      <span style={{ fontWeight: 600 }}>{t.date}</span>
                                      <Badge label={sb.label} type={sb.type} />
                                      <span style={{ color: 'var(--text-secondary)' }}>
                                        {[t.driverName, t.driverPhone].filter(Boolean).join(' • ')}
                                        {t.vehicleId ? ` • Xe #${t.vehicleId}` : ''}
                                        {t.orderCount ? ` • ${t.orderCount} ĐH` : ''}
                                      </span>
                                      {isManager && (
                                        <div style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
                                          {editBtn(() => setTripModal({ open: true, scheduleId: s.id, item: t }))}
                                          {delBtn(() => handleDelete('chuyến', () => transporterApi.deleteTrip(s.id, t.id).then(() => reload())))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {isManager && (
        <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
          <button className="btn-primary" onClick={() => router.push('/transporters')}>
            Sửa chành xe
          </button>
        </div>
      )}

      <ContactFormModal isOpen={contactModal.open} onClose={() => setContactModal({ open: false })} onSuccess={reload} transporterId={transporterId} contact={contactModal.item} />
      <RouteFormModal isOpen={routeModal.open} onClose={() => setRouteModal({ open: false })} onSuccess={reload} transporterId={transporterId} route={routeModal.item} />
      <VehicleFormModal isOpen={vehicleModal.open} onClose={() => setVehicleModal({ open: false })} onSuccess={reload} transporterId={transporterId} vehicle={vehicleModal.item} routes={routes} />
      <DriverFormModal isOpen={driverModal.open} onClose={() => setDriverModal({ open: false })} onSuccess={reload} transporterId={transporterId} driver={driverModal.item} routes={routes} />
      <ScheduleFormModal isOpen={scheduleModal.open} onClose={() => setScheduleModal({ open: false })} onSuccess={reload} routeId={scheduleModal.routeId || 0} schedule={scheduleModal.item} />
      <TripFormModal isOpen={tripModal.open} onClose={() => setTripModal({ open: false })} onSuccess={reload} scheduleId={tripModal.scheduleId || 0} trip={tripModal.item} />
      <TransporterQuickCreateModal isOpen={quickCreateOpen} onClose={() => setQuickCreateOpen(false)} onCreated={(res) => { setQuickCreateOpen(false); router.push(`/transporters/${res.transporter.id}`); }} />
    </div>
  );
}
