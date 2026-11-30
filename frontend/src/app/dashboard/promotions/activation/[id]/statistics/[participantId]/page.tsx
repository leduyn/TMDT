'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  activationIncentiveApi,
  ParticipantDetail,
} from '@/modules/activationincentive/activationIncentiveApi';
import {
  ArrowLeft,
  Calendar,
  Building,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  FileText,
  User,
  AlertCircle,
} from 'lucide-react';

export default function ParticipantDetailPage() {
  const params = useParams();
  const programId = Number(params?.id);
  const participantId = Number(params?.participantId);

  const [detail, setDetail] = useState<ParticipantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!programId || !participantId) return;
    setLoading(true);
    activationIncentiveApi
      .getParticipantDetail(programId, participantId)
      .then((data) => setDetail(data))
      .catch((err) => setError(err.message || 'Lỗi tải chi tiết tiến trình đại lý'))
      .finally(() => setLoading(false));
  }, [programId, participantId]);

  if (loading) {
    return <div className="p-12 text-center text-slate-500">Đang tải chi tiết sổ phụ...</div>;
  }

  if (error || !detail) {
    return (
      <div className="p-12 text-center text-rose-400">
        {error || 'Không tìm thấy dữ liệu đại lý'}
      </div>
    );
  }

  const { participant, ledgerEntries } = detail;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* HEADER */}
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/promotions/activation/${programId}/statistics`}
          className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Sổ Phụ Ghi Nhận Doanh Thu: <span className="text-indigo-400">[{participant.agencyCode}] {participant.agencyName}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Chi tiết các đơn hàng Tôi bán và biến động công nợ trong khoảng thời gian xét [n] = {participant.evaluationDays} ngày
          </p>
        </div>
      </div>

      {/* CUSTOMER SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Khoảng thời gian xét</div>
          <div className="text-sm font-semibold text-white mt-1">
            {new Date(participant.startDate).toLocaleDateString('vi-VN')} –{' '}
            {new Date(participant.endDate).toLocaleDateString('vi-VN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Thời lượng: <strong>{participant.evaluationDays} ngày</strong>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Số đơn tham gia [m]</div>
          <div className="text-xl font-bold text-white mt-1">
            <span
              className={
                participant.participatingOrders >= participant.minOrders
                  ? 'text-emerald-400'
                  : 'text-slate-300'
              }
            >
              {participant.participatingOrders}
            </span>{' '}
            / {participant.minOrders} đơn
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Đơn hàng Tôi bán</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Doanh thu tích lũy</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">
            {participant.accumulatedRevenue.toLocaleString('vi-VN')} đ
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Tỷ lệ ưu đãi: {participant.rewardRate}%</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Ưu đãi được hưởng</div>
          <div className="text-xl font-bold text-amber-400 mt-1">
            {participant.eligibleReward > 0
              ? `${participant.eligibleReward.toLocaleString('vi-VN')} đ`
              : `${participant.estimatedReward.toLocaleString('vi-VN')} đ (Tạm tính)`}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {participant.processingStatus === 'PAID' ? 'Đã xác nhận chi' : 'Chờ chi'}
          </div>
        </div>
      </div>

      {/* LEDGER ENTRIES TABLE */}
      <div className="bg-slate-900/50 backdrop-blur-md rounded-2xl border border-slate-800 overflow-hidden shadow-xl space-y-4 p-5">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-400" />
          Nhật ký các giao dịch phát sinh ({ledgerEntries.length})
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/60 text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-3 font-semibold">STT</th>
                <th className="py-3 px-3 font-semibold">Ngày phát sinh</th>
                <th className="py-3 px-3 font-semibold">Loại giao dịch</th>
                <th className="py-3 px-3 font-semibold">Mã đơn / Mã GD nợ</th>
                <th className="py-3 px-3 font-semibold">Người mua</th>
                <th className="py-3 px-3 font-semibold text-right">Số tiền phát sinh</th>
                <th className="py-3 px-3 font-semibold text-right">DT tích lũy lũy kế</th>
                <th className="py-3 px-3 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {ledgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Chưa có giao dịch phát sinh nào trong khoảng thời gian xét.
                  </td>
                </tr>
              ) : (
                ledgerEntries.map((e, idx) => (
                  <tr key={e.id || idx} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-3 text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-3 text-slate-300">
                      {new Date(e.entryDate).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 px-3">
                      {e.type === 'ORDER' ? (
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20 font-medium">
                          Đơn Tôi bán
                        </span>
                      ) : e.type === 'DEBT_INCREASE' ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium">
                          Tăng doanh thu
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20 font-medium">
                          Giảm doanh thu
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono font-medium text-indigo-400">
                      {e.orderCode || e.debtCode || '—'}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-white">{e.buyerName || '—'}</div>
                      {e.buyerCode && (
                        <div className="text-[10px] text-slate-400">[{e.buyerCode}]</div>
                      )}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold ${
                        e.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {e.amount >= 0 ? '+' : ''}
                      {e.amount.toLocaleString('vi-VN')} đ
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-slate-200">
                      {e.accumulatedRevenueSnapshot.toLocaleString('vi-VN')} đ
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-[11px]">{e.note || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
