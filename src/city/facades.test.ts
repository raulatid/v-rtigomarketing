import { describe, expect, it } from 'vitest'
import { Facade, facadeTexture } from './facades'
import { FACADE_BYTES } from './format'

/** One record, as `pack` in `facades.py` lays it out: patterns two letters to the byte, then their lengths. */
function record(typical: number[], first: number[], last: number[]): Uint8Array {
  const bytes = new Uint8Array(FACADE_BYTES)
  ;[typical, first, last].forEach((letters, row) => {
    letters.forEach((letter, k) => { bytes[32 + row * 4 + (k >> 1)]! |= letter << (k % 2 ? 4 : 0) })
    bytes[44 + row] = letters.length
  })
  bytes[47] = 31
  return bytes
}

describe('a facade record', () => {
  const front = new Facade(record([0, 1, 2], [4], [0]), 0)

  it('is read as from the pavement, left to right, and walls are walked right to left', () => {
    const seen = [0, 1, 2].map((bay) => front.opening(3, 6, bay, 3))
    expect(seen).toEqual([2, 1, 0])
  })

  it('repeats along a front longer than the photograph', () => {
    const seen = [6, 5, 4, 3, 2, 1, 0].map((bay) => front.opening(3, 6, bay, 7))
    expect(seen).toEqual([0, 1, 2, 0, 1, 2, 0])
  })

  it('has its own first floor and its own last', () => {
    expect(front.opening(1, 6, 0, 3)).toBe(4)
    expect(front.opening(5, 6, 0, 3)).toBe(0)
  })

  it('keeps the distance between openings in metres', () => {
    expect(front.spacing).toBeCloseTo(3.1)
  })
})

describe('the texture of records', () => {
  it('holds whole rows, whatever the count', () => {
    const texture = facadeTexture(new Uint8Array(FACADE_BYTES * 70))
    expect(texture.image.width).toBe(64 * 12)
    expect(texture.image.height).toBe(2)
  })
})
