import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useNotifications } from '../../context/NotificationContext';
import { navigateFromNotification } from '../../navigation/notificationNavigation';
import { resolveImageUrl } from '../../utils';
import { BorderRadius, Colors, FontSize, FontWeight, Shadow, Spacing } from '../../theme';
import type { NotificationDTO } from '../../types';

const FILTER_TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PROMOTION', label: 'Khuyến mãi' },
  { key: 'ORDER', label: 'Đơn hàng' },
  { key: 'DEBT', label: 'Công nợ' },
  { key: 'REGISTRATION', label: 'Tài khoản' },
];

function getVisualStyle(item: NotificationDTO) {
  const code = (item.eventCode || '').toUpperCase();
  const cat = (item.category || item.type || '').toUpperCase();

  if (
    code.includes('OVERDUE') ||
    code.includes('INTEREST') ||
    code.includes('REJECTED') ||
    code.includes('CANCELLED')
  ) {
    return {
      icon: 'alert-circle' as const,
      color: Colors.error,
      bg: Colors.errorLight,
    };
  }
  if (
    code.includes('DUE_SOON') ||
    code.includes('OFFSET') ||
    code.includes('PENDING_DEPOSIT')
  ) {
    return {
      icon: 'time-outline' as const,
      color: Colors.warning,
      bg: Colors.warningLight,
    };
  }
  if (
    code.includes('DELIVERED') ||
    code.includes('APPROVED') ||
    code.includes('PAYMENT_CONFIRMED')
  ) {
    return {
      icon: 'checkmark-circle' as const,
      color: Colors.success,
      bg: Colors.successLight,
    };
  }
  if (cat === 'PROMOTION' || code === 'CAMPAIGN_PUSH') {
    return {
      icon: 'gift-outline' as const,
      color: Colors.accent,
      bg: Colors.warningLight,
    };
  }
  if (cat === 'ORDER') {
    return {
      icon: code.includes('DELIVERING') ? ('car-outline' as const) : ('cube-outline' as const),
      color: Colors.info,
      bg: Colors.infoLight,
    };
  }
  if (cat === 'DEBT') {
    return {
      icon: 'wallet-outline' as const,
      color: Colors.warning,
      bg: Colors.warningLight,
    };
  }
  return {
    icon: 'notifications-outline' as const,
    color: Colors.primary,
    bg: Colors.primarySoft,
  };
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ trước`;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationsScreen({ navigation }: any) {
  const {
    notifications,
    unreadCount,
    loading,
    loadingMore,
    hasMore,
    error,
    activeCategory,
    refreshNotifications,
    loadMoreNotifications,
    setCategoryFilter,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshNotifications();
    }, [refreshNotifications]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshNotifications();
    setRefreshing(false);
  };

  const handlePressItem = (item: NotificationDTO) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    navigateFromNotification((screen, params) => navigation.navigate(screen, params), item);
  };

  const renderItem = ({ item }: { item: NotificationDTO }) => {
    const visual = getVisualStyle(item);
    const thumbUri = resolveImageUrl(item.imageUrl);
    const productCount = Number(item.metadata?.productCount || 0);
    const categoryCount = Number(item.metadata?.categoryCount || 0);
    const hasPromo = Boolean(item.metadata?.linkedPromotionId);

    return (
      <TouchableOpacity
        style={[
          styles.card,
          !item.read && [styles.unreadCard, { borderLeftColor: visual.color }],
        ]}
        onPress={() => handlePressItem(item)}
        activeOpacity={0.78}
      >
        <View style={styles.cardRow}>
          {thumbUri ? (
            <Image source={{ uri: thumbUri }} style={styles.thumbImage} />
          ) : (
            <View style={[styles.iconBox, { backgroundColor: visual.bg }]}>
              <Ionicons name={visual.icon} size={22} color={visual.color} />
            </View>
          )}

          <View style={styles.content}>
            <View style={styles.titleRow}>
              <Text
                style={[styles.title, !item.read && styles.unreadTitle]}
                numberOfLines={2}
              >
                {item.title}
              </Text>
              {!item.read && <View style={[styles.unreadDot, { backgroundColor: visual.color }]} />}
            </View>

            <Text style={styles.body} numberOfLines={2}>
              {item.body}
            </Text>

            {(productCount > 0 || categoryCount > 0 || hasPromo) && (
              <View style={styles.attachRow}>
                {productCount > 0 && (
                  <View style={styles.attachChip}>
                    <Ionicons name="cube-outline" size={11} color={Colors.primary} />
                    <Text style={styles.attachChipText}>{productCount} sản phẩm</Text>
                  </View>
                )}
                {categoryCount > 0 && (
                  <View style={styles.attachChip}>
                    <Ionicons name="layers-outline" size={11} color={Colors.info} />
                    <Text style={[styles.attachChipText, { color: Colors.info }]}>
                      {categoryCount} danh mục
                    </Text>
                  </View>
                )}
                {hasPromo && (
                  <View style={[styles.attachChip, { backgroundColor: Colors.warningLight }]}>
                    <Ionicons name="gift-outline" size={11} color={Colors.accent} />
                    <Text style={[styles.attachChipText, { color: Colors.accent }]}>
                      Khuyến mãi
                    </Text>
                  </View>
                )}
              </View>
            )}

            <View style={styles.footerRow}>
              <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
              <View style={styles.ctaWrap}>
                <Text style={styles.ctaText}>Xem chi tiết</Text>
                <Ionicons name="chevron-forward" size={13} color={Colors.primary} />
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Filter Tabs */}
      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
        >
          {FILTER_TABS.map((tab) => {
            const active = activeCategory === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setCategoryFilter(tab.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Unread Banner */}
      {unreadCount > 0 && (
        <View style={styles.unreadBanner}>
          <View style={styles.unreadBannerLeft}>
            <View style={styles.bannerDot} />
            <Text style={styles.unreadBannerText}>{unreadCount} thông báo chưa đọc</Text>
          </View>
          <TouchableOpacity
            onPress={() => markAllAsRead(activeCategory)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.markAllReadText}>Đọc tất cả</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Body */}
      {loading && notifications.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải thông báo...</Text>
        </View>
      ) : error && notifications.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>Không thể tải thông báo</Text>
          <Text style={styles.emptySub}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refreshNotifications()}>
            <Text style={styles.retryBtnText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          onEndReached={() => {
            if (hasMore && !loadingMore) {
              loadMoreNotifications();
            }
          }}
          onEndReachedThreshold={0.35}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="notifications-off-outline" size={40} color={Colors.textTertiary} />
              </View>
              <Text style={styles.emptyTitle}>Chưa có thông báo nào</Text>
              <Text style={styles.emptySub}>
                Các cập nhật về đơn hàng, công nợ, tài khoản và khuyến mãi sẽ xuất hiện tại đây.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.sm,
  },
  loadingText: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: Spacing.xs },
  tabsWrapper: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingVertical: Spacing.sm,
  },
  tabsScroll: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.white,
  },
  unreadBanner: {
    backgroundColor: Colors.primarySoft,
    paddingVertical: 10,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  unreadBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  unreadBannerText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  markAllReadText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    textDecorationLine: 'underline',
  },
  list: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxxl,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadow.sm,
  },
  unreadCard: {
    backgroundColor: '#F8FAFF',
    borderLeftWidth: 3.5,
  },
  cardRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbImage: {
    width: 46,
    height: 46,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.borderLight,
  },
  content: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  unreadTitle: {
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  body: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  attachRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  attachChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.xs,
  },
  attachChipText: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  time: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },
  ctaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ctaText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  footerLoader: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: Spacing.xxl,
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  retryBtn: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
  },
  retryBtnText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
});
