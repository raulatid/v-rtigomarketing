import { describe, expect, it } from 'vitest'
import { bent, blow, glow, type Glass } from './neon'
import { LETTERS, WORDS } from './signLetters'
import { clearance, spell, whole } from './signs'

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
  it('do not run into one they had passed on the way over another, and keep a finger apart if they are asked to', () => {
    const own = box(0, 0), front = [box(0, 0.12), box(0, 0.01), box(0, 0.3)]
    for (const apart of [0, 0.15]) {
      const up = clearance(own, front, Infinity, apart)
      for (const one of front) expect(Math.abs(own.y + up - one.y)).toBeGreaterThan(Math.max(0.09, apart) - 1e-6)
    }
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

describe('the neon they are made of', () => {
  it('has a line for each letter, that keeps to the height of a capital', () => {
    for (const word of Object.values(WORDS)) for (const glyph of word) {
      if (glyph === ' ') continue
      const { lines, wide } = LETTERS[glyph]!
      expect(lines.length, glyph).toBeGreaterThan(0)
      for (const [x, y] of lines.flat()) {
        expect(x, glyph).toBeGreaterThan(-0.03)
        expect(x, glyph).toBeLessThan(wide + 0.1)
        expect(y, glyph).toBeGreaterThan(-0.03)
        expect(y, glyph).toBeLessThan('ÉÓ'.includes(glyph) ? 1.4 : 1.03)
      }
    }
  })
  it('puts one letter after another, and an arrow behind', () => {
    const { places, wide } = spell(WORDS.cases)
    expect(places.map(({ glyph }) => glyph).join('')).toBe('CASOSDEÉXITO→')
    places.reduce((x, one) => { expect(one.x).toBeGreaterThan(x); return one.x }, -1)
    expect(wide).toBeLessThan(15)
  })
  it('takes its corners round and still ends where it did', () => {
    const line = bent([[0, 1], [0, 0], [0.4, 0]])
    expect(line[0]).toEqual([0, 1])
    expect(line.at(-1)).toEqual([0.4, 0])
    expect(Math.min(...line.map(([x, y]) => Math.hypot(x, y)))).toBeGreaterThan(0.01)
  })
  it('closes each tube, with its skin outwards', () => {
    const glass: Glass = { middle: [], skin: [], index: [] }
    blow(glass, [[0, 0], [0, 1]], 0)
    const at = (i: number) => [0, 1, 2].map((o) => glass.middle[i * 3 + o]! + 0.1 * glass.skin[i * 3 + o]!)
    for (let i = 0; i < glass.index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((o) => at(glass.index[i + o]!)) as [number[], number[], number[]], u = b.map((v, o) => v - a[o]!), w = c.map((v, o) => v - a[o]!)
      const n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!], middle = [0, 1, 2].map((o) => (a[o]! + b[o]! + c[o]!) / 3 - (o === 1 ? 0.5 : 0))
      expect(n.reduce((sum, v, o) => sum + v * middle[o]!, 0)).toBeGreaterThan(0)
    }
  })
  it('leaves a glow that is over before its picture ends', () => {
    const { texture } = glow([spell(WORDS.blog)], 1.4), { data, width, height } = texture.image as { data: Uint8Array; width: number; height: number }
    expect(Math.max(...data)).toBeGreaterThan(100)
    for (let x = 0; x < width; x += 1) for (const y of [0, height - 1]) expect(data[(y * width + x) * 4 + 1]).toBeLessThan(6)
  })
})
