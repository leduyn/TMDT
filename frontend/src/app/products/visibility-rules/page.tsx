'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Navbar from '@/components/Navbar';
import Main from '@/components/Main';
import PageHeader from '@/components/ui/PageHeader';
import GlassCard from '@/components/ui/GlassCard';
import Badge from '@/components/ui/Badge';
import SearchableSelect from '@/components/ui/SearchableSelect';
import VisibilityScheduleModal, { CategoryTreeNode } from './VisibilityScheduleModal';
import {
  visibilityApi,
  regionApi,
  categoryApi,
  productApi,
  agencyApi,
  customerApi,
  customerGroupApi,
  ProductVisibilityRuleDTO,
  ProductVisibilityRuleRequest,
  VisibilityProfileDTO,
  VisibilityProfileRequest,
  VisibilityScheduleDTO,
  VisibilityScheduleRequest,
  VisibilityScheduleItemRequest,
  VisibilityAction,
  VisibilityChannel,
  VisibilityScopeType,
  VisibilityTargetType,
  VisibilitySimulationResponse,
  ProvinceOptionDTO,
  BusinessRegionDTO,
  CategoryDTO,
  ProductDTO,
  AgencyDTO,
  CustomerDTO,
} from '@/lib/api';
import {
  Plus,
  Edit2,
  Trash2,
  Power,
  Play,
  Search,
  CheckCircle2,
  XCircle,
  X,
  Clock,
  Users,
  Layers,
  Zap,
  Ban,
} from 'lucide-react';

const RANK_OPTIONS = ['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'];

function buildCategoryTreeList(categories: CategoryDTO[]): CategoryTreeNode[] {
  const byParent = new Map<number | null, CategoryDTO[]>();
  for (const c of categories) {
    const pid = c.parentId ?? null;
    if (!byParent.has(pid)) byParent.set(pid, []);
    byParent.get(pid)!.push(c);
  }
  const result: CategoryTreeNode[] = [];
  const walk = (parentId: number | null, depth: number) => {
    const children = byParent.get(parentId) || [];
    children.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    for (const child of children) {
      result.push({ cat: child, depth });
      walk(child.id, depth + 1);
    }
  };
  walk(null, 0);
  const seen = new Set(result.map(r => r.cat.id));
  for (const c of categories) {
    if (!seen.has(c.id)) result.push({ cat: c, depth: c.level || 0 });
  }
  return result;
}

export default function ProductVisibilityRulesPage() {
  const [activeTab, setActiveTab] = useState<'PROFILES' | 'SCHEDULES' | 'RULES'>('PROFILES');

  const [profiles, setProfiles] = useState<VisibilityProfileDTO[]>([]);
  const [schedules, setSchedules] = useState<VisibilityScheduleDTO[]>([]);
  const [rules, setRules] = useState<ProductVisibilityRuleDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Reference data
  const [regions, setRegions] = useState<BusinessRegionDTO[]>([]);
  const [legacyProvinces, setLegacyProvinces] = useState<ProvinceOptionDTO[]>([]);
  const [currentProvinces, setCurrentProvinces] = useState<ProvinceOptionDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [agencies, setAgencies] = useState<AgencyDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [customerGroups, setCustomerGroups] = useState<{ id: number; name: string }[]>([]);

  // ─── Profile Modal State ───
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<number | null>(null);
  const [expandedProfileId, setExpandedProfileId] = useState<number | null>(null);

  // ─── Schedule Modal State (Form state isolated in VisibilityScheduleModal) ───
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<VisibilityScheduleDTO | null>(null);
  const [preselectedProfileId, setPreselectedProfileId] = useState<number | null>(null);

  // ─── Direct Rule Modal State ───
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);

  // Shared Audience Form State (used by Profile & Direct Rule modals)
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [action, setAction] = useState<VisibilityAction>('HIDE');
  const [channel, setChannel] = useState<VisibilityChannel>('ALL');
  const [scopeType, setScopeType] = useState<VisibilityScopeType>('CATEGORY');
  const [active, setActive] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [selectedAgencyIds, setSelectedAgencyIds] = useState<number[]>([]);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<number[]>([]);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [selectedRanks, setSelectedRanks] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<number[]>([]);
  const [selectedRegionIds, setSelectedRegionIds] = useState<number[]>([]);
  const [selectedLegacyProvinces, setSelectedLegacyProvinces] = useState<string[]>([]);
  const [selectedCurrentProvinces, setSelectedCurrentProvinces] = useState<string[]>([]);

  const [prodKeyword, setProdKeyword] = useState('');
  const [catKeyword, setCatKeyword] = useState('');
  const [agencyKeyword, setAgencyKeyword] = useState('');
  const [customerKeyword, setCustomerKeyword] = useState('');
  const [regionKeyword, setRegionKeyword] = useState('');
  const [groupKeyword, setGroupKeyword] = useState('');
  const [legacyProvKeyword, setLegacyProvKeyword] = useState('');
  const [currentProvKeyword, setCurrentProvKeyword] = useState('');

  // Simulator modal
  const [showSim, setShowSim] = useState(false);
  const [simProductId, setSimProductId] = useState<string>('');
  const [simAgencyId, setSimAgencyId] = useState<string>('');
  const [simCustomerId, setSimCustomerId] = useState<string>('');
  const [simChannel, setSimChannel] = useState<VisibilityChannel>('WEB');
  const [simCustomerChannel, setSimCustomerChannel] = useState('');
  const [simRank, setSimRank] = useState('');
  const [simRegionId, setSimRegionId] = useState('');
  const [simLegacyProv, setSimLegacyProv] = useState('');
  const [simCurrentProv, setSimCurrentProv] = useState('');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<VisibilitySimulationResponse | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [
        profileList,
        scheduleList,
        ruleList,
        regionList,
        legList,
        curList,
        catList,
        prodList,
        agencyList,
        custList,
        groupList,
      ] = await Promise.all([
        visibilityApi.getAllProfiles().catch(() => []),
        visibilityApi.getAllSchedules().catch(() => []),
        visibilityApi.getAllRules().catch(() => []),
        regionApi.getAll().catch(() => []),
        visibilityApi.getLegacyProvinces().catch(() => []),
        visibilityApi.getCurrentProvinces().catch(() => []),
        categoryApi.getAll().catch(() => []),
        productApi.getAll().catch(() => []),
        agencyApi.getAll().catch(() => []),
        customerApi.getAll().catch(() => []),
        customerGroupApi.getAll().catch(() => []),
      ]);
      setProfiles(profileList || []);
      setSchedules(scheduleList || []);
      setRules(ruleList || []);
      setRegions(regionList || []);
      setLegacyProvinces(legList || []);
      setCurrentProvinces(curList || []);
      setCategories(catList || []);
      setProducts(prodList || []);
      setAgencies(agencyList || []);
      setCustomers(custList || []);
      setCustomerGroups(groupList || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const categoryTree = useMemo(() => buildCategoryTreeList(categories), [categories]);
  const regionMap = useMemo(() => new Map(regions.map(r => [r.id, r.name])), [regions]);
  const productMap = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const categoryMap = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);

  // Memoized SearchableSelect options to prevent expensive array re-allocations
  const productSelectOptions = useMemo(() => products.map(p => ({
    value: String(p.id),
    label: p.name,
    subLabel: `Mã: ${p.productCode}`,
  })), [products]);

  const agencySelectOptions = useMemo(() => agencies.map(a => ({
    value: String(a.id),
    label: a.name,
    subLabel: `Mã: ${a.code}`,
  })), [agencies]);

  const customerSelectOptions = useMemo(() => customers.map(c => ({
    value: String(c.id),
    label: c.organizationName || c.receiverName || `KH #${c.id}`,
    subLabel: c.receiverPhone ? `SĐT: ${c.receiverPhone}` : undefined,
  })), [customers]);

  const regionSelectOptions = useMemo(() => regions.map(r => ({
    value: String(r.id),
    label: r.name,
    subLabel: r.code ? `Mã: ${r.code}` : undefined,
  })), [regions]);

  const legacyProvSelectOptions = useMemo(() => legacyProvinces.map(p => ({
    value: String(p.code),
    label: p.name,
    subLabel: `Mã: ${p.code}`,
  })), [legacyProvinces]);

  const currentProvSelectOptions = useMemo(() => currentProvinces.map(p => ({
    value: String(p.code),
    label: p.name,
    subLabel: `Mã: ${p.code}`,
  })), [currentProvinces]);

  const profileSelectOptions = useMemo(() => profiles.map(p => ({
    value: String(p.id),
    label: p.name,
    subLabel: p.description || undefined,
  })), [profiles]);

  const toggleItem = <T,>(arr: T[], item: T, setter: (next: T[]) => void) => {
    setter(arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item]);
  };

  const resetAudienceFields = () => {
    setName('');
    setDescription('');
    setChannel('ALL');
    setActive(true);
    setSelectedAgencyIds([]);
    setSelectedCustomerIds([]);
    setSelectedChannels([]);
    setSelectedRanks([]);
    setSelectedGroupIds([]);
    setSelectedRegionIds([]);
    setSelectedLegacyProvinces([]);
    setSelectedCurrentProvinces([]);
    setAgencyKeyword('');
    setCustomerKeyword('');
    setRegionKeyword('');
    setGroupKeyword('');
    setLegacyProvKeyword('');
    setCurrentProvKeyword('');
  };

  // ─── Profile Handlers ───

  const openCreateProfile = () => {
    setEditingProfileId(null);
    resetAudienceFields();
    setShowProfileModal(true);
  };

  const openEditProfile = (p: VisibilityProfileDTO) => {
    setEditingProfileId(p.id);
    setName(p.name);
    setDescription(p.description || '');
    setChannel(p.channel);
    setActive(p.active);
    setSelectedAgencyIds(p.includedAgencyIds || []);
    setSelectedCustomerIds(p.includedCustomerIds || []);
    setSelectedChannels(p.customerChannels || []);
    setSelectedRanks(p.rankLevels || []);
    setSelectedGroupIds(p.customerGroupIds || []);
    setSelectedRegionIds(p.businessRegionIds || []);
    setSelectedLegacyProvinces(p.legacyProvinceCodes || []);
    setSelectedCurrentProvinces(p.currentProvinceCodes || []);
    setAgencyKeyword('');
    setCustomerKeyword('');
    setRegionKeyword('');
    setGroupKeyword('');
    setLegacyProvKeyword('');
    setCurrentProvKeyword('');
    setShowProfileModal(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('Vui lòng nhập tên thiết lập đối tượng');
    setSaving(true);
    try {
      const payload: VisibilityProfileRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        channel,
        active,
        includedAgencyIds: selectedAgencyIds,
        includedCustomerIds: selectedCustomerIds,
        customerChannels: selectedChannels,
        rankLevels: selectedRanks,
        customerGroupIds: selectedGroupIds,
        businessRegionIds: selectedRegionIds,
        legacyProvinceCodes: selectedLegacyProvinces,
        currentProvinceCodes: selectedCurrentProvinces,
      };
      if (editingProfileId) {
        await visibilityApi.updateProfile(editingProfileId, payload);
      } else {
        await visibilityApi.createProfile(payload);
      }
      setShowProfileModal(false);
      await loadAll();
    } catch (err: unknown) {
      alert('Lưu thiết lập thất bại: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  // ─── Schedule Handlers ───

  const openCreateSchedule = (profileId?: number) => {
    setEditingSchedule(null);
    setPreselectedProfileId(profileId ?? null);
    setShowScheduleModal(true);
  };

  const openEditSchedule = (s: VisibilityScheduleDTO) => {
    setEditingSchedule(s);
    setPreselectedProfileId(null);
    setShowScheduleModal(true);
  };

  // ─── Direct Rule Handlers ───

  const openCreateRuleModal = () => {
    setEditingRuleId(null);
    resetAudienceFields();
    setAction('HIDE');
    setScopeType('CATEGORY');
    setStartDate('');
    setEndDate('');
    setSelectedProductIds([]);
    setSelectedCategoryIds([]);
    setShowRuleModal(true);
  };

  const openEditRuleModal = (r: ProductVisibilityRuleDTO) => {
    setEditingRuleId(r.id);
    setName(r.name);
    setDescription(r.description || '');
    setAction(r.action);
    setChannel(r.channel);
    setScopeType(r.scopeType);
    setActive(r.active);
    setStartDate(r.startDate ? r.startDate.slice(0, 16) : '');
    setEndDate(r.endDate ? r.endDate.slice(0, 16) : '');
    setSelectedProductIds(r.productIds || []);
    setSelectedCategoryIds(r.categoryIds || []);
    setSelectedAgencyIds(r.includedAgencyIds || []);
    setSelectedCustomerIds(r.includedCustomerIds || []);
    setSelectedChannels(r.customerChannels || []);
    setSelectedRanks(r.rankLevels || []);
    setSelectedGroupIds(r.customerGroupIds || []);
    setSelectedRegionIds(r.businessRegionIds || []);
    setSelectedLegacyProvinces(r.legacyProvinceCodes || []);
    setSelectedCurrentProvinces(r.currentProvinceCodes || []);
    setAgencyKeyword('');
    setCustomerKeyword('');
    setRegionKeyword('');
    setGroupKeyword('');
    setLegacyProvKeyword('');
    setCurrentProvKeyword('');
    setShowRuleModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('Vui lòng nhập tên quy tắc');
    setSaving(true);
    try {
      const payload: ProductVisibilityRuleRequest = {
        name: name.trim(),
        description: description.trim() || undefined,
        action,
        channel,
        scopeType,
        active,
        startDate: startDate ? (startDate.length === 16 ? `${startDate}:00` : startDate) : null,
        endDate: endDate ? (endDate.length === 16 ? `${endDate}:00` : endDate) : null,
        productIds: scopeType === 'PRODUCT' ? selectedProductIds : [],
        categoryIds: scopeType === 'CATEGORY' ? selectedCategoryIds : [],
        includedAgencyIds: selectedAgencyIds,
        includedCustomerIds: selectedCustomerIds,
        customerChannels: selectedChannels,
        rankLevels: selectedRanks,
        customerGroupIds: selectedGroupIds,
        businessRegionIds: selectedRegionIds,
        legacyProvinceCodes: selectedLegacyProvinces,
        currentProvinceCodes: selectedCurrentProvinces,
      };
      if (editingRuleId) {
        await visibilityApi.updateRule(editingRuleId, payload);
      } else {
        await visibilityApi.createRule(payload);
      }
      setShowRuleModal(false);
      await loadAll();
    } catch (err: unknown) {
      alert('Lưu thất bại: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simProductId) return alert('Vui lòng chọn sản phẩm cần kiểm tra');
    setSimLoading(true);
    try {
      const res = await visibilityApi.simulate({
        productId: Number(simProductId),
        agencyId: simAgencyId ? Number(simAgencyId) : null,
        customerId: simCustomerId ? Number(simCustomerId) : null,
        channel: simChannel,
        customerChannel: simCustomerChannel || undefined,
        rankLevel: simRank || undefined,
        businessRegionId: simRegionId ? Number(simRegionId) : null,
        legacyProvinceCode: simLegacyProv || undefined,
        currentProvinceCode: simCurrentProv || undefined,
      });
      setSimResult(res);
    } catch (err: unknown) {
      alert('Mô phỏng lỗi: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSimLoading(false);
    }
  };

  const renderAudienceSelectors = () => (
    <>
      <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-card-hover)' }}>
        <h4 style={{ margin: '0 0 10px' }}>Chỉ định trực tiếp Đại lý / Khách hàng (Ưu tiên cao nhất)</h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label className="form-label">Đại lý chỉ định ({selectedAgencyIds.length})</label>
            <input className="form-input" placeholder="Tìm đại lý..." value={agencyKeyword} onChange={e => setAgencyKeyword(e.target.value)} style={{ marginBottom: 6 }} />
            <div style={{ maxHeight: 140, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: 'var(--bg-card)' }}>
              {agencies
                .filter(a => !agencyKeyword.trim() || a.name.toLowerCase().includes(agencyKeyword.toLowerCase()) || a.code.toLowerCase().includes(agencyKeyword.toLowerCase()))
                .slice(0, 60)
                .map(a => (
                  <label key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input type="checkbox" checked={selectedAgencyIds.includes(a.id)} onChange={() => toggleItem(selectedAgencyIds, a.id, setSelectedAgencyIds)} />
                    <span>{a.name} ({a.code})</span>
                  </label>
                ))}
            </div>
          </div>
          <div>
            <label className="form-label">Khách hàng chỉ định ({selectedCustomerIds.length})</label>
            <input className="form-input" placeholder="Tìm khách hàng..." value={customerKeyword} onChange={e => setCustomerKeyword(e.target.value)} style={{ marginBottom: 6 }} />
            <div style={{ maxHeight: 140, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: 'var(--bg-card)' }}>
              {customers
                .filter(c => {
                  const label = `${c.organizationName || ''} ${c.receiverName || ''} ${c.receiverPhone || ''}`.toLowerCase();
                  return !customerKeyword.trim() || label.includes(customerKeyword.toLowerCase());
                })
                .slice(0, 60)
                .map(c => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input type="checkbox" checked={selectedCustomerIds.includes(c.id)} onChange={() => toggleItem(selectedCustomerIds, c.id, setSelectedCustomerIds)} />
                    <span>{c.organizationName || c.receiverName || `KH #${c.id}`} {c.receiverPhone ? `(${c.receiverPhone})` : ''}</span>
                  </label>
                ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-card-hover)' }}>
        <h4 style={{ margin: '0 0 12px' }}>Bộ lọc điều kiện (AND giữa các nhóm chọn — thỏa nhiều ĐK hơn được ưu tiên hơn)</h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label className="form-label">Loại khách hàng (Bán sỉ / Bán lẻ)</label>
            <div style={{ display: 'flex', gap: 16, padding: '6px 0' }}>
              {[
                { val: 'WHOLESALE', label: 'Bán sỉ (WHOLESALE)' },
                { val: 'RETAIL', label: 'Bán lẻ (RETAIL)' },
              ].map(opt => (
                <label key={opt.val} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectedChannels.includes(opt.val)} onChange={() => toggleItem(selectedChannels, opt.val, setSelectedChannels)} />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="form-label">Cấp bậc</label>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', padding: '6px 0' }}>
              {RANK_OPTIONS.map(rk => (
                <label key={rk} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectedRanks.includes(rk)} onChange={() => toggleItem(selectedRanks, rk, setSelectedRanks)} />
                  <span>{rk}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="form-label">Khu vực kinh doanh ({selectedRegionIds.length})</label>
            <input className="form-input" placeholder="Tìm khu vực..." value={regionKeyword} onChange={e => setRegionKeyword(e.target.value)} style={{ marginBottom: 6 }} />
            <div style={{ maxHeight: 130, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: 'var(--bg-card)' }}>
              {regions
                .filter(reg => {
                  const q = regionKeyword.trim().toLowerCase();
                  if (!q) return true;
                  return reg.name.toLowerCase().includes(q) || (reg.code && reg.code.toLowerCase().includes(q));
                })
                .map(reg => (
                  <label key={reg.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input type="checkbox" checked={selectedRegionIds.includes(reg.id)} onChange={() => toggleItem(selectedRegionIds, reg.id, setSelectedRegionIds)} />
                    <span>{reg.name} ({reg.code})</span>
                  </label>
                ))}
            </div>
          </div>

          <div>
            <label className="form-label">Nhóm khách hàng ({selectedGroupIds.length})</label>
            <input className="form-input" placeholder="Tìm nhóm khách hàng..." value={groupKeyword} onChange={e => setGroupKeyword(e.target.value)} style={{ marginBottom: 6 }} />
            <div style={{ maxHeight: 130, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: 'var(--bg-card)' }}>
              {customerGroups
                .filter(g => {
                  const q = groupKeyword.trim().toLowerCase();
                  if (!q) return true;
                  return g.name.toLowerCase().includes(q);
                })
                .map(g => (
                  <label key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input type="checkbox" checked={selectedGroupIds.includes(g.id)} onChange={() => toggleItem(selectedGroupIds, g.id, setSelectedGroupIds)} />
                    <span>{g.name}</span>
                  </label>
                ))}
            </div>
          </div>

          <div>
            <label className="form-label">Tỉnh/Thành trước sáp nhập ({selectedLegacyProvinces.length})</label>
            <input className="form-input" placeholder="Tìm tỉnh/thành trước sáp nhập..." value={legacyProvKeyword} onChange={e => setLegacyProvKeyword(e.target.value)} style={{ marginBottom: 6 }} />
            <div style={{ maxHeight: 145, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: 'var(--bg-card)' }}>
              {legacyProvinces
                .filter(p => {
                  const q = legacyProvKeyword.trim().toLowerCase();
                  if (!q) return true;
                  return p.name.toLowerCase().includes(q) || String(p.code).toLowerCase().includes(q);
                })
                .map(p => {
                  const code = String(p.code);
                  return (
                    <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', cursor: 'pointer', fontSize: '0.85rem' }}>
                      <input type="checkbox" checked={selectedLegacyProvinces.includes(code)} onChange={() => toggleItem(selectedLegacyProvinces, code, setSelectedLegacyProvinces)} />
                      <span>{p.name} ({code})</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <div>
            <label className="form-label">Tỉnh/Thành sau sáp nhập ({selectedCurrentProvinces.length})</label>
            <input className="form-input" placeholder="Tìm tỉnh/thành sau sáp nhập..." value={currentProvKeyword} onChange={e => setCurrentProvKeyword(e.target.value)} style={{ marginBottom: 6 }} />
            <div style={{ maxHeight: 145, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: 'var(--bg-card)' }}>
              {currentProvinces
                .filter(p => {
                  const q = currentProvKeyword.trim().toLowerCase();
                  if (!q) return true;
                  return p.name.toLowerCase().includes(q) || String(p.code).toLowerCase().includes(q);
                })
                .map(p => {
                  const code = String(p.code);
                  return (
                    <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 4px', cursor: 'pointer', fontSize: '0.85rem' }}>
                      <input type="checkbox" checked={selectedCurrentProvinces.includes(code)} onChange={() => toggleItem(selectedCurrentProvinces, code, setSelectedCurrentProvinces)} />
                      <span>{p.name} ({code})</span>
                    </label>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const filteredProfiles = profiles.filter(p =>
    !search.trim() || p.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const filteredSchedules = schedules.filter(s =>
    !search.trim() ||
    s.name.toLowerCase().includes(search.trim().toLowerCase()) ||
    s.code.toLowerCase().includes(search.trim().toLowerCase()) ||
    (s.profileName || '').toLowerCase().includes(search.trim().toLowerCase())
  );
  const filteredRules = rules.filter(r =>
    !search.trim() || r.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <>
      <Navbar />
      <Main>
        <PageHeader
          title="Ẩn / Hiện sản phẩm theo Đối tượng"
          subtitle="Bước 1: Tạo Thiết lập đối tượng thỏa bộ lọc → Bước 2: Lập Phiếu hẹn giờ cập nhật Danh mục / Sản phẩm (SHOW / HIDE)"
          icon="Eye"
          actions={
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn-secondary" onClick={() => { setSimResult(null); setShowSim(true); }}>
                <Play size={16} /> Mô phỏng & Kiểm tra
              </button>
              <button className="btn-secondary" onClick={openCreateProfile}>
                <Users size={16} /> + Thiết lập đối tượng
              </button>
              <button className="btn-primary" onClick={() => openCreateSchedule()}>
                <Clock size={16} /> + Phiếu hẹn giờ cập nhật
              </button>
            </div>
          }
        />

        {/* TABS */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <button
            className={activeTab === 'PROFILES' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveTab('PROFILES')}
          >
            <Users size={16} /> 1. Thiết lập Đối tượng ({profiles.length})
          </button>
          <button
            className={activeTab === 'SCHEDULES' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveTab('SCHEDULES')}
          >
            <Clock size={16} /> 2. Phiếu hẹn giờ cập nhật ({schedules.length})
          </button>
          <button
            className={activeTab === 'RULES' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setActiveTab('RULES')}
          >
            <Layers size={16} /> 3. Quy tắc nhanh ({rules.length})
          </button>
        </div>

        <GlassCard>
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 36, width: '100%' }}
                placeholder="Tìm kiếm theo tên thiết lập, mã phiếu hẹn giờ..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            {activeTab === 'RULES' && (
              <button className="btn-primary" onClick={openCreateRuleModal}>
                <Plus size={16} /> Tạo quy tắc nhanh
              </button>
            )}
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải dữ liệu...</div>
          ) : activeTab === 'PROFILES' ? (
            filteredProfiles.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Chưa có thiết lập đối tượng nào. Hãy bấm <b>+ Thiết lập đối tượng</b> để tạo nhóm đối tượng đầu tiên.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {filteredProfiles.map(p => {
                  const isExpanded = expandedProfileId === p.id;
                  return (
                    <div key={p.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 16, background: 'rgba(255,255,255,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-secondary)' }}>{p.name}</span>
                            <Badge label={p.active ? 'Đang bật' : 'Tạm tắt'} type={p.active ? 'success' : 'warning'} />
                            <Badge label={`Kênh: ${p.channel}`} type="info" />
                            {(p.includedAgencyIds.length > 0 || p.includedCustomerIds.length > 0) && (
                              <Badge label={`★ Đích danh: ${[p.includedAgencyIds.length > 0 ? `${p.includedAgencyIds.length} ĐL` : '', p.includedCustomerIds.length > 0 ? `${p.includedCustomerIds.length} KH` : ''].filter(Boolean).join(', ')}`} type="success" />
                            )}
                            <Badge label={`${p.items.length} SP / Danh mục`} type="primary" />
                          </div>
                          {p.description && (
                            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>{p.description}</div>
                          )}
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                            {p.includedAgencyIds.length > 0 && <span>• Đại lý chỉ định: <b>{p.includedAgencyIds.length}</b></span>}
                            {p.includedCustomerIds.length > 0 && <span>• KH chỉ định: <b>{p.includedCustomerIds.length}</b></span>}
                            {p.businessRegionIds.length > 0 && <span>• KV: {p.businessRegionIds.map(id => regionMap.get(id) || `#${id}`).join(', ')}</span>}
                            {p.legacyProvinceCodes.length > 0 && <span>• Tỉnh cũ: {p.legacyProvinceCodes.join(', ')}</span>}
                            {p.currentProvinceCodes.length > 0 && <span>• Tỉnh mới: {p.currentProvinceCodes.join(', ')}</span>}
                            {p.customerChannels.length > 0 && <span>• Loại KH: {p.customerChannels.join(', ')}</span>}
                            {p.rankLevels.length > 0 && <span>• Cấp bậc: {p.rankLevels.join(', ')}</span>}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 10px' }} onClick={() => openCreateSchedule(p.id)}>
                            <Clock size={14} /> Lập phiếu cập nhật
                          </button>
                          <button className="btn-secondary" style={{ fontSize: '0.82rem', padding: '6px 10px' }} onClick={() => setExpandedProfileId(isExpanded ? null : p.id)}>
                            {isExpanded ? 'Thu gọn' : `Xem cấu hình (${p.items.length})`}
                          </button>
                          <button className="icon-btn" title="Bật/Tắt" onClick={() => visibilityApi.toggleProfile(p.id).then(loadAll)}>
                            <Power size={16} color={p.active ? '#34d399' : '#94a3b8'} />
                          </button>
                          <button className="icon-btn" title="Sửa" onClick={() => openEditProfile(p)}>
                            <Edit2 size={16} />
                          </button>
                          <button className="icon-btn" title="Xóa" onClick={() => { if (confirm('Xóa thiết lập này?')) visibilityApi.deleteProfile(p.id).then(loadAll); }}>
                            <Trash2 size={16} color="#f87171" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                          {p.items.length === 0 ? (
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              Thiết lập này chưa có Danh mục/Sản phẩm nào. Hãy bấm <b>Lập phiếu cập nhật</b> để thêm danh mục hoặc sản phẩm.
                            </div>
                          ) : (
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                              <thead>
                                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                                  <th style={{ padding: 8 }}>Loại</th>
                                  <th style={{ padding: 8 }}>Danh mục / Sản phẩm</th>
                                  <th style={{ padding: 8 }}>Trạng thái</th>
                                  <th style={{ padding: 8 }}>Hiệu lực từ</th>
                                  <th style={{ padding: 8, textAlign: 'right' }}>Xóa</th>
                                </tr>
                              </thead>
                              <tbody>
                                {p.items.map(item => (
                                  <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: 8 }}>{item.targetType === 'CATEGORY' ? 'Danh mục' : 'Sản phẩm'}</td>
                                    <td style={{ padding: 8, fontWeight: 600 }}>{item.targetName} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({item.targetCode})</span></td>
                                    <td style={{ padding: 8 }}>
                                      <Badge label={item.action === 'SHOW' ? 'HIỆN (SHOW)' : 'ẨN (HIDE)'} type={item.action === 'SHOW' ? 'success' : 'error'} />
                                    </td>
                                    <td style={{ padding: 8, color: 'var(--text-muted)' }}>
                                      {item.effectiveAt ? new Date(item.effectiveAt).toLocaleString('vi-VN') : '—'}
                                    </td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>
                                      <button className="icon-btn" onClick={() => visibilityApi.removeProfileItem(p.id, item.id).then(loadAll)}>
                                        <Trash2 size={14} color="#f87171" />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : activeTab === 'SCHEDULES' ? (
            filteredSchedules.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Chưa có phiếu hẹn giờ nào.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 10px' }}>Mã / Tên phiếu</th>
                      <th style={{ padding: '12px 10px' }}>Thiết lập đối tượng</th>
                      <th style={{ padding: '12px 10px' }}>Chi tiết Danh mục / SP</th>
                      <th style={{ padding: '12px 10px' }}>Giờ hẹn áp dụng</th>
                      <th style={{ padding: '12px 10px' }}>Trạng thái</th>
                      <th style={{ padding: '12px 10px', textAlign: 'right' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSchedules.map(s => (
                      <tr key={s.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <td style={{ padding: '12px 10px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--accent-light)' }}>{s.code}</div>
                          <div style={{ fontWeight: 600, color: '#f8fafc' }}>{s.name}</div>
                          {s.note && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{s.note}</div>}
                        </td>
                        <td style={{ padding: '12px 10px', fontWeight: 600 }}>{s.profileName}</td>
                        <td style={{ padding: '12px 10px', fontSize: '0.82rem' }}>
                          {s.items.slice(0, 3).map(it => (
                            <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                              <span style={{ color: it.action === 'SHOW' ? '#34d399' : '#f87171', fontWeight: 700 }}>
                                [{it.action === 'SHOW' ? 'HIỆN' : 'ẨN'}]
                              </span>
                              <span>{it.targetType === 'CATEGORY' ? 'DM' : 'SP'}: {it.targetName}</span>
                            </div>
                          ))}
                          {s.items.length > 3 && <div style={{ color: 'var(--text-muted)' }}>+{s.items.length - 3} mục khác...</div>}
                        </td>
                        <td style={{ padding: '12px 10px', fontSize: '0.84rem' }}>
                          <div>Hẹn: {new Date(s.scheduledAt).toLocaleString('vi-VN')}</div>
                          {s.executedAt && <div style={{ color: '#34d399', fontSize: '0.78rem' }}>Đã chạy: {new Date(s.executedAt).toLocaleString('vi-VN')}</div>}
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          <Badge
                            label={s.status === 'EXECUTED' ? 'Đã thực thi' : s.status === 'CANCELLED' ? 'Đã hủy' : 'Chờ chạy'}
                            type={s.status === 'EXECUTED' ? 'success' : s.status === 'CANCELLED' ? 'error' : 'warning'}
                          />
                        </td>
                        <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                          {s.status === 'PENDING' && (
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button className="icon-btn" title="Thực thi ngay" onClick={() => visibilityApi.executeScheduleNow(s.id).then(loadAll)}>
                                <Zap size={16} color="#34d399" />
                              </button>
                              <button className="icon-btn" title="Sửa phiếu" onClick={() => openEditSchedule(s)}>
                                <Edit2 size={16} />
                              </button>
                              <button className="icon-btn" title="Hủy phiếu" onClick={() => { if (confirm('Hủy phiếu hẹn giờ này?')) visibilityApi.cancelSchedule(s.id).then(loadAll); }}>
                                <Ban size={16} color="#f87171" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px 10px' }}>Quy tắc</th>
                    <th style={{ padding: '12px 10px' }}>Hành động</th>
                    <th style={{ padding: '12px 10px' }}>Phạm vi</th>
                    <th style={{ padding: '12px 10px' }}>Trạng thái</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRules.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <td style={{ padding: '12px 10px', fontWeight: 700 }}>{r.name}</td>
                      <td style={{ padding: '12px 10px' }}>
                        <Badge label={r.action === 'SHOW' ? 'HIỆN' : 'ẨN'} type={r.action === 'SHOW' ? 'success' : 'error'} />
                      </td>
                      <td style={{ padding: '12px 10px' }}>{r.scopeType}</td>
                      <td style={{ padding: '12px 10px' }}>
                        <Badge label={r.active ? 'Đang bật' : 'Tạm tắt'} type={r.active ? 'success' : 'warning'} />
                      </td>
                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="icon-btn" onClick={() => visibilityApi.toggleRule(r.id).then(loadAll)}><Power size={16} /></button>
                          <button className="icon-btn" onClick={() => openEditRuleModal(r)}><Edit2 size={16} /></button>
                          <button className="icon-btn" onClick={() => { if (confirm('Xóa quy tắc?')) visibilityApi.deleteRule(r.id).then(loadAll); }}><Trash2 size={16} color="#f87171" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        {/* MODAL 1: THIẾT LẬP ĐỐI TƯỢNG */}
        {showProfileModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: 920, maxHeight: '92vh', overflowY: 'auto', padding: 24, borderRadius: 16, background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{editingProfileId ? 'Cập nhật Thiết lập Đối tượng' : 'Tạo Thiết lập Đối tượng'}</h2>
                <button className="icon-btn" onClick={() => setShowProfileModal(false)}><X size={20} /></button>
              </div>
              <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="form-label">Tên thiết lập đối tượng *</label>
                    <input className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="VD: Đại lý Vàng Miền Nam" required />
                  </div>
                  <div>
                    <label className="form-label">Kênh áp dụng</label>
                    <select className="form-input" value={channel} onChange={e => setChannel(e.target.value as VisibilityChannel)}>
                      <option value="ALL">Tất cả (Web + App)</option>
                      <option value="WEB">Chỉ Web</option>
                      <option value="APP">Chỉ App</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Trạng thái</label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, cursor: 'pointer' }}>
                      <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} />
                      <span>Đang bật</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="form-label">Mô tả</label>
                  <input className="form-input" value={description} onChange={e => setDescription(e.target.value)} />
                </div>
                {renderAudienceSelectors()}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button type="button" className="btn-secondary" onClick={() => setShowProfileModal(false)}>Hủy</button>
                  <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu thiết lập'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: PHIẾU HẸN GIỜ CẬP NHẬT DANH MỤC / SẢN PHẨM (Tách biệt State để tối ưu hiệu năng gõ phím) */}
        <VisibilityScheduleModal
          isOpen={showScheduleModal}
          onClose={() => setShowScheduleModal(false)}
          onSuccess={async () => {
            setActiveTab('SCHEDULES');
            await loadAll();
          }}
          editingSchedule={editingSchedule}
          preselectedProfileId={preselectedProfileId}
          profiles={profiles}
          profileSelectOptions={profileSelectOptions}
          products={products}
          categoryTree={categoryTree}
          productMap={productMap}
          categoryMap={categoryMap}
        />

        {/* MODAL 3: QUY TẮC NHANH */}
        {showRuleModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: 940, maxHeight: '92vh', overflowY: 'auto', padding: 24, borderRadius: 16, background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{editingRuleId ? 'Cập nhật Quy tắc' : 'Tạo Quy tắc nhanh'}</h2>
                <button className="icon-btn" onClick={() => setShowRuleModal(false)}><X size={20} /></button>
              </div>
              <form onSubmit={handleSaveRule} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="form-label">Tên quy tắc *</label>
                    <input className="form-input" value={name} onChange={e => setName(e.target.value)} required />
                  </div>
                  <div>
                    <label className="form-label">Hành động</label>
                    <select className="form-input" value={action} onChange={e => setAction(e.target.value as VisibilityAction)}>
                      <option value="HIDE">ẨN (HIDE)</option>
                      <option value="SHOW">HIỆN (SHOW)</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Phạm vi</label>
                    <select className="form-input" value={scopeType} onChange={e => setScopeType(e.target.value as VisibilityScopeType)}>
                      <option value="CATEGORY">Danh mục</option>
                      <option value="PRODUCT">Sản phẩm</option>
                      <option value="ALL">Tất cả</option>
                    </select>
                  </div>
                </div>
                {scopeType === 'CATEGORY' && (
                  <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
                    <input className="form-input" placeholder="Lọc danh mục..." value={catKeyword} onChange={e => setCatKeyword(e.target.value)} style={{ marginBottom: 6 }} />
                    {categoryTree.filter(n => !catKeyword.trim() || n.cat.name.toLowerCase().includes(catKeyword.toLowerCase())).map(({ cat, depth }) => (
                      <label key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 3, paddingBottom: 3, paddingRight: 6, paddingLeft: 6 + depth * 18, cursor: 'pointer', fontSize: '0.85rem' }}>
                        <input type="checkbox" checked={selectedCategoryIds.includes(cat.id)} onChange={() => toggleItem(selectedCategoryIds, cat.id, setSelectedCategoryIds)} />
                        <span>{cat.name}</span>
                      </label>
                    ))}
                  </div>
                )}
                {scopeType === 'PRODUCT' && (
                  <div style={{ maxHeight: 160, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
                    <input className="form-input" placeholder="Lọc sản phẩm..." value={prodKeyword} onChange={e => setProdKeyword(e.target.value)} style={{ marginBottom: 6 }} />
                    {products.filter(p => !prodKeyword.trim() || p.name.toLowerCase().includes(prodKeyword.toLowerCase())).slice(0, 60).map(p => (
                      <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 6px', cursor: 'pointer', fontSize: '0.85rem' }}>
                        <input type="checkbox" checked={selectedProductIds.includes(p.id)} onChange={() => toggleItem(selectedProductIds, p.id, setSelectedProductIds)} />
                        <span>{p.name}</span>
                      </label>
                    ))}
                  </div>
                )}
                {renderAudienceSelectors()}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button type="button" className="btn-secondary" onClick={() => setShowRuleModal(false)}>Hủy</button>
                  <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu quy tắc'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 4: MÔ PHỎNG & KIỂM TRA ƯU TIÊN */}
        {showSim && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: 820, maxHeight: '90vh', overflowY: 'auto', padding: 24, borderRadius: 16, background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Mô phỏng & Kiểm tra Thứ tự Ưu tiên</h2>
                <button className="icon-btn" onClick={() => setShowSim(false)}><X size={20} /></button>
              </div>
              <form onSubmit={handleSimulate} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="form-label">Sản phẩm *</label>
                    <SearchableSelect
                      options={productSelectOptions}
                      value={simProductId}
                      onChange={val => setSimProductId(val ? String(val) : '')}
                      placeholder="-- Chọn sản phẩm * --"
                      isClearable={false}
                    />
                  </div>
                  <div>
                    <label className="form-label">Đại lý</label>
                    <SearchableSelect
                      options={agencySelectOptions}
                      value={simAgencyId}
                      onChange={val => setSimAgencyId(val ? String(val) : '')}
                      placeholder="-- Không chọn --"
                    />
                  </div>
                  <div>
                    <label className="form-label">Khách hàng</label>
                    <SearchableSelect
                      options={customerSelectOptions}
                      value={simCustomerId}
                      onChange={val => setSimCustomerId(val ? String(val) : '')}
                      placeholder="-- Không chọn --"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  <div>
                    <label className="form-label">Giả lập Loại KH</label>
                    <select className="form-input" value={simCustomerChannel} onChange={e => setSimCustomerChannel(e.target.value)}>
                      <option value="">(Theo hồ sơ)</option>
                      <option value="WHOLESALE">WHOLESALE (Bán sỉ)</option>
                      <option value="RETAIL">RETAIL (Bán lẻ)</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Giả lập Cấp bậc</label>
                    <select className="form-input" value={simRank} onChange={e => setSimRank(e.target.value)}>
                      <option value="">(Theo hồ sơ)</option>
                      {RANK_OPTIONS.map(rk => <option key={rk} value={rk}>{rk}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Giả lập Khu vực KD</label>
                    <SearchableSelect
                      options={regionSelectOptions}
                      value={simRegionId}
                      onChange={val => setSimRegionId(val ? String(val) : '')}
                      placeholder="(Theo hồ sơ)"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="form-label">Tỉnh trước sáp nhập</label>
                    <SearchableSelect
                      options={legacyProvSelectOptions}
                      value={simLegacyProv}
                      onChange={val => setSimLegacyProv(val ? String(val) : '')}
                      placeholder="(Theo hồ sơ)"
                    />
                  </div>
                  <div>
                    <label className="form-label">Tỉnh sau sáp nhập</label>
                    <SearchableSelect
                      options={currentProvSelectOptions}
                      value={simCurrentProv}
                      onChange={val => setSimCurrentProv(val ? String(val) : '')}
                      placeholder="(Theo hồ sơ)"
                    />
                  </div>
                  <div>
                    <label className="form-label">Kênh</label>
                    <select className="form-input" value={simChannel} onChange={e => setSimChannel(e.target.value as VisibilityChannel)}>
                      <option value="WEB">WEB</option>
                      <option value="APP">APP</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn-primary" disabled={simLoading}>
                    <Play size={16} /> {simLoading ? 'Đang kiểm tra...' : 'Kiểm tra hiển thị'}
                  </button>
                </div>
              </form>

              {simResult && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {simResult.visible ? <CheckCircle2 size={26} color="#34d399" /> : <XCircle size={26} color="#f87171" />}
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1.05rem', color: simResult.visible ? '#34d399' : '#f87171' }}>
                        Kết quả: {simResult.visible ? 'HIỂN THỊ (SHOW)' : 'BỊ ẨN (HIDE)'}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Nguồn quyết định: {simResult.decisionSource === 'RULE' ? `${simResult.winningRuleName} (${simResult.winningAction})` : 'Mặc định trên sản phẩm'}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.03)' }}>
                    {simResult.resolvedContextSummary}
                  </div>
                  {simResult.matchedRules.length > 0 && (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                          <th style={{ padding: 8 }}>Thiết lập / Quy tắc</th>
                          <th style={{ padding: 8 }}>Action</th>
                          <th style={{ padding: 8 }}>Ưu tiên 1 (Đích danh)</th>
                          <th style={{ padding: 8 }}>Ưu tiên 2 (Số ĐK)</th>
                          <th style={{ padding: 8 }}>Tổng phân loại</th>
                          <th style={{ padding: 8 }}>Ngọn-Nhánh-Gốc</th>
                          <th style={{ padding: 8 }}>Thời gian</th>
                        </tr>
                      </thead>
                      <tbody>
                        {simResult.matchedRules.map((m, idx) => {
                          const p1 = m.priority1Score ?? m.directPriority;
                          const p2 = m.priority2Score ?? m.matchedConditionCount;
                          const label = m.priorityLabel || (p1 > 0 && p2 > 0 ? `(ƯT 1 + ${p1}) + (ƯT 2 + ${p2})` : p1 > 0 ? `ƯT 1 + ${p1}` : p2 > 0 ? `ƯT 2 + ${p2}` : 'Tất cả (0)');
                          return (
                            <tr key={`${m.ruleId}-${idx}`} style={{
                              borderBottom: '1px solid rgba(255,255,255,0.05)',
                              background: m.winner ? 'rgba(16,185,129,0.1)' : 'transparent'
                            }}>
                              <td style={{ padding: 8, fontWeight: m.winner ? 700 : 400 }}>
                                {m.winner ? <span style={{ color: '#10b981', marginRight: 4 }}>★</span> : null}
                                {m.ruleName}
                              </td>
                              <td style={{ padding: 8 }}>
                                <span style={{ fontWeight: 600, color: m.action === 'SHOW' ? '#10b981' : '#f87171' }}>{m.action}</span>
                              </td>
                              <td style={{ padding: 8 }}>
                                {p1 === 2 ? (
                                  <span style={{ padding: '2px 6px', borderRadius: 4, background: 'rgba(16,185,129,0.15)', color: '#10b981', fontWeight: 600 }}>★ ĐL & KH (+2)</span>
                                ) : p1 === 1 ? (
                                  <span style={{ padding: '2px 6px', borderRadius: 4, background: 'rgba(59,130,246,0.15)', color: '#60a5fa', fontWeight: 600 }}>★ Đích danh (+1)</span>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)' }}>0 (Chung)</span>
                                )}
                              </td>
                              <td style={{ padding: 8 }}>
                                {p2 > 0 ? (
                                  <span style={{ padding: '2px 6px', borderRadius: 4, background: 'rgba(139,92,246,0.15)', color: '#a78bfa', fontWeight: 600 }}>+{p2} ĐK</span>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)' }}>0</span>
                                )}
                              </td>
                              <td style={{ padding: 8, fontWeight: 600, color: m.winner ? '#10b981' : 'var(--text-secondary)' }}>
                                {label}
                              </td>
                              <td style={{ padding: 8 }}>
                                {m.scopeRank === 1000 ? 'Sản phẩm (1000)' : m.scopeRank > 100 ? `Danh mục (${m.scopeRank})` : 'Tất cả (0)'}
                              </td>
                              <td style={{ padding: 8, color: 'var(--text-muted)' }}>
                                {m.effectiveStart ? new Date(m.effectiveStart).toLocaleString('vi-VN') : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Main>
    </>
  );
}
