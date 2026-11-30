import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { favoriteApi } from '../../api/favorite';
import { useAuth } from '../../context/AuthContext';
import { useBuyer } from '../../context/BuyerContext';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { ProductCardHorizontal } from '../../components/ProductCardHorizontal';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius } from '../../theme';
import type { ProductDTO } from '../../types';

export function FavoriteProductsScreen({ navigation }: any) {
  const { agencyId } = useAuth();
  const { selectedCustomer } = useBuyer();
  const { addItem } = useCart();
  const { toggleFavorite, refreshFavorites } = useFavorites();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFavorites = useCallback(async () => {
    try {
      const data = await favoriteApi.getFavorites(agencyId ?? undefined, selectedCustomer?.id);
      setProducts(data || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [agencyId, selectedCustomer?.id]);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
      refreshFavorites();
    }, [loadFavorites, refreshFavorites])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadFavorites(), refreshFavorites()]);
    setRefreshing(false);
  };

  const handleToggle = async (product: ProductDTO) => {
    const res = await toggleFavorite(product.id);
    if (res && !res.favorited) {
      setProducts(prev => prev.filter(p => p.id !== product.id));
    }
  };

  const handleAddToCart = (product: ProductDTO) => {
    addItem(product, product.minPurchaseQuantity || 1);
    Alert.alert('Thành công', `Đã thêm ${product.name} vào giỏ hàng`);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={products.length === 0 ? styles.emptyListContent : styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />
        }
        renderItem={({ item }) => (
          <View style={styles.cardWrap}>
            <ProductCardHorizontal
              product={item}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
              onAddToCart={handleAddToCart}
              onToggleFavorite={handleToggle}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="heart-outline" size={44} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Chưa có sản phẩm yêu thích</Text>
            <Text style={styles.emptySubtitle}>
              Nhấn biểu tượng trái tim trên sản phẩm bạn quan tâm để lưu lại và xem nhanh tại đây.
            </Text>
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => navigation.navigate('ProductList', {})}
              activeOpacity={0.85}
            >
              <Text style={styles.exploreBtnText}>Khám phá sản phẩm</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: 32,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  cardWrap: {
    marginBottom: Spacing.sm,
  },
  emptyBox: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyIconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#FFF1F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  exploreBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  exploreBtnText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
});
