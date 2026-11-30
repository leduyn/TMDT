import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Alert,
  Image, TextInput, Dimensions, Platform
} from 'react-native';
import { SafeScreen } from '../../components/SafeScreen';
import { NeumorphicButton } from '../../components/NeumorphicButton';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useNotifications } from '../../context/NotificationContext';
import { dashboardApi } from '../../api/notification';
import { productApi } from '../../api/product';
import { promotionApi } from '../../api/promotion';
import { bannerApi, type BannerRuntimeDTO } from '../../api/banner';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';
import type { ProductDTO, DashboardDTO, PromotionDTO } from '../../types';
import { resolveImageUrl, formatPrice } from '../../utils';
import { PromotionStrip } from '../../components/PromotionStrip';
import { HomeBannerCarousel } from '../../components/HomeBannerCarousel';
import { BuyerSelectorModal } from '../../components/BuyerSelectorModal';
import { loyaltyApi } from '../../api/loyalty';
import type { GamificationProfileDTO } from '../../types/loyalty';

const { width } = Dimensions.get('window');

export function HomeScreen({ navigation }: any) {
  const { user, logout, agencyId, isStaff, canViewPromotions, userRole, agencyType } = useAuth();
  const { totalItems, addItem } = useCart();
  const { selectedCustomer, isBuyerInitialized } = useBuyer();
  const { favoriteCount, isFavorited, toggleFavorite } = useFavorites();
  const { unreadCount } = useNotifications();
  const [dashboard, setDashboard] = useState<DashboardDTO | null>(null);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [promotions, setPromotions] = useState<PromotionDTO[]>([]);
  const [homeBanners, setHomeBanners] = useState<BannerRuntimeDTO[]>([]);
  const [loyaltyProfile, setLoyaltyProfile] = useState<GamificationProfileDTO | null>(null);
  const [loadingPromotions, setLoadingPromotions] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBuyerModal, setShowBuyerModal] = useState(false);
  const initialModalPrompted = React.useRef(false);

  // Tự động mở modal chọn người mua khi khởi động app nếu là tài khoản Đại lý BÁN SỈ chưa chọn
  useEffect(() => {
    if (
      isBuyerInitialized &&
      agencyType === 'WHOLESALE' &&
      !initialModalPrompted.current &&
      (userRole === 'ROLE_AGENCY' || agencyId) &&
      !selectedCustomer
    ) {
      initialModalPrompted.current = true;
      setShowBuyerModal(true);
    }
  }, [isBuyerInitialized, userRole, agencyId, agencyType, selectedCustomer]);

  useEffect(() => {
    loadData();
  }, [selectedCustomer?.id]);

  const loadData = async () => {
    try {
      const customerId = selectedCustomer?.id;
      const [dash, prods, promos, banners] = await Promise.all([
        dashboardApi.getDashboard().catch(() => null),
        productApi.getAll(agencyId ?? undefined, customerId).catch(() => []),
        promotionApi.getForAgencyAndPlatform(agencyId ?? undefined)
          .then((data) => { setPromotions(data); setLoadingPromotions(false); })
          .catch(() => { setPromotions([]); setLoadingPromotions(false); }),
        bannerApi.getRuntime('HOME').catch(() => []),
      ]);
      if (dash) setDashboard(dash);
      if (prods) setProducts(prods);
      if (banners) setHomeBanners(banners);
      const effectiveAid =
        agencyId ||
        (user?.agencyId ?? null) ||
        (user?.agencyIds?.[0] ? Number(user.agencyIds[0]) : null) ||
        1;
      loyaltyApi.getProfile(effectiveAid).then(setLoyaltyProfile).catch(() => {});
    } catch (err) {
      console.log('Error loading home data:', err);
      setLoadingPromotions(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: logout },
    ]);
  };

  const handleAddToCart = (product: ProductDTO) => {
    addItem(product, 1);
    Alert.alert('Thành công', `Đã thêm ${product.name} vào giỏ hàng`);
  };

  // Stacked mockup images for Bento grid
  const bentoNewImages = [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120&auto=format&fit=crop&q=60',
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=120&auto=format&fit=crop&q=60',
    'https://images.unsplash.com/photo-1496181130204-755241544e35?w=120&auto=format&fit=crop&q=60',
  ];

  return (
    <SafeScreen style={styles.container} statusBar={{ barStyle: 'light-content', backgroundColor: Colors.primary }}>

      {/* Header Bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="menu-outline" size={26} color={Colors.white} />
          </TouchableOpacity>
          <View style={styles.headerTextBlock}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {user?.displayName || user?.organizationName || user?.username || 'B2B Connect'}
            </Text>
            {agencyType === 'WHOLESALE' && (userRole === 'ROLE_AGENCY' || agencyId) ? (
              <TouchableOpacity
                onPress={() => setShowBuyerModal(true)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                activeOpacity={0.8}
                style={styles.headerBuyerPill}
              >
                <Ionicons name="people-outline" size={12} color="#ffffff" />
                <Text style={styles.headerBuyerText} numberOfLines={1}>
                  {selectedCustomer
                    ? `Đặt thay: ${selectedCustomer.organizationName || selectedCustomer.receiverName || `KH-${selectedCustomer.id}`}`
                    : 'Chọn người mua đặt thay'}
                </Text>
                <Ionicons name="chevron-down" size={11} color="rgba(255,255,255,0.85)" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('FavoriteProducts')}>
            <Ionicons name="heart-outline" size={24} color={Colors.white} />
            {favoriteCount > 0 ? (
              <View style={styles.favBadge}>
                <Text style={styles.favBadgeText}>{favoriteCount > 99 ? '99+' : favoriteCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('MainTabs', { screen: 'Cart' })}>
            <Ionicons name="cart-outline" size={24} color={Colors.white} />
            {totalItems > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.favBadgeText}>{totalItems > 99 ? '99+' : totalItems}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Notifications')}>
            <Ionicons name="notifications-outline" size={24} color={Colors.white} />
            {unreadCount > 0 ? (
              <View style={styles.notiBadgeCount}>
                <Text style={styles.favBadgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={() => navigation.navigate('Profile')}
          >
            {user?.avatarUrl ? (
              <Image source={{ uri: resolveImageUrl(user.avatarUrl) }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {user?.username ? user.username.substring(0, 2).toUpperCase() : 'MP'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
        }
      >
        {/* Search Bar Container */}
        <View style={styles.searchSection}>
          <View style={styles.searchWrapper}>
            <Ionicons name="search-outline" size={20} color={Colors.textTertiary} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm kiếm sản phẩm, thương hiệu..."
              placeholderTextColor={Colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => navigation.navigate('ProductList', { search: searchQuery })}
            />
          </View>
        </View>

        {/* Loyalty Quick Banner */}
        {loyaltyProfile && (
          <TouchableOpacity
            style={styles.loyaltyHomeBar}
            onPress={() => navigation.navigate('Loyalty')}
            activeOpacity={0.85}
          >
            <View style={styles.loyaltyHomeLeft}>
              <Text style={styles.loyaltyHomeEmoji}>
                {loyaltyProfile.levelNumber === 4 ? '💎' : loyaltyProfile.levelNumber === 3 ? '🥇' : loyaltyProfile.levelNumber === 2 ? '🥈' : '🥉'}
              </Text>
              <Text style={styles.loyaltyHomeTier}>{loyaltyProfile.levelName}</Text>
              <View style={styles.loyaltyHomeRankPill}>
                <Text style={styles.loyaltyHomeRankText}>Hạng #{loyaltyProfile.ranking || 1}</Text>
              </View>
              <Text style={styles.loyaltyHomeDot}>•</Text>
              <Text style={styles.loyaltyHomePoints}>
                {loyaltyProfile.pointsBalance.toLocaleString('vi-VN')} PTS
              </Text>
            </View>
            <View style={styles.loyaltyHomeRight}>
              <Text style={styles.loyaltyHomeAction}>Đổi quà & Xếp hạng</Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.accent} />
            </View>
          </TouchableOpacity>
        )}

        {/* Hero Banner Section */}
        {homeBanners.length > 0 ? (
          <HomeBannerCarousel banners={homeBanners} navigation={navigation} />
        ) : (
          (!isStaff || canViewPromotions) && (
            <View style={styles.heroSection}>
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0.8 }}
                style={styles.heroBg}
              >
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>ƯU ĐÃI THÁNG 10</Text>
                </View>
                <Text style={styles.heroTitle}>Gói Giải Pháp Agency{'\n'}Tiết Kiệm Đến 30%</Text>
                <Text style={styles.heroSub}>Tối ưu hóa nguồn hàng cho các đại lý Platinum với chiết khấu độc quyền.</Text>
                <TouchableOpacity
                  style={styles.heroBtn}
                  onPress={() => navigation.navigate('Promotions')}
                >
                  <Text style={styles.heroBtnText}>Xem Chi Tiết</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          )
        )}

        {/* CTKM (Promotions) Section */}
        {(!isStaff || canViewPromotions) && (
          <PromotionStrip
            promotions={promotions}
            loading={loadingPromotions}
            onViewAll={() => navigation.navigate('Promotions')}
          />
        )}

        {/* Bento Grid Section */}
        <View style={styles.bentoSection}>
          {/* Bento Item 1: New Products (Colspan 2) */}
          <TouchableOpacity
            style={[styles.bentoCard, styles.bentoCardLarge]}
            onPress={() => navigation.navigate('Categories')}
          >
            <View>
              <Text style={styles.bentoTitle}>Sản phẩm mới</Text>
              <Text style={styles.bentoDesc}>Cập nhật xu hướng thị trường hàng tuần</Text>
            </View>
            <View style={styles.stackedImagesContainer}>
              <View style={styles.stackedImages}>
                {bentoNewImages.map((img, idx) => (
                  <Image
                    key={idx}
                    source={{ uri: img }}
                    style={[styles.stackedAvatar, { left: idx * 24 }]}
                  />
                ))}
                <View style={[styles.stackedAvatar, styles.stackedAvatarMore, { left: bentoNewImages.length * 24 }]}>
                  <Text style={styles.avatarMoreText}>+12</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.bentoRow}>
            {/* Bento Item 2: Best Selling (Orange Accent) */}
            <TouchableOpacity
              style={[styles.bentoCardMini, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}
              onPress={() => navigation.navigate('ProductList', { tag: 'best-selling' })}
            >
              <Ionicons name="trending-up-outline" size={32} color="#D97706" />
              <Text style={[styles.bentoMiniTitle, { color: '#B45309' }]}>Bán chạy</Text>
            </TouchableOpacity>

            {/* Bento Item 3: Brands (Blue Accent) */}
            <TouchableOpacity
              style={[styles.bentoCardMini, { backgroundColor: '#E0F2FE', borderColor: '#0284C7' }]}
              onPress={() => navigation.navigate('Categories', { initialTab: 'brand' })}
            >
              <Ionicons name="ribbon-outline" size={32} color="#0284C7" />
              <Text style={[styles.bentoMiniTitle, { color: '#0369A1' }]}>Thương hiệu</Text>
            </TouchableOpacity>

            {/* Bento Item 4: Orders Tracking (Green Accent) */}
            <TouchableOpacity
              style={[styles.bentoCardMini, { backgroundColor: '#DCFCE7', borderColor: '#16A34A' }]}
              onPress={() => navigation.navigate('OrderTracking')}
            >
              <Ionicons name="cube-outline" size={32} color="#16A34A" />
              <Text style={[styles.bentoMiniTitle, { color: '#15803D' }]}>Đơn hàng</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recommended Products Grid Header */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Gợi ý dành cho bạn</Text>
            <Text style={styles.sectionSubtitle}>Sản phẩm được tối ưu dựa trên lịch sử nhập hàng</Text>
          </View>
          <TouchableOpacity
            style={styles.seeAllBtn}
            onPress={() => navigation.navigate('Categories')}
          >
            <Text style={styles.seeAllText}>Xem tất cả</Text>
            <Ionicons name="arrow-forward-outline" size={14} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Recommended Products Row/Grid */}
        <View style={styles.productsGrid}>
          {products.length > 0 ? (
            products.slice(0, 4).map((p) => {
              const displayPrice = p.appliedPrice ?? p.price;
              const oldPrice = p.oldAppliedPrice;
              const isContactPrice = displayPrice === null || displayPrice === undefined || displayPrice === -1;
              const hasDiscount = Boolean(!isContactPrice && oldPrice && oldPrice > displayPrice);
              const discountPercent = hasDiscount ? Math.round(((oldPrice - displayPrice) / oldPrice) * 100) : 0;
              const isOutOfStock = p.stockQuantity === 0;

              return (
                <TouchableOpacity
                  key={p.id}
                  style={styles.prodCard}
                  onPress={() => navigation.navigate('ProductDetail', { productId: p.id })}
                >
                  <View style={styles.prodImgWrapper}>
                    <Image
                      source={{ uri: resolveImageUrl(p.imageUrl) || 'https://via.placeholder.com/150' }}
                      style={styles.prodImg}
                      resizeMode="cover"
                    />
                    {hasDiscount && (
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountText}>-{discountPercent}%</Text>
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.heartFloating}
                      onPress={() => toggleFavorite(p.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons
                        name={isFavorited(p.id) || p.favorited ? 'heart' : 'heart-outline'}
                        size={17}
                        color={isFavorited(p.id) || p.favorited ? '#e11d48' : Colors.textSecondary}
                      />
                    </TouchableOpacity>
                    {!isContactPrice && (
                      <TouchableOpacity
                        style={styles.addCartFloating}
                        onPress={() => handleAddToCart(p)}
                        disabled={isOutOfStock}
                      >
                        <Ionicons name="add-outline" size={20} color={Colors.white} />
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.prodInfo}>
                    <Text style={styles.prodBrand}>{p.brand?.name || 'GENERIC'}</Text>
                    <Text style={styles.prodName} numberOfLines={2}>{p.name}</Text>
                    <View style={styles.prodPriceRow}>
                      <Text style={styles.prodPrice}>{formatPrice(displayPrice)}</Text>
                      {hasDiscount && (
                        <Text style={styles.prodOldPrice}>{oldPrice.toLocaleString('vi-VN')}đ</Text>
                      )}
                    </View>

                    <View style={styles.prodFooter}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons
                          name={isOutOfStock ? "close-circle-outline" : "cube-outline"}
                          size={11}
                          color={isOutOfStock ? "#EF4444" : "#6B7280"}
                        />
                        <Text style={[styles.stockText, isOutOfStock && styles.outOfStockText]}>
                          {isOutOfStock ? 'Hết hàng' : `Còn ${p.stockQuantity ?? 10}`}
                        </Text>
                      </View>
                      {(p.averageRating ?? 0) > 0 ? (
                        <View style={styles.ratingMini}>
                          <Ionicons name="star" size={11} color="#F59E0B" />
                          <Text style={styles.ratingMiniText}>{p.averageRating?.toFixed(1)}</Text>
                        </View>
                      ) : (
                        <Text style={styles.tierText}>Agency: Tier 1</Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            // Mock Fallbacks if database is empty
            <>
              <View style={styles.prodCard}>
                <View style={styles.prodImgWrapper}>
                  <Image source={{ uri: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&auto=format&fit=crop&q=60' }} style={styles.prodImg} />
                  <View style={styles.discountBadge}><Text style={styles.discountText}>-15%</Text></View>
                  <TouchableOpacity style={styles.addCartFloating}><Ionicons name="add-outline" size={20} color={Colors.white} /></TouchableOpacity>
                </View>
                <View style={styles.prodInfo}>
                  <Text style={styles.prodBrand}>NIKE PROFESSIONAL</Text>
                  <Text style={styles.prodName} numberOfLines={2}>Giày thể thao Air Max Zoom Edition Pro - Phiên bản giới hạn</Text>
                  <View style={styles.prodPriceRow}>
                    <Text style={styles.prodPrice}>2.450.000đ</Text>
                    <Text style={styles.prodOldPrice}>2.880.000đ</Text>
                  </View>
                  <View style={styles.prodFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="cube-outline" size={11} color="#6B7280" />
                      <Text style={styles.stockText}>Còn 45</Text>
                    </View>
                    <Text style={styles.tierText}>Agency: Tier 1</Text>
                  </View>
                </View>
              </View>

              <View style={styles.prodCard}>
                <View style={styles.prodImgWrapper}>
                  <Image source={{ uri: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&auto=format&fit=crop&q=60' }} style={styles.prodImg} />
                  <TouchableOpacity style={styles.addCartFloating}><Ionicons name="add-outline" size={20} color={Colors.white} /></TouchableOpacity>
                </View>
                <View style={styles.prodInfo}>
                  <Text style={styles.prodBrand}>RAY-BAN LUXURY</Text>
                  <Text style={styles.prodName} numberOfLines={2}>Kính Mắt Phân Cực Gold Classic Aviator Limited</Text>
                  <View style={styles.prodPriceRow}>
                    <Text style={styles.prodPrice}>4.120.000đ</Text>
                  </View>
                  <View style={styles.prodFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="cube-outline" size={11} color="#6B7280" />
                      <Text style={styles.stockText}>Còn 12</Text>
                    </View>
                    <Text style={styles.tierText}>Agency: Tier 1</Text>
                  </View>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Agency Status Card (Bottom Banner) */}
        <View style={styles.agencyBanner}>
          <View style={styles.agencyHeader}>
            <View style={styles.badgePremium}>
              <Ionicons name="ribbon" size={18} color="#F59E0B" />
            </View>
            <View>
              <Text style={styles.agencyTitle}>
                Chào mừng, {user?.displayName || user?.organizationName || 'Đại lý Minh Phát'}
              </Text>
              <Text style={styles.agencySub}>
                Hạng: {user?.customerGroupName || 'Platinum Partner'} | ID: AG-{user?.id || '8829'}
              </Text>
            </View>
          </View>
          <View style={styles.agencyStatsDivider} />
          <View style={styles.agencyStats}>
            <View style={styles.statBox}>
              <Text style={styles.statBoxLabel}>CÔNG NỢ</Text>
              <Text style={[styles.statBoxValue, { color: '#F59E0B' }]}>
                {user?.totalDebt ? `${user.totalDebt.toLocaleString('vi-VN')}đ` : '12.500.000đ'}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statBoxLabel}>ĐIỂM TÍCH LŨY</Text>
              <Text style={[styles.statBoxValue, { color: '#10B981' }]}>4.250 pts</Text>
            </View>
          </View>
        </View>

        {/* Logout Option Button */}
        <NeumorphicButton
          onPress={handleLogout}
          iconName="log-out-outline"
          iconColor={Colors.error}
          label="Đăng xuất tài khoản"
          textColor={Colors.error}
          style={{ marginTop: Spacing.md }}
        />

        <View style={{ height: 40 }} />
      </ScrollView>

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
    backgroundColor: Colors.background
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.primary,
    borderBottomWidth: 0,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
  },
  headerTextBlock: {
    flex: 1,
    marginLeft: Spacing.xs,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  headerBuyer: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  headerBuyerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    marginTop: 3,
    gap: 4,
    maxWidth: '95%',
  },
  headerBuyerText: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: '#ffffff',
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBtn: {
    padding: Spacing.xs,
    position: 'relative',
  },
  notiBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  notiBadgeCount: {
    position: 'absolute',
    top: 0,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  favBadge: {
    position: 'absolute',
    top: 0,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#e11d48',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  favBadgeText: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: FontWeight.bold,
  },
  avatarContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 0,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  searchSection: {
    marginBottom: Spacing.md,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  loyaltyHomeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    marginBottom: Spacing.md,
  },
  loyaltyHomeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  loyaltyHomeEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  loyaltyHomeTier: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: '#92400E',
  },
  loyaltyHomeRankPill: {
    backgroundColor: '#FDE68A',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BorderRadius.full,
    marginLeft: 5,
  },
  loyaltyHomeRankText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: '#78350F',
  },
  loyaltyHomeDot: {
    fontSize: FontSize.xs,
    color: '#D97706',
    marginHorizontal: 5,
  },
  loyaltyHomePoints: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.extrabold,
    color: '#B45309',
  },
  loyaltyHomeRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loyaltyHomeAction: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.accent,
    marginRight: 2,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  heroSection: {
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadow.md,
  },
  heroBg: {
    padding: Spacing.xl,
  },
  heroBadge: {
    backgroundColor: '#0D9488',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    marginBottom: Spacing.md,
  },
  heroBadgeText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    lineHeight: 28,
    marginBottom: Spacing.sm,
  },
  heroSub: {
    fontSize: FontSize.md,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  heroBtn: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 10,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
  },
  heroBtnText: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.md,
  },
  bentoSection: {
    gap: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  bentoCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...Shadow.sm,
  },
  bentoCardLarge: {
    minHeight: 100,
  },
  bentoTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: '#0F172A',
    marginBottom: 2,
  },
  bentoDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  stackedImagesContainer: {
    width: 100,
    height: 48,
    justifyContent: 'center',
  },
  stackedImages: {
    flexDirection: 'row',
    position: 'relative',
    height: 40,
  },
  stackedAvatar: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.background,
  },
  stackedAvatarMore: {
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarMoreText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: FontWeight.bold,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  bentoCardMini: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 96,
    ...Shadow.sm,
  },
  bentoMiniTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: Spacing.xxl,
  },
  prodCard: {
    width: (width - 48) / 2,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  prodImgWrapper: {
    height: 140,
    width: '100%',
    backgroundColor: Colors.background,
    position: 'relative',
  },
  prodImg: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    backgroundColor: '#0D9488',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  discountText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: FontWeight.bold,
  },
  addCartFloating: {
    position: 'absolute',
    bottom: Spacing.sm,
    right: Spacing.sm,
    backgroundColor: Colors.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.sm,
  },
  heartFloating: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.92)',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.sm,
  },
  ratingMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingMiniText: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  prodInfo: {
    padding: Spacing.md,
  },
  prodBrand: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    color: Colors.textTertiary,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  prodName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    height: 36,
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
  prodPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  prodPrice: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  prodOldPrice: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    textDecorationLine: 'line-through',
  },
  prodFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.sm,
  },
  stockText: {
    fontSize: FontSize.xs,
    color: '#0D9488',
    fontWeight: FontWeight.semibold,
  },
  outOfStockText: {
    color: Colors.error,
  },
  tierText: {
    fontSize: 10,
    color: Colors.textTertiary,
  },
  agencyBanner: {
    backgroundColor: '#0F172A',
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadow.md,
  },
  agencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  badgePremium: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  agencyTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    marginBottom: 2,
  },
  agencySub: {
    fontSize: FontSize.xs,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  agencyStatsDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: Spacing.lg,
  },
  agencyStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statBox: {
    flex: 1,
  },
  statBoxLabel: {
    fontSize: 9,
    fontWeight: FontWeight.bold,
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 1,
    marginBottom: 4,
  },
  statBoxValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
});

