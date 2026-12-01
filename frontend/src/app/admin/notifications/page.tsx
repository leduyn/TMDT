'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import PageHeader from '@/components/ui/PageHeader';
import Badge from '@/components/ui/Badge';
import { fetchJSON } from '@/lib/fetcher';
import {
  adminNotificationApi,
  AdminNotificationLogDTO,
  NotificationCampaignDTO,
  NotificationCampaignRequest,
  NotificationCategoryType,
  NotificationOverviewStatsDTO,
} from '@/lib/api';
import {
  Bell,
  Plus,
  Send,
  Clock,
  Edit2,
  Trash2,
  Copy,
  XCircle,
  Search,
  Smartphone,
  Gift,
  Layers,
  Package,
  Users,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Upload,
  X,
  ExternalLink,
  Megaphone,
  FileText,
} from 'lucide-react';

interface SimpleProduct {
  id: number;
  name: string;
  sku?: string;
  price?: number;
  basePrice?: number;
  imageUrl?: string;
}

interface SimpleCategory {
  id: number;
  name: string;
  level?: number;
  imageUrl?: string;
}

interface SimpleAgency {
  id: number;
  name: string;
  code?: string;
  phone?: string;
  type?: string;
  status?: string;
}

interface SimplePromotionOption {
  id: number;
  label: string;
  sub?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  PROMOTION: 'Khuyến mãi',
  ORDER: 'Đơn hàng',
  DEBT: 'Công nợ',
  REGISTRATION: 'Tài khoản / Đăng ký',
  SYSTEM: 'Hệ thống',
};

const STATUS_META: Record<string, { label: string; type: 'success' | 'warning' | 'error' | 'info' | 'primary' }> = {
  DRAFT: { label: 'Bản nháp', type: 'primary' },
  SCHEDULED: { label: 'Đã hẹn giờ', type: 'warning' },
  SENDING: { label: 'Đang gửi...', type: 'info' },
  SENT: { label: 'Đã gửi', type: 'success' },
  CANCELLED: { label: 'Đã hủy lịch', type: 'error' },
  FAILED: { label: 'Gửi lỗi', type: 'error' },
};

const PUSH_STATUS_META: Record<string, { label: string; type: 'success' | 'warning' | 'error' | 'info' | 'primary' }> = {
  SENT: { label: 'Push OK', type: 'success' },
  FAILED: { label: 'Push Lỗi', type: 'error' },
  SKIPPED: { label: 'Chỉ In-App', type: 'primary' },
  PENDING: { label: 'Đang chờ', type: 'warning' },
};

const MOBILE_SCREEN_OPTIONS = [
  { value: 'Promotions', label: 'Màn Khuyến mãi (Promotions)' },
  { value: 'AgencyRebate', label: 'Chiết khấu doanh số (AgencyRebate)' },
  { value: 'Debt', label: 'Quản lý Công nợ (Debt)' },
  { value: 'Categories', label: 'Danh mục sản phẩm (Categories)' },
  { value: 'Loyalty', label: 'Điểm thưởng & Xếp hạng (Loyalty)' },
  { value: 'Home', label: 'Trang chủ (Home)' },
];

const fmtDate = (s?: string) => {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return s;
  }
};

const fmtPrice = (n?: number) =>
  n != null ? new Intl.NumberFormat('vi-VN').format(n) + 'đ' : '';

const toDatetimeLocal = (iso?: string) => {
  if (!iso) return '';
  return iso.slice(0, 16);
};

export default function AdminNotificationsPage() {
  const [activeTab, setActiveTab] = useState<'campaigns' | 'logs'>('campaigns');
  const [stats, setStats] = useState<NotificationOverviewStatsDTO | null>(null);

  // Campaigns state
  const [campaigns, setCampaigns] = useState<NotificationCampaignDTO[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // System logs state
  const [logs, setLogs] = useState<AdminNotificationLogDTO[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logCategoryFilter, setLogCategoryFilter] = useState('ALL');
  const [logPushFilter, setLogPushFilter] = useState('ALL');

  // Reference datasets for modal pickers
  const [allProducts, setAllProducts] = useState<SimpleProduct[]>([]);
  const [allCategories, setAllCategories] = useState<SimpleCategory[]>([]);
  const [allAgencies, setAllAgencies] = useState<SimpleAgency[]>([]);
  const [voucherPromos, setVoucherPromos] = useState<SimplePromotionOption[]>([]);
  const [rebatePromos, setRebatePromos] = useState<SimplePromotionOption[]>([]);
  const [activationPromos, setActivationPromos] = useState<SimplePromotionOption[]>([]);
  const [refsLoaded, setRefsLoaded] = useState(false);

  // Composer Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [detailContent, setDetailContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [category, setCategory] = useState<NotificationCategoryType>('PROMOTION');
  const [targetType, setTargetType] = useState<'ALL_AGENCIES' | 'BY_AGENCY_TYPE' | 'SPECIFIC_AGENCIES'>('ALL_AGENCIES');
  const [targetAgencyType, setTargetAgencyType] = useState<'WHOLESALE' | 'RETAIL'>('WHOLESALE');
  const [targetAgencyIds, setTargetAgencyIds] = useState<number[]>([]);
  const [attachedProductIds, setAttachedProductIds] = useState<number[]>([]);
  const [attachedCategoryIds, setAttachedCategoryIds] = useState<number[]>([]);
  const [linkedPromotionType, setLinkedPromotionType] = useState<'' | 'PROMOTION' | 'REBATE' | 'ACTIVATION_INCENTIVE'>('');
  const [linkedPromotionId, setLinkedPromotionId] = useState<number | null>(null);
  const [actionType, setActionType] = useState<'NONE' | 'PRODUCT_LIST' | 'CATEGORY_LIST' | 'PROMOTION' | 'URL' | 'SCREEN'>('NONE');
  const [actionTarget, setActionTarget] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'NOW' | 'SCHEDULED' | 'DRAFT'>('NOW');
  const [scheduledAt, setScheduledAt] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [agencySearch, setAgencySearch] = useState('');
  const [estimatedRecipients, setEstimatedRecipients] = useState<number | null>(null);

  useEffect(() => {
    loadStats();
    loadCampaigns();
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [statusFilter, categoryFilter]);

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs();
    }
  }, [activeTab, logCategoryFilter, logPushFilter]);

  useEffect(() => {
    if (!modalOpen) return;
    adminNotificationApi
      .estimateRecipients({
        targetType,
        targetAgencyType: targetType === 'BY_AGENCY_TYPE' ? targetAgencyType : undefined,
        targetAgencyIds: targetType === 'SPECIFIC_AGENCIES' ? targetAgencyIds : [],
      })
      .then((res) => setEstimatedRecipients(res.estimatedRecipients))
      .catch(() => setEstimatedRecipients(null));
  }, [modalOpen, targetType, targetAgencyType, targetAgencyIds]);

  const loadStats = async () => {
    try {
      const s = await adminNotificationApi.getStats();
      setStats(s);
    } catch (e) {
      console.error('Failed loading notification stats', e);
    }
  };

  const loadCampaigns = async () => {
    setCampaignsLoading(true);
    try {
      const res = await adminNotificationApi.listCampaigns({
        status: statusFilter,
        category: categoryFilter,
        search: searchQuery.trim() || undefined,
        page: 0,
        size: 50,
      });
      setCampaigns(res?.content || []);
    } catch (e) {
      console.error('Failed loading campaigns', e);
    } finally {
      setCampaignsLoading(false);
    }
  };

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const res = await adminNotificationApi.getLogs({
        category: logCategoryFilter,
        pushStatus: logPushFilter,
        page: 0,
        size: 60,
      });
      setLogs(res?.content || []);
    } catch (e) {
      console.error('Failed loading logs', e);
    } finally {
      setLogsLoading(false);
    }
  };

  const ensureReferenceData = async () => {
    if (refsLoaded) return;
    try {
      const [prodsRes, catsRes, agenciesRes, promosRes, rebatesRes, actRes] = await Promise.allSettled([
        fetchJSON<any>('/api/products?page=0&size=200'),
        fetchJSON<SimpleCategory[]>('/api/categories'),
        fetchJSON<SimpleAgency[]>('/api/agencies'),
        fetchJSON<any[]>('/api/promotions'),
        fetchJSON<any[]>('/api/admin/agency-rebates'),
        fetchJSON<any[]>('/api/admin/activation-incentives'),
      ]);

      if (prodsRes.status === 'fulfilled') {
        const raw = prodsRes.value;
        setAllProducts(Array.isArray(raw) ? raw : raw?.content || []);
      }
      if (catsRes.status === 'fulfilled' && Array.isArray(catsRes.value)) {
        setAllCategories(catsRes.value);
      }
      if (agenciesRes.status === 'fulfilled' && Array.isArray(agenciesRes.value)) {
        setAllAgencies(agenciesRes.value);
      }
      if (promosRes.status === 'fulfilled' && Array.isArray(promosRes.value)) {
        setVoucherPromos(
          promosRes.value.map((p: any) => ({
            id: p.id,
            label: `${p.code}${p.description ? ' — ' + p.description : ''}`,
            sub: p.status,
          })),
        );
      }
      if (rebatesRes.status === 'fulfilled' && Array.isArray(rebatesRes.value)) {
        setRebatePromos(
          rebatesRes.value.map((r: any) => ({
            id: r.id,
            label: `${r.name} (${r.code})`,
            sub: r.status,
          })),
        );
      }
      if (actRes.status === 'fulfilled' && Array.isArray(actRes.value)) {
        setActivationPromos(
          actRes.value.map((a: any) => ({
            id: a.id,
            label: `${a.appDisplayName || a.name} (${a.code})`,
            sub: a.status,
          })),
        );
      }
      setRefsLoaded(true);
    } catch (e) {
      console.error('Failed loading picker reference data', e);
    }
  };

  const openCreateModal = async () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setDetailContent('');
    setImageUrl('');
    setCategory('PROMOTION');
    setTargetType('ALL_AGENCIES');
    setTargetAgencyType('WHOLESALE');
    setTargetAgencyIds([]);
    setAttachedProductIds([]);
    setAttachedCategoryIds([]);
    setLinkedPromotionType('');
    setLinkedPromotionId(null);
    setActionType('NONE');
    setActionTarget('');
    setDeliveryMode('NOW');
    setScheduledAt('');
    setProductSearch('');
    setAgencySearch('');
    setModalOpen(true);
    await ensureReferenceData();
  };

  const openEditModal = async (c: NotificationCampaignDTO) => {
    setEditingId(c.id);
    setTitle(c.title);
    setBody(c.body);
    setDetailContent(c.detailContent || '');
    setImageUrl(c.imageUrl || '');
    setCategory(c.category);
    setTargetType(c.targetType);
    setTargetAgencyType(c.targetAgencyType || 'WHOLESALE');
    setTargetAgencyIds(c.targetAgencyIds || []);
    setAttachedProductIds(c.attachedProductIds || []);
    setAttachedCategoryIds(c.attachedCategoryIds || []);
    setLinkedPromotionType(c.linkedPromotionType || '');
    setLinkedPromotionId(c.linkedPromotionId ?? null);
    setActionType(c.actionType || 'NONE');
    setActionTarget(c.actionTarget || '');
    setDeliveryMode(c.status === 'SCHEDULED' ? 'SCHEDULED' : 'DRAFT');
    setScheduledAt(toDatetimeLocal(c.scheduledAt));
    setProductSearch('');
    setAgencySearch('');
    setModalOpen(true);
    await ensureReferenceData();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const token = localStorage.getItem('token');
      const res = await fetch('/api/upload/image', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) throw new Error('Tải ảnh thất bại');
      const data = await res.json();
      if (data?.url) setImageUrl(data.url);
    } catch (err: any) {
      alert(err?.message || 'Không thể tải ảnh lên');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmitCampaign = async () => {
    if (!title.trim() || !body.trim()) {
      alert('Vui lòng nhập đầy đủ Tiêu đề và Nội dung ngắn (Push)');
      return;
    }
    if (targetType === 'SPECIFIC_AGENCIES' && targetAgencyIds.length === 0) {
      alert('Vui lòng chọn ít nhất một đại lý nhận thông báo');
      return;
    }
    if (deliveryMode === 'SCHEDULED' && !scheduledAt) {
      alert('Vui lòng chọn thời điểm hẹn giờ gửi');
      return;
    }

    const inferredActionType =
      actionType !== 'NONE'
        ? actionType
        : linkedPromotionId
          ? 'PROMOTION'
          : attachedProductIds.length > 0
            ? 'PRODUCT_LIST'
            : attachedCategoryIds.length > 0
              ? 'CATEGORY_LIST'
              : 'NONE';

    const payload: NotificationCampaignRequest = {
      title: title.trim(),
      body: body.trim(),
      detailContent: detailContent.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      category,
      targetType,
      targetAgencyType: targetType === 'BY_AGENCY_TYPE' ? targetAgencyType : undefined,
      targetAgencyIds: targetType === 'SPECIFIC_AGENCIES' ? targetAgencyIds : [],
      actionType: inferredActionType,
      actionTarget: actionTarget.trim() || undefined,
      attachedProductIds,
      attachedCategoryIds,
      linkedPromotionType: linkedPromotionType || undefined,
      linkedPromotionId: linkedPromotionType ? linkedPromotionId : null,
      sendNow: deliveryMode === 'NOW',
      scheduledAt: deliveryMode === 'SCHEDULED' ? (scheduledAt.length === 16 ? `${scheduledAt}:00` : scheduledAt) : null,
    };

    setSaving(true);
    try {
      if (editingId) {
        await adminNotificationApi.updateCampaign(editingId, payload);
      } else {
        await adminNotificationApi.createCampaign(payload);
      }
      setModalOpen(false);
      await Promise.all([loadCampaigns(), loadStats()]);
    } catch (err: any) {
      alert(err?.message || 'Không thể lưu chiến dịch thông báo');
    } finally {
      setSaving(false);
    }
  };

  const handleSendNow = async (c: NotificationCampaignDTO) => {
    if (!confirm(`Xác nhận phát sóng ngay thông báo "${c.title}" tới các đại lý mục tiêu?`)) return;
    try {
      await adminNotificationApi.sendNow(c.id);
      await Promise.all([loadCampaigns(), loadStats()]);
    } catch (err: any) {
      alert(err?.message || 'Gửi thông báo thất bại');
    }
  };

  const handleCancelSchedule = async (c: NotificationCampaignDTO) => {
    if (!confirm(`Hủy lịch hẹn gửi cho chiến dịch "${c.title}"?`)) return;
    try {
      await adminNotificationApi.cancelCampaign(c.id);
      await loadCampaigns();
    } catch (err: any) {
      alert(err?.message || 'Không thể hủy lịch');
    }
  };

  const handleDuplicate = async (c: NotificationCampaignDTO) => {
    try {
      await adminNotificationApi.duplicateCampaign(c.id);
      await loadCampaigns();
    } catch (err: any) {
      alert(err?.message || 'Nhân bản thất bại');
    }
  };

  const handleDelete = async (c: NotificationCampaignDTO) => {
    if (!confirm(`Xóa chiến dịch "${c.title}"?`)) return;
    try {
      await adminNotificationApi.deleteCampaign(c.id);
      await Promise.all([loadCampaigns(), loadStats()]);
    } catch (err: any) {
      alert(err?.message || 'Không thể xóa chiến dịch này');
    }
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    const list = q
      ? allProducts.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            String(p.id) === q,
        )
      : allProducts;
    return list.slice(0, 12);
  }, [allProducts, productSearch]);

  const filteredAgencies = useMemo(() => {
    const q = agencySearch.trim().toLowerCase();
    const list = q
      ? allAgencies.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            (a.code || '').toLowerCase().includes(q) ||
            (a.phone || '').includes(q),
        )
      : allAgencies;
    return list.slice(0, 15);
  }, [allAgencies, agencySearch]);

  const currentPromotionOptions = useMemo(() => {
    if (linkedPromotionType === 'PROMOTION') return voucherPromos;
    if (linkedPromotionType === 'REBATE') return rebatePromos;
    if (linkedPromotionType === 'ACTIVATION_INCENTIVE') return activationPromos;
    return [];
  }, [linkedPromotionType, voucherPromos, rebatePromos, activationPromos]);

  const selectedProductsList = useMemo(
    () => attachedProductIds.map((id) => allProducts.find((p) => p.id === id)).filter(Boolean) as SimpleProduct[],
    [attachedProductIds, allProducts],
  );

  const selectedCategoriesList = useMemo(
    () => attachedCategoryIds.map((id) => allCategories.find((c) => c.id === id)).filter(Boolean) as SimpleCategory[],
    [attachedCategoryIds, allCategories],
  );

  const selectedPromoLabel = useMemo(() => {
    if (!linkedPromotionType || !linkedPromotionId) return null;
    return currentPromotionOptions.find((p) => p.id === linkedPromotionId)?.label || `CTKM #${linkedPromotionId}`;
  }, [linkedPromotionType, linkedPromotionId, currentPromotionOptions]);

  const toggleItem = (id: number, list: number[], setter: React.Dispatch<React.SetStateAction<number[]>>) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader
          title="Quản lý Thông báo & Push Mobile"
          subtitle="Chủ động gửi thông báo đính kèm sản phẩm, danh mục, khuyến mãi và theo dõi thông báo tự động"
          icon="Bell"
          actions={
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => {
                  loadStats();
                  activeTab === 'campaigns' ? loadCampaigns() : loadLogs();
                }}
                className="btn-outline"
                style={{ padding: '10px 14px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <RefreshCw size={16} /> Làm mới
              </button>
              <button
                onClick={openCreateModal}
                className="btn-primary"
                style={{ padding: '10px 18px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Plus size={18} /> Tạo chiến dịch Push mới
              </button>
            </div>
          }
        />

        {/* 4 KPI Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 16,
            marginBottom: 24,
          }}
        >
          {[
            {
              label: 'Tổng chiến dịch chủ động',
              value: stats?.totalCampaigns ?? 0,
              sub: `${stats?.totalNotifications ?? 0} lượt thông báo đã tạo`,
              icon: <Megaphone size={20} color="#4f46e5" />,
              bg: 'rgba(79,70,229,0.1)',
            },
            {
              label: 'Push đã gửi thành công',
              value: stats?.totalPushSent ?? 0,
              sub: `${stats?.totalPushFailed ?? 0} lượt lỗi`,
              icon: <Send size={20} color="#10b981" />,
              bg: 'rgba(16,185,129,0.1)',
            },
            {
              label: 'Tỷ lệ mở đọc trung bình',
              value: `${stats?.averageOpenRate ?? 0}%`,
              sub: `${stats?.totalRead ?? 0} thông báo đã được đọc`,
              icon: <CheckCircle2 size={20} color="#0284c7" />,
              bg: 'rgba(2,132,199,0.1)',
            },
            {
              label: 'Thiết bị nhận Push Mobile',
              value: stats?.activeDeviceTokens ?? 0,
              sub: 'Expo Push Token đang hoạt động',
              icon: <Smartphone size={20} color="#f59e0b" />,
              bg: 'rgba(245,158,11,0.1)',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 14,
                padding: 18,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: kpi.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {kpi.icon}
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{kpi.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                  {kpi.value}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{kpi.sub}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Main Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 18,
            borderBottom: '1px solid var(--border)',
            paddingBottom: 10,
          }}
        >
          <button
            onClick={() => setActiveTab('campaigns')}
            style={{
              padding: '9px 18px',
              borderRadius: 10,
              fontWeight: 600,
              fontSize: 14,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: activeTab === 'campaigns' ? 'var(--primary, #4f46e5)' : 'var(--bg-surface)',
              color: activeTab === 'campaigns' ? '#fff' : 'var(--text-secondary)',
            }}
          >
            <Megaphone size={16} /> Chiến dịch Push chủ động
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            style={{
              padding: '9px 18px',
              borderRadius: 10,
              fontWeight: 600,
              fontSize: 14,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: activeTab === 'logs' ? 'var(--primary, #4f46e5)' : 'var(--bg-surface)',
              color: activeTab === 'logs' ? '#fff' : 'var(--text-secondary)',
            }}
          >
            <FileText size={16} /> Lịch sử thông báo hệ thống (Đăng ký / Đơn hàng / Công nợ)
          </button>
        </div>

        {activeTab === 'campaigns' ? (
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 16,
              padding: 20,
            }}
          >
            {/* Filter Bar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: '1 1 260px' }}>
                <Search
                  size={16}
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  className="input-field"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadCampaigns()}
                  placeholder="Tìm kiếm tiêu đề, nội dung chiến dịch..."
                  style={{ paddingLeft: 36, margin: 0, width: '100%' }}
                />
              </div>
              <select
                className="input-field"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ width: 170, margin: 0 }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="DRAFT">Bản nháp</option>
                <option value="SCHEDULED">Đã hẹn giờ</option>
                <option value="SENT">Đã gửi</option>
                <option value="CANCELLED">Đã hủy</option>
              </select>
              <select
                className="input-field"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{ width: 180, margin: 0 }}
              >
                <option value="ALL">Tất cả danh mục</option>
                <option value="PROMOTION">Khuyến mãi</option>
                <option value="SYSTEM">Hệ thống</option>
                <option value="ORDER">Đơn hàng</option>
                <option value="DEBT">Công nợ</option>
                <option value="REGISTRATION">Tài khoản</option>
              </select>
              <button onClick={loadCampaigns} className="btn-outline" style={{ padding: '10px 14px', borderRadius: 10 }}>
                Tìm
              </button>
            </div>

            {campaignsLoading ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Đang tải danh sách chiến dịch...</div>
            ) : campaigns.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                <Bell size={40} style={{ opacity: 0.35, marginBottom: 10 }} />
                <div>Chưa có chiến dịch thông báo nào. Bấm &ldquo;Tạo chiến dịch Push mới&rdquo; để bắt đầu.</div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px' }}>Chiến dịch & Đính kèm</th>
                      <th style={{ padding: '10px 12px' }}>Đối tượng</th>
                      <th style={{ padding: '10px 12px' }}>Trạng thái</th>
                      <th style={{ padding: '10px 12px' }}>Hiệu quả (Push / Đọc)</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map((c) => {
                      const sm = STATUS_META[c.status] || { label: c.status, type: 'info' as const };
                      const prodCount = c.attachedProductIds?.length || 0;
                      const catCount = c.attachedCategoryIds?.length || 0;
                      return (
                        <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '12px', maxWidth: 340 }}>
                            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                              {c.imageUrl ? (
                                <img
                                  src={c.imageUrl}
                                  alt=""
                                  style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 8,
                                    background: 'var(--bg-surface)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <Bell size={18} color="#4f46e5" />
                                </div>
                              )}
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.title}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                                  {c.body.length > 90 ? c.body.slice(0, 90) + '…' : c.body}
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                                  <Badge label={CATEGORY_LABELS[c.category] || c.category} type="info" />
                                  {prodCount > 0 && <Badge label={`${prodCount} SP`} type="success" />}
                                  {catCount > 0 && <Badge label={`${catCount} Danh mục`} type="warning" />}
                                  {c.linkedPromotionId && (
                                    <Badge label={c.linkedPromotionName || 'CTKM liên kết'} type="error" />
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <div style={{ fontWeight: 500 }}>
                              {c.targetType === 'ALL_AGENCIES'
                                ? 'Toàn bộ Đại lý'
                                : c.targetType === 'BY_AGENCY_TYPE'
                                  ? c.targetAgencyType === 'WHOLESALE'
                                    ? 'Khách sỉ (WHOLESALE)'
                                    : 'Khách lẻ (RETAIL)'
                                  : `Chỉ định (${c.targetAgencyIds?.length || 0} đại lý)`}
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                              {c.sentAt
                                ? `Đã gửi: ${fmtDate(c.sentAt)}`
                                : c.scheduledAt
                                  ? `Hẹn: ${fmtDate(c.scheduledAt)}`
                                  : `Tạo: ${fmtDate(c.createdAt)}`}
                            </div>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <Badge label={sm.label} type={sm.type} />
                          </td>
                          <td style={{ padding: '12px' }}>
                            {c.status === 'SENT' ? (
                              <div style={{ fontSize: 12.5 }}>
                                <div>
                                  <b>{c.totalRecipients}</b> nhận • <span style={{ color: '#10b981' }}>{c.sentPushCount} push</span>
                                  {c.failedPushCount > 0 && (
                                    <span style={{ color: '#ef4444' }}> / {c.failedPushCount} lỗi</span>
                                  )}
                                </div>
                                <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                                  Đã đọc: <b>{c.readCount}</b> ({c.openRate}%)
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Chưa phát sóng</span>
                            )}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                              {(c.status === 'DRAFT' || c.status === 'SCHEDULED') && (
                                <>
                                  <button
                                    onClick={() => openEditModal(c)}
                                    className="btn-outline"
                                    title="Chỉnh sửa"
                                    style={{ padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                  >
                                    <Edit2 size={13} /> Sửa
                                  </button>
                                  <button
                                    onClick={() => handleSendNow(c)}
                                    className="btn-primary"
                                    title="Gửi ngay"
                                    style={{ padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                  >
                                    <Send size={13} /> Gửi ngay
                                  </button>
                                </>
                              )}
                              {c.status === 'SCHEDULED' && (
                                <button
                                  onClick={() => handleCancelSchedule(c)}
                                  className="btn-outline"
                                  title="Hủy lịch hẹn"
                                  style={{ padding: '6px 10px', fontSize: 12, color: '#ef4444', borderColor: '#ef4444' }}
                                >
                                  <XCircle size={13} />
                                </button>
                              )}
                              <button
                                onClick={() => handleDuplicate(c)}
                                className="btn-outline"
                                title="Nhân bản chiến dịch"
                                style={{ padding: '6px 10px', fontSize: 12 }}
                              >
                                <Copy size={13} />
                              </button>
                              {(c.status === 'DRAFT' || c.status === 'CANCELLED' || c.status === 'FAILED') && (
                                <button
                                  onClick={() => handleDelete(c)}
                                  className="btn-outline"
                                  title="Xóa"
                                  style={{ padding: '6px 10px', fontSize: 12, color: '#ef4444' }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* TAB 2: System Notification Logs */
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 16,
              padding: 20,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <select
                className="input-field"
                value={logCategoryFilter}
                onChange={(e) => setLogCategoryFilter(e.target.value)}
                style={{ width: 200, margin: 0 }}
              >
                <option value="ALL">Tất cả nhóm sự kiện</option>
                <option value="REGISTRATION">Đăng ký & Tài khoản</option>
                <option value="ORDER">Đơn hàng</option>
                <option value="DEBT">Công nợ & Bảo lãnh</option>
                <option value="PROMOTION">Khuyến mãi / Push</option>
                <option value="SYSTEM">Hệ thống</option>
              </select>
              <select
                className="input-field"
                value={logPushFilter}
                onChange={(e) => setLogPushFilter(e.target.value)}
                style={{ width: 200, margin: 0 }}
              >
                <option value="ALL">Tất cả trạng thái Push</option>
                <option value="SENT">Push thành công (SENT)</option>
                <option value="SKIPPED">Chỉ In-App (SKIPPED)</option>
                <option value="FAILED">Push lỗi (FAILED)</option>
              </select>
            </div>

            {logsLoading ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Đang tải lịch sử thông báo...</div>
            ) : logs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Chưa có bản ghi thông báo nào.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px' }}>Thời gian</th>
                      <th style={{ padding: '10px 12px' }}>Đại lý nhận</th>
                      <th style={{ padding: '10px 12px' }}>Nhóm / Mã sự kiện</th>
                      <th style={{ padding: '10px 12px' }}>Tiêu đề & Nội dung</th>
                      <th style={{ padding: '10px 12px' }}>Trạng thái Push</th>
                      <th style={{ padding: '10px 12px' }}>Đọc</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((l) => {
                      const pm = PUSH_STATUS_META[l.pushStatus] || { label: l.pushStatus, type: 'info' as const };
                      return (
                        <tr key={l.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '10px 12px', whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                            {fmtDate(l.createdAt)}
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <div style={{ fontWeight: 600 }}>{l.agencyName || `#${l.recipientId}`}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{l.recipientType}</div>
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <Badge label={CATEGORY_LABELS[l.category] || l.category} type="info" />
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{l.eventCode}</div>
                          </td>
                          <td style={{ padding: '10px 12px', maxWidth: 360 }}>
                            <div style={{ fontWeight: 600 }}>{l.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{l.body}</div>
                            {l.pushError && (
                              <div style={{ fontSize: 11, color: '#ef4444', marginTop: 3 }}>Lỗi Push: {l.pushError}</div>
                            )}
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <Badge label={pm.label} type={pm.type} />
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            {l.read ? (
                              <span style={{ color: '#10b981', fontWeight: 600 }}>Đã đọc</span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>Chưa đọc</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* CAMPAIGN COMPOSER MODAL (2-Column with Live Mobile Preview) */}
        {modalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1000,
              background: 'rgba(15, 23, 42, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 18,
                width: '100%',
                maxWidth: 1120,
                maxHeight: '92vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: '16px 24px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                    {editingId ? `Chỉnh sửa chiến dịch #${editingId}` : 'Tạo chiến dịch Push Thông báo Mobile'}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Soạn nội dung, chọn đại lý nhận và đính kèm sản phẩm / danh mục / chương trình khuyến mãi
                  </p>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <X size={22} />
                </button>
              </div>

              {/* Modal Body: 2 Columns */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 1fr)',
                  overflow: 'hidden',
                  flex: 1,
                }}
              >
                {/* LEFT COLUMN: FORM */}
                <div style={{ padding: 24, overflowY: 'auto', borderRight: '1px solid var(--border)' }}>
                  {/* Section 1: Content */}
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#4f46e5', marginBottom: 10 }}>
                      1. NỘI DUNG THÔNG BÁO
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 12, marginBottom: 12 }}>
                      <div>
                        <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Tiêu đề thông báo *
                        </label>
                        <input
                          className="input-field"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="VD: Flash Sale tháng 12 — Giảm 15% nhóm sơn nội thất"
                          style={{ width: '100%', margin: 0 }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                          Phân loại
                        </label>
                        <select
                          className="input-field"
                          value={category}
                          onChange={(e) => setCategory(e.target.value as NotificationCategoryType)}
                          style={{ width: '100%', margin: 0 }}
                        >
                          <option value="PROMOTION">Khuyến mãi</option>
                          <option value="SYSTEM">Hệ thống</option>
                          <option value="ORDER">Đơn hàng</option>
                          <option value="DEBT">Công nợ</option>
                          <option value="REGISTRATION">Tài khoản</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Nội dung ngắn (Hiển thị trên Push Notification ngoài màn hình khóa) *
                      </label>
                      <textarea
                        className="input-field"
                        rows={2}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Nhập mô tả ngắn gọn, hấp dẫn (tối ưu 80-140 ký tự)..."
                        style={{ width: '100%', margin: 0, resize: 'vertical' }}
                      />
                    </div>

                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Nội dung chi tiết (Hiển thị khi khách mở màn chi tiết thông báo)
                      </label>
                      <textarea
                        className="input-field"
                        rows={3}
                        value={detailContent}
                        onChange={(e) => setDetailContent(e.target.value)}
                        placeholder="Chi tiết thể lệ chương trình, thời gian áp dụng, lưu ý đặt hàng..."
                        style={{ width: '100%', margin: 0, resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Ảnh bìa / Banner thông báo (tùy chọn)
                      </label>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          className="input-field"
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          placeholder="/uploads/... hoặc https://..."
                          style={{ flex: 1, margin: 0 }}
                        />
                        <label
                          className="btn-outline"
                          style={{
                            padding: '10px 14px',
                            borderRadius: 10,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 13,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <Upload size={15} /> {uploadingImg ? 'Đang tải...' : 'Tải ảnh'}
                          <input type="file" accept="image/*" hidden onChange={handleImageUpload} disabled={uploadingImg} />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Target Audience */}
                  <div style={{ marginBottom: 20, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#4f46e5' }}>2. ĐỐI TƯỢNG NHẬN THÔNG BÁO</span>
                      {estimatedRecipients !== null && (
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#10b981' }}>
                          Dự kiến: {estimatedRecipients} đại lý nhận
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                      {[
                        { key: 'ALL_AGENCIES', label: 'Toàn bộ Đại lý' },
                        { key: 'BY_AGENCY_TYPE', label: 'Theo loại hình (Sỉ / Lẻ)' },
                        { key: 'SPECIFIC_AGENCIES', label: 'Chọn đích danh Đại lý' },
                      ].map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setTargetType(opt.key as any)}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 10,
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: '1px solid',
                            borderColor: targetType === opt.key ? '#4f46e5' : 'var(--border)',
                            background: targetType === opt.key ? 'rgba(79,70,229,0.12)' : 'transparent',
                            color: targetType === opt.key ? '#4f46e5' : 'var(--text-secondary)',
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {targetType === 'BY_AGENCY_TYPE' && (
                      <select
                        className="input-field"
                        value={targetAgencyType}
                        onChange={(e) => setTargetAgencyType(e.target.value as any)}
                        style={{ width: 260, margin: 0 }}
                      >
                        <option value="WHOLESALE">Chỉ Khách sỉ (WHOLESALE)</option>
                        <option value="RETAIL">Chỉ Khách lẻ (RETAIL)</option>
                      </select>
                    )}

                    {targetType === 'SPECIFIC_AGENCIES' && (
                      <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                        <input
                          className="input-field"
                          value={agencySearch}
                          onChange={(e) => setAgencySearch(e.target.value)}
                          placeholder="Tìm đại lý theo tên, mã, SĐT..."
                          style={{ width: '100%', marginBottom: 8 }}
                        />
                        {targetAgencyIds.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                            {targetAgencyIds.map((id) => {
                              const ag = allAgencies.find((a) => a.id === id);
                              return (
                                <span
                                  key={id}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    background: 'rgba(79,70,229,0.12)',
                                    color: '#4f46e5',
                                    padding: '4px 10px',
                                    borderRadius: 999,
                                    fontSize: 12,
                                    fontWeight: 600,
                                  }}
                                >
                                  {ag ? `${ag.name} (${ag.code || ag.phone})` : `ĐL #${id}`}
                                  <X
                                    size={13}
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => setTargetAgencyIds((prev) => prev.filter((x) => x !== id))}
                                  />
                                </span>
                              );
                            })}
                          </div>
                        )}
                        <div style={{ maxHeight: 140, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {filteredAgencies.map((a) => {
                            const checked = targetAgencyIds.includes(a.id);
                            return (
                              <label
                                key={a.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  cursor: 'pointer',
                                  background: checked ? 'rgba(79,70,229,0.08)' : 'transparent',
                                  fontSize: 12.5,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleItem(a.id, targetAgencyIds, setTargetAgencyIds)}
                                />
                                <span style={{ fontWeight: 600 }}>{a.name}</span>
                                <span style={{ color: 'var(--text-muted)' }}>
                                  {a.code} • {a.phone} • {a.type}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Section 3: Rich Attachments & Promotion Links */}
                  <div style={{ marginBottom: 20, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#4f46e5', marginBottom: 10 }}>
                      3. ĐÍNH KÈM SẢN PHẨM, DANH MỤC & LIÊN KẾT KHUYẾN MÃI
                    </div>

                    {/* Linked Promotion */}
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <Gift size={14} color="#f59e0b" /> Liên kết Chương trình Khuyến mãi / Chiết khấu
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '210px 1fr', gap: 10 }}>
                        <select
                          className="input-field"
                          value={linkedPromotionType}
                          onChange={(e) => {
                            setLinkedPromotionType(e.target.value as any);
                            setLinkedPromotionId(null);
                          }}
                          style={{ margin: 0 }}
                        >
                          <option value="">-- Không liên kết --</option>
                          <option value="PROMOTION">Mã khuyến mãi / Voucher</option>
                          <option value="REBATE">Chiết khấu doanh số (Rebate)</option>
                          <option value="ACTIVATION_INCENTIVE">Ưu đãi kích hoạt</option>
                        </select>
                        <select
                          className="input-field"
                          value={linkedPromotionId ?? ''}
                          disabled={!linkedPromotionType}
                          onChange={(e) => setLinkedPromotionId(e.target.value ? Number(e.target.value) : null)}
                          style={{ margin: 0 }}
                        >
                          <option value="">-- Chọn chương trình --</option>
                          {currentPromotionOptions.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Attached Categories */}
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <Layers size={14} color="#0284c7" /> Đính kèm Danh mục sản phẩm ({attachedCategoryIds.length} đã chọn)
                      </label>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 6,
                          maxHeight: 110,
                          overflowY: 'auto',
                          padding: 10,
                          border: '1px solid var(--border)',
                          borderRadius: 10,
                        }}
                      >
                        {allCategories.map((cat) => {
                          const active = attachedCategoryIds.includes(cat.id);
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => toggleItem(cat.id, attachedCategoryIds, setAttachedCategoryIds)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 999,
                                fontSize: 12,
                                fontWeight: active ? 600 : 500,
                                cursor: 'pointer',
                                border: '1px solid',
                                borderColor: active ? '#0284c7' : 'var(--border)',
                                background: active ? 'rgba(2,132,199,0.12)' : 'transparent',
                                color: active ? '#0284c7' : 'var(--text-secondary)',
                              }}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Attached Products */}
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <Package size={14} color="#10b981" /> Đính kèm Danh sách Sản phẩm ({attachedProductIds.length} đã chọn)
                      </label>
                      <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 10 }}>
                        <input
                          className="input-field"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Tìm sản phẩm theo tên, SKU hoặc ID để đính kèm..."
                          style={{ width: '100%', marginBottom: 8 }}
                        />
                        {selectedProductsList.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                            {selectedProductsList.map((p) => (
                              <span
                                key={p.id}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  background: 'rgba(16,185,129,0.12)',
                                  color: '#059669',
                                  padding: '4px 10px',
                                  borderRadius: 999,
                                  fontSize: 12,
                                  fontWeight: 600,
                                }}
                              >
                                {p.name}
                                <X
                                  size={13}
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => setAttachedProductIds((prev) => prev.filter((x) => x !== p.id))}
                                />
                              </span>
                            ))}
                          </div>
                        )}
                        <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {filteredProducts.map((p) => {
                            const checked = attachedProductIds.includes(p.id);
                            return (
                              <label
                                key={p.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  cursor: 'pointer',
                                  background: checked ? 'rgba(16,185,129,0.08)' : 'transparent',
                                  fontSize: 12.5,
                                }}
                              >
                                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleItem(p.id, attachedProductIds, setAttachedProductIds)}
                                  />
                                  <span style={{ fontWeight: 500 }}>{p.name}</span>
                                </span>
                                <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                                  {fmtPrice(p.price ?? p.basePrice)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Optional Extra Deep Link / URL */}
                    <div>
                      <label style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <ExternalLink size={14} color="#64748b" /> Liên kết bổ sung (Màn hình App hoặc URL ngoài)
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '190px 1fr', gap: 10 }}>
                        <select
                          className="input-field"
                          value={actionType}
                          onChange={(e) => {
                            setActionType(e.target.value as any);
                            setActionTarget('');
                          }}
                          style={{ margin: 0 }}
                        >
                          <option value="NONE">Mặc định (Mở chi tiết)</option>
                          <option value="SCREEN">Mở màn hình App</option>
                          <option value="URL">Mở liên kết Web (URL)</option>
                        </select>
                        {actionType === 'SCREEN' ? (
                          <select
                            className="input-field"
                            value={actionTarget}
                            onChange={(e) => setActionTarget(e.target.value)}
                            style={{ margin: 0 }}
                          >
                            <option value="">-- Chọn màn hình --</option>
                            {MOBILE_SCREEN_OPTIONS.map((m) => (
                              <option key={m.value} value={m.value}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        ) : actionType === 'URL' ? (
                          <input
                            className="input-field"
                            value={actionTarget}
                            onChange={(e) => setActionTarget(e.target.value)}
                            placeholder="https://..."
                            style={{ margin: 0 }}
                          />
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
                            Tự động mở màn Chi tiết Thông báo nếu có đính kèm SP / Danh mục / CTKM
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Delivery Schedule */}
                  <div style={{ paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#4f46e5', marginBottom: 10 }}>
                      4. THỜI ĐIỂM PHÁT SÓNG
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      {[
                        { key: 'NOW', label: 'Gửi ngay lập tức' },
                        { key: 'SCHEDULED', label: 'Hẹn giờ tự động gửi' },
                        { key: 'DRAFT', label: 'Chỉ lưu bản nháp' },
                      ].map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setDeliveryMode(m.key as any)}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 10,
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: '1px solid',
                            borderColor: deliveryMode === m.key ? '#4f46e5' : 'var(--border)',
                            background: deliveryMode === m.key ? 'rgba(79,70,229,0.12)' : 'transparent',
                            color: deliveryMode === m.key ? '#4f46e5' : 'var(--text-secondary)',
                          }}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    {deliveryMode === 'SCHEDULED' && (
                      <div style={{ marginTop: 10 }}>
                        <input
                          type="datetime-local"
                          className="input-field"
                          value={scheduledAt}
                          onChange={(e) => setScheduledAt(e.target.value)}
                          style={{ width: 260, margin: 0 }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: LIVE MOBILE PREVIEW */}
                <div
                  style={{
                    padding: 20,
                    background: 'var(--bg-surface)',
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16,
                  }}
                >
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Smartphone size={15} /> XEM TRƯỚC TRÊN MOBILE (LIVE PREVIEW)
                  </div>

                  {/* OS Push Notification Mock */}
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                      1. Thông báo đẩy ngoài màn hình khóa
                    </div>
                    <div
                      style={{
                        background: '#0f172a',
                        color: '#fff',
                        borderRadius: 16,
                        padding: 14,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, color: '#e2e8f0' }}>
                          <Bell size={12} color="#f59e0b" /> TMDT Sales App
                        </span>
                        <span>bây giờ</span>
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>
                        {title.trim() || 'Tiêu đề thông báo sẽ hiển thị ở đây'}
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>
                        {body.trim() || 'Nội dung ngắn gọn hiển thị cho khách hàng trên thanh trạng thái điện thoại...'}
                      </div>
                    </div>
                  </div>

                  {/* In-App Rich Detail Mock */}
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
                      2. Màn hình Chi tiết Thông báo trong App
                    </div>
                    <div
                      style={{
                        background: '#ffffff',
                        color: '#0f172a',
                        borderRadius: 18,
                        border: '1px solid #e2e8f0',
                        overflow: 'hidden',
                        boxShadow: '0 4px 16px rgba(15,23,42,0.08)',
                      }}
                    >
                      {imageUrl && (
                        <img
                          src={imageUrl}
                          alt="Preview"
                          style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }}
                        />
                      )}
                      <div style={{ padding: 14 }}>
                        <span
                          style={{
                            display: 'inline-block',
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: '#fef3c7',
                            color: '#d97706',
                            marginBottom: 6,
                          }}
                        >
                          {CATEGORY_LABELS[category] || category}
                        </span>
                        <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>
                          {title.trim() || 'Tiêu đề thông báo'}
                        </div>
                        <div style={{ fontSize: 12, color: '#475569', marginTop: 6, lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                          {detailContent.trim() || body.trim() || 'Nội dung chi tiết thông báo...'}
                        </div>

                        {selectedPromoLabel && (
                          <div
                            style={{
                              marginTop: 12,
                              padding: 10,
                              borderRadius: 10,
                              background: '#fff7ed',
                              border: '1px solid #fed7aa',
                            }}
                          >
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#c2410c' }}>
                              CHƯƠNG TRÌNH KHUYẾN MÃI LIÊN KẾT
                            </div>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a', marginTop: 2 }}>
                              {selectedPromoLabel}
                            </div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#ea580c', marginTop: 4 }}>
                              Xem khuyến mãi →
                            </div>
                          </div>
                        )}

                        {selectedCategoriesList.length > 0 && (
                          <div style={{ marginTop: 12 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                              DANH MỤC ĐÍNH KÈM ({selectedCategoriesList.length})
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                              {selectedCategoriesList.map((cat) => (
                                <span
                                  key={cat.id}
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 600,
                                    padding: '4px 8px',
                                    borderRadius: 8,
                                    background: '#f0f4fa',
                                    color: '#002045',
                                  }}
                                >
                                  {cat.name} ›
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {selectedProductsList.length > 0 && (
                          <div style={{ marginTop: 12 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                              SẢN PHẨM ĐÍNH KÈM ({selectedProductsList.length})
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                              {selectedProductsList.slice(0, 4).map((p) => (
                                <div
                                  key={p.id}
                                  style={{
                                    border: '1px solid #e2e8f0',
                                    borderRadius: 10,
                                    padding: 8,
                                    background: '#f8fafc',
                                  }}
                                >
                                  <div style={{ fontSize: 11.5, fontWeight: 600, color: '#0f172a' }}>
                                    {p.name.length > 26 ? p.name.slice(0, 26) + '…' : p.name}
                                  </div>
                                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#002045', marginTop: 4 }}>
                                    {fmtPrice(p.price ?? p.basePrice) || 'Giá đại lý'}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: '14px 24px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {estimatedRecipients !== null && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Users size={14} /> Dự kiến gửi tới <b>{estimatedRecipients}</b> đại lý
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={() => setModalOpen(false)}
                    className="btn-outline"
                    disabled={saving}
                    style={{ padding: '10px 18px', borderRadius: 10 }}
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleSubmitCampaign}
                    className="btn-primary"
                    disabled={saving}
                    style={{ padding: '10px 22px', borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 8 }}
                  >
                    {deliveryMode === 'NOW' ? (
                      <>
                        <Send size={16} /> {saving ? 'Đang phát sóng...' : 'Gửi Push ngay'}
                      </>
                    ) : deliveryMode === 'SCHEDULED' ? (
                      <>
                        <Clock size={16} /> {saving ? 'Đang lưu...' : 'Lưu lịch hẹn gửi'}
                      </>
                    ) : (
                      <>{saving ? 'Đang lưu...' : 'Lưu bản nháp'}</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Main>
    </>
  );
}
