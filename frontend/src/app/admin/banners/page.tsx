'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/context/AuthContext';
import {
  bannerApi,
  BannerDTO,
  BannerPlacementType,
} from '@/lib/api';
import PageHeader from '@/components/ui/PageHeader';
import SearchActionHeader from '@/components/ui/SearchActionHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import { Plus, Edit2, Trash2, Eye, EyeOff } from 'lucide-react';

const PLACEMENT_LABELS: Record<BannerPlacementType, string> = {
  APP_LAUNCH_PRE_AUTH: 'Khởi chạy (Trước ĐN/ĐK)',
  APP_LAUNCH_POST_AUTH: 'Khởi chạy (Sau ĐN)',
  HOME: 'Trang chủ',
  PAGE_OPEN: 'Khi mở trang',
};

const AUDIENCE_LABELS: Record<string, string> = {
  ALL: 'Tất cả',
  GUEST_ONLY: 'Khách chưa ĐN',
  AUTHENTICATED_ONLY: 'Đã đăng nhập',
  FILTERED: 'Theo bộ lọc',
};

export default function BannersPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [banners, setBanners] = useState<BannerDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [placementFilter, setPlacementFilter] = useState<string>('ALL');

  const isAdmin = user?.roles?.some(r => ['ROLE_COMPANY', 'ROLE_ADMIN'].includes(r));

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await bannerApi.getAll();
      setBanners(data || []);
    } catch (err) {
      console.error('Failed to load banners', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa banner này?')) return;
    try {
      await bannerApi.delete(id);
      loadData();
    } catch {
      alert('Không thể xóa banner này');
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      await bannerApi.toggleActive(id);
      loadData();
    } catch {
      alert('Không thể thay đổi trạng thái banner');
    }
  };

  const summarizeAudience = (b: BannerDTO) => {
    if (b.audienceMode !== 'FILTERED') {
      return AUDIENCE_LABELS[b.audienceMode] || b.audienceMode;
    }
    const r = b.audienceRule;
    if (!r) return 'Theo bộ lọc';
    const parts: string[] = [];
    if (r.roles?.length) parts.push(`Role: ${r.roles.join(', ')}`);
    if (r.agencyTypes?.length) parts.push(`Loại: ${r.agencyTypes.join(', ')}`);
    if (r.rankLevels?.length) parts.push(`Hạng: ${r.rankLevels.join(', ')}`);
    if (r.provinces?.length) parts.push(`Tỉnh: ${r.provinces.length} khu vực`);
    if (r.customerGroupIds?.length) parts.push(`Nhóm KH: ${r.customerGroupIds.length}`);
    if (r.hasHmn !== null && r.hasHmn !== undefined) parts.push(r.hasHmn ? 'Có HMN' : 'Chưa HMN');
    if (r.includedAgencyIds?.length || r.includedUserIds?.length) parts.push('Có chỉ định');
    return parts.length ? `${b.conditionMatchMode}: ${parts.slice(0, 2).join(' · ')}${parts.length > 2 ? '…' : ''}` : 'Theo bộ lọc';
  };

  const filtered = banners.filter(b => {
    const matchSearch =
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.pageKey || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchPlacement = placementFilter === 'ALL' || b.placementType === placementFilter;
    return matchSearch && matchPlacement;
  });

  const columns: Column<BannerDTO>[] = [
    {
      header: 'Banner',
      key: 'title',
      width: '28%',
      render: (b) => {
        const slides = b.slides && b.slides.length > 0 ? b.slides : [];
        const firstSlide = slides[0];
        const thumbImg = firstSlide?.imageUrl || b.imageUrl;
        const isVideoFirst = firstSlide?.mediaType === 'VIDEO' && !firstSlide?.imageUrl;
        const slideCount = slides.length > 0 ? slides.length : (b.imageUrl ? 1 : 0);

        return (
          <div className="flex items-center gap-3">
            {isVideoFirst || (!thumbImg && firstSlide?.videoUrl) ? (
              <div className="w-16 h-10 rounded-lg border border-white/10 bg-indigo-950/60 shrink-0 flex items-center justify-center text-[10px] font-bold text-indigo-300">
                VIDEO
              </div>
            ) : (
              <img
                src={thumbImg}
                alt={b.title}
                className="w-16 h-10 object-cover rounded-lg border border-white/10 bg-black/30 shrink-0"
              />
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-white truncate">{b.title}</span>
              <span className="text-[11px] text-[var(--text-secondary)] truncate">
                Ưu tiên: {b.priority} · {slideCount} slide{b.autoPlay && slideCount > 1 ? ' (Auto)' : ''} · {b.platform}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Ngữ cảnh hiển thị',
      key: 'placementType',
      width: '20%',
      render: (b) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-indigo-300">
            {PLACEMENT_LABELS[b.placementType] || b.placementType}
          </span>
          {b.placementType === 'PAGE_OPEN' && (
            <span className="text-[11px] text-[var(--text-secondary)]">
              Trang: <code className="text-white/80">{b.pageKey || '—'}</code>
            </span>
          )}
          <span className="text-[11px] text-[var(--text-secondary)]">
            Tần suất: {b.frequencyType}
          </span>
        </div>
      ),
    },
    {
      header: 'Đối tượng áp dụng',
      key: 'audienceMode',
      width: '22%',
      render: (b) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {summarizeAudience(b)}
        </span>
      ),
    },
    {
      header: 'Hiệu quả (Xem / Click)',
      key: 'stats',
      align: 'center',
      width: '12%',
      render: (b) => {
        const ctr = b.totalImpressions > 0
          ? ((b.totalClicks / b.totalImpressions) * 100).toFixed(1)
          : '0.0';
        return (
          <div className="flex flex-col items-center text-xs">
            <span className="font-semibold text-white">
              {b.totalImpressions} / {b.totalClicks}
            </span>
            <span className="text-[11px] text-emerald-400">CTR {ctr}%</span>
          </div>
        );
      },
    },
    {
      header: 'Trạng thái',
      key: 'active',
      align: 'center',
      width: '10%',
      render: (b) => (
        <Badge
          label={b.active ? 'Đang bật' : 'Tạm ẩn'}
          type={b.active ? 'success' : 'error'}
          icon={b.active ? 'Eye' : 'EyeOff'}
        />
      ),
    },
    {
      header: 'Thao tác',
      key: 'actions',
      align: 'right',
      width: '8%',
      render: (b) => (
        <div className="flex justify-end gap-2">
          <button
            className="btn-outline p-2"
            style={{ borderRadius: 8 }}
            onClick={() => router.push(`/admin/banners/${b.id}`)}
            title="Chỉnh sửa"
          >
            <Edit2 size={14} />
          </button>
          <button
            className="btn-outline p-2"
            style={{ borderRadius: 8 }}
            onClick={() => handleToggleActive(b.id)}
            title={b.active ? 'Ẩn banner' : 'Bật banner'}
          >
            {b.active ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <button
            className="btn-outline p-2 text-red-400 border-red-950/20"
            style={{ borderRadius: 8 }}
            onClick={() => handleDelete(b.id)}
            title="Xóa"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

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

  const filterTabs = [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'APP_LAUNCH_PRE_AUTH', label: 'Trước ĐN/ĐK' },
    { key: 'APP_LAUNCH_POST_AUTH', label: 'Sau đăng nhập' },
    { key: 'HOME', label: 'Trang chủ' },
    { key: 'PAGE_OPEN', label: 'Khi mở trang' },
  ];

  return (
    <>
      <Navbar />
      <main className="main-content bg-grid">
        <PageHeader
          title="Quản lý Banner"
          subtitle="Thiết lập banner khi khởi chạy app (trước & sau đăng nhập), trang chủ, khi mở trang và bộ lọc đối tượng"
          icon="Megaphone"
        />

        <div className="flex flex-wrap gap-2 mb-4">
          {filterTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setPlacementFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition border ${
                placementFilter === tab.key
                  ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50'
                  : 'bg-white/5 text-[var(--text-secondary)] border-white/10 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <SearchActionHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Tìm theo tiêu đề hoặc mã trang (pageKey)..."
          actions={
            <button className="btn-primary" onClick={() => router.push('/admin/banners/new')}>
              <Plus size={16} /> Tạo banner mới
            </button>
          }
        />

        <DataTable
          data={filtered}
          columns={columns}
          loading={isLoading}
          emptyMessage={searchQuery ? 'Không tìm thấy banner nào' : 'Chưa có banner nào'}
        />
      </main>
    </>
  );
}

