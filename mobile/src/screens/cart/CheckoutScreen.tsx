import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { orderApi } from '../../api/order';
import { agencyApi } from '../../api/agency';
import { creditApi } from '../../api/credit';
import { transporterApi } from '../../api/transporter';
import { promotionApi } from '../../api/promotion';
import { BuyerSelectorModal } from '../../components/BuyerSelectorModal';
import { TransporterPickerModal } from '../../components/TransporterPickerModal';
import { Colors, BorderRadius, Shadow, FontSize, FontWeight } from '../../theme';
import type {
  OrderRequest,
  CustomerDTO,
  TransporterDTO,
  TransporterRouteDTO,
  PromotionDTO,
} from '../../types';
import { resolveImageUrl, formatPrice } from '../../utils';

interface ShippingAddress {
  id: string;
  receiverName: string;
  receiverPhone: string;
  address: string;
  isDefault: boolean;
}

let addressCounter = 1;
const makeAddrId = () => `addr_${Date.now()}_${addressCounter++}`;

export function CheckoutScreen({ route, navigation }: any) {
  const {
    items: contextItems,
    clearCheckedItems,
    activeBuyerId,
    addItem,
  } = useCart();
  const { user, agencyId, agencyType, isStaff, canCreateOrder, userRole, storedAgencyId } = useAuth();
  const effectiveAgencyId = agencyId || storedAgencyId || user?.agencyId;
  const { selectedCustomer: contextCustomer, setSelectedCustomer: setGlobalBuyer } = useBuyer();

  // Khóa cố định người mua (Buyer Lock)
  const selectedCustomer: CustomerDTO | null = route?.params?.selectedBuyer ?? contextCustomer ?? null;
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);

  // Danh sách sản phẩm được chọn từ giỏ hàng (Selective Checkout)
  const items = useMemo(() => {
    if (route?.params?.selectedItemsOnly && Array.isArray(route.params.selectedItemsOnly)) {
      return route.params.selectedItemsOnly;
    }
    const checked = contextItems.filter((i) => i.selected);
    return checked.length > 0 ? checked : contextItems;
  }, [route?.params?.selectedItemsOnly, contextItems]);

  const totalItems = useMemo(() => {
    return items.reduce((s: number, i: any) => s + i.quantity, 0);
  }, [items]);

  const totalAmount = useMemo(() => {
    return items.reduce((s: number, i: any) => {
      const p = i.product.appliedPrice ?? i.product.price ?? 0;
      return s + p * i.quantity;
    }, 0);
  }, [items]);

  // Thông tin nhận hàng (Shipping)
  const [addresses, setAddresses] = useState<ShippingAddress[]>(() => {
    const id = makeAddrId();
    const receiverName =
      selectedCustomer?.receiverName ||
      selectedCustomer?.organizationName ||
      user?.displayName ||
      user?.username ||
      '';
    const receiverPhone = selectedCustomer?.receiverPhone || user?.phone || '';
    const address = selectedCustomer?.shippingAddress || user?.shippingAddress || '';
    return [
      {
        id,
        receiverName,
        receiverPhone,
        address,
        isDefault: true,
      },
    ];
  });

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    addresses.length > 0 ? addresses[0].id : ''
  );
  const [shippingAddress, setShippingAddress] = useState(
    selectedCustomer?.shippingAddress || user?.shippingAddress || ''
  );
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddress, setNewAddress] = useState<ShippingAddress>({
    id: '',
    receiverName: '',
    receiverPhone: '',
    address: '',
    isDefault: false,
  });
  const [deliveryNote, setDeliveryNote] = useState('');

  // Vận chuyển & Chành xe (Transporter)
  const [deliveryType, setDeliveryType] = useState<'TRANSPORTER' | 'STANDARD'>('TRANSPORTER');
  const [selectedTransporter, setSelectedTransporter] = useState<TransporterDTO | null>(null);
  const [selectedTransporterRoute, setSelectedTransporterRoute] = useState<TransporterRouteDTO | null>(null);
  const [showTransporterPicker, setShowTransporterPicker] = useState(false);

  // Tự động gợi ý chành xe quen thuộc nếu có
  useEffect(() => {
    if (selectedCustomer?.id) {
      transporterApi
        .getRecommendations(selectedCustomer.id)
        .then((recs) => {
          if (recs && recs.length > 0 && !selectedTransporter) {
            setSelectedTransporter(recs[0].transporter);
            if (recs[0].matchedRoute) {
              setSelectedTransporterRoute(recs[0].matchedRoute);
            }
          }
        })
        .catch(() => {});
    }
  }, [selectedCustomer?.id]);

  // Thông tin xuất hóa đơn (Invoice) — Mặc định theo khách hàng mua hàng
  const invoiceFor = 'customer';
  const invoiceName = selectedCustomer?.organizationName || selectedCustomer?.receiverName || '';
  const invoiceTaxCode = selectedCustomer?.taxCode || '';
  const invoiceAddress =
    selectedCustomer?.billingAddress ||
    selectedCustomer?.shippingAddress ||
    '';
  const [invoiceEmail, setInvoiceEmail] = useState<string>('');

  useEffect(() => {
    if (selectedCustomer?.email) {
      setInvoiceEmail(selectedCustomer.email);
    } else {
      setInvoiceEmail('');
    }
  }, [selectedCustomer?.id, selectedCustomer?.email]);

  // Phương thức thanh toán
  const [paymentMethod, setPaymentMethod] = useState<'Tiền mặt' | 'Chuyển khoản' | 'Thẻ tín dụng'>(
    'Tiền mặt'
  );

  // Khuyến mãi & Giảm giá (đặt ở cuối màn hình)
  const [couponCode, setCouponCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>('FREESHIP_AGENCY');
  const [promoDiscountAmount, setPromoDiscountAmount] = useState<number>(0);
  const [availablePromos, setAvailablePromos] = useState<PromotionDTO[]>([]);
  const [validatingPromo, setValidatingPromo] = useState(false);

  useEffect(() => {
    promotionApi
      .getForAgencyAndPlatform(agencyId ?? undefined)
      .then((data) => {
        const now = new Date();
        const activeList = (data || []).filter((p) => {
          const s = new Date(p.startDate);
          const e = new Date(p.endDate);
          return s <= now && e >= now;
        });
        setAvailablePromos(activeList);
      })
      .catch(() => setAvailablePromos([]));
  }, [agencyId]);

  const baseShippingFee = 45000;
  const isFreeShip = appliedPromo === 'FREESHIP_AGENCY' || appliedPromo?.toUpperCase().includes('FREESHIP');
  const shippingFee = isFreeShip ? 0 : baseShippingFee;
  const promoDiscount = isFreeShip ? baseShippingFee : promoDiscountAmount;
  const grandTotal = Math.max(0, totalAmount + shippingFee - (isFreeShip ? 0 : promoDiscountAmount));

  const handleApplyPromo = async (codeToApply?: string) => {
    const rawCode = (codeToApply || couponCode).trim().toUpperCase();
    if (!rawCode) {
      Alert.alert('Thông báo', 'Vui lòng nhập mã ưu đãi.');
      return;
    }

    if (rawCode === 'FREESHIP_AGENCY') {
      setAppliedPromo('FREESHIP_AGENCY');
      setPromoDiscountAmount(baseShippingFee);
      setCouponCode('');
      Alert.alert('Thành công', 'Áp dụng mã miễn phí vận chuyển!');
      return;
    }

    setValidatingPromo(true);
    try {
      const p = await promotionApi.validate(rawCode);
      if (p) {
        setAppliedPromo(p.code || null);
        let discount = 0;
        if (p.discountType === 'PERCENTAGE') {
          discount = Math.round((totalAmount * (p.discountValue ?? 0)) / 100);
          if (p.maxDiscount && discount > p.maxDiscount) {
            discount = p.maxDiscount;
          }
        } else {
          discount = p.discountValue ?? 0;
        }
        setPromoDiscountAmount(discount);
        setCouponCode('');
        Alert.alert('Thành công', `Áp dụng thành công mã "${p.code}"!`);
      } else {
        Alert.alert('Không hợp lệ', 'Mã giảm giá không chính xác hoặc đã hết hạn.');
      }
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể kiểm tra mã giảm giá.');
    } finally {
      setValidatingPromo(false);
    }
  };

  // Ngày giao hàng
  const [desiredDeliveryDate, setDesiredDeliveryDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMonthOffset, setPickerMonthOffset] = useState(0);

  // Điều chỉnh giá & Hạn mức nợ (WHOLESALE only)
  const [adjustPrices, setAdjustPrices] = useState<Record<number, string>>({});
  const [showPriceAdjust, setShowPriceAdjust] = useState(false);
  const [debtTermDays, setDebtTermDays] = useState('30');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (agencyId) {
      creditApi
        .getDetail(agencyId)
        .then((detail) => setDebtTermDays(String(detail.debtTermDays ?? 30)))
        .catch(() => setDebtTermDays('30'));
    }
  }, [agencyId]);

  // Calendar helpers
  const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const MONTH_NAMES = [
    'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
  ];

  const getMonthDays = (year: number, month: number) => {
    const days: (number | null)[] = [];
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monIndex = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    for (let i = 0; i < monIndex; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);
    return days;
  };

  const isDateDisabled = (day: number, month: number, year: number) => {
    const d = new Date(year, month, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return d < today;
  };

  const pickerYear = desiredDeliveryDate.getFullYear();
  const pickerMonth = desiredDeliveryDate.getMonth() + pickerMonthOffset;
  const calYear = new Date(pickerYear, pickerMonth).getFullYear();
  const calMonth = new Date(pickerYear, pickerMonth).getMonth();
  const calDays = getMonthDays(calYear, calMonth);
  const todayStr = new Date().toDateString();

  const handleSelectDate = (day: number) => {
    const selected = new Date(calYear, calMonth, day);
    selected.setHours(12, 0, 0, 0);
    setDesiredDeliveryDate(selected);
    setPickerMonthOffset(0);
    setShowDatePicker(false);
  };

  // Duplicate Order Action
  const handleDuplicateToBuyer = (targetBuyer: CustomerDTO | null) => {
    if (!items || items.length === 0) {
      Alert.alert('Giỏ hàng trống', 'Không có sản phẩm nào để nhân bản.');
      return;
    }
    items.forEach((item: any) => {
      addItem(item.product, item.quantity, targetBuyer);
    });

    const buyerName = targetBuyer
      ? targetBuyer.organizationName || targetBuyer.receiverName || `KH-${targetBuyer.id}`
      : 'Khách lẻ / Đơn tự mua';

    Alert.alert(
      'Nhân bản thành công',
      `Đã sao chép ${items.length} mặt hàng sang giỏ hàng của "${buyerName}".`,
      [
        {
          text: 'Tiếp tục đơn này',
          style: 'cancel',
        },
        {
          text: 'Đến giỏ hàng khách mới',
          onPress: () => {
            setGlobalBuyer(targetBuyer);
            navigation.navigate('MainTabs', { screen: 'Cart' });
          },
        },
      ]
    );
  };

  // Address Handlers
  const handleSelectAddress = (id: string) => {
    const addr = addresses.find((a) => a.id === id);
    if (addr) {
      setSelectedAddressId(id);
      setShippingAddress(addr.address);
    }
  };

  const handleAddAddress = () => {
    if (!newAddress.receiverName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên người nhận.');
      return;
    }
    if (!newAddress.receiverPhone.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập số điện thoại.');
      return;
    }
    if (!newAddress.address.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập địa chỉ.');
      return;
    }
    const id = makeAddrId();
    const addr: ShippingAddress = { ...newAddress, id };
    setAddresses((prev) => [...prev, addr]);
    setSelectedAddressId(id);
    setShippingAddress(addr.address);
    setNewAddress({ id: '', receiverName: '', receiverPhone: '', address: '', isDefault: false });
    setShowAddAddress(false);
  };

  const handleDeleteAddress = (id: string) => {
    if (addresses.length <= 1) {
      Alert.alert('Không thể xóa', 'Phải có ít nhất một địa chỉ nhận hàng.');
      return;
    }
    setAddresses((prev) => {
      const filtered = prev.filter((a) => a.id !== id);
      if (selectedAddressId === id && filtered.length > 0) {
        setSelectedAddressId(filtered[0].id);
        setShippingAddress(filtered[0].address);
      }
      return filtered;
    });
  };

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

  // Submit Order Handlers
  const handleConfirmOrder = () => {
    if (items.length === 0) {
      Alert.alert('Giỏ hàng trống', 'Vui lòng thêm sản phẩm vào giỏ hàng trước khi đặt hàng.');
      return;
    }
    const effectiveShippingAddr = selectedAddress?.address || shippingAddress;
    if (!effectiveShippingAddr.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập hoặc chọn địa chỉ nhận hàng.');
      return;
    }

    Alert.alert(
      'Xác nhận đặt hàng',
      `Tổng thanh toán: ${grandTotal.toLocaleString('vi-VN')}đ. Bạn có muốn gửi đơn hàng này không?`,
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đặt hàng', onPress: submitOrder },
      ]
    );
  };

  const submitOrder = async () => {
    if (isStaff && !canCreateOrder) {
      Alert.alert('Không có quyền', 'Tài khoản của bạn không có quyền tạo đơn hàng.');
      return;
    }

    const trimmedEmail = invoiceEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      Alert.alert('Email không hợp lệ', 'Vui lòng nhập đúng định dạng email nhận hóa đơn điện tử (VD: ketoan@congty.com).');
      return;
    }

    setLoading(true);
    try {
      const parsedDebtTerm = parseInt(debtTermDays, 10);
      const effectiveDebtTerm =
        Number.isNaN(parsedDebtTerm) || parsedDebtTerm < 0 ? undefined : parsedDebtTerm;

      const effectiveShippingAddr = selectedAddress?.address || shippingAddress;
      const effectiveReceiverName =
        selectedAddress?.receiverName ||
        selectedCustomer?.receiverName ||
        user?.displayName ||
        '';
      const effectiveReceiverPhone =
        selectedAddress?.receiverPhone ||
        selectedCustomer?.receiverPhone ||
        user?.phone ||
        '';

      const requestData: OrderRequest = {
        items: items.map((item: any) => ({
          productId: item.product.id,
          quantity: item.quantity,
          ...(adjustPrices[item.product.id]
            ? { adjustedPrice: parseFloat(adjustPrices[item.product.id]) }
            : {}),
        })),
        shippingAddress: effectiveShippingAddr,
        customerId: selectedCustomer?.id,
        promotionCode: appliedPromo || undefined,
        paymentMethod,
        orderType: 'DROPSHIP',
        deliveryFee: shippingFee,
        orderSource: 'App',
        invoiceName: invoiceName || undefined,
        invoiceTaxCode: invoiceTaxCode || undefined,
        invoiceAddress: invoiceAddress || undefined,
        invoiceEmail: trimmedEmail || undefined,
        buyerEmail: trimmedEmail || selectedCustomer?.email || undefined,
        desiredDeliveryDate: desiredDeliveryDate.toISOString(),
        deliveryType,
        deliveryContactName: effectiveReceiverName,
        deliveryPhone: effectiveReceiverPhone,
        deliveryNote: deliveryNote.trim() || undefined,
        transporterId: deliveryType === 'TRANSPORTER' ? selectedTransporter?.id : undefined,
        transporterRouteId: deliveryType === 'TRANSPORTER' ? selectedTransporterRoute?.id : undefined,
        agencyId: effectiveAgencyId ? Number(effectiveAgencyId) : undefined,
        ...(agencyType === 'WHOLESALE' && effectiveDebtTerm !== undefined
          ? { debtTermDays: effectiveDebtTerm }
          : {}),
      };

      let result: { message: string; orderId?: number };
      const isAgency =
        !!effectiveAgencyId ||
        !!agencyType ||
        user?.role === 'ROLE_AGENCY' ||
        user?.role === 'AGENCY' ||
        userRole === 'ROLE_AGENCY' ||
        userRole === 'AGENCY';
      if (isAgency) {
        result = await orderApi.createByAgency(requestData);
      } else {
        result = await orderApi.create(requestData);
      }

      setLoading(false);
      Alert.alert(
        'Đặt hàng thành công',
        'Cảm ơn bạn! Đơn hàng của bạn đã được ghi nhận vào hệ thống.',
        [
          {
            text: 'Xem đơn hàng',
            onPress: async () => {
              await clearCheckedItems(selectedCustomer?.id ?? activeBuyerId);
              const targetOrderId = result?.orderId || (result as any)?.id;
              if (targetOrderId) {
                navigation.replace('OrderDetail', { orderId: targetOrderId, id: targetOrderId });
              } else {
                navigation.replace('OrderTracking');
              }
            },
          },
          {
            text: 'Về trang chủ',
            onPress: async () => {
              await clearCheckedItems(selectedCustomer?.id ?? activeBuyerId);
              navigation.reset({
                index: 0,
                routes: [{ name: 'MainTabs' }],
              });
            },
          },
        ]
      );
    } catch (err: any) {
      setLoading(false);
      Alert.alert(
        'Lỗi đặt hàng',
        err.message || 'Có lỗi xảy ra trong quá trình đặt hàng. Vui lòng thử lại.'
      );
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Desc */}
        <View style={styles.headerInfo}>
          <Text style={styles.headerSubtitle}>
            Vui lòng kiểm tra lại thông tin trước khi hoàn tất đặt hàng.
          </Text>
        </View>

        {/* ═══ 1. Khối Khách Hàng & Thông Tin Xuất Hóa Đơn ═══ */}
        <View style={styles.buyerCard}>
          <View style={styles.buyerCardHeader}>
            <View style={styles.buyerTitleRow}>
              <Ionicons name="receipt-outline" size={22} color={Colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.buyerSectionTitle}>Khách hàng & Xuất hóa đơn</Text>
                <Text style={styles.buyerName} numberOfLines={2}>
                  {invoiceName ||
                    (selectedCustomer
                      ? selectedCustomer.organizationName ||
                        selectedCustomer.receiverName ||
                        `KH-${selectedCustomer.id}`
                      : 'Khách lẻ / Đơn tự mua')}
                </Text>
              </View>
              <View style={styles.buyerLockBadge}>
                <Ionicons name="lock-closed" size={12} color="#059669" />
                <Text style={styles.buyerLockText}>Mặc định</Text>
              </View>
            </View>
          </View>

          <View style={styles.buyerDetailsBox}>
            {selectedCustomer ? (
              <>
                <View style={styles.buyerInfoRow}>
                  <Ionicons name="barcode-outline" size={14} color="#6B7280" />
                  <Text style={styles.buyerDetailLabel}>Mã khách:</Text>
                  <Text style={styles.buyerDetailValue}>
                    {selectedCustomer.code || `KH-${selectedCustomer.id}`}
                  </Text>
                </View>
                <View style={styles.buyerInfoRow}>
                  <Ionicons name="card-outline" size={14} color="#6B7280" />
                  <Text style={styles.buyerDetailLabel}>Mã số thuế:</Text>
                  <Text style={[styles.buyerDetailValue, !invoiceTaxCode && { color: '#9CA3AF' }]}>
                    {invoiceTaxCode || 'Chưa đăng ký MST'}
                  </Text>
                </View>
                {selectedCustomer.receiverPhone ? (
                  <View style={styles.buyerInfoRow}>
                    <Ionicons name="call-outline" size={14} color="#6B7280" />
                    <Text style={styles.buyerDetailLabel}>SĐT liên hệ:</Text>
                    <Text style={styles.buyerDetailValue}>{selectedCustomer.receiverPhone}</Text>
                  </View>
                ) : null}
                <View style={styles.buyerInfoRow}>
                  <Ionicons name="location-outline" size={14} color="#6B7280" />
                  <Text style={styles.buyerDetailLabel}>Địa chỉ xuất HĐ:</Text>
                  <Text style={[styles.buyerDetailValue, !invoiceAddress && { color: '#9CA3AF' }]} numberOfLines={2}>
                    {invoiceAddress || 'Theo địa chỉ nhận hàng'}
                  </Text>
                </View>
              </>
            ) : null}

            {/* Ô nhập Email nhận Hóa đơn điện tử (E-Invoice) */}
            <View style={styles.invoiceEmailSection}>
              <View style={styles.invoiceEmailLabelRow}>
                <Ionicons name="mail-outline" size={14} color={Colors.primary} />
                <Text style={styles.invoiceEmailLabel}>Email nhận HĐ điện tử (E-Invoice):</Text>
              </View>
              <View style={styles.invoiceEmailInputWrapper}>
                <TextInput
                  style={styles.invoiceEmailInput}
                  value={invoiceEmail}
                  onChangeText={setInvoiceEmail}
                  placeholder="Nhập email nhận HĐĐT (VD: ketoan@congty.com)"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {invoiceEmail.length > 0 ? (
                  <TouchableOpacity
                    style={styles.invoiceEmailClearBtn}
                    onPress={() => setInvoiceEmail('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={16} color="#9CA3AF" />
                  </TouchableOpacity>
                ) : null}
              </View>
              <Text style={styles.invoiceEmailHint}>
                Hóa đơn GTGT điện tử (XML/PDF) sẽ được gửi tự động đến email này.
              </Text>
            </View>
          </View>

          {/* Nút nhân bản đơn hàng cho khách khác */}
          {agencyType !== 'RETAIL' && (
            <TouchableOpacity
              style={styles.duplicateOrderBtn}
              onPress={() => setShowDuplicateModal(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="copy-outline" size={16} color={Colors.primary} />
              <Text style={styles.duplicateOrderBtnText}>Nhân bản đơn hàng cho khách khác</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ═══ 2. Thông tin nhận hàng (Shipping) ═══ */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleWrapper}>
              <Ionicons name="location-outline" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Thông tin nhận hàng</Text>
            </View>
          </View>

          {/* Multi-address list */}
          {addresses.map((addr) => {
            const isActive = addr.id === selectedAddressId;
            return (
              <TouchableOpacity
                key={addr.id}
                style={[styles.addrCard, isActive && styles.addrCardActive]}
                onPress={() => handleSelectAddress(addr.id)}
                activeOpacity={0.85}
              >
                <View style={styles.addrCardLeft}>
                  <View style={[styles.addrRadio, isActive && styles.addrRadioActive]}>
                    {isActive ? <View style={styles.addrRadioInner} /> : null}
                  </View>
                </View>
                <View style={styles.addrCardContent}>
                  <Text style={styles.addrName}>{addr.receiverName}</Text>
                  <Text style={styles.addrPhone}>{addr.receiverPhone}</Text>
                  <Text style={styles.addrDetail}>{addr.address}</Text>
                </View>
                <TouchableOpacity
                  style={styles.addrDeleteBtn}
                  onPress={() => handleDeleteAddress(addr.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="trash-outline" size={16} color={Colors.textTertiary} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}

          {/* Add new address */}
          {!showAddAddress ? (
            <TouchableOpacity
              style={styles.addAddrBtn}
              onPress={() => setShowAddAddress(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
              <Text style={styles.addAddrBtnText}>Thêm địa chỉ nhận hàng</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.addAddrForm}>
              <TextInput
                style={styles.addressInput}
                placeholder="Tên người nhận"
                placeholderTextColor={Colors.textTertiary}
                value={newAddress.receiverName}
                onChangeText={(t) => setNewAddress((p) => ({ ...p, receiverName: t }))}
              />
              <View style={{ height: 8 }} />
              <TextInput
                style={styles.addressInput}
                placeholder="Số điện thoại"
                placeholderTextColor={Colors.textTertiary}
                value={newAddress.receiverPhone}
                onChangeText={(t) => setNewAddress((p) => ({ ...p, receiverPhone: t }))}
                keyboardType="phone-pad"
              />
              <View style={{ height: 8 }} />
              <TextInput
                style={styles.addressInput}
                multiline
                numberOfLines={2}
                placeholder="Địa chỉ chi tiết"
                placeholderTextColor={Colors.textTertiary}
                value={newAddress.address}
                onChangeText={(t) => setNewAddress((p) => ({ ...p, address: t }))}
              />
              <View style={styles.addAddrActions}>
                <TouchableOpacity
                  style={styles.addAddrSaveBtn}
                  onPress={handleAddAddress}
                  activeOpacity={0.85}
                >
                  <Text style={styles.addAddrSaveText}>Lưu</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.addAddrCancelBtn}
                  onPress={() => setShowAddAddress(false)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.addAddrCancelText}>Hủy</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Ghi chú giao hàng */}
          <View style={styles.deliveryNoteContainer}>
            <Text style={styles.deliveryNoteLabel}>Ghi chú giao hàng (nếu có):</Text>
            <TextInput
              style={styles.deliveryNoteInput}
              placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
              placeholderTextColor={Colors.textTertiary}
              value={deliveryNote}
              onChangeText={setDeliveryNote}
            />
          </View>
        </View>

        {/* ═══ 3. Vận chuyển & Chành xe (Transporter) ═══ */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleWrapper}>
              <Ionicons name="bus-outline" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Hình thức vận chuyển</Text>
            </View>
          </View>

          {/* Segmented Control */}
          <View style={styles.deliveryTypeToggleRow}>
            <TouchableOpacity
              style={[
                styles.deliveryTypeToggleBtn,
                deliveryType === 'TRANSPORTER' && styles.deliveryTypeToggleBtnActive,
              ]}
              onPress={() => setDeliveryType('TRANSPORTER')}
              activeOpacity={0.85}
            >
              <Ionicons
                name="bus-outline"
                size={16}
                color={deliveryType === 'TRANSPORTER' ? Colors.primary : Colors.textTertiary}
              />
              <Text
                style={[
                  styles.deliveryTypeToggleText,
                  deliveryType === 'TRANSPORTER' && styles.deliveryTypeToggleTextActive,
                ]}
              >
                Gửi Chành xe
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deliveryTypeToggleBtn,
                deliveryType === 'STANDARD' && styles.deliveryTypeToggleBtnActive,
              ]}
              onPress={() => setDeliveryType('STANDARD')}
              activeOpacity={0.85}
            >
              <Ionicons
                name="cube-outline"
                size={16}
                color={deliveryType === 'STANDARD' ? Colors.primary : Colors.textTertiary}
              />
              <Text
                style={[
                  styles.deliveryTypeToggleText,
                  deliveryType === 'STANDARD' && styles.deliveryTypeToggleTextActive,
                ]}
              >
                Giao tiêu chuẩn
              </Text>
            </TouchableOpacity>
          </View>

          {/* Chi tiết theo Delivery Type */}
          {deliveryType === 'TRANSPORTER' ? (
            <View style={{ marginTop: 12 }}>
              {selectedTransporter ? (
                <View style={styles.selectedTransporterCard}>
                  <View style={styles.transporterCardHeader}>
                    <View style={styles.transporterCardIcon}>
                      <Ionicons name="bus" size={20} color={Colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.transporterNameText}>{selectedTransporter.name}</Text>
                      <Text style={styles.transporterRouteText}>
                        Tuyến: {selectedTransporterRoute?.routeName || 'Tuyến mặc định'}
                      </Text>
                      {selectedTransporter.phone ? (
                        <Text style={styles.transporterPhoneText}>
                          SĐT: {selectedTransporter.phone}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.transporterActionRow}>
                    <TouchableOpacity
                      style={styles.changeTransporterBtn}
                      onPress={() => setShowTransporterPicker(true)}
                    >
                      <Ionicons name="swap-horizontal" size={14} color={Colors.primary} />
                      <Text style={styles.changeTransporterText}>Đổi chành xe</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.removeTransporterBtn}
                      onPress={() => {
                        setSelectedTransporter(null);
                        setSelectedTransporterRoute(null);
                      }}
                    >
                      <Text style={styles.removeTransporterText}>Bỏ chọn</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.emptyTransporterBox}
                  onPress={() => setShowTransporterPicker(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add-circle" size={28} color={Colors.primary} />
                  <Text style={styles.emptyTransporterTitle}>Chưa chọn chành xe vận chuyển</Text>
                  <Text style={styles.emptyTransporterSub}>
                    Bấm vào đây để chọn chành xe quen thuộc, tra cứu theo tuyến hoặc tạo mới
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.standardShippingNoteBox}>
              <Ionicons name="information-circle-outline" size={18} color="#0284C7" />
              <Text style={styles.standardShippingNoteText}>
                Hàng hóa sẽ được đóng gói và bàn giao cho đơn vị chuyển phát nhanh tiêu chuẩn (GHTK / Viettel Post / Ahamove).
              </Text>
            </View>
          )}
        </View>


        {/* ═══ 5. Phương thức thanh toán (Payment Method) ═══ */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleWrapper}>
              <Ionicons name="card-outline" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Phương thức thanh toán</Text>
            </View>
          </View>

          <View style={styles.paymentList}>
            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'Tiền mặt' && styles.paymentOptionActive,
              ]}
              onPress={() => setPaymentMethod('Tiền mặt')}
              activeOpacity={0.85}
            >
              <View style={styles.radioCircle}>
                {paymentMethod === 'Tiền mặt' ? <View style={styles.radioInnerCircle} /> : null}
              </View>
              <View style={styles.paymentIconWrapper}>
                <Ionicons
                  name="cash-outline"
                  size={18}
                  color={paymentMethod === 'Tiền mặt' ? Colors.white : Colors.textSecondary}
                />
              </View>
              <View style={styles.paymentTextWrapper}>
                <Text style={styles.paymentTitle}>Tiền mặt khi nhận hàng (COD)</Text>
                <Text style={styles.paymentDesc}>Thanh toán trực tiếp cho nhân viên giao hàng.</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'Chuyển khoản' && styles.paymentOptionActive,
              ]}
              onPress={() => setPaymentMethod('Chuyển khoản')}
              activeOpacity={0.85}
            >
              <View style={styles.radioCircle}>
                {paymentMethod === 'Chuyển khoản' ? <View style={styles.radioInnerCircle} /> : null}
              </View>
              <View style={styles.paymentIconWrapper}>
                <Ionicons
                  name="business-outline"
                  size={18}
                  color={paymentMethod === 'Chuyển khoản' ? Colors.white : Colors.textSecondary}
                />
              </View>
              <View style={styles.paymentTextWrapper}>
                <Text style={styles.paymentTitle}>Chuyển khoản ngân hàng</Text>
                <Text style={styles.paymentDesc}>Quét mã QR hoặc chuyển khoản ngân hàng 24/7.</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'Thẻ tín dụng' && styles.paymentOptionActive,
              ]}
              onPress={() => setPaymentMethod('Thẻ tín dụng')}
              activeOpacity={0.85}
            >
              <View style={styles.radioCircle}>
                {paymentMethod === 'Thẻ tín dụng' ? <View style={styles.radioInnerCircle} /> : null}
              </View>
              <View style={styles.paymentIconWrapper}>
                <Ionicons
                  name="card-outline"
                  size={18}
                  color={paymentMethod === 'Thẻ tín dụng' ? Colors.white : Colors.textSecondary}
                />
              </View>
              <View style={styles.paymentTextWrapper}>
                <Text style={styles.paymentTitle}>Thẻ Tín dụng / Ghi nợ</Text>
                <Text style={styles.paymentDesc}>Hỗ trợ các thẻ Visa, Mastercard, JCB.</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* ═══ 6. Ngày muốn nhận hàng ═══ */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleWrapper}>
              <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Ngày muốn nhận hàng</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.datePickerBtn}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} />
            <Text style={styles.datePickerText}>
              {desiredDeliveryDate.toLocaleDateString('vi-VN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          </TouchableOpacity>

          {/* Custom Date Picker Modal */}
          <Modal visible={showDatePicker} transparent animationType="slide">
            <View style={styles.datePickerOverlay}>
              <View style={styles.datePickerContainer}>
                <View style={styles.datePickerHeader}>
                  <TouchableOpacity
                    onPress={() => setPickerMonthOffset((p) => p - 1)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
                  </TouchableOpacity>
                  <Text style={styles.datePickerMonthTitle}>
                    {MONTH_NAMES[calMonth]} {calYear}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPickerMonthOffset((p) => p + 1)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="chevron-forward" size={22} color={Colors.textPrimary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.datePickerWeekRow}>
                  {DAY_LABELS.map((label) => (
                    <View key={label} style={styles.datePickerWeekCell}>
                      <Text style={styles.datePickerWeekLabel}>{label}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.datePickerGrid}>
                  {calDays.map((day, i) => (
                    <View key={i} style={styles.datePickerDayCell}>
                      {day !== null ? (
                        <TouchableOpacity
                          style={[
                            styles.datePickerDayBtn,
                            calYear === desiredDeliveryDate.getFullYear() &&
                              calMonth === desiredDeliveryDate.getMonth() &&
                              day === desiredDeliveryDate.getDate() &&
                              styles.datePickerDayBtnSelected,
                            isDateDisabled(day, calMonth, calYear) &&
                              styles.datePickerDayBtnDisabled,
                          ]}
                          onPress={() =>
                            !isDateDisabled(day, calMonth, calYear) && handleSelectDate(day)
                          }
                          disabled={isDateDisabled(day, calMonth, calYear)}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.datePickerDayText,
                              calYear === desiredDeliveryDate.getFullYear() &&
                                calMonth === desiredDeliveryDate.getMonth() &&
                                day === desiredDeliveryDate.getDate() &&
                                styles.datePickerDayTextSelected,
                              isDateDisabled(day, calMonth, calYear) &&
                                styles.datePickerDayTextDisabled,
                              new Date(calYear, calMonth, day).toDateString() === todayStr &&
                                !(
                                  calYear === desiredDeliveryDate.getFullYear() &&
                                  calMonth === desiredDeliveryDate.getMonth() &&
                                  day === desiredDeliveryDate.getDate()
                                ) &&
                                styles.datePickerDayTextToday,
                            ]}
                          >
                            {day}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ))}
                </View>

                <View style={styles.datePickerActions}>
                  <TouchableOpacity
                    style={styles.datePickerCancelBtn}
                    onPress={() => {
                      setShowDatePicker(false);
                      setPickerMonthOffset(0);
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.datePickerCancelText}>Hủy</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </View>

        {/* ═══ 8. Tóm tắt đơn hàng (Order Summary) ═══ */}
        <View style={styles.sectionCard}>
          <Text style={styles.summaryTitle}>Tóm tắt đơn hàng</Text>
          <View style={styles.divider} />

          <View style={styles.summaryItemsList}>
            {items.map((item: any) => (
              <View key={String(item.product.id)} style={styles.summaryItemRow}>
                <View style={styles.itemImageWrapper}>
                  {item.product.imageUrl ? (
                    <Image
                      source={{ uri: resolveImageUrl(item.product.imageUrl) }}
                      style={styles.itemImage}
                    />
                  ) : (
                    <Text style={styles.itemImageText}>
                      {item.product.name
                        ? item.product.name
                            .split(' ')
                            .slice(0, 2)
                            .map((n: string) => n[0])
                            .join('')
                            .toUpperCase()
                        : 'SP'}
                    </Text>
                  )}
                </View>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <Text style={styles.itemQty}>SL: {item.quantity}</Text>
                </View>
                <Text style={styles.itemPrice}>
                  {(
                    (item.product.appliedPrice && item.product.appliedPrice !== -1
                      ? item.product.appliedPrice
                      : item.product.basePrice && item.product.basePrice !== -1
                      ? item.product.basePrice
                      : 0) * item.quantity
                  ).toLocaleString('vi-VN')}
                  đ
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          <View style={styles.pricingLines}>
            <View style={styles.pricingLine}>
              <Text style={styles.pricingLabel}>Tạm tính ({totalItems} sản phẩm)</Text>
              <Text style={styles.pricingValue}>{totalAmount.toLocaleString('vi-VN')}đ</Text>
            </View>
            <View style={styles.pricingLine}>
              <Text style={styles.pricingLabel}>Phí vận chuyển</Text>
              <Text style={styles.pricingValue}>{baseShippingFee.toLocaleString('vi-VN')}đ</Text>
            </View>
            {promoDiscount > 0 && (
              <View style={styles.pricingLine}>
                <Text style={[styles.pricingLabel, { color: '#0D9488' }]}>
                  Giảm giá mã ưu đãi {appliedPromo ? `(${appliedPromo})` : ''}
                </Text>
                <Text style={[styles.pricingValue, { color: '#0D9488', fontWeight: '700' }]}>
                  -{promoDiscount.toLocaleString('vi-VN')}đ
                </Text>
              </View>
            )}
          </View>

          <View style={styles.grandDivider} />

          <View style={styles.grandTotalLine}>
            <Text style={styles.grandTotalLabel}>Tổng thanh toán</Text>
            <Text style={styles.grandTotalValue}>{grandTotal.toLocaleString('vi-VN')}đ</Text>
          </View>
          <Text style={styles.taxNote}>(Đã bao gồm thuế GTGT)</Text>
        </View>

        {/* ═══ 8. Mã khuyến mãi (Chọn ở cuối màn hình trên Điều chỉnh giá bán hoặc kỳ hạn nợ) ═══ */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleWrapper}>
              <Ionicons name="pricetag-outline" size={18} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Mã khuyến mãi</Text>
            </View>
            {appliedPromo ? (
              <View style={styles.appliedPromoBadge}>
                <Ionicons name="checkmark-circle" size={13} color="#0D9488" />
                <Text style={styles.appliedPromoBadgeText}>Đã áp dụng</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.couponRow}>
            <TextInput
              style={styles.couponInput}
              placeholder="Nhập mã ưu đãi..."
              placeholderTextColor={Colors.textTertiary}
              value={couponCode}
              onChangeText={setCouponCode}
              autoCapitalize="characters"
            />
            <TouchableOpacity
              style={styles.couponApplyBtn}
              onPress={() => handleApplyPromo()}
              disabled={validatingPromo}
              activeOpacity={0.8}
            >
              {validatingPromo ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.couponApplyText}>Áp dụng</Text>
              )}
            </TouchableOpacity>
          </View>

          {appliedPromo ? (
            <View style={styles.appliedPromoContainer}>
              <View style={styles.appliedPromoChip}>
                <Ionicons name="pricetag" size={13} color="#0D9488" />
                <Text style={styles.appliedPromoText}>{appliedPromo}</Text>
                <TouchableOpacity
                  onPress={() => {
                    setAppliedPromo(null);
                    setPromoDiscountAmount(0);
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close-circle" size={16} color="#0D9488" />
                </TouchableOpacity>
              </View>
              {promoDiscount > 0 ? (
                <Text style={styles.appliedPromoDiscountText}>
                  Tiết kiệm: -{promoDiscount.toLocaleString('vi-VN')}đ
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Quick pick vouchers if available */}
          {availablePromos.length > 0 ? (
            <View style={styles.quickPromosContainer}>
              <Text style={styles.quickPromosTitle}>Voucher khả dụng:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickPromosScroll}
              >
                {availablePromos.map((p) => {
                  const isCurrent = appliedPromo === p.code;
                  return (
                    <TouchableOpacity
                      key={String(p.id)}
                      style={[styles.quickPromoChip, isCurrent && styles.quickPromoChipActive]}
                      onPress={() => handleApplyPromo(p.code)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={isCurrent ? 'checkmark-circle' : 'ticket-outline'}
                        size={13}
                        color={isCurrent ? '#ffffff' : Colors.primary}
                      />
                      <Text
                        style={[
                          styles.quickPromoChipText,
                          isCurrent && styles.quickPromoChipTextActive,
                        ]}
                      >
                        {p.code}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}
        </View>

        {/* Price adjustment button — WHOLESALE only */}
        {agencyType === 'WHOLESALE' && (
          <TouchableOpacity
            style={styles.priceAdjustBtn}
            onPress={() => setShowPriceAdjust(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="pricetags-outline" size={18} color={Colors.primary} />
            <Text style={styles.priceAdjustBtnText}>Điều chỉnh giá bán hoặc kỳ hạn nợ</Text>
          </TouchableOpacity>
        )}

        {/* Submit CTA Button */}
        <TouchableOpacity
          style={styles.confirmOrderBtn}
          onPress={handleConfirmOrder}
          disabled={loading}
          activeOpacity={0.9}
        >
          {loading ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <>
              <Text style={styles.confirmOrderText}>Xác nhận đặt hàng</Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color={Colors.white}
                style={styles.confirmOrderArrow}
              />
            </>
          )}
        </TouchableOpacity>

        {/* Security Lock footer */}
        <View style={styles.securityFooter}>
          <Ionicons name="lock-closed-outline" size={14} color={Colors.textTertiary} />
          <Text style={styles.securityText}>Thanh toán bảo mật & an toàn</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Buyer Selector Modal for Duplicate Order */}
      <BuyerSelectorModal
        visible={showDuplicateModal}
        onClose={() => setShowDuplicateModal(false)}
        onSelected={(buyer) => {
          setShowDuplicateModal(false);
          handleDuplicateToBuyer(buyer);
        }}
        title="Nhân bản đơn hàng cho khách khác"
        subtitle="Chọn người mua để sao chép toàn bộ sản phẩm của đơn này sang giỏ hàng của họ"
      />

      {/* Transporter Picker Modal */}
      <TransporterPickerModal
        visible={showTransporterPicker}
        onClose={() => setShowTransporterPicker(false)}
        customerId={selectedCustomer?.id}
        deliveryAddress={shippingAddress}
        selectedTransporter={selectedTransporter}
        selectedRoute={selectedTransporterRoute}
        onSelect={(transporter, route) => {
          setSelectedTransporter(transporter);
          setSelectedTransporterRoute(route || null);
        }}
      />

      {/* Price adjustment modal */}
      <Modal visible={showPriceAdjust} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalContainer, { maxHeight: '70%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Điều chỉnh giá bán hoặc kỳ hạn nợ</Text>
              <TouchableOpacity onPress={() => setShowPriceAdjust(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={items}
              keyExtractor={(item) => String(item.product.id)}
              contentContainerStyle={styles.priceAdjustList}
              renderItem={({ item }) => {
                const currentPrice =
                  item.product.appliedPrice && item.product.appliedPrice !== -1
                    ? item.product.appliedPrice
                    : item.product.basePrice && item.product.basePrice !== -1
                    ? item.product.basePrice
                    : 0;
                return (
                  <View style={styles.priceAdjustItem}>
                    <View style={styles.priceAdjustItemLeft}>
                      <Text style={styles.priceAdjustItemName} numberOfLines={1}>
                        {item.product.name}
                      </Text>
                      <Text style={styles.priceAdjustItemCurrent}>
                        Giá hiện tại: {currentPrice.toLocaleString('vi-VN')}đ
                      </Text>
                    </View>
                    <View style={styles.priceAdjustItemRight}>
                      <TextInput
                        style={styles.priceAdjustInput}
                        placeholder={currentPrice.toLocaleString('vi-VN')}
                        placeholderTextColor={Colors.textTertiary}
                        keyboardType="numeric"
                        value={adjustPrices[item.product.id] ?? ''}
                        onChangeText={(text) =>
                          setAdjustPrices((prev) => ({
                            ...prev,
                            [item.product.id]: text,
                          }))
                        }
                      />
                      <Text style={styles.priceAdjustUnit}>đ</Text>
                    </View>
                  </View>
                );
              }}
            />

            <View style={styles.priceAdjustDebtTerm}>
              <Text style={styles.priceAdjustDebtTermLabel}>Kỳ hạn nợ (ngày)</Text>
              <TextInput
                style={styles.priceAdjustDebtTermInput}
                keyboardType="numeric"
                value={debtTermDays}
                onChangeText={setDebtTermDays}
                placeholder="30"
                placeholderTextColor={Colors.textTertiary}
              />
            </View>

            <View style={styles.priceAdjustActions}>
              <TouchableOpacity
                style={styles.priceAdjustCancelBtn}
                onPress={() => {
                  setAdjustPrices({});
                  setShowPriceAdjust(false);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.priceAdjustCancelText}>Hủy bỏ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.priceAdjustApplyBtn}
                onPress={() => setShowPriceAdjust(false)}
                activeOpacity={0.85}
              >
                <Text style={styles.priceAdjustApplyText}>Áp dụng</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  headerInfo: {
    marginBottom: 16,
  },
  headerSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  // 1. Khối Người Mua (Buyer Lock)
  buyerCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    padding: 16,
    marginBottom: 16,
    ...Shadow.sm,
  },
  buyerCardHeader: {
    marginBottom: 8,
  },
  buyerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  buyerSectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  buyerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E3A8A',
    marginTop: 2,
  },
  buyerLockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  buyerLockText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  buyerDetailsBox: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: BorderRadius.md,
    padding: 10,
    marginTop: 6,
    gap: 4,
  },
  buyerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  buyerDetailLabel: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  buyerDetailValue: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '600',
  },
  duplicateOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    marginTop: 12,
  },
  duplicateOrderBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Generic Card
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 16,
    ...Shadow.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  actionBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  editActionRow: {
    flexDirection: 'row',
    gap: 12,
  },

  // Delivery Type Toggle (Chành xe vs Tiêu chuẩn)
  deliveryTypeToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  deliveryTypeToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
  },
  deliveryTypeToggleBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
  },
  deliveryTypeToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textTertiary,
  },
  deliveryTypeToggleTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },

  // Selected Transporter Card
  selectedTransporterCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: BorderRadius.md,
    padding: 12,
  },
  transporterCardHeader: {
    flexDirection: 'row',
    gap: 10,
  },
  transporterCardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transporterNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  transporterRouteText: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
    marginTop: 2,
  },
  transporterPhoneText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  transporterActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  changeTransporterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
  },
  changeTransporterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  removeTransporterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  removeTransporterText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },

  // Empty Transporter Box
  emptyTransporterBox: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: BorderRadius.md,
    backgroundColor: '#F0F9FF',
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  emptyTransporterTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  emptyTransporterSub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16,
  },
  standardShippingNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0F9FF',
    borderRadius: BorderRadius.md,
    padding: 12,
    marginTop: 12,
  },
  standardShippingNoteText: {
    fontSize: 12,
    color: '#0369A1',
    flex: 1,
    lineHeight: 18,
  },

  // Multi-address
  addrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: 12,
    marginBottom: 8,
    backgroundColor: Colors.surface,
  },
  addrCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F0F4FA',
  },
  addrCardLeft: {
    marginRight: 10,
  },
  addrRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addrRadioActive: {
    borderColor: Colors.primary,
  },
  addrRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  addrCardContent: {
    flex: 1,
  },
  addrName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  addrPhone: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginVertical: 1,
  },
  addrDetail: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    lineHeight: 16,
  },
  addrDeleteBtn: {
    padding: 4,
  },
  addAddrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    borderStyle: 'dashed',
    marginTop: 4,
  },
  addAddrBtnText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  addAddrForm: {
    marginTop: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
  },
  addAddrActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  addAddrSaveBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  addAddrSaveText: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.sm,
  },
  addAddrCancelBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
  },
  addAddrCancelText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  deliveryNoteContainer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  deliveryNoteLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  deliveryNoteInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },

  // Invoice
  invoiceToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  invoiceToggleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: 10,
    backgroundColor: Colors.surface,
  },
  invoiceToggleActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F0F4FA',
  },
  invoiceToggleText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textTertiary,
  },
  invoiceToggleTextActive: {
    color: Colors.primary,
  },
  editAddressContainer: {
    marginTop: 4,
  },
  addressInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
    padding: 10,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    textAlignVertical: 'top',
  },
  addressCardList: {
    gap: 12,
  },
  addressCardActive: {
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.md,
    backgroundColor: '#F0F4FA',
    padding: 14,
    position: 'relative',
  },
  checkIconWrapper: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  addressTag: {
    fontSize: FontSize.xs - 1,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  addressName: {
    fontSize: FontSize.md - 1,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  addressPhone: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  addressDetail: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 16,
  },

  // Payment Method
  paymentList: {
    gap: 10,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: 12,
    backgroundColor: Colors.surface,
  },
  paymentOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F0F4FA',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  radioInnerCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  paymentIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  paymentTextWrapper: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  paymentDesc: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },

  // Promo Coupon
  couponRow: {
    flexDirection: 'row',
    gap: 8,
  },
  couponInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  couponApplyBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  couponApplyText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  appliedPromoContainer: {
    marginTop: 10,
  },
  appliedPromoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  appliedPromoText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: '#0D9488',
  },

  // Date picker
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: 12,
    backgroundColor: Colors.background,
  },
  datePickerText: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  datePickerContainer: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: 20,
    ...Shadow.lg,
  },
  datePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  datePickerMonthTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  datePickerWeekRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  datePickerWeekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  datePickerWeekLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textTertiary,
  },
  datePickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  datePickerDayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePickerDayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePickerDayBtnSelected: {
    backgroundColor: Colors.primary,
  },
  datePickerDayBtnDisabled: {
    opacity: 0.3,
  },
  datePickerDayText: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontWeight: FontWeight.medium,
  },
  datePickerDayTextSelected: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
  datePickerDayTextDisabled: {
    color: Colors.textTertiary,
  },
  datePickerDayTextToday: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  datePickerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  datePickerCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  datePickerCancelText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },

  // Summary
  summaryTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  summaryItemsList: {
    gap: 10,
  },
  summaryItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemImageWrapper: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  itemImageText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textTertiary,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  itemQty: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  pricingLines: {
    gap: 8,
  },
  pricingLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pricingLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  pricingValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  grandDivider: {
    height: 1.5,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  grandTotalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandTotalLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  grandTotalValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  taxNote: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 4,
    textAlign: 'right',
  },

  // Price adjustment
  priceAdjustBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    padding: 14,
    marginBottom: 16,
  },
  priceAdjustBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  priceAdjustList: {
    paddingHorizontal: 16,
  },
  priceAdjustDebtTerm: {
    paddingHorizontal: 16,
    paddingTop: 14,
    marginBottom: 4,
  },
  priceAdjustDebtTermLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  priceAdjustDebtTermInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },
  priceAdjustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  priceAdjustItemLeft: {
    flex: 1,
    marginRight: 12,
  },
  priceAdjustItemName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  priceAdjustItemCurrent: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  priceAdjustItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priceAdjustInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
    minWidth: 100,
    textAlign: 'right',
  },
  priceAdjustUnit: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
  },
  priceAdjustActions: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  priceAdjustCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  priceAdjustCancelText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  priceAdjustApplyBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  priceAdjustApplyText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },

  // CTA & Footer
  confirmOrderBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    ...Shadow.md,
  },
  confirmOrderText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  confirmOrderArrow: {
    marginLeft: 4,
  },
  securityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
  },
  securityText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },

  // Generic modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },

  // Invoice customer-locked card styles
  invoiceCustomerBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  invoiceCustomerBadgeText: {
    fontSize: 11,
    color: '#0369A1',
    fontWeight: FontWeight.bold,
  },
  invoiceCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: BorderRadius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  invoiceNameText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    flex: 1,
  },
  invoiceDetailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
    gap: 6,
  },
  invoiceLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    width: 100,
  },
  invoiceValue: {
    fontSize: FontSize.xs,
    color: Colors.textPrimary,
    flex: 1,
    fontWeight: FontWeight.semibold,
  },
  invoiceNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  invoiceNoteText: {
    fontSize: 11,
    color: '#64748B',
    flex: 1,
    fontStyle: 'italic',
  },
  invoiceEmailSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  invoiceEmailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  invoiceEmailLabel: {
    fontSize: FontSize.xs,
    color: Colors.textPrimary,
    fontWeight: FontWeight.bold,
  },
  invoiceEmailInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
  },
  invoiceEmailInput: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    paddingVertical: 2,
  },
  invoiceEmailClearBtn: {
    padding: 4,
  },
  invoiceEmailHint: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
    fontStyle: 'italic',
  },

  // Applied Promo & Quick Promo styles
  appliedPromoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  appliedPromoBadgeText: {
    fontSize: 11,
    color: '#0D9488',
    fontWeight: FontWeight.bold,
  },
  appliedPromoDiscountText: {
    fontSize: 12,
    color: '#0D9488',
    fontWeight: FontWeight.bold,
    marginTop: 4,
  },
  quickPromosContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quickPromosTitle: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 6,
    fontWeight: FontWeight.medium,
  },
  quickPromosScroll: {
    gap: 8,
  },
  quickPromoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.md,
  },
  quickPromoChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  quickPromoChipText: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  quickPromoChipTextActive: {
    color: '#ffffff',
  },
});
