import React, { useEffect, useState, useCallback } from 'react';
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
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderApi } from '../../api/order';
import { transporterApi } from '../../api/transporter';
import { productApi } from '../../api/product';
import { customerApi } from '../../api/customer';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { ReviewFormModal } from '../../components/ReviewFormModal';
import { OrderTrackingStepper } from '../../components/orders/OrderTrackingStepper';
import { DebtPaymentModal } from '../../components/debt/DebtPaymentModal';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';
import type { OrderDTO, OrderItemDTO, OrderStatus, CustomerDTO } from '../../types';
import { formatPrice, resolveImageUrl } from '../../utils';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  DRAFT: { label: 'Đơn nháp', color: '#6B7280', icon: 'document-text-outline' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', color: '#F59E0B', icon: 'time-outline' },
  PENDING_CONFIRMATION: { label: 'Chờ xác nhận (Nợ)', color: '#F97316', icon: 'wallet-outline' },
  CONFIRMED: { label: 'Đã xác nhận', color: '#10B981', icon: 'checkmark-circle-outline' },
  PACKING: { label: 'Đang soạn hàng', color: '#8B5CF6', icon: 'cube-outline' },
  DELIVERING: { label: 'Đang giao hàng', color: '#0EA5E9', icon: 'car-outline' },
  DELIVERED: { label: 'Đã giao hàng', color: '#059669', icon: 'shield-checkmark-outline' },
  COMPLETED: { label: 'Hoàn thành', color: '#10B981', icon: 'checkmark-done-circle-outline' },
  CANCELLED: { label: 'Đã hủy', color: '#EF4444', icon: 'close-circle-outline' },
  // Fallbacks
  NEW: { label: 'Mới', color: '#3B82F6', icon: 'document-outline' },
  PENDING: { label: 'Chờ xử lý', color: '#F59E0B', icon: 'time-outline' },
  PROCESSING: { label: 'Đang xử lý', color: '#8B5CF6', icon: 'sync-outline' },
  SHIPPING: { label: 'Đang giao', color: '#0EA5E9', icon: 'car-outline' },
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
  const rawOrderId =
    route?.params?.orderId ??
    route?.params?.id ??
    route?.params?.order?.id ??
    route?.params?.orderIdSnapshot ??
    (typeof route?.params === 'number' ? route.params : null);

  const initialOrder =
    route?.params?.order && typeof route.params.order === 'object' && route.params.order.id
      ? (route.params.order as OrderDTO)
      : null;

  const [order, setOrder] = useState<OrderDTO | null>(initialOrder);
  const [loading, setLoading] = useState<boolean>(!initialOrder);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const { addItem } = useCart();
  const { agencyId, agencyType, user } = useAuth();
  const { setSelectedCustomer } = useBuyer();
  const [showDebtPaymentModal, setShowDebtPaymentModal] = useState(false);

  // Buyer picker state (dùng chung cho Nhân bản & Đặt lại)
  const [showBuyerPicker, setShowBuyerPicker] = useState(false);
  const [buyerAction, setBuyerAction] = useState<'reorder' | 'duplicate'>('duplicate');
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [pendingBuyerId, setPendingBuyerId] = useState<number | null>(null);
  const [copying, setCopying] = useState(false);

  // Transporter status state
  const [transporterStatus, setTransporterStatus] = useState(initialOrder?.transporter?.status ?? '');
  const [showTransporterStatusPicker, setShowTransporterStatusPicker] = useState(false);
  const [updatingTransporter, setUpdatingTransporter] = useState(false);

  // Order item review modal state
  const [reviewItem, setReviewItem] = useState<OrderItemDTO | null>(null);

  const loadOrderDetail = useCallback(async () => {
    if (!order) {
      setLoading(true);
    }
    setErrorMessage(null);

    let targetId = rawOrderId ? Number(rawOrderId) : order?.id ?? null;

    // Fallback thông minh: nếu không có param id, tự động tải đơn hàng mới nhất của người dùng
    if (!targetId || isNaN(targetId)) {
      try {
        const myOrders = await orderApi.getMyOrders();
        if (myOrders && myOrders.length > 0) {
          targetId = myOrders[0].id;
        }
      } catch (e) {
        // bỏ qua để xử lý ở nhánh kiểm tra bên dưới
      }
    }

    if (!targetId || isNaN(targetId)) {
      if (!order) {
        setErrorMessage('Không tìm thấy mã đơn hàng. Vui lòng chọn đơn hàng từ danh sách.');
      }
      setLoading(false);
      return;
    }

    try {
      const data = await orderApi.getById(targetId);
      if (!data) throw new Error('Không tìm thấy dữ liệu đơn hàng');
      setOrder(data);
      setTransporterStatus(data.transporter?.status ?? '');
    } catch (err: any) {
      const msg = err?.message || 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
      if (!order) {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [rawOrderId, order]);

  useEffect(() => {
    loadOrderDetail();
  }, [loadOrderDetail]);

  const handleCancelOrder = () => {
    if (!order) return;
    Alert.alert(
      'Hủy đơn hàng',
      'Bạn có chắc chắn muốn hủy đơn hàng này? Thao tác này sẽ hủy việc giữ kho/hạn mức.',
      [
        { text: 'Đóng', style: 'cancel' },
        {
          text: 'Xác nhận hủy',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              await orderApi.cancelOrderByApp(order.id, 'Người mua hủy đơn trên App');
              Alert.alert('Thành công', 'Đơn hàng đã được hủy.');
              loadOrderDetail();
            } catch (err: any) {
              Alert.alert('Lỗi hủy đơn', err?.message || 'Không thể hủy đơn hàng vào lúc này.');
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirmPayment = async () => {
    if (!order?.id) return;
    try {
      await orderApi.confirmPayment(order.id);
      Alert.alert('Thành công', 'Đã xác nhận thanh toán');
      const updated = await orderApi.getById(order.id);
      setOrder(updated);
    } catch (err: any) {
      Alert.alert('Lỗi', err.message || 'Xác nhận thanh toán thất bại');
    }
  };

  const handleUpdateTransporterStatus = async (status: string) => {
    if (!order?.id) return;
    setUpdatingTransporter(true);
    try {
      await transporterApi.updateOrderTransporterStatus(order.id, { status });
      const updated = await orderApi.getById(order.id);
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

  if (errorMessage && !order) {
    return (
      <View style={styles.errorScreen}>
        <Ionicons name="alert-circle-outline" size={60} color="#EF4444" />
        <Text style={styles.errorTitle}>Không thể tải thông tin đơn hàng</Text>
        <Text style={styles.errorSubtitle}>{errorMessage}</Text>
        <View style={styles.errorBtnRow}>
          <TouchableOpacity style={styles.retryBtn} onPress={loadOrderDetail}>
            <Ionicons name="refresh-outline" size={18} color="#ffffff" />
            <Text style={styles.retryBtnText}>Thử lại</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.trackingErrorBtn}
            onPress={() => navigation.navigate('OrderTracking')}
          >
            <Ionicons name="list-outline" size={18} color={Colors.primary} />
            <Text style={styles.trackingErrorBtnText}>Đơn hàng</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backErrorBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backErrorBtnText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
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

  const canCancelOrReorder = (() => {
    const cancellableStatuses = ['DRAFT', 'PENDING_CONFIRMATION', 'PENDING_APPROVAL', 'CONFIRMED', 'NEW', 'PENDING', 'PENDING_PAYMENT'];
    if (!cancellableStatuses.includes(order.status)) return false;

    if (order.appCancellableUntil) {
      return Date.now() <= new Date(order.appCancellableUntil).getTime();
    }
    if (order.orderDate) {
      const ageMs = Date.now() - new Date(order.orderDate).getTime();
      return ageMs >= 0 && ageMs <= 30 * 60 * 1000;
    }
    return true;
  })();

  const remainingMins = (() => {
    let target = order.appCancellableUntil ? new Date(order.appCancellableUntil).getTime() : 0;
    if (!target && order.orderDate) {
      target = new Date(order.orderDate).getTime() + 30 * 60 * 1000;
    }
    if (!target) return 0;
    const diff = target - Date.now();
    return Math.max(0, Math.ceil(diff / 60000));
  })();

  const isPendingCredit = order.status === 'PENDING_CONFIRMATION' || order.status === 'PENDING_APPROVAL';

  const canReorder = canCancelOrReorder;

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
          <Text style={styles.orderTitle}>ĐƠN HÀNG #{order.orderCode || order.id}</Text>
          <StatusBadge status={status} />
        </View>
        <View style={styles.headerMeta}>
          <InfoRow icon="calendar-outline" label="Ngày đặt" value={orderDate} />
          <InfoRow icon="cube-outline" label="Loại" value={orderTypeLabel(order.orderType)} />
          <InfoRow icon="globe-outline" label="Nguồn" value={orderSourceLabel(order.orderSource)} />
          {order.desiredDeliveryDate ? (
            <InfoRow
              icon="calendar-outline"
              label="Ngày muốn nhận hàng"
              value={new Date(order.desiredDeliveryDate).toLocaleString('vi-VN')}
            />
          ) : null}
        </View>
      </View>

      {/* Tiến trình Stepper 5 bước */}
      <OrderTrackingStepper
        status={status}
        orderDate={order.orderDate}
        updatedDate={order.updatedDate}
        autoCancelAt={order.autoCancelAt}
        transporter={order.transporter}
        cancelReason={order.cancelReason}
      />

      {/* Cảnh báo nợ quá hạn / vượt hạn mức 2 giờ */}
      {Boolean(isPendingCredit) ? (
        <View style={styles.creditWarningCard}>
          <View style={styles.creditWarningHeader}>
            <Ionicons name="warning" size={20} color="#D97706" />
            <Text style={styles.creditWarningTitle}>Đơn hàng đang chờ giải tỏa công nợ</Text>
          </View>
          <Text style={styles.creditWarningReason}>
            Lý do giữ đơn: {order.blockingReasons || 'Vượt hạn mức khả dụng hoặc vướng nợ quá hạn'}
          </Text>
          {Boolean((order.currentOverLimitAmount && order.currentOverLimitAmount > 0) || (order.overLimitAmountSnapshot && order.overLimitAmountSnapshot > 0)) ? (
            <Text style={styles.creditWarningAmount}>
              Số tiền nợ cần thanh toán: {formatPrice(order.currentOverLimitAmount || order.overLimitAmountSnapshot || 0)}
            </Text>
          ) : null}
          <Text style={styles.creditWarningDeadline}>
            Hạn giữ đơn (2 giờ): {order.autoCancelAt ? new Date(order.autoCancelAt).toLocaleString('vi-VN') : 'Sau 2 giờ kể từ khi đặt'}
          </Text>

          {order.paymentNotified ? (
            <View style={styles.paymentNotifiedCard}>
              <Ionicons name="checkmark-circle" size={20} color="#2563EB" />
              <View style={{ flex: 1 }}>
                <Text style={styles.paymentNotifiedTitle}>
                  Đã báo chuyển khoản: {formatPrice(order.paymentNotifiedAmount || order.totalAmount)}
                </Text>
                <Text style={styles.paymentNotifiedSub}>
                  Kế toán đang kiểm tra giao dịch để giải tỏa đơn hàng.
                </Text>
              </View>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.payDebtBtn, order.paymentNotified && { backgroundColor: '#EFF6FF', borderColor: '#3B82F6' }]}
            onPress={() => setShowDebtPaymentModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="qr-code-outline" size={16} color={order.paymentNotified ? '#1D4ED8' : '#B45309'} />
            <Text style={[styles.payDebtBtnText, order.paymentNotified && { color: '#1D4ED8' }]}>
              {order.paymentNotified ? 'Quét lại VietQR / Thông tin chuyển khoản' : 'Xem chi tiết & Thanh toán giải tỏa đơn'}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={order.paymentNotified ? '#1D4ED8' : '#B45309'} />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Countdown 30 phút Hủy đơn / Đặt lại */}
      {Boolean(canCancelOrReorder && remainingMins > 0) ? (
        <View style={styles.countdownCard}>
          <Ionicons name="timer-outline" size={20} color="#047857" />
          <View style={{ flex: 1 }}>
            <Text style={styles.countdownTitle}>Còn {remainingMins} phút để Hủy hoặc Đặt lại đơn</Text>
            <Text style={styles.countdownSubtitle}>Đơn sẽ được khóa khi kho chuẩn bị đóng gói hàng.</Text>
          </View>
        </View>
      ) : null}

      {/* Customer Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thông tin người nhận & Người mua</Text>
        {Boolean(order.customerCode) ? (
          <InfoRow icon="id-card-outline" label="Mã NM" value={order.customerCode} />
        ) : null}
        <InfoRow icon="person-outline" label="Người mua" value={order.buyerName || order.customerName} />
        {Boolean(order.deliveryContactName) ? (
          <InfoRow icon="person-circle-outline" label="Người nhận" value={order.deliveryContactName} />
        ) : null}
        {Boolean(order.deliveryPhone) ? (
          <InfoRow icon="call-outline" label="SĐT người nhận" value={order.deliveryPhone} />
        ) : null}
        {Boolean(order.agencyName) ? (
          <InfoRow icon="business-outline" label="Đại lý phụ trách" value={order.agencyName} />
        ) : null}
        <InfoRow icon="location-outline" label="Địa chỉ giao" value={order.shippingAddress || order.buyerAddress} />
        {Boolean(order.deliveryNote) ? (
          <InfoRow icon="chatbox-ellipses-outline" label="Ghi chú giao hàng" value={order.deliveryNote} />
        ) : null}
        {Boolean(order.appNote) ? (
          <InfoRow icon="create-outline" label="Ghi chú người mua" value={order.appNote} />
        ) : null}
        {Boolean(order.createdByName) ? (
          <InfoRow icon="person-circle-outline" label="Người tạo" value={order.createdByName} />
        ) : null}
      </View>

      {/* Payment */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thanh toán</Text>
        <InfoRow icon="card-outline" label="Phương thức" value={order.paymentMethod} />
        <InfoRow icon="pricetag-outline" label="Mã giảm giá" value={order.promotionCode} />
        <InfoRow icon="calendar-outline" label="Kỳ hạn nợ điều chỉnh" value={order.debtTermDays != null ? `${order.debtTermDays} ngày` : null} />
        {Boolean(order.pointsRedeemed != null && order.pointsRedeemed > 0) ? (
          <InfoRow icon="gift-outline" label="Điểm sử dụng" value={String(order.pointsRedeemed)} />
        ) : null}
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
            {Boolean(order.transporter.originProvinceName) ? (
              <InfoRow
                icon="location-outline"
                label="Lộ trình"
                value={`${order.transporter.originProvinceName}${order.transporter.originWardName ? ' - ' + order.transporter.originWardName : ''} → ${order.transporter.destProvinceName || ''}${order.transporter.destWardName ? ' - ' + order.transporter.destWardName : ''}`}
              />
            ) : null}
            <InfoRow icon="car-outline" label="Biển số xe" value={order.transporter.plateNumber} />
            <InfoRow icon="person-circle-outline" label="Tài xế" value={order.transporter.driverName} />

            {Boolean(order.transporter.driverPhone) ? (
              <TouchableOpacity
                style={styles.callDriverBtn}
                onPress={() => Linking.openURL(`tel:${order.transporter?.driverPhone}`)}
                activeOpacity={0.85}
              >
                <Ionicons name="call" size={15} color="#ffffff" />
                <Text style={styles.callDriverBtnText}>Gọi tài xế ({order.transporter.driverPhone})</Text>
              </TouchableOpacity>
            ) : null}

            {Boolean(canUpdateTransporterStatus) ? (
              <TouchableOpacity style={styles.transporterStatusUpdateBtn} onPress={() => setShowTransporterStatusPicker(true)} activeOpacity={0.85}>
                <Ionicons name="sync-outline" size={16} color={Colors.primary} />
                <Text style={styles.transporterStatusUpdateText}>Cập nhật trạng thái</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>

      {/* Invoice Info */}
      {Boolean(order.invoiceName || order.invoiceTaxCode || order.invoiceAddress || order.invoiceEmail) ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Xuất hóa đơn</Text>
          <InfoRow icon="document-text-outline" label="Tên công ty" value={order.invoiceName} />
          <InfoRow icon="receipt-outline" label="Mã số thuế" value={order.invoiceTaxCode} />
          <InfoRow icon="mail-outline" label="Email nhận HĐ" value={order.invoiceEmail} />
          <InfoRow icon="location-outline" label="Địa chỉ" value={order.invoiceAddress} />
        </View>
      ) : null}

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
              {item.adjustedPrice != null ? (
                <Text style={styles.itemAdjustedPrice}>
                  Giá điều chỉnh: {formatPrice(item.adjustedPrice)}
                </Text>
              ) : null}
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Text style={styles.itemTotal}>
                {formatPrice(item.price * item.quantity)}
              </Text>
              {status === 'COMPLETED' ? (
                <TouchableOpacity
                  style={styles.reviewItemBtn}
                  onPress={() => setReviewItem(item)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="star-outline" size={13} color={Colors.primary} />
                  <Text style={styles.reviewItemBtnText}>Đánh giá</Text>
                </TouchableOpacity>
              ) : null}
            </View>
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
        {Boolean(order.discountAmount && order.discountAmount > 0) ? (
          <View style={styles.summaryLine}>
            <Text style={[styles.summaryLabel, { color: '#0D9488' }]}>Giảm giá</Text>
            <Text style={[styles.summaryValue, { color: '#0D9488' }]}>-{formatPrice(order.discountAmount)}</Text>
          </View>
        ) : null}
        <View style={styles.summaryLine}>
          <Text style={styles.summaryLabel}>Phí vận chuyển</Text>
          <Text style={styles.summaryValue}>{formatPrice(order.shippingFee ?? order.deliveryFee)}</Text>
        </View>
        {Boolean(typeof order.shippingRefundAmount === 'number' && order.shippingRefundAmount > 0) ? (
          <View style={styles.summaryLine}>
            <Text style={[styles.summaryLabel, { color: '#059669' }]}>Hỗ trợ hoàn phí ship</Text>
            <Text style={[styles.summaryValue, { color: '#059669', fontWeight: '700' }]}>
              -{formatPrice(order.shippingRefundAmount)}
            </Text>
          </View>
        ) : null}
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
      {status === 'PENDING_PAYMENT' ? (
        <TouchableOpacity style={styles.actionBtn} onPress={handleConfirmPayment} activeOpacity={0.9}>
          <Ionicons name="checkmark-circle-outline" size={20} color={Colors.white} />
          <Text style={styles.actionBtnText}>Xác nhận thanh toán</Text>
        </TouchableOpacity>
      ) : null}

      {/* Hủy đơn hàng trong 30 phút */}
      {Boolean(canCancelOrReorder) ? (
        <View style={styles.cancelSection}>
          <TouchableOpacity
            style={styles.cancelFullBtn}
            onPress={handleCancelOrder}
            disabled={cancelling}
            activeOpacity={0.85}
          >
            {cancelling ? (
              <ActivityIndicator size="small" color="#DC2626" />
            ) : (
              <>
                <Ionicons name="close-circle-outline" size={18} color="#DC2626" />
                <Text style={styles.cancelFullBtnText}>Hủy đơn hàng</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Nhân bản / Đặt lại */}
      {Boolean(order.items && order.items.length > 0) ? (
        <View style={styles.reorderSection}>
          <TouchableOpacity
            style={[styles.reorderBtn, styles.duplicateBtn]}
            onPress={() => openBuyerPicker('duplicate')}
            activeOpacity={0.85}
          >
            <Ionicons name="copy-outline" size={18} color={Colors.primary} />
            <Text style={styles.duplicateBtnText}>Nhân bản</Text>
          </TouchableOpacity>
          {canReorder ? (
            <TouchableOpacity
              style={[styles.reorderBtn, styles.reorderBtnPrimary]}
              onPress={() => openBuyerPicker('reorder')}
              activeOpacity={0.85}
            >
              <Ionicons name="refresh-outline" size={18} color={Colors.white} />
              <Text style={styles.actionBtnText}>Đặt lại</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.reorderHint}>
              Nút "Đặt lại" chỉ khả dụng trong 30 phút đầu và khi đơn hàng chưa được xử lý.
            </Text>
          )}
        </View>
      ) : null}

      {/* Buyer picker modal */}
      <Modal visible={showBuyerPicker} transparent animationType="slide" onRequestClose={() => { if (!copying) setShowBuyerPicker(false); }}>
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
                        {Boolean(item.taxCode) ? (
                          <Text style={styles.customerItemSub}>MST: {item.taxCode}</Text>
                        ) : null}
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
        onRequestClose={() => { if (!updatingTransporter) setShowTransporterStatusPicker(false); }}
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

      {reviewItem ? (
        <ReviewFormModal
          visible={!!reviewItem}
          onClose={() => setReviewItem(null)}
          productId={reviewItem.productId}
          productName={reviewItem.productName}
          productImageUrl={reviewItem.productImageUrl}
          orderId={order.id}
          onSubmitted={() => {
            setReviewItem(null);
          }}
        />
      ) : null}

      <DebtPaymentModal
        visible={showDebtPaymentModal}
        targetOrderId={order.id}
        targetOrderCode={order.orderCode}
        amount={
          order.currentOverLimitAmount && order.currentOverLimitAmount > 0
            ? order.currentOverLimitAmount
            : (order.overLimitAmountSnapshot && order.overLimitAmountSnapshot > 0
                ? order.overLimitAmountSnapshot
                : order.totalAmount)
        }
        agencyCode={user?.username}
        onClose={() => setShowDebtPaymentModal(false)}
        onPaymentReported={loadOrderDetail}
      />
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
  reviewItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: '#EFF6FF',
  },
  reviewItemBtnText: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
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
  errorScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F9FAFB',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 14,
    marginBottom: 6,
  },
  errorSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  errorBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  trackingErrorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  trackingErrorBtnText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  backErrorBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
  },
  backErrorBtnText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
  },
  creditWarningCard: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    gap: 6,
  },
  creditWarningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  creditWarningTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#92400E',
  },
  creditWarningReason: {
    fontSize: 13,
    color: '#B45309',
    lineHeight: 18,
  },
  creditWarningAmount: {
    fontSize: 13,
    color: '#B45309',
    fontWeight: '700',
  },
  creditWarningDeadline: {
    fontSize: 12,
    color: '#92400E',
    fontStyle: 'italic',
    marginTop: 2,
  },
  paymentNotifiedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  paymentNotifiedTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  paymentNotifiedSub: {
    fontSize: 11,
    color: '#3B82F6',
    marginTop: 2,
  },
  payDebtBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FDE68A',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  payDebtBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
  },
  countdownCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countdownTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#065F46',
  },
  countdownSubtitle: {
    fontSize: 12,
    color: '#047857',
    marginTop: 2,
  },
  callDriverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginTop: 8,
    gap: 8,
  },
  callDriverBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  cancelSection: {
    marginBottom: 16,
  },
  cancelFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#F87171',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
  },
  cancelFullBtnText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '700',
  },
});
