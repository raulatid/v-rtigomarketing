import { describe, expect, it } from 'vitest'
import { ENTRY, poseAt } from './flight'
import { SHAPES, type Shape } from './plates'
import { BENDS, FIELDS, landings, type Reading, riverKeys } from './swarm'

const shapes = Object.keys(SHAPES) as Shape[]

/** A dark town with one lit block, down on the left, and the sky over it. */
const town = (): Reading => {
  const width = 24, height = 10, lit = new Uint8ClampedArray(width * height * 4), dark = new Uint8ClampedArray(lit.length), map = new Uint8ClampedArray(lit.length * 2)
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const i = y * width + x, sky = y < 3
    if (sky || (x < 6 && y > 6)) lit.set([255, 190, 110, 255], i * 4)
    map[i * 4] = 100
    map[(width * height + i) * 4] = sky ? 255 : 90
  }
  return { lit, dark, map, width, height }
}

describe('the river of light', () => {
  for (const shape of shapes) it(`leaves the moon, only ever turns one way and ends in the tower: ${shape}`, () => {
    const keys = riverKeys(shape), at = (i: number): number[] => [...keys.subarray(i * 4, i * 4 + 4)]
    expect(keys).toHaveLength(BENDS * 4)
    for (let i = 1; i < BENDS; i += 1) {
      expect(at(i)[0]!).toBeLessThan(at(i - 1)[0]!)
      // The first bends are far away and nearly in a line; from there on it goes round.
      if (i > 3) expect(at(i)[1]!).toBeGreaterThan(at(i - 1)[1]!)
    }
    expect(Math.exp(at(BENDS - 1)[0]!)).toBeLessThan(8)

    const { lookAt, fov, moon } = SHAPES[shape], { eye, up, back } = poseAt(ENTRY, lookAt), [log, angle, high] = at(0) as [number, number, number], far = Math.exp(log)
    const from = [Math.cos(angle) * far - eye[0], high - eye[1], Math.sin(angle) * far - eye[2]] as const
    const dot = (v: readonly number[]): number => from[0] * v[0]! + from[1] * v[1]! + from[2] * v[2]!
    expect(0.5 - (dot(up) / -dot(back) / Math.tan((fov * Math.PI) / 360)) * 0.5).toBeCloseTo(moon, 1)
  })
})

describe('where the lights land', () => {
  it('is on what is lit in the town, never in the sky, and the same every time', () => {
    const { eye, right, back } = poseAt(ENTRY, SHAPES.wide.lookAt), many = 300, out = landings('wide', town(), many)
    expect(out).toEqual(landings('wide', town(), many))
    for (let k = 0; k < many; k += 1) {
      const [x, y, z, step] = out.subarray(k * FIELDS) as unknown as [number, number, number, number], away = [x - eye[0], y - eye[1], z - eye[2]] as const
      const dot = (v: readonly number[]): number => away[0] * v[0]! + away[1] * v[1]! + away[2] * v[2]!
      expect(-dot(back)).toBeGreaterThan(0)
      expect(dot(right)).toBeLessThan(0)
      expect(step).toBeGreaterThanOrEqual(0)
      expect(step).toBeLessThanOrEqual(1)
      expect(Math.hypot(...away)).toBeCloseTo(60 * 100 ** (90 / 255), 0)
    }
  })
  it('leaves none out: the first of them are from all over the town', () => {
    const out = landings('wide', town(), 300), few = new Set<number>()
    for (let k = 0; k < 40; k += 1) few.add(Math.round(out[k * FIELDS]! / 10))
    expect(few.size).toBeGreaterThan(10)
  })
  it('is nowhere if nothing is lit', () => {
    const none = town()
    none.lit.fill(0)
    expect([...landings('wide', none, 10)].every((n) => n === 0)).toBe(true)
  })
})
