import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderApi } from '../../api/order';
import { SafeScreen } from '../../components/SafeScreen';
import { Colors } from '../../theme';
import type { OrderDTO, OrderStatus } from '../../types';
import { formatPrice } from '../../utils';

type TabKey =
  | 'ALL'
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PACKING'
  | 'DELIVERING'
  | 'DELIVERED'
  | 'CANCELLED';

interface TabConfig {
  key: TabKey;
  label: string;
  statuses?: OrderStatus[];
}

const TABS: TabConfig[] = [
  { key: 'ALL', label: 'Tất cả' },
  {
    key: 'PENDING_CONFIRMATION',
    label: 'Chờ xác nhận',
    statuses: ['PENDING_CONFIRMATION', 'PENDING_APPROVAL', 'PENDING', 'PENDING_PAYMENT', 'DRAFT'],
  },
  { key: 'CONFIRMED', label: 'Đã xác nhận', statuses: ['CONFIRMED'] },
  { key: 'PACKING', label: 'Đang soạn hàng', statuses: ['PACKING', 'PROCESSING'] },
  { key: 'DELIVERING', label: 'Đang giao', statuses: ['DELIVERING', 'SHIPPING'] },
  { key: 'DELIVERED', label: 'Đã giao', statuses: ['DELIVERED', 'COMPLETED'] },
  { key: 'CANCELLED', label: 'Đã hủy', statuses: ['CANCELLED', 'RETURNED'] },
];

const STATUS_BADGES: Record<string, { label: string; bg: string; text: string; icon: keyof typeof Ionicons.glyphMap }> = {
  DRAFT: { label: 'Đơn nháp', bg: '#F3F4F6', text: '#4B5563', icon: 'document-text-outline' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', bg: '#FEF3C7', text: '#B45309', icon: 'time-outline' },
  PENDING_CONFIRMATION: { label: 'Chờ xác nhận (Nợ)', bg: '#FFEDD5', text: '#C2410C', icon: 'wallet-outline' },
  CONFIRMED: { label: 'Đã xác nhận', bg: '#D1FAE5', text: '#065F46', icon: 'checkmark-circle-outline' },
  PACKING: { label: 'Đang soạn hàng', bg: '#EDE9FE', text: '#6D28D9', icon: 'cube-outline' },
  DELIVERING: { label: 'Đang giao hàng', bg: '#E0F2FE', text: '#0369A1', icon: 'car-outline' },
  DELIVERED: { label: 'Đã giao hàng', bg: '#DCFCE7', text: '#15803D', icon: 'shield-checkmark-outline' },
  COMPLETED: { label: 'Hoàn thành', bg: '#DCFCE7', text: '#15803D', icon: 'checkmark-done-circle-outline' },
  CANCELLED: { label: 'Đã hủy', bg: '#FEE2E2', text: '#B91C1C', icon: 'close-circle-outline' },
  // Fallbacks
  NEW: { label: 'Mới', bg: '#EFF6FF', text: '#1D4ED8', icon: 'document-outline' },
  PENDING: { label: 'Chờ xử lý', bg: '#FEF3C7', text: '#B45309', icon: 'time-outline' },
  PROCESSING: { label: 'Đang xử lý', bg: '#EDE9FE', text: '#6D28D9', icon: 'cube-outline' },
  SHIPPING: { label: 'Đang giao', bg: '#E0F2FE', text: '#0369A1', icon: 'car-outline' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', bg: '#FCE7F3', text: '#BE185D', icon: 'card-outline' },
  RETURNED: { label: 'Đã trả hàng', bg: '#FFEDD5', text: '#C2410C', icon: 'return-down-back-outline' },
};

export function OrderTrackingScreen({ navigation }: any) {
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const data = await orderApi.getMyOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.warn('Error loading orders:', e);
      Alert.alert('Lỗi', e?.message || 'Không thể tải danh sách đơn hàng');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const handleCancelOrder = (order: OrderDTO) => {
    Alert.alert(
      'Xác nhận hủy đơn hàng',
      `Bạn có chắc chắn muốn hủy đơn hàng #${order.orderCode || order.id}? Thao tác này không thể hoàn tác.`,
      [
        { text: 'Đóng', style: 'cancel' },
        {
          text: 'Đồng ý hủy',
          style: 'destructive',
          onPress: async () => {
            setCancellingId(order.id);
            try {
              await orderApi.cancelOrderByApp(order.id, 'Người mua hủy từ App');
              Alert.alert('Thành công', 'Đơn hàng đã được hủy.');
              loadOrders();
            } catch (err: any) {
              Alert.alert('Lỗi hủy đơn', err?.message || 'Không thể hủy đơn hàng vào lúc này.');
            } finally {
              setCancellingId(null);
            }
          },
        },
      ]
    );
  };

  const filteredOrders = useMemo(() => {
    let result = orders;

    // Filter by tab
    const tabConfig = TABS.find(t => t.key === activeTab);
    if (tabConfig && tabConfig.statuses) {
      result = result.filter(o => tabConfig.statuses!.includes(o.status));
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        o =>
          (o.orderCode && o.orderCode.toLowerCase().includes(q)) ||
          String(o.id).includes(q) ||
          (o.buyerName && o.buyerName.toLowerCase().includes(q)) ||
          (o.customerName && o.customerName.toLowerCase().includes(q))
      );
    }

    return result;
  }, [orders, activeTab, searchQuery]);

  const canCancel = (order: OrderDTO): boolean => {
    const cancellableStatuses = ['DRAFT', 'PENDING_CONFIRMATION', 'PENDING_APPROVAL', 'CONFIRMED', 'NEW', 'PENDING'];
    if (!cancellableStatuses.includes(order.status)) return false;

    if (order.appCancellableUntil) {
      return new Date().getTime() <= new Date(order.appCancellableUntil).getTime();
    }
    if (order.orderDate) {
      const thirtyMinsLater = new Date(order.orderDate).getTime() + 30 * 60 * 1000;
      return new Date().getTime() <= thirtyMinsLater;
    }
    return true;
  };

  const renderOrderItem = ({ item }: { item: OrderDTO }) => {
    const badge = STATUS_BADGES[item.status] || {
      label: item.status,
      bg: '#F3F4F6',
      text: '#4B5563',
      icon: 'information-circle-outline' as const,
    };

    const cancellable = canCancel(item);
    const isPendingCredit = item.status === 'PENDING_CONFIRMATION' || item.status === 'PENDING_APPROVAL';
    const totalItemsCount = item.items?.reduce((sum, i) => sum + i.quantity, 0) || item.items?.length || 0;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.codeBlock}>
            <Text style={styles.orderCode}>#{item.orderCode || item.id}</Text>
            <Text style={styles.orderDate}>
              {item.orderDate
                ? new Date(item.orderDate).toLocaleString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })
                : ''}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Ionicons name={badge.icon} size={13} color={badge.text} style={styles.badgeIcon} />
            <Text style={[styles.statusText, { color: badge.text }]}>{badge.label}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={15} color="#6B7280" />
            <Text style={styles.infoLabel}>Người mua:</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {item.buyerName || item.customerName || 'Khách lẻ'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="cube-outline" size={15} color="#6B7280" />
            <Text style={styles.infoLabel}>Số lượng:</Text>
            <Text style={styles.infoValue}>{totalItemsCount} sản phẩm</Text>
          </View>

          {Boolean(item.deliveryFee && item.deliveryFee > 0) ? (
            <View style={styles.infoRow}>
              <Ionicons name="car-outline" size={15} color="#6B7280" />
              <Text style={styles.infoLabel}>Phí giao hàng:</Text>
              <Text style={styles.infoValue}>{formatPrice(item.deliveryFee)}</Text>
            </View>
          ) : null}

          {Boolean(typeof item.shippingRefundAmount === 'number' && item.shippingRefundAmount > 0) ? (
            <View style={styles.infoRow}>
              <Ionicons name="gift-outline" size={15} color="#10B981" />
              <Text style={[styles.infoLabel, { color: '#059669' }]}>Hỗ trợ hoàn phí ship:</Text>
              <Text style={[styles.infoValue, { color: '#059669', fontWeight: '700' }]}>
                -{formatPrice(item.shippingRefundAmount)}
              </Text>
            </View>
          ) : null}
        </View>

        {Boolean(isPendingCredit) ? (
          <View style={styles.creditWarningBox}>
            <Ionicons name="warning" size={16} color="#D97706" />
            <Text style={styles.creditWarningText}>
              Đơn hàng bị giữ do vướng hạn mức/nợ quá hạn. Cần thanh toán nợ để kho soạn hàng.
            </Text>
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <View style={styles.totalBlock}>
            <Text style={styles.totalLabel}>Tổng tiền:</Text>
            <Text style={styles.totalAmount}>{formatPrice(item.totalAmount)}</Text>
          </View>

          <View style={styles.actionButtons}>
            {Boolean(cancellable) ? (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => handleCancelOrder(item)}
                disabled={cancellingId === item.id}
              >
                {cancellingId === item.id ? (
                  <ActivityIndicator size="small" color="#DC2626" />
                ) : (
                  <Text style={styles.cancelBtnText}>Hủy đơn</Text>
                )}
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.detailBtn}
              onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
            >
              <Text style={styles.detailBtnText}>Theo dõi</Text>
              <Ionicons name="chevron-forward" size={14} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeScreen style={styles.screen} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Theo dõi đơn hàng</Text>
        <View style={styles.backBtn} />
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo mã đơn hoặc người mua..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrapper}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={TABS}
          keyExtractor={item => item.key}
          contentContainerStyle={styles.tabsList}
          renderItem={({ item }) => {
            const isActive = activeTab === item.key;
            return (
              <TouchableOpacity
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => setActiveTab(item.key)}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{item.label}</Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải danh sách đơn hàng...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={item => String(item.id)}
          renderItem={renderOrderItem}
          contentContainerStyle={styles.ordersList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={54} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>Chưa có đơn hàng nào</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery ? 'Không tìm thấy đơn hàng khớp với từ khóa' : 'Các đơn hàng đã đặt sẽ hiển thị tại đây'}
              </Text>
            </View>
          }
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    height: 52,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  searchContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    paddingVertical: 0,
  },
  tabsWrapper: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabsList: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  tabButton: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  tabButtonActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  tabTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  ordersList: {
    padding: 14,
    paddingBottom: 24,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#6B7280',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    paddingBottom: 10,
    marginBottom: 10,
  },
  codeBlock: {
    flex: 1,
  },
  orderCode: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  orderDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeIcon: {
    marginTop: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardBody: {
    gap: 6,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '600',
    flex: 1,
  },
  creditWarningBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 8,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  creditWarningText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
    lineHeight: 16,
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  totalBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  totalLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 4,
  },
  detailBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
});

