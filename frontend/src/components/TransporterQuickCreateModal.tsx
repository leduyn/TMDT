'use client';

import { useState, useEffect } from 'react';
import { transporterApi, TransporterQuickCreateResult, addressApi, CurrentRegionDTO } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import { X, Truck, MapPin, Phone, User, Car, Plus } from 'lucide-react';

interface TransporterQuickCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (result: TransporterQuickCreateResult) => void;
  prefill?: {
    originProvinceCode?: number;
    originWardCode?: number;
    destProvinceCode?: number;
    destWardCode?: number;
  };
}

const inputStyle = { width: '100%', padding: '9px 12px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: 13, boxSizing: 'border-box' } as const;
const labelStyle = { display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 } as const;
const groupTitle = { fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700, marginBottom: 10 } as const;

export default function TransporterQuickCreateModal({ isOpen, onClose, onCreated, prefill }: TransporterQuickCreateModalProps) {
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [originWards, setOriginWards] = useState<CurrentRegionDTO[]>([]);
  const [destWards, setDestWards] = useState<CurrentRegionDTO[]>([]);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSaving(false);
    setForm({
      name: '',
      phone: '',
      email: '',
      routeName: '',
      originProvinceCode: prefill?.originProvinceCode,
      originWardCode: prefill?.originWardCode,
      destProvinceCode: prefill?.destProvinceCode,
      destWardCode: prefill?.destWardCode,
      deliveryDays: undefined,
      contactName: '',
      contactPhone: '',
      contactPosition: '',
      driverName: '',
      driverPhone: '',
      driverLicense: '',
      plateNumber: '',
      vehicleType: '',
      capacity: '' as any,
    });
    addressApi.getCurrentProvinces().then(setProvinces).catch(() => setProvinces([]));
    if (prefill?.originProvinceCode) {
      addressApi.getCurrentWards(prefill.originProvinceCode).then(setOriginWards).catch(() => setOriginWards([]));
    } else {
      setOriginWards([]);
    }
    if (prefill?.destProvinceCode) {
      addressApi.getCurrentWards(prefill.destProvinceCode).then(setDestWards).catch(() => setDestWards([]));
    } else {
      setDestWards([]);
    }
  }, [isOpen]);

  const handleOriginProvinceChange = (code: number | undefined) => {
    setForm({ ...form, originProvinceCode: code, originWardCode: undefined });
    if (code) {
      addressApi.getCurrentWards(code).then(setOriginWards).catch(() => setOriginWards([]));
    } else {
      setOriginWards([]);
    }
  };

  const handleDestProvinceChange = (code: number | undefined) => {
    setForm({ ...form, destProvinceCode: code, destWardCode: undefined });
    if (code) {
      addressApi.getCurrentWards(code).then(setDestWards).catch(() => setDestWards([]));
    } else {
      setDestWards([]);
    }
  };

  const renderSelect = (value: number | undefined, options: { code: number; name: string }[], onChange: (v: number | undefined) => void, placeholder: string) => (
    <select style={inputStyle} value={value ?? ''} onChange={e => onChange(e.target.value ? Number(e.target.value) : undefined)}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o.code} value={o.code}>{o.name}</option>)}
    </select>
  );

  const handleSave = async () => {
    if (!form.name?.trim()) {
      setError('Tên chành xe là bắt buộc');
      return;
    }
    if (!form.originProvinceCode || !form.destProvinceCode) {
      setError('Vui lòng chọn đủ tỉnh gửi và tỉnh đến');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const provinceName = (code?: number) => provinces.find(p => p.code === code)?.name;
      const wardName = (wards: CurrentRegionDTO[], code?: number) => wards.find(w => w.code === code)?.name;
      const payload = {
        name: form.name.trim(),
        phone: form.phone || undefined,
        email: form.email || undefined,
        contactPerson: form.contactName || undefined,
        provinceCode: form.originProvinceCode,
        provinceName: provinceName(form.originProvinceCode),
        wardCode: form.originWardCode,
        wardName: wardName(originWards, form.originWardCode),
        routeName: form.routeName || undefined,
        originProvinceCode: form.originProvinceCode,
        originProvinceName: provinceName(form.originProvinceCode),
        originWardCode: form.originWardCode,
        originWardName: wardName(originWards, form.originWardCode),
        destProvinceCode: form.destProvinceCode,
        destProvinceName: provinceName(form.destProvinceCode),
        destWardCode: form.destWardCode,
        destWardName: wardName(destWards, form.destWardCode),
        deliveryDays: form.deliveryDays || undefined,
        contactName: form.contactName || undefined,
        contactPhone: form.contactPhone || undefined,
        contactPosition: form.contactPosition || undefined,
        driverName: form.driverName || undefined,
        driverPhone: form.driverPhone || undefined,
        driverLicense: form.driverLicense || undefined,
        plateNumber: form.plateNumber || undefined,
        vehicleType: form.vehicleType || undefined,
        capacity: form.capacity || undefined,
      };
      const result = await transporterApi.quickCreate(payload);
      onCreated(result);
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra khi tạo chành xe');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: isOpen ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center',
      zIndex: 1100, padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 720 }}>
        <GlassCard style={{ padding: 26 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Truck size={20} style={{ color: 'var(--accent-light)' }} />
              Tạo mới chành xe
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ maxHeight: '62vh', overflowY: 'auto', paddingRight: 4 }}>
            <div style={{ marginBottom: 16 }}>
              <div style={groupTitle}><Truck size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Chành xe</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Tên chành xe *</label>
                  <input style={inputStyle} value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="VD: Chành xe Long Vân" />
                </div>
                <div>
                  <label style={labelStyle}>Số điện thoại</label>
                  <input style={inputStyle} value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="SĐT chành xe" />
                </div>
                <div>
                  <label style={labelStyle}>Email</label>
                  <input style={inputStyle} value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email" />
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={groupTitle}><MapPin size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Tuyến vận chuyển</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Tên tuyến</label>
                  <input style={inputStyle} value={form.routeName || ''} onChange={e => setForm({ ...form, routeName: e.target.value })} placeholder="VD: Hà Nội - HCM" />
                </div>
                <div>
                  <label style={labelStyle}>Số ngày giao</label>
                  <input style={inputStyle} type="number" value={form.deliveryDays ?? ''} onChange={e => setForm({ ...form, deliveryDays: e.target.value ? Number(e.target.value) : undefined })} placeholder="VD: 3" />
                </div>
                <div>
                  <label style={labelStyle}>Tỉnh gửi *</label>
                  {renderSelect(form.originProvinceCode, provinces, handleOriginProvinceChange, '-- Chọn tỉnh --')}
                </div>
                <div>
                  <label style={labelStyle}>Phường/Xã gửi</label>
                  {renderSelect(form.originWardCode, originWards, v => setForm({ ...form, originWardCode: v }), '-- Chọn phường --')}
                </div>
                <div>
                  <label style={labelStyle}>Tỉnh đến *</label>
                  {renderSelect(form.destProvinceCode, provinces, handleDestProvinceChange, '-- Chọn tỉnh --')}
                </div>
                <div>
                  <label style={labelStyle}>Phường/Xã đến</label>
                  {renderSelect(form.destWardCode, destWards, v => setForm({ ...form, destWardCode: v }), '-- Chọn phường --')}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={groupTitle}><Phone size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Người liên hệ</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Tên</label>
                  <input style={inputStyle} value={form.contactName || ''} onChange={e => setForm({ ...form, contactName: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>SĐT</label>
                  <input style={inputStyle} value={form.contactPhone || ''} onChange={e => setForm({ ...form, contactPhone: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Chức vụ</label>
                  <input style={inputStyle} value={form.contactPosition || ''} onChange={e => setForm({ ...form, contactPosition: e.target.value })} placeholder="VD: Trưởng phòng vận hành" />
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={groupTitle}><User size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Tài xế</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Tên tài xế</label>
                  <input style={inputStyle} value={form.driverName || ''} onChange={e => setForm({ ...form, driverName: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>SĐT</label>
                  <input style={inputStyle} value={form.driverPhone || ''} onChange={e => setForm({ ...form, driverPhone: e.target.value })} />
                </div>
                <div>
                  <label style={labelStyle}>Số bằng lái</label>
                  <input style={inputStyle} value={form.driverLicense || ''} onChange={e => setForm({ ...form, driverLicense: e.target.value })} />
                </div>
              </div>
            </div>

            <div>
              <div style={groupTitle}><Car size={12} style={{ display: 'inline', verticalAlign: -1 }} /> Xe vận chuyển</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Số xe (biển số)</label>
                  <input style={inputStyle} value={form.plateNumber || ''} onChange={e => setForm({ ...form, plateNumber: e.target.value })} placeholder="VD: 29C-123.45" />
                </div>
                <div>
                  <label style={labelStyle}>Loại xe</label>
                  <input style={inputStyle} value={form.vehicleType || ''} onChange={e => setForm({ ...form, vehicleType: e.target.value })} placeholder="VD: Xe 5 tấn" />
                </div>
                <div>
                  <label style={labelStyle}>Tải trọng (tấn)</label>
                  <input style={inputStyle} type="number" value={form.capacity ?? ''} onChange={e => setForm({ ...form, capacity: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 10, background: '#fee2e2', borderRadius: 8, color: '#dc2626', fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 18 }}>
            <button onClick={onClose} className="btn-outline">Hủy</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Plus size={15} />
              {saving ? 'Đang tạo...' : 'Tạo chành xe'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
