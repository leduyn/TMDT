'use client';

import { useState, useEffect } from 'react';
import { addressApi, CurrentRegionDTO, LegacyMappingDTO } from './addressApi';
import { Loader2, Search, Save, CheckCircle, XCircle } from 'lucide-react';

export default function AddressMappingTool() {
  const [provinces, setProvinces] = useState<CurrentRegionDTO[]>([]);
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<number | undefined>(undefined);

  const [unmappedWards, setUnmappedWards] = useState<LegacyMappingDTO[]>([]);
  const [loadingWards, setLoadingWards] = useState(false);

  // Per-ward state: selected current ward + suggestions
  const [wardSelections, setWardSelections] = useState<Record<number, number | null>>({});
  const [wardSuggestions, setWardSuggestions] = useState<Record<number, CurrentRegionDTO[]>>({});
  const [suggestingWards, setSuggestingWards] = useState<Record<number, boolean>>({});
  const [savingWards, setSavingWards] = useState<Record<number, boolean>>({});
  const [savedWards, setSavedWards] = useState<Record<number, boolean>>({});
  const [saveErrors, setSaveErrors] = useState<Record<number, string>>({});

  const [filter, setFilter] = useState('');

  useEffect(() => {
    addressApi.getCurrentProvinces().then(setProvinces).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedProvinceCode) {
      setUnmappedWards([]);
      return;
    }
    setLoadingWards(true);
    addressApi.getUnmappedLegacyWards(selectedProvinceCode)
      .then(setUnmappedWards)
      .catch(() => setUnmappedWards([]))
      .finally(() => setLoadingWards(false));
  }, [selectedProvinceCode]);

  const handleSuggest = async (legacyWard: LegacyMappingDTO) => {
    setSuggestingWards(prev => ({ ...prev, [legacyWard.id]: true }));
    try {
      const suggestions = await addressApi.suggestCurrentWards(legacyWard.code, legacyWard.provinceCode);
      setWardSuggestions(prev => ({ ...prev, [legacyWard.id]: suggestions }));
      if (suggestions.length > 0) {
        setWardSelections(prev => ({ ...prev, [legacyWard.id]: suggestions[0].code }));
      }
    } catch {
      setWardSuggestions(prev => ({ ...prev, [legacyWard.id]: [] }));
    } finally {
      setSuggestingWards(prev => ({ ...prev, [legacyWard.id]: false }));
    }
  };

  const handleSave = async (legacyWard: LegacyMappingDTO) => {
    const currentWardCode = wardSelections[legacyWard.id];
    if (!currentWardCode) return;

    setSavingWards(prev => ({ ...prev, [legacyWard.id]: true }));
    setSaveErrors(prev => ({ ...prev, [legacyWard.id]: '' }));
    try {
      await addressApi.createWardMapping(legacyWard.code, currentWardCode);
      setSavedWards(prev => ({ ...prev, [legacyWard.id]: true }));
    } catch (err: any) {
      setSaveErrors(prev => ({ ...prev, [legacyWard.id]: err.message || 'Lỗi khi lưu mapping' }));
    } finally {
      setSavingWards(prev => ({ ...prev, [legacyWard.id]: false }));
    }
  };

  const filteredWards = unmappedWards.filter(w =>
    !filter || w.name.toLowerCase().includes(filter.toLowerCase()) ||
    w.districtName.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, alignItems: 'flex-end' }}>
        <div className="form-group" style={{ flex: 1 }}>
          <label className="form-label">Tỉnh/Thành phố</label>
          <select
            className="input-field"
            value={selectedProvinceCode || ''}
            onChange={e => {
              const val = e.target.value;
              setSelectedProvinceCode(val ? Number(val) : undefined);
              setWardSelections({});
              setWardSuggestions({});
              setSavedWards({});
              setSaveErrors({});
            }}
            style={{ width: '100%' }}
          >
            <option value="">-- Chọn Tỉnh/Thành phố --</option>
            {provinces.map(p => (
              <option key={p.code} value={p.code}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ flex: 1 }}>
          <label className="form-label">Tìm kiếm</label>
          <input
            type="text"
            className="input-field"
            placeholder="Lọc theo tên phường..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {!selectedProvinceCode && (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>
          Chọn tỉnh/thành phố để xem danh sách phường cũ chưa được mapping
        </p>
      )}

      {loadingWards && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
          <Loader2 size={24} className="spinner" />
        </div>
      )}

      {!loadingWards && selectedProvinceCode && filteredWards.length === 0 && (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>
          {unmappedWards.length === 0
            ? 'Tất cả phường cũ đã được mapping!'
            : 'Không có kết quả phù hợp với từ khóa tìm kiếm.'}
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredWards.map(ward => (
          <div
            key={ward.id}
            style={{
              padding: '16px 20px',
              borderRadius: 12,
              background: savedWards[ward.id]
                ? 'rgba(16,185,129,0.08)'
                : 'rgba(255,255,255,0.03)',
              border: savedWards[ward.id]
                ? '1px solid rgba(16,185,129,0.3)'
                : '1px solid var(--border-light)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>{ward.name}</strong>
                <span style={{ color: 'var(--text-muted)', marginLeft: 8, fontSize: '0.85rem' }}>
                  ({ward.districtName}, {ward.provinceName})
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {savedWards[ward.id] ? (
                  <span style={{ color: '#10b981', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle size={14} /> Đã map
                  </span>
                ) : (
                  <>
                    <select
                      className="input-field"
                      value={wardSelections[ward.id] || ''}
                      onChange={e => {
                        const val = e.target.value;
                        setWardSelections(prev => ({ ...prev, [ward.id]: val ? Number(val) : null }));
                      }}
                      style={{ minWidth: 200, padding: '6px 10px', fontSize: '0.85rem' }}
                    >
                      <option value="">-- Chọn phường mới --</option>
                      {(wardSuggestions[ward.id] || []).map(s => (
                        <option key={s.code} value={s.code}>{s.name}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleSuggest(ward)}
                      className="btn-secondary"
                      disabled={suggestingWards[ward.id]}
                      style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                      title="Gợi ý phường mới"
                    >
                      {suggestingWards[ward.id] ? <Loader2 size={14} className="spinner" /> : <Search size={14} />}
                    </button>
                    <button
                      onClick={() => handleSave(ward)}
                      className="btn-primary"
                      disabled={savingWards[ward.id] || !wardSelections[ward.id]}
                      style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                    >
                      {savingWards[ward.id] ? <Loader2 size={14} className="spinner" /> : <Save size={14} />}
                    </button>
                  </>
                )}
              </div>
            </div>
            {saveErrors[ward.id] && (
              <div style={{ color: '#ef4444', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                <XCircle size={12} /> {saveErrors[ward.id]}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
