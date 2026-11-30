import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput,
  ActivityIndicator, Image, Platform, KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { customerApi } from '../../api/customer';
import { Colors, FontSize, FontWeight, BorderRadius, Spacing, Shadow } from '../../theme';
import type { CustomerDTO } from '../../types';

export function WelcomeScreen({ navigation }: any) {
  const { user, agencyId, agencyType, userRole } = useAuth();
  const { selectedCustomer, setSelectedCustomer } = useBuyer();

  const isWholesale = agencyType === 'WHOLESALE';

  useEffect(() => {
    if (agencyType === 'RETAIL') {
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
  }, [agencyType, navigation]);

  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(isWholesale && !!agencyId);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isWholesale && agencyId) {
      setLoadingCustomers(true);
      customerApi
        .getCustomers(agencyId)
        .then(setCustomers)
        .catch(() => setCustomers([]))
        .finally(() => setLoadingCustomers(false));
    }
  }, [isWholesale, agencyId]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.organizationName || '').toLowerCase().includes(q) ||
        (c.receiverName || '').toLowerCase().includes(q) ||
        (c.receiverPhone || '').toLowerCase().includes(q) ||
        (c.taxCode || '').toLowerCase().includes(q),
    );
  }, [customers, searchQuery]);

  const displayName = user?.displayName || user?.organizationName || user?.username || '';

  const handleEnter = () => {
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
  };

  return (
    <LinearGradient
      colors={[Colors.gradientStart, Colors.gradientMid, Colors.gradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.root}
    >
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Branding + greeting */}
          <View style={styles.hero}>
            <View style={styles.logoBadge}>
              <Ionicons name="storefront-outline" size={30} color={Colors.white} />
            </View>
            <Text style={styles.brand}>B2B Connect</Text>
            <Text style={styles.title}>Chào mừng trở lại!</Text>
            <Text style={styles.subtitle}>
              {displayName ? `Xin chào ${displayName}` : 'Chào mừng bạn đến với hệ thống đặt hàng'}
            </Text>
          </View>

          {/* Body card */}
          <View style={styles.body}>
            {isWholesale ? (
              <>
                <View style={styles.hintRow}>
                  <Ionicons name="people-outline" size={18} color={Colors.primary} />
                  <Text style={styles.hintText}>
                    Tài khoản khách sỉ của bạn — chọn <Text style={styles.hintStrong}>người mua</Text> để xem
                    bảng giá và CTKM riêng dành cho người mua đó.
                  </Text>
                </View>

                {selectedCustomer ? (
                  <TouchableOpacity
                    style={styles.selectedBuyerCard}
                    onPress={() => setSelectedCustomer(null)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.buyerAvatar}>
                      <Text style={styles.buyerAvatarText}>
                        {(selectedCustomer.organizationName || 'KH')[0]?.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.buyerInfo}>
                      <Text style={styles.buyerName}>{selectedCustomer.organizationName || `KH-${selectedCustomer.id}`}</Text>
                      {selectedCustomer.taxCode ? (
                        <Text style={styles.buyerSub}>MST: {selectedCustomer.taxCode}</Text>
                      ) : (
                        <Text style={styles.buyerSub}>Người mua đã chọn</Text>
                      )}
                    </View>
                    <Ionicons name="create-outline" size={20} color={Colors.primary} />
                  </TouchableOpacity>
                ) : (
                  <>
                    <View style={styles.searchWrapper}>
                      <Ionicons name="search-outline" size={18} color={Colors.textTertiary} style={styles.searchIcon} />
                      <TextInput
                        style={styles.searchInput}
                        placeholder="Tìm người mua (tên, MST, SĐT)..."
                        placeholderTextColor={Colors.textTertiary}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                      />
                    </View>

                    {loadingCustomers ? (
                      <View style={styles.loadingBox}>
                        <ActivityIndicator size="large" color={Colors.primary} />
                        <Text style={styles.loadingText}>Đang tải danh sách người mua...</Text>
                      </View>
                    ) : filteredCustomers.length === 0 ? (
                      <View style={styles.loadingBox}>
                        <Ionicons name="people-outline" size={40} color={Colors.textTertiary} />
                        <Text style={styles.emptyText}>Không có người mua nào</Text>
                      </View>
                    ) : (
                      <FlatList
                        data={filteredCustomers}
                        keyExtractor={(item) => String(item.id)}
                        style={styles.list}
                        keyboardShouldPersistTaps="handled"
                        renderItem={({ item }) => {
                          return (
                            <TouchableOpacity
                              style={styles.buyerItem}
                              onPress={() => setSelectedCustomer(item)}
                              activeOpacity={0.85}
                            >
                              <View style={styles.buyerItemLeft}>
                                <Text style={styles.buyerItemName}>
                                  {item.organizationName || `KH-${item.id}`}
                                </Text>
                                {item.taxCode ? (
                                  <Text style={styles.buyerItemSub}>MST: {item.taxCode}</Text>
                                ) : item.receiverPhone ? (
                                  <Text style={styles.buyerItemSub}>SĐT: {item.receiverPhone}</Text>
                                ) : null}
                              </View>
                              <View style={styles.buyerItemRight}>
                                <View style={styles.radioOuter}>
                                  <View style={styles.radioInner} />
                                </View>
                              </View>
                            </TouchableOpacity>
                          );
                        }}
                      />
                    )}
                  </>
                )}
              </>
            ) : (
              <View style={styles.loadingBox}>
                <Ionicons name="sparkles-outline" size={40} color={Colors.primary} />
                <Text style={styles.emptyText}>
                  Tài khoản bán lẻ — sản phẩm & khuyến mãi được hiển thị theo bảng giá chung.
                </Text>
              </View>
            )}

            <TouchableOpacity style={styles.enterBtn} onPress={handleEnter} activeOpacity={0.9}>
              <Text style={styles.enterBtnText}>
                {isWholesale && selectedCustomer
                  ? `Vào app với người mua: ${selectedCustomer.organizationName || `KH-${selectedCustomer.id}`}`
                  : isWholesale
                    ? 'Vào app (dùng bảng giá mặc định)'
                    : 'Vào app'}
              </Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  safe: { flex: 1 },
  hero: {
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.xxxl,
    paddingBottom: Spacing.xxl,
    alignItems: 'center',
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    ...Shadow.md,
  },
  brand: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    letterSpacing: 2,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.extrabold,
    color: Colors.white,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.md,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  body: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  hintRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.primarySoft,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  hintText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  hintStrong: {
    color: Colors.primary,
    fontWeight: FontWeight.bold,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  searchIcon: { marginRight: Spacing.sm },
  searchInput: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  list: { flex: 1 },
  loadingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xxl,
  },
  loadingText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    textAlign: 'center',
  },
  buyerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.surface,
  },
  buyerItemActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  buyerItemLeft: { flex: 1 },
  buyerItemName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  buyerItemSub: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  buyerItemRight: { marginLeft: Spacing.md },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.border,
  },
  selectedBuyerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  buyerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buyerAvatarText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  buyerInfo: { flex: 1 },
  buyerName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  buyerSub: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  enterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    marginTop: Spacing.lg,
    ...Shadow.md,
  },
  enterBtnText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
});
