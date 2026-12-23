import { describe, expect, it } from 'vitest'
import { clearance } from './signs'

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
})
