'use client'
import { Html } from '@react-three/drei'
import Product3D from './Product3D'
import type { ShelfData } from '@/types'

interface Props {
  shelf: ShelfData
  onCategoryClick: (categoryId: number) => void
}

export default function Shelf({ shelf, onCategoryClick }: Props) {
  const { category, products, position } = shelf

  return (
    <group position={position}>
      <Html
        position={[0, 3, 0]}
        center
        distanceFactor={16}
        style={{ pointerEvents: 'auto', userSelect: 'none' }}
      >
        <button
          onClick={() => onCategoryClick(category.id)}
          className="px-4 py-1.5 rounded-full glass border border-neon-cyan/40 bg-space/80 shadow-[0_0_15px_rgba(0,242,254,0.3)] hover:border-neon-cyan hover:shadow-[0_0_20px_rgba(0,242,254,0.6)] backdrop-blur-md transition-all cursor-pointer"
        >
          <span className="text-neon-cyan font-mono font-bold tracking-widest text-sm whitespace-nowrap uppercase">
            {category.name}
          </span>
        </button>
      </Html>
      <group>
        {products.slice(0, 10).map((product, idx) => {
          const row = Math.floor(idx / 5)
          const col = idx % 5
          const offsetX = (col - 2) * 1.8
          const offsetZ = row * (-1.8)
          return (
            <Product3D
              key={product.id}
              product={product}
              position={[offsetX, 0, offsetZ]}
              categoryName={category.name}
            />
          )
        })}
      </group>
    </group>
  )
}
