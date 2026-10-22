'use client';

import { useState, useEffect } from 'react';
import GlassCard from '@/components/ui/GlassCard';
import { transporterApi, TransporterDTO, addressApi, CurrentRegionDTO } from '@/lib/api';
import { X, Truck } from 'lucide-react';

interface TransporterFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transporter?: TransporterDTO | null;
}

const emptyForm = {
  code: '',
  name: '',
  shortName: '',
  phone: '',
  email: '',
  contactPerson: '',
  note: '',
  provinceCode: undefined as number | undefined,
  wardCode: undefined as number | undefined,
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
};

export default function TransporterFormModal({ isOpen, onClose, onSuccess, transporter }: TransporterFormModalProps) {
  const [form, setForm] = useState({ ...emptyForm });
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [wards, setWards] = useState<CurrentRegionDTO[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setForm(transporter ? {
      code: transporter.code || '',
      name: transporter.name || '',
      shortName: transporter.shortName || '',
      phone: transporter.phone || '',
      email: transporter.email || '',
      contactPerson: transporter.contactPerson || '',
      note: transporter.note || '',
      provinceCode: transporter.provinceCode,
      wardCode: transporter.wardCode,
      status: transporter.status || 'ACTIVE',
    } : { ...emptyForm });
    addressApi.getCurrentProvinces().then(setProvinces).catch(() => setProvinces([]));
    if (transporter?.provinceCode) {
      addressApi.getCurrentWards(transporter.provinceCode).then(setWards).catch(() => setWards([]));
    } else {
      setWards([]);
    }
  }, [isOpen, transporter]);

  const handleProvinceChange = (code: number | undefined) => {
    setForm(prev => ({ ...prev, provinceCode: code, wardCode: undefined }));
    if (code) {
      addressApi.getCurrentWards(code).then(setWards).catch(() => setWards([]));
    } else {
      setWards([]);
    }
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) {
      setError('Mã và tên chành xe là bắt buộc');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const provinceName = provinces.find(p => p.code === form.provinceCode)?.name;
      const wardName = wards.find(w => w.code === form.wardCode)?.name;
      const payload: any = {
        code: form.code.trim(),
        name: form.name.trim(),
        shortName: form.shortName || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        contactPerson: form.contactPerson || undefined,
        note: form.note || undefined,
        provinceCode: form.provinceCode,
        provinceName,
        wardCode: form.wardCode,
        wardName,
        status: form.status,
      };
      if (transporter) {
        await transporterApi.update(transporter.id, payload);
      } else {
        await transporterApi.create(payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = { width: '100%', padding: '10px 12px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: 14, boxSizing: 'border-box' } as const;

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
              <Truck size={20} style={{ color: 'var(--accent-light)' }} />
              {transporter ? `Sửa chành xe: ${transporter.name}` : 'Thêm chành xe'}
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Mã chành xe *</label>
              <input className="form-input" style={inputStyle} value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="VD: CX001" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tên chành xe *</label>
              <input className="form-input" style={inputStyle} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tên viết tắt</label>
              <input className="form-input" style={inputStyle} value={form.shortName} onChange={e => setForm({ ...form, shortName: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Số điện thoại</label>
              <input className="form-input" style={inputStyle} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Email</label>
              <input className="form-input" style={inputStyle} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Người liên hệ</label>
              <input className="form-input" style={inputStyle} value={form.contactPerson} onChange={e => setForm({ ...form, contactPerson: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tỉnh / Thành</label>
              <select
                className="form-input"
                style={inputStyle}
                value={form.provinceCode ?? ''}
                onChange={e => handleProvinceChange(e.target.value ? Number(e.target.value) : undefined)}
              >
                <option value="">-- Chọn --</option>
                {provinces.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Phường / Xã</label>
              <select
                className="form-input"
                style={inputStyle}
                value={form.wardCode ?? ''}
                onChange={e => setForm({ ...form, wardCode: e.target.value ? Number(e.target.value) : undefined })}
              >
                <option value="">-- Chọn --</option>
                {wards.map(w => <option key={w.code} value={w.code}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Trạng thái</label>
              <select
                className="form-input"
                style={inputStyle}
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value as 'ACTIVE' | 'INACTIVE' })}
              >
                <option value="ACTIVE">Hoạt động</option>
                <option value="INACTIVE">Ngừng hoạt động</option>
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Ghi chú</label>
              <textarea
                className="form-input"
                style={{ ...inputStyle, minHeight: 64, resize: 'vertical' }}
                value={form.note}
                onChange={e => setForm({ ...form, note: e.target.value })}
              />
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 10, background: '#fee2e2', borderRadius: 8, color: '#dc2626', fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <button onClick={onClose} className="btn-outline">Hủy</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Đang lưu...' : transporter ? 'Cập nhật' : 'Tạo chành xe'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}