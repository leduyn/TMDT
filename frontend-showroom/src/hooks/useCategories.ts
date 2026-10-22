'use client'
import { useEffect, useState } from 'react'
import { fetchJSON } from '@/lib/api'
import type { CategoryDTO } from '@/types'

export function useCategories() {
  const [categories, setCategories] = useState<CategoryDTO[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchJSON<CategoryDTO[]>('/api/categories')
      .then((data) => setCategories(data || []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false))
  }, [])

  return { categories, loading }
}
