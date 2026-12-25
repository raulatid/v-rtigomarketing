import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { WATER_LEVEL } from '../format'
import { BLOCKS, offBlock } from './boatPlan'
import { castSardine } from './sardine'

describe('the sardine', () => {
  const [fine, plain] = [castSardine(true), castSardine(false)]
  it('stands out of the water as the real one does: a head of over two metres and a tail of over three', () => {
    for (const geometry of [fine, plain]) {
      geometry.computeBoundingBox()
      const { min, max } = geometry.boundingBox!, { position } = geometry.attributes as Record<string, THREE.BufferAttribute>
      expect(max.x - min.x).toBeGreaterThan(22)
      expect(max.x - min.x).toBeLessThan(25)
      expect(max.y - WATER_LEVEL).toBeCloseTo(3.44, 1)
      let head = -Infinity
      for (let i = 0; i < position!.count; i += 1) if (position!.getX(i) < -180) head = Math.max(head, position!.getY(i))
      expect(head - WATER_LEVEL).toBeGreaterThan(2.1)
      expect(head - WATER_LEVEL).toBeLessThan(2.8)
    }
  })
  it('is all of it inside what the boat keeps off', () => {
    const { position } = fine.attributes as Record<string, THREE.BufferAttribute>
    for (let i = 0; i < position!.count; i += 1) {
      if (position!.getY(i) < WATER_LEVEL) continue
      expect(offBlock(position!.getX(i), position!.getZ(i), BLOCKS[0]!).far).toBeLessThan(0.25)
    }
  })
  it('costs the city little, and is whole only for whoever goes by it', () => {
    expect(plain!.index!.count / 3).toBeLessThan(1500)
    expect(fine!.index!.count / 3).toBeLessThan(16000)
  })
})
