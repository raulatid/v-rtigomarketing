/** What the parish churches of the neighbourhoods share: walls round any plan, round towers whose top is cut aslant, and roofs of many slopes. */
import { type Mason, paint, type Paint, type Point } from './mason'
import type { Local } from './santoDomingoKit'

/** Daylight by day, and by night no more than what is left on inside. */
export const MILK = paint(0x57492f, 'glow')

const WET = paint(0x1c1d20, 'plaster')

/**
 * What sets a wall on the ground: a band where the splashes have darkened it, and
 * under it the wet line that the drip of the eaves keeps clear of snow. Without
 * them a pale plain wall seems to float when seen from the air.
 */
export function foot(m: Mason, u0: number, u1: number, p: Paint, h = 0.9, d = 0, wide = 0.55): void {
  m.quad([u0, 0, d + 0.03], [u1, 0, d + 0.03], [u1, h, d + 0.03], [u0, h, d + 0.03], p, 0.5, [0.35, 0.35, 0.9, 0.9])
  // Its normal lies down, or the shader would put snow on it.
  const n: Local = [0.2, 0.32, 0.92]
  m.quad([u0 - wide, 0.05, d + wide], [u1 + wide, 0.05, d + wide], [u1, 0.05, d], [u0, 0.05, d], WET, 0.5, [0.9, 0.9, 0.4, 0.4], [n, n, n, n])
}

/** The same corners, in the order that leaves every wall looking out. */
export function outwards(ring: readonly Point[]): readonly Point[] {
  const area = ring.reduce((sum, [x, z], i) => { const [q, w] = ring[(i + 1) % ring.length]!; return sum + x * w - q * z }, 0)
  return area < 0 ? ring : [...ring].reverse()
}

/** A wall on every side of a plan; `draw` may tell some of them another way, standing before it. */
export function walls(m: Mason, ring: readonly Point[], y0: number, y1: number, p: Paint, draw?: (length: number, side: number) => boolean | void): void {
  const plan = outwards(ring)
  plan.forEach((a, i) => { const l = m.at(a, plan[(i + 1) % plan.length]!); if (!draw?.(l, i)) m.panel(0, l, y0, y1, 0, p) })
}

/** Walls, a flat roof and the rim that stands round it. */
export function flat(m: Mason, ring: readonly Point[], y0: number, y1: number, p: Paint, roof: Paint, rim = 0.4, draw?: (length: number, side: number) => boolean | void): void {
  walls(m, ring, y0, y1, p, draw)
  m.slab(outwards(ring), y1 - rim, roof)
  const plan = outwards(ring)
  plan.forEach((a, i) => {
    const l = m.at(a, plan[(i + 1) % plan.length]!)
    m.quad([0, y1, 0], [l, y1, 0], [l - 0.1, y1, -0.22], [0.1, y1, -0.22], p)
    m.quad([l - 0.1, y1 - rim, -0.22], [0.1, y1 - rim, -0.22], [0.1, y1, -0.22], [l - 0.1, y1, -0.22], p, 0.5, 0.7)
  })
}

/** Slopes that go from the sides of a plan up to one spot, each in strips no wider than `wide`. */
export function tent(m: Mason, ring: readonly Point[], eaves: number, [ax, ay, az]: Local, over: number, wide: number, p: Paint): readonly (readonly [Local, Local])[] {
  const plan = outwards(ring), ribs: (readonly [Local, Local])[] = []
  const out = ([x, z]: Point): Local => { const l = Math.hypot(x - ax, z - az), k = over / l; return [x + (x - ax) * k, eaves - (ay - eaves) * k, z + (z - az) * k] }
  m.at([0, 0], [1, 0])
  plan.forEach((a, i) => {
    const b = plan[(i + 1) % plan.length]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / wide))
    for (let k = 0; k < n; k += 1) {
      const at = (t: number): Local => out([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]), from = at(k / n), to = at((k + 1) / n)
      m.quad(from, to, [ax, ay, az], [ax, ay, az], p, k % 2 ? 0.4 : 0.6)
      ribs.push([from, [ax, ay, az]])
    }
  })
  return ribs
}

/** A round tower: `top` tells how high it is towards each heading, clockwise from the east. */
export function tube(m: Mason, [cx, cz]: Point, r: number, y0: number, top: (a: number) => number, n: number, p: Paint, cap: Paint, rim = 0.4): void {
  const s = Math.sin(Math.PI / n), c = Math.cos(Math.PI / n), left: Local = [-s, 0, c], right: Local = [s, 0, c]
  for (let k = 0; k < n; k += 1) {
    const a = ((2 * k + 1) * Math.PI) / n, h0 = top(a + Math.PI / n), h1 = top(a - Math.PI / n), i = r - rim
    m.at([cx, cz], [cx + Math.sin(a), cz - Math.cos(a)])
    m.quad([-r * s, y0, r * c], [r * s, y0, r * c], [r * s, h1, r * c], [-r * s, h0, r * c], p, 0.5, 1, [left, right, right, left])
    m.quad([-r * s, h0, r * c], [r * s, h1, r * c], [i * s, h1, i * c], [-i * s, h0, i * c], p)
    m.quad([-i * s, h0 - 0.5, i * c], [i * s, h1 - 0.5, i * c], [0, top(0) / 2 + top(Math.PI) / 2 - 0.5, 0], [0, top(0) / 2 + top(Math.PI) / 2 - 0.5, 0], cap, 0.5, 0.8)
  }
  // The inside of the rim, that the far side shows over the near one.
  for (let k = 0; k < n; k += 1) {
    const a = ((2 * k + 1) * Math.PI) / n, h0 = top(a + Math.PI / n), h1 = top(a - Math.PI / n), i = r - rim
    m.at([cx, cz], [cx - Math.sin(a), cz + Math.cos(a)])
    m.quad([-i * s, h1 - 0.5, -i * c], [i * s, h0 - 0.5, -i * c], [i * s, h0, -i * c], [-i * s, h1, -i * c], p, 0.5, 0.6)
  }
}
