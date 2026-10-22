'use client'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Preload } from '@react-three/drei'
import * as THREE from 'three'
import FloorGrid from './FloorGrid'
import Shelf from './Shelf'
import { useStore } from '@/store/useStore'
import type { ShelfData, CameraTarget } from '@/types'
import type { ProductDTO, CategoryDTO } from '@/types'

function CameraController() {
  const cameraTarget = useStore((s) => s.cameraTarget)
  const { camera } = useThree()
  const targetPos = useRef(new THREE.Vector3(0, 6, 14))
  const targetLook = useRef(new THREE.Vector3(0, 0, 0))

  useEffect(() => {
    if (cameraTarget === 'overview') {
      targetPos.current.set(0, 6, 14)
      targetLook.current.set(0, 0, 0)
    } else if (typeof cameraTarget === 'object') {
      const idx = cameraTarget.categoryId
      const shelfX = (idx % 5) * 7 - 14
      targetPos.current.set(shelfX * 0.3, 2, 4)
      targetLook.current.set(shelfX * 0.2, 0, 0)
    }
  }, [cameraTarget])

  useFrame(() => {
    camera.position.lerp(targetPos.current, 0.04)
    const lookTarget = new THREE.Vector3().lerpVectors(camera.position, targetLook.current, 0.5)
    camera.lookAt(lookTarget)
  })

  return null
}

function SceneContent({ shelves }: { shelves: ShelfData[] }) {
  const setFocusedCategory = useStore((s) => s.setFocusedCategory)
  const setCameraTarget = useStore((s) => s.setCameraTarget)

  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[5, 10, 5]} intensity={0.5} color="#4facfe" />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} color="#00f2fe" />
      <pointLight position={[0, 3, 0]} intensity={0.4} color="#00f2fe" />
      <fog attach="fog" args={['#030303', 20, 50]} />
      <FloorGrid />
      <CameraController />
      {shelves.map((shelf, idx) => (
        <Shelf
          key={shelf.category.id}
          shelf={shelf}
          onCategoryClick={(id) => {
            setFocusedCategory(id)
            setCameraTarget({ categoryId: id })
          }}
        />
      ))}
    </>
  )
}

interface Props {
  categories: CategoryDTO[]
  products: ProductDTO[]
}

export default function Scene({ categories, products }: Props) {
  const shelves: ShelfData[] = useMemo(() => {
    const cols = 5
    return categories.slice(0, 8).map((cat, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const x = col * 7 - 14
      const z = row * (-8) - 4
      return {
        category: cat,
        products: products.filter((p) => p.categoryId === cat.id),
        position: [x, 0, z] as [number, number, number],
      }
    })
  }, [categories, products])

  return (
    <div className="w-screen h-screen fixed inset-0">
      <Canvas
        camera={{ position: [0, 6, 14], fov: 50, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#030303']} />
        <SceneContent shelves={shelves} />
        <Preload all />
      </Canvas>
    </div>
  )
}
