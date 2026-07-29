'use client';

import { useState, useEffect, useCallback } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import { addressApi, SyncStatusDTO, SyncHistoryDTO } from '@/modules/address/addressApi';
import AddressConvertTool from '@/modules/address/AddressConvertTool';
import AddressMappingTool from '@/modules/address/AddressMappingTool';
import ProvinceMappingTool from '@/modules/address/ProvinceMappingTool';
import WardMappingTool from '@/modules/address/WardMappingTool';
import OsmSyncTool from '@/modules/address/OsmSyncTool';
import PageHeader from '@/components/ui/PageHeader';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import { RefreshCw, History, ArrowLeftRight, Map, Building2, Layers, Globe, Loader2, CheckCircle, XCircle, Clock } from 'lucide-react';

type Tab = 'sync' | 'convert' | 'map' | 'province-map' | 'ward-map' | 'osm';

export default function AdminAddressPage() {
  const [activeTab, setActiveTab] = useState<Tab>('sync');
  const [syncStatus, setSyncStatus] = useState<SyncStatusDTO | null>(null);
  const [syncHistory, setSyncHistory] = useState<SyncHistoryDTO[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [triggerMsg, setTriggerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const data = await addressApi.getSyncStatus();
      setSyncStatus(data);
    } catch {
      // ignore
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await addressApi.getSyncHistory();
      setSyncHistory(data || []);
    } catch {
      // ignore
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchHistory();
  }, [fetchStatus, fetchHistory]);

  // Auto-poll status while syncing
  useEffect(() => {
    if (syncStatus?.running) {
      const interval = setInterval(() => {
        fetchStatus();
        fetchHistory();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [syncStatus?.running, fetchStatus, fetchHistory]);

  const handleTriggerSync = async () => {
    setTriggering(true);
    setTriggerMsg(null);
    try {
      const res = await addressApi.triggerSync();
      setTriggerMsg({ type: 'success', text: res.message || 'Đã kích hoạt đồng bộ' });
      fetchStatus();
      setTimeout(() => fetchHistory(), 1000);
    } catch (err: any) {
      setTriggerMsg({ type: 'error', text: err.message || 'Lỗi khi kích hoạt đồng bộ' });
    } finally {
      setTriggering(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '---';
    return new Date(dateStr).toLocaleString('vi-VN');
  };

  const syncStatusBadge = () => {
    if (!syncStatus) return <Badge label="Chưa có dữ liệu" type="info" />;
    if (syncStatus.running) return <Badge label="Đang đồng bộ..." type="warning" />;
    if (syncStatus.status === 'SUCCESS') return <Badge label="Hoàn thành" type="success" />;
    if (syncStatus.status === 'FAILED') return <Badge label="Thất bại" type="error" />;
    return <Badge label={syncStatus.status || 'Không xác định'} type="info" />;
  };

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader
          title="Quản lý Địa chỉ"
          subtitle="Đồng bộ dữ liệu hành chính và chuyển đổi địa chỉ"
          icon="MapPin"
        />

        <div style={{ display: 'flex', gap: 8, margin: '0 24px 32px', padding: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 16, width: 'fit-content' }}>
          <button
            onClick={() => setActiveTab('sync')}
            style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: activeTab === 'sync' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'sync' ? 'white' : 'var(--text-muted)',
              fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.3s',
            }}
          >
            <RefreshCw size={18} /> Đồng bộ
          </button>
          <button
            onClick={() => setActiveTab('convert')}
            style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: activeTab === 'convert' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'convert' ? 'white' : 'var(--text-muted)',
              fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.3s',
            }}
          >
            <ArrowLeftRight size={18} /> Chuyển đổi
          </button>
          <button
            onClick={() => setActiveTab('map')}
            style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: activeTab === 'map' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'map' ? 'white' : 'var(--text-muted)',
              fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.3s',
            }}
          >
            <Map size={18} /> Map phường
          </button>
          <button
            onClick={() => setActiveTab('province-map')}
            style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: activeTab === 'province-map' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'province-map' ? 'white' : 'var(--text-muted)',
              fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.3s',
            }}
          >
            <Building2 size={18} /> Map tỉnh
          </button>
          <button
            onClick={() => setActiveTab('ward-map')}
            style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: activeTab === 'ward-map' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'ward-map' ? 'white' : 'var(--text-muted)',
              fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.3s',
            }}
          >
            <Layers size={18} /> DS mapping phường
          </button>
          <button
            onClick={() => setActiveTab('osm')}
            style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: activeTab === 'osm' ? 'var(--accent)' : 'transparent',
              color: activeTab === 'osm' ? 'white' : 'var(--text-muted)',
              fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.3s',
            }}
          >
            <Globe size={18} /> OSM Sync
          </button>
        </div>

        {activeTab === 'sync' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: '0 24px' }}>
            <GlassCard style={{ padding: 32 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                <div>
                  <h3 style={{ margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <RefreshCw size={20} style={{ color: 'var(--accent)' }} /> Trạng thái đồng bộ
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
                    Đồng bộ dữ liệu hành chính từ API tỉnh/thành phố
                  </p>
                </div>
                <button
                  onClick={handleTriggerSync}
                  className="btn-primary"
                  disabled={triggering || syncStatus?.running}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px' }}
                >
                  {triggering ? <Loader2 size={16} className="spinner" /> : <RefreshCw size={16} />}
                  {syncStatus?.running ? 'Đang chạy...' : 'Kích hoạt đồng bộ'}
                </button>
              </div>

              {triggerMsg && (
                <div style={{
                  padding: '10px 16px', borderRadius: 8, marginBottom: 20, fontSize: '0.9rem',
                  background: triggerMsg.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  color: triggerMsg.type === 'success' ? '#10b981' : '#ef4444',
                  display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  {triggerMsg.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                  {triggerMsg.text}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24 }}>
                <div style={{ padding: 20, borderRadius: 12, background: 'rgba(255,255,255,0.03)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 6 }}>Trạng thái</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                    {loadingStatus ? <Loader2 size={18} className="spinner" /> : syncStatusBadge()}
                  </div>
                </div>
                <div style={{ padding: 20, borderRadius: 12, background: 'rgba(255,255,255,0.03)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 6 }}>Chi tiết</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                    {syncStatus?.status || '---'}
                  </div>
                </div>
                <div style={{ padding: 20, borderRadius: 12, background: 'rgba(255,255,255,0.03)' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 6 }}>Tổng bản ghi</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)' }}>
                    {syncStatus?.totalRecords ?? '---'}
                  </div>
                </div>
              </div>
            </GlassCard>

            <GlassCard style={{ padding: 32 }}>
              <h3 style={{ margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <History size={20} style={{ color: 'var(--accent)' }} /> Lịch sử đồng bộ
              </h3>

              {loadingHistory ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
                  <Loader2 size={24} className="spinner" />
                </div>
              ) : syncHistory.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>Chưa có lịch sử đồng bộ</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>ID</th>
                        <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Thời gian bắt đầu</th>
                        <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Hoàn thành</th>
                        <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Trạng thái</th>
                        <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Số bản ghi</th>
                        <th style={{ padding: '10px 8px', color: 'var(--text-muted)', fontWeight: 600 }}>Lỗi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {syncHistory.map(h => (
                        <tr key={h.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                          <td style={{ padding: '12px 8px', fontWeight: 500 }}>{h.id}</td>
                          <td style={{ padding: '12px 8px' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                              {formatDate(h.startedAt)}
                            </span>
                          </td>
                          <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>{formatDate(h.completedAt)}</td>
                          <td style={{ padding: '12px 8px' }}>
                            <Badge
                              label={h.status === 'SUCCESS' ? 'Thành công' : h.status === 'FAILED' ? 'Thất bại' : h.status === 'RUNNING' ? 'Đang chạy' : h.status || '---'}
                              type={h.status === 'SUCCESS' ? 'success' : h.status === 'FAILED' ? 'error' : h.status === 'RUNNING' ? 'warning' : 'info'}
                            />
                          </td>
                          <td style={{ padding: '12px 8px', fontWeight: 600 }}>{h.totalRecords}</td>
                          <td style={{ padding: '12px 8px', color: '#ef4444', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {h.errorMessage || '---'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </GlassCard>
          </div>
        ) : activeTab === 'convert' ? (
          <div style={{ padding: '0 24px' }}>
            <GlassCard style={{ padding: 32 }}>
              <h3 style={{ margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <ArrowLeftRight size={20} style={{ color: 'var(--accent)' }} /> Chuyển đổi địa chỉ
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 24 }}>
                Chuyển đổi giữa tên hành chính cũ và mới (VD: TP. HCM → Thành phố Hồ Chí Minh)
              </p>
              <AddressConvertTool />
            </GlassCard>
          </div>
        ) : (
          <div style={{ padding: '0 24px' }}>
            <GlassCard style={{ padding: 32 }}>
              <h3 style={{ margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Map size={20} style={{ color: 'var(--accent)' }} /> Map phường cũ → phường mới
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 24 }}>
                Chọn phường cũ và map với phường mới tương ứng. Dùng nút gợi ý để tìm phường mới nhanh hơn.
              </p>
              <AddressMappingTool />
            </GlassCard>
          </div>
        )}
        {activeTab === 'province-map' && (
          <div style={{ padding: '0 24px' }}>
            <GlassCard style={{ padding: 32 }}>
              <h3 style={{ margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Building2 size={20} style={{ color: 'var(--accent)' }} /> Map tỉnh cũ → tỉnh mới
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 24 }}>
                Quản lý mapping giữa tỉnh cũ (Legacy, 63 tỉnh) và tỉnh mới (Current, 34 tỉnh).
                Mapping tự động được tạo khi đồng bộ nếu mã tỉnh trùng khớp.
              </p>
              <ProvinceMappingTool />
            </GlassCard>
          </div>
        )}
        {activeTab === 'ward-map' && (
          <div style={{ padding: '0 24px' }}>
            <GlassCard style={{ padding: 32 }}>
              <h3 style={{ margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Layers size={20} style={{ color: 'var(--accent)' }} /> Danh sách mapping phường
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 24 }}>
                Xem và quản lý mapping giữa phường cũ (Legacy) và phường mới (Current).
              </p>
              <WardMappingTool />
            </GlassCard>
          </div>
        )}
        {activeTab === 'osm' && (
          <div style={{ padding: '0 24px' }}>
            <OsmSyncTool />
          </div>
        )}
      </Main>
    </>
  );
}
