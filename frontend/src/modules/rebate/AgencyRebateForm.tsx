'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AgencyRebateProgramDTO,
  RebateTierDTO,
  RebateProductExclusionDTO,
  RebateTargetMetric,
  RebateCalculationMethod,
  RebateType,
  RebateProgramStatus,
  RebateExclusionType,
  agencyRebateApi,
} from '@/modules/rebate/agencyRebateApi';
import { agencyApi, AgencyDTO } from '@/modules/agency/agencyApi';
import { productApi, categoryApi, brandApi, ProductDTO, CategoryDTO, BrandDTO } from '@/modules/product/productApi';
import AgencyPicker from './AgencyPicker';
import ProvincePicker from './ProvincePicker';
import SearchableSelect, { SearchableSelectOption } from '@/components/ui/SearchableSelect';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  TrendingUp,
  Award,
  Filter,
  AlertCircle,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';

interface Props {
  initialData?: AgencyRebateProgramDTO;
  isEdit?: boolean;
}

export default function AgencyRebateForm({ initialData, isEdit = false }: Props) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reference lists from database
  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [brands, setBrands] = useState<BrandDTO[]>([]);

  useEffect(() => {
    Promise.all([
      agencyApi.getAll().catch(() => []),
      productApi.getAll().catch(() => []),
      categoryApi.getAll().catch(() => []),
      brandApi.getAll().catch(() => []),
    ]).then(([agList, prodList, catList, brandList]) => {
      setAgencies(agList || []);
      setProducts(prodList || []);
      setCategories(catList || []);
      setBrands(brandList || []);
    });
  }, []);

  // General fields
  const [name, setName] = useState(initialData?.name || '');
  const [code, setCode] = useState(initialData?.code || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [startDate, setStartDate] = useState(
    initialData?.startDate
      ? initialData.startDate.substring(0, 10)
      : new Date().toISOString().substring(0, 10)
  );
  const [endDate, setEndDate] = useState(
    initialData?.endDate
      ? initialData.endDate.substring(0, 10)
      : new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10)
  );
  const [targetMetric, setTargetMetric] = useState<RebateTargetMetric>(
    initialData?.targetMetric || 'REVENUE'
  );
  const [calculationMethod, setCalculationMethod] = useState<RebateCalculationMethod>(
    initialData?.calculationMethod || 'HIGHEST_TIER_FULL'
  );
  const [rebateType, setRebateType] = useState<RebateType>(
    initialData?.rebateType || 'PERCENTAGE'
  );
  const [status, setStatus] = useState<RebateProgramStatus>(
    initialData?.status || 'ACTIVE'
  );

  // Tiers
  const [tiers, setTiers] = useState<RebateTierDTO[]>(
    initialData?.tiers && initialData.tiers.length > 0
      ? initialData.tiers
      : [
          { tierIndex: 1, minThreshold: 50000000, maxThreshold: 100000000, rewardRate: 2.0, bonusFixedAmount: 0, tierLabel: 'Mốc 1 (50Tr)' },
          { tierIndex: 2, minThreshold: 100000000, maxThreshold: 200000000, rewardRate: 3.5, bonusFixedAmount: 1000000, tierLabel: 'Mốc 2 (100Tr)' },
          { tierIndex: 3, minThreshold: 200000000, maxThreshold: null, rewardRate: 5.0, bonusFixedAmount: 3000000, tierLabel: 'Mốc 3 (200Tr+)' },
        ]
  );

  // Audience Filter
  const [agencyTypeOption, setAgencyTypeOption] = useState<string>(
    initialData?.audienceFilter?.agencyTypes || 'ALL'
  );
  const [selectedRanks, setSelectedRanks] = useState<string[]>(
    initialData?.audienceFilter?.rankLevels && initialData.audienceFilter.rankLevels !== 'ALL'
      ? initialData.audienceFilter.rankLevels.split(',').map((s) => s.trim())
      : ['ALL']
  );
  const [provincesInput, setProvincesInput] = useState<string>(
    initialData?.audienceFilter?.provinces || 'ALL'
  );

  // Parse initial IDs
  const parseIds = (str?: string): number[] => {
    if (!str || str.trim() === '') return [];
    return str
      .split(',')
      .map((s) => parseInt(s.trim()))
      .filter((n) => !isNaN(n));
  };

  const [whitelistIds, setWhitelistIds] = useState<number[]>(
    parseIds(initialData?.audienceFilter?.specificAgencyIds)
  );
  const [blacklistIds, setBlacklistIds] = useState<number[]>(
    parseIds(initialData?.audienceFilter?.excludedAgencyIds)
  );

  // Product Exclusions
  const [exclusions, setExclusions] = useState<RebateProductExclusionDTO[]>(
    initialData?.exclusions || []
  );

  // Options for Exclusion SearchableSelect
  const productOptions: SearchableSelectOption[] = useMemo(() => {
    return products.map((p) => ({
      value: p.id,
      label: `${p.productCode ? `[${p.productCode}] ` : ''}${p.name}`,
      subLabel: `${p.basePrice ? p.basePrice.toLocaleString() + ' đ' : ''} ${p.categoryName ? '• ' + p.categoryName : ''}`,
    }));
  }, [products]);

  const categoryOptions: SearchableSelectOption[] = useMemo(() => {
    return categories.map((c) => ({
      value: c.id,
      label: c.name,
      subLabel: c.levelName ? `Cấp: ${c.levelName}` : undefined,
    }));
  }, [categories]);

  const brandOptions: SearchableSelectOption[] = useMemo(() => {
    return brands.map((b) => ({
      value: b.id,
      label: `${b.code ? `[${b.code}] ` : ''}${b.name}`,
    }));
  }, [brands]);

  const handleAddTier = () => {
    const nextIndex = tiers.length + 1;
    const lastTier = tiers[tiers.length - 1];
    const newMin = lastTier?.maxThreshold ? lastTier.maxThreshold : 0;
    setTiers([
      ...tiers,
      {
        tierIndex: nextIndex,
        minThreshold: newMin,
        maxThreshold: null,
        rewardRate: 0,
        bonusFixedAmount: 0,
        tierLabel: `Mốc ${nextIndex}`,
      },
    ]);
  };

  const handleRemoveTier = (index: number) => {
    setTiers(tiers.filter((_, i) => i !== index));
  };

  const handleUpdateTier = (index: number, field: keyof RebateTierDTO, value: any) => {
    const updated = [...tiers];
    updated[index] = { ...updated[index], [field]: value };
    setTiers(updated);
  };

  const handleAddExclusion = () => {
    setExclusions([
      ...exclusions,
      {
        exclusionType: 'PRODUCT',
        targetId: undefined,
        targetName: '',
        reason: 'Sản phẩm giá vốn cao / không áp dụng chiết khấu',
      },
    ]);
  };

  const handleRemoveExclusion = (index: number) => {
    setExclusions(exclusions.filter((_, i) => i !== index));
  };

  const handleSelectExclusionTarget = (index: number, val: string | number | undefined) => {
    const updated = [...exclusions];
    const targetId = val ? Number(val) : undefined;
    const exType = updated[index].exclusionType;

    let targetName = '';
    if (targetId) {
      if (exType === 'PRODUCT') {
        const p = products.find((x) => x.id === targetId);
        targetName = p ? `${p.productCode ? `[${p.productCode}] ` : ''}${p.name}` : '';
      } else if (exType === 'CATEGORY') {
        const c = categories.find((x) => x.id === targetId);
        targetName = c ? c.name : '';
      } else if (exType === 'BRAND') {
        const b = brands.find((x) => x.id === targetId);
        targetName = b ? b.name : '';
      }
    }

    updated[index] = {
      ...updated[index],
      targetId,
      targetName,
    };
    setExclusions(updated);
  };

  const handleUpdateExclusion = (index: number, field: keyof RebateProductExclusionDTO, value: any) => {
    const updated = [...exclusions];
    if (field === 'exclusionType') {
      // Reset target if type changes
      updated[index] = {
        ...updated[index],
        exclusionType: value,
        targetId: undefined,
        targetName: '',
      };
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    setExclusions(updated);
  };

  const toggleRank = (rank: string) => {
    if (rank === 'ALL') {
      setSelectedRanks(['ALL']);
      return;
    }
    let next = selectedRanks.filter((r) => r !== 'ALL');
    if (next.includes(rank)) {
      next = next.filter((r) => r !== rank);
      if (next.length === 0) next = ['ALL'];
    } else {
      next.push(rank);
    }
    setSelectedRanks(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Vui lòng nhập tên chương trình');
      return;
    }

    if (tiers.length === 0) {
      setError('Cần cấu hình ít nhất 1 mốc bậc thang chiết khấu');
      return;
    }

    setSubmitting(true);
    try {
      const payload: AgencyRebateProgramDTO = {
        id: initialData?.id,
        code: code.trim() || undefined,
        name: name.trim(),
        description: description.trim(),
        startDate: `${startDate}T00:00:00`,
        endDate: `${endDate}T23:59:59`,
        targetMetric,
        calculationMethod,
        rebateType,
        status,
        active: status === 'ACTIVE',
        tiers: tiers.map((t, idx) => ({
          ...t,
          tierIndex: idx + 1,
          minThreshold: Number(t.minThreshold) || 0,
          maxThreshold: t.maxThreshold ? Number(t.maxThreshold) : null,
          rewardRate: Number(t.rewardRate) || 0,
          bonusFixedAmount: Number(t.bonusFixedAmount) || 0,
        })),
        audienceFilter: {
          agencyTypes: agencyTypeOption,
          rankLevels: selectedRanks.includes('ALL') ? 'ALL' : selectedRanks.join(','),
          provinces: provincesInput.trim() || 'ALL',
          specificAgencyIds: whitelistIds.length > 0 ? whitelistIds.join(',') : undefined,
          excludedAgencyIds: blacklistIds.length > 0 ? blacklistIds.join(',') : undefined,
        },
        exclusions: exclusions
          .filter((ex) => ex.targetId !== undefined && ex.targetId !== null)
          .map((ex) => ({
            ...ex,
            targetId: Number(ex.targetId),
          })),
      };

      if (isEdit && initialData?.id) {
        await agencyRebateApi.updateProgram(initialData.id, payload);
      } else {
        await agencyRebateApi.createProgram(payload);
      }

      router.push('/promotions/rebates');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu chương trình');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 max-w-5xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center space-x-3">
          <Link
            href="/promotions/rebates"
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {isEdit ? 'Chỉnh sửa chương trình chiết khấu' : 'Thiết lập chương trình chiết khấu doanh số mới'}
            </h1>
            <p className="text-sm text-slate-400">
              Cấu hình chỉ tiêu, mốc thưởng bậc thang, bộ lọc đại lý và danh mục sản phẩm loại trừ
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            href="/promotions/rebates"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-colors"
          >
            Hủy
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-medium rounded-xl text-sm shadow-lg shadow-orange-500/20 disabled:opacity-50 transition-all"
          >
            <Save className="w-4 h-4 mr-2" />
            {submitting ? 'Đang lưu...' : isEdit ? 'Cập nhật chương trình' : 'Lưu chương trình'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/60 border border-rose-800/60 rounded-2xl flex items-center text-rose-300 text-sm">
          <AlertCircle className="w-5 h-5 mr-3 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Section 1: Thông tin cơ bản */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-800/80 pb-3">
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">1. Thông tin chung & Thời gian hiệu lực</h2>
            <p className="text-xs text-slate-400">Tên, thời gian áp dụng và phương thức tính toán thưởng</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Tên chương trình chiết khấu <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Chương trình Chiết khấu Doanh số Quý 4 - Đại lý toàn quốc"
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Mã chương trình (Code)</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Tự sinh nếu để trống (VD: CK-202611)"
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white font-mono focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Mô tả / Thể lệ chương trình</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú chi tiết điều kiện tham gia, cam kết và hướng dẫn cho Đại lý..."
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Ngày bắt đầu</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Ngày kết thúc</label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Trạng thái</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RebateProgramStatus)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            >
              <option value="ACTIVE">Đang chạy (ACTIVE)</option>
              <option value="DRAFT">Bản nháp (DRAFT)</option>
              <option value="PAUSED">Tạm dừng (PAUSED)</option>
              <option value="SETTLING">Quyết toán (SETTLING)</option>
              <option value="COMPLETED">Hoàn tất (COMPLETED)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Chỉ tiêu xét mốc</label>
            <select
              value={targetMetric}
              onChange={(e) => setTargetMetric(e.target.value as RebateTargetMetric)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            >
              <option value="REVENUE">Doanh thu bán hàng (VNĐ)</option>
              <option value="QUANTITY">Số lượng sản phẩm bán (Cái/Bộ)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Cách tính chiết khấu</label>
            <select
              value={calculationMethod}
              onChange={(e) => setCalculationMethod(e.target.value as RebateCalculationMethod)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            >
              <option value="HIGHEST_TIER_FULL">Hưởng mốc cao nhất cho toàn bộ doanh số</option>
              <option value="PROGRESSIVE_TIER">Lũy tiến từng phần (Bậc thang thuế thu nhập)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Hình thức thưởng</label>
            <select
              value={rebateType}
              onChange={(e) => setRebateType(e.target.value as RebateType)}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500/60"
            >
              <option value="PERCENTAGE">Tỷ lệ phần trăm (%)</option>
              <option value="FIXED_PER_UNIT">Số tiền cố định mỗi đơn vị (VNĐ)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 2: Thiết lập mốc bậc thang */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">2. Thiết lập Mốc bậc thang chiết khấu (Tiers)</h2>
              <p className="text-xs text-slate-400">
                Khi đại lý đạt ngưỡng tối thiểu của mốc, hệ thống sẽ tự động gán tỷ lệ chiết khấu tương ứng
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddTier}
            className="inline-flex items-center px-3 py-1.5 bg-indigo-950/60 border border-indigo-700/50 hover:bg-indigo-900/80 text-indigo-300 rounded-xl text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Thêm mốc bậc thang
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400 text-xs uppercase font-semibold">
              <tr>
                <th className="px-3 py-3 w-12 text-center">STT</th>
                <th className="px-3 py-3">Nhãn mốc</th>
                <th className="px-3 py-3">Ngưỡng Từ ({targetMetric === 'REVENUE' ? 'VNĐ' : 'SP'})</th>
                <th className="px-3 py-3">Ngưỡng Đến ({targetMetric === 'REVENUE' ? 'VNĐ' : 'SP'})</th>
                <th className="px-3 py-3 w-32">Chiết khấu (%)</th>
                <th className="px-3 py-3">Thưởng thêm (VNĐ)</th>
                <th className="px-3 py-3 w-12 text-center">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {tiers.map((tier, index) => (
                <tr key={index} className="hover:bg-slate-800/20">
                  <td className="px-3 py-2 text-center font-bold text-slate-400 text-xs">
                    {index + 1}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={tier.tierLabel || ''}
                      onChange={(e) => handleUpdateTier(index, 'tierLabel', e.target.value)}
                      placeholder={`Mốc ${index + 1}`}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={tier.minThreshold}
                      onChange={(e) => handleUpdateTier(index, 'minThreshold', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={tier.maxThreshold !== null && tier.maxThreshold !== undefined ? tier.maxThreshold : ''}
                      onChange={(e) =>
                        handleUpdateTier(
                          index,
                          'maxThreshold',
                          e.target.value === '' ? null : parseFloat(e.target.value)
                        )
                      }
                      placeholder="Không giới hạn"
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      value={tier.rewardRate}
                      onChange={(e) => handleUpdateTier(index, 'rewardRate', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-amber-400 font-bold"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={tier.bonusFixedAmount || 0}
                      onChange={(e) =>
                        handleUpdateTier(index, 'bonusFixedAmount', parseFloat(e.target.value) || 0)
                      }
                      placeholder="0"
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-emerald-400"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveTier(index)}
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: Bộ lọc đối tượng đại lý */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-800/80 pb-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <Filter className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">3. Bộ lọc đối tượng Đại lý áp dụng</h2>
            <p className="text-xs text-slate-400">
              Lọc theo loại đại lý, hạng hội viên, khu vực địa lý 63 tỉnh thành hoặc chọn từ danh sách Đại lý
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Loại đại lý tham gia</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'ALL', label: 'Tất cả đại lý' },
                { id: 'WHOLESALE', label: 'Đại lý sỉ (WHOLESALE)' },
                { id: 'RETAIL', label: 'Đại lý lẻ (RETAIL)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAgencyTypeOption(opt.id)}
                  className={`p-3 rounded-xl border text-xs font-medium text-center transition-all ${
                    agencyTypeOption === opt.id
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Hạng hội viên áp dụng</label>
            <div className="flex flex-wrap gap-2">
              {['ALL', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'].map((rank) => {
                const active = selectedRanks.includes(rank);
                return (
                  <button
                    key={rank}
                    type="button"
                    onClick={() => toggleRank(rank)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {rank === 'ALL' ? 'Tất cả các hạng' : rank}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Province selector */}
          <div className="md:col-span-2">
            <ProvincePicker
              value={provincesInput}
              onChange={setProvincesInput}
            />
          </div>

          {/* Whitelist Agency Selector */}
          <div className="md:col-span-2">
            <AgencyPicker
              label="Whitelist - Chỉ định Đại lý cụ thể"
              description="Chọn trực tiếp từ danh sách đại lý (tìm theo tên, mã, số điện thoại, biệt danh). Bỏ trống nếu áp dụng chung theo bộ lọc ở trên."
              placeholder="Gõ để tìm và chọn đại lý vào Whitelist..."
              selectedIds={whitelistIds}
              onChange={setWhitelistIds}
              agencies={agencies}
              variant="whitelist"
            />
          </div>

          {/* Blacklist Agency Selector */}
          <div className="md:col-span-2">
            <AgencyPicker
              label="Blacklist - Loại trừ Đại lý"
              description="Chọn các đại lý tuyệt đối KHÔNG được tham gia chương trình này (tìm theo tên, mã, SĐT)."
              placeholder="Gõ để tìm và chọn đại lý cần loại trừ vào Blacklist..."
              selectedIds={blacklistIds}
              onChange={setBlacklistIds}
              agencies={agencies}
              variant="blacklist"
            />
          </div>
        </div>
      </div>

      {/* Section 4: Sản phẩm không được hưởng hoa hồng / loại trừ */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">4. Sản phẩm & Danh mục loại trừ (Không hưởng chiết khấu)</h2>
              <p className="text-xs text-slate-400">
                Chọn sản phẩm, danh mục hoặc thương hiệu để loại khỏi doanh số tính thưởng
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddExclusion}
            className="inline-flex items-center px-3 py-1.5 bg-rose-950/60 border border-rose-700/50 hover:bg-rose-900/80 text-rose-300 rounded-xl text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Thêm loại trừ
          </button>
        </div>

        {/* System auto rule notification */}
        <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl flex items-start space-x-3">
          <HelpCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-amber-300">Cơ chế loại trừ hệ thống:</p>
            <p>
              Tất cả sản phẩm có thiết lập <span className="text-rose-400 font-mono">commissionEligible = false</span> trong danh mục sản phẩm sẽ tự động bị loại khỏi doanh số tính thưởng của tất cả các chương trình chiết khấu.
            </p>
            <p className="text-slate-400">
              Bạn có thể thêm các ngoại lệ riêng cho chương trình này bằng cách chọn trực tiếp Sản phẩm, Danh mục hoặc Thương hiệu từ danh sách bên dưới:
            </p>
          </div>
        </div>

        {exclusions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950 text-slate-400 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-3 py-3 w-44">Loại đối tượng</th>
                  <th className="px-3 py-3">Chọn đối tượng từ danh sách</th>
                  <th className="px-3 py-3 w-56">Lý do loại trừ</th>
                  <th className="px-3 py-3 w-12 text-center">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {exclusions.map((ex, idx) => {
                  const currentOptions =
                    ex.exclusionType === 'PRODUCT'
                      ? productOptions
                      : ex.exclusionType === 'CATEGORY'
                      ? categoryOptions
                      : brandOptions;

                  const placeholderText =
                    ex.exclusionType === 'PRODUCT'
                      ? 'Tìm và chọn sản phẩm...'
                      : ex.exclusionType === 'CATEGORY'
                      ? 'Chọn danh mục sản phẩm...'
                      : 'Chọn thương hiệu...';

                  return (
                    <tr key={idx} className="hover:bg-slate-800/20">
                      <td className="px-3 py-3 align-top">
                        <select
                          value={ex.exclusionType}
                          onChange={(e) =>
                            handleUpdateExclusion(
                              idx,
                              'exclusionType',
                              e.target.value as RebateExclusionType
                            )
                          }
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
                        >
                          <option value="PRODUCT">Sản phẩm cụ thể</option>
                          <option value="CATEGORY">Danh mục sản phẩm</option>
                          <option value="BRAND">Thương hiệu</option>
                        </select>
                      </td>

                      <td className="px-3 py-3 align-top">
                        <div className="space-y-1">
                          <SearchableSelect
                            options={currentOptions}
                            value={ex.targetId}
                            onChange={(val) => handleSelectExclusionTarget(idx, val)}
                            placeholder={placeholderText}
                            size="sm"
                          />
                          {ex.targetId && (
                            <span className="text-[10px] text-slate-500 font-mono">
                              ID: #{ex.targetId}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3 align-top">
                        <input
                          type="text"
                          value={ex.reason || ''}
                          onChange={(e) => handleUpdateExclusion(idx, 'reason', e.target.value)}
                          placeholder="Lý do loại trừ"
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300"
                        />
                      </td>

                      <td className="px-3 py-3 text-center align-top">
                        <button
                          type="button"
                          onClick={() => handleRemoveExclusion(idx)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submit footer */}
      <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
        <Link
          href="/promotions/rebates"
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-colors"
        >
          Hủy bỏ
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-medium rounded-xl text-sm shadow-lg shadow-orange-500/20 disabled:opacity-50 transition-all"
        >
          <Save className="w-4 h-4 mr-2" />
          {submitting ? 'Đang lưu...' : isEdit ? 'Cập nhật chương trình' : 'Lưu chương trình'}
        </button>
      </div>
    </form>
  );
}
