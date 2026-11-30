'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  agencyRebateApi,
  RebateParticipantSummaryDTO,
  RebateParticipantDetailDTO,
} from '@/modules/rebate/agencyRebateApi';
import {
  TrendingUp,
  Award,
  DollarSign,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  AlertCircle,
  Eye,
  X,
  CreditCard,
  Layers,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export default function AgencyMyRebatesPage() {
  const [myRebates, setMyRebates] = useState<RebateParticipantSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ledger detail modal
  const [selectedParticipantId, setSelectedParticipantId] = useState<number | null>(null);
  const [detail, setDetail] = useState<RebateParticipantDetailDTO | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await agencyRebateApi.getMyRebates();
      setMyRebates(data || []);
    } catch (err: any) {
      setError(err.message || 'Không thể tải thông tin chiết khấu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenLedger = async (participantId: number) => {
    setSelectedParticipantId(participantId);
    setDetail(null);
    setLoadingDetail(true);
    try {
      const res = await agencyRebateApi.getMyRebateLedger(participantId);
      setDetail(res);
    } catch (err: any) {
      alert(err.message || 'Lỗi khi tải sổ chi tiết đơn hàng');
    } finally {
      setLoadingDetail(false);
    }
  };

  const totalEstimated = myRebates.reduce((acc, r) => acc + (r.estimatedRebateAmount || 0), 0);
  const totalPaid = myRebates.reduce((acc, r) => acc + (r.paidAmount || 0), 0);
  const totalRemaining = myRebates.reduce((acc, r) => acc + (r.remainingPayoutAmount || 0), 0);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-tr from-amber-500/20 to-orange-500/20 rounded-xl border border-amber-500/30 text-amber-400">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Chiết khấu Doanh số của tôi</h1>
            <p className="text-sm text-slate-400">
              Theo dõi tiến độ đạt mốc chiết khấu theo doanh số đơn hàng và lịch sử cấn trừ công nợ
            </p>
          </div>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-400">Tổng thưởng ước tính</p>
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-indigo-400 mt-2">
            {totalEstimated.toLocaleString('vi-VN')} <span className="text-sm font-normal text-slate-400">đ</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Dựa trên doanh số đơn hàng đã ghi nhận công nợ</p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-400">Đã cấn trừ công nợ</p>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">
            {totalPaid.toLocaleString('vi-VN')} <span className="text-sm font-normal text-slate-400">đ</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Đã được giảm trừ trực tiếp vào sổ nợ</p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-400">Thưởng còn chờ quyết toán</p>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-2">
            {totalRemaining.toLocaleString('vi-VN')} <span className="text-sm font-normal text-slate-400">đ</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Sẽ được cấn trừ vào kỳ thanh toán tiếp theo</p>
        </div>
      </div>

      {/* Program Cards / List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-slate-400 bg-slate-900/60 border border-slate-800 rounded-2xl">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent mb-3"></div>
            <p className="text-sm">Đang tải dữ liệu chiết khấu của bạn...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-400 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col items-center">
            <AlertCircle className="w-8 h-8 mb-2 opacity-80" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : myRebates.length === 0 ? (
          <div className="p-12 text-center text-slate-400 bg-slate-900/60 border border-slate-800 rounded-2xl">
            <Layers className="w-12 h-12 mx-auto text-slate-600 mb-3" />
            <p className="text-base font-medium text-slate-300">Bạn chưa tham gia chương trình chiết khấu nào</p>
            <p className="text-xs text-slate-500 mt-1">
              Doanh số các đơn hàng đủ điều kiện sẽ tự động tích lũy khi đơn chuyển sang trạng thái Đang giao hàng.
            </p>
          </div>
        ) : (
          myRebates.map((item) => (
            <div
              key={item.id}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4 hover:border-slate-700 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono text-xs font-semibold">
                      {item.programCode}
                    </span>
                    <h3 className="text-lg font-bold text-white">{item.programName}</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Cập nhật gần nhất: {new Date(item.updatedAt || Date.now()).toLocaleString('vi-VN')}
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleOpenLedger(item.id)}
                    className="inline-flex items-center px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-4 h-4 mr-1.5 text-indigo-400" />
                    Xem chi tiết đơn hàng ({item.orderCount || 0})
                  </button>
                </div>
              </div>

              {/* Progress & Tier Information */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-850">
                  <span className="text-xs text-slate-400">Doanh số hợp lệ tích lũy</span>
                  <p className="text-lg font-bold text-white mt-1">
                    {item.eligibleRevenue?.toLocaleString('vi-VN')} đ
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Từ {item.orderCount || 0} đơn hàng</p>
                </div>

                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-850">
                  <span className="text-xs text-slate-400">Mốc chiết khấu đạt được</span>
                  <div className="mt-1">
                    {item.currentTierLabel ? (
                      <span className="text-base font-bold text-amber-300">
                        {item.currentTierLabel} ({item.currentRebateRate}%)
                      </span>
                    ) : (
                      <span className="text-sm text-slate-500 italic">Chưa đạt mốc</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Tỷ lệ chiết khấu: {item.currentRebateRate || 0}%</p>
                </div>

                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-850">
                  <span className="text-xs text-slate-400">Tiền thưởng ước tính</span>
                  <p className="text-lg font-bold text-indigo-400 mt-1">
                    {item.estimatedRebateAmount?.toLocaleString('vi-VN')} đ
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Tính theo mốc bậc thang</p>
                </div>

                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-850">
                  <span className="text-xs text-slate-400">Đã cấn trừ công nợ</span>
                  <p className="text-lg font-bold text-emerald-400 mt-1">
                    {item.paidAmount?.toLocaleString('vi-VN')} đ
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Còn lại: {item.remainingPayoutAmount?.toLocaleString('vi-VN')} đ
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: Xem sổ chi tiết đơn hàng */}
      {selectedParticipantId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                  <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
                  <span>Sổ chi tiết đơn hàng tích lũy</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Chỉ các sản phẩm được hưởng hoa hồng trên các đơn hàng đã ghi nhận công nợ mới được tính.
                </p>
              </div>
              <button
                onClick={() => setSelectedParticipantId(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {loadingDetail ? (
                <div className="p-8 text-center text-slate-400">
                  <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-indigo-500 border-t-transparent mb-2"></div>
                  <p className="text-xs">Đang tải lịch sử...</p>
                </div>
              ) : !detail?.ledger || detail.ledger.length === 0 ? (
                <p className="text-center text-slate-400 py-8 text-sm">Chưa có đơn hàng nào được ghi nhận</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-semibold">
                      <tr>
                        <th className="px-3 py-2.5">Thời gian</th>
                        <th className="px-3 py-2.5">Loại</th>
                        <th className="px-3 py-2.5">Mã đơn hàng</th>
                        <th className="px-3 py-2.5 text-right">Tổng đơn</th>
                        <th className="px-3 py-2.5 text-right">Doanh số hợp lệ</th>
                        <th className="px-3 py-2.5 text-right">Loại trừ</th>
                        <th className="px-3 py-2.5">Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {detail.ledger.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-800/20">
                          <td className="px-3 py-2.5 whitespace-nowrap text-slate-300">
                            {entry.entryDate ? new Date(entry.entryDate).toLocaleString('vi-VN') : '-'}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {entry.transactionType === 'ORDER' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/70 text-emerald-400 border border-emerald-500/30">
                                ĐƠN HÀNG (+)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950/70 text-rose-400 border border-rose-500/30">
                                {entry.transactionType} (-)
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-white font-medium">
                            {entry.orderCode || `#${entry.orderId}`}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-400">
                            {(entry.orderGrossAmount || 0).toLocaleString('vi-VN')} đ
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-bold ${
                              (entry.eligibleAmount || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {(entry.eligibleAmount || 0) >= 0 ? '+' : ''}
                            {(entry.eligibleAmount || 0).toLocaleString('vi-VN')} đ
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
