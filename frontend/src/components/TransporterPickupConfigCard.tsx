'use client';

import { useState, useEffect } from 'react';
import { transporterApi, PickupConfigDTO, addressApi, CurrentRegionDTO } from '@/lib/api';
import { Truck } from 'lucide-react';

export default function TransporterPickupConfigCard() {
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [wards, setWards] = useState<CurrentRegionDTO[]>([]);
  const [provinceCode, setProvinceCode] = useState<number | undefined>();
  const [wardCode, setWardCode] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    addressApi.getCurrentProvinces().then(setProvinces).catch(() => setProvinces([]));
    transporterApi.getPickupConfig()
      .then((config: PickupConfigDTO) => {
        setProvinceCode(config.provinceCode);
        setWardCode(config.wardCode);
        if (config.provinceCode) {
          addressApi.getCurrentWards(config.provinceCode).then(setWards).catch(() => setWards([]));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleProvinceChange = (code: number | undefined) => {
    setProvinceCode(code);
    setWardCode(undefined);
    setMessage(null);
    if (code) {
      addressApi.getCurrentWards(code).then(setWards).catch(() => setWards([]));
    } else {
      setWards([]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await transporterApi.updatePickupConfig({ provinceCode, wardCode });
      setMessage({ type: 'success', text: '✅ Đã cập nhật điểm lấy hàng mặc định cho chành xe.' });
    } catch (e: any) {
      setMessage({ type: 'error', text: `❌ Lỗi: ${e.message || 'Không thể lưu'}` });
    } finally {
      setSaving(false);
    }
  };

  const selectStyle = {
    width: '100%', padding: '10px 14px', borderRadius: 8,
    border: '1.5px solid var(--border)', background: 'var(--surface)',
    color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
  } as const;

  return (
    <div className="glass-card fade-in-up" style={{ padding: 32, marginBottom: 24, animationDelay: '0.18s' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 10,
          background: 'rgba(99,102,241,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22, border: '1px solid rgba(99,102,241,0.3)', flexShrink: 0,
        }}>
          <Truck size={22} style={{ color: 'var(--accent-light)' }} />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
            Điểm lấy hàng mặc định (Chành xe)
          </h2>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
            Nơi hệ thống mặc định mô tả <strong>điểm gửi hàng</strong> khi tìm/gợi ý chành xe trong quá trình tạo đơn hàng.
            Người dùng vẫn có thể thay đổi tỉnh/phường khi tự tìm chành xe.
          </p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
          <div style={{
            width: 24, height: 24,
            border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
            borderRadius: '50%', animation: 'spin 0.8s linear infinite',
          }} />
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Tỉnh / Thành
              </label>
              <select
                value={provinceCode ?? ''}
                onChange={e => handleProvinceChange(e.target.value ? Number(e.target.value) : undefined)}
                style={selectStyle}
              >
                <option value="">-- Chọn --</option>
                {provinces.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Phường / Xã
              </label>
              <select
                value={wardCode ?? ''}
                onChange={e => setWardCode(e.target.value ? Number(e.target.value) : undefined)}
                style={selectStyle}
              >
                <option value="">-- Chọn --</option>
                {wards.map(w => <option key={w.code} value={w.code}>{w.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 20 }}>
            <button
              onClick={handleSave}
              disabled={saving}
              style={{
                padding: '10px 28px', borderRadius: 8, cursor: 'pointer',
                border: 'none',
                background: saving ? 'rgba(99,102,241,0.5)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                color: 'white', fontWeight: 600, fontSize: '0.95rem',
                boxShadow: saving ? 'none' : '0 4px 14px rgba(99,102,241,0.4)',
                transition: 'all 0.2s ease', whiteSpace: 'nowrap',
              }}
            >
              {saving ? '⏳ Đang lưu...' : '💾 Lưu cài đặt'}
            </button>
            {!saving && provinceCode && (
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {provinces.find(p => p.code === provinceCode)?.name}
                {wardCode ? ` - ${wards.find(w => w.code === wardCode)?.name || ''}` : ''}
              </span>
            )}
          </div>

          {message && (
            <div style={{
              marginTop: 16, padding: '12px 16px', borderRadius: 8,
              background: message.type === 'success' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
              border: `1px solid ${message.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              color: message.type === 'success' ? '#10b981' : '#ef4444',
              fontSize: '0.9rem', fontWeight: 500,
            }}>
              {message.text}
            </div>
          )}
        </>
      )}
    </div>
  );
}