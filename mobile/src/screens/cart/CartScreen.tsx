import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  TextInput,
  Image,
  LayoutAnimation,
  UIManager,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeScreen } from '../../components/SafeScreen';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { CartItemRow } from '../../components/CartItemRow';
import { BuyerSelectorModal } from '../../components/BuyerSelectorModal';
import { Colors, BorderRadius, Shadow, Spacing, FontSize, FontWeight } from '../../theme';
import { CompactCreditBar } from '../../components/CompactCreditBar';
import { creditApi } from '../../api/credit';
import { useAuth } from '../../context/AuthContext';
import type { BuyerCart, CustomerDTO } from '../../types';
import { formatPrice, resolveImageUrl } from '../../utils';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental &&
  typeof UIManager.setLayoutAnimationEnabledExperimental === 'function'
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const BOTTOM_BUFFER = 100;

export function CartScreen({ navigation }: any) {
  const {
    cartsByBuyer,
    activeBuyerCart,
    activeBuyerId,
    toggleSelectItem,
    selectAllItems,
    updateQuantity,
    clearBuyerCart,
    totalAmount,
    totalItems,
    totalActiveSelectedCount,
    totalAllCartsCount,
    totalAllItemsCount,
  } = useCart();

  const { selectedCustomer, setSelectedCustomer } = useBuyer();
  const { agencyId, storedAgencyId, userRole, agencyType } = useAuth();
  const effectiveAgencyId = agencyId || storedAgencyId;
  const isRetail = agencyType === 'RETAIL';

  const [couponCode, setCouponCode] = useState('');
  const [hmkd, setHmkd] = useState<number | null>(null);
  const [showCompactBar, setShowCompactBar] = useState(true);
  const [isAtBottom, setIsAtBottom] = useState(false);
  const [showBuyerModal, setShowBuyerModal] = useState(false);
  const [hubSearchQuery, setHubSearchQuery] = useState('');

  // Mode: 'hub' (Danh sách giỏ hàng) hoặc 'detail' (Chi tiết giỏ của người mua hiện tại)
  const [explicitViewMode, setExplicitViewMode] = useState<'hub' | 'detail' | null>(null);

  const scrollViewHeight = useRef(0);
  const contentHeight = useRef(0);

  // Danh sách các giỏ hàng đang có sản phẩm (>0)
  const nonZeroCarts = useMemo(() => {
    if (isRetail) {
      const selfCart = cartsByBuyer.buyer_self;
      return selfCart && selfCart.items && selfCart.items.length > 0 ? [selfCart] : [];
    }
    return Object.values(cartsByBuyer).filter(
      cart => cart.items && cart.items.length > 0
    );
  }, [cartsByBuyer, isRetail]);

  // Quyết định chế độ hiển thị tự động
  const effectiveViewMode = useMemo(() => {
    if (isRetail) return 'detail';
    if (explicitViewMode) return explicitViewMode;
    // Nếu có từ 2 giỏ trở lên -> hiển thị Cart Hub để đại lý quản lý
    if (nonZeroCarts.length >= 2) return 'hub';
    // Ngược lại hiển thị thẳng giỏ chi tiết
    return 'detail';
  }, [isRetail, explicitViewMode, nonZeroCarts.length]);

  useEffect(() => {
    if (!effectiveAgencyId) return;
    creditApi
      .getHmkd(effectiveAgencyId)
      .then(res => setHmkd(res.hmkd))
      .catch(() => {});
  }, [effectiveAgencyId]);

  // Items của giỏ active hiện tại
  const currentItems = activeBuyerCart?.items ?? [];
  const selectedItems = useMemo(() => {
    return currentItems.filter(i => i.selected);
  }, [currentItems]);

  const allSelected = currentItems.length > 0 && currentItems.every(i => i.selected);

  // Tính toán tiền dựa trên các sản phẩm ĐÃ ĐƯỢC CHỌN
  const discountRate = 0.05;
  const vatRate = 0.08;
  const discount = Math.round(totalAmount * discountRate);
  const shipping = totalAmount >= 10000000 || totalAmount === 0 ? 0 : 35000;
  const subtotalAfterDiscount = Math.max(0, totalAmount - discount);
  const vat = Math.round(subtotalAfterDiscount * vatRate);
  const grandTotal = totalAmount > 0 ? subtotalAfterDiscount + vat + shipping : 0;

  const handleCheckout = () => {
    if (selectedItems.length === 0) {
      Alert.alert(
        'Chưa chọn sản phẩm',
        'Vui lòng tích chọn ít nhất 1 sản phẩm để xác nhận đơn hàng'
      );
      return;
    }
    navigation.navigate('Checkout', {
      selectedBuyer: selectedCustomer,
      selectedItemsOnly: selectedItems,
    });
  };

  const handleApplyCoupon = () => {
    if (couponCode.trim()) {
      Alert.alert('Mã ưu đãi', `Mã "${couponCode}" đang được kiểm tra...`);
    }
  };

  const handleToggleSelectAll = () => {
    selectAllItems(!allSelected);
  };

  const handleSelectBuyerForCart = (buyerId: number | null) => {
    if (buyerId === null) {
      setSelectedCustomer(null);
    } else {
      setSelectedCustomer({
        id: buyerId,
        organizationName: activeBuyerCart?.buyerName || `Khách hàng #${buyerId}`,
        code: activeBuyerCart?.buyerCode,
        taxCode: activeBuyerCart?.buyerTaxCode,
        receiverPhone: activeBuyerCart?.buyerPhone,
        shippingAddress: activeBuyerCart?.buyerAddress,
      } as CustomerDTO);
    }
    setExplicitViewMode('detail');
  };

  const handleDeleteBuyerCart = (cart: BuyerCart) => {
    Alert.alert(
      'Xóa giỏ hàng',
      `Bạn có chắc chắn muốn xóa toàn bộ giỏ hàng của "${cart.buyerName}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa giỏ',
          style: 'destructive',
          onPress: () => clearBuyerCart(cart.buyerId),
        },
      ]
    );
  };

  const handleScroll = (e: any) => {
    const y = e.nativeEvent.contentOffset.y;
    const scrollH = scrollViewHeight.current;
    const contentH = contentHeight.current;
    if (contentH <= scrollH) return;

    const nearBottom = y + scrollH >= contentH - BOTTOM_BUFFER;
    if (nearBottom && !isAtBottom) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsAtBottom(true);
      setShowCompactBar(false);
    } else if (!nearBottom && isAtBottom) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsAtBottom(false);
      setShowCompactBar(true);
    }
  };

  // ───── 1. EMPTY CART STATE (Khi không có bất kỳ giỏ nào có hàng) ─────
  if (nonZeroCarts.length === 0) {
    return (
      <SafeScreen style={styles.container} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>
        <View style={styles.cartHeader}>
          <Text style={styles.cartHeaderTitle}>Quản lý giỏ hàng</Text>
          <Text style={styles.cartHeaderCount}>0 giỏ hàng</Text>
        </View>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrapper}>
            <Ionicons name="cart-outline" size={64} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Chưa có giỏ hàng nào</Text>
          <Text style={styles.emptySubtitle}>
            Chọn người mua và thêm sản phẩm vào giỏ hàng để bắt đầu tạo đơn
          </Text>
          <TouchableOpacity
            style={styles.emptyShopBtn}
            onPress={() => navigation.navigate('CategoryList')}
            activeOpacity={0.85}
          >
            <Text style={styles.emptyShopBtnText}>🛍  Mua sắm ngay</Text>
          </TouchableOpacity>
        </View>

        <BuyerSelectorModal
          visible={showBuyerModal}
          onClose={() => setShowBuyerModal(false)}
        />
      </SafeScreen>
    );
  }

  // ───── 2. CART HUB MODE (Danh sách các giỏ hàng theo người mua) ─────
  if (effectiveViewMode === 'hub') {
    const filteredCarts = nonZeroCarts.filter(c => {
      if (!hubSearchQuery.trim()) return true;
      const q = hubSearchQuery.toLowerCase().trim();
      return (
        c.buyerName.toLowerCase().includes(q) ||
        (c.buyerCode && c.buyerCode.toLowerCase().includes(q)) ||
        (c.buyerTaxCode && c.buyerTaxCode.toLowerCase().includes(q))
      );
    });

    return (
      <SafeScreen style={styles.screen} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>
        {/* Hub Header */}
        <View style={styles.cartHeader}>
          <View>
            <Text style={styles.cartHeaderTitle}>Quản lý giỏ hàng</Text>
            <Text style={styles.cartHeaderCount}>
              Đang có {nonZeroCarts.length} giỏ hàng của các người mua
            </Text>
          </View>
          <TouchableOpacity
            style={styles.newCartHeaderBtn}
            onPress={() => setShowBuyerModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add-outline" size={16} color="#ffffff" />
            <Text style={styles.newCartHeaderBtnText}>Đổi khách</Text>
          </TouchableOpacity>
        </View>

        {/* Hub Search Box */}
        <View style={styles.hubSearchContainer}>
          <View style={styles.hubSearchWrapper}>
            <Ionicons name="search-outline" size={18} color={Colors.textTertiary} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.hubSearchInput}
              placeholder="Tìm theo tên người mua, mã, MST..."
              placeholderTextColor={Colors.textTertiary}
              value={hubSearchQuery}
              onChangeText={setHubSearchQuery}
              clearButtonMode="while-editing"
            />
            {Boolean(hubSearchQuery.length > 0) ? (
              <TouchableOpacity onPress={() => setHubSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* List of Buyer Carts */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
          showsVerticalScrollIndicator={false}
        >
          {filteredCarts.map(cart => {
            const isCurrentlySelected =
              (selectedCustomer === null && cart.buyerId === null) ||
              (selectedCustomer && selectedCustomer.id === cart.buyerId);

            const cartItemCount = cart.items.reduce((s, i) => s + i.quantity, 0);
            const cartTotal = cart.items.reduce((s, i) => {
              const p = i.product.appliedPrice ?? i.product.price ?? 0;
              return s + p * i.quantity;
            }, 0);

            const previews = cart.items.slice(0, 3);
            const remainingCount = cart.items.length - previews.length;

            return (
              <View key={String(cart.buyerId ?? 'self')} style={styles.cartHubCard}>
                {/* Top card: Buyer Info */}
                <View style={styles.hubCardHeader}>
                  <View style={styles.hubCardHeaderLeft}>
                    <View style={[styles.hubAvatar, isCurrentlySelected && styles.hubAvatarActive]}>
                      <Text style={styles.hubAvatarText}>
                        {cart.buyerName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.hubTitleRow}>
                        <Text style={styles.hubBuyerName} numberOfLines={1}>
                          {cart.buyerName}
                        </Text>
                        {isCurrentlySelected ? (
                          <View style={styles.activePill}>
                            <Text style={styles.activePillText}>Đang chọn</Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={styles.hubMetaRow}>
                        {Boolean(cart.buyerCode) ? (
                          <Text style={styles.hubMetaText}>Mã: {cart.buyerCode}</Text>
                        ) : null}
                        {Boolean(cart.buyerTaxCode) ? (
                          <Text style={styles.hubMetaText}>• MST: {cart.buyerTaxCode}</Text>
                        ) : null}
                        {Boolean(cart.buyerPhone) ? (
                          <Text style={styles.hubMetaText}>• SĐT: {cart.buyerPhone}</Text>
                        ) : null}
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.hubDeleteBtn}
                    onPress={() => handleDeleteBuyerCart(cart)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>

                {/* Middle card: Thumbnails preview */}
                <View style={styles.hubPreviewRow}>
                  {previews.map((item, idx) => (
                    <View key={idx} style={styles.hubPreviewBox}>
                      <Image
                        source={{ uri: resolveImageUrl(item.product.imageUrl) || 'https://via.placeholder.com/60' }}
                        style={styles.hubPreviewImg}
                      />
                      <View style={styles.hubQtyBadge}>
                        <Text style={styles.hubQtyBadgeText}>x{item.quantity}</Text>
                      </View>
                    </View>
                  ))}
                  {remainingCount > 0 ? (
                    <View style={styles.hubMoreBox}>
                      <Text style={styles.hubMoreText}>+{remainingCount}</Text>
                      <Text style={styles.hubMoreSub}>món</Text>
                    </View>
                  ) : null}
                </View>

                {/* Bottom card: Stats & Actions */}
                <View style={styles.hubCardFooter}>
                  <View>
                    <Text style={styles.hubFooterLabel}>Tổng ({cartItemCount} sản phẩm):</Text>
                    <Text style={styles.hubFooterTotal}>{formatPrice(cartTotal)}</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.hubOpenBtn}
                    onPress={() => handleSelectBuyerForCart(cart.buyerId)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.hubOpenBtnText}>Vào giỏ hàng</Text>
                    <Ionicons name="chevron-forward" size={16} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>

        <BuyerSelectorModal
          visible={showBuyerModal}
          onClose={() => setShowBuyerModal(false)}
        />
      </SafeScreen>
    );
  }

  // ───── 3. DETAIL VIEW (Chi tiết giỏ của người mua đang chọn với Checkbox) ─────
  return (
    <SafeScreen style={styles.screen} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>
      {/* Detail Header */}
      <View style={styles.cartHeader}>
        <View style={styles.detailHeaderTitleBlock}>
          {nonZeroCarts.length >= 2 ? (
            <TouchableOpacity
              style={styles.backToHubBtn}
              onPress={() => setExplicitViewMode('hub')}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={20} color="#ffffff" />
              <Text style={styles.backToHubText}>Tất cả giỏ ({nonZeroCarts.length})</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.cartHeaderTitle}>Giỏ hàng</Text>
          )}
          <Text style={styles.cartHeaderCount}>
            {currentItems.length} mặt hàng ({totalItems} cái)
          </Text>
        </View>

        {agencyType === 'WHOLESALE' && (
          <TouchableOpacity
            style={styles.switchBuyerBtn}
            onPress={() => setShowBuyerModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="swap-horizontal" size={16} color="#ffffff" />
            <Text style={styles.switchBuyerBtnText}>Đổi khách</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Buyer Info Strip - Chỉ hiển thị cho đại lý sỉ quản lý nhiều người mua */}
      {agencyType === 'WHOLESALE' && (
        <View style={styles.buyerStrip}>
          <View style={styles.buyerStripLeft}>
            <Ionicons name="person-circle-outline" size={22} color={Colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.buyerStripName} numberOfLines={1}>
                {activeBuyerCart?.buyerName || 'Khách lẻ / Đơn tự mua'}
              </Text>
              {Boolean(activeBuyerCart?.buyerTaxCode || activeBuyerCart?.buyerPhone) ? (
                <Text style={styles.buyerStripMeta}>
                  {[activeBuyerCart?.buyerTaxCode && `MST: ${activeBuyerCart.buyerTaxCode}`, activeBuyerCart?.buyerPhone]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      )}

      {/* CompactCreditBar — fixed above ScrollView, hidden when at bottom */}
      {hmkd !== null && showCompactBar && (
        <View style={styles.compactBarOuter}>
          <CompactCreditBar cartValue={grandTotal} hmkd={hmkd} />
        </View>
      )}

      {/* Select All Checkbox Header */}
      {currentItems.length > 0 ? (
        <View style={styles.selectAllHeader}>
          <TouchableOpacity
            style={styles.selectAllRow}
            onPress={handleToggleSelectAll}
            activeOpacity={0.7}
          >
            <Ionicons
              name={allSelected ? 'checkbox' : 'square-outline'}
              size={22}
              color={allSelected ? Colors.primary : '#9CA3AF'}
            />
            <Text style={styles.selectAllText}>
              Chọn tất cả ({selectedItems.length}/{currentItems.length} mặt hàng)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => clearBuyerCart(activeBuyerId)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.clearCartText}>Xóa giỏ này</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onContentSizeChange={(w, h) => { contentHeight.current = h; }}
        onLayout={(e) => { scrollViewHeight.current = e.nativeEvent.layout.height; }}
      >
        {currentItems.length === 0 ? (
          <View style={styles.detailEmptyBox}>
            <Ionicons name="cart-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.detailEmptyTitle}>Giỏ hàng của người mua này đang trống</Text>
            <TouchableOpacity
              style={styles.emptyShopBtn}
              onPress={() => navigation.navigate('CategoryList')}
            >
              <Text style={styles.emptyShopBtnText}>Chọn sản phẩm</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.itemsCard}>
            {currentItems.map(item => (
              <CartItemRow
                key={String(item.product.id)}
                item={item}
                onUpdateQuantity={updateQuantity}
                onToggleSelect={toggleSelectItem}
                showCheckbox={true}
              />
            ))}
          </View>
        )}

        {/* Bento Grid */}
        <View style={styles.bentoGrid}>
          <View style={styles.warrantyCard}>
            <View style={styles.warrantyContent}>
              <Text style={styles.warrantyTitle}>Gói bảo hành vàng</Text>
              <Text style={styles.warrantyDesc}>
                Thêm bảo hành 2 năm cho tất cả thiết bị chỉ với 499.000đ
              </Text>
              <TouchableOpacity style={styles.warrantyBtn} activeOpacity={0.85}>
                <Text style={styles.warrantyBtnText}>Thêm ngay</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.warrantyBgIcon}>🛡</Text>
          </View>

          <View style={styles.shippingCard}>
            <View style={styles.shippingHeader}>
              <Text style={styles.shippingIcon}>🚚</Text>
              <Text style={styles.shippingBadge}>MIỄN PHÍ</Text>
            </View>
            <Text style={styles.shippingTitle}>Vận chuyển hỏa tốc</Text>
            <Text style={styles.shippingDesc}>Dành cho đơn hàng trên 10 triệu</Text>
          </View>
        </View>

        {/* Order Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Tóm tắt đơn hàng (Đã chọn)</Text>
          <View style={styles.summaryDivider} />

          <View style={styles.summaryRows}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tiền hàng đã chọn ({selectedItems.length} món)</Text>
              <Text style={styles.summaryValue}>{formatPrice(totalAmount)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Giảm giá đại lý (5%)</Text>
              <Text style={[styles.summaryValue, styles.discountValue]}>
                -{formatPrice(discount)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Phí vận chuyển</Text>
              <Text style={styles.summaryValue}>
                {shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Thuế VAT (8%)</Text>
              <Text style={styles.summaryValue}>{formatPrice(vat)}</Text>
            </View>
          </View>

          <View style={styles.grandTotalDivider} />
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Tổng thanh toán</Text>
            <Text style={styles.grandTotalValue}>{formatPrice(grandTotal)}</Text>
          </View>
          <Text style={styles.taxNote}>
            {selectedItems.length < currentItems.length
              ? `* Chỉ thanh toán ${selectedItems.length} sản phẩm được chọn; các sản phẩm còn lại vẫn được lưu trong giỏ.`
              : 'Đã bao gồm các loại thuế và phí'}
          </Text>

          {/* Coupon Input */}
          <View style={styles.couponWrapper}>
            <TextInput
              style={styles.couponInput}
              placeholder="Nhập mã ưu đãi..."
              placeholderTextColor={Colors.textTertiary}
              value={couponCode}
              onChangeText={setCouponCode}
            />
            <TouchableOpacity style={styles.couponBtn} onPress={handleApplyCoupon}>
              <Text style={styles.couponBtnText}>Áp dụng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar for Selective Checkout */}
      <View style={styles.stickyBottomBar}>
        <View style={styles.bottomBarLeft}>
          <Text style={styles.bottomBarCount}>Đã chọn: {totalActiveSelectedCount} sp</Text>
          <Text style={styles.bottomBarTotal}>{formatPrice(grandTotal)}</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.checkoutBtn,
            selectedItems.length === 0 && styles.checkoutBtnDisabled,
          ]}
          onPress={handleCheckout}
          disabled={selectedItems.length === 0}
          activeOpacity={0.85}
        >
          <Text style={styles.checkoutBtnText}>
            Xác nhận đơn hàng ({selectedItems.length})
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {agencyType === 'WHOLESALE' && (
        <BuyerSelectorModal
          visible={showBuyerModal}
          onClose={() => setShowBuyerModal(false)}
        />
      )}
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  screen: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  cartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cartHeaderTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: '#ffffff',
  },
  cartHeaderCount: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  newCartHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  newCartHeaderBtnText: {
    fontSize: 12,
    fontWeight: FontWeight.semibold,
    color: '#ffffff',
  },
  hubSearchContainer: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  hubSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  hubSearchInput: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    padding: 0,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  // Hub Card Styles
  cartHubCard: {
    backgroundColor: '#ffffff',
    borderRadius: BorderRadius.lg,
    padding: 14,
    marginBottom: 12,
    ...Shadow.sm,
  },
  hubCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  hubCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  hubAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubAvatarActive: {
    backgroundColor: '#DCFCE7',
  },
  hubAvatarText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  hubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hubBuyerName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  activePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activePillText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: '#166534',
  },
  hubMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
  },
  hubMetaText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  hubDeleteBtn: {
    padding: 4,
  },
  hubPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F3F4F6',
  },
  hubPreviewBox: {
    width: 54,
    height: 54,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#F9FAFB',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  hubPreviewImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  hubQtyBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderTopLeftRadius: 4,
  },
  hubQtyBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
  hubMoreBox: {
    width: 54,
    height: 54,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubMoreText: {
    fontSize: 13,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  hubMoreSub: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  hubCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  hubFooterLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  hubFooterTotal: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  hubOpenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    gap: 4,
  },
  hubOpenBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: FontWeight.bold,
  },
  // Detail Header & Buyer Strip
  detailHeaderTitleBlock: {
    flex: 1,
  },
  backToHubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backToHubText: {
    color: '#ffffff',
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  switchBuyerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  switchBuyerBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: FontWeight.semibold,
  },
  buyerStrip: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#DBEAFE',
  },
  buyerStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  buyerStripName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  buyerStripMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  compactBarOuter: {
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: '#ffffff',
  },
  selectAllHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  selectAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectAllText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  clearCartText: {
    fontSize: FontSize.xs,
    color: '#EF4444',
    fontWeight: FontWeight.semibold,
  },
  itemsCard: {
    backgroundColor: '#ffffff',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    marginBottom: 16,
    ...Shadow.sm,
  },
  detailEmptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: BorderRadius.lg,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 8,
  },
  detailEmptyTitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  // Promo Bento Grid
  bentoGrid: {
    gap: 12,
    marginBottom: 16,
  },
  warrantyCard: {
    backgroundColor: '#1E293B',
    borderRadius: BorderRadius.lg,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
  },
  warrantyContent: {
    flex: 1,
    zIndex: 1,
  },
  warrantyTitle: {
    color: '#ffffff',
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    marginBottom: 4,
  },
  warrantyDesc: {
    color: '#94A3B8',
    fontSize: FontSize.xs,
    lineHeight: 16,
    marginBottom: 12,
  },
  warrantyBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
  },
  warrantyBtnText: {
    color: '#ffffff',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  warrantyBgIcon: {
    fontSize: 48,
    opacity: 0.15,
    marginLeft: 8,
  },
  shippingCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: BorderRadius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  shippingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  shippingIcon: {
    fontSize: 22,
  },
  shippingBadge: {
    backgroundColor: '#F59E0B',
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  shippingTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: '#92400E',
    marginBottom: 2,
  },
  shippingDesc: {
    fontSize: FontSize.xs,
    color: '#B45309',
  },
  // Order Summary Card
  summaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: BorderRadius.lg,
    padding: 16,
    ...Shadow.sm,
  },
  summaryTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  summaryRows: {
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  discountValue: {
    color: '#059669',
  },
  grandTotalDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  grandTotalRow: {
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
    fontSize: 11,
    color: Colors.textTertiary,
    marginTop: 4,
    marginBottom: 12,
  },
  couponWrapper: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  couponInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: FontSize.sm,
  },
  couponBtn: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  couponBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  // Sticky Bottom Bar
  stickyBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadow.lg,
  },
  bottomBarLeft: {
    flex: 1,
  },
  bottomBarCount: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  bottomBarTotal: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    gap: 6,
  },
  checkoutBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  checkoutBtnText: {
    color: '#ffffff',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  emptyIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyShopBtn: {
    marginTop: 12,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
  },
  emptyShopBtnText: {
    color: '#ffffff',
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
});
