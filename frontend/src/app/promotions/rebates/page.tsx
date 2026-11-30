'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  agencyRebateApi,
  AgencyRebateProgramDTO,
  RebateProgramStatus,
} from '@/modules/rebate/agencyRebateApi';
import {
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  TrendingUp,
  Award,
  Calendar,
  Layers,
  Users,
  Percent,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';

export default function AgencyRebateListPage() {
  const router = useRouter();
  const [programs, setPrograms] = useState<AgencyRebateProgramDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await agencyRebateApi.getAllPrograms();
      setPrograms(data || []);
    } catch (err: any) {
      setError(err.message || 'Không thể tải danh sách chương trình');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa chương trình "${name}"?`)) return;
    try {
      await agencyRebateApi.deleteProgram(id);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Xóa chương trình thất bại');
    }
  };

  const getStatusBadge = (status: RebateProgramStatus) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/70 text-emerald-400 border border-emerald-500/40">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse"></span>
            Đang chạy
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
            Bản nháp
          </span>
        );
      case 'PAUSED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950/70 text-amber-300 border border-amber-600/40">
            Tạm dừng
          </span>
        );
      case 'SETTLING':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-950/70 text-indigo-300 border border-indigo-600/40">
            Đang quyết toán
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-950/70 text-blue-300 border border-blue-600/40">
            Hoàn tất
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950/70 text-rose-400 border border-rose-600/40">
            Đã hủy
          </span>
        );
      default:
        return <span>{status}</span>;
    }
  };

  const filtered = programs.filter((p) => {
    const matchesSearch =
      (p.name?.toLowerCase().includes(search.toLowerCase()) || false) ||
      (p.code?.toLowerCase().includes(search.toLowerCase()) || false);
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalActive = programs.filter((p) => p.status === 'ACTIVE').length;
  const totalSettling = programs.filter((p) => p.status === 'SETTLING').length;
  const totalParticipants = programs.reduce((acc, p) => acc + (p.participantCount || 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-tr from-amber-500/20 to-orange-500/20 rounded-xl border border-amber-500/30 text-amber-400">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Chiết khấu doanh số Đại lý</h1>
              <p className="text-sm text-slate-400">
                Thiết lập tỷ lệ chiết khấu theo mốc doanh thu/doanh số, lọc đối tượng & cấn trừ công nợ
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            href="/promotions/rebates/new"
            className="inline-flex items-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-medium hover:from-amber-600 hover:to-orange-700 shadow-lg shadow-orange-500/20 transition-all text-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Tạo chương trình mới
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Tổng chương trình</p>
            <p className="text-2xl font-bold text-white mt-1">{programs.length}</p>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl text-slate-400">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-400 font-medium">Đang chạy</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{totalActive}</p>
          </div>
          <div className="p-3 bg-emerald-950/60 border border-emerald-800/40 rounded-xl text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-indigo-400 font-medium">Đang quyết toán</p>
            <p className="text-2xl font-bold text-indigo-400 mt-1">{totalSettling}</p>
          </div>
          <div className="p-3 bg-indigo-950/60 border border-indigo-800/40 rounded-xl text-indigo-400">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-amber-400 font-medium">Đại lý tham gia tích lũy</p>
            <p className="text-2xl font-bold text-amber-400 mt-1">{totalParticipants}</p>
          </div>
          <div className="p-3 bg-amber-950/60 border border-amber-800/40 rounded-xl text-amber-400">
            <Users className="w-5 h-5" />
          </div>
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
            placeholder="Tìm theo mã hoặc tên chương trình..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/50 transition-colors"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-amber-500/50"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang chạy</option>
            <option value="DRAFT">Bản nháp</option>
            <option value="PAUSED">Tạm dừng</option>
            <option value="SETTLING">Đang quyết toán</option>
            <option value="COMPLETED">Hoàn tất</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>
      </div>

      {/* Program Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent mb-3"></div>
            <p className="text-sm">Đang tải danh sách chương trình chiết khấu...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center text-rose-400 flex flex-col items-center">
            <AlertCircle className="w-10 h-10 mb-2 opacity-80" />
            <p className="text-sm font-medium">{error}</p>
            <button
              onClick={loadData}
              className="mt-3 px-4 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
            >
              Thử lại
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Layers className="w-12 h-12 mx-auto text-slate-600 mb-3" />
            <p className="text-base font-medium text-slate-300">Chưa có chương trình nào</p>
            <p className="text-xs text-slate-500 mt-1">Bấm nút "Tạo chương trình mới" để thiết lập mốc chiết khấu doanh số cho Đại lý.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase border-b border-slate-800 font-semibold tracking-wider">
                <tr>
                  <th className="px-6 py-4">Chương trình</th>
                  <th className="px-6 py-4">Thời gian</th>
                  <th className="px-6 py-4">Tiêu chí & Cách tính</th>
                  <th className="px-6 py-4">Mốc bậc thang</th>
                  <th className="px-6 py-4">Đại lý tham gia</th>
                  <th className="px-6 py-4">Trạng thái</th>
                  <th className="px-6 py-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((program) => (
                  <tr key={program.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 font-bold text-xs shrink-0">
                          {program.code?.slice(0, 3) || 'CK'}
                        </div>
                        <div>
                          <div className="font-semibold text-white hover:text-amber-400 transition-colors">
                            <Link href={`/promotions/rebates/${program.id}`}>
                              {program.name}
                            </Link>
                          </div>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">
                            {program.code}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-300">
                      <div className="flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{new Date(program.startDate).toLocaleDateString('vi-VN')}</span>
                        <span className="text-slate-500">-</span>
                        <span>{new Date(program.endDate).toLocaleDateString('vi-VN')}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-xs">
                        <span className="font-medium text-slate-200">
                          {program.targetMetric === 'REVENUE' ? 'Doanh thu (VNĐ)' : 'Số lượng SP'}
                        </span>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          {program.calculationMethod === 'HIGHEST_TIER_FULL'
                            ? 'Mốc cao nhất toàn bộ'
                            : 'Lũy tiến từng phần'}
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-medium text-amber-300">
                          {program.tiers?.length || 0} mốc chiết khấu
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {program.tiers && program.tiers.length > 0
                            ? `${program.tiers[0].rewardRate}% → ${program.tiers[program.tiers.length - 1].rewardRate}%`
                            : 'Chưa cấu hình'}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        href={`/promotions/rebates/${program.id}/participants`}
                        className="inline-flex items-center text-xs font-semibold text-amber-400 hover:text-amber-300 hover:underline"
                      >
                        <Users className="w-3.5 h-3.5 mr-1.5" />
                        {program.participantCount || 0} đại lý
                      </Link>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(program.status)}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Link
                          href={`/promotions/rebates/${program.id}/participants`}
                          title="Bảng kê & Quyết toán cấn trừ công nợ"
                          className="p-2 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/40 rounded-lg transition-colors"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/promotions/rebates/${program.id}`}
                          title="Chỉnh sửa cấu hình"
                          className="p-2 text-amber-400 hover:text-amber-300 hover:bg-amber-950/40 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => program.id && handleDelete(program.id, program.name)}
                          title="Xóa chương trình"
                          className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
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
    </div>
  );
}
