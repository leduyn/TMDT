'use client'
import { useEffect } from 'react'
import { useStore } from '@/store/useStore'
import { useCategories } from '@/hooks/useCategories'
import { useProducts } from '@/hooks/useProducts'
import Scene from '@/components/3d/Scene'
import Navbar from '@/components/ui/Navbar'
import SidebarHUD from '@/components/ui/SidebarHUD'
import ProductPanel from '@/components/ui/ProductPanel'
import CartSummary from '@/components/ui/CartSummary'
import LoadingScreen from '@/components/ui/LoadingScreen'

export default function ShowroomPage() {
  const { categories, loading: catLoading } = useCategories()
  const { products, loading: prodLoading } = useProducts()
  const loading = useStore((s) => s.loading)
  const setLoading = useStore((s) => s.setLoading)

  useEffect(() => {
    if (!catLoading && !prodLoading) {
      const timer = setTimeout(() => setLoading(false), 800)
      return () => clearTimeout(timer)
    }
  }, [catLoading, prodLoading, setLoading])

  return (
    <>
      {loading && <LoadingScreen />}
      <Scene categories={categories} products={products} />
      <Navbar />
      <SidebarHUD categories={categories} />
      <ProductPanel />
      <CartSummary />
    </>
  )
}
