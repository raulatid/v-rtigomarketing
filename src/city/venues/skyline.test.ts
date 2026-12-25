import { describe, expect, it } from 'vitest'
import { WALL_FIELDS } from '../format'
import { Skyline } from './skyline'

/** A wall across the way to the east, forty metres off. Its floors go in the field the city keeps them in. */
const wall = (floors: number): Float32Array => { const one = new Float32Array(WALL_FIELDS); one.set([40, -30, 40, 30]); one[7] = floors; return one }

describe('what stands in the way', () => {
  const none = new Skyline(new Float32Array(0), 0, 0, 0, 5), some = new Skyline(wall(6), 0, 0, 0, 5)
  it('hides nothing where nothing stands', () => { expect(none.hides({ x: 300, y: 5, z: 0 })).toBe(false) })
  it('hides it from low behind the roof, and not from over it', () => {
    expect(some.hides({ x: 200, y: 30, z: 0 })).toBe(true)
    expect(some.hides({ x: 200, y: 140, z: 0 })).toBe(false)
  })
  it('does not hide it from this side of the wall, nor from the other side of the river', () => {
    expect(some.hides({ x: 20, y: 5, z: 0 })).toBe(false)
    expect(some.hides({ x: -200, y: 30, z: 0 })).toBe(false)
  })
  it('does not count what is too near to be anything else', () => { expect(new Skyline(wall(6), 0, 0, 0, 90).hides({ x: 200, y: 30, z: 0 })).toBe(false) })
})
