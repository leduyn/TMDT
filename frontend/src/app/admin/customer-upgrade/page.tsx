'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import { upgradeApi, RetailAgencyDTO } from '@/lib/api';
import PageHeader from '@/components/ui/PageHeader';
import SearchActionHeader from '@/components/ui/SearchActionHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import { CheckCircle, XCircle, Plus, Search, AlertTriangle, ShieldCheck } from 'lucide-react';

interface UpgradeRequest {
  id: number;
  agencyId: number;
  agencyName?: string;
  agencyCode?: string;
  agencyPhone?: string;
  oldType: string;
  newType: string;
  direction?: 'UPGRADE' | 'DOWNGRADE' | string;
  changedByName?: string;
  requestedByName?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  status: string;
  requestReason?: string;
  rejectReason?: string;
  debtSnapshot?: number;
  guaranteeSnapshot?: number;
  currentDebt?: number;
  currentGuaranteeBalance?: number;
  estimatedOffsetAmount?: number;
  remainingDebtAfterOffset?: number;
  createdAt: string;
}

const formatVnd = (val?: number | null) =>
  `${Math.round(val ?? 0).toLocaleString('vi-VN')} đ`;

export default function CustomerUpgradePage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<UpgradeRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'ALL' | 'UPGRADE' | 'DOWNGRADE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // approve/reject modal
  const [modalItem, setModalItem] = useState<UpgradeRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [offsetLoading, setOffsetLoading] = useState(false);

  // direct upgrade modal
  const [showDirectModal, setShowDirectModal] = useState(false);
  const [retailAgencies, setRetailAgencies] = useState<RetailAgencyDTO[]>([]);
  const [agencySearch, setAgencySearch] = useState('');
  const [selectedAgency, setSelectedAgency] = useState<RetailAgencyDTO | null>(null);
  const [directLoading, setDirectLoading] = useState(false);

  // direct downgrade modal
  const [showDowngradeModal, setShowDowngradeModal] = useState(false);
  const [wholesaleAgencies, setWholesaleAgencies] = useState<RetailAgencyDTO[]>([]);
  const [downgradeSearch, setDowngradeSearch] = useState('');
  const [selectedWholesale, setSelectedWholesale] = useState<RetailAgencyDTO | null>(null);
  const [downgradeLoading, setDowngradeLoading] = useState(false);

  const isAdmin = user?.roles?.some(r => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r));

  useEffect(() => { loadRequests(); }, []);

  const loadRequests = async (): Promise<UpgradeRequest[]> => {
    setIsLoading(true);
    try {
      const data = await upgradeApi.getRequests();
      const sorted = (data || []).sort(
        (a: UpgradeRequest, b: UpgradeRequest) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setRequests(sorted);
      return sorted;
    } catch {
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const loadRetailAgencies = async () => {
    try {
      const data = await upgradeApi.getRetailAgencies();
      setRetailAgencies(data || []);
    } catch {}
  };

  const loadWholesaleAgencies = async () => {
    try {
      const data = await upgradeApi.getWholesaleAgencies();
      setWholesaleAgencies(data || []);
    } catch {}
  };

  const handleOffsetGuarantee = async () => {
    if (!modalItem) return;
    setOffsetLoading(true);
    try {
      const res = await upgradeApi.offsetGuaranteeAll(modalItem.agencyId);
      alert(res.message || 'Đã cấn trừ Tiền bảo lãnh vào công nợ.');
      const updatedList = await loadRequests();
      const refreshed = updatedList.find(item => item.id === modalItem.id) || null;
      setModalItem(refreshed);
    } catch (e: any) {
      alert(e?.message || 'Lỗi khi cấn trừ Tiền bảo lãnh');
    } finally {
      setOffsetLoading(false);
    }
  };

  const handleAction = async (approved: boolean) => {
    if (!modalItem) return;
    if (!approved && !rejectReason.trim()) {
      alert('Vui lòng nhập lý do từ chối để thông báo cho đại lý.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await upgradeApi.approveUpgrade(modalItem.id, approved, rejectReason);
      alert(res?.message || (approved ? 'Đã phê duyệt thành công' : 'Đã từ chối yêu cầu'));
      setModalItem(null);
      setRejectReason('');
      await loadRequests();
    } catch (e: any) {
      alert(e?.message || 'Lỗi khi xử lý');
    } finally {
      setActionLoading(false);
    }
  };

  const openDirectModal = async () => {
    setSelectedAgency(null);
    setAgencySearch('');
    setShowDirectModal(true);
    loadRetailAgencies();
  };

  const handleDirectUpgrade = async () => {
    if (!selectedAgency) return;
    setDirectLoading(true);
    try {
      const res = await upgradeApi.directUpgrade(selectedAgency.id);
      alert(res?.message || 'Đã nâng cấp thành công lên khách sỉ');
      setShowDirectModal(false);
      loadRequests();
    } catch (e: any) {
      alert(e?.message || 'Lỗi khi nâng cấp');
    } finally {
      setDirectLoading(false);
    }
  };

  const openDowngradeModal = async () => {
    setSelectedWholesale(null);
    setDowngradeSearch('');
    setShowDowngradeModal(true);
    loadWholesaleAgencies();
  };

  const handleDirectDowngrade = async () => {
    if (!selectedWholesale) return;
    setDowngradeLoading(true);
    try {
      const res = await upgradeApi.directDowngrade(selectedWholesale.id);
      alert(res?.message || 'Đã chuyển về khách lẻ');
      setShowDowngradeModal(false);
      loadRequests();
    } catch (e: any) {
      alert(e?.message || 'Lỗi khi chuyển về bán lẻ');
    } finally {
      setDowngradeLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING': return <Badge label="Chờ duyệt" type="warning" />;
      case 'APPROVED': return <Badge label="Đã duyệt" type="success" />;
      case 'REJECTED': return <Badge label="Từ chối" type="error" />;
      case 'CANCELLED': return <Badge label="Đã hủy" type="info" />;
      default: return <Badge label={status} type="info" />;
    }
  };

  const filtered = requests.filter(r => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      (r.agencyName || '').toLowerCase().includes(q) ||
      (r.agencyCode || '').toLowerCase().includes(q) ||
      (r.agencyPhone || '').toLowerCase().includes(q) ||
      (r.requestedByName || r.changedByName || '').toLowerCase().includes(q);
    const dir = r.direction || (r.newType === 'RETAIL' ? 'DOWNGRADE' : 'UPGRADE');
    const matchDirection = directionFilter === 'ALL' || dir === directionFilter;
    const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchSearch && matchDirection && matchStatus;
  });

  const filteredAgencies = retailAgencies.filter(a =>
    a.name.toLowerCase().includes(agencySearch.toLowerCase()) ||
    a.code.toLowerCase().includes(agencySearch.toLowerCase()) ||
    a.phone?.toLowerCase().includes(agencySearch.toLowerCase())
  );

  const filteredWholesale = wholesaleAgencies.filter(a =>
    a.name.toLowerCase().includes(downgradeSearch.toLowerCase()) ||
    a.code.toLowerCase().includes(downgradeSearch.toLowerCase()) ||
    a.phone?.toLowerCase().includes(downgradeSearch.toLowerCase())
  );

  const columns: Column<UpgradeRequest>[] = [
    {
      header: 'Đại lý', key: 'agencyName', width: '20%',
      render: (r) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold text-white">{r.agencyName || `#${r.agencyId}`}</span>
          <span className="text-[11px] text-[var(--text-secondary)]">
            {r.agencyCode ? `Mã: ${r.agencyCode}` : `#${r.agencyId}`}
            {r.agencyPhone ? ` • ${r.agencyPhone}` : ''}
          </span>
        </div>
      ),
    },
    {
      header: 'Chiều chuyển đổi', key: 'newType', align: 'center', width: '16%',
      render: (r) => {
        const isDown = r.newType === 'RETAIL';
        return (
          <div className="flex items-center gap-1 justify-center text-xs">
            <Badge label={r.oldType === 'WHOLESALE' ? 'Sỉ' : 'Lẻ'} type="info" />
            <span className="text-[var(--text-muted)]">→</span>
            <Badge label={isDown ? 'Khách lẻ' : 'Khách sỉ'} type={isDown ? 'warning' : 'success'} />
          </div>
        );
      },
    },
    {
      header: 'Lý do / Cảnh báo nợ', key: 'requestReason', width: '24%',
      render: (r) => {
        const isPendingDown = r.status === 'PENDING' && r.newType === 'RETAIL';
        const remDebt = r.remainingDebtAfterOffset ?? 0;
        return (
          <div className="flex flex-col gap-1 text-xs">
            {r.requestReason && (
              <span className="text-[var(--text-primary)] line-clamp-2">{r.requestReason}</span>
            )}
            {r.status === 'REJECTED' && r.rejectReason && (
              <span className="text-rose-400">Từ chối: {r.rejectReason}</span>
            )}
            {isPendingDown && remDebt > 0 && (
              <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                <AlertTriangle size={12} /> Còn nợ sau TBL: {formatVnd(remDebt)}
              </span>
            )}
            {isPendingDown && remDebt <= 0 && (r.currentDebt ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <ShieldCheck size={12} /> TBL đủ cấn trừ {formatVnd(r.currentDebt)}
              </span>
            )}
            {!r.requestReason && !r.rejectReason && !isPendingDown && (
              <span className="text-[var(--text-muted)]">—</span>
            )}
          </div>
        );
      },
    },
    {
      header: 'Trạng thái', key: 'status', align: 'center', width: '11%',
      render: (r) => getStatusBadge(r.status),
    },
    {
      header: 'Thời gian', key: 'createdAt', width: '15%',
      render: (r) => (
        <div className="flex flex-col text-xs text-[var(--text-secondary)]">
          <span>{new Date(r.createdAt).toLocaleString('vi-VN')}</span>
          {r.reviewedByName && (
            <span className="text-[10px] text-[var(--text-muted)]">Duyệt: {r.reviewedByName}</span>
          )}
        </div>
      ),
    },
    {
      header: 'Thao tác', key: 'actions', align: 'right', width: '14%',
      render: (r) => (
        <div className="flex justify-end gap-2">
          {r.status === 'PENDING' ? (
            <button
              className="btn-outline px-3 py-1.5 text-xs text-green-400 border-green-500/30 flex items-center gap-1"
              style={{ borderRadius: 8 }}
              onClick={() => {
                setRejectReason('');
                setModalItem(r);
              }}
            >
              <CheckCircle size={14} /> Xét duyệt
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  if (!isAdmin) {
    return (
      <>
        <Navbar />
        <div className="flex items-center justify-center min-h-[80vh] text-[var(--text-secondary)] text-sm">
          Bạn không có quyền truy cập module này.
        </div>
      </>
    );
  }

  const modalIsDowngrade = modalItem?.newType === 'RETAIL';
  const modalCurrentDebt = modalItem?.currentDebt ?? 0;
  const modalGuarantee = modalItem?.currentGuaranteeBalance ?? 0;
  const modalEstOffset = modalItem?.estimatedOffsetAmount ?? 0;
  const modalRemAfterOffset = modalItem?.remainingDebtAfterOffset ?? 0;
  const approveBlockedByDebt = Boolean(modalIsDowngrade && modalRemAfterOffset > 0.01);

  return (
    <>
      <Navbar />
      <main className="main-content bg-grid">
        <PageHeader
          title="Chuyển đổi Khách lẻ ↔ Khách sỉ"
          subtitle="Xét duyệt 2 chiều yêu cầu nâng cấp Khách sỉ và chuyển về Khách lẻ (tự động cấn trừ Tiền bảo lãnh trước khi xác nhận)"
          icon="ArrowUpDown"
        />

        <SearchActionHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Tìm kiếm theo tên, mã hoặc SĐT đại lý..."
          actions={
            <div className="flex gap-2">
              <button className="btn-outline" onClick={openDowngradeModal}>
                <XCircle size={16} /> Chuyển về Khách lẻ
              </button>
              <button className="btn-primary" onClick={openDirectModal}>
                <Plus size={16} /> Nâng cấp Khách sỉ
              </button>
            </div>
          }
        />

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex gap-2">
            {([
              { id: 'ALL', label: 'Tất cả chiều' },
              { id: 'UPGRADE', label: 'Lên Khách sỉ (Lẻ → Sỉ)' },
              { id: 'DOWNGRADE', label: 'Về Khách lẻ (Sỉ → Lẻ)' },
            ] as const).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDirectionFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  directionFilter === tab.id
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-[var(--bg-secondary)] border-[var(--border)] text-[var(--text-secondary)] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)]"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Từ chối</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>

        <DataTable
          data={filtered}
          columns={columns}
          loading={isLoading}
          emptyMessage={searchQuery ? 'Không tìm thấy yêu cầu nào' : 'Chưa có yêu cầu nào'}
        />
      </main>

      {/* Approve / Reject modal */}
      {modalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setModalItem(null)}
        >
          <div className="glass-card w-full max-w-lg p-6 rounded-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white">
              {modalIsDowngrade ? 'Xét duyệt chuyển về Khách lẻ' : 'Xét duyệt nâng cấp Khách sỉ'}
            </h3>

            <div className="text-sm text-[var(--text-secondary)] space-y-1">
              <div>
                Đại lý: <strong className="text-white">{modalItem.agencyName || `#${modalItem.agencyId}`}</strong>
                {modalItem.agencyCode ? ` (${modalItem.agencyCode})` : ''}
              </div>
              <div className="flex items-center gap-2">
                <span>Chuyển đổi:</span>
                <Badge label={modalItem.oldType} type="info" />
                <span>→</span>
                <Badge label={modalItem.newType} type={modalIsDowngrade ? 'warning' : 'success'} />
              </div>
              {modalItem.requestReason && (
                <div className="p-2.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-xs text-[var(--text-primary)] mt-2">
                  <span className="text-[var(--text-secondary)] font-semibold">Lý do đại lý: </span>
                  {modalItem.requestReason}
                </div>
              )}
            </div>

            {/* Financial & TBL Offset panel for WHOLESALE -> RETAIL */}
            {modalIsDowngrade && (
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
                <div className="font-bold text-amber-300 uppercase tracking-wide text-[11px]">
                  Đối chiếu Công nợ & Tiền bảo lãnh (TBL)
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tổng công nợ hiện tại:</span>
                  <span className={modalCurrentDebt > 0 ? 'font-bold text-rose-400' : 'font-bold text-emerald-400'}>
                    {formatVnd(modalCurrentDebt)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Số dư Tiền bảo lãnh (TBL):</span>
                  <span className="font-bold text-sky-400">{formatVnd(modalGuarantee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Có thể cấn trừ từ TBL:</span>
                  <span className="font-bold text-emerald-400">-{formatVnd(modalEstOffset)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-800 font-bold text-sm">
                  <span className="text-slate-200">Dư nợ còn lại sau cấn trừ TBL:</span>
                  <span className={modalRemAfterOffset > 0.01 ? 'text-rose-400' : 'text-emerald-400'}>
                    {formatVnd(modalRemAfterOffset)}
                  </span>
                </div>

                {modalCurrentDebt > 0 && modalGuarantee > 0 && (
                  <button
                    type="button"
                    disabled={offsetLoading}
                    onClick={handleOffsetGuarantee}
                    className="w-full mt-2 py-2 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 font-semibold text-xs transition-colors"
                  >
                    {offsetLoading ? 'Đang cấn trừ TBL...' : 'Cấn trừ Tiền bảo lãnh vào nợ ngay'}
                  </button>
                )}

                {approveBlockedByDebt ? (
                  <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-700/50 text-rose-300 flex items-start gap-2 mt-2">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                    <span>
                      <strong>Không thể xác nhận duyệt:</strong> Sau khi dùng hết Tiền bảo lãnh, đại lý vẫn còn dư nợ{' '}
                      <strong>{formatVnd(modalRemAfterOffset)}</strong>. Admin chỉ được xác nhận khi đã cấn trừ / tất toán hết công nợ về 0 đ.
                    </span>
                  </div>
                ) : modalCurrentDebt > 0 ? (
                  <div className="p-2.5 rounded-lg bg-emerald-950/50 border border-emerald-700/40 text-emerald-300 flex items-start gap-2 mt-2">
                    <ShieldCheck size={16} className="shrink-0 mt-0.5 text-emerald-400" />
                    <span>
                      Khi bấm <strong>Phê duyệt</strong>, hệ thống sẽ tự động cấn trừ <strong>{formatVnd(modalCurrentDebt)}</strong> từ Tiền bảo lãnh để tất toán 100% nợ và chuyển tài khoản về Khách lẻ.
                    </span>
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-emerald-950/40 text-emerald-300">
                    ✓ Đại lý hiện không có công nợ. Đủ điều kiện phê duyệt chuyển về Khách lẻ.
                  </div>
                )}
              </div>
            )}

            <textarea
              className="w-full border border-[var(--border)] rounded-lg p-3 bg-[var(--bg-primary)] text-[var(--text-primary)] text-sm resize-none"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Lý do từ chối (bắt buộc nếu bấm Từ chối)..."
            />

            <div className="flex justify-end gap-3">
              <button className="btn-outline" onClick={() => setModalItem(null)}>Đóng</button>
              <button
                className="btn-outline text-red-400 border-red-500/30"
                disabled={actionLoading}
                onClick={() => handleAction(false)}
              >
                <XCircle size={16} /> {actionLoading ? 'Đang xử lý...' : 'Từ chối'}
              </button>
              <button
                className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
                disabled={actionLoading || approveBlockedByDebt}
                onClick={() => handleAction(true)}
                title={approveBlockedByDebt ? 'Cần cấn trừ / tất toán hết công nợ trước khi phê duyệt' : undefined}
              >
                <CheckCircle size={16} /> {actionLoading ? 'Đang xử lý...' : 'Phê duyệt'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct upgrade modal */}
      {showDirectModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => { setShowDirectModal(false); setSelectedAgency(null); }}
        >
          <div className="glass-card w-full max-w-lg p-6 rounded-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-2">Nâng cấp trực tiếp lên Khách sỉ</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">Chọn đại lý Bán lẻ để nâng cấp lên Bán sỉ</p>

            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                className="w-full border border-[var(--border)] rounded-lg py-2.5 pl-9 pr-3 bg-[var(--bg-primary)] text-[var(--text-primary)] text-sm"
                placeholder="Tìm đại lý..."
                value={agencySearch}
                onChange={(e) => { setAgencySearch(e.target.value); setSelectedAgency(null); }}
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 mb-4">
              {filteredAgencies.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)] text-center py-4">Không tìm thấy đại lý</p>
              ) : filteredAgencies.map(a => (
                <button
                  key={a.id}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    selectedAgency?.id === a.id
                      ? 'bg-[var(--accent)]/20 border border-[var(--accent)]/40 text-white'
                      : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-transparent'
                  }`}
                  onClick={() => setSelectedAgency(a)}
                >
                  <div className="font-semibold">{a.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">Mã: {a.code} | {a.phone}</div>
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-3">
              <button className="btn-outline" onClick={() => { setShowDirectModal(false); setSelectedAgency(null); }}>Hủy</button>
              <button className="btn-primary" disabled={!selectedAgency || directLoading} onClick={handleDirectUpgrade}>
                {directLoading ? 'Đang xử lý...' : 'Xác nhận nâng cấp'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct downgrade modal */}
      {showDowngradeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => { setShowDowngradeModal(false); setSelectedWholesale(null); }}
        >
          <div className="glass-card w-full max-w-lg p-6 rounded-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-2">Chuyển trực tiếp về Khách lẻ</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              Chọn đại lý Bán sỉ để chuyển về Bán lẻ (hệ thống tự động cấn trừ Tiền bảo lãnh và chỉ cho phép chuyển khi hết công nợ).
            </p>

            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                className="w-full border border-[var(--border)] rounded-lg py-2.5 pl-9 pr-3 bg-[var(--bg-primary)] text-[var(--text-primary)] text-sm"
                placeholder="Tìm đại lý..."
                value={downgradeSearch}
                onChange={(e) => { setDowngradeSearch(e.target.value); setSelectedWholesale(null); }}
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 mb-4">
              {filteredWholesale.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)] text-center py-4">Không tìm thấy đại lý</p>
              ) : filteredWholesale.map(a => (
                <button
                  key={a.id}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    selectedWholesale?.id === a.id
                      ? 'bg-[var(--accent)]/20 border border-[var(--accent)]/40 text-white'
                      : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-transparent'
                  }`}
                  onClick={() => setSelectedWholesale(a)}
                >
                  <div className="font-semibold">{a.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">Mã: {a.code} | {a.phone}</div>
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-3">
              <button className="btn-outline" onClick={() => { setShowDowngradeModal(false); setSelectedWholesale(null); }}>Hủy</button>
              <button className="btn-primary" disabled={!selectedWholesale || downgradeLoading} onClick={handleDirectDowngrade}>
                {downgradeLoading ? 'Đang xử lý...' : 'Xác nhận chuyển về Khách lẻ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
