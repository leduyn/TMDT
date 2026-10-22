'use client'
import { useEffect, useState } from 'react'
import { fetchJSON } from '@/lib/api'
import type { ProductDTO } from '@/types'

export function useProducts() {
  const [products, setProducts] = useState<ProductDTO[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchJSON<ProductDTO[]>('/api/products')
      .then((data) => setProducts(data || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }, [])

  return { products, loading }
}
