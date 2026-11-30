import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Dimensions,
  TextInput,
} from 'react-native';
import { SafeScreen } from '../../components/SafeScreen';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { debtApi } from '../../api/debt';
import { creditApi } from '../../api/credit';
import { agencyApi } from '../../api/agency';
import { useAuth } from '../../context/AuthContext';
import { DebtPaymentModal } from '../../components/debt/DebtPaymentModal';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';
import { formatPrice } from '../../utils';
import type { AgencyDebtDTO, CreditDetailResponse } from '../../types';

type TabType = 'OVERVIEW' | 'INVOICES' | 'CUSTOMERS' | 'LEDGER';
type InvoiceFilterType = 'ALL' | 'PENDING' | 'OVERDUE' | 'PAID';

// Helpers
const daysOverdue = (dueDate?: string) => {
  if (!dueDate) return 0;
  const diff = Date.now() - new Date(dueDate).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
};

const isOverdueDate = (dueDate?: string, remaining?: number) => {
  if (!dueDate || !remaining || remaining <= 0) return false;
  return new Date(dueDate) < new Date();
};

const debtTypeBadge: Record<string, { label: string; color: string; bg: string }> = {
  ORDER_VALUE: { label: 'Đơn hàng', color: '#2563eb', bg: '#dbeafe' },
  DELIVERY_FEE: { label: 'Phí vận chuyển', color: '#d97706', bg: '#fef3c7' },
  INCREASE: { label: 'Tăng công nợ', color: '#dc2626', bg: '#fee2e2' },
  DECREASE: { label: 'Giảm công nợ', color: '#059669', bg: '#d1fae5' },
  PAYMENT: { label: 'Thanh toán', color: '#059669', bg: '#d1fae5' },
  DEPOSIT: { label: 'Nạp ký quỹ', color: '#059669', bg: '#d1fae5' },
  REFUND: { label: 'Hoàn tiền', color: '#059669', bg: '#d1fae5' },
  HOLD: { label: 'Giữ quỹ', color: '#d97706', bg: '#fef3c7' },
  INTEREST: { label: 'Lãi quá hạn', color: '#dc2626', bg: '#fee2e2' },
};

const ledgerTypeLabel: Record<string, { label: string; color: string }> = {
  DEBT: { label: 'Ghi nợ', color: '#ef4444' },
  PAYMENT: { label: 'Thanh toán', color: '#22c55e' },
  INTEREST: { label: 'Lãi phạt', color: '#f59e0b' },
  HOLD: { label: 'Giữ quỹ', color: '#a78bfa' },
  REFUND: { label: 'Hoàn tiền', color: '#38bdf8' },
};

export function DebtScreen({ navigation }: any) {
  const { user, agencyId, storedAgencyId, userRole } = useAuth();
  const effectiveAgencyId = agencyId || storedAgencyId;
  const isCustomerOnly = userRole === 'ROLE_CUSTOMER' || (!effectiveAgencyId && !!user?.id);

  // Data states
  const [debts, setDebts] = useState<AgencyDebtDTO[]>([]);
  const [credit, setCredit] = useState<CreditDetailResponse | null>(null);
  const [agency, setAgency] = useState<{ id: number; name: string; code?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Navigation & Filter states
  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Payment Modal state
  const [selectedDebtForPayment, setSelectedDebtForPayment] = useState<AgencyDebtDTO | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      if (effectiveAgencyId) {
        const [debtData, creditData] = await Promise.all([
          debtApi.getByAgency(effectiveAgencyId).catch(() => []),
          creditApi.getDetail(effectiveAgencyId).catch(() => null),
        ]);
        setDebts(debtData || []);
        setCredit(creditData);

        try {
          const ag = await agencyApi.getById(effectiveAgencyId);
          if (ag) setAgency(ag);
        } catch {}
      } else if (user?.id) {
        // Customer mode
        const customerDebts = await debtApi.getByCustomer(user.id).catch(() => []);
        setDebts(customerDebts || []);
      } else {
        const allDebts = await debtApi.getAll().catch(() => []);
        setDebts(allDebts || []);
      }
    } catch (e: any) {
      setError(e?.message || 'Không thể tải dữ liệu công nợ');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [effectiveAgencyId, user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Computed values
  const totalDebt = credit?.totalDebt ?? debts.reduce((sum, d) => sum + (d.remainingToCollect || 0), 0);
  const creditLimit = credit?.creditLimit ?? 0;
  const guaranteeDebt = credit?.guaranteeDebt ?? 0;
  const hmkd = credit?.hmkd ?? Math.max(0, creditLimit - totalDebt - guaranteeDebt + (credit?.vtcAvailable ?? 0));
  const available = Math.max(0, hmkd);
  const usedPercent = creditLimit > 0 ? ((totalDebt + guaranteeDebt) / creditLimit) * 100 : 0;
  const isOverLimit = usedPercent > 100;

  const overdueInvoices = useMemo(() => {
    return debts.filter((d) => isOverdueDate(d.dueDate, d.remainingToCollect));
  }, [debts]);

  const totalOverdueAmount = useMemo(() => {
    return overdueInvoices.reduce((sum, d) => sum + (d.remainingToCollect || 0), 0);
  }, [overdueInvoices]);

  // Filtered Invoices
  const filteredDebts = useMemo(() => {
    return debts.filter((debt) => {
      // 1. Filter by status
      if (invoiceFilter === 'PENDING') {
        if (debt.status === 'PAID' || (debt.remainingToCollect && debt.remainingToCollect <= 0)) return false;
        if (isOverdueDate(debt.dueDate, debt.remainingToCollect)) return false;
      } else if (invoiceFilter === 'OVERDUE') {
        if (!isOverdueDate(debt.dueDate, debt.remainingToCollect)) return false;
      } else if (invoiceFilter === 'PAID') {
        if (debt.status !== 'PAID' && debt.remainingToCollect && debt.remainingToCollect > 0) return false;
      }

      // 2. Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const code = (debt.debtCode || '').toLowerCase();
        const orderId = String(debt.orderId || '');
        const job = (debt.jobCategory || '').toLowerCase();
        if (!code.includes(q) && !orderId.includes(q) && !job.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [debts, invoiceFilter, searchQuery]);

  // Ledger History
  const payments = credit?.ledgerHistory ?? [];

  // Customer Debts state & enriched computation
  const [customerFilter, setCustomerFilter] = useState<'ALL' | 'HAS_DEBT'>('ALL');
  const [expandedCustomerKey, setExpandedCustomerKey] = useState<string | null>(null);

  const customerDebtsEnriched = useMemo(() => {
    const map = new Map<string, {
      key: string;
      customerId?: number;
      customerName: string;
      customerCode?: string;
      customerPhone?: string;
      totalDebt: number;
      overdueDebt: number;
      invoices: AgencyDebtDTO[];
      activeInvoicesCount: number;
    }>();

    // 1. Seed from credit?.customerDebts
    if (credit?.customerDebts) {
      credit.customerDebts.forEach((cd) => {
        const key = cd.customerCode || cd.customerName?.trim() || `ID_${cd.customerId}`;
        map.set(key, {
          key,
          customerId: cd.customerId,
          customerName: cd.customerName || `Khách hàng #${cd.customerId}`,
          customerCode: cd.customerCode,
          customerPhone: cd.customerPhone,
          totalDebt: cd.totalDebt || 0,
          overdueDebt: 0,
          invoices: [],
          activeInvoicesCount: 0,
        });
      });
    }

    // 2. Scan debts array for all debts with customerName / customerCode
    debts.forEach((d) => {
      const cName = d.customerName?.trim();
      const hasCustomer = !!cName && cName !== agency?.name && cName !== user?.organizationName;
      if (!hasCustomer) return;

      const remaining = d.remainingToCollect || 0;
      const overdue = isOverdueDate(d.dueDate, remaining);

      let entry: any = null;
      if (d.customerCode && map.has(d.customerCode)) {
        entry = map.get(d.customerCode);
      } else if (cName && map.has(cName)) {
        entry = map.get(cName);
      } else {
        for (const val of map.values()) {
          if ((d.customerCode && val.customerCode === d.customerCode) || val.customerName === cName) {
            entry = val;
            break;
          }
        }
      }

      if (!entry) {
        const key = d.customerCode || cName;
        entry = {
          key,
          customerName: cName,
          customerCode: d.customerCode,
          totalDebt: 0,
          overdueDebt: 0,
          invoices: [],
          activeInvoicesCount: 0,
        };
        map.set(key, entry);
      }

      entry.invoices.push(d);
      if (remaining > 0) {
        entry.activeInvoicesCount += 1;
        if (overdue) {
          entry.overdueDebt += remaining;
        }
      }
    });

    // 3. Reconcile totalDebt
    const list = Array.from(map.values()).map((item) => {
      const invoiceRemainingSum = item.invoices.reduce((sum, inv) => sum + (inv.remainingToCollect || 0), 0);
      const computedTotal = Math.max(item.totalDebt, invoiceRemainingSum);
      return {
        ...item,
        totalDebt: computedTotal,
      };
    });

    // Sort: highest totalDebt first, then alphabetically
    list.sort((a, b) => {
      if (b.totalDebt !== a.totalDebt) {
        return b.totalDebt - a.totalDebt;
      }
      return a.customerName.localeCompare(b.customerName);
    });

    return list;
  }, [credit?.customerDebts, debts, agency?.name, user?.organizationName]);

  const filteredCustomerDebts = useMemo(() => {
    if (customerFilter === 'HAS_DEBT') {
      return customerDebtsEnriched.filter((c) => c.totalDebt > 0);
    }
    return customerDebtsEnriched;
  }, [customerDebtsEnriched, customerFilter]);

  const totalGuaranteedDebtSum = useMemo(() => {
    return customerDebtsEnriched.reduce((sum, c) => sum + c.totalDebt, 0);
  }, [customerDebtsEnriched]);

  const activeDebtorCount = useMemo(() => {
    return customerDebtsEnriched.filter((c) => c.totalDebt > 0).length;
  }, [customerDebtsEnriched]);

  const formatDateTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (
      d.toLocaleDateString('vi-VN') +
      ' • ' +
      d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    );
  };

  return (
    <SafeScreen style={styles.container} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>
      {/* ═══ Header Bar ═══ */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={Colors.white} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Công nợ & Tín dụng</Text>
            <Text style={styles.headerSub}>
              {agency?.name || user?.organizationName || user?.displayName || 'Tài khoản của tôi'}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.headerRightBtn} onPress={onRefresh}>
          <Ionicons name="sync-outline" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* ═══ Segmented Navigation Tabs ═══ */}
      <View style={styles.segmentedTabBar}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'OVERVIEW' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('OVERVIEW')}
        >
          <Ionicons
            name="pie-chart-outline"
            size={16}
            color={activeTab === 'OVERVIEW' ? Colors.primary : '#64748B'}
          />
          <Text style={[styles.segmentText, activeTab === 'OVERVIEW' && styles.segmentTextActive]}>
            Tổng quan
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'INVOICES' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('INVOICES')}
        >
          <Ionicons
            name="document-text-outline"
            size={16}
            color={activeTab === 'INVOICES' ? Colors.primary : '#64748B'}
          />
          <Text style={[styles.segmentText, activeTab === 'INVOICES' && styles.segmentTextActive]}>
            Sổ nợ ({debts.length})
          </Text>
          {overdueInvoices.length > 0 && (
            <View style={styles.tabBadgeOverdue}>
              <Text style={styles.tabBadgeOverdueText}>{overdueInvoices.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        {!isCustomerOnly && (
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'CUSTOMERS' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('CUSTOMERS')}
          >
            <Ionicons
              name="people-outline"
              size={16}
              color={activeTab === 'CUSTOMERS' ? Colors.primary : '#64748B'}
            />
            <Text style={[styles.segmentText, activeTab === 'CUSTOMERS' && styles.segmentTextActive]}>
              Bảo lãnh ({customerDebtsEnriched.length})
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'LEDGER' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('LEDGER')}
        >
          <Ionicons
            name="swap-horizontal-outline"
            size={16}
            color={activeTab === 'LEDGER' ? Colors.primary : '#64748B'}
          />
          <Text style={[styles.segmentText, activeTab === 'LEDGER' && styles.segmentTextActive]}>
            Biến động
          </Text>
        </TouchableOpacity>
      </View>

      {/* ═══ Main Scroll Body ═══ */}
      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải dữ liệu tài chính...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerError}>
          <Ionicons name="cloud-offline-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryBtnText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
          }
        >
          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* ═══ TAB 1: TỔNG QUAN TÍN DỤNG & HẠN MỨC ═════════════════════════ */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'OVERVIEW' ? (
            <View>
              {/* Overdue Alert Banner */}
              {overdueInvoices.length > 0 && (
                <View style={styles.overdueAlertBanner}>
                  <View style={styles.overdueAlertHeader}>
                    <Ionicons name="alert-circle" size={20} color="#DC2626" />
                    <Text style={styles.overdueAlertTitle}>
                      Có {overdueInvoices.length} hóa đơn quá hạn thanh toán!
                    </Text>
                  </View>
                  <Text style={styles.overdueAlertSubtitle}>
                    Tổng nợ quá hạn: <Text style={{ fontWeight: '800' }}>{formatPrice(totalOverdueAmount)}</Text>. Vui lòng thanh toán sớm để tránh gián đoạn đơn hàng mới.
                  </Text>
                  <TouchableOpacity
                    style={styles.overduePayNowBtn}
                    onPress={() => {
                      setSelectedDebtForPayment(overdueInvoices[0]);
                    }}
                  >
                    <Ionicons name="qr-code-outline" size={16} color="#ffffff" />
                    <Text style={styles.overduePayNowText}>Thanh toán ngay bằng VietQR</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Total Debt Hero Card */}
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.debtHeroCard}
              >
                <View style={styles.debtHeroHeader}>
                  <Text style={styles.debtHeroLabel}>TỔNG DƯ NỢ CÔNG NỢ HIỆN TẠI</Text>
                  <View style={styles.b2bBadge}>
                    <Text style={styles.b2bBadgeText}>TÀI CHÍNH</Text>
                  </View>
                </View>
                <Text style={styles.debtHeroAmount}>{formatPrice(totalDebt)}</Text>

                {isOverLimit && (
                  <View style={styles.warningRow}>
                    <Ionicons name="warning" size={14} color="#FFDADA" />
                    <Text style={styles.warningText}>
                      Vượt định mức {Math.round(usedPercent - 100)}%
                    </Text>
                  </View>
                )}

                <View style={styles.debtHeroFooter}>
                  <TouchableOpacity
                    style={styles.quickPayHeroBtn}
                    onPress={() => {
                      if (debts.length > 0) {
                        setSelectedDebtForPayment(debts[0]);
                      } else {
                        Alert.alert('Thông báo', 'Hiện không có khoản nợ nào cần thanh toán.');
                      }
                    }}
                  >
                    <Ionicons name="card" size={16} color={Colors.primary} />
                    <Text style={styles.quickPayHeroBtnText}>Thanh toán nợ nhanh</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.watermark}>
                  <Ionicons name="wallet-outline" size={120} color="rgba(255,255,255,0.06)" />
                </View>
              </LinearGradient>

              {/* Credit Limit & HMKD Card (Agency only) */}
              {!isCustomerOnly && (
                <View style={styles.creditCard}>
                  <View style={styles.creditHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="shield-checkmark" size={18} color={Colors.primary} />
                      <Text style={styles.creditLabel}>HẠN MỨC TÍN DỤNG ĐƯỢC CẤP</Text>
                    </View>
                    <View style={styles.platinumBadge}>
                      <Text style={styles.platinumText}>B2B PARTNER</Text>
                    </View>
                  </View>

                  <Text style={styles.creditAmount}>{formatPrice(creditLimit)}</Text>

                  <View style={styles.creditDivider} />

                  <View style={styles.creditMetricsRow}>
                    <View style={styles.metricItem}>
                      <Text style={styles.metricLabel}>Khả dụng (HMKD)</Text>
                      <Text style={[styles.metricValue, { color: '#059669' }]}>
                        {formatPrice(available)}
                      </Text>
                    </View>
                    {(credit?.pendingOrdersAmount ?? 0) > 0 && (
                      <View style={styles.metricItem}>
                        <Text style={styles.metricLabel}>ĐH đang giữ HMKD</Text>
                        <Text style={[styles.metricValue, { color: '#E11D48' }]}>
                          {formatPrice(credit?.pendingOrdersAmount ?? 0)}
                        </Text>
                      </View>
                    )}
                    {guaranteeDebt > 0 && (
                      <View style={styles.metricItem}>
                        <Text style={styles.metricLabel}>Nợ bảo lãnh KH</Text>
                        <Text style={[styles.metricValue, { color: '#DC2626' }]}>
                          {formatPrice(guaranteeDebt)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Progress Bar */}
                  <View style={styles.progressBarWrapper}>
                    <View style={styles.progressBarBg}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: `${Math.min(usedPercent, 100)}%` },
                          usedPercent > 80 && { backgroundColor: '#EF4444' },
                        ]}
                      />
                    </View>
                    <Text style={styles.progressPercentText}>Đã dùng {Math.round(usedPercent)}%</Text>
                  </View>
                </View>
              )}

              {/* Ví Ký quỹ VTC & Hạn kỳ nợ (Agency only) */}
              {!isCustomerOnly && (
                <View style={styles.vtcCard}>
                  <View style={styles.sectionTitleRow}>
                    <Ionicons name="cube-outline" size={18} color="#0D9488" />
                    <Text style={styles.sectionCardTitle}>Ví Ký quỹ VTC & Điều kiện tín dụng</Text>
                  </View>

                  <View style={styles.vtcGrid}>
                    <View style={styles.vtcBox}>
                      <Text style={styles.vtcBoxLabel}>Tổng nạp ký quỹ</Text>
                      <Text style={[styles.vtcBoxValue, { color: '#2563EB' }]}>
                        {formatPrice(credit?.totalDepositedAmount ?? credit?.vtcAvailable ?? 0)}
                      </Text>
                    </View>

                    <View style={styles.vtcBox}>
                      <Text style={styles.vtcBoxLabel}>VTC Khả dụng</Text>
                      <Text style={[styles.vtcBoxValue, { color: '#0D9488' }]}>
                        {formatPrice(credit?.vtcAvailable ?? 0)}
                      </Text>
                    </View>

                    <View style={styles.vtcBox}>
                      <Text style={styles.vtcBoxLabel}>VTC Đang giữ cọc</Text>
                      <Text style={[styles.vtcBoxValue, { color: '#D97706' }]}>
                        {formatPrice(credit?.vtcHold ?? 0)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.debtTermRow}>
                    <Ionicons name="calendar-outline" size={16} color="#64748B" />
                    <Text style={styles.debtTermLabel}>Kỳ hạn công nợ:</Text>
                    <Text style={styles.debtTermValue}>{credit?.debtTermDays ?? 30} ngày</Text>
                  </View>
                </View>
              )}
            </View>
          ) : null}

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* ═══ TAB 2: SỔ NỢ & HÓA ĐƠN CHI TIẾT ══════════════════════════════ */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'INVOICES' ? (
            <View>
              {/* Search Bar */}
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color="#94A3B8" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Tìm theo mã chứng từ, mã đơn..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={18} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Status Filter Chips */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipRow}>
                <TouchableOpacity
                  style={[styles.filterChip, invoiceFilter === 'ALL' && styles.filterChipActive]}
                  onPress={() => setInvoiceFilter('ALL')}
                >
                  <Text style={[styles.filterChipText, invoiceFilter === 'ALL' && styles.filterChipTextActive]}>
                    Tất cả ({debts.length})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, invoiceFilter === 'PENDING' && styles.filterChipActive]}
                  onPress={() => setInvoiceFilter('PENDING')}
                >
                  <Text style={[styles.filterChipText, invoiceFilter === 'PENDING' && styles.filterChipTextActive]}>
                    Chờ thanh toán
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, invoiceFilter === 'OVERDUE' && styles.filterChipActive]}
                  onPress={() => setInvoiceFilter('OVERDUE')}
                >
                  <Text style={[styles.filterChipText, invoiceFilter === 'OVERDUE' && styles.filterChipTextActive]}>
                    Quá hạn ({overdueInvoices.length})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, invoiceFilter === 'PAID' && styles.filterChipActive]}
                  onPress={() => setInvoiceFilter('PAID')}
                >
                  <Text style={[styles.filterChipText, invoiceFilter === 'PAID' && styles.filterChipTextActive]}>
                    Đã thanh toán
                  </Text>
                </TouchableOpacity>
              </ScrollView>

              {/* Invoices List */}
              {filteredDebts.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="document-text-outline" size={48} color="#CBD5E1" />
                  <Text style={styles.emptyTitle}>Không tìm thấy hóa đơn nào</Text>
                  <Text style={styles.emptySubtitle}>Không có bản ghi công nợ phù hợp với bộ lọc hiện tại.</Text>
                </View>
              ) : (
                filteredDebts.map((debt) => {
                  const overdue = isOverdueDate(debt.dueDate, debt.remainingToCollect);
                  const overdueDaysCount = daysOverdue(debt.dueDate);
                  const isPaid = debt.status === 'PAID' || (debt.remainingToCollect != null && debt.remainingToCollect <= 0);
                  const badge = debt.debtType ? debtTypeBadge[debt.debtType] : null;
                  const payAmount = debt.remainingToCollect > 0 ? debt.remainingToCollect : debt.value - (debt.paidValue || 0);

                  return (
                    <View key={debt.id} style={[styles.invoiceCard, overdue && styles.invoiceCardOverdue]}>
                      {/* Top Bar */}
                      <View style={styles.invoiceCardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.invoiceDebtCode}>{debt.debtCode || `#DH-${debt.id}`}</Text>
                          {debt.orderId ? (
                            <Text style={styles.invoiceOrderRef}>Mã đơn hàng: #{debt.orderId}</Text>
                          ) : null}
                        </View>
                        <View style={styles.badgeGroup}>
                          {overdue ? (
                            <View style={styles.overdueBadge}>
                              <Text style={styles.overdueBadgeText}>Quá hạn {overdueDaysCount} ngày</Text>
                            </View>
                          ) : isPaid ? (
                            <View style={styles.paidBadge}>
                              <Text style={styles.paidBadgeText}>Đã thanh toán</Text>
                            </View>
                          ) : (
                            <View style={styles.pendingBadge}>
                              <Text style={styles.pendingBadgeText}>Chờ thanh toán</Text>
                            </View>
                          )}
                        </View>
                      </View>

                      {/* Meta Information */}
                      <View style={styles.invoiceMetaDetails}>
                        {Boolean(badge) && (
                          <View style={[styles.debtTypeChip, { backgroundColor: badge.bg }]}>
                            <Text style={[styles.debtTypeChipText, { color: badge.color }]}>{badge.label}</Text>
                          </View>
                        )}
                        {debt.dueDate ? (
                          <Text style={styles.invoiceDueDateText}>
                            Hạn: {new Date(debt.dueDate).toLocaleDateString('vi-VN')}
                          </Text>
                        ) : null}
                      </View>

                      {/* Amounts */}
                      <View style={styles.invoiceAmountRow}>
                        <View>
                          <Text style={styles.amountLabel}>Tổng giá trị:</Text>
                          <Text style={styles.amountValueRegular}>{formatPrice(debt.value)}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.amountLabel}>Còn phải trả:</Text>
                          <Text style={[styles.amountValueHighlight, overdue && { color: '#DC2626' }]}>
                            {formatPrice(payAmount)}
                          </Text>
                        </View>
                      </View>

                      {/* Action Buttons */}
                      <View style={styles.invoiceCardActions}>
                        {debt.orderId ? (
                          <TouchableOpacity
                            style={styles.viewOrderBtn}
                            onPress={() => navigation.navigate('OrderDetail', { orderId: debt.orderId })}
                          >
                            <Ionicons name="eye-outline" size={14} color={Colors.primary} />
                            <Text style={styles.viewOrderBtnText}>Xem đơn hàng</Text>
                          </TouchableOpacity>
                        ) : null}

                        {!isPaid && (
                          <TouchableOpacity
                            style={styles.payNowInvoiceBtn}
                            onPress={() => setSelectedDebtForPayment(debt)}
                          >
                            <Ionicons name="qr-code-outline" size={14} color="#ffffff" />
                            <Text style={styles.payNowInvoiceBtnText}>Thanh toán VietQR</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          ) : null}

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* ═══ TAB 3: KHÁCH HÀNG BẢO LÃNH ═══════════════════════════════════ */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'CUSTOMERS' ? (
            <View>
              {/* Header Box */}
              <View style={styles.customerGuaranteedHeader}>
                <Ionicons name="shield-checkmark" size={24} color="#1E40AF" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.customerGuaranteedTitle}>Quản lý công nợ khách hàng bảo lãnh</Text>
                  <Text style={styles.customerGuaranteedSub}>
                    Các khoản nợ của người mua do đại lý bảo lãnh tín dụng với công ty
                  </Text>
                </View>
              </View>

              {/* Stats Summary Cards */}
              <View style={styles.guaranteeStatsGrid}>
                <View style={styles.guaranteeStatCard}>
                  <Text style={styles.guaranteeStatLabel}>Tổng nợ bảo lãnh</Text>
                  <Text style={[styles.guaranteeStatValue, { color: '#DC2626' }]}>
                    {formatPrice(guaranteeDebt > 0 ? guaranteeDebt : totalGuaranteedDebtSum)}
                  </Text>
                </View>
                <View style={styles.guaranteeStatCard}>
                  <Text style={styles.guaranteeStatLabel}>Khách có dư nợ</Text>
                  <Text style={[styles.guaranteeStatValue, { color: activeDebtorCount > 0 ? '#D97706' : '#059669' }]}>
                    {activeDebtorCount} / {customerDebtsEnriched.length}
                  </Text>
                </View>
              </View>

              {/* Filter Chips */}
              <View style={styles.customerFilterRow}>
                <TouchableOpacity
                  style={[styles.customerFilterChip, customerFilter === 'ALL' && styles.customerFilterChipActive]}
                  onPress={() => setCustomerFilter('ALL')}
                >
                  <Text style={[styles.customerFilterChipText, customerFilter === 'ALL' && styles.customerFilterChipTextActive]}>
                    Tất cả ({customerDebtsEnriched.length})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.customerFilterChip, customerFilter === 'HAS_DEBT' && styles.customerFilterChipActive]}
                  onPress={() => setCustomerFilter('HAS_DEBT')}
                >
                  <Text style={[styles.customerFilterChipText, customerFilter === 'HAS_DEBT' && styles.customerFilterChipTextActive]}>
                    Đang có nợ ({activeDebtorCount})
                  </Text>
                </TouchableOpacity>
              </View>

              {filteredCustomerDebts.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="people-outline" size={48} color="#CBD5E1" />
                  <Text style={styles.emptyTitle}>
                    {customerFilter === 'HAS_DEBT' ? 'Không có khách hàng nào đang nợ' : 'Chưa có dữ liệu khách hàng bảo lãnh'}
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    {customerFilter === 'HAS_DEBT'
                      ? 'Tất cả khách hàng bảo lãnh đã thanh toán đủ công nợ.'
                      : 'Đại lý hiện chưa có danh sách khách hàng bảo lãnh phát sinh trong hệ thống.'}
                  </Text>
                </View>
              ) : (
                filteredCustomerDebts.map((cd) => {
                  const isExpanded = expandedCustomerKey === cd.key;
                  const hasDebt = cd.totalDebt > 0;

                  return (
                    <View key={cd.key} style={[styles.customerDebtCard, hasDebt && styles.customerDebtCardActive]}>
                      {/* Customer Card Header */}
                      <TouchableOpacity
                        style={styles.customerDebtCardHeader}
                        onPress={() => setExpandedCustomerKey(isExpanded ? null : cd.key)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.customerAvatarBox, hasDebt && { backgroundColor: '#FEE2E2' }]}>
                          <Ionicons name="business" size={18} color={hasDebt ? '#DC2626' : Colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <Text style={styles.customerDebtName}>{cd.customerName}</Text>
                            {cd.customerCode ? (
                              <View style={styles.customerCodeBadge}>
                                <Text style={styles.customerCodeBadgeText}>{cd.customerCode}</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.customerDebtId}>
                            {cd.customerPhone ? `SĐT: ${cd.customerPhone}` : `Mã KH: #${cd.customerId || 'Chưa gắn mã'}`}
                            {cd.invoices.length > 0 ? ` • ${cd.invoices.length} đơn/hóa đơn` : ''}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.customerDebtLabel}>Dư nợ bảo lãnh</Text>
                          <Text style={[styles.customerDebtAmount, !hasDebt && { color: '#059669' }]}>
                            {formatPrice(cd.totalDebt)}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 }}>
                            <Text style={styles.expandText}>{isExpanded ? 'Thu gọn' : 'Chi tiết'}</Text>
                            <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={14} color="#64748B" />
                          </View>
                        </View>
                      </TouchableOpacity>

                      {/* Overdue alert inside customer card */}
                      {cd.overdueDebt > 0 && (
                        <View style={styles.customerOverdueNotice}>
                          <Ionicons name="alert-circle" size={14} color="#DC2626" />
                          <Text style={styles.customerOverdueNoticeText}>
                            Có {formatPrice(cd.overdueDebt)} nợ quá hạn cần xử lý
                          </Text>
                        </View>
                      )}

                      {/* Expanded Invoices List */}
                      {isExpanded && (
                        <View style={styles.customerInvoicesContainer}>
                          <View style={styles.customerInvoicesDivider} />
                          <Text style={styles.customerInvoicesTitle}>Hóa đơn & đơn hàng liên quan:</Text>

                          {cd.invoices.length === 0 ? (
                            <Text style={styles.customerInvoicesEmpty}>
                              Chưa có hóa đơn chi tiết nào được ghi nhận cho khách hàng này.
                            </Text>
                          ) : (
                            cd.invoices.map((inv) => {
                              const invRemaining = inv.remainingToCollect || 0;
                              const invOverdue = isOverdueDate(inv.dueDate, invRemaining);
                              const invPaid = invRemaining <= 0;

                              return (
                                <View key={inv.id} style={styles.customerInvoiceItem}>
                                  <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                      <Text style={styles.customerInvoiceCode}>{inv.debtCode || `#DH-${inv.id}`}</Text>
                                      {inv.orderId ? (
                                        <Text style={styles.customerInvoiceOrderRef}>Đơn #{inv.orderId}</Text>
                                      ) : null}
                                    </View>
                                    <Text style={styles.customerInvoiceDue}>
                                      Hạn: {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('vi-VN') : 'Không có hạn'}
                                      {invOverdue ? ' (Quá hạn)' : ''}
                                    </Text>
                                  </View>

                                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                                    <Text style={[styles.customerInvoiceAmount, invPaid && { color: '#059669' }]}>
                                      {formatPrice(invRemaining > 0 ? invRemaining : inv.value)}
                                    </Text>

                                    <View style={{ flexDirection: 'row', gap: 6 }}>
                                      {inv.orderId ? (
                                        <TouchableOpacity
                                          style={styles.invSmallBtn}
                                          onPress={() => navigation.navigate('OrderDetail', { orderId: inv.orderId })}
                                        >
                                          <Text style={styles.invSmallBtnText}>Đơn</Text>
                                        </TouchableOpacity>
                                      ) : null}

                                      {invRemaining > 0 ? (
                                        <TouchableOpacity
                                          style={[styles.invSmallBtn, styles.invSmallPayBtn]}
                                          onPress={() => setSelectedDebtForPayment(inv)}
                                        >
                                          <Ionicons name="qr-code-outline" size={11} color="#ffffff" />
                                          <Text style={styles.invSmallPayBtnText}>Trả</Text>
                                        </TouchableOpacity>
                                      ) : (
                                        <View style={styles.invPaidBadge}>
                                          <Text style={styles.invPaidBadgeText}>Đã trả</Text>
                                        </View>
                                      )}
                                    </View>
                                  </View>
                                </View>
                              );
                            })
                          )}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          ) : null}

          {/* ══════════════════════════════════════════════════════════════════ */}
          {/* ═══ TAB 4: LỊCH SỬ GIAO DỊCH (LEDGER) ═════════════════════════════ */}
          {/* ══════════════════════════════════════════════════════════════════ */}
          {activeTab === 'LEDGER' ? (
            <View style={styles.ledgerSection}>
              <View style={styles.ledgerHeaderRow}>
                <Text style={styles.ledgerSectionTitle}>Lịch sử biến động tài khoản</Text>
              </View>

              {payments.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="receipt-outline" size={48} color="#CBD5E1" />
                  <Text style={styles.emptyTitle}>Chưa có lịch sử giao dịch</Text>
                  <Text style={styles.emptySubtitle}>Các biến động ghi nợ, thanh toán, ký quỹ sẽ hiển thị tại đây.</Text>
                </View>
              ) : (
                <View style={styles.ledgerCard}>
                  {payments.map((entry, index) => {
                    const meta = ledgerTypeLabel[entry.type] ?? { label: entry.type, color: Colors.textSecondary };
                    const isDebit = ['DEBT', 'HOLD', 'INTEREST'].includes(entry.type);
                    const isCustomer = entry.receiverType === 'CUSTOMER';

                    return (
                      <View key={entry.id}>
                        <View style={styles.ledgerRow}>
                          <View style={[styles.ledgerDot, { backgroundColor: meta.color }]} />
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={styles.ledgerTypeTitle}>{meta.label}</Text>
                              {isCustomer && (
                                <View style={styles.customerTag}>
                                  <Text style={styles.customerTagText}>Bảo lãnh</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.ledgerDateText}>
                              {formatDateTime(entry.createdAt)}
                              {entry.referenceId ? ` • Ref: #${entry.referenceId}` : ''}
                            </Text>
                          </View>

                          <Text style={[styles.ledgerAmount, { color: isDebit ? '#DC2626' : '#059669' }]}>
                            {isDebit ? '−' : '+'}{formatPrice(Math.abs(entry.amount))}
                          </Text>
                        </View>
                        {index < payments.length - 1 && <View style={styles.ledgerDivider} />}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          ) : null}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* ═══ VietQR Payment Modal ═══ */}
      <DebtPaymentModal
        visible={!!selectedDebtForPayment}
        debt={selectedDebtForPayment}
        agencyCode={agency?.code || user?.username}
        onClose={() => setSelectedDebtForPayment(null)}
        onPaymentReported={loadData}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
  },
  centerError: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  errorText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.primary,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
  headerSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 1,
  },
  iconBtn: {
    padding: 4,
  },
  headerRightBtn: {
    padding: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 18,
  },

  // Segmented Tabs
  segmentedTabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    position: 'relative',
  },
  segmentBtnActive: {
    borderBottomColor: Colors.primary,
    backgroundColor: '#F8FAFC',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  tabBadgeOverdue: {
    position: 'absolute',
    top: 6,
    right: 4,
    backgroundColor: '#EF4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeOverdueText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },

  scrollContent: {
    padding: 16,
  },

  // Overdue Banner
  overdueAlertBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: BorderRadius.lg,
    padding: 14,
    marginBottom: 16,
    gap: 6,
  },
  overdueAlertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  overdueAlertTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B91C1C',
  },
  overdueAlertSubtitle: {
    fontSize: 12,
    color: '#991B1B',
    lineHeight: 18,
  },
  overduePayNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    paddingVertical: 9,
    borderRadius: BorderRadius.md,
    marginTop: 6,
  },
  overduePayNowText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  // Debt Hero Card
  debtHeroCard: {
    borderRadius: BorderRadius.xl,
    padding: 20,
    marginBottom: 16,
    position: 'relative',
    overflow: 'hidden',
    ...Shadow.md,
  },
  debtHeroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  debtHeroLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
  },
  b2bBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  b2bBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  debtHeroAmount: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 10,
    marginBottom: 6,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  warningText: {
    color: '#FEE2E2',
    fontSize: 12,
    fontWeight: '600',
  },
  debtHeroFooter: {
    marginTop: 14,
    flexDirection: 'row',
  },
  quickPayHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
  },
  quickPayHeroBtnText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  watermark: {
    position: 'absolute',
    right: -20,
    bottom: -20,
  },

  // Credit Card
  creditCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.xl,
    padding: 18,
    marginBottom: 16,
    ...Shadow.sm,
  },
  creditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  creditLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  platinumBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  platinumText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
  },
  creditAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 8,
  },
  creditDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  creditMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  metricItem: {},
  metricLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  progressBarWrapper: {
    gap: 4,
  },
  progressBarBg: {
    height: 7,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressPercentText: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'right',
  },

  // VTC Card
  vtcCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.xl,
    padding: 16,
    marginBottom: 16,
    ...Shadow.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  vtcGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  vtcBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: BorderRadius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  vtcBoxLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 4,
  },
  vtcBoxValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  debtTermRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  debtTermLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  debtTermValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },

  // Invoices Tab
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
  },
  filterChipRow: {
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },

  // Invoice Card
  invoiceCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.lg,
    padding: 14,
    marginBottom: 12,
    ...Shadow.sm,
  },
  invoiceCardOverdue: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FFFBFB',
  },
  invoiceCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  invoiceDebtCode: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  invoiceOrderRef: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  badgeGroup: {
    alignItems: 'flex-end',
  },
  overdueBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  overdueBadgeText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },
  paidBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paidBadgeText: {
    color: '#16A34A',
    fontSize: 11,
    fontWeight: '700',
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pendingBadgeText: {
    color: '#D97706',
    fontSize: 11,
    fontWeight: '700',
  },
  invoiceMetaDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  debtTypeChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  debtTypeChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  invoiceDueDateText: {
    fontSize: 12,
    color: '#64748B',
  },
  invoiceAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: BorderRadius.md,
    marginBottom: 10,
  },
  amountLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  amountValueRegular: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    marginTop: 2,
  },
  amountValueHighlight: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  invoiceCardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 4,
  },
  viewOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  viewOrderBtnText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  },
  payNowInvoiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  payNowInvoiceBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  // Customers Tab
  customerGuaranteedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: BorderRadius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 14,
  },
  customerGuaranteedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  customerGuaranteedSub: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 2,
  },
  customerDebtCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.lg,
    padding: 14,
    marginBottom: 10,
    ...Shadow.sm,
  },
  customerDebtCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  customerAvatarBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerDebtName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  customerDebtId: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  customerDebtLabel: {
    fontSize: 10,
    color: '#64748B',
  },
  customerDebtAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#DC2626',
    marginTop: 1,
  },
  guaranteeStatsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  guaranteeStatCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: BorderRadius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Shadow.sm,
  },
  guaranteeStatLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  guaranteeStatValue: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
  },
  customerFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  customerFilterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  customerFilterChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: Colors.primary,
  },
  customerFilterChipText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  customerFilterChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  customerDebtCardActive: {
    borderColor: '#FECACA',
  },
  customerCodeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  customerCodeBadgeText: {
    fontSize: 10,
    color: '#475569',
    fontWeight: '700',
  },
  expandText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  customerOverdueNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 8,
  },
  customerOverdueNoticeText: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '600',
  },
  customerInvoicesContainer: {
    marginTop: 10,
  },
  customerInvoicesDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 10,
  },
  customerInvoicesTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  customerInvoicesEmpty: {
    fontSize: 12,
    color: '#94A3B8',
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  customerInvoiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#EDF2F7',
  },
  customerInvoiceCode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  customerInvoiceOrderRef: {
    fontSize: 11,
    color: '#64748B',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  customerInvoiceDue: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  customerInvoiceAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
  invSmallBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  invSmallBtnText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '600',
  },
  invSmallPayBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    gap: 3,
  },
  invSmallPayBtnText: {
    fontSize: 11,
    color: '#ffffff',
    fontWeight: '700',
  },
  invPaidBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#DCFCE7',
  },
  invPaidBadgeText: {
    fontSize: 11,
    color: '#16A34A',
    fontWeight: '600',
  },

  // Ledger Tab
  ledgerSection: {},
  ledgerHeaderRow: {
    marginBottom: 12,
  },
  ledgerSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  ledgerCard: {
    backgroundColor: '#ffffff',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    ...Shadow.sm,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  ledgerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ledgerTypeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  customerTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  customerTagText: {
    fontSize: 10,
    color: Colors.primary,
    fontWeight: '600',
  },
  ledgerDateText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  ledgerAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  ledgerDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },

  // Empty state
  emptyCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: BorderRadius.xl,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
});
