/** Santo Domingo: a blind brick front between two towers, over the square that has its name. */
import { type Flood, type Mason, paint, type Point, sides } from './mason'

const BRICK = paint(0xc08e66, 'brick'), STONE = paint(0xd3b286), TILE = paint(0x93593a, 'tile'), VOID = paint(0x0b0a0a, 'plaster')
const LIGHT: Flood = { colour: [0.8, 0.57, 0.34], from: [0, 17], reach: 9 }

export function santoDomingo(m: Mason, plan: readonly Point[]): void {
  m.flood = LIGHT
  const ring = plan.filter((p, i) => { const q = plan[(i + 1) % plan.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.2 })
  for (const [a, b] of sides(ring)) {
    const l = m.at(a, b), east = a[1] < -312 && a[0] > -104 && b[0] > -106 && l > 18, n = Math.max(1, Math.round(l / 5.5))
    m.wall(0, l, 0, 17, 0, BRICK, l > 5 && !east ? Array.from({ length: n }, (_, i) => ({ u: ((i + 0.5) * l) / n, y0: 10.4, y1: 13.4, w: 1.4, arch: 0.7, depth: 0.5 })) : [])
    m.box(0, l, 0, 3.6, 0, 0.18, STONE)
    m.cornice(-0.4, l + 0.4, 16.6, 0.8, 0.7, STONE, 0, true)
    if (!east) continue
    const c = l / 2
    // Three windows on a storey, three on the next, and the door that never opens.
    for (const y of [4.6, 9.2]) {
      m.mould(0, l, y - 0.7, [[0, 0], [0.3, 0.15], [0.3, 0.4], [0, 0.5]], STONE, 0.1)
      for (const o of [-3.2, 0, 3.2]) { m.panel(c + o - 0.85, c + o + 0.85, y + 0.6, y + 3, 0.04, VOID); m.surround({ u: c + o, y0: y + 0.6, y1: y + 3, w: 1.7, arch: 0.6 }, 0.3, 0, 0.16, STONE) }
      for (const o of [-9.3, 9.3]) m.surround({ u: c + o, y0: y + 0.9, y1: y + 2.5, w: 1.2 }, 0.25, 0, 0.12, STONE)
    }
    for (const o of [-10.6, -6.2, -1.6, 1.6, 6.2, 10.6]) m.pilaster(c + o, 0.7, 3.6, 16.5, 0, 0.24, BRICK, 0.6)
    // A bell gable with its scrolls.
    m.wall(c - 4.4, c + 4.4, 17.2, 19.4, -0.3, BRICK, [{ u: c, y0: 17.6, y1: 19, w: 1.6, arch: 0.8, back: VOID, joinery: null }])
    m.arch(c, 19.2, 2, 1.7, 0.45, -0.6, 0.1, STONE)
    m.disc(c, 19.6, 1.9, -0.3, BRICK)
    for (const k of [-1, 1]) m.ring(c + k * 3.3, 19.5, 0.5, 0.5, -0.5, -0.1, STONE)
    for (const o of [-c + 2.9, c - 2.9]) belfry(m, a, b, c + o)
    m.at(a, b)
  }
  m.slab(ring, 17, TILE)
  // The dome behind them.
  m.at([-124, -312], [-123, -312])
  m.turned(0, 0, 17, [[5.6, 0], [5.6, 3.6], [6, 3.8], [6, 4.2], [5.3, 4.4], [4.9, 6], [3.6, 7.8], [1.6, 9], [0.9, 9.2], [0.9, 11], [1.2, 11.1], [0.1, 12.6], [0, 13.6]], paint(0xd7a94f, 'tile'), 16, 0.04)
}

/** A square tower of three bodies on the corner of the front. */
function belfry(m: Mason, a: Point, b: Point, u: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, h = 2.9
  const put = (s: number, d: number): Point => [a[0] + ux * s - uz * d, a[1] + uz * s + ux * d]
  for (const [y0, y1, w] of [[16.8, 23.6, h], [23.6, 30, h - 0.15]] as const) {
    const corners = [put(u - w, 0.1), put(u + w, 0.1), put(u + w, 0.1 - 2 * w), put(u - w, 0.1 - 2 * w)]
    corners.forEach((p, i) => {
      const side = m.at(p, corners[(i + 1) % 4]!)
      m.wall(0, side, y0, y1, 0, BRICK, [{ u: side / 2, y0: y0 + 1.6, y1: y0 + 4.8, w: 1.5, arch: 0.75, depth: 0.6, back: VOID, joinery: null }])
      m.surround({ u: side / 2, y0: y0 + 1.6, y1: y0 + 4.8, w: 1.5, arch: 0.75 }, 0.25, 0, 0.12, STONE)
      for (const e of [0.4, side - 0.4]) m.pilaster(e, 0.6, y0, y1 - 0.4, 0, 0.16, BRICK, 0.5)
      m.cornice(-0.5, side + 0.5, y1 - 0.4, 0.7, 0.6, STONE, 0, true)
      if (y1 > 29) m.quad([-0.6, y1 + 0.3, 0.6], [side + 0.6, y1 + 0.3, 0.6], [side / 2, y1 + 2.6, -side / 2], [side / 2, y1 + 2.6, -side / 2], TILE)
    })
  }
}
