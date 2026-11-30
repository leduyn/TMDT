'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import {
  bannerApi,
  uploadApi,
  BannerActionType,
  BannerAudienceMode,
  BannerAudienceRuleDTO,
  BannerDisplayMode,
  BannerSizeMode,
  BannerFilterOptionsDTO,
  BannerFrequencyType,
  BannerMatchMode,
  BannerMediaType,
  BannerPlacementType,
  BannerPlatform,
  BannerRequest,
  BannerSlideDTO,
  AudiencePreviewResponse,
} from '@/lib/api';
import PageHeader from '@/components/ui/PageHeader';
import {
  Save,
  Upload,
  Users,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Video as VideoIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }> | { id: string };
}

const EMPTY_RULE: BannerAudienceRuleDTO = {
  roles: [],
  agencyTypes: [],
  rankLevels: [],
  customerGroupIds: [],
  provinces: [],
  agencyStatuses: [],
  customerStatuses: [],
  hasHmn: null,
  minHmnAmount: null,
  includedUserIds: [],
  excludedUserIds: [],
  includedAgencyIds: [],
  excludedAgencyIds: [],
};

const EMPTY_SLIDE = (order = 0): BannerSlideDTO => ({
  slideOrder: order,
  mediaType: 'IMAGE',
  imageUrl: '',
  mobileImageUrl: '',
  videoUrl: '',
  title: '',
  subtitle: '',
  description: '',
  ctaLabel: 'Xem ngay',
  actionType: 'NONE',
  actionTarget: '',
  active: true,
});

const MOBILE_PAGE_KEYS = [
  { key: 'Welcome', label: 'Chọn người mua (Welcome)' },
  { key: 'Home', label: 'Trang chủ (Home)' },
  { key: 'Categories', label: 'Danh mục (Categories)' },
  { key: 'CategoryProducts', label: 'SP theo danh mục' },
  { key: 'ProductList', label: 'Danh sách SP (ProductList)' },
  { key: 'ProductDetail', label: 'Chi tiết SP (ProductDetail)' },
  { key: 'Cart', label: 'Giỏ hàng (Cart)' },
  { key: 'Checkout', label: 'Thanh toán (Checkout)' },
  { key: 'Debt', label: 'Công nợ (Debt)' },
  { key: 'Promotions', label: 'Khuyến mãi (Promotions)' },
  { key: 'Notifications', label: 'Thông báo (Notifications)' },
  { key: 'Profile', label: 'Cá nhân (Profile)' },
];

const ROLE_OPTIONS = [
  { value: 'AGENCY', label: 'Đại lý (AGENCY)' },
  { value: 'AGENCY_STAFF', label: 'Nhân viên ĐL (AGENCY_STAFF)' },
  { value: 'CUSTOMER', label: 'Khách hàng (CUSTOMER)' },
  { value: 'COMPANY', label: 'Công ty (COMPANY)' },
];

const AGENCY_TYPE_OPTIONS = [
  { value: 'WHOLESALE', label: 'Bán sỉ (WHOLESALE)' },
  { value: 'RETAIL', label: 'Bán lẻ (RETAIL)' },
];

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'ACTIVE' },
  { value: 'PENDING', label: 'PENDING' },
  { value: 'REJECTED', label: 'REJECTED' },
];

export default function BannerDetailPage({ params }: PageProps) {
  const resolvedParams = 'then' in params ? use(params as Promise<{ id: string }>) : params as { id: string };
  const bannerId = resolvedParams.id;
  const isNew = bannerId === 'new';
  const router = useRouter();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<number | null>(null);
  const [activeSlidePreviewIdx, setActiveSlidePreviewIdx] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const [previewResult, setPreviewResult] = useState<AudiencePreviewResponse | null>(null);
  const [options, setOptions] = useState<BannerFilterOptionsDTO>({
    customerGroups: [],
    provinces: [],
    rankLevels: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'],
    agencies: [],
    users: [],
  });

  const [form, setForm] = useState<BannerRequest>({
    title: '',
    subtitle: '',
    description: '',
    imageUrl: '',
    mobileImageUrl: '',
    ctaLabel: 'Xem ngay',
    actionType: 'NONE',
    actionTarget: '',
    placementType: 'HOME',
    slotCode: 'HOME_HERO',
    pageKey: '',
    contextTargetId: '',
    displayMode: 'CAROUSEL',
    sizeMode: 'DEFAULT',
    bannerWidth: 320,
    bannerHeight: 460,
    aspectRatio: '3:4',
    widthPercent: 90,
    platform: 'MOBILE',
    priority: 10,
    active: true,
    startDate: null,
    endDate: null,
    frequencyType: 'ALWAYS',
    cooldownHours: 24,
    maxImpressionsPerUser: null,
    delaySeconds: 0,
    dismissible: true,
    autoPlay: false,
    slideIntervalSeconds: 4,
    slides: [EMPTY_SLIDE(0)],
    audienceMode: 'ALL',
    conditionMatchMode: 'ALL',
    audienceRule: { ...EMPTY_RULE },
  });

  const [provinceSearch, setProvinceSearch] = useState('');
  const [agencySearch, setAgencySearch] = useState('');

  const isAdmin = user?.roles?.some(r => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r));

  useEffect(() => {
    loadInitial();
  }, []);

  const loadInitial = async () => {
    setIsLoading(true);
    try {
      const opts = await bannerApi.getFilterOptions();
      if (opts) setOptions(opts);

      if (!isNew) {
        const data = await bannerApi.getById(Number(bannerId));
        const loadedSlides: BannerSlideDTO[] =
          data.slides && data.slides.length > 0
            ? data.slides.map((s, idx) => ({
                ...EMPTY_SLIDE(idx),
                ...s,
                slideOrder: s.slideOrder ?? idx,
                mediaType: s.mediaType || 'IMAGE',
                actionType: s.actionType || 'NONE',
                active: s.active ?? true,
              }))
            : [
                {
                  ...EMPTY_SLIDE(0),
                  imageUrl: data.imageUrl || '',
                  mobileImageUrl: data.mobileImageUrl || '',
                  title: data.title || '',
                  subtitle: data.subtitle || '',
                  description: data.description || '',
                  ctaLabel: data.ctaLabel || '',
                  actionType: data.actionType || 'NONE',
                  actionTarget: data.actionTarget || '',
                },
              ];

        setForm({
          title: data.title,
          subtitle: data.subtitle || '',
          description: data.description || '',
          imageUrl: data.imageUrl || '',
          mobileImageUrl: data.mobileImageUrl || '',
          ctaLabel: data.ctaLabel || '',
          actionType: data.actionType,
          actionTarget: data.actionTarget || '',
          placementType: data.placementType,
          slotCode: data.slotCode || '',
          pageKey: data.pageKey || '',
          contextTargetId: data.contextTargetId || '',
          displayMode: data.displayMode,
          sizeMode: data.sizeMode || 'DEFAULT',
          bannerWidth: data.bannerWidth ?? 320,
          bannerHeight: data.bannerHeight ?? 460,
          aspectRatio: data.aspectRatio || '3:4',
          widthPercent: data.widthPercent ?? 90,
          platform: data.platform,
          priority: data.priority,
          active: data.active,
          startDate: data.startDate ? data.startDate.slice(0, 16) : null,
          endDate: data.endDate ? data.endDate.slice(0, 16) : null,
          frequencyType: data.frequencyType,
          cooldownHours: data.cooldownHours ?? 24,
          maxImpressionsPerUser: data.maxImpressionsPerUser ?? null,
          delaySeconds: data.delaySeconds ?? 0,
          dismissible: data.dismissible,
          autoPlay: Boolean(data.autoPlay),
          slideIntervalSeconds: data.slideIntervalSeconds ?? 4,
          slides: loadedSlides,
          audienceMode: data.audienceMode,
          conditionMatchMode: data.conditionMatchMode,
          audienceRule: { ...EMPTY_RULE, ...(data.audienceRule || {}) },
        });
      }
    } catch (err) {
      console.error('Failed to load banner form data', err);
    } finally {
      setIsLoading(false);
    }
  };

  const rule = form.audienceRule || EMPTY_RULE;

  const updateRule = (patch: Partial<BannerAudienceRuleDTO>) => {
    setForm(prev => ({
      ...prev,
      audienceRule: { ...(prev.audienceRule || EMPTY_RULE), ...patch },
    }));
  };

  const toggleStringItem = (field: keyof BannerAudienceRuleDTO, value: string) => {
    const current = (rule[field] as string[]) || [];
    const exists = current.includes(value);
    updateRule({
      [field]: exists ? current.filter(v => v !== value) : [...current, value],
    });
  };

  const toggleNumberItem = (field: keyof BannerAudienceRuleDTO, value: number) => {
    const current = (rule[field] as number[]) || [];
    const exists = current.includes(value);
    updateRule({
      [field]: exists ? current.filter(v => v !== value) : [...current, value],
    });
  };

  const handlePlacementChange = (placement: BannerPlacementType) => {
    let displayMode: BannerDisplayMode = form.displayMode;
    let frequencyType: BannerFrequencyType = form.frequencyType;
    let audienceMode: BannerAudienceMode = form.audienceMode;

    if (placement === 'APP_LAUNCH_PRE_AUTH') {
      displayMode = 'POPUP_MODAL';
      frequencyType = 'ONCE_PER_SESSION';
      audienceMode = 'GUEST_ONLY';
    } else if (placement === 'APP_LAUNCH_POST_AUTH') {
      displayMode = 'POPUP_MODAL';
      frequencyType = 'ONCE_PER_DAY';
      if (audienceMode === 'GUEST_ONLY') audienceMode = 'ALL';
    } else if (placement === 'HOME') {
      displayMode = 'CAROUSEL';
      frequencyType = 'ALWAYS';
      if (audienceMode === 'GUEST_ONLY') audienceMode = 'ALL';
    } else if (placement === 'PAGE_OPEN') {
      displayMode = 'POPUP_MODAL';
      frequencyType = 'ONCE_PER_DAY';
      if (audienceMode === 'GUEST_ONLY') audienceMode = 'ALL';
    }

    setForm(prev => {
      const nextSlides =
        placement === 'HOME' && prev.slides && prev.slides.length > 1
          ? prev.slides.slice(0, 1).map((s, i) => ({ ...s, slideOrder: i }))
          : prev.slides;
      return {
        ...prev,
        placementType: placement,
        displayMode,
        frequencyType,
        audienceMode,
        slides: nextSlides,
      };
    });
    if (placement === 'HOME') {
      setActiveSlidePreviewIdx(0);
    }
  };

  const slidesList = form.slides && form.slides.length > 0 ? form.slides : [EMPTY_SLIDE(0)];

  const updateSlide = (idx: number, patch: Partial<BannerSlideDTO>) => {
    setForm(prev => {
      const current = prev.slides && prev.slides.length > 0 ? [...prev.slides] : [EMPTY_SLIDE(0)];
      current[idx] = { ...current[idx], ...patch, slideOrder: idx };
      return { ...prev, slides: current };
    });
  };

  const addSlide = () => {
    if (form.placementType === 'HOME') return;
    setForm(prev => {
      const current = prev.slides ? [...prev.slides] : [];
      const next = [...current, EMPTY_SLIDE(current.length)];
      return { ...prev, slides: next };
    });
    setActiveSlidePreviewIdx(slidesList.length);
  };

  const moveSlide = (idx: number, delta: number) => {
    setForm(prev => {
      const current = prev.slides ? [...prev.slides] : [];
      const target = idx + delta;
      if (target < 0 || target >= current.length) return prev;
      const temp = current[idx];
      current[idx] = current[target];
      current[target] = temp;
      return {
        ...prev,
        slides: current.map((s, i) => ({ ...s, slideOrder: i })),
      };
    });
  };

  const removeSlide = (idx: number) => {
    if (slidesList.length <= 1) return;
    setForm(prev => {
      const current = (prev.slides || []).filter((_, i) => i !== idx);
      return {
        ...prev,
        slides: current.map((s, i) => ({ ...s, slideOrder: i })),
      };
    });
    setActiveSlidePreviewIdx(prev => Math.max(0, Math.min(prev, slidesList.length - 2)));
  };

  const handleUploadSlideMedia = async (
    e: React.ChangeEvent<HTMLInputElement>,
    idx: number,
    targetField: 'media' | 'poster'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSlideIdx(idx);
    try {
      const res = await uploadApi.uploadMedia(file);
      if (targetField === 'poster') {
        updateSlide(idx, { imageUrl: res.url });
      } else {
        updateSlide(idx, {
          mediaType: res.mediaType,
          imageUrl: res.mediaType === 'IMAGE' ? res.url : slidesList[idx]?.imageUrl || '',
          videoUrl: res.mediaType === 'VIDEO' ? res.url : slidesList[idx]?.videoUrl || '',
        });
      }
    } catch (err: any) {
      alert(err.message || 'Upload thất bại');
    } finally {
      setUploadingSlideIdx(null);
      e.target.value = '';
    }
  };

  const handlePreviewAudience = async () => {
    setPreviewing(true);
    try {
      const res = await bannerApi.previewAudience({
        placementType: form.placementType,
        audienceMode: form.audienceMode,
        conditionMatchMode: form.conditionMatchMode,
        audienceRule: form.audienceRule,
      });
      setPreviewResult(res);
    } catch (err: any) {
      alert(err.message || 'Không thể ước lượng đối tượng');
    } finally {
      setPreviewing(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      alert('Vui lòng nhập tiêu đề banner');
      return;
    }

    const effectiveSlides = (form.slides && form.slides.length > 0 ? form.slides : []).map((s, idx) => ({
      ...s,
      slideOrder: idx,
    }));
    if (effectiveSlides.length === 0) {
      alert('Banner cần ít nhất 1 slide');
      return;
    }
    if (form.placementType === 'HOME' && effectiveSlides.length > 1) {
      alert('Banner Trang chủ (HOME) chỉ cho phép tối đa 1 slide (1 hình ảnh hoặc 1 video)');
      return;
    }
    for (let i = 0; i < effectiveSlides.length; i++) {
      const slide = effectiveSlides[i];
      if (slide.mediaType === 'VIDEO') {
        if (!slide.videoUrl?.trim()) {
          alert(`Slide #${i + 1} đang chọn Video, vui lòng tải lên hoặc nhập URL video`);
          return;
        }
      } else {
        if (!slide.imageUrl?.trim()) {
          alert(`Slide #${i + 1} đang chọn Hình ảnh, vui lòng tải lên hoặc nhập URL ảnh`);
          return;
        }
      }
    }
    if (form.placementType === 'PAGE_OPEN' && !form.pageKey?.trim()) {
      alert('Vui lòng chọn hoặc nhập mã trang (pageKey) cho banner Khi mở trang');
      return;
    }

    const isAppLaunch =
      form.placementType === 'APP_LAUNCH_PRE_AUTH' ||
      form.placementType === 'APP_LAUNCH_POST_AUTH';
    if (isAppLaunch && form.sizeMode === 'FIXED_WH') {
      if (!form.bannerWidth || form.bannerWidth <= 0 || !form.bannerHeight || form.bannerHeight <= 0) {
        alert('Vui lòng nhập chiều rộng (W) và chiều cao (H) hợp lệ lớn hơn 0');
        return;
      }
    }
    if (isAppLaunch && form.sizeMode === 'ASPECT_RATIO') {
      const ratioMatch = /^\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)\s*$/.exec(form.aspectRatio || '');
      if (!ratioMatch || Number(ratioMatch[1]) <= 0 || Number(ratioMatch[2]) <= 0) {
        alert('Vui lòng nhập tỷ lệ đúng định dạng W:H (VD: 9:16, 3:4, 16:9)');
        return;
      }
    }

    const firstSlide = effectiveSlides[0];
    const payload: BannerRequest = {
      ...form,
      imageUrl: firstSlide?.imageUrl?.trim() || firstSlide?.videoUrl?.trim() || '',
      subtitle: form.subtitle || firstSlide?.subtitle || '',
      description: form.description || firstSlide?.description || '',
      ctaLabel: firstSlide?.ctaLabel || form.ctaLabel || '',
      actionType: firstSlide?.actionType || form.actionType || 'NONE',
      actionTarget: firstSlide?.actionTarget || form.actionTarget || '',
      slides: effectiveSlides,
      startDate: form.startDate ? (form.startDate.length === 16 ? `${form.startDate}:00` : form.startDate) : null,
      endDate: form.endDate ? (form.endDate.length === 16 ? `${form.endDate}:00` : form.endDate) : null,
    };

    setSaving(true);
    try {
      if (isNew) {
        await bannerApi.create(payload);
        router.push('/admin/banners');
      } else {
        await bannerApi.update(Number(bannerId), payload);
        alert('Đã lưu cấu hình banner');
      }
    } catch (err: any) {
      alert(err.message || 'Lỗi khi lưu banner');
    } finally {
      setSaving(false);
    }
  };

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

  const filteredProvinces = options.provinces.filter(p =>
    p.toLowerCase().includes(provinceSearch.toLowerCase())
  );

  const filteredAgencies = options.agencies.filter(a =>
    a.label.toLowerCase().includes(agencySearch.toLowerCase())
  );

  return (
    <>
      <Navbar />
      <main className="main-content bg-grid">
        <div className="flex items-center justify-between gap-4 mb-4">
          <button className="btn-outline" onClick={() => router.push('/admin/banners')}>
            <ArrowLeft size={16} /> Quay lại danh sách
          </button>
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={16} /> {saving ? 'Đang lưu...' : isNew ? 'Tạo banner' : 'Lưu thay đổi'}
          </button>
        </div>

        <PageHeader
          title={isNew ? 'Tạo Banner mới' : `Chỉnh sửa Banner #${bannerId}`}
          subtitle="Thiết lập nội dung, vị trí kích hoạt và bộ lọc đối tượng hiển thị"
          icon="Megaphone"
        />

        {isLoading ? (
          <div className="glass-card p-8 text-center text-sm text-[var(--text-secondary)]">
            Đang tải cấu hình...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 columns: Form sections */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              {/* 1. Content & Slides */}
              <section className="glass-card p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div>
                    <h2 className="text-base font-bold text-white">
                      1. Nội dung & Danh sách Slide ({slidesList.length})
                    </h2>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {form.placementType === 'HOME'
                        ? 'Trang chủ (HOME) chỉ cho phép 1 slide (1 hình ảnh hoặc 1 video).'
                        : 'Popup hỗ trợ nhiều slide. Mỗi slide có ảnh/video, nội dung và hành động riêng.'}
                    </p>
                  </div>
                  {form.placementType !== 'HOME' && (
                    <button
                      type="button"
                      onClick={addSlide}
                      className="btn-outline text-xs py-1.5 px-3 flex items-center gap-1.5"
                    >
                      <Plus size={14} /> Thêm Slide
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">
                    Tên / Tiêu đề chiến dịch Banner *
                  </label>
                  <input
                    className="input-field w-full"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    placeholder="VD: Ưu đãi độc quyền Đại lý Vàng tháng 11"
                  />
                </div>

                {form.placementType !== 'HOME' && (
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(form.autoPlay)}
                        onChange={e => setForm({ ...form, autoPlay: e.target.checked })}
                      />
                      <span>
                        Tự động chuyển slide (Auto-play)
                        <span className="text-[11px] text-[var(--text-secondary)] ml-1.5">
                          (Mặc định tắt — người dùng vuốt tay)
                        </span>
                      </span>
                    </label>
                    {form.autoPlay && (
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-[var(--text-secondary)]">Đổi slide sau (giây):</label>
                        <input
                          type="number"
                          min={2}
                          max={30}
                          className="input-field w-20 py-1 text-xs"
                          value={form.slideIntervalSeconds ?? 4}
                          onChange={e =>
                            setForm({
                              ...form,
                              slideIntervalSeconds: Math.max(2, Number(e.target.value) || 4),
                            })
                          }
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  {slidesList.map((slide, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition-colors ${
                        activeSlidePreviewIdx === idx
                          ? 'bg-indigo-500/10 border-indigo-400/50'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveSlidePreviewIdx(idx)}
                            className="text-xs font-bold text-white hover:text-indigo-300"
                          >
                            Slide #{idx + 1}
                          </button>
                          <div className="flex rounded-lg overflow-hidden border border-white/10">
                            <button
                              type="button"
                              onClick={() => updateSlide(idx, { mediaType: 'IMAGE' })}
                              className={`px-2.5 py-1 text-[11px] flex items-center gap-1 ${
                                slide.mediaType !== 'VIDEO'
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-black/25 text-[var(--text-secondary)]'
                              }`}
                            >
                              <ImageIcon size={12} /> Ảnh
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSlide(idx, { mediaType: 'VIDEO' })}
                              className={`px-2.5 py-1 text-[11px] flex items-center gap-1 ${
                                slide.mediaType === 'VIDEO'
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-black/25 text-[var(--text-secondary)]'
                              }`}
                            >
                              <VideoIcon size={12} /> Video
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label className="flex items-center gap-1 text-[11px] text-white/80 mr-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={slide.active !== false}
                              onChange={e => updateSlide(idx, { active: e.target.checked })}
                            />
                            Bật
                          </label>
                          {slidesList.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSlide(idx, -1)}
                                title="Di chuyển lên"
                                className="p-1.5 rounded bg-black/25 border border-white/10 text-white/80 disabled:opacity-30"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === slidesList.length - 1}
                                onClick={() => moveSlide(idx, 1)}
                                title="Di chuyển xuống"
                                className="p-1.5 rounded bg-black/25 border border-white/10 text-white/80 disabled:opacity-30"
                              >
                                <ArrowDown size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSlide(idx)}
                                title="Xóa slide"
                                className="p-1.5 rounded bg-red-500/15 border border-red-400/30 text-red-300 hover:bg-red-500/25"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {slide.mediaType === 'VIDEO' ? (
                          <>
                            <div className="md:col-span-2">
                              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                                Video Banner (MP4 / WEBM / MOV) *
                              </label>
                              <div className="flex gap-2">
                                <input
                                  className="input-field flex-1"
                                  value={slide.videoUrl || ''}
                                  onChange={e => updateSlide(idx, { videoUrl: e.target.value })}
                                  placeholder="URL video hoặc tải lên (/uploads/banners/...)"
                                />
                                <label className="btn-outline cursor-pointer flex items-center gap-1.5 shrink-0">
                                  <Upload size={14} />
                                  {uploadingSlideIdx === idx ? 'Đang tải...' : 'Tải video'}
                                  <input
                                    type="file"
                                    accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                                    className="hidden"
                                    onChange={e => handleUploadSlideMedia(e, idx, 'media')}
                                  />
                                </label>
                              </div>
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                                Ảnh bìa / Poster Video (tùy chọn)
                              </label>
                              <div className="flex gap-2">
                                <input
                                  className="input-field flex-1"
                                  value={slide.imageUrl || ''}
                                  onChange={e => updateSlide(idx, { imageUrl: e.target.value })}
                                  placeholder="URL ảnh bìa khi video đang tải (tùy chọn)"
                                />
                                <label className="btn-outline cursor-pointer flex items-center gap-1.5 shrink-0">
                                  <Upload size={14} /> Tải ảnh bìa
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={e => handleUploadSlideMedia(e, idx, 'poster')}
                                  />
                                </label>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="md:col-span-2">
                            <label className="block text-xs text-[var(--text-secondary)] mb-1">
                              Hình ảnh Slide #{idx + 1} *
                            </label>
                            <div className="flex gap-2">
                              <input
                                className="input-field flex-1"
                                value={slide.imageUrl || ''}
                                onChange={e => updateSlide(idx, { imageUrl: e.target.value })}
                                placeholder="URL ảnh hoặc tải lên (/uploads/banners/...)"
                              />
                              <label className="btn-outline cursor-pointer flex items-center gap-1.5 shrink-0">
                                <Upload size={14} />
                                {uploadingSlideIdx === idx ? 'Đang tải...' : 'Tải ảnh'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={e => handleUploadSlideMedia(e, idx, 'media')}
                                />
                              </label>
                            </div>
                          </div>
                        )}

                        <div>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">
                            Tiêu đề hiển thị (để trống = dùng tiêu đề chiến dịch)
                          </label>
                          <input
                            className="input-field w-full"
                            value={slide.title || ''}
                            onChange={e => updateSlide(idx, { title: e.target.value })}
                            placeholder={form.title || 'Tiêu đề slide...'}
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">
                            Nhãn phụ / Badge (Subtitle)
                          </label>
                          <input
                            className="input-field w-full"
                            value={slide.subtitle || ''}
                            onChange={e => updateSlide(idx, { subtitle: e.target.value })}
                            placeholder="VD: ƯU ĐÃI ĐẶC BIỆT"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">
                            Chữ nút bấm (CTA Label)
                          </label>
                          <input
                            className="input-field w-full"
                            value={slide.ctaLabel || ''}
                            onChange={e => updateSlide(idx, { ctaLabel: e.target.value })}
                            placeholder="VD: Xem chi tiết"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">
                            Mô tả ngắn
                          </label>
                          <input
                            className="input-field w-full"
                            value={slide.description || ''}
                            onChange={e => updateSlide(idx, { description: e.target.value })}
                            placeholder="Mô tả nội dung slide..."
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">
                            Hành động khi nhấn (Action Type)
                          </label>
                          <select
                            className="input-field w-full"
                            value={slide.actionType || 'NONE'}
                            onChange={e => updateSlide(idx, { actionType: e.target.value as BannerActionType })}
                          >
                            <option value="NONE">Không hành động (Chỉ xem)</option>
                            <option value="SCREEN">Mở màn hình trong App</option>
                            <option value="PRODUCT">Mở chi tiết Sản phẩm (ID)</option>
                            <option value="CATEGORY">Mở Danh mục (ID)</option>
                            <option value="PROMOTION">Mở Khuyến mãi</option>
                            <option value="URL">Mở liên kết ngoài (URL)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs text-[var(--text-secondary)] mb-1">
                            Đích điều hướng (Action Target)
                          </label>
                          <input
                            className="input-field w-full"
                            value={slide.actionTarget || ''}
                            onChange={e => updateSlide(idx, { actionTarget: e.target.value })}
                            placeholder={
                              slide.actionType === 'SCREEN'
                                ? 'VD: Promotions, ProductList, Debt, Register'
                                : slide.actionType === 'PRODUCT'
                                ? 'Nhập ID sản phẩm, VD: 12'
                                : slide.actionType === 'URL'
                                ? 'https://...'
                                : 'Tùy chọn'
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 2. Placement & Frequency */}
              <section className="glass-card p-6 flex flex-col gap-4">
                <h2 className="text-base font-bold text-white border-b border-white/10 pb-2">
                  2. Ngữ cảnh, Vị trí & Tần suất hiển thị
                </h2>

                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-2">
                    Ngữ cảnh kích hoạt *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        key: 'APP_LAUNCH_PRE_AUTH' as BannerPlacementType,
                        title: 'Khởi chạy App (Trước ĐN/ĐK)',
                        desc: 'Hiện ngay khi load xong app, ở màn Đăng nhập / Đăng ký',
                      },
                      {
                        key: 'APP_LAUNCH_POST_AUTH' as BannerPlacementType,
                        title: 'Khởi chạy App (Sau đăng nhập)',
                        desc: 'Hiện ngay sau khi đăng nhập thành công (lọc theo user)',
                      },
                      {
                        key: 'HOME' as BannerPlacementType,
                        title: 'Giao diện Trang chủ',
                        desc: 'Hiển thị trực tiếp trên Slider/Banner của HomeScreen',
                      },
                      {
                        key: 'PAGE_OPEN' as BannerPlacementType,
                        title: 'Khi mở trang / màn hình',
                        desc: 'Bật popup hoặc thanh banner khi mở đúng trang chỉ định',
                      },
                    ].map(opt => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handlePlacementChange(opt.key)}
                        className={`text-left p-3 rounded-xl border transition ${
                          form.placementType === opt.key
                            ? 'bg-indigo-500/20 border-indigo-400 text-white'
                            : 'bg-white/5 border-white/10 text-[var(--text-secondary)] hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-semibold text-white">{opt.title}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {(form.placementType === 'APP_LAUNCH_PRE_AUTH' || form.placementType === 'APP_LAUNCH_POST_AUTH') && (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-3">
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-2">
                        Kích thước Banner khi khởi chạy App
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { key: 'DEFAULT' as BannerSizeMode, label: 'Mặc định Card' },
                          { key: 'FULL_SCREEN' as BannerSizeMode, label: 'Full Screen' },
                          { key: 'FIXED_WH' as BannerSizeMode, label: 'Kích thước W × H' },
                          { key: 'ASPECT_RATIO' as BannerSizeMode, label: 'Theo tỷ lệ W:H' },
                        ].map(item => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => setForm({ ...form, sizeMode: item.key })}
                            className={`px-3 py-2 rounded-lg text-xs font-medium border transition ${
                              form.sizeMode === item.key
                                ? 'bg-indigo-500/25 border-indigo-400 text-white'
                                : 'bg-black/20 border-white/10 text-[var(--text-secondary)] hover:bg-white/10'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {form.sizeMode === 'FULL_SCREEN' && (
                      <div className="text-[11px] text-indigo-300 bg-indigo-500/10 border border-indigo-500/25 rounded-lg px-3 py-2">
                        Banner sẽ hiển thị tràn toàn màn hình điện thoại (100% chiều rộng & chiều cao), nút đóng nổi ở góc trên bên phải.
                      </div>
                    )}

                    {form.sizeMode === 'FIXED_WH' && (
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-[var(--text-secondary)] mb-1">
                              Chiều rộng W (dp/px) *
                            </label>
                            <input
                              type="number"
                              min={120}
                              className="input-field w-full"
                              value={form.bannerWidth ?? ''}
                              onChange={e =>
                                setForm({
                                  ...form,
                                  bannerWidth: e.target.value ? Number(e.target.value) : null,
                                })
                              }
                              placeholder="VD: 320"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-[var(--text-secondary)] mb-1">
                              Chiều cao H (dp/px) *
                            </label>
                            <input
                              type="number"
                              min={120}
                              className="input-field w-full"
                              value={form.bannerHeight ?? ''}
                              onChange={e =>
                                setForm({
                                  ...form,
                                  bannerHeight: e.target.value ? Number(e.target.value) : null,
                                })
                              }
                              placeholder="VD: 460"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-[var(--text-secondary)] mr-1">Gợi ý nhanh:</span>
                          {[
                            { w: 300, h: 250 },
                            { w: 320, h: 460 },
                            { w: 340, h: 340 },
                            { w: 340, h: 540 },
                          ].map(preset => (
                            <button
                              key={`${preset.w}x${preset.h}`}
                              type="button"
                              onClick={() =>
                                setForm({ ...form, bannerWidth: preset.w, bannerHeight: preset.h })
                              }
                              className="px-2 py-1 rounded text-[11px] bg-black/25 border border-white/10 text-white/80 hover:border-indigo-400"
                            >
                              {preset.w} × {preset.h}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {form.sizeMode === 'ASPECT_RATIO' && (
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-[var(--text-secondary)] mb-1">
                              Tỷ lệ (W:H) *
                            </label>
                            <input
                              className="input-field w-full"
                              value={form.aspectRatio || ''}
                              onChange={e => setForm({ ...form, aspectRatio: e.target.value })}
                              placeholder="VD: 3:4, 9:16, 16:9, 1:1"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-[var(--text-secondary)] mb-1">
                              Độ rộng (% màn hình, 50–100%)
                            </label>
                            <input
                              type="number"
                              min={50}
                              max={100}
                              className="input-field w-full"
                              value={form.widthPercent ?? 90}
                              onChange={e =>
                                setForm({
                                  ...form,
                                  widthPercent: e.target.value
                                    ? Math.min(100, Math.max(50, Number(e.target.value)))
                                    : 90,
                                })
                              }
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-[var(--text-secondary)] mr-1">Tỷ lệ phổ biến:</span>
                          {['9:16', '3:4', '4:5', '1:1', '4:3', '16:9'].map(ratio => (
                            <button
                              key={ratio}
                              type="button"
                              onClick={() => setForm({ ...form, aspectRatio: ratio })}
                              className={`px-2.5 py-1 rounded text-[11px] border ${
                                form.aspectRatio === ratio
                                  ? 'bg-indigo-500/30 border-indigo-400 text-white'
                                  : 'bg-black/25 border-white/10 text-white/80'
                              }`}
                            >
                              {ratio}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {form.placementType === 'PAGE_OPEN' && (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-3">
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Mã màn hình / Trang kích hoạt (pageKey) * — hỗ trợ nhiều trang cách nhau dấu phẩy hoặc *
                      </label>
                      <input
                        className="input-field w-full"
                        value={form.pageKey || ''}
                        onChange={e => setForm({ ...form, pageKey: e.target.value })}
                        placeholder="VD: ProductList, Cart, Debt"
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {MOBILE_PAGE_KEYS.map(item => {
                          const currentKeys = (form.pageKey || '').split(',').map(s => s.trim()).filter(Boolean);
                          const active = currentKeys.includes(item.key);
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => {
                                const next = active
                                  ? currentKeys.filter(k => k !== item.key)
                                  : [...currentKeys, item.key];
                                setForm({ ...form, pageKey: next.join(',') });
                              }}
                              className={`px-2 py-1 rounded text-[11px] border ${
                                active
                                  ? 'bg-indigo-500/30 border-indigo-400 text-white'
                                  : 'bg-black/20 border-white/10 text-[var(--text-secondary)]'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Target ID cụ thể (tùy chọn — VD chỉ hiện khi mở đúng ID sản phẩm/danh mục)
                      </label>
                      <input
                        className="input-field w-full"
                        value={form.contextTargetId || ''}
                        onChange={e => setForm({ ...form, contextTargetId: e.target.value })}
                        placeholder="Để trống để áp dụng cho toàn bộ trang đã chọn"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Kiểu hiển thị
                    </label>
                    <select
                      className="input-field w-full"
                      value={form.displayMode}
                      onChange={e => setForm({ ...form, displayMode: e.target.value as BannerDisplayMode })}
                    >
                      <option value="POPUP_MODAL">Popup Modal</option>
                      <option value="CAROUSEL">Carousel Slider</option>
                      <option value="INLINE_BANNER">Inline Banner</option>
                      <option value="STICKY_STRIP">Thanh thông báo (Strip)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Nền tảng
                    </label>
                    <select
                      className="input-field w-full"
                      value={form.platform}
                      onChange={e => setForm({ ...form, platform: e.target.value as BannerPlatform })}
                    >
                      <option value="MOBILE">Mobile App</option>
                      <option value="ALL">Tất cả (Mobile & Web)</option>
                      <option value="WEB">Web</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Độ ưu tiên (số lớn hiện trước)
                    </label>
                    <input
                      type="number"
                      className="input-field w-full"
                      value={form.priority}
                      onChange={e => setForm({ ...form, priority: Number(e.target.value) || 0 })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Tần suất hiển thị
                    </label>
                    <select
                      className="input-field w-full"
                      value={form.frequencyType}
                      onChange={e => setForm({ ...form, frequencyType: e.target.value as BannerFrequencyType })}
                    >
                      <option value="ALWAYS">Luôn hiển thị</option>
                      <option value="ONCE_PER_SESSION">1 lần / phiên mở app</option>
                      <option value="ONCE_PER_DAY">1 lần / ngày</option>
                      <option value="ONCE_EVER">1 lần duy nhất</option>
                      <option value="COOLDOWN_HOURS">Lặp lại sau X giờ</option>
                    </select>
                  </div>

                  {form.frequencyType === 'COOLDOWN_HOURS' && (
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Số giờ chờ (Cooldown)
                      </label>
                      <input
                        type="number"
                        className="input-field w-full"
                        value={form.cooldownHours ?? 24}
                        onChange={e => setForm({ ...form, cooldownHours: Number(e.target.value) || 24 })}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Giới hạn tổng số lần / user (tùy chọn)
                    </label>
                    <input
                      type="number"
                      className="input-field w-full"
                      value={form.maxImpressionsPerUser ?? ''}
                      onChange={e =>
                        setForm({
                          ...form,
                          maxImpressionsPerUser: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="Không giới hạn"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Độ trễ bật popup (giây)
                    </label>
                    <input
                      type="number"
                      className="input-field w-full"
                      value={form.delaySeconds ?? 0}
                      onChange={e => setForm({ ...form, delaySeconds: Number(e.target.value) || 0 })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Bắt đầu hiển thị
                    </label>
                    <input
                      type="datetime-local"
                      className="input-field w-full"
                      value={form.startDate || ''}
                      onChange={e => setForm({ ...form, startDate: e.target.value || null })}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Kết thúc hiển thị
                    </label>
                    <input
                      type="datetime-local"
                      className="input-field w-full"
                      value={form.endDate || ''}
                      onChange={e => setForm({ ...form, endDate: e.target.value || null })}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 pt-2">
                  <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={e => setForm({ ...form, active: e.target.checked })}
                    />
                    Kích hoạt banner ngay
                  </label>
                  <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.dismissible}
                      onChange={e => setForm({ ...form, dismissible: e.target.checked })}
                    />
                    Cho phép người dùng đóng popup
                  </label>
                </div>
              </section>

              {/* 3. Audience Targeting */}
              <section className="glass-card p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-2">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Users size={18} className="text-indigo-400" />
                    3. Bộ lọc Đối tượng được thấy Banner
                  </h2>
                  <button
                    type="button"
                    className="btn-outline text-xs py-1.5 px-3"
                    onClick={handlePreviewAudience}
                    disabled={previewing}
                  >
                    <Sparkles size={14} /> {previewing ? 'Đang tính...' : 'Ước lượng đối tượng khớp'}
                  </button>
                </div>

                {previewResult && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex flex-col gap-2">
                    <div className="flex items-center gap-2 font-semibold text-emerald-300">
                      <CheckCircle2 size={16} />
                      Khớp {previewResult.totalMatched} đối tượng ({previewResult.matchedAgencies} đại lý · {previewResult.matchedUsers} tài khoản user)
                      {previewResult.includesGuests && ' · Bao gồm khách chưa đăng nhập'}
                    </div>
                    {previewResult.samples.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {previewResult.samples.map((s, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-black/30 text-[11px] text-white/80">
                            [{s.type}] {s.name} ({s.detail})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[var(--text-secondary)] mb-1">
                      Chế độ đối tượng
                    </label>
                    <select
                      className="input-field w-full"
                      value={form.audienceMode}
                      onChange={e => setForm({ ...form, audienceMode: e.target.value as BannerAudienceMode })}
                    >
                      <option value="ALL">Tất cả người dùng (kể cả khách)</option>
                      <option value="GUEST_ONLY">Chỉ khách chưa đăng nhập</option>
                      <option value="AUTHENTICATED_ONLY">Tất cả tài khoản đã đăng nhập</option>
                      <option value="FILTERED">Lọc theo điều kiện chi tiết</option>
                    </select>
                  </div>

                  {form.audienceMode === 'FILTERED' && (
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        Cách kết hợp các điều kiện đã chọn
                      </label>
                      <select
                        className="input-field w-full"
                        value={form.conditionMatchMode}
                        onChange={e => setForm({ ...form, conditionMatchMode: e.target.value as BannerMatchMode })}
                      >
                        <option value="ALL">Thỏa TẤT CẢ nhóm điều kiện (AND)</option>
                        <option value="ANY">Thỏa BẤT KỲ nhóm điều kiện nào (OR)</option>
                      </select>
                    </div>
                  )}
                </div>

                {form.audienceMode === 'FILTERED' && (
                  <div className="flex flex-col gap-4 pt-2">
                    {/* Roles */}
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                        Vai trò (Role) — để trống nếu không giới hạn
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {ROLE_OPTIONS.map(r => {
                          const active = rule.roles.includes(r.value);
                          return (
                            <button
                              key={r.value}
                              type="button"
                              onClick={() => toggleStringItem('roles', r.value)}
                              className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                                active
                                  ? 'bg-indigo-500/25 border-indigo-400 text-white'
                                  : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                              }`}
                            >
                              {r.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Agency Types */}
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                        Loại đại lý (Sỉ / Lẻ)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {AGENCY_TYPE_OPTIONS.map(t => {
                          const active = rule.agencyTypes.includes(t.value);
                          return (
                            <button
                              key={t.value}
                              type="button"
                              onClick={() => toggleStringItem('agencyTypes', t.value)}
                              className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                                active
                                  ? 'bg-indigo-500/25 border-indigo-400 text-white'
                                  : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                              }`}
                            >
                              {t.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Rank Levels */}
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                        Hạng đại lý (Rank)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {options.rankLevels.map(rank => {
                          const active = rule.rankLevels.includes(rank);
                          return (
                            <button
                              key={rank}
                              type="button"
                              onClick={() => toggleStringItem('rankLevels', rank)}
                              className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                                active
                                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                                  : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                              }`}
                            >
                              {rank}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Customer Groups */}
                    {options.customerGroups.length > 0 && (
                      <div>
                        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                          Nhóm khách hàng
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {options.customerGroups.map(cg => {
                            const active = rule.customerGroupIds.includes(cg.id);
                            return (
                              <button
                                key={cg.id}
                                type="button"
                                onClick={() => toggleNumberItem('customerGroupIds', cg.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                                  active
                                    ? 'bg-indigo-500/25 border-indigo-400 text-white'
                                    : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                                }`}
                              >
                                {cg.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Agency Status & HMN */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                          Trạng thái đại lý
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {STATUS_OPTIONS.map(s => {
                            const active = rule.agencyStatuses.includes(s.value);
                            return (
                              <button
                                key={s.value}
                                type="button"
                                onClick={() => toggleStringItem('agencyStatuses', s.value)}
                                className={`px-2.5 py-1 rounded text-xs border ${
                                  active
                                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                    : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                                }`}
                              >
                                {s.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                          Hạn mức nợ (HMN)
                        </label>
                        <select
                          className="input-field w-full"
                          value={rule.hasHmn === null || rule.hasHmn === undefined ? 'ANY' : String(rule.hasHmn)}
                          onChange={e =>
                            updateRule({
                              hasHmn: e.target.value === 'ANY' ? null : e.target.value === 'true',
                            })
                          }
                        >
                          <option value="ANY">Không lọc theo HMN</option>
                          <option value="true">Chỉ ĐL đã cấp HMN</option>
                          <option value="false">Chỉ ĐL chưa có HMN</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                          HMN tối thiểu (VNĐ)
                        </label>
                        <input
                          type="number"
                          className="input-field w-full"
                          value={rule.minHmnAmount ?? ''}
                          onChange={e =>
                            updateRule({
                              minHmnAmount: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          placeholder="Tùy chọn"
                        />
                      </div>
                    </div>

                    {/* Provinces */}
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                        Khu vực / Tỉnh thành ({rule.provinces.length} đã chọn)
                      </label>
                      <input
                        className="input-field w-full mb-2"
                        value={provinceSearch}
                        onChange={e => setProvinceSearch(e.target.value)}
                        placeholder="Tìm tỉnh/thành phố..."
                      />
                      <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-lg bg-black/20 border border-white/10">
                        {filteredProvinces.length === 0 ? (
                          <span className="text-xs text-[var(--text-secondary)]">Không có dữ liệu tỉnh thành</span>
                        ) : (
                          filteredProvinces.map(prov => {
                            const active = rule.provinces.includes(prov);
                            return (
                              <button
                                key={prov}
                                type="button"
                                onClick={() => toggleStringItem('provinces', prov)}
                                className={`px-2.5 py-1 rounded text-xs border ${
                                  active
                                    ? 'bg-indigo-500/30 border-indigo-400 text-white'
                                    : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                                }`}
                              >
                                {prov}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Specific Agencies Whitelist / Blacklist */}
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                        Chỉ định / Loại trừ Đại lý cụ thể
                      </label>
                      <input
                        className="input-field w-full mb-2"
                        value={agencySearch}
                        onChange={e => setAgencySearch(e.target.value)}
                        placeholder="Tìm tên hoặc mã đại lý..."
                      />
                      <div className="max-h-44 overflow-y-auto flex flex-col gap-1 p-2 rounded-lg bg-black/20 border border-white/10">
                        {filteredAgencies.slice(0, 40).map(ag => {
                          const isIncluded = rule.includedAgencyIds.includes(ag.id);
                          const isExcluded = rule.excludedAgencyIds.includes(ag.id);
                          return (
                            <div
                              key={ag.id}
                              className="flex items-center justify-between gap-2 px-2 py-1 rounded hover:bg-white/5 text-xs"
                            >
                              <span className="text-white/90 truncate">{ag.label}</span>
                              <div className="flex gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleNumberItem('includedAgencyIds', ag.id)}
                                  className={`px-2 py-0.5 rounded text-[11px] border ${
                                    isIncluded
                                      ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                                      : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                                  }`}
                                >
                                  Chỉ định
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleNumberItem('excludedAgencyIds', ag.id)}
                                  className={`px-2 py-0.5 rounded text-[11px] border ${
                                    isExcluded
                                      ? 'bg-red-500/30 border-red-400 text-red-200'
                                      : 'bg-white/5 border-white/10 text-[var(--text-secondary)]'
                                  }`}
                                >
                                  Loại trừ
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Right column: Live Mobile Preview */}
            <div className="flex flex-col gap-4">
              <div className="glass-card p-5 sticky top-6">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold text-white">Xem trước trên Mobile</h3>
                  {slidesList.length > 1 && (
                    <div className="flex items-center gap-1.5 text-xs text-white/80">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlidePreviewIdx(i => (i - 1 + slidesList.length) % slidesList.length)
                        }
                        className="p-1 rounded bg-white/10 hover:bg-white/20"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <span>
                        {Math.min(activeSlidePreviewIdx, slidesList.length - 1) + 1}/{slidesList.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveSlidePreviewIdx(i => (i + 1) % slidesList.length)}
                        className="p-1 rounded bg-white/10 hover:bg-white/20"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {(() => {
                  const safeIdx = Math.min(activeSlidePreviewIdx, slidesList.length - 1);
                  const previewSlide = slidesList[safeIdx] || EMPTY_SLIDE(0);
                  const previewTitle = previewSlide.title || form.title || 'Tiêu đề banner';
                  const previewSubtitle = previewSlide.subtitle || form.subtitle;
                  const previewDesc = previewSlide.description || form.description;
                  const previewCta = previewSlide.ctaLabel || form.ctaLabel;
                  const renderMedia = (emptyLabel: string) => {
                    if (previewSlide.mediaType === 'VIDEO' && previewSlide.videoUrl) {
                      return (
                        <video
                          key={previewSlide.videoUrl}
                          src={previewSlide.videoUrl}
                          poster={previewSlide.imageUrl || undefined}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      );
                    }
                    if (previewSlide.imageUrl) {
                      return <img src={previewSlide.imageUrl} alt="preview" className="w-full h-full object-cover" />;
                    }
                    return (
                      <div className="w-full h-full flex items-center justify-center text-xs text-white/40">
                        {emptyLabel}
                      </div>
                    );
                  };

                  return (
                <div className="mx-auto w-[280px] rounded-[28px] border-4 border-white/15 bg-slate-900 p-3 shadow-2xl">
                  <div className="w-16 h-1.5 bg-white/20 rounded-full mx-auto mb-3" />

                  {form.displayMode === 'POPUP_MODAL' ? (() => {
                    const isAppLaunch =
                      form.placementType === 'APP_LAUNCH_PRE_AUTH' ||
                      form.placementType === 'APP_LAUNCH_POST_AUTH';
                    const effectiveSizeMode = isAppLaunch ? form.sizeMode : 'DEFAULT';

                    if (effectiveSizeMode === 'FULL_SCREEN') {
                      return (
                        <div className="relative rounded-2xl overflow-hidden border border-white/15 h-[420px] bg-slate-800">
                          {renderMedia('Full Screen Banner')}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent p-4 flex flex-col justify-end text-center">
                            {previewSubtitle && (
                              <span className="self-center px-2 py-0.5 rounded-full bg-indigo-600 text-[10px] font-bold text-white mb-1.5">
                                {previewSubtitle}
                              </span>
                            )}
                            <div className="text-sm font-bold text-white">{previewTitle}</div>
                            {previewDesc && (
                              <div className="text-[11px] text-white/80 mt-1 line-clamp-2">{previewDesc}</div>
                            )}
                            {previewCta && (
                              <div className="mt-3 py-2 rounded-xl bg-indigo-600 text-xs font-semibold text-white">
                                {previewCta}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    }

                    if (effectiveSizeMode === 'FIXED_WH' || effectiveSizeMode === 'ASPECT_RATIO') {
                      const ratioParts = /^\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)\s*$/.exec(form.aspectRatio || '3:4');
                      const ratio = ratioParts && Number(ratioParts[2]) > 0
                        ? Number(ratioParts[1]) / Number(ratioParts[2])
                        : 0.75;
                      const previewW = effectiveSizeMode === 'FIXED_WH'
                        ? Math.min(248, Math.max(110, Math.round((form.bannerWidth || 320) * 0.68)))
                        : Math.round(248 * ((form.widthPercent ?? 90) / 100));
                      const previewH = effectiveSizeMode === 'FIXED_WH'
                        ? Math.min(390, Math.max(90, Math.round((form.bannerHeight || 460) * 0.68)))
                        : Math.min(390, Math.max(90, Math.round(previewW / ratio)));

                      return (
                        <div className="min-h-[320px] flex items-center justify-center py-2">
                          <div
                            style={{ width: previewW, height: previewH }}
                            className="relative rounded-2xl overflow-hidden border border-white/15 bg-slate-800 shadow-lg"
                          >
                            {renderMedia(
                              effectiveSizeMode === 'FIXED_WH'
                                ? `${form.bannerWidth || 320}×${form.bannerHeight || 460}`
                                : `Tỷ lệ ${form.aspectRatio || '3:4'}`
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent p-3 flex flex-col justify-end text-center">
                              {previewSubtitle && (
                                <span className="self-center px-2 py-0.5 rounded-full bg-indigo-600 text-[9px] font-bold text-white mb-1">
                                  {previewSubtitle}
                                </span>
                              )}
                              <div className="text-xs font-bold text-white leading-tight">
                                {previewTitle}
                              </div>
                              {previewCta && (
                                <div className="mt-2 py-1.5 rounded-lg bg-indigo-600 text-[11px] font-semibold text-white">
                                  {previewCta}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                    <div className="bg-slate-800/90 rounded-2xl overflow-hidden border border-white/15 shadow-lg">
                      <div className="relative h-40 bg-slate-700">
                        {renderMedia('Chưa có ảnh/video')}
                        {previewSubtitle && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                            {previewSubtitle}
                          </span>
                        )}
                      </div>
                      <div className="p-3.5 text-center">
                        <div className="text-sm font-bold text-white">
                          {previewTitle}
                        </div>
                        {previewDesc && (
                          <div className="text-[11px] text-white/70 mt-1 line-clamp-3">
                            {previewDesc}
                          </div>
                        )}
                        {previewCta && (
                          <div className="mt-3 py-2 rounded-xl bg-indigo-600 text-xs font-semibold text-white">
                            {previewCta}
                          </div>
                        )}
                      </div>
                    </div>
                    );
                  })() : (
                    <div className="relative rounded-2xl overflow-hidden border border-white/15 h-44 bg-slate-800">
                      {renderMedia('Chưa có ảnh/video')}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5 flex flex-col justify-end">
                        {previewSubtitle && (
                          <span className="self-start px-2 py-0.5 rounded bg-white/20 text-[10px] font-bold text-white mb-1">
                            {previewSubtitle}
                          </span>
                        )}
                        <div className="text-sm font-bold text-white leading-tight">
                          {previewTitle}
                        </div>
                        {previewDesc && (
                          <div className="text-[11px] text-white/80 mt-0.5 line-clamp-2">
                            {previewDesc}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {slidesList.length > 1 && (
                    <div className="flex justify-center gap-1.5 mt-3">
                      {slidesList.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActiveSlidePreviewIdx(i)}
                          className={`h-1.5 rounded-full transition-all ${
                            safeIdx === i ? 'w-5 bg-indigo-400' : 'w-1.5 bg-white/25'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="mt-3 text-[11px] text-center text-[var(--text-secondary)]">
                    {form.placementType} · {slidesList.length} slide
                    {slidesList.length > 1 && ` · ${form.autoPlay ? `Tự chạy ${form.slideIntervalSeconds || 4}s` : 'Vuốt tay'}`}
                  </div>
                </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

