import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { WATER_LEVEL } from '../format'
import type { Shared } from '../materials'
import { HULL } from './boatPlan'
import { lineBridges } from './boatVaults'

const all = (() => { const turns = lineBridges({} as Shared, true); for (;;) { const { done, value } = turns.next(); if (done) return value } })()

describe('the bridges from under them', () => {
  it('leaves room for whoever goes through sitting down', () => {
    for (const { geometry } of all.children as THREE.Mesh[]) {
      const { position, normal } = geometry.attributes as Record<string, THREE.BufferAttribute>
      let low = Infinity
      for (let i = 0; i < position!.count; i += 1) {
        expect(Number.isFinite(position!.getX(i) + position!.getY(i) + position!.getZ(i))).toBe(true)
        expect(Math.hypot(normal!.getX(i), normal!.getY(i), normal!.getZ(i))).toBeCloseTo(1, 3)
        // What looks straight down is overhead; what does not is a wall, or the foot of an arch.
        if (normal!.getY(i) < -0.9) low = Math.min(low, position!.getY(i))
      }
      expect(low).toBeGreaterThan(WATER_LEVEL + HULL.eyes + 0.6)
    }
  })
  it('faces the water, each piece as its normals say', () => {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3()
    for (const { geometry } of all.children as THREE.Mesh[]) {
      const { position, normal } = geometry.attributes as Record<string, THREE.BufferAttribute>, index = geometry.index!
      let against = 0
      for (let i = 0; i < index.count; i += 3) {
        const [p, q, r] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
        b.fromBufferAttribute(position!, q).sub(a.fromBufferAttribute(position!, p))
        c.fromBufferAttribute(position!, r).sub(a)
        if (b.cross(c).length() > 1e-6 && b.dot(n.fromBufferAttribute(normal!, p)) < 0) against += 1
      }
      expect(against).toBe(0)
    }
  })
  it('is a small thing to draw', () => {
    const triangles = (all.children as THREE.Mesh[]).map(({ geometry }) => geometry.index!.count / 3)
    expect(triangles.reduce((sum, n) => sum + n, 0)).toBeLessThan(12000)
  })
})
