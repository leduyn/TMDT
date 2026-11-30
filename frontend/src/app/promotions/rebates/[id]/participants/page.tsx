'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  agencyRebateApi,
  AgencyRebateProgramDTO,
  RebateParticipantSummaryDTO,
  RebateParticipantDetailDTO,
  RebatePaymentMethod,
} from '@/modules/rebate/agencyRebateApi';
import {
  ArrowLeft,
  Search,
  Users,
  TrendingUp,
  Award,
  DollarSign,
  CreditCard,
  CheckCircle,
  Clock,
  Eye,
  FileSpreadsheet,
  AlertCircle,
  X,
  Calendar,
  Layers,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

export default function RebateParticipantsPage() {
  const params = useParams();
  const programId = Number(params?.id);

  const [program, setProgram] = useState<AgencyRebateProgramDTO | null>(null);
  const [participants, setParticipants] = useState<RebateParticipantSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Ledger detail modal state
  const [selectedParticipantId, setSelectedParticipantId] = useState<number | null>(null);
  const [participantDetail, setParticipantDetail] = useState<RebateParticipantDetailDTO | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Payout modal state
  const [payoutParticipant, setPayoutParticipant] = useState<RebateParticipantSummaryDTO | null>(null);
  const [payoutMethod, setPayoutMethod] = useState<RebatePaymentMethod>('DEBT_DEDUCTION');
  const [payoutAmount, setPayoutAmount] = useState<number>(0);
  const [payoutRef, setPayoutRef] = useState<string>('');
  const [payoutNote, setPayoutNote] = useState<string>('');
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!programId) return;
    setLoading(true);
    setError(null);
    try {
      const [prog, parts] = await Promise.all([
        agencyRebateApi.getProgramById(programId),
        agencyRebateApi.getParticipants(programId),
      ]);
      setProgram(prog);
      setParticipants(parts || []);
    } catch (err: any) {
      setError(err.message || 'Không thể tải bảng kê đại lý');
    } finally {
      setLoading(false);
    }
  }, [programId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sync historical orders (DELIVERING / DELIVERED / COMPLETED)
  const handleSyncOrders = async () => {
    if (!programId || syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await agencyRebateApi.syncOrders(programId);
      setSyncMessage(
        `Đã quét ${res.scannedOrders} đơn hàng đang giao/đã giao trong kỳ: ghi nhận mới ${res.syncedOrders} đơn (${res.skippedOrders} đơn đã ghi nhận hoặc không đủ điều kiện).`
      );
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Lỗi khi đồng bộ đơn hàng');
    } finally {
      setSyncing(false);
    }
  };

  // Open Ledger Detail Modal
  const handleOpenLedger = async (participantId: number) => {
    setSelectedParticipantId(participantId);
    setParticipantDetail(null);
    setLoadingDetail(true);
    try {
      const detail = await agencyRebateApi.getParticipantDetail(participantId);
      setParticipantDetail(detail);
    } catch (err: any) {
      alert(err.message || 'Lỗi khi tải chi tiết đơn hàng');
    } finally {
      setLoadingDetail(false);
    }
  };

  // Open Payout Modal
  const handleOpenPayout = (p: RebateParticipantSummaryDTO) => {
    setPayoutParticipant(p);
    setPayoutAmount(p.remainingPayoutAmount > 0 ? p.remainingPayoutAmount : 0);
    setPayoutMethod('DEBT_DEDUCTION');
    setPayoutRef(`CK-${p.programCode}-${p.agencyCode}`);
    setPayoutNote(`Cấn trừ công nợ chiết khấu doanh số chương trình ${p.programName}`);
    setPayoutError(null);
  };

  const handleSubmitPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutParticipant) return;
    if (payoutAmount <= 0) {
      setPayoutError('Số tiền chi trả phải lớn hơn 0');
      return;
    }

    setSubmittingPayout(true);
    setPayoutError(null);
    try {
      await agencyRebateApi.processPayout({
        participantId: payoutParticipant.id,
        amount: payoutAmount,
        paymentMethod: payoutMethod,
        paymentReference: payoutRef,
        note: payoutNote,
      });

      alert('Duyệt chi trả / cấn trừ công nợ thành công!');
      setPayoutParticipant(null);
      await loadData();
    } catch (err: any) {
      setPayoutError(err.message || 'Lỗi khi duyệt cấn trừ công nợ');
    } finally {
      setSubmittingPayout(false);
    }
  };

  const filtered = participants.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch =
      (p.agencyName?.toLowerCase().includes(q) || false) ||
      (p.agencyCode?.toLowerCase().includes(q) || false) ||
      (p.agencyPhone?.toLowerCase().includes(q) || false) ||
      (p.province?.toLowerCase().includes(q) || false);
    const matchStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'TIER_REACHED' ? p.currentTierId != null : p.status === statusFilter);
    return matchSearch && matchStatus;
  });

  const totalEligibleRev = participants.reduce((acc, p) => acc + (p.eligibleRevenue || 0), 0);
  const totalEstReward = participants.reduce((acc, p) => acc + (p.estimatedRebateAmount || 0), 0);
  const totalPaid = participants.reduce((acc, p) => acc + (p.paidAmount || 0), 0);
  const totalRemaining = participants.reduce((acc, p) => acc + (p.remainingPayoutAmount || 0), 0);
  const totalTierReached = participants.filter((p) => p.currentTierId != null).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center space-x-3">
          <Link
            href="/promotions/rebates"
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                {program?.name || 'Bảng kê Chiết khấu & Quyết toán'}
              </h1>
              {program?.code && (
                <span className="px-2.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono text-xs font-semibold">
                  {program.code}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-400 mt-0.5">
              Theo dõi doanh số hợp lệ theo mốc bậc thang và thực hiện cấn trừ công nợ cho Đại lý
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={handleSyncOrders}
            disabled={syncing}
            className="inline-flex items-center px-4 py-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Đang đồng bộ...' : 'Đồng bộ đơn hàng'}
          </button>
          <Link
            href={`/promotions/rebates/${programId}`}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-colors"
          >
            Sửa cấu hình
          </Link>
        </div>
      </div>

      {syncMessage && (
        <div className="p-4 bg-emerald-950/60 border border-emerald-700/50 rounded-2xl flex items-center justify-between text-emerald-300 text-sm">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 shrink-0 text-emerald-400" />
            <span>{syncMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncMessage(null)}
            className="text-emerald-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Program Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-400 font-medium">Đại lý đạt mốc thưởng</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">
            {totalTierReached} <span className="text-xs text-slate-500 font-normal">/ {participants.length}</span>
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-400 font-medium">Tổng doanh số hợp lệ</p>
          <p className="text-xl font-bold text-white mt-1">
            {totalEligibleRev.toLocaleString('vi-VN')} <span className="text-xs text-slate-400 font-normal">đ</span>
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-indigo-400 font-medium">Chiết khấu ước tính</p>
          <p className="text-xl font-bold text-indigo-400 mt-1">
            {totalEstReward.toLocaleString('vi-VN')} <span className="text-xs text-slate-400 font-normal">đ</span>
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-emerald-400 font-medium">Đã cấn trừ / chi trả</p>
          <p className="text-xl font-bold text-emerald-400 mt-1">
            {totalPaid.toLocaleString('vi-VN')} <span className="text-xs text-slate-400 font-normal">đ</span>
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-rose-400 font-medium">Còn lại cần quyết toán</p>
          <p className="text-xl font-bold text-rose-400 mt-1">
            {totalRemaining.toLocaleString('vi-VN')} <span className="text-xs text-slate-400 font-normal">đ</span>
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên, mã đại lý, SĐT, tỉnh..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-amber-500/50"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="TIER_REACHED">Đã đạt mốc</option>
            <option value="IN_PROGRESS">Đang tích lũy</option>
            <option value="FINALIZED">Đã chốt</option>
            <option value="PARTIALLY_PAID">Chi trả một phần</option>
            <option value="PAID">Đã thanh toán xong</option>
          </select>
        </div>
      </div>

      {/* Participants Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent mb-3"></div>
            <p className="text-sm">Đang tải bảng kê đại lý...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center text-rose-400 flex flex-col items-center">
            <AlertCircle className="w-10 h-10 mb-2 opacity-80" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Users className="w-12 h-12 mx-auto text-slate-600 mb-3" />
            <p className="text-base font-medium text-slate-300">Chưa có đại lý nào tham gia</p>
            <p className="text-xs text-slate-500 mt-1">
              Hệ thống sẽ tự động ghi nhận đại lý khi có đơn hàng chuyển sang trạng thái "Đang giao hàng" (DELIVERING).
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase border-b border-slate-800 font-semibold tracking-wider">
                <tr>
                  <th className="px-5 py-4">Đại lý</th>
                  <th className="px-4 py-4 text-right">Doanh số hợp lệ</th>
                  <th className="px-4 py-4 text-center">Đơn hàng</th>
                  <th className="px-4 py-4">Mốc đạt được</th>
                  <th className="px-4 py-4 text-right">Chiết khấu tính</th>
                  <th className="px-4 py-4 text-right">Đã cấn trừ</th>
                  <th className="px-4 py-4 text-right">Còn lại</th>
                  <th className="px-4 py-4 text-center">Trạng thái</th>
                  <th className="px-5 py-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4">
                      <div>
                        <div className="font-semibold text-white">{p.agencyName}</div>
                        <div className="text-xs text-slate-400 flex items-center space-x-2 mt-0.5">
                          <span className="font-mono text-amber-400">{p.agencyCode}</span>
                          {p.province && <span>• {p.province}</span>}
                          {p.rankLevel && (
                            <span className="px-1.5 py-0.2 bg-slate-800 text-slate-300 rounded text-[10px] font-bold">
                              {p.rankLevel}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-right font-medium text-slate-200">
                      {p.eligibleRevenue?.toLocaleString('vi-VN')} đ
                    </td>

                    <td className="px-4 py-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold">
                        {p.orderCount || 0}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      {p.currentTierLabel ? (
                        <div>
                          <span className="text-xs font-semibold text-amber-300">
                            {p.currentTierLabel}
                          </span>
                          <span className="ml-1 text-[11px] text-slate-400">
                            ({p.currentRebateRate}%)
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 italic">Chưa đạt mốc</span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-indigo-400">
                      {p.estimatedRebateAmount?.toLocaleString('vi-VN')} đ
                    </td>

                    <td className="px-4 py-4 text-right text-emerald-400">
                      {p.paidAmount?.toLocaleString('vi-VN')} đ
                    </td>

                    <td className="px-4 py-4 text-right font-bold text-rose-400">
                      {p.remainingPayoutAmount?.toLocaleString('vi-VN')} đ
                    </td>

                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      {p.status === 'PAID' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/70 text-emerald-400 border border-emerald-500/40">
                          Đã thanh toán
                        </span>
                      ) : p.status === 'PARTIALLY_PAID' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-950/70 text-teal-300 border border-teal-500/40">
                          Chi trả 1 phần
                        </span>
                      ) : p.status === 'FINALIZED' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-950/70 text-blue-300 border border-blue-600/40">
                          Đã chốt
                        </span>
                      ) : p.currentTierId != null ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/70 text-amber-300 border border-amber-600/40">
                          Đã đạt mốc
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                          Đang tích lũy
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleOpenLedger(p.id)}
                          title="Xem sổ chi tiết đơn hàng"
                          className="p-2 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/40 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleOpenPayout(p)}
                          title="Cấn trừ công nợ / Chi trả"
                          disabled={p.remainingPayoutAmount <= 0}
                          className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium rounded-lg text-xs shadow-md shadow-emerald-600/20 disabled:opacity-30 disabled:pointer-events-none transition-all"
                        >
                          <CreditCard className="w-3.5 h-3.5 mr-1" />
                          Cấn trừ nợ
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal 1: Chi tiết Sổ Đơn hàng (Ledger Detail Modal) */}
      {selectedParticipantId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                  <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
                  <span>Sổ chi tiết đơn hàng đóng góp doanh số</span>
                </h3>
                {participantDetail?.summary && (
                  <p className="text-xs text-slate-400 mt-1">
                    Đại lý: <span className="font-semibold text-white">{participantDetail.summary.agencyName}</span> ({participantDetail.summary.agencyCode})
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedParticipantId(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {loadingDetail ? (
                <div className="p-8 text-center text-slate-400">
                  <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-indigo-500 border-t-transparent mb-2"></div>
                  <p className="text-xs">Đang tải lịch sử đơn hàng...</p>
                </div>
              ) : !participantDetail?.ledger || participantDetail.ledger.length === 0 ? (
                <p className="text-center text-slate-400 py-8 text-sm">Chưa có giao dịch đơn hàng nào được ghi nhận</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-semibold">
                      <tr>
                        <th className="px-3 py-2.5">Thời gian</th>
                        <th className="px-3 py-2.5">Loại phát sinh</th>
                        <th className="px-3 py-2.5">Mã đơn hàng</th>
                        <th className="px-3 py-2.5 text-right">Tổng đơn</th>
                        <th className="px-3 py-2.5 text-right">DS hợp lệ (SL)</th>
                        <th className="px-3 py-2.5 text-right">Loại trừ</th>
                        <th className="px-3 py-2.5">Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {participantDetail.ledger.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-800/20">
                          <td className="px-3 py-2.5 whitespace-nowrap text-slate-300">
                            {entry.entryDate ? new Date(entry.entryDate).toLocaleString('vi-VN') : '-'}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {entry.transactionType === 'ORDER' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/70 text-emerald-400 border border-emerald-500/30">
                                ĐƠN HÀNG (+)
                              </span>
                            ) : entry.transactionType === 'RETURN' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950/70 text-rose-400 border border-rose-500/30">
                                HỦY / TRẢ (-)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                                {entry.transactionType}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-mono text-white font-medium">
                              {entry.orderCode || `#${entry.orderId}`}
                            </div>
                            {entry.buyerName && (
                              <div className="text-[11px] text-slate-500">{entry.buyerName}</div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-400">
                            {(entry.orderGrossAmount || 0).toLocaleString('vi-VN')} đ
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-bold ${
                              (entry.eligibleAmount || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            <div>
                              {(entry.eligibleAmount || 0) >= 0 ? '+' : ''}
                              {(entry.eligibleAmount || 0).toLocaleString('vi-VN')} đ
                            </div>
                            <div className="text-[10px] font-normal text-slate-400">
                              {entry.eligibleQuantity || 0} SP
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right text-amber-400/90">
                            {(entry.excludedAmount || 0) !== 0
                              ? `${entry.excludedAmount.toLocaleString('vi-VN')} đ`
                              : '-'}
                          </td>
                          <td className="px-3 py-2.5 text-slate-400">
                            {entry.note || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {participantDetail?.payments && participantDetail.payments.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Lịch sử cấn trừ công nợ / chi trả ({participantDetail.payments.length})
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-slate-400 uppercase font-semibold">
                        <tr>
                          <th className="px-3 py-2">Ngày duyệt</th>
                          <th className="px-3 py-2">Hình thức</th>
                          <th className="px-3 py-2">Số chứng từ</th>
                          <th className="px-3 py-2 text-right">Số tiền</th>
                          <th className="px-3 py-2">Người duyệt / Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {participantDetail.payments.map((pay) => (
                          <tr key={pay.id}>
                            <td className="px-3 py-2 text-slate-300 whitespace-nowrap">
                              {pay.approvedAt ? new Date(pay.approvedAt).toLocaleString('vi-VN') : '-'}
                            </td>
                            <td className="px-3 py-2 text-slate-200">{pay.paymentMethod}</td>
                            <td className="px-3 py-2 font-mono text-slate-300">{pay.paymentReference || '-'}</td>
                            <td className="px-3 py-2 text-right font-bold text-emerald-400">
                              {(pay.amount || 0).toLocaleString('vi-VN')} đ
                            </td>
                            <td className="px-3 py-2 text-slate-400">
                              {pay.approvedBy ? `[${pay.approvedBy}] ` : ''}{pay.note || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Duyệt Cấn Trừ Công Nợ & Chi Trả (Payout Modal) */}
      {payoutParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleSubmitPayout}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden space-y-5 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Duyệt chi trả / Cấn trừ công nợ</h3>
                  <p className="text-xs text-slate-400">{payoutParticipant.agencyName} ({payoutParticipant.agencyCode})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPayoutParticipant(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {payoutError && (
              <div className="p-3 bg-rose-950/60 border border-rose-800/60 rounded-xl text-rose-300 text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-rose-400" />
                <span>{payoutError}</span>
              </div>
            )}

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Mức chiết khấu đạt được:</span>
                <span className="font-semibold text-amber-300">{payoutParticipant.currentTierLabel} ({payoutParticipant.currentRebateRate}%)</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Tổng thưởng ước tính:</span>
                <span className="font-semibold text-white">{payoutParticipant.estimatedRebateAmount?.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Đã chi trả trước đó:</span>
                <span className="text-emerald-400 font-semibold">{payoutParticipant.paidAmount?.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between text-xs pt-1 border-t border-slate-800 font-bold">
                <span className="text-rose-400">Số tiền còn được chi trả:</span>
                <span className="text-rose-400 text-sm">{payoutParticipant.remainingPayoutAmount?.toLocaleString('vi-VN')} đ</span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Hình thức thanh toán / chi trả</label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value as RebatePaymentMethod)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="DEBT_DEDUCTION">Cấn trừ trực tiếp vào công nợ đại lý (Khuyên dùng)</option>
                  <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                  <option value="CASH">Tiền mặt</option>
                </select>
                {payoutMethod === 'DEBT_DEDUCTION' && (
                  <p className="text-[11px] text-emerald-400 flex items-center mt-1">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                    Hệ thống sẽ tự động hạch toán giảm trừ nợ vào sổ công nợ của đại lý này.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Số tiền chi trả (VNĐ) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  min={1000}
                  max={payoutParticipant.remainingPayoutAmount}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Mã tham chiếu / Số chứng từ</label>
                <input
                  type="text"
                  value={payoutRef}
                  onChange={(e) => setPayoutRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Ghi chú hạch toán</label>
                <textarea
                  rows={2}
                  value={payoutNote}
                  onChange={(e) => setPayoutNote(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setPayoutParticipant(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submittingPayout || payoutAmount <= 0}
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium rounded-xl text-xs shadow-lg shadow-emerald-600/20 disabled:opacity-50 transition-all"
              >
                <CheckCircle className="w-4 h-4 mr-1.5" />
                {submittingPayout ? 'Đang hạch toán...' : 'Xác nhận cấn trừ nợ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
