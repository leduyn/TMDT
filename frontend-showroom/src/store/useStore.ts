import { create } from 'zustand'
import type { ProductDTO } from '@/types'

interface CartItem {
  product: ProductDTO
  quantity: number
  pricePerUnit: number
}

interface StoreState {
  cameraTarget: 'overview' | { categoryId: number }
  focusedCategory: number | null
  cart: CartItem[]
  selectedProduct: ProductDTO | null
  selectedQuantity: number
  panelOpen: boolean
  loading: boolean

  selectProduct: (product: ProductDTO | null) => void
  setPanelOpen: (open: boolean) => void
  addToCart: (product: ProductDTO, quantity?: number) => void
  removeFromCart: (productId: number) => void
  updateQuantity: (productId: number, quantity: number) => void
  clearCart: () => void
  setSelectedQuantity: (qty: number) => void
  setLoading: (loading: boolean) => void
  setCameraTarget: (target: 'overview' | { categoryId: number }) => void
  setFocusedCategory: (id: number | null) => void
  cartCount: () => number
  cartTotal: () => number
}

export const useStore = create<StoreState>((set, get) => ({
  cameraTarget: 'overview',
  focusedCategory: null,
  cart: [],
  selectedProduct: null,
  selectedQuantity: 1,
  panelOpen: false,
  loading: true,

  selectProduct: (product) => set({ selectedProduct: product, panelOpen: !!product }),
  setPanelOpen: (open) => set({ panelOpen: open }),

  addToCart: (product, quantity) => {
    const qty = quantity || get().selectedQuantity
    const pricePerUnit = product.tierPrices && product.tierPrices.length > 0
      ? (product.tierPrices.find((t) => t.quantity === qty)?.price ?? product.basePrice)
      : (product.appliedPrice ?? product.basePrice)
    set((state) => {
      const existing = state.cart.find((item) => item.product.id === product.id)
      if (existing) {
        return {
          cart: state.cart.map((item) =>
            item.product.id === product.id ? { ...item, quantity: item.quantity + qty } : item
          ),
        }
      }
      return { cart: [...state.cart, { product, quantity: qty, pricePerUnit }] }
    })
  },

  removeFromCart: (productId) =>
    set((state) => ({
      cart: state.cart.filter((item) => item.product.id !== productId),
    })),

  updateQuantity: (productId, quantity) =>
    set((state) => ({
      cart: quantity <= 0
        ? state.cart.filter((item) => item.product.id !== productId)
        : state.cart.map((item) =>
            item.product.id === productId ? { ...item, quantity } : item
          ),
    })),

  clearCart: () => set({ cart: [] }),
  setSelectedQuantity: (qty) => set({ selectedQuantity: qty }),
  setLoading: (loading) => set({ loading }),
  setCameraTarget: (target) => set({ cameraTarget: target }),
  setFocusedCategory: (id) => set({ focusedCategory: id }),
  cartCount: () => get().cart.reduce((sum, item) => sum + item.quantity, 0),
  cartTotal: () =>
    get().cart.reduce((sum, item) => sum + item.pricePerUnit * item.quantity, 0),
}))
