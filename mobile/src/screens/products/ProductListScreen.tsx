import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, Alert,
  ScrollView, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { productApi } from '../../api/product';
import { promotionApi } from '../../api/promotion';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { ProductCardHorizontal } from '../../components/ProductCardHorizontal';
import { PromotionStrip } from '../../components/PromotionStrip';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../theme';
import type { ProductDTO, PromotionDTO } from '../../types';

const SORT_OPTIONS: { key: string; label: string }[] = [
  { key: 'default', label: 'Mặc định' },
  { key: 'rating_desc', label: 'Đánh giá cao' },
  { key: 'favorite_desc', label: 'Yêu thích nhiều' },
  { key: 'price_asc', label: 'Giá tăng' },
  { key: 'price_desc', label: 'Giá giảm' },
];

export function ProductListScreen({ route, navigation }: any) {
  const { categoryId, categoryName, brandId, brandName, search, tag } = route.params || {};
  const { agencyId, isStaff, canViewPromotions } = useAuth();
  const { addItem } = useCart();
  const { selectedCustomer } = useBuyer();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [promotions, setPromotions] = useState<PromotionDTO[]>([]);
  const [loadingPromotions, setLoadingPromotions] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<string>('default');

  useEffect(() => {
    const title = categoryName || brandName || (search ? `Tìm: ${search}` : undefined) || (tag ? `Nhóm: ${tag}` : undefined) || 'Sản phẩm';
    navigation.setOptions({ title });
    loadProducts();
    loadPromotions();
  }, [selectedCustomer?.id, sortBy, categoryId, brandId, search, tag]);

  const loadPromotions = async () => {
    try {
      const data = await promotionApi.getForAgencyAndPlatform(agencyId ?? undefined);
      setPromotions(data);
    } catch {} finally {
      setLoadingPromotions(false);
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const customerId = selectedCustomer?.id;
      const res = await productApi.getPaged({
        categoryId,
        brandId,
        search,
        tag,
        sortBy: sortBy === 'default' ? undefined : sortBy,
        agencyId: agencyId ?? undefined,
        customerId,
        page: 0,
        size: 100,
      });
      setProducts(res.content || []);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product: ProductDTO) => {
    addItem(product);
    Alert.alert('Đã thêm', `${product.name} đã thêm vào giỏ hàng`);
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#2563eb" /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.sortBarWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortBar}>
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.sortPill, active && styles.sortPillActive]}
                onPress={() => setSortBy(opt.key)}
              >
                {opt.key === 'rating_desc' && (
                  <Ionicons name="star" size={12} color={active ? '#fff' : '#F59E0B'} />
                )}
                {opt.key === 'favorite_desc' && (
                  <Ionicons name="heart" size={12} color={active ? '#fff' : '#e11d48'} />
                )}
                <Text style={[styles.sortPillText, active && styles.sortPillTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        data={products}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <ProductCardHorizontal
            product={item}
            onPress={(p) => navigation.navigate('ProductDetail', { productId: p.id })}
            onAddToCart={handleAddToCart}
          />
        )}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          (!isStaff || canViewPromotions) ? (
            <PromotionStrip
              promotions={promotions}
              loading={loadingPromotions}
              onViewAll={() => navigation.navigate('Promotions')}
            />
          ) : undefined
        }
        ListEmptyComponent={
          <Text style={styles.empty}>Không có sản phẩm nào</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  sortBarWrapper: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingVertical: Spacing.sm,
  },
  sortBar: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  sortPillText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  sortPillTextActive: {
    color: Colors.white,
  },
  list: { padding: 8 },
  empty: { textAlign: 'center', marginTop: 60, fontSize: 16, color: '#9ca3af' },
});
