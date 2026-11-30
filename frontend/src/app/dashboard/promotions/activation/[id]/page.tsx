'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  activationIncentiveApi,
  ProgramResponse,
} from '@/modules/activationincentive/activationIncentiveApi';
import {
  ArrowLeft,
  Edit2,
  Play,
  XCircle,
  StopCircle,
  Copy,
  BarChart2,
  History,
  Calendar,
  Building,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

export default function ActivationProgramDetailPage() {
  const router = useRouter();
  const params = useParams();
  const programId = Number(params?.id);

  const [program, setProgram] = useState<ProgramResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!programId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await activationIncentiveApi.getProgramById(programId);
      setProgram(data);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tải thông tin chương trình');
    } finally {
      setLoading(false);
    }
  }, [programId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (action: string) => {
    if (!program) return;
    setError(null);
    setMsg(null);
    try {
      if (action === 'activate') {
        if (!confirm(`KÍCH HOẠT chương trình "${program.name}"?`)) return;
        await activationIncentiveApi.activateProgram(program.id);
        setMsg('Đã kích hoạt chương trình thành công!');
      } else if (action === 'cancel') {
        if (!confirm(`HỦY chương trình "${program.name}"?`)) return;
        await activationIncentiveApi.cancelProgram(program.id);
        setMsg('Đã hủy chương trình!');
      } else if (action === 'stop') {
        if (!confirm(`DỪNG chương trình "${program.name}"?`)) return;
        await activationIncentiveApi.stopProgram(program.id);
        setMsg('Đã dừng chương trình!');
      } else if (action === 'duplicate') {
        if (!confirm(`Nhân bản chương trình "${program.name}"?`)) return;
        const copy = await activationIncentiveApi.duplicateProgram(program.id);
        setMsg(`Đã nhân bản sang mã mới [${copy.code}]!`);
        router.push(`/dashboard/promotions/activation/${copy.id}`);
        return;
      }
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Lỗi thao tác');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500">Đang tải dữ liệu chương trình...</div>;
  }

  if (!program) {
    return (
      <div className="p-12 text-center text-rose-400">
        Không tìm thấy chương trình #{programId}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* HEADER & ACTIONS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/promotions/activation"
            className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-bold">
                {program.code}
              </span>
              <h1 className="text-2xl font-bold text-white tracking-tight">{program.name}</h1>
            </div>
            {program.appDisplayName && (
              <p className="text-xs text-slate-400 mt-1">App: {program.appDisplayName}</p>
            )}
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Thống kê & Chi trả */}
          <Link
            href={`/dashboard/promotions/activation/${program.id}/statistics`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-600/30 transition-all"
          >
            <BarChart2 className="w-4 h-4" />
            Thống kê & Chi trả
          </Link>

          {/* Lịch sử */}
          <Link
            href={`/dashboard/promotions/activation/${program.id}/history`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold hover:bg-slate-700 transition-all"
          >
            <History className="w-4 h-4" />
            Lịch sử
          </Link>

          {/* Điều chỉnh */}
          {(program.status === 'DRAFT' || program.status === 'ACTIVATED' || program.status === 'RUNNING') && (
            <Link
              href={`/dashboard/promotions/activation/${program.id}/edit`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600/20 text-blue-300 border border-blue-500/30 text-xs font-semibold hover:bg-blue-600/30 transition-all"
            >
              <Edit2 className="w-4 h-4" />
              Điều chỉnh
            </Link>
          )}

          {/* Kích hoạt */}
          {program.status === 'DRAFT' && (
            <button
              onClick={() => handleAction('activate')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition-all shadow-md shadow-emerald-600/20"
            >
              <Play className="w-4 h-4" />
              Kích hoạt
            </button>
          )}

          {/* Hủy */}
          {program.status === 'ACTIVATED' && (
            <button
              onClick={() => handleAction('cancel')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition-all"
            >
              <XCircle className="w-4 h-4" />
              Hủy
            </button>
          )}

          {/* Dừng */}
          {program.status === 'RUNNING' && (
            <button
              onClick={() => handleAction('stop')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500 transition-all"
            >
              <StopCircle className="w-4 h-4" />
              Dừng
            </button>
          )}

          {/* Nhân bản */}
          <button
            onClick={() => handleAction('duplicate')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600/20 text-purple-300 border border-purple-500/30 text-xs font-semibold hover:bg-purple-600/30 transition-all"
          >
            <Copy className="w-4 h-4" />
            Nhân bản
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
      {msg && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-sm">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          <span>{msg}</span>
        </div>
      )}

      {/* OVERVIEW CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Trạng thái hiện tại</div>
          <div className="text-lg font-bold text-white mt-1">
            {program.status === 'DRAFT' && <span className="text-slate-300">Nháp</span>}
            {program.status === 'ACTIVATED' && <span className="text-blue-400">Đã kích hoạt</span>}
            {program.status === 'RUNNING' && <span className="text-emerald-400">Đang chạy</span>}
            {program.status === 'STOPPED' && <span className="text-amber-400">Ngưng chạy</span>}
            {program.status === 'CANCELLED' && <span className="text-rose-400">Đã hủy</span>}
          </div>
        </div>

        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Kỳ đánh giá [n] ngày</div>
          <div className="text-lg font-bold text-white mt-1">{program.evaluationDays} ngày</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Tính từ ngày bắt đầu tham gia</div>
        </div>

        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Đơn tối thiểu [m]</div>
          <div className="text-lg font-bold text-white mt-1">{program.minOrders} đơn</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Đơn hàng Tôi bán đạt chuẩn</div>
        </div>

        <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-md">
          <div className="text-xs text-slate-400 font-medium">Tỷ lệ ưu đãi / Mức trần</div>
          <div className="text-lg font-bold text-amber-400 mt-1">{program.rewardRate}%</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Trần:{' '}
            {program.maxRewardAmount
              ? `${program.maxRewardAmount.toLocaleString('vi-VN')} đ`
              : 'Không giới hạn'}
          </div>
        </div>
      </div>

      {/* DETAIL SECTIONS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Thời gian & Quy tắc */}
        <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Calendar className="w-4 h-4 text-indigo-400" />
            Thời gian tham gia & Quy tắc
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-1.5 border-b border-slate-800/40">
              <span className="text-slate-400">Thời gian bắt đầu:</span>
              <span className="font-medium text-white">
                {new Date(program.startDate).toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800/40">
              <span className="text-slate-400">Thời gian kết thúc:</span>
              <span className="font-medium text-white">
                {new Date(program.endDate).toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800/40">
              <span className="text-slate-400">Đối tượng khách hàng:</span>
              <span className="font-semibold text-emerald-400">Khách bán Sỉ (WHOLESALE)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800/40">
              <span className="text-slate-400">Quy tắc tham gia:</span>
              <span className="font-semibold text-amber-400">Duy nhất 1 lần trong đời</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Ngày tạo:</span>
              <span className="text-slate-300">
                {new Date(program.createdAt).toLocaleString('vi-VN')}
              </span>
            </div>
          </div>
        </div>

        {/* Phạm vi áp dụng */}
        <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <MapPin className="w-4 h-4 text-emerald-400" />
            Phạm vi khu vực & Loại trừ
          </h2>
          <div className="space-y-3 text-sm">
            <div>
              <span className="text-xs text-slate-400 block mb-1">Vùng kinh doanh áp dụng:</span>
              {program.regionIds && program.regionIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {program.regionIds.map((rid) => (
                    <span
                      key={rid}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
                    >
                      Vùng #{rid}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-300 font-medium">Toàn bộ vùng kinh doanh</span>
              )}
            </div>

            <div>
              <span className="text-xs text-slate-400 block mb-1">
                Tỉnh thành trước sáp nhập ({program.provinceNames?.length || 0}):
              </span>
              {program.provinceNames && program.provinceNames.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1.5 bg-slate-800/30 rounded-lg">
                  {program.provinceNames.map((p) => (
                    <span
                      key={p}
                      className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-300 font-medium">Toàn bộ 63 tỉnh thành</span>
              )}
            </div>

            <div>
              <span className="text-xs text-slate-400 block mb-1">
                Khách hàng sỉ loại trừ ({program.excludedAgencyIds?.length || 0}):
              </span>
              {program.excludedAgencyIds && program.excludedAgencyIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {program.excludedAgencyIds.map((aid) => (
                    <span
                      key={aid}
                      className="px-2 py-0.5 rounded text-xs font-medium bg-rose-500/10 text-rose-300 border border-rose-500/20"
                    >
                      Đại lý #{aid}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-400">Không có khách hàng loại trừ</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
