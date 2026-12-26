import { describe, expect, it } from 'vitest'
import { LAYER } from '../landmarks/layers'
import { Mason, type Stone } from '../landmarks/mason'
import { KINDS } from '../landmarks/paint'
import { FACADE, FLOOD, forecourt } from './theatreDoors'
import { level, LIP, reach, snow, square } from './theatreSquare'

const mason = (): Mason => { const m = new Mason(), { x, z, ux, uz } = FACADE; m.flood = FLOOD; m.at([x, z], [x + ux * 10, z + uz * 10]); return m }
/** The corners as the front measures them: along it, up and out. */
const spots = ({ position }: Stone): [number, number, number][] => Array.from({ length: position.length / 3 }, (_, i) => {
  const { ux, uz } = FACADE, dx = position[i * 3]! - FACADE.x, dz = position[i * 3 + 2]! - FACADE.z
  return [dx * ux + dz * uz, position[i * 3 + 1]!, dz * ux - dx * uz]
})
/** How high what is laid is at a place, if there is anything: of those of a kind. */
function over(stone: Stone, kind: number): (u: number, d: number) => number | null {
  const at = spots(stone), cells = new Map<string, number[]>(), { index, face } = stone
  for (let t = 0; t < index.length; t += 3) {
    if (face[index[t]! * 4 + 3]! % LAYER !== kind) continue
    const p = [0, 1, 2].map((k) => at[index[t + k]!]!)
    for (let i = Math.floor(Math.min(...p.map(([u]) => u))); i <= Math.max(...p.map(([u]) => u)); i += 1) for (let j = Math.floor(Math.min(...p.map(([, , d]) => d))); j <= Math.max(...p.map(([, , d]) => d)); j += 1) cells.set(`${i} ${j}`, [...(cells.get(`${i} ${j}`) ?? []), t])
  }
  return (u, d) => {
    let high: number | null = null
    for (const t of cells.get(`${Math.floor(u)} ${Math.floor(d)}`) ?? []) {
      const [a, b, c] = [0, 1, 2].map((k) => at[index[t + k]!]!) as [[number, number, number], [number, number, number], [number, number, number]]
      const all = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]), s = ((u - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (d - a[2])) / all, q = ((b[0] - a[0]) * (d - a[2]) - (u - a[0]) * (b[2] - a[2])) / all
      if (s >= -1e-3 && q >= -1e-3 && s + q <= 1.002) high = Math.max(high ?? -9, a[1] + (b[1] - a[1]) * s + (c[1] - a[1]) * q)
    }
    return high
  }
}

const stone = await square(mason(), async () => {}), slab = over(stone, KINDS.slate), white = over(stone, KINDS.plaster)

describe('the ground before the doors', () => {
  it('is over all the slabs of the landmark, and goes down under the pavement of the city', () => {
    const m = mason(), { x, z, ux, uz } = FACADE, half = 18.49
    m.at([x - ux * half, z - uz * half], [x, z])
    forecourt(m, half, half * 2)
    const theirs = spots(m.carve()).filter(([u, , d]) => Math.abs(u) < 18.45 && d > (Math.abs(u) < 7 ? 0.95 : 0.1))
    expect(theirs.length).toBeGreaterThan(200)
    for (const [u, y, d] of theirs) expect(slab(u, d - 0.01)!).toBeGreaterThan(y + 0.004)
    for (let u = -18; u <= 18; u += 0.5) {
      expect(level(u, reach(u) + LIP)).toBeLessThan(-0.01)
      expect(slab(u, reach(u) + LIP + 0.05)).toBeNull()
    }
  })

  it('has snow with an end of its own, that no shader lays on the slabs, and none where people go in', () => {
    const { face } = stone
    for (let i = 0; i < face.length; i += 4) {
      const snowy = face[i + 3]! % LAYER === KINDS.plaster
      // What looks up is snowed on (`MONUMENT_FRAGMENT`).
      if (snowy) expect(face[i + 1]!).toBe(127); else expect(face[i + 1]! / 127).toBeLessThan(0.3)
      expect(Math.floor(face[i + 3]! / LAYER)).toBe(snowy ? 2 : 1)
    }
    for (let d = 1; d < 3; d += 0.25) for (let u = -5; u <= 5; u += 0.25) expect(white(u, d)).toBeNull()
    let clear = 0
    for (let d = 3; d < 7; d += 0.1) if (white(0.3 * Math.sin(d * 0.6 + 0.4), d) === null) clear += 1
    expect(clear).toBeGreaterThan(32)
  })

  it('leaves nothing to be seen through the snow, however large its pieces are', () => {
    let there = 0
    for (let u = -18; u < 18; u += 0.137) for (let d = 1.013; d < 10; d += 0.119) {
      const deep = snow(u, d), high = white(u, d)
      if (deep > 0.12 && Math.abs(u) < 3.4 && d < 6.6) { there += 1; expect(high).not.toBeNull(); expect(high! - Math.max(level(u, d), 0)).toBeGreaterThan(0.006); expect(high! - Math.max(level(u, d), 0)).toBeLessThan(0.06) }
      if (deep < -0.12 && Math.abs(u) < 3.4 && d < 6.6) expect(high).toBeNull()
    }
    expect(there).toBeGreaterThan(300)
  })

  it('hides its rim: most of it is under the snow, and has the light of the street', () => {
    let hidden = 0, all = 0
    for (let u = -18; u <= 18; u += 0.2) { all += 1; if (white(u, reach(u) + LIP * 0.8) !== null) hidden += 1 }
    expect(hidden / all).toBeGreaterThan(0.75)
    const lamp = spots(stone).flatMap(([u, , d], i) => (Math.abs(u) < 17 && d > reach(u) ? [stone.wash[i * 4]!] : []))
    expect(2 * (Math.max(...lamp) / 255) ** 2).toBeLessThan(0.08)
  })

  it('costs little', () => {
    expect(stone.position.length / 3).toBeLessThan(27_000)
    expect(stone.index.length / 3).toBeLessThan(13_000)
  })
})
