'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ShoppingCart, Info, DollarSign } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { formatPrice, getPriceForQuantity, getBestPrice } from '@/lib/utils'
import type { ProductDTO } from '@/types'

export default function ProductPanel() {
  const selectedProduct = useStore((s) => s.selectedProduct)
  const panelOpen = useStore((s) => s.panelOpen)
  const setPanelOpen = useStore((s) => s.setPanelOpen)
  const addToCart = useStore((s) => s.addToCart)
  const selectedQuantity = useStore((s) => s.selectedQuantity)
  const setSelectedQuantity = useStore((s) => s.setSelectedQuantity)

  const closePanel = () => { setPanelOpen(false); useStore.getState().selectProduct(null) }

  const product = selectedProduct as ProductDTO | null
  const tierPrices = product?.tierPrices || []
  const currentPrice = product ? getPriceForQuantity(product, selectedQuantity) : 0
  const bestPrice = product ? getBestPrice(product) : 0

  return (
    <AnimatePresence>
      {panelOpen && product && (
        <motion.div
          initial={{ x: 400, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 400, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="fixed right-0 top-0 h-full w-[380px] max-w-[90vw] z-50 glass-strong border-l border-white/10"
        >
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <h2 className="text-sm font-mono tracking-wider text-white/70">CHI TIẾT SẢN PHẨM</h2>
              <button onClick={closePanel} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-4 h-4 text-white/60" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {product.imageUrl && (
                <div className="w-full aspect-square rounded-xl overflow-hidden glass flex items-center justify-center">
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                </div>
              )}

              <div>
                <h3 className="text-lg font-semibold text-white/90">{product.name}</h3>
                <div className="flex items-baseline gap-2 mt-2">
                  <p className="text-2xl font-mono text-neon-cyan font-bold">{formatPrice(currentPrice)}</p>
                  {tierPrices.length > 0 && (
                    <span className="text-xs text-white/40">/ {tierPrices.find(t => t.quantity === selectedQuantity)?.quantity ?? selectedQuantity} cái</span>
                  )}
                </div>
              </div>

              {tierPrices.length > 0 && (
                <div className="glass rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-white/50 text-xs font-mono">
                    <Info className="w-3.5 h-3.5" />
                    CHỌN GÓI SỐ LƯỢNG
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {tierPrices.map((tier) => {
                      const isSelected = tier.quantity === selectedQuantity
                      return (
                        <button
                          key={tier.quantity}
                          onClick={() => setSelectedQuantity(tier.quantity)}
                          className={`glass px-3 py-2 rounded-lg text-center transition-all ${
                            isSelected ? 'neon-glow-cyan border border-neon-cyan/50' : 'hover:bg-white/10'
                          }`}
                        >
                          <p className="text-sm font-mono text-white/80">{tier.quantity} cái</p>
                          <p className={`text-xs font-mono ${isSelected ? 'text-neon-cyan' : 'text-white/50'}`}>
                            {formatPrice(tier.price)}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                  <div className="text-xs text-white/30 mt-1">
                    Giảm đến: {Math.round((1 - bestPrice / currentPrice) * 100)}% so với giá lẻ
                  </div>
                </div>
              )}

              {product.description && (
                <div className="glass rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-white/50 text-xs font-mono">
                    <Info className="w-3.5 h-3.5" />
                    MÔ TẢ
                  </div>
                  <p className="text-sm text-white/70 leading-relaxed">{product.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="glass rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center gap-2 text-white/40 text-[10px] font-mono">
                    <DollarSign className="w-3 h-3" />
                    TỒN KHO
                  </div>
                  <p className="text-sm text-white/80 font-mono">{product.stockQuantity}</p>
                </div>
                <div className="glass rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center gap-2 text-white/40 text-[10px] font-mono">
                    <Info className="w-3 h-3" />
                    ĐƠN VỊ
                  </div>
                  <p className="text-sm text-white/80 font-mono">{product.unit || 'cái'}</p>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/10">
              <button
                onClick={() => { addToCart(product, selectedQuantity); closePanel() }}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-neon-cyan to-neon-purple text-space font-semibold py-3 rounded-xl hover:opacity-90 transition-all neon-glow-cyan"
              >
                <ShoppingCart className="w-5 h-5" />
                THÊM VÀO GIỎ ({selectedQuantity})
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
