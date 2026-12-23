/**
 * The yellow house across the road from the Virgin of the Perils, where the old
 * bridge lands: shops below, two floors with white frames and stone balconies, a
 * ring of tile with its dormers round a terrace, and a turret on the corner.
 * Outline from the cadastre and roofs from the aerial photograph; the frames and
 * how many windows there are to a side, by eye.
 */
import { heightOf } from '../format'
import { facade, type Skin, type Storey } from './facade'
import { type Flood, type Mason, type Opening, paint, type Paint, type Point } from './mason'
import { inset } from './roofs'
import { closer } from './santoDomingoKit'

/** Clockwise on a map with the north on top: from the corner by the bridge, along the river, and back up the road. */
const RING: readonly Point[] = [[-248.8, 210.8], [-239.6, 211.1], [-224.5, 217.7], [-213.3, 225.9], [-213.2, 250.2], [-232.9, 253.4]]
/** Where its tiles end and the terrace starts, and the yard in the middle of it: a corner for each of those. */
const TERRACE: readonly Point[] = [[-241.5, 217.5], [-238.3, 217.9], [-226.8, 223.6], [-220.3, 229.2], [-220, 245.6], [-230.3, 247.4]]
const YARD: readonly Point[] = [[-235.4, 226.7], [-232.2, 225.6], [-230.2, 230.4], [-227.6, 237.4], [-224.9, 244.4], [-229.2, 245.3]]
const TURRET: readonly Point[] = [[-248.8, 210.8], [-242.3, 211], [-239.9, 217.4], [-246.4, 217.2]]

const YELLOW = paint(0xcdb073, 'plaster'), WHITE = paint(0xe4ddcd, 'plaster'), BALUSTER = paint(0xe4ddcd, 'baluster'), PALE = paint(0xcfc4b0, 'ashlar'), TILE = paint(0x9a5a3c, 'tile')
const COURT = paint(0xb3a68e, 'plaster'), FLOOR = paint(0x9c7a62, 'plaster'), DARK = paint(0x5b554c, 'plaster'), STONE = paint(0xa39682)
const STREET: Flood = { colour: [0.56, 0.45, 0.31], from: [0], reach: 9 }
const FIRST = 4.3, SECOND = 7.6, EAVES = heightOf(3) + 0.25, RIDGE = heightOf(4) + 0.3, DECK = RIDGE - 0.8, OUT = 0.55
const UPPER: readonly Storey[] = [
  { y: FIRST, h: SECOND - FIRST, sill: 0.14, head: 2.5, w: 1.15 },
  { y: SECOND, h: EAVES - SECOND, sill: 0.14, head: 2.3, w: 1.1 },
]
const SKIN: Skin = {
  wall: YELLOW, trim: WHITE, joinery: paint(0xe6e0d2, 'lacquer'), bay: 3.7, frame: 0.2, bands: true, quoins: true, flood: STREET, cornice: { h: 0.55, out: 0.5 },
  storeys: [{ y: 0, h: FIRST, sill: 0.2, head: 3.3, w: 2.1, wall: PALE }, ...UPPER],
}
/** One more floor on the corner. */
const LOOKOUT: Skin = { ...SKIN, bands: false, quoins: false, bay: 3, cornice: { h: 0.4, out: 0.35 }, storeys: [{ y: EAVES + 0.4, h: 3.1, sill: 0.8, head: 2.5, w: 1.1 }] }

export function yellowHouse(m: Mason): void {
  RING.forEach((b, i) => {
    const a = RING[(i + 1) % RING.length]!, back = i === 3 || i === 4
    // The lane and the low yard behind have neither shops nor balconies.
    const l = facade(m, a, b, back ? { ...SKIN, quoins: false, storeys: [{ ...SKIN.storeys[0]!, sill: 1.2, head: 3, w: 1.1 }, { ...UPPER[0]!, sill: 0.9 }, { ...UPPER[1]!, sill: 0.9 }] } : SKIN)
    if (!back) for (const s of UPPER) balconies(m, l, s)
  })
  roof(m)
  dormers(m, 0, [0.32])
  dormers(m, 1, [0.14, 0.5, 0.86])
  dormers(m, 2, [0.36])
  dormers(m, 5, [0.52, 0.63, 0.74])
  turret(m)
  // The low terrace in front, on the point between the road and the river.
  m.flood = STREET
  const l = m.at([-239.6, 211.1], [-250.3, 206.2])
  m.panel(0, l, 0, 0.55, 0, STONE)
  m.box(0, l, 0.55, 0.7, -0.3, 0.06, WHITE)
  m.slab([[-250.3, 206.2], [-239.6, 211.1], [-248.8, 210.8]], 0.55, STONE)
}

/** To each window a white slab with its balusters, and a carved panel from its frame to the next floor. */
function balconies(m: Mason, l: number, s: Storey): void {
  const n = Math.floor(l / SKIN.bay + 0.5), half = s.w / 2 + 0.42, y = s.y + s.sill, head = s.y + s.head + SKIN.frame, over = s.y + s.h - 0.16
  for (let i = 0; i < n; i += 1) {
    const u = ((i + 0.5) * l) / n
    m.box(u - half, u + half, y - 0.22, y, 0, 0.62, WHITE)
    m.panel(u - half, u + half, y, y + 0.88, 0.56, BALUSTER)
    m.panel(u - s.w / 2, u + s.w / 2, head, over, 0.05, WHITE)
    closer(m, 2, () => {
      m.box(u - s.w * 0.36, u + s.w * 0.36, head + 0.08, over - 0.08, 0.05, 0.1, WHITE)
      m.disc(u, (head + over) / 2, Math.min(0.17, (over - head) * 0.3), 0.13, WHITE, 0.5, 8)
      m.box(u - half, u + half, y + 0.86, y + 0.98, 0.42, 0.62, WHITE)
      for (const e of [-1, 1]) m.box(u + e * half - 0.09, u + e * half + 0.09, y, y + 0.98, 0, 0.62, WHITE)
    })
  }
}
/** Slopes in to the terrace, the terrace with its yard, and what stands on it. */
function roof(m: Mason): void {
  const eaves = inset(RING, -OUT), low = EAVES + 0.4
  m.at([0, 0], [1, 0])
  RING.forEach((_, i) => {
    const j = (i + 1) % RING.length, [a, b, c, d, e, f] = [eaves[i]!, eaves[j]!, TERRACE[j]!, TERRACE[i]!, YARD[j]!, YARD[i]!]
    m.quad([b[0], low, b[1]], [a[0], low, a[1]], [d[0], RIDGE, d[1]], [c[0], RIDGE, c[1]], TILE)
    m.quad([c[0], DECK, c[1]], [d[0], DECK, d[1]], [f[0], DECK, f[1]], [e[0], DECK, e[1]], FLOOR)
  })
  // Both seen from inside them.
  RING.forEach((_, i) => {
    const j = (i + 1) % RING.length, tall = m.at(TERRACE[i]!, TERRACE[j]!)
    m.panel(0, tall, DECK, RIDGE, 0, WHITE)
    const deep = m.at(YARD[i]!, YARD[j]!)
    m.panel(0, deep, heightOf(2), DECK, 0, COURT, 0.5, 0.6)
    closer(m, 1, () => { m.quad([deep, DECK, -0.2], [0, DECK, -0.2], [0, DECK + 0.9, -0.2], [deep, DECK + 0.9, -0.2], COURT); m.panel(0, deep, DECK, DECK + 0.9, 0, COURT) })
  })
  m.slab(YARD, heightOf(2), DARK)
  for (const [x, z, w, h] of [[-223.6, 231.6, 2.6, 2.3], [-222.3, 240.4, 2, 1.9], [-236.4, 221.6, 1.8, 1.7]] as const) hut(m, x, z, w, DECK, DECK + h, COURT, FLOOR)
  closer(m, 1, () => { for (const [x, z] of [[-231.6, 221.8], [-222.2, 236.2], [-233.4, 236.6]] as const) hut(m, x, z, 0.8, DECK, RIDGE + 0.9, WHITE, TILE) })
}
/** A square block that stands on the terrace, turned like the road. */
function hut(m: Mason, x: number, z: number, w: number, y0: number, y1: number, wall: Paint, top: Paint): void {
  const u: Point = [0.351 * w * 0.5, 0.936 * w * 0.5], at = (s: number, t: number): Point => [x + u[0] * s - u[1] * t, z + u[1] * s + u[0] * t]
  const ring = [at(-1, 1), at(-1, -1), at(1, -1), at(1, 1)]
  ring.forEach((b, i) => m.panel(0, m.at(ring[(i + 1) % 4]!, b), y0, y1, 0, wall))
  m.slab(ring, y1, top)
}

/** Little gabled windows on the slope over a side of the ring, each at its fraction of the way. */
function dormers(m: Mason, side: number, places: readonly number[]): void {
  const a = RING[(side + 1) % RING.length]!, b = RING[side]!, l = m.at(a, b), t = TERRACE[side]!
  const run = OUT + Math.abs((t[0] - b[0]) * (b[1] - a[1]) - (t[1] - b[1]) * (b[0] - a[0])) / l, low = EAVES + 0.4, rise = (RIDGE - low) / run, back = (y: number): number => OUT - (y - low) / rise
  m.flood = STREET
  for (const place of places) {
    const u = (1 - place) * l, w = 0.95, d = -0.55, y0 = low + (OUT - d) * rise, y1 = y0 + 1.25, top = Math.min(RIDGE, y1 + 0.6)
    const pane: Opening = { u, y0: y0 + 0.1, y1: y1 - 0.08, w: 1.05, depth: 0.14, joinery: SKIN.joinery }
    m.wall(u - w, u + w, y0 - 0.1, y1, d, YELLOW, [pane])
    m.quad([u - w, y1, d], [u + w, y1, d], [u, top, d], [u, top, d], YELLOW)
    for (const s of [-1, 1]) {
      const foot: readonly [number, number, number] = [u + s * w, y0 - 0.1, d], head: readonly [number, number, number] = [u + s * w, y1, d], rear: readonly [number, number, number] = [u + s * w, y1, back(y1)]
      if (s < 0) m.quad(rear, foot, head, head, YELLOW)
      else m.quad(foot, rear, head, head, YELLOW)
      const eave = [u + s * (w + 0.2), y1 - 0.1] as const, [p, q] = [[eave[0], eave[1], d + 0.25], [eave[0], eave[1], back(eave[1])]] as const, [r, k] = [[u, top, back(top)], [u, top, d + 0.25]] as const
      if (s < 0) m.quad(q, p, k, r, TILE)
      else m.quad(p, q, r, k, TILE)
    }
  }
}

function turret(m: Mason): void {
  const top = LOOKOUT.storeys[0]!.y + LOOKOUT.storeys[0]!.h + 0.3
  TURRET.forEach((b, i) => {
    const l = facade(m, TURRET[(i + 1) % 4]!, b, LOOKOUT)
    m.balustrade(0.3, l - 0.3, top, 0.9, 0.1, WHITE, 3)
  })
  m.slab(TURRET, top + 0.02, FLOOR)
}
