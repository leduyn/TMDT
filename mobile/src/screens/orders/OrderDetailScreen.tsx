import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Image,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderApi } from '../../api/order';
import { transporterApi } from '../../api/transporter';
import { productApi } from '../../api/product';
import { customerApi } from '../../api/customer';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';
import type { OrderDTO, OrderStatus, CustomerDTO } from '../../types';
import { formatPrice, resolveImageUrl } from '../../utils';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  NEW: { label: 'Mới', color: '#3B82F6', icon: 'document-outline' },
  PENDING: { label: 'Chờ xử lý', color: '#F59E0B', icon: 'time-outline' },
  PROCESSING: { label: 'Đang xử lý', color: '#8B5CF6', icon: 'sync-outline' },
  SHIPPING: { label: 'Đang giao', color: '#0EA5E9', icon: 'car-outline' },
  COMPLETED: { label: 'Hoàn thành', color: '#10B981', icon: 'checkmark-circle-outline' },
  CANCELLED: { label: 'Đã hủy', color: '#EF4444', icon: 'close-circle-outline' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', color: '#EC4899', icon: 'card-outline' },
  RETURNED: { label: 'Đã trả hàng', color: '#F97316', icon: 'return-down-back-outline' },
};

const TRANSPORTER_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  PENDING_PICKUP: { label: 'Chờ lấy hàng', color: '#F59E0B' },
  PICKED_UP: { label: 'Đã lấy hàng', color: '#3B82F6' },
  IN_TRANSIT: { label: 'Đang vận chuyển', color: '#8B5CF6' },
  DELIVERED: { label: 'Đã giao', color: '#10B981' },
  CANCELLED: { label: 'Đã hủy', color: '#EF4444' },
};

const orderTypeLabel = (type?: string) => {
  if (type === 'HEN_GIAO') return 'Hẹn giao';
  return 'Giao ngay';
};

const orderSourceLabel = (source?: string) => {
  if (!source || source === 'Web' || source === 'NVKD' || source === 'CMS') return 'CMS';
  if (source === 'Mobile' || source === 'App') return 'App';
  return source;
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS_CONFIG[status] || { label: status, color: '#6B7280', icon: 'help-outline' as const };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.color + '20', borderColor: cfg.color }]}>
      <Ionicons name={cfg.icon} size={14} color={cfg.color} />
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={16} color={Colors.textSecondary} style={styles.infoIcon} />
      <Text style={styles.infoLabel}>{label}:</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function OrderDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();
  const { agencyId, agencyType } = useAuth();
  const { setSelectedCustomer } = useBuyer();

  // Buyer picker state (dùng chung cho Nhân bản & Đặt lại)
  const [showBuyerPicker, setShowBuyerPicker] = useState(false);
  const [buyerAction, setBuyerAction] = useState<'reorder' | 'duplicate'>('duplicate');
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [pendingBuyerId, setPendingBuyerId] = useState<number | null>(null);
  const [copying, setCopying] = useState(false);

  // Transporter status state
  const [transporterStatus, setTransporterStatus] = useState('');
  const [showTransporterStatusPicker, setShowTransporterStatusPicker] = useState(false);
  const [updatingTransporter, setUpdatingTransporter] = useState(false);

  useEffect(() => {
    orderApi.getById(orderId)
      .then(order => {
        setOrder(order);
        setTransporterStatus(order.transporter?.status ?? '');
      })
      .catch(() => Alert.alert('Lỗi', 'Không thể tải thông tin đơn hàng'))
      .finally(() => setLoading(false));
  }, [orderId]);

  const handleConfirmPayment = async () => {
    try {
      await orderApi.confirmPayment(orderId);
      Alert.alert('Thành công', 'Đã xác nhận thanh toán');
      const updated = await orderApi.getById(orderId);
      setOrder(updated);
    } catch (err: any) {
      Alert.alert('Lỗi', err.message || 'Xác nhận thanh toán thất bại');
    }
  };

  const handleUpdateTransporterStatus = async (status: string) => {
    setUpdatingTransporter(true);
    try {
      await transporterApi.updateOrderTransporterStatus(orderId, { status });
      const updated = await orderApi.getById(orderId);
      setOrder(updated);
      setTransporterStatus(status);
      setShowTransporterStatusPicker(false);
      Alert.alert('Thành công', 'Đã cập nhật trạng thái chành xe.');
    } catch (err: any) {
      Alert.alert('Lỗi', err.message || 'Cập nhật trạng thái chành xe thất bại.');
    } finally {
      setUpdatingTransporter(false);
    }
  };

  const copyOrderToCart = async (buyer: CustomerDTO | null) => {
    const customerId = buyer?.id;
    if (buyer) setSelectedCustomer(buyer);
    const errors: string[] = [];
    for (const item of order?.items ?? []) {
      try {
        const product = await productApi.getById(item.productId, agencyId ?? undefined, customerId);
        await addItem(product, item.quantity);
      } catch {
        errors.push(item.productName || `#${item.productId}`);
      }
    }
    return errors;
  };

  const openBuyerPicker = (action: 'reorder' | 'duplicate') => {
    setBuyerAction(action);
    const defaultBuyerId = order?.customerId ?? null;
    setPendingBuyerId(defaultBuyerId);
    if (agencyType === 'WHOLESALE' && agencyId) {
      setLoadingCustomers(true);
      customerApi.getCustomers(agencyId)
        .then(list => setCustomers(list))
        .catch(() => setCustomers([]))
        .finally(() => setLoadingCustomers(false));
      setShowBuyerPicker(true);
    } else {
      handleCopyAction(action, null);
    }
  };

  const handleCopyAction = async (action: 'reorder' | 'duplicate', buyer: CustomerDTO | null) => {
    if (!order) return;
    setCopying(true);
    try {
      if (action === 'reorder') {
        await orderApi.reorder(order.id);
      }
      const errors = await copyOrderToCart(buyer);
      const okCount = order.items.length - errors.length;
      setShowBuyerPicker(false);
      Alert.alert(
        action === 'reorder' ? 'Đặt lại thành công' : 'Nhân bản thành công',
        `Đã copy ${okCount}/${order.items.length} sản phẩm vào giỏ hàng.` +
          (action === 'reorder' ? ' Đơn hàng cũ đã được hủy.' : '') +
          (errors.length > 0 ? `\nKhông copy được: ${errors.join(', ')}` : ''),
        [
          {
            text: 'Xem giỏ hàng',
            onPress: () => navigation.navigate('MainTabs', { screen: 'Cart' }),
          },
          { text: 'Đóng' },
        ]
      );
      if (action === 'reorder') {
        const updated = await orderApi.getById(order.id).catch(() => null);
        if (updated) setOrder(updated);
      }
    } catch (err: any) {
      Alert.alert('Lỗi', err.message || 'Không thể copy đơn hàng vào giỏ hàng');
      setShowBuyerPicker(false);
    } finally {
      setCopying(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Không tìm thấy đơn hàng</Text>
      </View>
    );
  }

  const orderDate = order.orderDate
    ? new Date(order.orderDate).toLocaleString('vi-VN')
    : '';

  const status = order.status as OrderStatus;
  const totalItems = order.items?.reduce((s, i) => s + i.quantity, 0) || 0;
  const subtotal = order.totalAmount - order.deliveryFee + order.discountAmount;
  const adjustedSubtotal = order.items?.reduce(
    (s, i) => s + (i.adjustedPrice != null ? i.adjustedPrice : i.price) * i.quantity,
    0
  ) || 0;

  const canReorder = (() => {
    if (!order.orderDate) return false;
    const ageMs = Date.now() - new Date(order.orderDate).getTime();
    const within30 = ageMs >= 0 && ageMs <= 30 * 60 * 1000;
    const unprocessed = ['NEW', 'PENDING', 'PENDING_PAYMENT'].includes(order.status);
    return within30 && unprocessed;
  })();

  const selectedBuyer = customers.find(c => c.id === pendingBuyerId)
    || (pendingBuyerId != null ? { id: pendingBuyerId } as CustomerDTO : null);

  const transporterStatusCfg = order.transporter?.status
    ? TRANSPORTER_STATUS_CONFIG[order.transporter.status]
    : undefined;

  const canUpdateTransporterStatus =
    !!order.transporter &&
    order.transporter.status !== 'DELIVERED' &&
    order.transporter.status !== 'CANCELLED';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <Text style={styles.orderTitle}>ĐƠN HÀNG #{order.id}</Text>
          <StatusBadge status={status} />
        </View>
        <View style={styles.headerMeta}>
          <InfoRow icon="calendar-outline" label="Ngày đặt" value={orderDate} />
          <InfoRow icon="cube-outline" label="Loại" value={orderTypeLabel(order.orderType)} />
          <InfoRow icon="globe-outline" label="Nguồn" value={orderSourceLabel(order.orderSource)} />
          {order.desiredDeliveryDate && (
            <InfoRow
              icon="calendar-outline"
              label="Ngày muốn nhận hàng"
              value={new Date(order.desiredDeliveryDate).toLocaleString('vi-VN')}
            />
          )}
        </View>
      </View>

      {/* Customer Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Khách hàng</Text>
        <InfoRow icon="person-outline" label="Tên" value={order.customerName} />
        {order.agencyName && (
          <InfoRow icon="business-outline" label="Đại lý" value={order.agencyName} />
        )}
        <InfoRow icon="location-outline" label="Địa chỉ giao" value={order.shippingAddress} />
        {order.createdByName && (
          <InfoRow icon="person-circle-outline" label="Người tạo" value={order.createdByName} />
        )}
      </View>

      {/* Payment */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thanh toán</Text>
        <InfoRow icon="card-outline" label="Phương thức" value={order.paymentMethod} />
        <InfoRow icon="pricetag-outline" label="Mã giảm giá" value={order.promotionCode} />
        <InfoRow icon="calendar-outline" label="Kỳ hạn nợ điều chỉnh" value={order.debtTermDays != null ? `${order.debtTermDays} ngày` : null} />
        {order.pointsRedeemed != null && order.pointsRedeemed > 0 && (
          <InfoRow icon="gift-outline" label="Điểm sử dụng" value={String(order.pointsRedeemed)} />
        )}
      </View>

      {/* Transporter (Chành xe) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vận chuyển (Chành xe)</Text>
        {!order.transporter ? (
          <Text style={styles.transporterNoneText}>Không chọn chành xe cho đơn hàng này.</Text>
        ) : (
          <>
            <View style={styles.transporterTitleRow}>
              <Text style={styles.transporterName}>{order.transporter.transporterName}</Text>
              <View style={[styles.transporterStatusBadge, { backgroundColor: (transporterStatusCfg?.color || '#6B7280') + '20', borderColor: transporterStatusCfg?.color || '#6B7280' }]}>
                <Text style={[styles.transporterStatusText, { color: transporterStatusCfg?.color || '#6B7280' }]}>
                  {order.transporter.status ? (TRANSPORTER_STATUS_CONFIG[order.transporter.status]?.label ?? order.transporter.status) : 'Chưa cập nhật'}
                </Text>
              </View>
            </View>
            <InfoRow icon="call-outline" label="SĐT" value={order.transporter.transporterPhone} />
            <InfoRow icon="person-outline" label="Liên hệ" value={order.transporter.contactName ? `${order.transporter.contactName}${order.transporter.contactPhone ? ' - ' + order.transporter.contactPhone : ''}` : null} />
            <InfoRow icon="git-branch-outline" label="Tuyến" value={order.transporter.routeName} />
            {order.transporter.originProvinceName && (
              <InfoRow
                icon="location-outline"
                label="Lộ trình"
                value={`${order.transporter.originProvinceName}${order.transporter.originWardName ? ' - ' + order.transporter.originWardName : ''} → ${order.transporter.destProvinceName || ''}${order.transporter.destWardName ? ' - ' + order.transporter.destWardName : ''}`}
              />
            )}
            <InfoRow icon="car-outline" label="Biển số xe" value={order.transporter.plateNumber} />
            <InfoRow icon="person-circle-outline" label="Tài xế" value={order.transporter.driverName} />

            {canUpdateTransporterStatus && (
              <TouchableOpacity style={styles.transporterStatusUpdateBtn} onPress={() => setShowTransporterStatusPicker(true)} activeOpacity={0.85}>
                <Ionicons name="sync-outline" size={16} color={Colors.primary} />
                <Text style={styles.transporterStatusUpdateText}>Cập nhật trạng thái</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {/* Invoice Info */}
      {(order.invoiceName || order.invoiceTaxCode || order.invoiceAddress) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Xuất hóa đơn</Text>
          <InfoRow icon="document-text-outline" label="Tên công ty" value={order.invoiceName} />
          <InfoRow icon="receipt-outline" label="Mã số thuế" value={order.invoiceTaxCode} />
          <InfoRow icon="location-outline" label="Địa chỉ" value={order.invoiceAddress} />
        </View>
      )}

      {/* Items */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sản phẩm ({totalItems})</Text>
        {order.items?.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <View style={styles.itemImageWrapper}>
              {item.productImageUrl ? (
                <Image source={{ uri: resolveImageUrl(item.productImageUrl) }} style={styles.itemImage} />
              ) : (
                <Ionicons name="image-outline" size={20} color={Colors.textTertiary} />
              )}
            </View>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName} numberOfLines={2}>{item.productName}</Text>
              <Text style={styles.itemMeta}>
                {formatPrice(item.price)} x {item.quantity}
              </Text>
              {item.adjustedPrice != null && (
                <Text style={styles.itemAdjustedPrice}>
                  Giá điều chỉnh: {formatPrice(item.adjustedPrice)}
                </Text>
              )}
            </View>
            <Text style={styles.itemTotal}>
              {formatPrice(item.price * item.quantity)}
            </Text>
          </View>
        ))}
      </View>

      {/* Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tổng cộng</Text>
        <View style={styles.summaryLine}>
          <Text style={styles.summaryLabel}>Tạm tính</Text>
          <Text style={styles.summaryValue}>{formatPrice(subtotal)}</Text>
        </View>
        {order.discountAmount > 0 && (
          <View style={styles.summaryLine}>
            <Text style={[styles.summaryLabel, { color: '#0D9488' }]}>Giảm giá</Text>
            <Text style={[styles.summaryValue, { color: '#0D9488' }]}>-{formatPrice(order.discountAmount)}</Text>
          </View>
        )}
        <View style={styles.summaryLine}>
          <Text style={styles.summaryLabel}>Phí vận chuyển</Text>
          <Text style={styles.summaryValue}>{formatPrice(order.deliveryFee)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryLine}>
          <Text style={styles.grandLabel}>Tổng thanh toán</Text>
          <Text style={styles.grandValue}>{formatPrice(order.totalAmount)}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryLine}>
          <Text style={[styles.summaryLabel, { color: Colors.primary, fontWeight: FontWeight.semibold }]}>
            Tổng tiền điều chỉnh
          </Text>
          <Text style={[styles.summaryValue, { color: Colors.primary, fontWeight: FontWeight.bold }]}>
            {formatPrice(adjustedSubtotal)}
          </Text>
        </View>
      </View>

      {/* Actions */}
      {status === 'PENDING_PAYMENT' && (
        <TouchableOpacity style={styles.actionBtn} onPress={handleConfirmPayment} activeOpacity={0.9}>
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.white} />
          <Text style={styles.actionBtnText}>Xác nhận thanh toán</Text>
        </TouchableOpacity>
      )}

      {/* Nhân bản / Đặt lại */}
      {order.items && order.items.length > 0 && (
        <View style={styles.reorderSection}>
          <TouchableOpacity
            style={[styles.reorderBtn, styles.duplicateBtn]}
            onPress={() => openBuyerPicker('duplicate')}
            activeOpacity={0.85}
          >
            <Ionicons name="copy-outline" size={18} color={Colors.primary} />
            <Text style={styles.duplicateBtnText}>Nhân bản</Text>
          </TouchableOpacity>
          {canReorder && (
            <TouchableOpacity
              style={[styles.reorderBtn, styles.reorderBtnPrimary]}
              onPress={() => openBuyerPicker('reorder')}
              activeOpacity={0.85}
            >
              <Ionicons name="refresh-outline" size={18} color={Colors.white} />
              <Text style={styles.actionBtnText}>Đặt lại</Text>
            </TouchableOpacity>
          )}
          {!canReorder && (
            <Text style={styles.reorderHint}>
              Nút "Đặt lại" chỉ khả dụng trong 30 phút đầu và khi đơn hàng chưa được xử lý.
            </Text>
          )}
        </View>
      )}

      {/* Buyer picker modal */}
      <Modal visible={showBuyerPicker} transparent animationType="slide" onRequestClose={() => !copying && setShowBuyerPicker(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {buyerAction === 'reorder' ? 'Đặt lại — Chọn người mua' : 'Nhân bản — Chọn người mua'}
              </Text>
              <TouchableOpacity onPress={() => setShowBuyerPicker(false)} disabled={copying} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Mặc định là người mua trên đơn hàng này ({order?.customerName || `#${order?.customerId}`})
            </Text>

            {loadingCustomers ? (
              <ActivityIndicator size="large" color={Colors.primary} style={{ marginVertical: 24 }} />
            ) : customers.length === 0 ? (
              <Text style={styles.modalEmpty}>Không có người mua nào</Text>
            ) : (
              <FlatList
                data={customers}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => {
                  const isSelected = item.id === pendingBuyerId;
                  return (
                    <TouchableOpacity
                      style={[styles.customerItem, isSelected && styles.customerItemActive]}
                      onPress={() => setPendingBuyerId(item.id)}
                      disabled={copying}
                    >
                      <View style={styles.customerItemLeft}>
                        <Text style={styles.customerItemName}>
                          {item.organizationName || `KH-${item.id}`}
                        </Text>
                        {item.taxCode && <Text style={styles.customerItemSub}>MST: {item.taxCode}</Text>}
                      </View>
                      <View style={styles.customerItemRight}>
                        {isSelected ? (
                          <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
                        ) : (
                          <View style={styles.customerRadio} />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                }}
                contentContainerStyle={{ paddingBottom: 16 }}
              />
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancelBtn]}
                onPress={() => setShowBuyerPicker(false)}
                disabled={copying}
                activeOpacity={0.85}
              >
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalConfirmBtn]}
                onPress={() => handleCopyAction(buyerAction, selectedBuyer)}
                disabled={copying}
                activeOpacity={0.85}
              >
                {copying ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.modalConfirmText}>
                    {buyerAction === 'reorder' ? 'Hủy đơn cũ & copy' : 'Copy vào giỏ'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Transporter status picker modal */}
      <Modal
        visible={showTransporterStatusPicker}
        transparent
        animationType="slide"
        onRequestClose={() => !updatingTransporter && setShowTransporterStatusPicker(false)}
      >
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cập nhật trạng thái chành xe</Text>
              <TouchableOpacity onPress={() => setShowTransporterStatusPicker(false)} disabled={updatingTransporter} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.transporterStatusOptions}>
              {(Object.keys(TRANSPORTER_STATUS_CONFIG)).map((key) => {
                const cfg = TRANSPORTER_STATUS_CONFIG[key];
                const active = transporterStatus === key;
                return (
                  <TouchableOpacity
                    key={key}
                    style={[styles.transporterStatusOption, active && styles.transporterStatusOptionActive]}
                    onPress={() => handleUpdateTransporterStatus(key)}
                    disabled={updatingTransporter}
                    activeOpacity={0.85}
                  >
                    <View style={[styles.transporterStatusDot, { backgroundColor: cfg.color }]} />
                    <Text style={[styles.transporterStatusOptionLabel, active && styles.transporterStatusOptionLabelActive]}>
                      {cfg.label}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </View>

            {updatingTransporter && <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 12 }} />}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  headerCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 16,
    ...Shadow.sm,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  headerMeta: {},
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 16,
    ...Shadow.sm,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  infoIcon: {
    marginRight: 6,
    marginTop: 2,
  },
  infoLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginRight: 4,
    minWidth: 80,
  },
  infoValue: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
    flex: 1,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  itemImageWrapper: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.xs,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 10,
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  itemInfo: {
    flex: 1,
    marginRight: 8,
  },
  itemName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  itemMeta: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  itemAdjustedPrice: {
    fontSize: FontSize.xs,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
    marginTop: 2,
  },
  itemTotal: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 8,
  },
  grandLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  grandValue: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.extrabold,
    color: Colors.primary,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
    ...Shadow.md,
    shadowColor: Colors.primary,
  },
  actionBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  reorderSection: {
    marginTop: 4,
    gap: 10,
  },
  reorderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
  },
  duplicateBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  duplicateBtnText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  reorderBtnPrimary: {
    backgroundColor: Colors.primary,
    ...Shadow.md,
    shadowColor: Colors.primary,
  },
  reorderHint: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: 16,
    paddingBottom: 32,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  modalEmpty: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginVertical: 24,
  },
  customerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  customerItemActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  customerItemLeft: {
    flex: 1,
  },
  customerItemName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  customerItemSub: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  customerItemRight: {
    marginLeft: 8,
  },
  customerRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  modalBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: BorderRadius.md,
  },
  modalCancelBtn: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCancelText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  modalConfirmBtn: {
    backgroundColor: Colors.primary,
    ...Shadow.sm,
  },
  modalConfirmText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },

  // Transporter (Chành xe)
  transporterNoneText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
  transporterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  transporterName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  transporterStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  transporterStatusText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  transporterStatusUpdateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    marginTop: 10,
  },
  transporterStatusUpdateText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  transporterStatusOptions: {
    gap: 10,
    marginTop: 8,
  },
  transporterStatusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: 12,
    backgroundColor: Colors.background,
  },
  transporterStatusOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  transporterStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  transporterStatusOptionLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
    flex: 1,
  },
  transporterStatusOptionLabelActive: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
});
