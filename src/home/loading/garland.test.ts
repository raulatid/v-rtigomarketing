import { describe, expect, it } from 'vitest'
import { bulbs, lit, sag } from './garland'

describe('the garland', () => {
  it('lights as many bulbs as the number says', () => {
    const many = 21, on = (share: number): number => Array.from({ length: many }, (_, i) => lit(i, many, share)).filter((power) => power >= 1).length
    expect(on(0)).toBe(0)
    expect(on(0.5)).toBe(10)
    expect(on(1)).toBe(many)
  })
  it('never dims one that is on', () => {
    for (let share = 0; share < 1; share += 0.01) if (lit(3, 21, share) >= 1) expect(lit(3, 21, share + 0.01)).toBeGreaterThanOrEqual(1)
  })
  it('has a bulb in the middle and hangs from its ends', () => {
    for (const width of [300, 340, 700]) expect(bulbs(width) % 2).toBe(1)
    expect([sag(0), sag(0.5), sag(1)]).toEqual([0, 1, 0])
  })
})
