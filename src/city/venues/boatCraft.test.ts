import { describe, expect, it } from 'vitest'
import { Clay } from './belfryClay'
import { LANTERN, layBoat, WHEEL_AT, WHEEL_WIDE } from './boatCraft'
import { beam, HULL, sheer } from './boatPlan'

const drain = <T>(work: Generator<undefined, T>): T => { for (;;) { const step = work.next(); if (step.done) return step.value } }
const boat = (festive: boolean) => { const clay = new Clay(); drain(layBoat(clay, festive)); return clay }
const corners = (clay: Clay): number[] => (clay as unknown as { position: number[] }).position
const parts = (clay: Clay): number[] => (clay as unknown as { kind: number[] }).kind

describe('the boat', () => {
  const clay = boat(true), at = corners(clay), kind = parts(clay)

  it('is made of points that exist, and of no more than a telephone can carry', () => {
    expect(at.every(Number.isFinite)).toBe(true)
    expect(clay.triangles).toBeGreaterThan(8000)
    expect(clay.triangles).toBeLessThan(60000)
  })
  it('has nothing out of her own hull, but for the rope along it', () => {
    for (let i = 0; i < at.length; i += 3) {
      // The wheel and the lever are drawn round their own middle.
      if (kind[(i / 3) * 4 + 2]! % 32) continue
      const [x, y, z] = [at[i]!, at[i + 1]!, at[i + 2]!]
      expect(Math.abs(x)).toBeLessThan(HULL.half + 0.16)
      expect(y).toBeLessThan(LANTERN[1] + 0.14)
      expect(y).toBeGreaterThan(-0.5)
      if (Math.abs(x) < HULL.half) expect(Math.abs(z)).toBeLessThan(beam(x) + 0.09)
    }
  })
  it('leaves the eyes of whoever steers over the lantern and the wheel under them', () => {
    expect(LANTERN[1]).toBeLessThan(HULL.eyes)
    expect(WHEEL_AT[1] + WHEEL_WIDE).toBeLessThan(HULL.eyes - 0.2)
    expect(WHEEL_AT[0] - HULL.seat).toBeGreaterThan(0.6)
    expect(sheer(0)).toBeLessThan(WHEEL_AT[1])
  })
  it('has her snow and her lamps only at Christmas', () => { expect(boat(false).triangles).toBeLessThan(clay.triangles) })
})
