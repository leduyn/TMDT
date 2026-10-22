'use client'
import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Html } from '@react-three/drei'
import * as THREE from 'three'
import type { ProductDTO } from '@/types'
import { formatPrice, getGeometryForCategory } from '@/lib/utils'
import { useStore } from '@/store/useStore'

interface Props {
  product: ProductDTO
  position: [number, number, number]
  categoryName: string
}

function Shape({ shape }: { shape: string }) {
  switch (shape) {
    case 'torusKnot': return <torusKnotGeometry args={[0.5, 0.2, 64, 8]} />
    case 'box': return <boxGeometry args={[0.7, 0.7, 0.7]} />
    case 'dodecahedron': return <dodecahedronGeometry args={[0.5]} />
    case 'icosahedron': return <icosahedronGeometry args={[0.5]} />
    case 'torus': return <torusGeometry args={[0.5, 0.2, 16, 32]} />
    default: return <sphereGeometry args={[0.5, 32, 32]} />
  }
}

export default function Product3D({ product, position, categoryName }: Props) {
  const meshRef = useRef<THREE.Mesh>(null!)
  const [hovered, setHovered] = useState(false)
  const selectProduct = useStore((s) => s.selectProduct)
  const { shape, color } = getGeometryForCategory(categoryName)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    meshRef.current.rotation.x = Math.sin(t * 0.3 + position[0]) * 0.2
    meshRef.current.rotation.y += 0.008
  })

  return (
    <Float speed={1.2} rotationIntensity={0.3} floatIntensity={0.4}>
      <mesh
        ref={meshRef}
        position={position}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => { e.stopPropagation(); selectProduct(product) }}
      >
        <Shape shape={shape} />
        <meshStandardMaterial
          color={color}
          emissive={hovered ? color : '#000000'}
          emissiveIntensity={hovered ? 0.5 : 0.08}
          metalness={0.6}
          roughness={0.2}
          transparent
          opacity={0.92}
        />
      </mesh>
      {hovered && (
        <Html distanceFactor={2.5} center style={{ pointerEvents: 'none' }}>
          <div className="glass px-3 py-1.5 rounded-lg text-center min-w-[120px]">
            <p className="text-xs text-white/90 font-medium truncate max-w-[140px]">{product.name}</p>
            <p className="text-xs text-neon-cyan font-mono mt-0.5">{formatPrice(product.basePrice)}</p>
          </div>
        </Html>
      )}
    </Float>
  )
}
