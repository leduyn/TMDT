'use client';

import { useState, useEffect } from 'react';
import GlassCard from '@/components/ui/GlassCard';
import { transporterApi, TransporterContactDTO } from '@/lib/api';
import { X, User } from 'lucide-react';

interface ContactFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transporterId: number;
  contact?: TransporterContactDTO | null;
}

const inputStyle = {
  width: '100%', padding: '10px 12px', background: 'var(--bg-secondary)',
  border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)',
  fontSize: 14, boxSizing: 'border-box',
} as const;

export default function ContactFormModal({ isOpen, onClose, onSuccess, transporterId, contact }: ContactFormModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setName(contact?.name || '');
    setPhone(contact?.phone || '');
    setPosition(contact?.position || '');
    setIsPrimary(contact?.isPrimary || false);
  }, [isOpen, contact]);

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Tên người liên hệ là bắt buộc');
      return;
    }
    setSaving(true);
    setError('');
    const payload: any = { name: name.trim(), phone: phone || undefined, position: position || undefined, isPrimary };
    try {
      if (contact) {
        await transporterApi.updateContact(transporterId, contact.id, payload);
      } else {
        await transporterApi.createContact(transporterId, payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Lưu người liên hệ thất bại');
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
              {contact ? 'Sửa người liên hệ' : 'Thêm người liên hệ'}
            </h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0 4px' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Tên người liên hệ *</label>
              <input className="form-input" style={inputStyle} value={name} onChange={e => setName(e.target.value)} placeholder="VD: Nguyễn Văn A" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Số điện thoại</label>
                <input className="form-input" style={inputStyle} value={phone} onChange={e => setPhone(e.target.value)} placeholder="SĐT" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Chức vụ</label>
                <input className="form-input" style={inputStyle} value={position} onChange={e => setPosition(e.target.value)} placeholder="VD: Trưởng phòng" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" id="contact-primary" checked={isPrimary} onChange={e => setIsPrimary(e.target.checked)} />
              <label htmlFor="contact-primary" style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Là người liên hệ chính</label>
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, padding: 10, background: '#fee2e2', borderRadius: 8, color: '#dc2626', fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <button onClick={onClose} className="btn-outline">Hủy</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Đang lưu...' : contact ? 'Cập nhật' : 'Thêm'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
