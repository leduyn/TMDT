'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  ShoppingBag, 
  Layers, 
  Users, 
  Building2, 
  Clock, 
  LayoutDashboard, 
  ClipboardList,
  CreditCard,
  User as UserIcon,
  FileText,
  MapPin,
  Settings,
  ShieldCheck,
  Trophy,
  Home,
  Timer,
  HelpCircle,
  BarChart,
  BookOpen,
  Target,
  ArrowUpDown,
  Menu as MenuIcon,
  Truck,
  Megaphone,
  Star,
  Warehouse,
  ArrowDownCircle,
  ArrowUpCircle,
  Eye,
  Award,
  DollarSign,
  TrendingUp,
  Gift,
  Bell
} from 'lucide-react';
import * as Icons from 'lucide-react';

interface NavSubItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  roles: string[];
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  href?: string;
  items: NavSubItem[];
}

const getLucideIcon = (name?: string) => {
  if (!name) return LayoutDashboard;
  const icon = (Icons as any)[name];
  return icon || LayoutDashboard;
};

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [activePopover, setActivePopover] = useState<string | null>(null);
  const [dynamicGroups, setDynamicGroups] = useState<NavGroup[] | null>(null);

  const { user, isPendingAgency, isPendingDepositAgency, isStaff } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    if (saved) setIsCollapsed(JSON.parse(saved));
  }, []);

  // Fetch dynamic menu from backend if available
  useEffect(() => {
    const fetchDynamicMenu = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/public/menus/location/PRIMARY_SIDEBAR', {
          headers: { Authorization: token ? `Bearer ${token}` : '' }
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.items && data.items.length > 0) {
            const parsed = convertApiItemsToGroups(data.items);
            if (parsed.length > 0) {
              setDynamicGroups(parsed);
            }
          }
        }
      } catch (err) {
        console.warn('Dynamic menu fetch fallback to default:', err);
      }
    };
    fetchDynamicMenu();
  }, [user]);

  const convertApiItemsToGroups = (items: any[]): NavGroup[] => {
    return items.map((item, index) => {
      const GroupIcon = getLucideIcon(item.icon);
      const subItems: NavSubItem[] = (item.children && item.children.length > 0)
        ? item.children.map((child: any) => ({
            label: child.label,
            href: child.url || '/',
            icon: getLucideIcon(child.icon),
            roles: child.requiredRoles && child.requiredRoles.length > 0 ? child.requiredRoles : ['ROLE_USER']
          }))
        : [{
            label: item.label,
            href: item.url || '/',
            icon: GroupIcon,
            roles: item.requiredRoles && item.requiredRoles.length > 0 ? item.requiredRoles : ['ROLE_USER']
          }];

      return {
        id: `dynamic-${item.id || index}`,
        label: item.label,
        icon: GroupIcon,
        href: item.url || (subItems[0] ? subItems[0].href : '/'),
        items: subItems
      };
    });
  };

  const toggleCollapse = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem('sidebarCollapsed', JSON.stringify(newState));
    window.dispatchEvent(new Event('sidebarToggle'));
  };

  // Cấu trúc nhóm danh mục mặc định (Fallback)
  const defaultNavGroups: NavGroup[] = [
    {
      id: 'overview',
      label: 'Tổng quan',
      icon: LayoutDashboard,
      href: '/dashboard',
      items: [
        { label: 'Trang chủ', href: '/', icon: Home, roles: ['ROLE_USER'] },
        { label: 'Tổng quan', href: '/dashboard', icon: LayoutDashboard, roles: ['ROLE_USER'] },
        { label: 'Tích điểm & Vinh danh', href: '/dashboard/loyalty', icon: Trophy, roles: ['ROLE_USER'] },
      ],
    },
    {
      id: 'catalog',
      label: 'Sản phẩm & Danh mục',
      icon: ShoppingBag,
      href: '/products',
      items: [
        { label: 'Sản phẩm', href: '/products', icon: ShoppingBag, roles: ['ROLE_USER'] },
        { label: 'Ẩn/Hiện sản phẩm', href: '/products/visibility-rules', icon: Eye, roles: ['ROLE_ADMIN', 'ROLE_COMPANY'] },
        { label: 'Đánh giá sản phẩm', href: '/admin/reviews', icon: Star, roles: ['ROLE_ADMIN', 'ROLE_COMPANY'] },
        { label: 'Danh mục', href: '/categories', icon: Layers, roles: ['ROLE_USER'] },
        { label: 'Loại SP', href: '/product-types', icon: Layers, roles: ['ROLE_USER'] },
      ],
    },
    {
      id: 'warehouse',
      label: 'Quản lý Kho',
      icon: Warehouse,
      href: '/warehouse/inventory',
      items: [
        { label: 'Quản lý tồn kho', href: '/warehouse/inventory', icon: ClipboardList, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Nhập kho', href: '/warehouse/imports', icon: ArrowDownCircle, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Xuất kho', href: '/warehouse/exports', icon: ArrowUpCircle, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Danh sách kho', href: '/warehouse/warehouses', icon: Warehouse, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
      ],
    },
    {
      id: 'pricing',
      label: 'Giá & Chính sách',
      icon: ClipboardList,
      href: '/price-lists',
      items: [
        { label: 'Bảng giá', href: '/price-lists', icon: ClipboardList, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Override giá', href: '/price-override-vouchers', icon: Timer, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Hẹn giờ giá', href: '/price-vouchers', icon: Clock, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Chính sách BH', href: '/sales-policies', icon: ShieldCheck, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Ưu đãi kích hoạt', href: '/dashboard/promotions/activation', icon: Gift, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Chiết khấu doanh số', href: '/promotions/rebates', icon: TrendingUp, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
      ],
    },
    {
      id: 'financials',
      label: 'Đơn hàng & Công nợ',
      icon: CreditCard,
      href: '/orders',
      items: [
        { label: 'Đơn hàng', href: '/orders', icon: FileText, roles: ['ROLE_USER'] },
        { label: 'Phí ship & Hoàn phí', href: '/orders/shipping-fees', icon: DollarSign, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Thiết lập công nợ', href: '/credit/settings', icon: Settings, roles: ['ROLE_COMPANY', 'ROLE_ADMIN', 'ROLE_ACCOUNTANT'] },
        { label: 'Giao dịch Tăng/Giảm', href: '/credit/transactions', icon: TrendingUp, roles: ['ROLE_COMPANY', 'ROLE_ADMIN', 'ROLE_ACCOUNTANT'] },
        { label: 'Quản lý Công nợ', href: '/credit/debts', icon: ClipboardList, roles: ['ROLE_COMPANY', 'ROLE_AGENCY', 'ROLE_ACCOUNTANT'] },
        { label: 'Tiền bảo lãnh', href: '/credit/guarantees', icon: ShieldCheck, roles: ['ROLE_COMPANY', 'ROLE_ADMIN', 'ROLE_ACCOUNTANT'] },
        { label: 'Tín dụng tổng quan', href: '/credit', icon: CreditCard, roles: ['ROLE_COMPANY', 'ROLE_AGENCY'] },
        { label: 'Tích lũy', href: '/accumulation-programs', icon: ShieldCheck, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Chiết khấu của tôi', href: '/agency/rebates', icon: Award, roles: ['ROLE_AGENCY'] },
      ],
    },
    {
      id: 'crm',
      label: 'Khách hàng & Đối tác',
      icon: Building2,
      href: '/agencies',
      items: [
        { label: 'Khách hàng', href: '/agencies', icon: Building2, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Lịch sử Cấp bậc', href: '/agencies/rank-history', icon: Award, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Người mua', href: '/customers', icon: Users, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Người mua của tôi', href: '/my-customers', icon: Users, roles: ['ROLE_AGENCY'] },
        { label: 'Chành xe', href: '/transporters', icon: Truck, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Yêu cầu nâng cấp', href: '/admin/customer-upgrade', icon: ArrowUpDown, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Điều khoản nâng cấp', href: '/admin/terms/customer-upgrade', icon: FileText, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
      ],
    },
    {
      id: 'surveys',
      label: 'Khảo sát & Báo cáo',
      icon: HelpCircle,
      href: '/survey/questions',
      items: [
        { label: 'Khảo sát', href: '/survey/questions', icon: HelpCircle, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'TK Khảo sát', href: '/survey/reports', icon: BarChart, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'CT Khảo sát', href: '/survey/stats', icon: ClipboardList, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
      ],
    },
    {
      id: 'system',
      label: 'Quản trị & Cài đặt',
      icon: Settings,
      href: '/settings',
      items: [
        { label: 'Quản lý Menu', href: '/admin/menus', icon: MenuIcon, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Người dùng', href: '/users', icon: UserIcon, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Tài khoản nhân viên', href: '/agency/staff', icon: Users, roles: ['ROLE_AGENCY'] },
        { label: 'Khu vực KD', href: '/regions', icon: MapPin, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'TK Đăng ký', href: '/registration-stats', icon: BarChart, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Địa chỉ', href: '/admin/address', icon: MapPin, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Hướng dẫn', href: '/admin/guides', icon: BookOpen, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Guide Targets', href: '/admin/guide-targets', icon: Target, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Quản lý Banner', href: '/admin/banners', icon: Megaphone, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Quản lý Thông báo', href: '/admin/notifications', icon: Bell, roles: ['ROLE_COMPANY', 'ROLE_ADMIN'] },
        { label: 'Cài đặt', href: '/settings', icon: Settings, roles: ['ROLE_COMPANY'] },
      ],
    },
  ];

  const navGroups = dynamicGroups || defaultNavGroups;

  // Lọc theo Role người dùng
  const filteredGroups = navGroups.map(group => {
    const groupItems = isPendingAgency || isPendingDepositAgency
      ? group.items.filter(item => ['/products'].includes(item.href))
      : group.items.filter(item => 
          (!isStaff || item.href !== '/agency/staff') &&
          (item.roles.includes('ROLE_USER') || 
          (user && user.roles.some(r => item.roles.includes(r))))
        );
    return { ...group, items: groupItems };
  }).filter(group => group.items.length > 0);

  // Tập hợp danh sách tất cả các đường dẫn menu được hiển thị
  const allMenuHrefs = filteredGroups.flatMap(group => 
    group.items.map(item => {
      if (item.label === 'Tín dụng' && user?.roles.includes('ROLE_COMPANY')) {
        return '/credit/config';
      }
      return item.href;
    })
  );

  // Kiểm tra đường dẫn chính xác (ngăn ngừa việc active trùng lặp khi 2 đường dẫn có tiền tố trùng nhau như /dashboard và /dashboard/loyalty)
  const checkIsActive = (targetHref: string) => {
    if (pathname === targetHref) return true;
    if (targetHref === '/') return false;

    if (pathname.startsWith(targetHref + '/')) {
      const hasMoreSpecificMatch = allMenuHrefs.some(
        otherHref =>
          otherHref !== targetHref &&
          otherHref.length > targetHref.length &&
          (pathname === otherHref || pathname.startsWith(otherHref + '/'))
      );
      return !hasMoreSpecificMatch;
    }

    return false;
  };

  // Tự động mở rộng duy nhất Group chứa đường dẫn active (Accordion mode)
  useEffect(() => {
    const activeGroup = filteredGroups.find(group => 
      group.items.some(item => {
        let href = item.href;
        if (item.label === 'Tín dụng' && user?.roles.includes('ROLE_COMPANY')) {
          href = '/credit/config';
        }
        return checkIsActive(href);
      })
    );
    if (activeGroup) {
      setExpandedGroups({ [activeGroup.id]: true });
    }
  }, [pathname, user, dynamicGroups]);

  const toggleGroup = (groupId: string) => {
    if (isCollapsed) {
      toggleCollapse();
      setExpandedGroups({ [groupId]: true });
    } else {
      setExpandedGroups(prev => 
        prev[groupId] ? {} : { [groupId]: true }
      );
    }
  };

  const handleGroupHeaderClick = (group: NavGroup) => {
    toggleGroup(group.id);

    const targetHref = group.href || (group.items && group.items[0]?.href);
    if (targetHref && targetHref !== '#') {
      let finalHref = targetHref;
      if (group.label === 'Tín dụng' && user?.roles.includes('ROLE_COMPANY')) {
        finalHref = '/credit/config';
      }
      if (pathname !== finalHref) {
        router.push(finalHref);
      }
    }
  };

  return (
    <aside className="sidebar" style={{ width: isCollapsed ? 84 : 280 }}>
      {/* Header */}
      <div style={{ 
        height: 80, 
        display: 'flex', 
        alignItems: 'center', 
        padding: '0 24px',
        justifyContent: isCollapsed ? 'center' : 'space-between',
        marginBottom: 10
      }}>
        {!isCollapsed && (
          <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38, height: 38,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              borderRadius: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 800, color: 'white',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
            }}>T</div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em' }} className="gradient-text">TMDT</span>
          </Link>
        )}
        {isCollapsed && (
          <div style={{
            width: 38, height: 38,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 800, color: 'white',
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
          }}>T</div>
        )}
        
        {!isCollapsed && (
          <button 
            onClick={toggleCollapse}
            aria-label="Thu nhỏ thanh điều hướng"
            style={{ 
              background: 'var(--bg-secondary)', border: '1px solid var(--border)', 
              color: 'var(--text-muted)', borderRadius: 8,
              cursor: 'pointer', padding: 6, display: 'flex'
            }}
          >
            <ChevronLeft size={18} />
          </button>
        )}
      </div>

      {isCollapsed && (
        <button 
          onClick={toggleCollapse}
          aria-label="Mở rộng thanh điều hướng"
          style={{ 
            background: 'var(--bg-secondary)', border: '1px solid var(--border)', 
            color: 'var(--text-muted)', borderRadius: '50%',
            cursor: 'pointer', padding: 6, display: 'flex', margin: '0 auto 20px'
          }}
        >
          <ChevronRight size={18} />
        </button>
      )}

      {/* Nav Groups & Submenu */}
      <nav style={{ flex: 1, padding: '0 0 20px', overflowY: 'auto', overflowX: 'hidden' }}>
        {filteredGroups.map((group) => {
          const GroupIcon = group.icon;
          const isExpanded = !!expandedGroups[group.id];
          
          // Kiểm tra xem nhóm có chứa đường dẫn active không
          const isParentActive = group.items.some(item => {
            let href = item.href;
            if (item.label === 'Tín dụng' && user?.roles.includes('ROLE_COMPANY')) {
              href = '/credit/config';
            }
            return checkIsActive(href);
          });

          // Trường hợp Sidebar Collapsed (Thu nhỏ)
          if (isCollapsed) {
            return (
              <div 
                key={group.id} 
                className="sidebar-popover-wrapper"
                onMouseEnter={() => setActivePopover(group.id)}
                onMouseLeave={() => setActivePopover(null)}
              >
                <button
                  onClick={() => handleGroupHeaderClick(group)}
                  className={`sidebar-link ${isParentActive ? 'active' : ''}`}
                  title={group.label}
                  style={{ justifyContent: 'center' }}
                >
                  <GroupIcon size={22} strokeWidth={isParentActive ? 2.5 : 2} />
                </button>

                {activePopover === group.id && (
                  <div className="sidebar-popover">
                    <div className="sidebar-popover-header">{group.label}</div>
                    {group.items.map((item) => {
                      const SubIcon = item.icon;
                      let href = item.href;
                      if (item.label === 'Tín dụng' && user?.roles.includes('ROLE_COMPANY')) {
                        href = '/credit/config';
                      }
                      const isActive = checkIsActive(href);

                      return (
                        <Link
                          key={item.href}
                          href={href}
                          className={`sidebar-sublink ${isActive ? 'active' : ''}`}
                          onClick={() => setActivePopover(null)}
                        >
                          <SubIcon size={16} className="sidebar-sublink-icon" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          // Trường hợp Sidebar Expanded (Mở rộng)
          return (
            <div key={group.id} className="sidebar-group">
              <button
                onClick={() => handleGroupHeaderClick(group)}
                className={`sidebar-group-header ${isParentActive ? 'is-active-parent' : ''}`}
              >
                <div className="sidebar-group-title">
                  <GroupIcon size={20} strokeWidth={isParentActive ? 2.5 : 2} />
                  <span>{group.label}</span>
                </div>
                <ChevronDown 
                  size={16} 
                  className={`sidebar-chevron ${isExpanded ? 'expanded' : ''}`} 
                />
              </button>

              {isExpanded && (
                <div className="sidebar-sub-menu">
                  {group.items.map((item) => {
                    const SubIcon = item.icon;
                    let href = item.href;
                    if (item.label === 'Tín dụng' && user?.roles.includes('ROLE_COMPANY')) {
                      href = '/credit/config';
                    }

                    const isActive = checkIsActive(href);

                    return (
                      <Link
                        key={item.href}
                        href={href}
                        className={`sidebar-sublink ${isActive ? 'active' : ''}`}
                      >
                        <SubIcon size={16} className="sidebar-sublink-icon" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
