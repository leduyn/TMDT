'use client';

import { useState, useEffect } from 'react';
import { addressApi, ProvinceMappingDTO, CurrentRegionDTO, LegacyRegionDTO } from './addressApi';
import { Plus, Trash2, Loader2, CheckCircle, XCircle, RefreshCw } from 'lucide-react';

type AddTarget = { currentCode: number; currentName: string };

export default function ProvinceMappingTool() {
  const [mappings, setMappings] = useState<ProvinceMappingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [legacyProvinces, setLegacyProvinces] = useState<LegacyRegionDTO[]>([]);
  const [currentProvinces, setCurrentProvinces] = useState<CurrentRegionDTO[]>([]);

  // Search
  const [searchCurrentGroup, setSearchCurrentGroup] = useState('');

  // Add modal state
  const [addTarget, setAddTarget] = useState<AddTarget | null>(null);
  const [selectedLegacy, setSelectedLegacy] = useState<number | null>(null);
  const [searchLegacy, setSearchLegacy] = useState('');

  const fetchMappings = async () => {
    setLoading(true);
    try {
      const data = await addressApi.getProvinceMappings();
      setMappings(data);
    } catch {
      setMappings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMappings();
    addressApi.getLegacyProvinces().then(setLegacyProvinces).catch(() => {});
    addressApi.getCurrentProvinces().then(setCurrentProvinces).catch(() => {});
  }, []);

  const handleCreate = async () => {
    if (!selectedLegacy || !addTarget) return;
    setCreating(true);
    setMsg(null);
    try {
      await addressApi.createProvinceMapping(selectedLegacy, addTarget.currentCode);
      setMsg({ type: 'success', text: `Đã thêm tỉnh cũ vào "${addTarget.currentName}"` });
      setAddTarget(null);
      setSelectedLegacy(null);
      setSearchLegacy('');
      fetchMappings();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Tạo mapping thất bại' });
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa mapping này?')) return;
    setDeleting(id);
    setMsg(null);
    try {
      await addressApi.deleteProvinceMapping(id);
      setMsg({ type: 'success', text: 'Mapping đã được xóa.' });
      fetchMappings();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Xóa thất bại' });
    } finally {
      setDeleting(null);
    }
  };

  const mappedLegacyCodes = new Set(mappings.map(m => m.legacyProvinceCode));
  const unMappedLegacy = legacyProvinces.filter(p => !mappedLegacyCodes.has(p.code));
  const filteredUnMappedLegacy = unMappedLegacy.filter(p =>
    p.name.toLowerCase().includes(searchLegacy.toLowerCase())
  );

  const groups = currentProvinces.map(cp => ({
    currentCode: cp.code,
    currentName: cp.name,
    currentDivisionType: cp.divisionType || '',
    items: mappings.filter(m => m.currentProvinceCode === cp.code),
  }));

  const filteredGroups = groups.filter(g =>
    g.currentName.toLowerCase().includes(searchCurrentGroup.toLowerCase())
  );

  const openAddModal = (target: AddTarget) => {
    setAddTarget(target);
    setSelectedLegacy(null);
    setSearchLegacy('');
    setMsg(null);
  };

  return (
    <div>
      {msg && (
        <div style={{
          padding: '10px 16px', borderRadius: 8, marginBottom: 16, fontSize: '0.9rem',
          background: msg.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
          color: msg.type === 'success' ? '#10b981' : '#ef4444',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {msg.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
          {msg.text}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, gap: 8, alignItems: 'center' }}>
        <input
          type="text"
          className="input-field"
          placeholder="Tìm theo tên tỉnh mới..."
          value={searchCurrentGroup}
          onChange={e => setSearchCurrentGroup(e.target.value)}
          style={{ maxWidth: 360 }}
        />
        <button onClick={fetchMappings} className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px' }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          <Loader2 size={24} className="spinner" />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredGroups.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              Không tìm thấy tỉnh nào khớp với từ khóa
            </div>
          ) : filteredGroups.map(group => (
            <div key={group.currentCode} style={{
              border: '1px solid var(--border)',
              borderRadius: 12,
              overflow: 'hidden',
            }}>
              {/* Header */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '12px 16px',
                background: 'rgba(255,255,255,0.03)',
                borderBottom: group.items.length > 0 ? '1px solid var(--border-light)' : 'none',
              }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: '1rem' }}>{group.currentName}</span>
                  <span style={{ color: 'var(--text-muted)', marginLeft: 8, fontSize: '0.85rem' }}>
                    (Mã: {group.currentCode})
                  </span>
                  <span style={{
                    marginLeft: 8, fontSize: '0.75rem', padding: '2px 8px', borderRadius: 4,
                    background: 'rgba(99,102,241,0.1)', color: 'var(--accent)',
                  }}>
                    {group.currentDivisionType || 'tỉnh'}
                  </span>
                </div>
                <button
                  onClick={() => openAddModal({ currentCode: group.currentCode, currentName: group.currentName })}
                  className="btn-outline"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', fontSize: '0.85rem' }}
                >
                  <Plus size={15} /> Thêm tỉnh cũ
                </button>
              </div>

              {/* Legacy items */}
              {group.items.length === 0 ? (
                <div style={{ padding: '16px 20px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Chưa có tỉnh cũ nào được map vào tỉnh này
                </div>
              ) : (
                <div style={{ padding: '4px 0' }}>
                  {group.items.map(m => (
                    <div key={m.id} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '10px 16px', borderBottom: '1px solid var(--border-light)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.legacyProvinceName}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          (Mã cũ: {m.legacyProvinceCode})
                        </span>
                        {m.legacyDivisionType && (
                          <span style={{
                            fontSize: '0.75rem', padding: '1px 6px', borderRadius: 4,
                            background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)',
                          }}>
                            {m.legacyDivisionType}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleDelete(m.id)}
                        disabled={deleting === m.id}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--danger)', padding: 4, display: 'flex',
                        }}
                        title="Xóa mapping"
                      >
                        {deleting === m.id ? <Loader2 size={16} className="spinner" /> : <Trash2 size={16} />}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add Legacy Modal */}
      {addTarget && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)',
        }}>
          <div className="glass-card fade-in" style={{ width: 480, maxWidth: '95vw', padding: 28, position: 'relative' }}>
            <button
              onClick={() => setAddTarget(null)}
              style={{ position: 'absolute', right: 18, top: 18, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <XCircle size={22} />
            </button>

            <h3 style={{ margin: '0 0 6px', fontSize: '1.15rem' }}>Thêm tỉnh cũ</h3>
            <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Đang thêm vào: <strong>{addTarget.currentName}</strong> (Mã: {addTarget.currentCode})
            </p>

            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 500, fontSize: '0.9rem' }}>
                Chọn tỉnh cũ <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Tìm tỉnh cũ..."
                value={searchLegacy}
                onChange={e => setSearchLegacy(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                {filteredUnMappedLegacy.length === 0 ? (
                  <div style={{ padding: 14, color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.85rem' }}>
                    Tất cả tỉnh cũ đã được map
                  </div>
                ) : filteredUnMappedLegacy.map(p => (
                  <div
                    key={p.code}
                    onClick={() => setSelectedLegacy(p.code)}
                    style={{
                      padding: '10px 12px', cursor: 'pointer', transition: 'background 0.15s',
                      background: selectedLegacy === p.code ? 'rgba(99,102,241,0.15)' : 'transparent',
                      borderBottom: '1px solid var(--border-light)',
                      fontWeight: selectedLegacy === p.code ? 600 : 400,
                    }}
                    className="table-row-hover"
                  >
                    <div>{p.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Mã: {p.code}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 20 }}>
              <button onClick={() => setAddTarget(null)} className="btn-outline">Hủy</button>
              <button
                onClick={handleCreate}
                disabled={creating || !selectedLegacy}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                {creating ? <Loader2 size={16} className="spinner" /> : <Plus size={16} />}
                Thêm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
