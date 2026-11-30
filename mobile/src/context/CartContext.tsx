import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ProductDTO, CartItem, BuyerCart, CartsByBuyerMap, CustomerDTO } from '../types';
import { calculateProductPrice } from '../utils';
import { useBuyer } from './BuyerContext';
import { useAuth } from './AuthContext';

export interface CartContextType {
  // Trạng thái đa giỏ hàng
  cartsByBuyer: CartsByBuyerMap;
  activeBuyerCart: BuyerCart | null;
  activeBuyerId: number | null;

  // Thao tác giỏ hàng
  addItem: (product: ProductDTO, quantity?: number, targetBuyer?: CustomerDTO | null) => Promise<void>;
  removeItem: (productId: number, buyerId?: number | null) => Promise<void>;
  updateQuantity: (productId: number, quantity: number, buyerId?: number | null) => Promise<void>;
  toggleSelectItem: (productId: number, buyerId?: number | null) => void;
  selectAllItems: (selected: boolean, buyerId?: number | null) => void;
  clearCheckedItems: (buyerId?: number | null) => Promise<void>;
  clearBuyerCart: (buyerId?: number | null) => Promise<void>;
  clearCart: () => Promise<void>;

  // Thống kê & tương thích ngược
  items: CartItem[]; // Items của giỏ active hiện tại
  totalItems: number; // Tổng số lượng trong giỏ active
  totalAmount: number; // Tổng tiền các sản phẩm ĐƯỢC CHỌN trong giỏ active
  totalActiveSelectedCount: number; // Số lượng món được tích chọn trong giỏ active
  totalAllCartsCount: number; // Số lượng giỏ hàng đang có sản phẩm (>0)
  totalAllItemsCount: number; // Tổng sản phẩm trên toàn bộ các giỏ (cho Notification Badge)
  loading: boolean;
}

const CartContext = createContext<CartContextType>({} as CartContextType);

const STORAGE_KEY_V2 = '@tmdt_carts_by_buyer_v2';
const LEGACY_CART_KEY = 'cart_items';

export const getBuyerKey = (buyerId: number | null | undefined): string => {
  return buyerId ? `buyer_${buyerId}` : 'buyer_self';
};

export const createDefaultBuyerCart = (buyer: CustomerDTO | null): BuyerCart => {
  return {
    buyerId: buyer?.id ?? null,
    buyerName: buyer
      ? (buyer.organizationName || buyer.receiverName || `Khách hàng #${buyer.id}`)
      : 'Khách lẻ / Đơn tự mua',
    buyerCode: buyer?.code,
    buyerTaxCode: buyer?.taxCode,
    buyerPhone: buyer?.receiverPhone,
    buyerAddress: buyer?.shippingAddress || buyer?.billingAddress,
    items: [],
    updatedAt: Date.now(),
  };
};

// Kiểm tra xem item có được thêm hôm nay hay không (Smart Selection)
export const isAddedToday = (timestamp?: number): boolean => {
  if (!timestamp) return true;
  const itemDate = new Date(timestamp);
  const today = new Date();
  return (
    itemDate.getDate() === today.getDate() &&
    itemDate.getMonth() === today.getMonth() &&
    itemDate.getFullYear() === today.getFullYear()
  );
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { selectedCustomer } = useBuyer();
  const { user, agencyId, agencyType, isAuthenticated } = useAuth();
  const [cartsByBuyer, setCartsByBuyer] = useState<CartsByBuyerMap>({});
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false);

  const isRetail = agencyType === 'RETAIL';
  const effectiveUserId = user?.id || agencyId;
  const userStorageKey = effectiveUserId
    ? `@tmdt_carts_v3_user_${effectiveUserId}`
    : '@tmdt_carts_v3_guest';

  const activeBuyerId = isRetail ? null : (selectedCustomer?.id ?? null);
  const activeBuyerKey = getBuyerKey(activeBuyerId);

  // Khôi phục dữ liệu từ AsyncStorage theo từng tài khoản
  useEffect(() => {
    let isMounted = true;
    const loadCarts = async () => {
      try {
        if (!isAuthenticated) {
          if (isMounted) {
            setCartsByBuyer({});
            setLoading(false);
          }
          return;
        }

        const stored = await AsyncStorage.getItem(userStorageKey);
        if (stored) {
          let parsed: CartsByBuyerMap = JSON.parse(stored);
          if (isRetail) {
            parsed = {
              buyer_self: parsed.buyer_self || createDefaultBuyerCart(null),
            };
          }
          if (isMounted) setCartsByBuyer(parsed);
        } else {
          // Kiểm tra xem có giỏ hàng phiên bản cũ cần migrate không
          const legacyV2 = await AsyncStorage.getItem(STORAGE_KEY_V2);
          if (legacyV2) {
            let parsedV2: CartsByBuyerMap = JSON.parse(legacyV2);
            if (isRetail) {
              parsedV2 = {
                buyer_self: parsedV2.buyer_self || createDefaultBuyerCart(null),
              };
            }
            if (isMounted) setCartsByBuyer(parsedV2);
            await AsyncStorage.setItem(userStorageKey, JSON.stringify(parsedV2));
          } else {
            const legacy = await AsyncStorage.getItem(LEGACY_CART_KEY);
            if (legacy) {
              const legacyItems: any[] = JSON.parse(legacy);
              if (Array.isArray(legacyItems) && legacyItems.length > 0) {
                const migratedItems: CartItem[] = legacyItems.map(item => ({
                  ...item,
                  addedAt: item.addedAt || Date.now(),
                  selected: item.selected ?? true,
                }));
                const initialCarts: CartsByBuyerMap = {
                  buyer_self: {
                    buyerId: null,
                    buyerName: 'Khách lẻ / Đơn tự mua',
                    items: migratedItems,
                    updatedAt: Date.now(),
                  },
                };
                if (isMounted) setCartsByBuyer(initialCarts);
                await AsyncStorage.setItem(userStorageKey, JSON.stringify(initialCarts));
              }
            } else {
              if (isMounted) setCartsByBuyer({});
            }
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải giỏ hàng từ storage:', err);
      } finally {
        if (isMounted) {
          loadedRef.current = true;
          setLoading(false);
        }
      }
    };

    loadCarts();
    return () => {
      isMounted = false;
    };
  }, [userStorageKey, isAuthenticated, isRetail]);

  // Lưu tự động vào AsyncStorage theo đúng tài khoản đăng nhập
  const persistCarts = useCallback(async (newCarts: CartsByBuyerMap) => {
    try {
      const cartsToSave = isRetail
        ? { buyer_self: newCarts.buyer_self || createDefaultBuyerCart(null) }
        : newCarts;
      await AsyncStorage.setItem(userStorageKey, JSON.stringify(cartsToSave));
    } catch (err) {
      console.error('Lỗi khi lưu giỏ hàng vào storage:', err);
    }
  }, [userStorageKey, isRetail]);

  // Lấy hoặc khởi tạo giỏ hàng của người mua đang chọn
  const activeBuyerCart = useMemo(() => {
    const existing = cartsByBuyer[activeBuyerKey];
    if (existing) return existing;
    return createDefaultBuyerCart(selectedCustomer);
  }, [cartsByBuyer, activeBuyerKey, selectedCustomer]);

  // 1. Thêm sản phẩm vào giỏ hàng
  const addItem = useCallback(
    async (product: ProductDTO, quantity = 1, targetBuyer?: CustomerDTO | null) => {
      const buyerToUse = isRetail ? null : (targetBuyer !== undefined ? targetBuyer : selectedCustomer);
      const bKey = getBuyerKey(buyerToUse?.id);

      setCartsByBuyer(prev => {
        const buyerCart = prev[bKey] ? { ...prev[bKey] } : createDefaultBuyerCart(buyerToUse);
        const currentItems = [...buyerCart.items];
        const existingIdx = currentItems.findIndex(i => i.product.id === product.id);

        if (existingIdx >= 0) {
          const item = currentItems[existingIdx];
          currentItems[existingIdx] = {
            ...item,
            quantity: item.quantity + quantity,
            product, // Cập nhật thông tin giá mới nhất
            selected: true, // Khi thêm lại thì tự động tích chọn
            addedAt: Date.now(),
          };
        } else {
          currentItems.push({
            product,
            quantity,
            selected: true,
            addedAt: Date.now(),
          });
        }

        const updatedCart: BuyerCart = {
          ...buyerCart,
          buyerName: buyerToUse
            ? (buyerToUse.organizationName || buyerToUse.receiverName || `Khách hàng #${buyerToUse.id}`)
            : 'Khách lẻ / Đơn tự mua',
          buyerCode: buyerToUse?.code,
          buyerTaxCode: buyerToUse?.taxCode,
          buyerPhone: buyerToUse?.receiverPhone,
          buyerAddress: buyerToUse?.shippingAddress || buyerToUse?.billingAddress,
          items: currentItems,
          updatedAt: Date.now(),
        };

        const next = { ...prev, [bKey]: updatedCart };
        persistCarts(next);
        return next;
      });
    },
    [selectedCustomer, persistCarts, isRetail]
  );

  // 2. Xóa 1 sản phẩm
  const removeItem = useCallback(
    async (productId: number, buyerId?: number | null) => {
      const bKey = getBuyerKey(buyerId !== undefined ? buyerId : activeBuyerId);
      setCartsByBuyer(prev => {
        const cart = prev[bKey];
        if (!cart) return prev;
        const updatedItems = cart.items.filter(i => i.product.id !== productId);
        const next = {
          ...prev,
          [bKey]: {
            ...cart,
            items: updatedItems,
            updatedAt: Date.now(),
          },
        };
        persistCarts(next);
        return next;
      });
    },
    [activeBuyerId, persistCarts]
  );

  // 3. Cập nhật số lượng
  const updateQuantity = useCallback(
    async (productId: number, quantity: number, buyerId?: number | null) => {
      const bKey = getBuyerKey(buyerId !== undefined ? buyerId : activeBuyerId);
      if (quantity <= 0) {
        removeItem(productId, buyerId);
        return;
      }
      setCartsByBuyer(prev => {
        const cart = prev[bKey];
        if (!cart) return prev;
        const updatedItems = cart.items.map(i =>
          i.product.id === productId ? { ...i, quantity } : i
        );
        const next = {
          ...prev,
          [bKey]: {
            ...cart,
            items: updatedItems,
            updatedAt: Date.now(),
          },
        };
        persistCarts(next);
        return next;
      });
    },
    [activeBuyerId, removeItem, persistCarts]
  );

  // 4. Toggle chọn sản phẩm (Checkbox)
  const toggleSelectItem = useCallback(
    (productId: number, buyerId?: number | null) => {
      const bKey = getBuyerKey(buyerId !== undefined ? buyerId : activeBuyerId);
      setCartsByBuyer(prev => {
        const cart = prev[bKey];
        if (!cart) return prev;
        const updatedItems = cart.items.map(i =>
          i.product.id === productId ? { ...i, selected: !i.selected } : i
        );
        const next = {
          ...prev,
          [bKey]: {
            ...cart,
            items: updatedItems,
            updatedAt: Date.now(),
          },
        };
        persistCarts(next);
        return next;
      });
    },
    [activeBuyerId, persistCarts]
  );

  // 5. Chọn / bỏ chọn tất cả sản phẩm trong giỏ của người mua
  const selectAllItems = useCallback(
    (selected: boolean, buyerId?: number | null) => {
      const bKey = getBuyerKey(buyerId !== undefined ? buyerId : activeBuyerId);
      setCartsByBuyer(prev => {
        const cart = prev[bKey];
        if (!cart) return prev;
        const updatedItems = cart.items.map(i => ({ ...i, selected }));
        const next = {
          ...prev,
          [bKey]: {
            ...cart,
            items: updatedItems,
            updatedAt: Date.now(),
          },
        };
        persistCarts(next);
        return next;
      });
    },
    [activeBuyerId, persistCarts]
  );

  // 6. Xóa chỉ những mặt hàng đã được tích chọn (sau khi đặt hàng thành công)
  const clearCheckedItems = useCallback(
    async (buyerId?: number | null) => {
      const bKey = getBuyerKey(buyerId !== undefined ? buyerId : activeBuyerId);
      setCartsByBuyer(prev => {
        const cart = prev[bKey];
        if (!cart) return prev;
        const remainingItems = cart.items.filter(i => !i.selected);
        const next = {
          ...prev,
          [bKey]: {
            ...cart,
            items: remainingItems,
            updatedAt: Date.now(),
          },
        };
        persistCarts(next);
        return next;
      });
    },
    [activeBuyerId, persistCarts]
  );

  // 7. Xóa toàn bộ giỏ hàng của một người mua
  const clearBuyerCart = useCallback(
    async (buyerId?: number | null) => {
      const bKey = getBuyerKey(buyerId !== undefined ? buyerId : activeBuyerId);
      setCartsByBuyer(prev => {
        const next = { ...prev };
        if (next[bKey]) {
          next[bKey] = {
            ...next[bKey],
            items: [],
            updatedAt: Date.now(),
          };
        }
        persistCarts(next);
        return next;
      });
    },
    [activeBuyerId, persistCarts]
  );

  // 8. Clear giỏ hàng hiện tại (backward compatible)
  const clearCart = useCallback(async () => {
    await clearBuyerCart(activeBuyerId);
  }, [clearBuyerCart, activeBuyerId]);

  // Items của active buyer
  const activeItems = useMemo(() => {
    return activeBuyerCart?.items ?? [];
  }, [activeBuyerCart]);

  // Tổng số lượng item trong active cart
  const totalItems = useMemo(() => {
    return activeItems.reduce((sum, i) => sum + i.quantity, 0);
  }, [activeItems]);

  // Số lượng món được tích chọn trong active cart
  const totalActiveSelectedCount = useMemo(() => {
    return activeItems.filter(i => i.selected).reduce((sum, i) => sum + i.quantity, 0);
  }, [activeItems]);

  // Tổng tiền của các sản phẩm ĐƯỢC CHỌN trong active cart
  const totalAmount = useMemo(() => {
    return activeItems
      .filter(i => i.selected)
      .reduce((sum, i) => {
        const pricing = calculateProductPrice(i.product, i.quantity);
        return sum + (pricing.totalPrice > 0 ? pricing.totalPrice : 0);
      }, 0);
  }, [activeItems]);

  // Tổng số giỏ hàng có sản phẩm (> 0)
  const totalAllCartsCount = useMemo(() => {
    if (isRetail) {
      const selfCart = cartsByBuyer.buyer_self;
      return selfCart && selfCart.items && selfCart.items.length > 0 ? 1 : 0;
    }
    return Object.values(cartsByBuyer).filter(cart => cart.items && cart.items.length > 0).length;
  }, [cartsByBuyer, isRetail]);

  // Tổng tất cả sản phẩm trên toàn bộ các giỏ hàng (phục vụ Notification Badge trên Tab Bar)
  const totalAllItemsCount = useMemo(() => {
    if (isRetail) {
      const selfCart = cartsByBuyer.buyer_self;
      return selfCart && selfCart.items ? selfCart.items.reduce((sum, i) => sum + i.quantity, 0) : 0;
    }
    return Object.values(cartsByBuyer).reduce((sum, cart) => {
      const cartSum = cart.items ? cart.items.reduce((cSum, i) => cSum + i.quantity, 0) : 0;
      return sum + cartSum;
    }, 0);
  }, [cartsByBuyer, isRetail]);

  return (
    <CartContext.Provider
      value={{
        cartsByBuyer,
        activeBuyerCart,
        activeBuyerId,
        addItem,
        removeItem,
        updateQuantity,
        toggleSelectItem,
        selectAllItems,
        clearCheckedItems,
        clearBuyerCart,
        clearCart,
        items: activeItems,
        totalItems,
        totalAmount,
        totalActiveSelectedCount,
        totalAllCartsCount,
        totalAllItemsCount,
        loading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
