import { describe, expect, it } from 'vitest'
import { clearance, whole } from './signs'

const box = (x: number, y: number) => ({ x, y, w: 0.2, h: 0.03 })

describe('the words over the buildings', () => {
  it('stay where they are with nothing in front', () => {
    expect(clearance(box(0, 0), [])).toBe(0)
    expect(clearance(box(0, 0), [box(0.6, 0), box(0, 0.4)])).toBe(0)
  })
  it('go over one that is in the way, and over the next', () => {
    const own = box(0, 0), front = [box(0.1, 0.01), box(-0.1, 0.12)], up = clearance(own, front)
    for (const one of front) expect(own.y + up - own.h).toBeGreaterThan(one.y + one.h)
  })
  it('go under it when over it is the header', () => {
    const own = box(0, 0.7), front = [box(0.1, 0.72)], down = clearance(own, front, 0.8)
    expect(own.y + down + own.h).toBeLessThan(0.72 - 0.03)
  })
  it('are never cut by the edge, nor under the header', () => {
    for (const x of [-5.4, -1, -0.3, 0, 0.7, 5]) {
      const [at, y] = whole(box(x, 0.95), 0.05, 0.8)
      expect(Math.abs(at) + 0.2).toBeLessThanOrEqual(0.95 + 1e-9)
      expect(y + 0.03).toBeLessThanOrEqual(0.8 + 1e-9)
    }
    expect(whole(box(-0.3, 0.1), 0.05, 0.8)).toEqual([-0.3, 0.1])
  })
})
