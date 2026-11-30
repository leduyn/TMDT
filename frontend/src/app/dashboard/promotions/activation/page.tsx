'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  activationIncentiveApi,
  ProgramResponse,
} from '@/modules/activationincentive/activationIncentiveApi';
import {
  Plus,
  Search,
  Eye,
  Edit2,
  Play,
  XCircle,
  StopCircle,
  Copy,
  Trash2,
  BarChart2,
  Gift,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';

export default function ActivationIncentiveListPage() {
  const router = useRouter();
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await activationIncentiveApi.getAllPrograms();
      setPrograms(data);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tải danh sách chương trình');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (action: string, program: ProgramResponse) => {
    setError(null);
    setSuccessMsg(null);
    try {
      if (action === 'activate') {
        if (!confirm(`Bạn có chắc muốn KÍCH HOẠT chương trình "${program.name}"?`)) return;
        await activationIncentiveApi.activateProgram(program.id);
        setSuccessMsg(`Đã kích hoạt chương trình "${program.name}" thành công!`);
      } else if (action === 'cancel') {
        if (!confirm(`Bạn có chắc muốn HỦY chương trình "${program.name}"?`)) return;
        await activationIncentiveApi.cancelProgram(program.id);
        setSuccessMsg(`Đã hủy chương trình "${program.name}"!`);
      } else if (action === 'stop') {
        if (!confirm(`Bạn có chắc muốn DỪNG chương trình "${program.name}"?`)) return;
        await activationIncentiveApi.stopProgram(program.id);
        setSuccessMsg(`Đã dừng chương trình "${program.name}"!`);
      } else if (action === 'duplicate') {
        if (!confirm(`Bạn có muốn nhân bản chương trình "${program.name}"?`)) return;
        const copy = await activationIncentiveApi.duplicateProgram(program.id);
        setSuccessMsg(`Đã tạo bản sao [${copy.code}] thành công!`);
      } else if (action === 'delete') {
        if (!confirm(`Xác nhận xóa bản nháp "${program.name}"?`)) return;
        await activationIncentiveApi.deleteProgram(program.id);
        setSuccessMsg(`Đã xóa chương trình "${program.name}"!`);
      }
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Lỗi thực hiện thao tác');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-700/60 text-slate-300 border border-slate-600/50">
            Nháp
          </span>
        );
      case 'ACTIVATED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-950/70 text-blue-300 border border-blue-600/40">
            Đã kích hoạt
          </span>
        );
      case 'RUNNING':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 animate-pulse">
            Đang chạy
          </span>
        );
      case 'STOPPED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950/70 text-amber-300 border border-amber-600/40">
            Ngưng chạy
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950/70 text-rose-300 border border-rose-600/40">
            Đã hủy
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  const filteredPrograms = programs.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              Ưu Đãi Kích Hoạt
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Chính sách thưởng doanh thu cố định [n] ngày & [m] đơn hàng dành riêng cho Khách bán Sỉ
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/promotions/activation/create"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/25 active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Tạo mới chương trình
        </Link>
      </div>

      {/* MESSAGES */}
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

      {/* FILTERS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-900/40 p-4 rounded-xl border border-slate-800/80">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo mã hoặc tên chương trình..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-800/60 border border-slate-700/60 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="DRAFT">Nháp</option>
            <option value="ACTIVATED">Đã kích hoạt</option>
            <option value="RUNNING">Đang chạy</option>
            <option value="STOPPED">Ngưng chạy</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>

        <div className="text-right text-xs text-slate-400 flex items-center justify-end">
          Tổng cộng: <strong className="text-white ml-1">{filteredPrograms.length}</strong> chương trình
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-slate-900/50 backdrop-blur-md rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/60 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-4 px-4 font-semibold">Mã CT</th>
                <th className="py-4 px-4 font-semibold">Tên chương trình</th>
                <th className="py-4 px-4 font-semibold">Thời gian tham gia</th>
                <th className="py-4 px-4 font-semibold text-center">Ngày xét [n]</th>
                <th className="py-4 px-4 font-semibold text-center">Đơn tối thiểu [m]</th>
                <th className="py-4 px-4 font-semibold text-center">Tỷ lệ ưu đãi</th>
                <th className="py-4 px-4 font-semibold text-right">Mức trần</th>
                <th className="py-4 px-4 font-semibold text-center">Trạng thái</th>
                <th className="py-4 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    Đang tải dữ liệu chương trình...
                  </td>
                </tr>
              ) : filteredPrograms.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    Không tìm thấy chương trình nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredPrograms.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-4 px-4 font-mono font-medium text-indigo-400">
                      {p.code}
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-white">{p.name}</div>
                      {p.appDisplayName && (
                        <div className="text-xs text-slate-400 mt-0.5">App: {p.appDisplayName}</div>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-400">
                      <div>Từ: {new Date(p.startDate).toLocaleDateString('vi-VN')}</div>
                      <div>Đến: {new Date(p.endDate).toLocaleDateString('vi-VN')}</div>
                    </td>
                    <td className="py-4 px-4 text-center font-medium text-white">
                      {p.evaluationDays} ngày
                    </td>
                    <td className="py-4 px-4 text-center font-medium text-white">
                      {p.minOrders} đơn
                    </td>
                    <td className="py-4 px-4 text-center font-semibold text-amber-400">
                      {p.rewardRate}%
                    </td>
                    <td className="py-4 px-4 text-right font-medium text-slate-300">
                      {p.maxRewardAmount ? `${p.maxRewardAmount.toLocaleString('vi-VN')} đ` : 'Không trần'}
                    </td>
                    <td className="py-4 px-4 text-center">
                      {getStatusBadge(p.status)}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Thống kê / Kết quả */}
                        <Link
                          href={`/dashboard/promotions/activation/${p.id}/statistics`}
                          title="Thống kê kết quả & Chi trả"
                          className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                        >
                          <BarChart2 className="w-4 h-4" />
                        </Link>

                        {/* Xem chi tiết */}
                        <Link
                          href={`/dashboard/promotions/activation/${p.id}`}
                          title="Xem chi tiết"
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>

                        {/* Điều chỉnh */}
                        {(p.status === 'DRAFT' || p.status === 'ACTIVATED' || p.status === 'RUNNING') && (
                          <Link
                            href={`/dashboard/promotions/activation/${p.id}/edit`}
                            title="Điều chỉnh"
                            className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Link>
                        )}

                        {/* Kích hoạt */}
                        {p.status === 'DRAFT' && (
                          <button
                            onClick={() => handleAction('activate', p)}
                            title="Kích hoạt"
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}

                        {/* Hủy */}
                        {p.status === 'ACTIVATED' && (
                          <button
                            onClick={() => handleAction('cancel', p)}
                            title="Hủy chương trình"
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Dừng */}
                        {p.status === 'RUNNING' && (
                          <button
                            onClick={() => handleAction('stop', p)}
                            title="Dừng chương trình"
                            className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
                          >
                            <StopCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Nhân bản */}
                        <button
                          onClick={() => handleAction('duplicate', p)}
                          title="Nhân bản"
                          className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                        </button>

                        {/* Xóa nháp */}
                        {p.status === 'DRAFT' && (
                          <button
                            onClick={() => handleAction('delete', p)}
                            title="Xóa nháp"
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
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
