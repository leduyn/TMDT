import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { productApi } from '../../api/product';
import { promotionApi } from '../../api/promotion';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useBuyer } from '../../context/BuyerContext';
import { ProductCardHorizontal } from '../../components/ProductCardHorizontal';
import { PromotionStrip } from '../../components/PromotionStrip';
import type { ProductDTO, PromotionDTO } from '../../types';

export function ProductListScreen({ route, navigation }: any) {
  const { categoryId, categoryName, brandId, brandName } = route.params || {};
  const { agencyId, isStaff, canViewPromotions } = useAuth();
  const { addItem } = useCart();
  const { selectedCustomer } = useBuyer();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [promotions, setPromotions] = useState<PromotionDTO[]>([]);
  const [loadingPromotions, setLoadingPromotions] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    navigation.setOptions({ title: categoryName || brandName || 'Sản phẩm' });
    loadProducts();
    loadPromotions();
  }, [selectedCustomer?.id]);

  const loadPromotions = async () => {
    try {
      const data = await promotionApi.getForAgencyAndPlatform(agencyId ?? undefined);
      setPromotions(data);
    } catch {} finally {
      setLoadingPromotions(false);
    }
  };

  const loadProducts = async () => {
    try {
      const customerId = selectedCustomer?.id;
      let data;
      if (categoryId) {
        data = await productApi.getByParentCategory(categoryId, agencyId ?? undefined, customerId);
      } else if (brandId) {
        const res = await productApi.getByBrandPaged(brandId, agencyId ?? undefined, 0, 100, customerId);
        data = res.content;
      } else {
        data = await productApi.getAll(agencyId ?? undefined, customerId);
      }
      setProducts(data);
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
          ) : null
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
  list: { padding: 8 },
  empty: { textAlign: 'center', marginTop: 60, fontSize: 16, color: '#9ca3af' },
});
