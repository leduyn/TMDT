import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { notificationApi } from '../../api/notification';
import { useCart } from '../../context/CartContext';
import { ProductCard } from '../../components/ProductCard';
import { resolveImageUrl } from '../../utils';
import { BorderRadius, Colors, FontSize, FontWeight, Shadow, Spacing } from '../../theme';
import type { NotificationDetailDTO, ProductDTO } from '../../types';

const CATEGORY_LABELS: Record<string, string> = {
  PROMOTION: 'Khuyến mãi',
  ORDER: 'Đơn hàng',
  DEBT: 'Công nợ',
  REGISTRATION: 'Tài khoản',
  SYSTEM: 'Hệ thống',
};

const TAB_SCREENS = new Set(['Home', 'Categories', 'Cart', 'Debt', 'Profile']);

export function NotificationDetailScreen({ route, navigation }: any) {
  const { notificationId } = route.params || {};
  const { addItem } = useCart();

  const [detail, setDetail] = useState<NotificationDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDetail();
  }, [notificationId]);

  const loadDetail = async () => {
    if (!notificationId) {
      setError('Không tìm thấy mã thông báo');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await notificationApi.getDetail(Number(notificationId));
      setDetail(res);
    } catch (e: any) {
      setError(e?.message || 'Không thể tải chi tiết thông báo');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product: ProductDTO) => {
    addItem(product, 1);
    Alert.alert('Đã thêm vào giỏ', `Đã thêm ${product.name} vào giỏ hàng`);
  };

  const handleOpenPromotion = () => {
    const screen = detail?.linkedPromotion?.deepLinkScreen || 'Promotions';
    navigation.navigate(screen);
  };

  const handleExtraAction = () => {
    if (!detail) return;
    if (detail.actionType === 'URL' && detail.actionTarget) {
      Linking.openURL(detail.actionTarget).catch(() => {
        Alert.alert('Lỗi', 'Không thể mở đường dẫn này');
      });
      return;
    }
    if (detail.actionType === 'SCREEN' && detail.actionTarget) {
      if (TAB_SCREENS.has(detail.actionTarget)) {
        navigation.navigate('MainTabs', { screen: detail.actionTarget });
      } else {
        navigation.navigate(detail.actionTarget);
      }
      return;
    }
    if (detail.referenceType === 'ORDER' && detail.referenceId) {
      navigation.navigate('OrderDetail', { orderId: detail.referenceId });
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Đang tải chi tiết thông báo...</Text>
      </View>
    );
  }

  if (error || !detail) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.error} />
        <Text style={styles.errorText}>{error || 'Không tìm thấy thông báo'}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadDetail}>
          <Text style={styles.retryBtnText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const coverUri = resolveImageUrl(detail.imageUrl);
  const showExtraActionBtn =
    (detail.actionType === 'URL' && !!detail.actionTarget) ||
    (detail.actionType === 'SCREEN' && !!detail.actionTarget) ||
    (detail.referenceType === 'ORDER' && !!detail.referenceId);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Cover Banner */}
      {coverUri && (
        <Image source={{ uri: coverUri }} style={styles.coverImage} resizeMode="cover" />
      )}

      {/* Main Content Card */}
      <View style={styles.mainCard}>
        <View style={styles.metaRow}>
          <View style={styles.catBadge}>
            <Text style={styles.catBadgeText}>
              {CATEGORY_LABELS[detail.category] || detail.category}
            </Text>
          </View>
          <Text style={styles.timeText}>
            {new Date(detail.createdAt).toLocaleString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>

        <Text style={styles.title}>{detail.title}</Text>
        <Text style={styles.bodyText}>{detail.body}</Text>

        {detail.detailContent && detail.detailContent.trim() !== detail.body.trim() && (
          <View style={styles.detailBox}>
            <Text style={styles.detailContentText}>{detail.detailContent}</Text>
          </View>
        )}

        {showExtraActionBtn && (
          <TouchableOpacity style={styles.actionBtn} onPress={handleExtraAction} activeOpacity={0.85}>
            <Text style={styles.actionBtnText}>
              {detail.actionType === 'URL'
                ? 'Mở liên kết chi tiết'
                : detail.referenceType === 'ORDER'
                  ? 'Xem đơn hàng'
                  : 'Đi tới màn hình liên quan'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={Colors.white} />
          </TouchableOpacity>
        )}
      </View>

      {/* Linked Promotion Card */}
      {detail.linkedPromotion && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CHƯƠNG TRÌNH KHUYẾN MÃI LIÊN KẾT</Text>
          <TouchableOpacity
            style={styles.promoCard}
            onPress={handleOpenPromotion}
            activeOpacity={0.85}
          >
            <View style={styles.promoHeader}>
              <View style={styles.promoIconBox}>
                <Ionicons name="gift" size={22} color={Colors.accent} />
              </View>
              <View style={styles.promoInfo}>
                <Text style={styles.promoName}>{detail.linkedPromotion.name}</Text>
                {detail.linkedPromotion.code && (
                  <Text style={styles.promoCode}>Mã: {detail.linkedPromotion.code}</Text>
                )}
              </View>
            </View>
            {detail.linkedPromotion.description ? (
              <Text style={styles.promoDesc}>{detail.linkedPromotion.description}</Text>
            ) : null}
            <View style={styles.promoFooter}>
              <Text style={styles.promoDate}>
                {detail.linkedPromotion.endDate
                  ? `Hạn đến: ${new Date(detail.linkedPromotion.endDate).toLocaleDateString('vi-VN')}`
                  : 'Đang áp dụng'}
              </Text>
              <View style={styles.promoCta}>
                <Text style={styles.promoCtaText}>Xem khuyến mãi</Text>
                <Ionicons name="arrow-forward" size={14} color={Colors.white} />
              </View>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Attached Categories */}
      {detail.attachedCategories && detail.attachedCategories.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            DANH MỤC LIÊN QUAN ({detail.attachedCategories.length})
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catScroll}
          >
            {detail.attachedCategories.map((cat) => {
              const catImg = resolveImageUrl(cat.imageUrl);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.catChipCard}
                  onPress={() =>
                    navigation.navigate('CategoryProducts', {
                      categoryId: cat.id,
                      categoryName: cat.name,
                    })
                  }
                  activeOpacity={0.8}
                >
                  {catImg ? (
                    <Image source={{ uri: catImg }} style={styles.catThumb} />
                  ) : (
                    <View style={styles.catIconFallback}>
                      <Ionicons name="layers-outline" size={18} color={Colors.primary} />
                    </View>
                  )}
                  <Text style={styles.catChipName} numberOfLines={1}>
                    {cat.name}
                  </Text>
                  <Ionicons name="chevron-forward" size={15} color={Colors.textTertiary} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Attached Products Grid */}
      {detail.attachedProducts && detail.attachedProducts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            SẢN PHẨM ĐÍNH KÈM ({detail.attachedProducts.length})
          </Text>
          <View style={styles.productsGrid}>
            {detail.attachedProducts.map((product) => (
              <View key={product.id} style={styles.productGridItem}>
                <ProductCard
                  product={product}
                  onPress={(p) => navigation.navigate('ProductDetail', { productId: p.id })}
                  onAddToCart={handleAddToCart}
                />
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: Spacing.xxxxl },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
    gap: Spacing.sm,
  },
  loadingText: { fontSize: FontSize.sm, color: Colors.textSecondary },
  errorText: { fontSize: FontSize.md, color: Colors.textPrimary, textAlign: 'center' },
  retryBtn: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
  },
  retryBtnText: { color: Colors.white, fontWeight: FontWeight.bold },
  coverImage: {
    width: '100%',
    height: 200,
    backgroundColor: Colors.borderLight,
  },
  mainCard: {
    backgroundColor: Colors.white,
    margin: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    ...Shadow.sm,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  catBadge: {
    backgroundColor: Colors.warningLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  catBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.accent,
  },
  timeText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    lineHeight: 26,
  },
  bodyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    lineHeight: 21,
  },
  detailBox: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  detailContentText: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  actionBtn: {
    marginTop: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    paddingVertical: 13,
    borderRadius: BorderRadius.md,
  },
  actionBtnText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  section: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    letterSpacing: 0.6,
    marginBottom: Spacing.sm,
  },
  promoCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    ...Shadow.sm,
  },
  promoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  promoIconBox: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.warningLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  promoInfo: { flex: 1 },
  promoName: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  promoCode: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.accent,
    marginTop: 2,
  },
  promoDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    lineHeight: 19,
  },
  promoFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#FDE68A',
  },
  promoDate: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  promoCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
  },
  promoCtaText: {
    color: Colors.white,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  catScroll: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  catChipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  catThumb: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: Colors.borderLight,
  },
  catIconFallback: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catChipName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    maxWidth: 150,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  productGridItem: {
    width: '50%',
    paddingHorizontal: 4,
    marginBottom: Spacing.sm,
  },
});
