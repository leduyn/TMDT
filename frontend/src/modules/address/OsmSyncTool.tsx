'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { addressApi, OsmProvinceStatusDTO, OsmDistrictStatusDTO, OsmAddressDTO, PaginatedAddressesDTO, OsmSyncProgressDTO, LegacyRegionDTO } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import DataTable, { Column } from '@/components/ui/DataTable';
import { Search, CheckSquare, Square, Play, Loader2, MapPin, ExternalLink, RefreshCw, AlertCircle, ChevronRight, ChevronDown } from 'lucide-react';

const STATUS_BADGE: Record<string, { label: string; type: 'success' | 'error' | 'warning' | 'info' | 'primary' }> = {
  NOT_SYNCED: { label: 'Chưa đồng bộ', type: 'info' },
  PENDING: { label: 'Chờ xử lý', type: 'primary' },
  RUNNING: { label: 'Đang đồng bộ...', type: 'warning' },
  SUCCESS: { label: 'Thành công', type: 'success' },
  FAILED: { label: 'Thất bại', type: 'error' },
};

const STATUS_COLOR: Record<string, string> = {
  NOT_SYNCED: 'var(--text-muted)',
  PENDING: '#6366f1',
  RUNNING: '#f59e0b',
  SUCCESS: '#10b981',
  FAILED: '#ef4444',
};

type SelectionKey = `p-${number}` | `d-${number}-${number}`;

export default function OsmSyncTool() {
  const [provinces, setProvinces] = useState<LegacyRegionDTO[]>([]);
  const [statuses, setStatuses] = useState<OsmProvinceStatusDTO[]>([]);
  const [progress, setProgress] = useState<OsmSyncProgressDTO | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<SelectionKey>>(new Set());
  const [expandedProvinces, setExpandedProvinces] = useState<Set<number>>(new Set());
  const [districtData, setDistrictData] = useState<Record<number, OsmDistrictStatusDTO[]>>({});
  const [loadingDistricts, setLoadingDistricts] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Address modal state
  const [modalProvince, setModalProvince] = useState<OsmProvinceStatusDTO | null>(null);
  const [addressData, setAddressData] = useState<PaginatedAddressesDTO | null>(null);
  const [addressPage, setAddressPage] = useState(0);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const ADDRESS_PAGE_SIZE = 20;

  const loadProvinces = useCallback(async () => {
    setLoadingProvinces(true);
    try {
      const data = await addressApi.getLegacyProvinces();
      setProvinces(data || []);
    } catch { /* ignore */ }
    setLoadingProvinces(false);
  }, []);

  const loadStatuses = useCallback(async () => {
    try {
      const data = await addressApi.getOsmSyncStatus();
      setStatuses(data || []);
    } catch { /* ignore */ }
  }, []);

  const loadProgress = useCallback(async () => {
    try {
      const data = await addressApi.getOsmSyncProgress();
      setProgress(data);
    } catch { /* ignore */ }
  }, []);

  const hasRunning = useMemo(
    () => statuses.some(s => s.status === 'RUNNING' || s.status === 'PENDING'),
    [statuses]
  );

  useEffect(() => {
    loadProvinces();
    loadStatuses();
  }, [loadProvinces, loadStatuses]);

  // Poll status + progress every 3s when running
  useEffect(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    if (hasRunning) {
      pollingRef.current = setInterval(() => {
        loadStatuses();
        loadProgress();
      }, 3000);
    }
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [hasRunning, loadStatuses, loadProgress]);

  const statusMap = useMemo(
    () => new Map(statuses.map(s => [s.provinceCode, s])),
    [statuses]
  );

  const filteredProvinces = useMemo(
    () => provinces.filter(p =>
      !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [provinces, searchQuery]
  );

  // Derive province-level selection state
  const provinceSelectionState = useMemo(() => {
    const map = new Map<number, 'all' | 'some' | 'none'>();
    for (const p of provinces) {
      const pKey: SelectionKey = `p-${p.code}`;
      const allDistricts = districtData[p.code] || [];
      const districtKeys: SelectionKey[] = allDistricts.map(d => `d-${p.code}-${d.districtCode}` as SelectionKey);
      const selectedDistrictKeys = districtKeys.filter(k => selectedItems.has(k));
      if (selectedItems.has(pKey)) {
        map.set(p.code, 'all');
      } else if (allDistricts.length > 0 && selectedDistrictKeys.length === allDistricts.length) {
        map.set(p.code, 'all');
      } else if (allDistricts.length > 0 && selectedDistrictKeys.length > 0) {
        map.set(p.code, 'some');
      } else {
        map.set(p.code, 'none');
      }
    }
    return map;
  }, [provinces, selectedItems, districtData]);

  const totalSelectedCount = useMemo(() => {
    let count = 0;
    for (const key of selectedItems) {
      if (key.startsWith('p-')) count++;
      if (key.startsWith('d-')) count++;
    }
    return count;
  }, [selectedItems]);

  // Toggle province expansion (load districts if needed)
  const toggleExpand = useCallback(async (provinceCode: number) => {
    setExpandedProvinces(prev => {
      const next = new Set(prev);
      if (next.has(provinceCode)) next.delete(provinceCode);
      else next.add(provinceCode);
      return next;
    });
    // Load districts if not already loaded
    if (!districtData[provinceCode] && !loadingDistricts.has(provinceCode)) {
      setLoadingDistricts(prev => new Set(prev).add(provinceCode));
      try {
        const data = await addressApi.getOsmDistricts(provinceCode);
        setDistrictData(prev => ({ ...prev, [provinceCode]: data }));
      } catch { /* ignore */ }
      setLoadingDistricts(prev => {
        const next = new Set(prev);
        next.delete(provinceCode);
        return next;
      });
    }
  }, [districtData, loadingDistricts]);

  // Check if a province's districts have been loaded
  const getProvinceDistricts = useCallback((provinceCode: number): OsmDistrictStatusDTO[] => {
    if (districtData[provinceCode]) return districtData[provinceCode];
    // Fallback: use districts from province status WITHOUT caching,
    // so toggleExpand still triggers the full district load.
    const st = statusMap.get(provinceCode);
    if (st?.districts && st.districts.length > 0) {
      return st.districts;
    }
    return [];
  }, [districtData, statusMap]);

  // Toggle province selection
  const toggleProvince = useCallback((provinceCode: number) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      const pKey: SelectionKey = `p-${provinceCode}`;
      if (next.has(pKey)) {
        next.delete(pKey);
        // Also remove all district selections for this province
        for (const key of next) {
          if (key.startsWith(`d-${provinceCode}-`)) next.delete(key);
        }
      } else {
        next.add(pKey);
        // Remove any individual district selections
        for (const key of next) {
          if (key.startsWith(`d-${provinceCode}-`)) next.delete(key);
        }
      }
      return next;
    });
  }, []);

  // Toggle district selection
  const toggleDistrict = useCallback((provinceCode: number, districtCode: number) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      const dKey: SelectionKey = `d-${provinceCode}-${districtCode}`;
      const pKey: SelectionKey = `p-${provinceCode}`;
      if (next.has(dKey)) {
        next.delete(dKey);
      } else {
        // If province was selected, deselect it first
        next.delete(pKey);
        next.add(dKey);
      }
      return next;
    });
  }, []);

  const selectAll = () => {
    const next = new Set<SelectionKey>();
    for (const p of filteredProvinces) {
      next.add(`p-${p.code}` as SelectionKey);
    }
    setSelectedItems(next);
  };

  const deselectAll = () => {
    setSelectedItems(new Set());
  };

  const handleSync = async () => {
    if (totalSelectedCount === 0) return;
    setSyncing(true);
    setSyncMsg(null);
    try {
      const provinceCodes: number[] = [];
      const districts: { provinceCode: number; districtCode: number }[] = [];
      for (const key of selectedItems) {
        if (key.startsWith('p-')) {
          provinceCodes.push(Number(key.slice(2)));
        } else if (key.startsWith('d-')) {
          const parts = key.slice(2).split('-');
          districts.push({ provinceCode: Number(parts[0]), districtCode: Number(parts[1]) });
        }
      }
      const body: any = {};
      if (provinceCodes.length > 0) body.provinceCodes = provinceCodes;
      if (districts.length > 0) body.districts = districts;
      await addressApi.startOsmSync(body);
      setSyncMsg({ type: 'success', text: `Đã bắt đầu đồng bộ ${totalSelectedCount} mục.` });
      setTimeout(() => { loadStatuses(); loadProgress(); }, 1000);
    } catch (err: any) {
      setSyncMsg({ type: 'error', text: err.message || 'Lỗi khi bắt đầu đồng bộ.' });
    }
    setSyncing(false);
  };

  const openAddressModal = async (st: OsmProvinceStatusDTO) => {
    setModalProvince(st);
    setAddressPage(0);
    await loadAddresses(st.provinceCode, 0);
  };

  const loadAddresses = async (provinceCode: number, page: number) => {
    setLoadingAddresses(true);
    try {
      const data = await addressApi.getOsmAddresses(provinceCode, page, ADDRESS_PAGE_SIZE);
      setAddressData(data);
    } catch { /* ignore */ }
    setLoadingAddresses(false);
  };

  const handlePageChange = (newPage: number) => {
    if (!modalProvince) return;
    setAddressPage(newPage);
    loadAddresses(modalProvince.provinceCode, newPage);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '---';
    return new Date(dateStr).toLocaleString('vi-VN');
  };

  const addressColumns: Column<OsmAddressDTO>[] = [
    { header: '#', key: 'osmId', width: 100, render: (item) => <span style={{ fontWeight: 600 }}>{item.osmId}</span> },
    { header: 'Số nhà', key: 'housenumber' },
    { header: 'Đường', key: 'street' },
    { header: 'Phường/Xã', key: 'ward' },
    { header: 'Quận/Huyện', key: 'district' },
    { header: 'Tọa độ', key: 'lat', width: 160, render: (item) =>
      item.lat != null ? `${item.lat?.toFixed(5)}, ${item.lon?.toFixed(5)}` : '---'
    },
  ];

  const progressPercent = progress && progress.totalTasks > 0
    ? Math.round((progress.completedTasks / progress.totalTasks) * 100)
    : 0;

  const selectionCounts = useMemo(() => {
    let provinces = 0, districts = 0;
    for (const k of selectedItems) {
      if (k.startsWith('p-')) provinces++;
      else if (k.startsWith('d-')) districts++;
    }
    return { provinces, districts };
  }, [selectedItems]);

  const shouldDisableSync = syncing || totalSelectedCount === 0 || hasRunning;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Progress Panel */}
      {progress && progress.status === 'RUNNING' && hasRunning && (
        <GlassCard style={{ padding: 24, borderLeft: '3px solid var(--accent)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <Loader2 size={20} className="spinner" style={{ color: 'var(--accent)' }} />
            <h3 style={{ margin: 0, fontSize: '1rem' }}>
              Tiến trình: {progress.completedTasks}/{progress.totalTasks} tác vụ
            </h3>
          </div>
          {/* Progress bar */}
          <div style={{
            height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.1)',
            marginBottom: 12, overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', borderRadius: 4,
              background: 'linear-gradient(90deg, var(--accent), #10b981)',
              width: `${progressPercent}%`,
              transition: 'width 0.5s ease',
            }} />
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: 24 }}>
            {progress.runningTaskName && (
              <span>Đang xử lý: <strong>{progress.runningTaskName}</strong></span>
            )}
            <span>Đã đồng bộ: <strong>{progress.totalSyncedCount.toLocaleString()}</strong> địa chỉ</span>
          </div>
        </GlassCard>
      )}

      {/* Search + Actions */}
      <GlassCard style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--bg-secondary)', borderRadius: 10,
              padding: '8px 16px', flex: 1, maxWidth: 360,
            }}>
              <Search size={18} style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Tìm tỉnh/thành phố..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  background: 'transparent', border: 'none', outline: 'none',
                  color: 'var(--text-primary)', width: '100%', fontSize: '0.9rem',
                }}
              />
            </div>
            <button onClick={selectAll} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px' }}>
              <CheckSquare size={16} /> Chọn tất cả
            </button>
            <button onClick={deselectAll} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px' }}>
              <Square size={16} /> Bỏ chọn
            </button>
          </div>
          <button
            onClick={handleSync}
            className="btn-primary"
            disabled={shouldDisableSync}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 24px' }}
          >
            {syncing ? <Loader2 size={16} className="spinner" /> : <Play size={16} />}
            {selectionCounts.provinces > 0 && selectionCounts.districts > 0
              ? `Đồng bộ (${selectionCounts.provinces} tỉnh · ${selectionCounts.districts} quận)`
              : selectionCounts.provinces > 0
              ? `Đồng bộ (${selectionCounts.provinces} tỉnh)`
              : selectionCounts.districts > 0
              ? `Đồng bộ (${selectionCounts.districts} quận)`
              : 'Đồng bộ'}
          </button>
        </div>

        {syncMsg && (
          <div style={{
            padding: '10px 16px', borderRadius: 8, marginBottom: 16, fontSize: '0.9rem',
            background: syncMsg.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
            color: syncMsg.type === 'success' ? '#10b981' : '#ef4444',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            {syncMsg.type === 'success' ? <CheckSquare size={16} /> : <AlertCircle size={16} />}
            {syncMsg.text}
          </div>
        )}

        {/* Province Tree */}
        {loadingProvinces ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Loader2 size={24} className="spinner" />
          </div>
        ) : filteredProvinces.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>Không tìm thấy tỉnh nào.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 400, overflowY: 'auto', paddingRight: 4 }}>
            {filteredProvinces.map(p => {
              const st = statusMap.get(p.code);
              const selState = provinceSelectionState.get(p.code) || 'none';
              const checked = selState === 'all';
              const indeterminate = selState === 'some';
              const isExpanded = expandedProvinces.has(p.code);
              const districts = getProvinceDistricts(p.code);
              const isLoadingDist = loadingDistricts.has(p.code);

              const rowStatus = st?.status || 'NOT_SYNCED';
              const totalAddr = st?.totalElements ?? st?.syncedCount;
              const displayCount = totalAddr != null ? totalAddr.toLocaleString() : null;

              return (
                <div key={p.code}>
                  {/* Province Row */}
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 12px', borderRadius: 8,
                    background: checked ? 'rgba(99,102,241,0.08)' : 'transparent',
                    border: '1px solid', borderColor: checked ? 'var(--accent)' : 'transparent',
                    marginBottom: 2, transition: 'all 0.15s',
                    fontSize: '0.85rem',
                  }}>
                    {/* Expand */}
                    <button
                      onClick={() => toggleExpand(p.code)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2, display: 'flex' }}
                    >
                      {isLoadingDist ? <Loader2 size={14} className="spinner" /> :
                       isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={checked}
                      ref={el => { if (el) el.indeterminate = indeterminate; }}
                      onChange={() => toggleProvince(p.code)}
                      style={{ accentColor: 'var(--accent)', flexShrink: 0 }}
                    />
                    {/* Name */}
                    <span style={{ fontWeight: 500, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.name}
                    </span>
                    {/* Status dot */}
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                      background: STATUS_COLOR[rowStatus] || 'var(--text-muted)',
                    }} />
                    {/* Count */}
                    {displayCount && (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {displayCount}
                      </span>
                    )}
                    {/* Badge */}
                    <Badge
                      label={STATUS_BADGE[rowStatus]?.label || rowStatus}
                      type={STATUS_BADGE[rowStatus]?.type || 'info'}
                    />
                    {/* Error message for failed province */}
                    {rowStatus === 'FAILED' && st?.errorMessage && (
                      <span style={{ color: '#ef4444', fontSize: '0.75rem', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={st.errorMessage}>
                        {st.errorMessage}
                      </span>
                    )}
                    {/* View button */}
                    {st?.status === 'SUCCESS' && (
                      <button
                        className="btn-secondary"
                        style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                        onClick={(e) => { e.stopPropagation(); openAddressModal(st); }}
                      >
                        <ExternalLink size={12} />
                      </button>
                    )}
                  </div>

                  {/* District List (expanded) */}
                  {isExpanded && (
                    <div style={{ marginLeft: 28, marginBottom: 4, display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {districts.length === 0 && !isLoadingDist && (
                        <div style={{ padding: '6px 12px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {statusMap.get(p.code)?.status === 'SUCCESS'
                            ? 'Đã đồng bộ toàn tỉnh (không tách theo quận)'
                            : 'Không có dữ liệu quận. Thả tỉnh để sync toàn bộ.'}
                        </div>
                      )}
                      {districts.map(d => {
                        const dKey: SelectionKey = `d-${p.code}-${d.districtCode}`;
                        const dChecked = selectedItems.has(dKey);
                        const dCount = d.syncedCount ?? d.totalElements;
                        return (
                          <div
                            key={`${p.code}-${d.districtCode}`}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 8,
                              padding: '5px 12px', borderRadius: 6,
                              background: dChecked ? 'rgba(99,102,241,0.06)' : 'transparent',
                              fontSize: '0.82rem',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={dChecked}
                              onChange={() => toggleDistrict(p.code, d.districtCode)}
                              style={{ accentColor: 'var(--accent)', flexShrink: 0 }}
                            />
                            <span style={{ flex: 1 }}>{d.districtName}</span>
                            <span style={{
                              width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                              background: STATUS_COLOR[d.status] || 'var(--text-muted)',
                            }} />
                            {dCount != null && (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                                {dCount.toLocaleString()}
                              </span>
                            )}
                            {d.status === 'FAILED' && d.errorMessage && (
                              <span style={{ color: '#ef4444', fontSize: '0.72rem', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={d.errorMessage}>
                                {d.errorMessage}
                              </span>
                            )}
                            {d.status !== 'NOT_SYNCED' && (
                              <Badge
                                label={STATUS_BADGE[d.status]?.label || d.status}
                                type={STATUS_BADGE[d.status]?.type || 'info'}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>

      {/* Status Table */}
      <GlassCard style={{ padding: 24 }}>
        <h3 style={{ margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <RefreshCw size={20} style={{ color: 'var(--accent)' }} /> Trạng thái đồng bộ
          {hasRunning && <Loader2 size={16} className="spinner" style={{ marginLeft: 8 }} />}
        </h3>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Mã</th>
                <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Tỉnh/Thành phố</th>
                <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Trạng thái</th>
                <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Số địa chỉ</th>
                <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Bắt đầu</th>
                <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}>Hoàn thành</th>
                <th style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: 600 }}></th>
              </tr>
            </thead>
            <tbody>
              {statuses.map(s => (
                <tr
                  key={s.provinceCode}
                  style={{
                    borderBottom: '1px solid var(--border-light)',
                    cursor: s.status === 'SUCCESS' ? 'pointer' : 'default',
                    transition: 'background 0.15s',
                  }}
                  className="osm-row-hover"
                  onClick={() => s.status === 'SUCCESS' && openAddressModal(s)}
                >
                  <td style={{ padding: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>{s.provinceCode}</td>
                  <td style={{ padding: '12px', fontWeight: 500 }}>{s.provinceName}</td>
                  <td style={{ padding: '12px' }}>
                    <Badge
                      label={STATUS_BADGE[s.status]?.label || s.status}
                      type={STATUS_BADGE[s.status]?.type || 'info'}
                      icon={s.status === 'RUNNING' ? 'Loader2' : undefined}
                    />
                    {s.status === 'FAILED' && s.errorMessage && (
                      <span style={{ display: 'block', color: '#ef4444', fontSize: '0.75rem', marginTop: 4, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.errorMessage}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '12px', fontWeight: 600 }}>
                    {s.syncedCount != null ? s.syncedCount.toLocaleString() : s.totalElements != null ? s.totalElements.toLocaleString() : '---'}
                  </td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{formatDate(s.startedAt)}</td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{formatDate(s.completedAt)}</td>
                  <td style={{ padding: '12px' }}>
                    {s.status === 'SUCCESS' && (
                      <button
                        className="btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
                        onClick={(e) => { e.stopPropagation(); openAddressModal(s); }}
                      >
                        <ExternalLink size={14} /> Xem
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {statuses.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                    Đang tải...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Address Modal */}
      <Modal
        isOpen={!!modalProvince}
        onClose={() => { setModalProvince(null); setAddressData(null); }}
        title={`Địa chỉ OSM - ${modalProvince?.provinceName || ''}`}
        maxWidth={960}
      >
        {loadingAddresses ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <Loader2 size={28} className="spinner" />
          </div>
        ) : addressData && addressData.elements.length > 0 ? (
          <>
            <DataTable
              data={addressData.elements}
              columns={addressColumns}
              loading={false}
              emptyMessage="Không có dữ liệu địa chỉ."
              page={addressData.page}
              totalPages={addressData.totalPages}
              onPageChange={handlePageChange}
            />
            <div style={{ textAlign: 'right', marginTop: 12, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Tổng số: {addressData.totalElements.toLocaleString()} địa chỉ
            </div>
          </>
        ) : (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <MapPin size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
            <p>Chưa có dữ liệu địa chỉ cho tỉnh này.</p>
          </div>
        )}
      </Modal>

      <style jsx global>{`
        .osm-row-hover:hover {
          background: rgba(255, 255, 255, 0.02);
        }
      `}</style>
    </div>
  );
}
