'use client'
import { ShoppingCart, Hexagon } from 'lucide-react'
import { useStore } from '@/store/useStore'

export default function Navbar() {
  const cartCount = useStore((s) => s.cartCount())
  const setPanelOpen = useStore((s) => s.setPanelOpen)

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
      <div className="flex items-center justify-between px-6 h-14">
        <div className="flex items-center gap-3">
          <Hexagon className="w-6 h-6 text-neon-cyan" />
          <span className="text-lg font-bold tracking-wider text-white/90 font-mono">
            SHOWROOM<span className="text-neon-cyan">_3D</span>
          </span>
        </div>
        <button
          onClick={() => setPanelOpen(true)}
          className="relative flex items-center gap-2 glass-strong px-4 py-2 rounded-xl hover:bg-white/10 transition-all"
        >
          <ShoppingCart className="w-5 h-5 text-neon-cyan" />
          <span className="text-sm text-white/80">Giỏ hàng</span>
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-neon-cyan text-space text-[10px] font-bold flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </nav>
  )
}
