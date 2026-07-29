'use client';

import { useState, useEffect } from 'react';
import { addressApi, WardMappingDTO, LegacyRegionDTO } from './addressApi';
import { Plus, Trash2, Loader2, CheckCircle, XCircle, RefreshCw } from 'lucide-react';

type AddTarget = { currentWardCode: number; currentWardName: string };

export default function WardMappingTool() {
  const [mappings, setMappings] = useState<WardMappingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [unmappedLegacyWards, setUnmappedLegacyWards] = useState<LegacyRegionDTO[]>([]);
  const [searchCurrent, setSearchCurrent] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const [addTarget, setAddTarget] = useState<AddTarget | null>(null);
  const [selectedLegacy, setSelectedLegacy] = useState<number | null>(null);
  const [searchLegacy, setSearchLegacy] = useState('');

  const fetchMappings = async () => {
    setLoading(true);
    try {
      const data = await addressApi.getWardMappings();
      setMappings(data);
    } catch {
      setMappings([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnmapped = async () => {
    try {
      const data = await addressApi.getUnmappedLegacyWards();
      // Convert UnmappedLegacyWardDTO (LegacyMappingDTO) shape to match what we need
      const mapped = data.map(w => ({ code: w.code, name: w.name } as LegacyRegionDTO));
      setUnmappedLegacyWards(mapped);
    } catch {
      setUnmappedLegacyWards([]);
    }
  };

  useEffect(() => {
    fetchMappings();
    fetchUnmapped();
  }, []);

  const handleCreate = async () => {
    if (!selectedLegacy || !addTarget) return;
    setCreating(true);
    setMsg(null);
    try {
      await addressApi.createWardMapping(selectedLegacy, addTarget.currentWardCode);
      setMsg({ type: 'success', text: `Đã thêm phường cũ vào "${addTarget.currentWardName}"` });
      setAddTarget(null);
      setSelectedLegacy(null);
      setSearchLegacy('');
      fetchMappings();
      fetchUnmapped();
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
      await addressApi.deleteWardMapping(id);
      setMsg({ type: 'success', text: 'Mapping phường đã được xóa.' });
      fetchMappings();
      fetchUnmapped();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Xóa thất bại' });
    } finally {
      setDeleting(null);
    }
  };

  const mappedLegacyCodes = new Set(mappings.map(m => m.legacyWardCode));
  const availableUnmapped = unmappedLegacyWards.filter(p => !mappedLegacyCodes.has(p.code));
  const filteredUnmapped = availableUnmapped.filter(p =>
    p.name.toLowerCase().includes(searchLegacy.toLowerCase())
  );

  // Group by current ward code (preserve order of first appearance)
  const groupMap = new Map<number, { dto: WardMappingDTO; items: WardMappingDTO[] }>();
  mappings.forEach(m => {
    if (!groupMap.has(m.currentWardCode)) {
      groupMap.set(m.currentWardCode, { dto: m, items: [] });
    }
    groupMap.get(m.currentWardCode)!.items.push(m);
  });
  const groups = Array.from(groupMap.values());

  const filteredGroups = groups.filter(g =>
    g.dto.currentWardName.toLowerCase().includes(searchCurrent.toLowerCase()) ||
    g.dto.currentProvinceName.toLowerCase().includes(searchCurrent.toLowerCase())
  );
  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedGroups = filteredGroups.slice(safePage * pageSize, (safePage + 1) * pageSize);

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
          placeholder="Tìm theo tên phường hoặc tỉnh..."
          value={searchCurrent}
          onChange={e => { setSearchCurrent(e.target.value); setPage(0); }}
          style={{ maxWidth: 400 }}
        />
        <button onClick={fetchMappings} className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px' }}>
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          <Loader2 size={24} className="spinner" />
        </div>
      ) : filteredGroups.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
          {mappings.length === 0 ? 'Chưa có mapping phường nào.' : 'Không tìm thấy kết quả phù hợp.'}
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {pagedGroups.map(g => (
            <div key={g.dto.currentWardCode} style={{
              border: '1px solid var(--border)',
              borderRadius: 12,
              overflow: 'hidden',
            }}>
              {/* Header */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 16px',
                background: 'rgba(255,255,255,0.03)',
                borderBottom: '1px solid var(--border-light)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{g.dto.currentWardName}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    (Mã: {g.dto.currentWardCode})
                  </span>
                  <span style={{
                    fontSize: '0.75rem', padding: '1px 6px', borderRadius: 4,
                    background: 'rgba(99,102,241,0.1)', color: 'var(--accent)',
                  }}>
                    {g.dto.currentDivisionType || 'phường'}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    — {g.dto.currentProvinceName}
                  </span>
                </div>
                <button
                  onClick={() => setAddTarget({ currentWardCode: g.dto.currentWardCode, currentWardName: g.dto.currentWardName })}
                  className="btn-outline"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', fontSize: '0.85rem' }}
                >
                  <Plus size={14} /> Thêm phường cũ
                </button>
              </div>

              {/* Legacy items */}
              {g.items.length === 0 ? (
                <div style={{ padding: '14px 20px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Chưa có phường cũ nào được map
                </div>
              ) : (
                <div>
                  {g.items.map(m => (
                    <div key={m.id} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '8px 16px', borderBottom: '1px solid var(--border-light)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.legacyWardName}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          (Mã cũ: {m.legacyWardCode})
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

      {!loading && filteredGroups.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 20, fontSize: '0.9rem' }}>
          <button
            disabled={safePage === 0}
            onClick={() => setPage(p => Math.max(0, p - 1))}
            className="btn-outline"
            style={{ padding: '6px 14px', opacity: safePage === 0 ? 0.4 : 1 }}
          >
            ‹ Trước
          </button>
          <span style={{ color: 'var(--text-muted)' }}>
            Trang {safePage + 1} / {totalPages}
          </span>
          <button
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            className="btn-outline"
            style={{ padding: '6px 14px', opacity: safePage >= totalPages - 1 ? 0.4 : 1 }}
          >
            Sau ›
          </button>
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

            <h3 style={{ margin: '0 0 6px', fontSize: '1.15rem' }}>Thêm phường cũ</h3>
            <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Đang thêm vào: <strong>{addTarget.currentWardName}</strong> (Mã: {addTarget.currentWardCode})
            </p>

            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 500, fontSize: '0.9rem' }}>
                Chọn phường cũ <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Tìm phường cũ..."
                value={searchLegacy}
                onChange={e => setSearchLegacy(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                {filteredUnmapped.length === 0 ? (
                  <div style={{ padding: 14, color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.85rem' }}>
                    Tất cả phường cũ đã được map
                  </div>
                ) : filteredUnmapped.map(p => (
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
