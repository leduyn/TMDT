'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { addressApi, OsmProvinceStatusDTO, OsmAddressDTO, PaginatedAddressesDTO, LegacyRegionDTO } from '@/lib/api';
import GlassCard from '@/components/ui/GlassCard';
import Pagination from '@/components/ui/Pagination';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import DataTable, { Column } from '@/components/ui/DataTable';
import { Search, CheckSquare, Square, Play, Loader2, MapPin, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react';

const STATUS_BADGE: Record<string, { label: string; type: 'success' | 'error' | 'warning' | 'info' | 'primary' }> = {
  NOT_SYNCED: { label: 'Chưa đồng bộ', type: 'info' },
  PENDING: { label: 'Chờ xử lý', type: 'primary' },
  RUNNING: { label: 'Đang đồng bộ...', type: 'warning' },
  SUCCESS: { label: 'Thành công', type: 'success' },
  FAILED: { label: 'Thất bại', type: 'error' },
};

export default function OsmSyncTool() {
  const [provinces, setProvinces] = useState<LegacyRegionDTO[]>([]);
  const [statuses, setStatuses] = useState<OsmProvinceStatusDTO[]>([]);
  const [selectedCodes, setSelectedCodes] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

  useEffect(() => {
    loadProvinces();
    loadStatuses();
  }, [loadProvinces, loadStatuses]);

  const hasRunning = useMemo(
    () => statuses.some(s => s.status === 'RUNNING' || s.status === 'PENDING'),
    [statuses]
  );

  useEffect(() => {
    if (hasRunning) {
      const interval = setInterval(() => loadStatuses(), 5000);
      return () => clearInterval(interval);
    }
  }, [hasRunning, loadStatuses]);

  const filteredProvinces = useMemo(
    () => provinces.filter(p =>
      !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [provinces, searchQuery]
  );

  const statusMap = useMemo(
    () => new Map(statuses.map(s => [s.provinceCode, s])),
    [statuses]
  );

  const toggleSelect = (code: number) => {
    setSelectedCodes(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedCodes(new Set(filteredProvinces.map(p => p.code)));
  };

  const deselectAll = () => {
    setSelectedCodes(new Set());
  };

  const handleSync = async () => {
    if (selectedCodes.size === 0) return;
    setSyncing(true);
    setSyncMsg(null);
    try {
      const codes = Array.from(selectedCodes);
      await addressApi.startOsmSync({ provinceCodes: codes });
      setSyncMsg({ type: 'success', text: `Đã bắt đầu đồng bộ ${codes.length} tỉnh/thành phố.` });
      setTimeout(() => loadStatuses(), 1000);
    } catch (err: any) {
      setSyncMsg({ type: 'error', text: err.message || 'Lỗi khi bắt đầu đồng bộ.' });
    }
    setSyncing(false);
  };

  const openAddressModal = async (status: OsmProvinceStatusDTO) => {
    setModalProvince(status);
    setAddressPage(0);
    await loadAddresses(status.provinceCode, 0);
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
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
            disabled={syncing || selectedCodes.size === 0 || hasRunning}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 24px' }}
          >
            {syncing ? <Loader2 size={16} className="spinner" /> : <Play size={16} />}
            Đồng bộ ({selectedCodes.size})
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

        {/* Province Grid */}
        {loadingProvinces ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Loader2 size={24} className="spinner" />
          </div>
        ) : filteredProvinces.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>Không tìm thấy tỉnh nào.</p>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 6, maxHeight: 280, overflowY: 'auto', paddingRight: 4,
          }}>
            {filteredProvinces.map(p => {
              const checked = selectedCodes.has(p.code);
              const st = statusMap.get(p.code);
              const rowStatus = st?.status || 'NOT_SYNCED';
              return (
                <label
                  key={p.code}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 12px', borderRadius: 8, cursor: 'pointer',
                    background: checked ? 'rgba(99,102,241,0.08)' : 'transparent',
                    border: '1px solid', borderColor: checked ? 'var(--accent)' : 'var(--border-light)',
                    transition: 'all 0.15s',
                    fontSize: '0.85rem',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelect(p.code)}
                    style={{ accentColor: 'var(--accent)' }}
                  />
                  <span style={{ fontWeight: 500, flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.name}
                  </span>
                  {rowStatus !== 'NOT_SYNCED' && (
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                      background: rowStatus === 'SUCCESS' ? '#10b981'
                        : rowStatus === 'FAILED' ? '#ef4444'
                        : rowStatus === 'RUNNING' ? '#f59e0b'
                        : rowStatus === 'PENDING' ? '#6366f1'
                        : 'var(--text-muted)',
                    }} />
                  )}
                </label>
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
                  <td style={{ padding: '12px', fontWeight: 600 }}>{s.totalElements ?? '---'}</td>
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
        maxWidth="80vw"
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
