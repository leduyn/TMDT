'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  activationIncentiveApi,
  ProgramRequest,
  ProgramResponse,
} from '@/modules/activationincentive/activationIncentiveApi';
import { regionApi, BusinessRegionDTO, AdminProvince, agencyApi, AgencyDTO } from '@/lib/api';
import { ArrowLeft, Save, Sparkles, AlertCircle, MapPin, Building, Users } from 'lucide-react';

export default function EditActivationProgramPage() {
  const router = useRouter();
  const params = useParams();
  const programId = Number(params?.id);

  const [program, setProgram] = useState<ProgramResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [appDisplayName, setAppDisplayName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [evaluationDays, setEvaluationDays] = useState<number>(30);
  const [minOrders, setMinOrders] = useState<number>(5);
  const [rewardRate, setRewardRate] = useState<number>(5);
  const [maxRewardAmount, setMaxRewardAmount] = useState<string>('');
  const [notes, setNotes] = useState('');

  // Geographic selections
  const [regions, setRegions] = useState<BusinessRegionDTO[]>([]);
  const [selectedRegionIds, setSelectedRegionIds] = useState<number[]>([]);

  const [provinces, setProvinces] = useState<AdminProvince[]>([]);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);

  const [wholesaleAgencies, setWholesaleAgencies] = useState<AgencyDTO[]>([]);
  const [excludedAgencyIds, setExcludedAgencyIds] = useState<number[]>([]);

  useEffect(() => {
    if (!programId) return;

    setFetching(true);
    Promise.all([
      activationIncentiveApi.getProgramById(programId),
      regionApi.getAll().catch(() => []),
      regionApi.getAdminProvinces().catch(() => []),
      agencyApi.getAll().catch(() => []),
    ])
      .then(([prog, rList, pList, aList]) => {
        setProgram(prog);
        setRegions(rList || []);
        setProvinces(pList || []);
        const ws = (aList || []).filter((a: any) => a.type === 'WHOLESALE' || a.active);
        setWholesaleAgencies(ws);

        // Pre-fill form
        setName(prog.name);
        setAppDisplayName(prog.appDisplayName || '');
        setDescription(prog.description || '');
        setEvaluationDays(prog.evaluationDays);
        setMinOrders(prog.minOrders);
        setRewardRate(prog.rewardRate);
        setMaxRewardAmount(
          prog.maxRewardAmount ? prog.maxRewardAmount.toLocaleString('vi-VN') : ''
        );
        setSelectedRegionIds(prog.regionIds || []);
        setSelectedProvinces(prog.provinceNames || []);
        setExcludedAgencyIds(prog.excludedAgencyIds || []);

        const pad = (n: number) => n.toString().padStart(2, '0');
        const toLocalISO = (dStr: string) => {
          const d = new Date(dStr);
          return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        };

        if (prog.startDate) setStartDate(toLocalISO(prog.startDate));
        if (prog.endDate) setEndDate(toLocalISO(prog.endDate));
      })
      .catch((err) => {
        setError(err.message || 'Lỗi khi tải thông tin chương trình');
      })
      .finally(() => {
        setFetching(false);
      });
  }, [programId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!notes.trim()) {
      setError('Vui lòng nhập lý do / ghi chú điều chỉnh để lưu vết lịch sử phiên bản');
      return;
    }

    const payload: ProgramRequest = {
      name: name.trim(),
      appDisplayName: appDisplayName.trim(),
      customerType: 'WHOLESALE',
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      description: description.trim() || undefined,
      evaluationDays,
      minOrders,
      rewardRate,
      maxRewardAmount: maxRewardAmount ? Number(maxRewardAmount.replace(/\D/g, '')) : undefined,
      regionIds: selectedRegionIds,
      provinceNames: selectedProvinces,
      excludedAgencyIds,
      notes: notes.trim(),
    };

    setLoading(true);
    try {
      await activationIncentiveApi.updateProgram(programId, payload);
      router.push(`/dashboard/promotions/activation/${programId}`);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi điều chỉnh chương trình');
    } finally {
      setLoading(false);
    }
  };

  const toggleRegion = (id: number) => {
    setSelectedRegionIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  const toggleProvince = (name: string) => {
    setSelectedProvinces((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const toggleExcludedAgency = (id: number) => {
    setExcludedAgencyIds((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  if (fetching) {
    return (
      <div className="p-12 text-center text-slate-500">
        Đang tải thông tin chương trình...
      </div>
    );
  }

  const isRunning = program?.status === 'RUNNING';

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/promotions/activation/${programId}`}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              Điều chỉnh Chương Trình: <span className="text-indigo-400 font-mono">[{program?.code}]</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Hệ thống sẽ tự động lưu lại Snapshot lịch sử phiên bản kèm ghi chú điều chỉnh
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* THÔNG TIN CHUNG */}
        <div className="bg-slate-900/60 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            1. Thông tin chung
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tên chương trình <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tên hiển thị trên App Mobile <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={appDisplayName}
                onChange={(e) => setAppDisplayName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Thời gian bắt đầu tham gia <span className="text-rose-400">*</span>
              </label>
              <input
                type="datetime-local"
                required
                disabled={isRunning}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              />
              {isRunning && (
                <span className="text-[11px] text-amber-400 mt-0.5 block">
                  Chương trình đang chạy: Thời gian bắt đầu giữ nguyên hoặc tự động cập nhật
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Thời gian kết thúc tham gia <span className="text-rose-400">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Mô tả chương trình
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* THÔNG SỐ ĐÁNH GIÁ & TÍNH THƯỞNG */}
        <div className="bg-slate-900/60 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <Building className="w-4 h-4 text-amber-400" />
            2. Thông số đánh giá & Tỷ lệ ưu đãi
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Số ngày xét [n] <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={1}
                required
                value={evaluationDays}
                onChange={(e) => setEvaluationDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Đơn tối thiểu [m] <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={1}
                required
                value={minOrders}
                onChange={(e) => setMinOrders(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tỷ lệ ưu đãi (%) <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min={0.01}
                required
                value={rewardRate}
                onChange={(e) => setRewardRate(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-amber-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Mức trần ưu đãi (VNĐ)
              </label>
              <input
                type="text"
                placeholder="Không giới hạn"
                value={maxRewardAmount}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setMaxRewardAmount(val ? Number(val).toLocaleString('vi-VN') : '');
                }}
                className="w-full px-3 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
              />
            </div>
          </div>
        </div>

        {/* PHẠM VI ÁP DỤNG & LOẠI TRỪ */}
        <div className="bg-slate-900/60 backdrop-blur-md p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-base font-semibold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <MapPin className="w-4 h-4 text-emerald-400" />
            3. Phạm vi khu vực & Loại trừ khách hàng
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Vùng kinh doanh áp dụng
              </label>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 bg-slate-800/40 rounded-xl border border-slate-700/60">
                {regions.map((r) => {
                  const active = selectedRegionIds.includes(r.id);
                  return (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => toggleRegion(r.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        active
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {r.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Tỉnh thành trước sáp nhập áp dụng
              </label>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2 bg-slate-800/40 rounded-xl border border-slate-700/60">
                {provinces.map((p) => {
                  const active = selectedProvinces.includes(p.name);
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => toggleProvince(p.name)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                        active
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-rose-400" />
                Loại trừ Khách bán Sỉ
              </label>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 bg-slate-800/40 rounded-xl border border-slate-700/60">
                {wholesaleAgencies.map((a) => {
                  const active = excludedAgencyIds.includes(a.id);
                  return (
                    <button
                      type="button"
                      key={a.id}
                      onClick={() => toggleExcludedAgency(a.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        active
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      [{a.code}] {a.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-300 mb-1">
                Lý do / Ghi chú điều chỉnh (Bắt buộc để ghi nhật ký) <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="VD: Cập nhật tăng mức trần ưu đãi theo quyết định BGĐ..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800/80 border border-amber-500/50 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>
        </div>

        {/* SUBMIT */}
        <div className="flex justify-end gap-3 pt-2">
          <Link
            href={`/dashboard/promotions/activation/${programId}`}
            className="px-5 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-medium text-sm transition-colors"
          >
            Hủy bỏ
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-medium text-sm hover:from-blue-600 hover:to-indigo-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Đang lưu...' : 'Lưu điều chỉnh'}
          </button>
        </div>
      </form>
    </div>
  );
}
