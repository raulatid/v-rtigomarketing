/** The Puente Viejo: two stone arches over the Segura, iron railings, and the Virgin of the Perils at its southern end. */
import { WATER_LEVEL } from '../format'
import { type Flood, type Mason, paint, type Point } from './mason'

/** Both faces, left end first as seen from the water. */
const EAST: readonly [Point, Point] = [[-251, 203.6], [-263.5, 160.2]], WEST: readonly [Point, Point] = [[-277, 164.1], [-264.9, 206.1]]
const WIDTH = 13.9, HALF = 9.4, CROWN = -1.35

export function oldBridge(m: Mason): void {
  const stone = paint(0xc2a77c), pale = paint(0xd9c6a0), iron = paint(0x15181b, 'rail'), lantern = paint(0xffd9a0, 'glow'), post = paint(0x15181b, 'iron')
  const light: Flood = { colour: [0.95, 0.68, 0.4], from: [WATER_LEVEL], reach: 7 }
  m.flood = light
  for (const [i, [a, b]] of [EAST, WEST].entries()) {
    const l = m.at(a, b), pier = l / 2, centres = [pier - HALF - 2, pier + HALF + 2]
    const vault = (u: number): number => {
      const c = centres.find((x) => Math.abs(u - x) < HALF)
      return c === undefined ? WATER_LEVEL - 0.4 : Math.max(WATER_LEVEL - 0.4, WATER_LEVEL + 0.3 + Math.sqrt(1 - ((u - c) / HALF) ** 2) * (CROWN - WATER_LEVEL - 0.3))
    }
    const steps = 96
    for (let k = 0; k < steps; k += 1) {
      const u0 = (k * l) / steps, u1 = ((k + 1) * l) / steps, y0 = vault(u0), y1 = vault(u1)
      m.quad([u0, y0, 0], [u1, y1, 0], [u1, 0, 0], [u0, 0, 0], stone)
      // The vault itself, once.
      if (i === 0 && (y0 > WATER_LEVEL || y1 > WATER_LEVEL)) m.quad([u0, y0, -WIDTH], [u1, y1, -WIDTH], [u1, y1, 0], [u0, y0, 0], stone, 0.5, 0.5)
    }
    for (const c of centres) m.arch(c, WATER_LEVEL + 0.3, HALF, CROWN - WATER_LEVEL - 0.3, 0.75, 0, 0.14, pale, 26)
    // Cutwater, with its hood, and the balcony it carries.
    m.turned(pier, 0, WATER_LEVEL - 0.4, [[2.1, 0], [2.1, 3.2], [2.35, 3.3], [2.35, 3.6], [1.2, 4.6], [0, 5.1]], pale, 20)
    m.cornice(-0.2, l + 0.2, -0.32, 0.5, 0.35, pale)
    // Stone piers with a lantern, and iron between them.
    const bays = 6
    for (let k = 0; k <= bays; k += 1) {
      const u = (k * l) / bays
      m.box(u - 0.34, u + 0.34, 0, 1.25, -0.42, 0.22, pale)
      m.box(u - 0.42, u + 0.42, 1.25, 1.4, -0.5, 0.3, pale)
      m.turned(u, -0.1, 1.4, [[0.16, 0], [0.07, 0.35], [0.05, 2.7], [0.14, 2.8], [0.05, 2.95], [0, 2.95]], post, 8)
      m.turned(u, -0.1, 4.3, [[0.1, 0], [0.2, 0.42], [0.22, 0.44], [0, 0.44]], lantern, 6)
      m.turned(u, -0.1, 4.74, [[0.26, 0], [0.1, 0.18], [0.03, 0.34], [0, 0.34]], post, 6)
      if (k < bays) m.railing(u + 0.34, u + l / bays - 0.34, 0.14, 1, -0.1, -0.1, iron)
    }
  }
  shrine(m, pale)
}

/** A little temple open to the road: steps, two columns, a pediment and the image lit inside. */
function shrine(m: Mason, stone: ReturnType<typeof paint>): void {
  // It turns its back to the river and looks along the road.
  m.at([-272.4, 212.6], [-266.2, 210.8])
  m.flood = { colour: [1.1, 0.82, 0.5], from: [0], reach: 6 }
  const w = 3.1, c = w
  m.box(0, 2 * w, 0, 0.9, -4.2, 0.2, stone)
  m.box(0.3, 2 * w - 0.3, 0, 0.45, 0.2, 0.75, stone)
  m.wall(0.25, 2 * w - 0.25, 0.9, 5.4, -0.9, stone, [{ u: c, y0: 1.7, y1: 4.7, w: 2.2, arch: 1.1, depth: 1.2, back: paint(0xf0b566, 'glow'), joinery: null }])
  m.statue(c, 2, -1.4, 1.75, paint(0xf0e2c8))
  for (const s of [-1, 1]) {
    m.column(c + s * 2.1, -0.2, 0.9, 5.4, 0.27, stone, 16)
    m.quad([c + s * (w - 0.25), 0.9, s > 0 ? -0.9 : -4.1], [c + s * (w - 0.25), 0.9, s > 0 ? -4.1 : -0.9], [c + s * (w - 0.25), 5.4, s > 0 ? -4.1 : -0.9], [c + s * (w - 0.25), 5.4, s > 0 ? -0.9 : -4.1], stone)
  }
  m.box(0.1, 2 * w - 0.1, 5.4, 6.1, -4.2, 0.15, stone)
  m.cornice(-0.1, 2 * w + 0.1, 6.05, 0.35, 0.3, stone, 0.15, true)
  m.pediment(-0.15, 2 * w + 0.15, 6.4, 1.35, 0.1, 0.35, stone, stone)
  m.quad([-0.2, 6.4, 0.3], [c, 7.8, 0.3], [c, 7.8, -4.3], [-0.2, 6.4, -4.3], paint(0x8a5638, 'tile'))
  m.quad([c, 7.8, 0.3], [2 * w + 0.2, 6.4, 0.3], [2 * w + 0.2, 6.4, -4.3], [c, 7.8, -4.3], paint(0x8a5638, 'tile'))
  m.box(c - 0.04, c + 0.04, 7.8, 8.7, 0, 0.08, paint(0x15181b, 'iron'))
  m.box(c - 0.28, c + 0.28, 8.3, 8.38, 0, 0.08, paint(0x15181b, 'iron'))
}
