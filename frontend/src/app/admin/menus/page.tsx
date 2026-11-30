'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Save, 
  ChevronDown, 
  ChevronRight, 
  ChevronUp, 
  ArrowLeft, 
  ArrowRight, 
  Layers,
  LayoutDashboard,
  ShoppingBag,
  FileText,
  CreditCard,
  Building2,
  Users,
  User,
  Settings,
  ShieldCheck,
  Trophy,
  Home,
  Clock,
  Timer,
  HelpCircle,
  BarChart,
  BookOpen,
  Target,
  MapPin,
  ArrowUpDown,
  CheckCircle,
  Menu as MenuIcon,
  List,
  Edit3,
  Power,
  Eye,
  Globe,
  Sparkles,
  X,
  Megaphone,
  Star
} from 'lucide-react';

interface MenuItem {
  id?: number;
  tempId: string;
  label: string;
  icon: string;
  type: 'CUSTOM_LINK' | 'SYSTEM_PAGE' | 'CATEGORY_LINK';
  url: string;
  target: string;
  requiredRoles: string[];
  sortOrder: number;
  depth: number;
  isActive: boolean;
  expanded?: boolean;
}

interface MenuContainer {
  id: number;
  name: string;
  location: string;
  isActive: boolean;
  itemCount?: number;
}

const LOCATION_INFO: Record<string, { label: string; color: string }> = {
  PRIMARY_SIDEBAR: { label: 'Thanh bên chính', color: '#6366f1' },
  TOP_NAVBAR: { label: 'Thanh trên cùng', color: '#f59e0b' },
  FOOTER_NAVBAR: { label: 'Chân trang', color: '#10b981' },
};

const AVAILABLE_ICONS = [
  { name: 'LayoutDashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { name: 'Home', icon: Home, label: 'Trang chủ' },
  { name: 'ShoppingBag', icon: ShoppingBag, label: 'Sản phẩm' },
  { name: 'Layers', icon: Layers, label: 'Danh mục / Loại' },
  { name: 'ClipboardList', icon: FileText, label: 'Bảng giá / Công nợ' },
  { name: 'Timer', icon: Timer, label: 'Timer / Override' },
  { name: 'Clock', icon: Clock, label: 'Đồng hồ' },
  { name: 'ShieldCheck', icon: ShieldCheck, label: 'Bảo vệ / Chính sách' },
  { name: 'FileText', icon: FileText, label: 'Đơn hàng' },
  { name: 'Building2', icon: Building2, label: 'Công ty / Đại lý' },
  { name: 'Users', icon: Users, label: 'Người dùng / Khách hàng' },
  { name: 'User', icon: User, label: 'Cá nhân' },
  { name: 'CreditCard', icon: CreditCard, label: 'Tín dụng' },
  { name: 'Trophy', icon: Trophy, label: 'Thành tích' },
  { name: 'HelpCircle', icon: HelpCircle, label: 'Khảo sát / Trợ giúp' },
  { name: 'BarChart', icon: BarChart, label: 'Báo cáo / Thống kê' },
  { name: 'BookOpen', icon: BookOpen, label: 'Hướng dẫn' },
  { name: 'Target', icon: Target, label: 'Mục tiêu' },
  { name: 'Megaphone', icon: Megaphone, label: 'Banner / Quảng bá' },
  { name: 'Star', icon: Star, label: 'Đánh giá sản phẩm' },
  { name: 'MapPin', icon: MapPin, label: 'Vị trí / Địa chỉ' },
  { name: 'ArrowUpDown', icon: ArrowUpDown, label: 'Yêu cầu nâng cấp' },
  { name: 'Settings', icon: Settings, label: 'Cài đặt' },
];

const DEFAULT_SYSTEM_PAGES = [
  { label: 'Trang chủ', url: '/', icon: 'Home' },
  { label: 'Tổng quan Dashboard', url: '/dashboard', icon: 'LayoutDashboard' },
  { label: 'Sản phẩm', url: '/products', icon: 'ShoppingBag' },
  { label: 'Đánh giá sản phẩm', url: '/admin/reviews', icon: 'Star' },
  { label: 'Danh mục sản phẩm', url: '/categories', icon: 'Layers' },
  { label: 'Loại sản phẩm', url: '/product-types', icon: 'Layers' },
  { label: 'Bảng giá', url: '/price-lists', icon: 'ClipboardList' },
  { label: 'Override giá', url: '/price-override-vouchers', icon: 'Timer' },
  { label: 'Hẹn giờ giá', url: '/price-vouchers', icon: 'Clock' },
  { label: 'Chính sách bán hàng', url: '/sales-policies', icon: 'ShieldCheck' },
  { label: 'Quản lý Đơn hàng', url: '/orders', icon: 'FileText' },
  { label: 'Khách hàng (Đại lý)', url: '/agencies', icon: 'Building2' },
  { label: 'Người mua', url: '/customers', icon: 'Users' },
  { label: 'Người dùng', url: '/users', icon: 'User' },
  { label: 'Khu vực kinh doanh', url: '/regions', icon: 'MapPin' },
  { label: 'Tín dụng', url: '/credit', icon: 'CreditCard' },
  { label: 'Công nợ', url: '/credit/debts', icon: 'ClipboardList' },
  { label: 'Tích điểm & Vinh danh', url: '/dashboard/loyalty', icon: 'Trophy' },
  { label: 'Khảo sát', url: '/survey/questions', icon: 'HelpCircle' },
  { label: 'Báo cáo khảo sát', url: '/survey/reports', icon: 'BarChart' },
  { label: 'Hướng dẫn hệ thống', url: '/admin/guides', icon: 'BookOpen' },
  { label: 'Guide Targets', url: '/admin/guide-targets', icon: 'Target' },
  { label: 'Quản lý Banner', url: '/admin/banners', icon: 'Megaphone' },
  { label: 'Cài đặt hệ thống', url: '/settings', icon: 'Settings' },
];

type ActiveTab = 'list' | 'builder';

export default function AdminMenuBuilderPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('list');
  const [menus, setMenus] = useState<MenuContainer[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState<number | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
  const [customLink, setCustomLink] = useState({ url: 'https://', label: '' });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newMenuData, setNewMenuData] = useState({ name: 'Sidebar Menu Mới', location: 'PRIMARY_SIDEBAR' });
  const [accordionState, setAccordionState] = useState({ pages: true, categories: false, custom: false });

  useEffect(() => {
    fetchMenus();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/categories', { headers: { Authorization: token ? `Bearer ${token}` : '' } });
      if (res.ok) setCategories(await res.json());
    } catch (err) { console.error(err); }
  };

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/menus', { headers: { Authorization: token ? `Bearer ${token}` : '' } });
      if (res.ok) {
        const data: MenuContainer[] = await res.json();
        setMenus(data);
        if (data.length > 0) {
          const defaultMenu = data.find(m => m.location === 'PRIMARY_SIDEBAR' && m.isActive) || data[0];
          setSelectedMenuId(defaultMenu.id);
          loadMenuTree(defaultMenu.id);
        } else {
          createDefaultPrimaryMenu();
        }
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const createDefaultPrimaryMenu = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/menus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: token ? `Bearer ${token}` : '' },
        body: JSON.stringify({ name: 'Thanh điều hướng chính', location: 'PRIMARY_SIDEBAR', isActive: true })
      });
      if (res.ok) {
        const created = await res.json();
        setMenus([created]);
        setSelectedMenuId(created.id);
        setMenuItems([]);
      }
    } catch (err) { console.error(err); }
  };

  const loadMenuTree = async (menuId: number) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/admin/menus/${menuId}`, { headers: { Authorization: token ? `Bearer ${token}` : '' } });
      if (res.ok) {
        const data = await res.json();
        setMenuItems(flattenTree(data.items || []));
      }
    } catch (err) { console.error(err); }
  };

  const flattenTree = (items: any[], depth = 0): MenuItem[] => {
    let result: MenuItem[] = [];
    items.forEach((item, index) => {
      result.push({
        id: item.id,
        tempId: item.id ? String(item.id) : `temp-${Date.now()}-${Math.random()}`,
        label: item.label, icon: item.icon || 'LayoutDashboard',
        type: item.type || 'CUSTOM_LINK', url: item.url || '/',
        target: item.target || '_self', requiredRoles: item.requiredRoles || [],
        sortOrder: index, depth, isActive: item.isActive !== false, expanded: false,
      });
      if (item.children?.length > 0) result = result.concat(flattenTree(item.children, depth + 1));
    });
    return result;
  };

  const buildTreeFromFlat = (flatList: MenuItem[]) => {
    const rootNodes: any[] = [];
    const stack: { node: any; depth: number }[] = [];
    flatList.forEach((item, index) => {
      const node: any = {
        label: item.label, icon: item.icon, type: item.type,
        url: item.url, target: item.target, requiredRoles: item.requiredRoles,
        sortOrder: index, depth: item.depth, isActive: item.isActive, children: []
      };
      while (stack.length > 0 && stack[stack.length - 1].depth >= item.depth) stack.pop();
      if (stack.length === 0) rootNodes.push(node);
      else stack[stack.length - 1].node.children.push(node);
      stack.push({ node, depth: item.depth });
    });
    return rootNodes;
  };

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(msg); setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSaveMenuTree = async () => {
    if (!selectedMenuId) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/admin/menus/${selectedMenuId}/tree`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: token ? `Bearer ${token}` : '' },
        body: JSON.stringify({ items: buildTreeFromFlat(menuItems) })
      });
      if (res.ok) { showToast('Đã lưu cấu trúc Menu thành công!'); loadMenuTree(selectedMenuId); fetchMenus(); }
      else showToast('Lỗi khi lưu Menu', 'error');
    } catch (err) { showToast('Lỗi kết nối server', 'error'); }
    finally { setSaving(false); }
  };

  const handleSeedDefaultMenuTree = async () => {
    if (!selectedMenuId) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/admin/menus/${selectedMenuId}/seed-default`, {
        method: 'POST',
        headers: { Authorization: token ? `Bearer ${token}` : '' }
      });
      if (res.ok) {
        showToast('Đã nạp cấu trúc menu 21 trang hệ thống thành công!');
        loadMenuTree(selectedMenuId);
        fetchMenus();
      } else {
        showToast('Lỗi khi nạp cấu trúc mặc định', 'error');
      }
    } catch (err) {
      showToast('Lỗi kết nối server', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSystemPages = () => {
    const newItems: MenuItem[] = selectedPages.map(pageUrl => {
      const p = DEFAULT_SYSTEM_PAGES.find(pg => pg.url === pageUrl);
      return { tempId: `temp-${Date.now()}-${Math.random()}`, label: p?.label || pageUrl, icon: p?.icon || 'LayoutDashboard', type: 'SYSTEM_PAGE', url: pageUrl, target: '_self', requiredRoles: ['ROLE_USER'], sortOrder: menuItems.length, depth: 0, isActive: true, expanded: false };
    });
    setMenuItems(prev => [...prev, ...newItems]);
    setSelectedPages([]);
    showToast(`Đã thêm ${newItems.length} mục vào Menu!`);
  };

  const handleAddCategories = () => {
    const newItems: MenuItem[] = selectedCategories.map(catId => {
      const cat = categories.find(c => c.id === catId);
      return { tempId: `temp-${Date.now()}-${Math.random()}`, label: cat?.name || `Danh mục #${catId}`, icon: 'Layers', type: 'CATEGORY_LINK', url: `/products?categoryId=${catId}`, target: '_self', requiredRoles: ['ROLE_USER'], sortOrder: menuItems.length, depth: 0, isActive: true, expanded: false };
    });
    setMenuItems(prev => [...prev, ...newItems]);
    setSelectedCategories([]);
    showToast(`Đã thêm ${newItems.length} danh mục vào Menu!`);
  };

  const handleAddCustomLink = () => {
    if (!customLink.label || !customLink.url) return;
    setMenuItems(prev => [...prev, { tempId: `temp-${Date.now()}-${Math.random()}`, label: customLink.label, icon: 'Globe', type: 'CUSTOM_LINK', url: customLink.url, target: '_self', requiredRoles: ['ROLE_USER'], sortOrder: prev.length, depth: 0, isActive: true, expanded: false }]);
    setCustomLink({ url: 'https://', label: '' });
    showToast('Đã thêm liên kết tùy chỉnh!');
  };

  const moveItem = (index: number, dir: 'UP' | 'DOWN') => {
    if ((dir === 'UP' && index === 0) || (dir === 'DOWN' && index === menuItems.length - 1)) return;
    const updated = [...menuItems];
    const ti = dir === 'UP' ? index - 1 : index + 1;
    [updated[index], updated[ti]] = [updated[ti], updated[index]];
    setMenuItems(updated);
  };

  const changeDepth = (index: number, delta: number) => {
    const updated = [...menuItems];
    const cur = updated[index];
    const prev = index > 0 ? updated[index - 1] : null;
    let nd = cur.depth + delta;
    if (nd < 0) nd = 0;
    if (prev && nd > prev.depth + 1) nd = prev.depth + 1;
    if (!prev) nd = 0;
    cur.depth = nd;
    setMenuItems(updated);
  };

  const removeItem = (tempId: string) => setMenuItems(prev => prev.filter(i => i.tempId !== tempId));
  const updateItemField = (tempId: string, field: keyof MenuItem, value: any) =>
    setMenuItems(prev => prev.map(i => i.tempId === tempId ? { ...i, [field]: value } : i));

  const handleCreateMenu = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/menus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: token ? `Bearer ${token}` : '' },
        body: JSON.stringify(newMenuData)
      });
      if (res.ok) {
        const created = await res.json();
        setMenus(prev => [...prev, created]);
        setSelectedMenuId(created.id); setMenuItems([]);
        setShowCreateModal(false); showToast('Đã tạo Menu mới!');
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteMenu = async (menuId?: number) => {
    const targetId = menuId || selectedMenuId;
    if (!targetId || !confirm('Bạn có chắc muốn xóa Menu này?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/admin/menus/${targetId}`, { method: 'DELETE', headers: { Authorization: token ? `Bearer ${token}` : '' } });
      if (res.ok) { showToast('Đã xóa Menu!'); fetchMenus(); }
    } catch (err) { console.error(err); }
  };

  const handleActivateMenu = async (menuId: number) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/admin/menus/${menuId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: token ? `Bearer ${token}` : '' },
        body: JSON.stringify({ isActive: true })
      });
      if (res.ok) { showToast('Đã kích hoạt Menu! Sidebar sẽ tự động cập nhật.'); fetchMenus(); }
      else showToast('Lỗi khi kích hoạt menu', 'error');
    } catch (err) { showToast('Lỗi kết nối server', 'error'); }
  };

  const handleEditMenu = (menuId: number) => {
    setSelectedMenuId(menuId); loadMenuTree(menuId); setActiveTab('builder');
  };

  const selectedMenu = menus.find(m => m.id === selectedMenuId);
  const menusByLocation = menus.reduce<Record<string, MenuContainer[]>>((acc, menu) => {
    const loc = menu.location || 'OTHER';
    if (!acc[loc]) acc[loc] = [];
    acc[loc].push(menu);
    return acc;
  }, {});

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', paddingBottom: 60 }}>

      {/* Toast */}
      {toastMessage && (
        <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 9999,
          background: toastType === 'success' ? 'linear-gradient(135deg,#10b981,#059669)' : 'linear-gradient(135deg,#ef4444,#dc2626)',
          color: 'white', padding: '12px 20px', borderRadius: 12, fontWeight: 600,
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', gap: 10,
          animation: 'fadeIn 0.3s ease', maxWidth: 360
        }}>
          {toastType === 'success' ? <CheckCircle size={20} /> : <X size={20} />}
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'var(--bg-card)', padding: '20px 28px', borderRadius: 16,
        border: '1px solid var(--border)', marginBottom: 24
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, color: 'white',
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(99,102,241,0.3)'
          }}>
            <MenuIcon size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0 }}>Quản Lý Menu Động</h1>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
              WordPress-style Builder — Tạo, sắp xếp và phân quyền menu đa cấp cho Sidebar
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            padding: '10px 20px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white',
            cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8,
            boxShadow: '0 4px 14px rgba(99,102,241,0.3)'
          }}
        >
          <Plus size={18} /> <span>Tạo Menu Mới</span>
        </button>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: 4, background: 'var(--bg-card)',
        borderRadius: 12, padding: 5, border: '1px solid var(--border)', marginBottom: 24, width: 'fit-content'
      }}>
        {([
          { id: 'list' as ActiveTab, label: 'Danh Sách Menu', icon: <List size={15} /> },
          { id: 'builder' as ActiveTab, label: 'Chỉnh Sửa Menu', icon: <Edit3 size={15} /> }
        ]).map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            padding: '7px 18px', borderRadius: 8, border: 'none',
            background: activeTab === tab.id ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'transparent',
            color: activeTab === tab.id ? 'white' : 'var(--text-secondary)',
            cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem',
            display: 'flex', alignItems: 'center', gap: 7, transition: 'all 0.2s'
          }}>
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: DANH SÁCH MENU ── */}
      {activeTab === 'list' && (
        <div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
              <p>Đang tải danh sách menu...</p>
            </div>
          ) : menus.length === 0 ? (
            <div style={{ background: 'var(--bg-card)', padding: 80, borderRadius: 16, border: '1px dashed var(--border)', textAlign: 'center', color: 'var(--text-muted)' }}>
              <MenuIcon size={56} style={{ opacity: 0.3, marginBottom: 16 }} />
              <p style={{ fontWeight: 700, fontSize: '1.1rem', margin: 0 }}>Chưa có Menu nào</p>
              <p style={{ fontSize: '0.9rem', margin: '8px 0 20px' }}>Bắt đầu bằng cách tạo menu đầu tiên cho hệ thống</p>
              <button onClick={() => setShowCreateModal(true)} style={{ padding: '12px 24px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white', cursor: 'pointer', fontWeight: 700 }}>
                Tạo Menu Đầu Tiên
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
              {Object.entries(menusByLocation).map(([location, locationMenus]) => {
                const locInfo = LOCATION_INFO[location] || { label: location, color: '#64748b' };
                return (
                  <div key={location}>
                    {/* Location Label */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                      <span style={{
                        background: `${locInfo.color}18`, color: locInfo.color,
                        padding: '5px 14px', borderRadius: 20, fontSize: '0.82rem', fontWeight: 700,
                        border: `1px solid ${locInfo.color}35`
                      }}>
                        {locInfo.label}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{locationMenus.length} menu</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
                      {locationMenus.map(menu => (
                        <div key={menu.id} style={{
                          background: 'var(--bg-card)', borderRadius: 14, padding: '20px 22px', position: 'relative',
                          border: menu.isActive ? `2px solid ${locInfo.color}55` : '1px solid var(--border)',
                          boxShadow: menu.isActive ? `0 4px 20px ${locInfo.color}18` : 'none',
                          transition: 'all 0.2s'
                        }}>
                          {menu.isActive && (
                            <div style={{
                              position: 'absolute', top: -1, right: 16,
                              background: locInfo.color, color: 'white',
                              fontSize: '0.68rem', fontWeight: 800, padding: '3px 10px',
                              borderRadius: '0 0 8px 8px', letterSpacing: '0.05em', textTransform: 'uppercase'
                            }}>
                              ● ĐANG SỬ DỤNG
                            </div>
                          )}

                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                            <div style={{
                              width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                              background: menu.isActive ? `${locInfo.color}18` : 'var(--bg-secondary)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: menu.isActive ? locInfo.color : 'var(--text-muted)',
                            }}>
                              <MenuIcon size={18} />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <h3 style={{ fontSize: '0.97rem', fontWeight: 700, margin: '0 0 3px', color: menu.isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                                {menu.name}
                              </h3>
                              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                {menu.itemCount ?? 0} mục · ID #{menu.id}
                              </span>
                            </div>
                          </div>

                          {/* Status bar */}
                          <div style={{
                            display: 'flex', alignItems: 'center', gap: 8, padding: '7px 11px',
                            borderRadius: 8, marginBottom: 14,
                            background: menu.isActive ? `${locInfo.color}0d` : 'rgba(100,116,139,0.07)',
                            border: `1px solid ${menu.isActive ? locInfo.color + '22' : 'var(--border)'}`
                          }}>
                            <div style={{ width: 7, height: 7, borderRadius: '50%', background: menu.isActive ? '#10b981' : '#94a3b8', boxShadow: menu.isActive ? '0 0 6px #10b981' : 'none' }} />
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: menu.isActive ? '#10b981' : 'var(--text-muted)' }}>
                              {menu.isActive ? 'Đang hoạt động — Sidebar đang dùng menu này' : 'Không hoạt động'}
                            </span>
                          </div>

                          {/* Action buttons */}
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button onClick={() => handleEditMenu(menu.id)} style={{
                              flex: 1, padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)',
                              background: 'var(--bg-secondary)', color: 'var(--text-primary)', cursor: 'pointer',
                              fontWeight: 600, fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                            }}>
                              <Edit3 size={13} /> Chỉnh sửa
                            </button>

                            {!menu.isActive && (
                              <button onClick={() => handleActivateMenu(menu.id)} style={{
                                padding: '7px 12px', borderRadius: 8,
                                border: `1px solid ${locInfo.color}35`,
                                background: `${locInfo.color}12`, color: locInfo.color,
                                cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem',
                                display: 'flex', alignItems: 'center', gap: 5
                              }}>
                                <Power size={13} /> Kích hoạt
                              </button>
                            )}

                            {menu.isActive && (
                              <div style={{
                                padding: '7px 12px', borderRadius: 8,
                                border: '1px solid rgba(16,185,129,0.25)',
                                background: 'rgba(16,185,129,0.08)', color: '#10b981',
                                fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 5
                              }}>
                                <Eye size={13} /> Đang dùng
                              </div>
                            )}

                            <button onClick={() => handleDeleteMenu(menu.id)} title="Xóa menu này" style={{
                              padding: '7px 9px', borderRadius: 8,
                              border: '1px solid rgba(239,68,68,0.22)',
                              background: 'rgba(239,68,68,0.08)', color: '#ef4444', cursor: 'pointer'
                            }}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}

                      {/* Add card */}
                      <button
                        onClick={() => { setNewMenuData(prev => ({ ...prev, location })); setShowCreateModal(true); }}
                        style={{
                          borderRadius: 14, border: '2px dashed var(--border)', padding: '20px',
                          background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          gap: 8, minHeight: 140, transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = locInfo.color; el.style.color = locInfo.color; el.style.background = `${locInfo.color}08`; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = ''; el.style.color = ''; el.style.background = 'transparent'; }}
                      >
                        <Plus size={22} />
                        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Thêm menu cho vị trí này</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Shortcut to add for missing locations */}
              {Object.keys(LOCATION_INFO).filter(loc => !menusByLocation[loc]).length > 0 && (
                <div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10, fontWeight: 600 }}>CÁC VỊ TRÍ CHƯA CÓ MENU</p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {Object.entries(LOCATION_INFO).filter(([loc]) => !menusByLocation[loc]).map(([loc, info]) => (
                      <button key={loc} onClick={() => { setNewMenuData({ name: `Menu ${info.label}`, location: loc }); setShowCreateModal(true); }} style={{
                        padding: '9px 16px', borderRadius: 10, border: `1px dashed ${info.color}45`,
                        background: `${info.color}08`, color: info.color, cursor: 'pointer',
                        fontWeight: 600, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 7
                      }}>
                        <Plus size={14} /> Tạo menu cho: {info.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: BUILDER ── */}
      {activeTab === 'builder' && (
        <div>
          {/* Builder header bar */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            background: 'var(--bg-card)', padding: '14px 20px', borderRadius: 12,
            border: '1px solid var(--border)', marginBottom: 20
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>Đang chỉnh sửa:</span>
              <select
                value={selectedMenuId || ''}
                onChange={e => { const id = Number(e.target.value); setSelectedMenuId(id); loadMenuTree(id); }}
                style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.9rem' }}
              >
                {menus.map(m => {
                  const locLabel = LOCATION_INFO[m.location]?.label || m.location;
                  return (
                    <option key={m.id} value={m.id}>
                      [{locLabel}] {m.name} {m.isActive ? '● Active' : ''}
                    </option>
                  );
                })}
              </select>
              {selectedMenu && (
                <span style={{
                  fontSize: '0.78rem', fontWeight: 600, padding: '3px 9px', borderRadius: 6,
                  color: selectedMenu.isActive ? '#10b981' : 'var(--text-muted)',
                  background: selectedMenu.isActive ? 'rgba(16,185,129,0.1)' : 'var(--bg-secondary)',
                  border: `1px solid ${selectedMenu.isActive ? '#10b98128' : 'var(--border)'}`,
                  display: 'flex', alignItems: 'center', gap: 5
                }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: selectedMenu.isActive ? '#10b981' : '#94a3b8', display: 'inline-block' }} />
                  {selectedMenu.isActive ? 'Đang sử dụng' : 'Không hoạt động'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {selectedMenuId && (
                <button onClick={handleSeedDefaultMenuTree} disabled={saving} style={{
                  padding: '7px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.3)',
                  background: 'rgba(99,102,241,0.1)', color: '#6366f1',
                  cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: '0.85rem',
                  display: 'flex', alignItems: 'center', gap: 6
                }} title="Nạp lại cấu trúc 21 trang hệ thống chuẩn">
                  <Sparkles size={14} /> Nạp Mặc Định
                </button>
              )}
              {selectedMenuId && selectedMenu && !selectedMenu.isActive && (
                <button onClick={() => handleActivateMenu(selectedMenuId)} style={{
                  padding: '7px 14px', borderRadius: 8, border: '1px solid rgba(16,185,129,0.35)',
                  background: 'rgba(16,185,129,0.1)', color: '#10b981', cursor: 'pointer',
                  fontWeight: 600, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6
                }}>
                  <Power size={14} /> Kích hoạt Menu này
                </button>
              )}
              {selectedMenuId && (
                <button onClick={() => handleDeleteMenu()} style={{
                  padding: '7px 10px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.28)',
                  background: 'rgba(239,68,68,0.08)', color: '#ef4444', cursor: 'pointer'
                }} title="Xóa Menu này">
                  <Trash2 size={15} />
                </button>
              )}
              <button onClick={handleSaveMenuTree} disabled={saving} style={{
                padding: '8px 18px', borderRadius: 8, border: 'none',
                background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white',
                cursor: saving ? 'default' : 'pointer', fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: 7, opacity: saving ? 0.7 : 1,
                boxShadow: '0 4px 14px rgba(99,102,241,0.3)'
              }}>
                <Save size={15} /> <span>{saving ? 'Đang lưu...' : 'Lưu Cấu Trúc'}</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 22 }}>
            
            {/* LEFT: Add Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: '0.78rem', fontWeight: 700, margin: 0, color: 'var(--text-muted)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                THÊM MỤC VÀO MENU
              </h2>

              {/* System pages */}
              <div style={{ background: 'var(--bg-card)', borderRadius: 10, border: '1px solid var(--border)', overflow: 'hidden' }}>
                <button onClick={() => setAccordionState(prev => ({ ...prev, pages: !prev.pages }))} style={{
                  width: '100%', padding: '11px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 700, cursor: 'pointer',
                  borderBottom: accordionState.pages ? '1px solid var(--border)' : 'none', fontSize: '0.88rem'
                }}>
                  <span>Trang Hệ Thống ({DEFAULT_SYSTEM_PAGES.length})</span>
                  {accordionState.pages ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
                {accordionState.pages && (
                  <div style={{ padding: 12 }}>
                    <div style={{ maxHeight: 230, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {DEFAULT_SYSTEM_PAGES.map(page => (
                        <label key={page.url} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '0.83rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                          <input type="checkbox" checked={selectedPages.includes(page.url)}
                            onChange={e => { if (e.target.checked) setSelectedPages(p => [...p, page.url]); else setSelectedPages(p => p.filter(u => u !== page.url)); }}
                            style={{ accentColor: 'var(--accent)', width: 14, height: 14 }} />
                          <span>{page.label}</span>
                        </label>
                      ))}
                    </div>
                    <button onClick={handleAddSystemPages} disabled={selectedPages.length === 0} style={{
                      width: '100%', marginTop: 10, padding: '8px', borderRadius: 7, border: 'none',
                      background: selectedPages.length > 0 ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                      color: selectedPages.length > 0 ? 'white' : 'var(--text-muted)',
                      fontWeight: 700, cursor: selectedPages.length > 0 ? 'pointer' : 'not-allowed', fontSize: '0.85rem'
                    }}>
                      Thêm {selectedPages.length > 0 ? `${selectedPages.length} trang` : 'trang đã chọn'}
                    </button>
                  </div>
                )}
              </div>

              {/* Categories */}
              <div style={{ background: 'var(--bg-card)', borderRadius: 10, border: '1px solid var(--border)', overflow: 'hidden' }}>
                <button onClick={() => setAccordionState(prev => ({ ...prev, categories: !prev.categories }))} style={{
                  width: '100%', padding: '11px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 700, cursor: 'pointer',
                  borderBottom: accordionState.categories ? '1px solid var(--border)' : 'none', fontSize: '0.88rem'
                }}>
                  <span>Danh Mục Sản Phẩm ({categories.length})</span>
                  {accordionState.categories ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
                {accordionState.categories && (
                  <div style={{ padding: 12 }}>
                    <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {categories.length === 0
                        ? <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0', margin: 0 }}>Chưa có danh mục</p>
                        : categories.map(cat => (
                          <label key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '0.83rem', cursor: 'pointer' }}>
                            <input type="checkbox" checked={selectedCategories.includes(cat.id)}
                              onChange={e => { if (e.target.checked) setSelectedCategories(p => [...p, cat.id]); else setSelectedCategories(p => p.filter(id => id !== cat.id)); }}
                              style={{ accentColor: 'var(--accent)', width: 14, height: 14 }} />
                            <span>{cat.name}</span>
                          </label>
                        ))
                      }
                    </div>
                    <button onClick={handleAddCategories} disabled={selectedCategories.length === 0} style={{
                      width: '100%', marginTop: 10, padding: '8px', borderRadius: 7, border: 'none',
                      background: selectedCategories.length > 0 ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                      color: selectedCategories.length > 0 ? 'white' : 'var(--text-muted)',
                      fontWeight: 700, cursor: selectedCategories.length > 0 ? 'pointer' : 'not-allowed', fontSize: '0.85rem'
                    }}>
                      Thêm {selectedCategories.length > 0 ? `${selectedCategories.length} danh mục` : 'danh mục đã chọn'}
                    </button>
                  </div>
                )}
              </div>

              {/* Custom link */}
              <div style={{ background: 'var(--bg-card)', borderRadius: 10, border: '1px solid var(--border)', overflow: 'hidden' }}>
                <button onClick={() => setAccordionState(prev => ({ ...prev, custom: !prev.custom }))} style={{
                  width: '100%', padding: '11px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 700, cursor: 'pointer',
                  borderBottom: accordionState.custom ? '1px solid var(--border)' : 'none', fontSize: '0.88rem'
                }}>
                  <span>Liên Kết Tùy Chỉnh</span>
                  {accordionState.custom ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
                {accordionState.custom && (
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {[{ key: 'url', label: 'URL liên kết', placeholder: 'https://', value: customLink.url }, { key: 'label', label: 'Nhãn hiển thị', placeholder: 'VD: Trang Khuyến Mãi', value: customLink.label }].map(f => (
                      <div key={f.key}>
                        <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{f.label}</label>
                        <input type="text" value={f.value} placeholder={f.placeholder}
                          onChange={e => setCustomLink(prev => ({ ...prev, [f.key]: e.target.value }))}
                          style={{ width: '100%', padding: '6px 9px', marginTop: 3, borderRadius: 7, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.83rem' }} />
                      </div>
                    ))}
                    <button onClick={handleAddCustomLink} disabled={!customLink.label || !customLink.url} style={{
                      width: '100%', padding: '8px', borderRadius: 7, border: 'none',
                      background: customLink.label ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                      color: customLink.label ? 'white' : 'var(--text-muted)',
                      fontWeight: 700, cursor: customLink.label ? 'pointer' : 'not-allowed', fontSize: '0.85rem'
                    }}>
                      Thêm Liên Kết Này
                    </button>
                  </div>
                )}
              </div>

              <div style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.18)', borderRadius: 9, padding: '10px 12px', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>
                💡 <strong>←/→</strong> chỉnh cấp · <strong>↑/↓</strong> di chuyển · <em>Cấu hình</em> để sửa nhãn, icon, quyền
              </div>
            </div>

            {/* RIGHT: Menu Tree */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '0.78rem', fontWeight: 700, margin: 0, color: 'var(--text-muted)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                  CẤU TRÚC CÂY MENU (ĐA CẤP)
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{menuItems.length} mục</span>
              </div>

              {menuItems.length === 0 ? (
                <div style={{ background: 'var(--bg-card)', padding: '50px 30px', borderRadius: 14, border: '1px dashed var(--border)', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(99,102,241,0.1)', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <MenuIcon size={26} />
                  </div>
                  <h3 style={{ fontWeight: 800, margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)' }}>Menu này chưa có mục nào</h3>
                  <p style={{ fontSize: '0.86rem', margin: '8px auto 20px', maxWidth: 420, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    Bạn có thể chọn từng trang/danh mục ở cột bên trái để thêm vào, hoặc nhấn nút bên dưới để tự động nạp cấu trúc 21 trang hệ thống đa cấp:
                  </p>
                  <button
                    onClick={handleSeedDefaultMenuTree}
                    disabled={saving}
                    style={{
                      padding: '11px 24px', borderRadius: 10, border: 'none',
                      background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white',
                      cursor: saving ? 'default' : 'pointer', fontWeight: 700, fontSize: '0.9rem',
                      boxShadow: '0 4px 16px rgba(99,102,241,0.35)', display: 'inline-flex', alignItems: 'center', gap: 8
                    }}
                  >
                    <Sparkles size={18} /> Nạp Cấu Trúc Mặc Định (21 Trang Hệ Thống)
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {menuItems.map((item, index) => {
                    const IconComp = AVAILABLE_ICONS.find(i => i.name === item.icon)?.icon || LayoutDashboard;
                    return (
                      <div key={item.tempId} style={{
                        marginLeft: item.depth * 28,
                        background: 'var(--bg-card)', borderRadius: 10,
                        border: `1px solid ${item.depth === 0 ? 'rgba(99,102,241,0.22)' : 'var(--border)'}`,
                        transition: 'all 0.2s'
                      }}>
                        <div style={{
                          padding: '9px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          background: item.depth === 0 ? 'rgba(99,102,241,0.04)' : 'transparent',
                          borderBottom: item.expanded ? '1px solid var(--border)' : 'none',
                          borderRadius: item.expanded ? '10px 10px 0 0' : 10
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {/* Indent/Outdent */}
                            <div style={{ display: 'flex', gap: 1 }}>
                              <button onClick={() => changeDepth(index, -1)} disabled={item.depth === 0} title="Outdent" style={{ border: 'none', background: 'transparent', color: item.depth === 0 ? 'var(--text-muted)' : 'var(--accent)', cursor: item.depth === 0 ? 'default' : 'pointer', padding: 2 }}>
                                <ArrowLeft size={13} />
                              </button>
                              <button onClick={() => changeDepth(index, 1)} title="Indent" style={{ border: 'none', background: 'transparent', color: 'var(--accent)', cursor: 'pointer', padding: 2 }}>
                                <ArrowRight size={13} />
                              </button>
                            </div>
                            {/* Up/Down */}
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <button onClick={() => moveItem(index, 'UP')} disabled={index === 0} style={{ border: 'none', background: 'transparent', color: index === 0 ? 'var(--text-muted)' : 'var(--text-secondary)', cursor: index === 0 ? 'default' : 'pointer', padding: '1px 2px' }}><ChevronUp size={12} /></button>
                              <button onClick={() => moveItem(index, 'DOWN')} disabled={index === menuItems.length - 1} style={{ border: 'none', background: 'transparent', color: index === menuItems.length - 1 ? 'var(--text-muted)' : 'var(--text-secondary)', cursor: index === menuItems.length - 1 ? 'default' : 'pointer', padding: '1px 2px' }}><ChevronDown size={12} /></button>
                            </div>
                            {/* Icon */}
                            <div style={{ width: 26, height: 26, borderRadius: 6, background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
                              <IconComp size={14} />
                            </div>
                            {/* Label */}
                            <div>
                              <span style={{ fontWeight: 700, fontSize: '0.86rem' }}>{item.label}</span>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: 8 }}>
                                {item.url} {item.depth > 0 ? `· Cấp ${item.depth + 1}` : '· Cấp 1'}
                              </span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => updateItemField(item.tempId, 'expanded', !item.expanded)} style={{
                              padding: '4px 9px', borderRadius: 5, border: '1px solid var(--border)',
                              background: item.expanded ? 'var(--accent)' : 'var(--bg-secondary)',
                              color: item.expanded ? 'white' : 'var(--text-secondary)',
                              cursor: 'pointer', fontSize: '0.76rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4
                            }}>
                              Cấu hình {item.expanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                            </button>
                            <button onClick={() => removeItem(item.tempId)} style={{ padding: '4px 6px', borderRadius: 5, border: 'none', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer' }}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Config drawer */}
                        {item.expanded && (
                          <div style={{ padding: '14px 16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: 'rgba(0,0,0,0.12)', borderRadius: '0 0 10px 10px' }}>
                            {[
                              { label: 'Tên hiển thị', field: 'label' as keyof MenuItem, type: 'input', value: item.label },
                              { label: 'Đường dẫn (URL)', field: 'url' as keyof MenuItem, type: 'input', value: item.url }
                            ].map(f => (
                              <div key={f.field}>
                                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{f.label}</label>
                                <input type="text" value={String(f.value)}
                                  onChange={e => updateItemField(item.tempId, f.field, e.target.value)}
                                  style={{ width: '100%', padding: '6px 9px', marginTop: 3, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.83rem' }} />
                              </div>
                            ))}
                            <div>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Lucide Icon</label>
                              <select value={item.icon} onChange={e => updateItemField(item.tempId, 'icon', e.target.value)}
                                style={{ width: '100%', padding: '6px 9px', marginTop: 3, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.83rem' }}>
                                {AVAILABLE_ICONS.map(i => <option key={i.name} value={i.name}>{i.label}</option>)}
                              </select>
                            </div>
                            <div>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Mở liên kết</label>
                              <select value={item.target} onChange={e => updateItemField(item.tempId, 'target', e.target.value)}
                                style={{ width: '100%', padding: '6px 9px', marginTop: 3, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.83rem' }}>
                                <option value="_self">Cùng tab</option>
                                <option value="_blank">Tab mới</option>
                              </select>
                            </div>
                            <div style={{ gridColumn: 'span 2' }}>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 7 }}>Phân quyền hiển thị</label>
                              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                                {['ROLE_ADMIN', 'ROLE_COMPANY', 'ROLE_AGENCY', 'ROLE_USER'].map(role => (
                                  <label key={role} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', cursor: 'pointer' }}>
                                    <input type="checkbox" checked={item.requiredRoles.includes(role)}
                                      onChange={e => {
                                        const cur = item.requiredRoles || [];
                                        updateItemField(item.tempId, 'requiredRoles', e.target.checked ? [...cur, role] : cur.filter(r => r !== role));
                                      }}
                                      style={{ accentColor: 'var(--accent)' }} />
                                    <span>{role === 'ROLE_COMPANY' ? 'Công ty' : role === 'ROLE_AGENCY' ? 'Đại lý' : role === 'ROLE_ADMIN' ? 'Admin' : 'Tất cả'}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: TẠO MENU MỚI ── */}
      {showCreateModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9998 }}>
          <div style={{ background: 'var(--bg-card)', width: 460, padding: 30, borderRadius: 18, border: '1px solid var(--border)', boxShadow: '0 24px 50px rgba(0,0,0,0.45)', animation: 'fadeIn 0.2s ease' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Tạo Menu Mới</h3>
              <button onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Tên Menu</label>
                <input type="text" value={newMenuData.name} onChange={e => setNewMenuData(prev => ({ ...prev, name: e.target.value }))}
                  style={{ width: '100%', padding: '9px 13px', marginTop: 5, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.95rem' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Vị trí hiển thị</label>
                <select value={newMenuData.location} onChange={e => setNewMenuData(prev => ({ ...prev, location: e.target.value }))}
                  style={{ width: '100%', padding: '9px 13px', marginTop: 5, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                  <option value="PRIMARY_SIDEBAR">PRIMARY_SIDEBAR — Thanh bên chính</option>
                  <option value="TOP_NAVBAR">TOP_NAVBAR — Thanh trên cùng</option>
                  <option value="FOOTER_NAVBAR">FOOTER_NAVBAR — Chân trang</option>
                </select>
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 9, background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.18)', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                💡 Mỗi vị trí chỉ có <strong>1 menu active</strong> tại một thời điểm. Khi kích hoạt menu mới, các menu cũ ở cùng vị trí sẽ tự động bị tắt.
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 4 }}>
                <button onClick={() => setShowCreateModal(false)} style={{ padding: '9px 16px', borderRadius: 9, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Hủy</button>
                <button onClick={handleCreateMenu} style={{ padding: '9px 20px', borderRadius: 9, border: 'none', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: 'white', cursor: 'pointer', fontWeight: 700, boxShadow: '0 4px 14px rgba(99,102,241,0.3)' }}>Tạo ngay</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
