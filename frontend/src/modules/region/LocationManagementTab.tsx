'use client';

import { useState, useEffect, useCallback } from 'react';
import { regionApi, AdminProvince, AdminWard } from './regionApi';
import { RefreshCw, Search, Edit2, Check, X, ChevronRight } from 'lucide-react';

interface InlineEditProps {
  value: string;
  onSave: (val: string) => Promise<void>;
}

function InlineEdit({ value, onSave }: InlineEditProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (draft === value || !draft.trim()) { setEditing(false); return; }
    setSaving(true);
    try { await onSave(draft.trim()); } catch (e) { console.error('InlineEdit error:', e); }
    setSaving(false);
    setEditing(false);
  };

  const handleCancel = () => { setDraft(value); setEditing(false); };

  if (editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          style={{ flex: 1, padding: '2px 6px', fontSize: '0.82rem', borderRadius: 4, border: '1px solid var(--accent)', background: 'var(--surface)', color: 'var(--text)', outline: 'none', minWidth: 0 }}
          autoFocus
          onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel(); }}
        />
        <button onClick={handleSave} disabled={saving} style={{ background: 'none', border: 'none', color: 'var(--success)', cursor: 'pointer', padding: 2 }}>
          <Check size={14} />
        </button>
        <button onClick={handleCancel} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}>
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{value}</span>
      <button onClick={() => { setDraft(value); setEditing(true); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2, opacity: 0.5, flexShrink: 0 }} title="Sửa">
        <Edit2 size={12} />
      </button>
    </div>
  );
}

interface PanelListProps {
  items: { id: string; label: string; subtitle?: string }[];
  selectedId?: string;
  onSelect: (id: string) => void;
  searchPlaceholder: string;
  loading?: boolean;
  emptyText?: string;
}

function PanelList({ items, selectedId, onSelect, searchPlaceholder, loading, emptyText }: PanelListProps) {
  const [query, setQuery] = useState('');
  const filtered = query ? items.filter(i => i.label.toLowerCase().includes(query.toLowerCase())) : items;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--surface)', borderRadius: 8, padding: '4px 10px', border: '1px solid var(--border)' }}>
          <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder={searchPlaceholder} style={{ flex: 1, border: 'none', background: 'none', outline: 'none', color: 'var(--text)', fontSize: '0.82rem', padding: '4px 0', width: '100%' }} />
        </div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 4 }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}><span className="spinner" style={{ width: 20, height: 20 }} /></div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{emptyText || 'Không có dữ liệu'}</div>
        ) : (
          filtered.map(item => (
            <div
              key={item.id}
              onClick={() => onSelect(item.id)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                padding: '8px 12px', borderRadius: 8, cursor: 'pointer', fontSize: '0.85rem',
                background: selectedId === item.id ? 'rgba(99,102,241,0.1)' : 'transparent',
                color: selectedId === item.id ? 'var(--accent)' : 'var(--text)',
                fontWeight: selectedId === item.id ? 600 : 400,
                borderLeft: selectedId === item.id ? '3px solid var(--accent)' : '3px solid transparent',
                transition: 'all 0.1s',
              }}
              onMouseEnter={e => { if (selectedId !== item.id) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
              onMouseLeave={e => { if (selectedId !== item.id) e.currentTarget.style.background = 'transparent'; }}
            >
              <div style={{ overflow: 'hidden', flex: 1 }}>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</div>
                {item.subtitle && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 1 }}>{item.subtitle}</div>}
              </div>
              <ChevronRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0, opacity: 0.5 }} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function LocationManagementTab() {
  const [provinces, setProvinces] = useState<AdminProvince[]>([]);
  const [provLoading, setProvLoading] = useState(true);
  const [selectedProvinceId, setSelectedProvinceId] = useState<number | null>(null);

  const [districts, setDistricts] = useState<string[]>([]);
  const [distLoading, setDistLoading] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);

  const [wards, setWards] = useState<AdminWard[]>([]);
  const [wardLoading, setWardLoading] = useState(false);

  const [syncStatus, setSyncStatus] = useState('');
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState('');

  const [editCount, setEditCount] = useState(0);

  const loadProvinces = useCallback(async () => {
    setProvLoading(true);
    try {
      const data = await regionApi.getAdminProvinces();
      setProvinces(data || []);
    } catch (e: any) {
      console.error('loadProvinces error:', e);
    } finally { setProvLoading(false); }
  }, []);

  useEffect(() => { loadProvinces(); }, [loadProvinces]);

  useEffect(() => {
    if (!selectedProvinceId) { setDistricts([]); setSelectedDistrict(null); setWards([]); return; }
    setDistLoading(true);
    setSelectedDistrict(null);
    setWards([]);
    regionApi.getDistricts(selectedProvinceId).then(d => setDistricts(d || [])).catch(e => console.error('getDistricts error:', e)).finally(() => setDistLoading(false));
  }, [selectedProvinceId]);

  useEffect(() => {
    if (!selectedProvinceId || !selectedDistrict) { setWards([]); return; }
    setWardLoading(true);
    regionApi.getWardsByDistrict(selectedProvinceId, selectedDistrict).then(w => setWards(w || [])).catch(e => console.error('getWards error:', e)).finally(() => setWardLoading(false));
  }, [selectedProvinceId, selectedDistrict]);

  const handleSyncAll = async () => {
    setSyncLoading(true);
    setSyncError('');
    try {
      setSyncStatus('Bước 1/3: Tỉnh/thành...');
      await regionApi.syncProvinces(true);
      console.log('syncProvinces done');

      setSyncStatus('Bước 2/3: Phường/xã (nền)...');
      regionApi.syncWards(false).catch(e => console.error('syncWards bg error:', e));
      await new Promise(r => setTimeout(r, 500));

      setSyncStatus('Bước 3/3: Quận/huyện (nền)...');
      regionApi.syncDistricts(false).catch(e => console.error('syncDistricts bg error:', e));

      setSyncStatus('Đồng bộ đã khởi tạo! Tải lại sau vài phút.');
      await loadProvinces();
    } catch (e: any) {
      console.error('syncAll error:', e);
      setSyncError(e.message || 'Lỗi đồng bộ');
      setSyncStatus('');
    } finally { setSyncLoading(false); setTimeout(() => { setSyncStatus(''); setSyncError(''); }, 6000); }
  };

  const handleRenameDistrict = async (oldName: string, newName: string) => {
    await regionApi.renameDistrict(oldName, newName);
    setEditCount(c => c + 1);
    if (selectedProvinceId) {
      const d = await regionApi.getDistricts(selectedProvinceId);
      setDistricts(d || []);
    }
  };

  const handleRenameWard = async (id: number, name: string) => {
    await regionApi.updateAdminWard(id, { name });
    setEditCount(c => c + 1);
    if (selectedProvinceId && selectedDistrict) {
      const w = await regionApi.getWardsByDistrict(selectedProvinceId, selectedDistrict);
      setWards(w || []);
    }
  };

  const handleUpdateWardDistrict = async (id: number, districtName: string) => {
    await regionApi.updateAdminWard(id, { districtName });
    setEditCount(c => c + 1);
    if (selectedProvinceId) {
      const d = await regionApi.getDistricts(selectedProvinceId);
      setDistricts(d || []);
    }
    if (selectedProvinceId && selectedDistrict) {
      const w = await regionApi.getWardsByDistrict(selectedProvinceId, selectedDistrict);
      setWards(w || []);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={handleSyncAll} className="btn-primary" disabled={syncLoading} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: '0.85rem' }}>
          {syncLoading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <RefreshCw size={16} />}
          {syncLoading ? 'Đang đồng bộ...' : 'Đồng bộ tất cả'}
        </button>
        <button onClick={async () => { setSyncError(''); setSyncStatus('Đang đồng bộ tỉnh/thành...'); try { const r = await regionApi.syncProvinces(true); console.log('syncP:', r); setSyncStatus(''); await loadProvinces(); } catch (e: any) { setSyncError(e.message); setSyncStatus(''); } }} disabled={syncLoading} className="btn-outline" style={{ padding: '8px 12px', fontSize: '0.82rem' }}>Tỉnh/TP</button>
        <button onClick={async () => { setSyncError(''); setSyncStatus('Đang đồng bộ phường/xã (nền)...'); try { await regionApi.syncWards(false); setSyncStatus('Đã khởi tạo đồng bộ phường/xã'); setTimeout(() => setSyncStatus(''), 3000); } catch (e: any) { setSyncError(e.message); setSyncStatus(''); } }} disabled={syncLoading} className="btn-outline" style={{ padding: '8px 12px', fontSize: '0.82rem' }}>Xã/Phường</button>
        <button onClick={async () => { setSyncError(''); setSyncStatus('Đang đồng bộ quận/huyện (nền)...'); try { await regionApi.syncDistricts(false); setSyncStatus('Đã khởi tạo đồng bộ quận/huyện'); setTimeout(() => setSyncStatus(''), 3000); } catch (e: any) { setSyncError(e.message); setSyncStatus(''); } }} disabled={syncLoading} className="btn-outline" style={{ padding: '8px 12px', fontSize: '0.82rem' }}>Quận/Huyện</button>
        {syncStatus && <span style={{ fontSize: '0.82rem', color: 'var(--accent)', fontWeight: 500 }}>{syncStatus}</span>}
        {syncError && <span style={{ fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 500 }}>Lỗi: {syncError}</span>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, minHeight: 480, maxHeight: 'calc(100vh - 320px)' }}>
        <div style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--card-bg)' }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--accent)' }}>🏛</span> Tỉnh/Thành phố
            <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>{provinces.length}</span>
          </div>
          <PanelList
            items={provinces.map(p => ({ id: String(p.id), label: p.name, subtitle: p.codename || '' }))}
            selectedId={selectedProvinceId ? String(selectedProvinceId) : undefined}
            onSelect={id => setSelectedProvinceId(Number(id))}
            searchPlaceholder="Tìm tỉnh/thành..."
            loading={provLoading}
            emptyText="Chưa có dữ liệu, hãy đồng bộ trước"
          />
        </div>

        <div style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--card-bg)', opacity: selectedProvinceId ? 1 : 0.5 }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--accent)' }}>📍</span> Quận/Huyện
            {selectedProvinceId && <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>{districts.length}</span>}
          </div>
          <PanelList
            items={districts.map(d => ({ id: d, label: d }))}
            selectedId={selectedDistrict || undefined}
            onSelect={setSelectedDistrict}
            searchPlaceholder="Tìm quận/huyện..."
            loading={distLoading}
            emptyText={selectedProvinceId ? 'Chưa có quận/huyện' : 'Chọn tỉnh/thành trước'}
          />
        </div>

        <div style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--card-bg)', opacity: selectedDistrict ? 1 : 0.5 }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--accent)' }}>🏘</span> Phường/Xã
            {selectedDistrict && <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>{wards.length}</span>}
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 4 }}>
            {wardLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}><span className="spinner" style={{ width: 20, height: 20 }} /></div>
            ) : !selectedDistrict ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Chọn quận/huyện trước</div>
            ) : wards.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Chưa có phường/xã</div>
            ) : (
              wards.map(w => (
                <div key={w.id} style={{ padding: '6px 12px', borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                  <InlineEdit value={w.name} onSave={val => handleRenameWard(w.id, val)} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>Quận/Huyện:</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <InlineEdit value={w.districtName || ''} onSave={val => handleUpdateWardDistrict(w.id, val)} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
