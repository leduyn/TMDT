'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  activationIncentiveApi,
  ProgramResponse,
  ProgramSummaryStats,
  ParticipantStats,
} from '@/modules/activationincentive/activationIncentiveApi';
import {
  ArrowLeft,
  Download,
  CheckCircle,
  Search,
  Filter,
  DollarSign,
  Users,
  ShoppingBag,
  TrendingUp,
  Clock,
  Eye,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export default function ProgramStatisticsPage() {
  const params = useParams();
  const programId = Number(params?.id);

  const [program, setProgram] = useState<ProgramResponse | null>(null);
  const [stats, setStats] = useState<ProgramSummaryStats | null>(null);
  const [participants, setParticipants] = useState<ParticipantStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [processingStatus, setProcessingStatus] = useState('');
  const [validityStatus, setValidityStatus] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Selected for Bulk Payout
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [processingPayout, setProcessingPayout] = useState(false);

  const loadData = useCallback(async () => {
    if (!programId) return;
    setLoading(true);
    setError(null);
    try {
      const [prog, summary, pageData] = await Promise.all([
        activationIncentiveApi.getProgramById(programId),
        activationIncentiveApi.getSummaryStats(programId),
        activationIncentiveApi.getParticipants(programId, {
          search: search.trim() || undefined,
          processingStatus: processingStatus || undefined,
          validityStatus: validityStatus || undefined,
          page,
          size: 20,
        }),
      ]);
      setProgram(prog);
      setStats(summary);
      setParticipants(pageData.content || []);
      setTotalPages(pageData.totalPages || 1);
      setTotalElements(pageData.totalElements || 0);
    } catch (err: any) {
      setError(err.message || 'Lỗi tải dữ liệu thống kê');
    } finally {
      setLoading(false);
    }
  }, [programId, search, processingStatus, validityStatus, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Select All Checkbox
  const eligiblePendingList = participants.filter((p) => p.processingStatus === 'PENDING_PAYOUT');
  const allEligibleSelected =
    eligiblePendingList.length > 0 &&
    eligiblePendingList.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allEligibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !eligiblePendingList.some((p) => p.id === id)));
    } else {
      const idsToAdd = eligiblePendingList.map((p) => p.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirmPayout = async () => {
    if (selectedIds.length === 0) return;
    setProcessingPayout(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await activationIncentiveApi.confirmPayout(programId, selectedIds);
      setSuccessMsg(`Đã xác nhận chi thành công cho ${selectedIds.length} đại lý!`);
      setSelectedIds([]);
      setConfirmModalOpen(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi xác nhận chi');
    } finally {
      setProcessingPayout(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await activationIncentiveApi.exportCsv(programId, {
        search: search.trim() || undefined,
        processingStatus: processingStatus || undefined,
        validityStatus: validityStatus || undefined,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `uudai_kichhoat_${program?.code || programId}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Lỗi xuất file');
    }
  };

  const getProcessingBadge = (status: string) => {
    switch (status) {
      case 'ACCUMULATING':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-950/70 text-blue-300 border border-blue-600/30">
            Đang tích lũy
          </span>
        );
      case 'PENDING_PAYOUT':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-950/70 text-amber-300 border border-amber-600/30 animate-pulse">
            Chờ chi
          </span>
        );
      case 'PAID':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
            Đã chi
          </span>
        );
      case 'FAILED':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            Không đạt
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  const selectedTotalAmount = participants
    .filter((p) => selectedIds.includes(p.id))
    .reduce((sum, p) => sum + (p.eligibleReward || 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/promotions/activation/${programId}`}
            className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-bold">
                {program?.code}
              </span>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Thống Kê Kết Quả & Chi Trả Ưu Đãi
              </h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Chương trình: <strong className="text-white">{program?.name}</strong> | Kỳ xét [n] ={' '}
              {program?.evaluationDays} ngày | Đơn tối thiểu [m] = {program?.minOrders} đơn
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Nút Xác nhận chi hàng loạt */}
          <button
            onClick={() => setConfirmModalOpen(true)}
            disabled={selectedIds.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-medium text-xs hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <CheckCircle className="w-4 h-4" />
            Xác nhận chi ({selectedIds.length})
          </button>

          {/* Nút Xuất file */}
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 font-medium text-xs hover:bg-slate-700 transition-all shadow-md active:scale-95"
          >
            <Download className="w-4 h-4 text-indigo-400" />
            Xuất Excel/CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-sm">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Đại lý tham gia</span>
              <Users className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-xl font-bold text-white mt-2">{stats.totalParticipants}</div>
            <div className="text-[11px] text-emerald-400 mt-1">
              Đạt ĐK: <strong>{stats.totalAchieved}</strong> đại lý
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Tổng đơn Tôi bán</span>
              <ShoppingBag className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl font-bold text-white mt-2">{stats.totalOrders} đơn</div>
            <div className="text-[11px] text-slate-400 mt-1">Đóng góp vào chương trình</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Doanh thu tích lũy</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-2">
              {stats.totalAccumulatedRevenue.toLocaleString('vi-VN')} đ
            </div>
            <div className="text-[11px] text-slate-400 mt-1">Đã cộng/trừ công nợ</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Ưu đãi Chờ chi / Đã chi</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl font-bold text-amber-400 mt-2">
              {stats.totalPendingReward.toLocaleString('vi-VN')} đ
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Đã chi: {stats.totalPaidReward.toLocaleString('vi-VN')} đ
            </div>
          </div>
        </div>
      )}

      {/* FILTER CONTROLS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-900/40 p-4 rounded-xl border border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo mã hoặc tên Đại lý..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <select
            value={processingStatus}
            onChange={(e) => setProcessingStatus(e.target.value)}
            className="w-full px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Tất cả trạng thái xử lý</option>
            <option value="ACCUMULATING">Đang tích lũy</option>
            <option value="PENDING_PAYOUT">Chờ chi</option>
            <option value="PAID">Đã chi</option>
            <option value="FAILED">Không đạt</option>
          </select>
        </div>

        <div>
          <select
            value={validityStatus}
            onChange={(e) => setValidityStatus(e.target.value)}
            className="w-full px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Tất cả trạng thái áp dụng</option>
            <option value="ACTIVE">Còn hiệu lực</option>
            <option value="EXPIRED">Hết hiệu lực</option>
          </select>
        </div>

        <div className="flex items-center justify-end text-xs text-slate-400">
          Hiển thị: <strong className="text-white ml-1">{totalElements}</strong> kết quả
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-slate-900/50 backdrop-blur-md rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/60 text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-3 w-8 text-center">
                  <input
                    type="checkbox"
                    checked={allEligibleSelected}
                    onChange={toggleSelectAll}
                    disabled={eligiblePendingList.length === 0}
                    className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                </th>
                <th className="py-3 px-3 font-semibold">STT</th>
                <th className="py-3 px-3 font-semibold">Mã KH</th>
                <th className="py-3 px-3 font-semibold">Tên KH</th>
                <th className="py-3 px-3 font-semibold">Thời gian xét [n] ngày</th>
                <th className="py-3 px-3 font-semibold text-center">Số đơn [m]</th>
                <th className="py-3 px-3 font-semibold text-center">Tỷ lệ</th>
                <th className="py-3 px-3 font-semibold text-right">DT tích lũy</th>
                <th className="py-3 px-3 font-semibold text-right">Ưu đãi tạm tính</th>
                <th className="py-3 px-3 font-semibold text-right">Ưu đãi hưởng</th>
                <th className="py-3 px-3 font-semibold text-center">Hiệu lực</th>
                <th className="py-3 px-3 font-semibold text-center">Trạng thái</th>
                <th className="py-3 px-3 font-semibold text-center">Ngày chi</th>
                <th className="py-3 px-3 font-semibold text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={14} className="py-12 text-center text-slate-500">
                    Đang tải danh sách kết quả...
                  </td>
                </tr>
              ) : participants.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-12 text-center text-slate-500">
                    Không tìm thấy đại lý nào phù hợp điều kiện lọc.
                  </td>
                </tr>
              ) : (
                participants.map((p, idx) => {
                  const isEligiblePending = p.processingStatus === 'PENDING_PAYOUT';
                  const isSelected = selectedIds.includes(p.id);

                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-indigo-950/20' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!isEligiblePending}
                          onChange={() => toggleSelectOne(p.id)}
                          className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4 disabled:opacity-30"
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-400">{page * 20 + idx + 1}</td>
                      <td className="py-3 px-3 font-mono font-medium text-indigo-400">
                        {p.agencyCode}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-white">{p.agencyName}</div>
                        <div className="text-[10px] text-slate-400">{p.agencyProvince || '—'}</div>
                      </td>
                      <td className="py-3 px-3 text-[11px] text-slate-300">
                        <div>{new Date(p.startDate).toLocaleDateString('vi-VN')}</div>
                        <div className="text-slate-400">
                          {new Date(p.endDate).toLocaleDateString('vi-VN')} ({p.evaluationDays} ngày)
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-white">
                        <span
                          className={
                            p.participatingOrders >= p.minOrders
                              ? 'text-emerald-400 font-bold'
                              : 'text-slate-300'
                          }
                        >
                          {p.participatingOrders}
                        </span>{' '}
                        / {p.minOrders}
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-amber-400">
                        {p.rewardRate}%
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-200">
                        {p.accumulatedRevenue.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-3 px-3 text-right text-slate-400">
                        {p.estimatedReward.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-amber-400">
                        {p.eligibleReward.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-3 px-3 text-center">
                        {p.validityStatus === 'ACTIVE' ? (
                          <span className="text-[11px] text-emerald-400 font-medium">Còn HL</span>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-medium">Hết HL</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {getProcessingBadge(p.processingStatus)}
                      </td>
                      <td className="py-3 px-3 text-center text-[11px] text-slate-400">
                        {p.payoutConfirmedAt
                          ? new Date(p.payoutConfirmedAt).toLocaleDateString('vi-VN')
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/dashboard/promotions/activation/${programId}/statistics/${p.id}`}
                          title="Xem sổ phụ đóng góp"
                          className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-800 text-xs">
            <span className="text-slate-400">
              Trang {page + 1} / {totalPages}
            </span>
            <div className="flex gap-1.5">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-40"
              >
                Trước
              </button>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-40"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CONFIRM PAYOUT MODAL */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
              Xác nhận chi ưu đãi
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Bạn đang thực hiện xác nhận chi cho{' '}
              <strong className="text-white">{selectedIds.length}</strong> đại lý đủ điều kiện.
            </p>
            <div className="p-3 bg-slate-800/60 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Số đại lý được chọn:</span>
                <span className="font-semibold text-white">{selectedIds.length}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Tổng số tiền xác nhận chi:</span>
                <span className="font-bold text-amber-400 text-sm">
                  {selectedTotalAmount.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>
            <p className="text-[11px] text-amber-300/80 italic">
              * Lưu ý: Sau khi xác nhận, trạng thái sẽ chuyển thành "Đã chi" và hiệu lực sẽ chuyển
              thành "Hết hiệu lực" theo đúng nghiệp vụ.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
              >
                Đóng lại
              </button>
              <button
                type="button"
                disabled={processingPayout}
                onClick={handleConfirmPayout}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 disabled:opacity-50"
              >
                {processingPayout ? 'Đang xử lý...' : 'Xác nhận chi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
