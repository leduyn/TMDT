'use client';

import { useState, useEffect } from 'react';
import GlassCard from '@/components/ui/GlassCard';
import { transporterApi, TransporterRouteDTO, addressApi, CurrentRegionDTO } from '@/lib/api';
import { X, Route as RouteIcon } from 'lucide-react';

interface RouteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transporterId: number;
  route?: TransporterRouteDTO | null;
}

const inputStyle = {
  width: '100%', padding: '10px 12px', background: 'var(--bg-secondary)',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)',
  fontSize: 14, boxSizing: 'border-box',
} as const;

const emptyForm = {
  routeName: '',
  originProvinceCode: undefined as number | undefined,
  originWardCode: undefined as number | undefined,
  destProvinceCode: undefined as number | undefined,
  destWardCode: undefined as number | undefined,
  deliveryDays: '' as any,
  active: true,
};

export default function RouteFormModal({ isOpen, onClose, onSuccess, transporterId, route }: RouteFormModalProps) {
  const [form, setForm] = useState({ ...emptyForm });
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [originWards, setOriginWards] = useState<CurrentRegionDTO[]>([]);
  const [destWards, setDestWards] = useState<CurrentRegionDTO[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setForm(route ? {
      routeName: route.routeName || '',
      originProvinceCode: route.originProvinceCode,
      originWardCode: route.originWardCode,
      destProvinceCode: route.destProvinceCode,
      destWardCode: route.destWardCode,
      deliveryDays: route.deliveryDays != null ? route.deliveryDays : '',
      active: route.active !== false,
    } : { ...emptyForm });
    addressApi.getCurrentProvinces().then(setProvinces).catch(() => setProvinces([]));
    if (route?.originProvinceCode) {
      addressApi.getCurrentWards(route.originProvinceCode).then(setOriginWards).catch(() => setOriginWards([]));
    } else {
      setOriginWards([]);
    }
    if (route?.destProvinceCode) {
      addressApi.getCurrentWards(route.destProvinceCode).then(setDestWards).catch(() => setDestWards([]));
    } else {
      setDestWards([]);
    }
  }, [isOpen, route]);

  const onOriginProvince = (code?: number) => {
    setForm(prev => ({ ...prev, originProvinceCode: code, originWardCode: undefined }));
    if (code) addressApi.getCurrentWards(code).then(setOriginWards).catch(() => setOriginWards([]));
    else setOriginWards([]);
  };
  const onDestProvince = (code?: number) => {
    setForm(prev => ({ ...prev, destProvinceCode: code, destWardCode: undefined }));
    if (code) addressApi.getCurrentWards(code).then(setDestWards).catch(() => setDestWards([]));
    else setDestWards([]);
  };

  const handleSave = async () => {
    if (!form.routeName.trim()) {
      setError('Tên tuyến là bắt buộc');
      return;
    }
    setSaving(true);
    setError('');
    const nameOf = (list: CurrentRegionDTO[], code?: number) => list.find(p => p.code === code)?.name;
    const payload: any = {
      routeName: form.routeName.trim(),
      originProvinceCode: form.originProvinceCode,
      originProvinceName: nameOf(provinces, form.originProvinceCode),
      originWardCode: form.originWardCode,
      originWardName: nameOf(originWards, form.originWardCode),
      destProvinceCode: form.destProvinceCode,
      destProvinceName: nameOf(provinces, form.destProvinceCode),
      destWardCode: form.destWardCode,
      destWardName: nameOf(destWards, form.destWardCode),
      deliveryDays: form.deliveryDays ? Number(form.deliveryDays) : undefined,
      active: form.active,
    };
    try {
      if (route) {
        await transporterApi.updateRoute(transporterId, route.id, payload);
      } else {
        await transporterApi.createRoute(transporterId, payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Lưu tuyến đường thất bại');
    } finally {
      setSaving(false);
    }
  };

  const renderSelect = (value: number | undefined, options: CurrentRegionDTO[], onChange: (v: number | undefined) => void, placeholder: string) => (
    <select className="form-input" style={inputStyle} value={value ?? ''} onChange={e => onChange(e.target.value ? Number(e.target.value) : undefined)}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o.code} value={o.code}>{o.name}</option>)}
    </select>
  );

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: isOpen ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 640 }}>
        <GlassCard style={{ padding: 26 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
              <RouteIcon size={20} style={{ color: 'var(--accent-light)' }} />
              {route ? 'Sửa tuyến đường' : 'Thêm tuyến đường'}
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tên tuyến *</label>
              <input className="form-input" style={inputStyle} value={form.routeName} onChange={e => setForm({ ...form, routeName: e.target.value })} placeholder="VD: Hà Nội - HCM" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tỉnh gửi</label>
                {renderSelect(form.originProvinceCode, provinces, onOriginProvince, '-- Chọn --')}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Phường/Xã gửi</label>
                {renderSelect(form.originWardCode, originWards, v => setForm({ ...form, originWardCode: v }), '-- Chọn --')}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tỉnh đến</label>
                {renderSelect(form.destProvinceCode, provinces, onDestProvince, '-- Chọn --')}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Phường/Xã đến</label>
                {renderSelect(form.destWardCode, destWards, v => setForm({ ...form, destWardCode: v }), '-- Chọn --')}
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Số ngày giao</label>
                <input className="form-input" style={inputStyle} type="number" value={form.deliveryDays ?? ''} onChange={e => setForm({ ...form, deliveryDays: e.target.value ? Number(e.target.value) : '' })} placeholder="VD: 3" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" id="route-active" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
              <label htmlFor="route-active" style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Đang hoạt động</label>
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 10, background: '#fee2e2', borderRadius: 8, color: '#dc2626', fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <button onClick={onClose} className="btn-outline">Hủy</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Đang lưu...' : route ? 'Cập nhật' : 'Thêm tuyến'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
