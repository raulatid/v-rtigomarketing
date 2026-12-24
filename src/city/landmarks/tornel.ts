/**
 * The block between Martínez Tornel and the town hall, first in line from the
 * air: a pale building with brown bays, a gallery and deep eaves, and one of
 * orange brick with burgundy bays, both under slopes of tile round a terrace.
 * Outline and floors from the cadastre and roofs from the aerial photograph;
 * how wide each window is and the colours, by eye. The shops go without a name.
 */
import { heightOf } from '../format'
import { type Flood, GLASS, type Mason, type Opening, paint, type Paint, type Point } from './mason'
import { inset } from './roofs'
import { closer, type Local } from './santoDomingoKit'

/** Clockwise on a map with the north on top, from the corner with Gran Vía. */
const RING: readonly Point[] = [[-263.2, 68.7], [-242.2, 69.7], [-235.6, 69.9], [-235.6, 74.8], [-198.3, 75.8], [-201.7, 90.5], [-204.6, 91.5], [-215.2, 95.2], [-228.9, 96.8], [-259.7, 93.7]]
/** Where the tiles end, a corner for each of those. */
const RIDGE_LINE: readonly Point[] = [[-255.8, 75.6], [-242.5, 76.2], [-240, 77], [-238, 79.6], [-207, 80.5], [-207.8, 84.6], [-209.5, 85.8], [-216, 88], [-230.5, 90], [-253.9, 88]]
/** Yards, dark from the air. */
const YARDS: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[] = [[-253.6, 77, -250.7, 87.4], [-244.6, 82, -242.3, 84.3], [-242, 86.8, -239.8, 88.8], [-238.8, 81.6, -235.6, 84.2], [-229.4, 80, -227.2, 81.6], [-219.8, 80.9, -217.7, 82.3]]
const TOP = heightOf(6), EAVES = TOP + 0.1, RIDGE = EAVES + 2.9, DECK = RIDGE - 1, OUT = 1.35

const PALE = paint(0xe0d8c8, 'plaster'), STONE = paint(0xb9b1a3, 'ashlar'), BROWN = paint(0x5e3826, 'lacquer'), RUST = paint(0x74482f, 'lacquer'), SHADE = paint(0x5a4a3f, 'plaster')
const BRICK = paint(0xbd7a50, 'brick'), WINE = paint(0x5c1f29, 'lacquer'), SHUTTER = paint(0x6e4438, 'lacquer'), OCHRE = paint(0xa8824c, 'tile'), PINK = paint(0xb07a62, 'tile'), RED = paint(0x9c5a49, 'plaster'), HUT = paint(0xc2b8a6, 'plaster'), DARK = paint(0x2a2826, 'plaster'), GREEN = paint(0x59655a, 'plaster')
const STREET: Flood = { colour: [0.6, 0.45, 0.29], from: [0], reach: 10 }
const base = (k: number): number => k ? heightOf(k) : 0

export function tornel(m: Mason): void {
  m.flood = STREET
  // Flush from floor to floor: nothing there to throw a shadow on the next.
  const { ledge } = m
  m.ledge = 1
  const side = (i: number): readonly [Point, Point] => [RING[(i + 1) % RING.length]!, RING[i]!]
  pale(m, ...side(8), 4)
  pale(m, ...side(9), 3)
  pale(m, ...side(0), 3)
  plain(m, ...side(1), base(0), TOP, PALE)
  plain(m, ...side(2), base(3), TOP, PALE)
  plain(m, ...side(3), base(3), TOP, BRICK)
  for (const i of [4, 5, 6, 7]) brick(m, ...side(i))
  low(m)
  roof(m)
  m.ledge = ledge
}

/** Two floors of stone, three with a bay between every two rows of windows, and a gallery under the eaves. */
function pale(m: Mason, a: Point, b: Point, modules: number): void {
  const l = m.at(a, b), two = base(2), five = base(5), step = (l - 2.4) / modules, bay = (i: number): number => 1.2 + step * (i + 0.24), trio = (i: number): number => 1.2 + step * (i + 0.72)
  const low = (y0: number, y1: number, w: number): Opening[] => Array.from({ length: modules * 2 }, (_, i) => ({ u: 1.2 + (step / 2) * (i + 0.5), y0, y1, w, joinery: BROWN }))
  m.wall(0, l, 0, base(1), 0, STONE, low(0.25, 3.5, 2.5))
  m.wall(0, l, base(1), two, 0, STONE, low(base(1) + 0.75, two - 0.55, 2.1))
  m.box(0, l, two - 0.12, two + 0.12, 0, 0.12, STONE)
  for (let k = 2; k < 5; k += 1) {
    const windows: Opening[] = []
    for (let i = 0; i < modules; i += 1) for (const s of [-1.15, 0, 1.15]) windows.push({ u: trio(i) + s, y0: base(k) + (k === 2 ? 0.2 : 0.95), y1: base(k) + 2.45, w: 0.78, depth: 0.42, joinery: null })
    m.wall(0, l, base(k), base(k + 1), 0, PALE, windows)
  }
  for (let i = 0; i < modules; i += 1) {
    const u = bay(i)
    glassed(m, u, [[u - 1.05, 0], [u - 1.05, 0.85], [u + 1.05, 0.85], [u + 1.05, 0]], two + 0.25, five - 0.15, BROWN, RUST)
    m.box(trio(i) - 1.85, trio(i) + 1.85, two + 0.1, two + 1.15, 0, 0.75, RUST)
  }
  // The gallery: glass well behind a rail of brown boards, posts, and the ceiling that runs out into the eaves.
  const n = modules * 2, deep = 1.5
  m.wall(0, l, five, TOP, -deep, SHADE, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * l) / n, y0: five + 0.1, y1: TOP - 0.4, w: (l / n) * 0.72, joinery: BROWN })))
  m.box(0, l, five - 0.1, five + 1.05, -0.12, 0.4, RUST)
  m.quad([0, five + 1.05, -deep], [l, five + 1.05, -deep], [l, five + 1.05, -0.12], [0, five + 1.05, -0.12], SHADE, 0.5, 0.5, [DOWN, DOWN, DOWN, DOWN])
  for (let i = 0; i <= n; i += 1) { const u = Math.min(l - 0.22, (i * l) / n); m.box(u, u + 0.22, five + 1.05, TOP, -0.05, 0.17, BROWN) }
  m.quad([0, EAVES - 0.1, -deep], [l, EAVES - 0.1, -deep], [l, EAVES - 0.1, 0], [0, EAVES - 0.1, 0], BROWN, 0.5, 0.75)
}
/** Sheltered: no snow on it. */
const DOWN: Local = [0, 0, 1]

/** Shop glass between piers, a strip of windows over a burgundy band, and then bays, shutters and narrow windows up to the eaves. */
function brick(m: Mason, a: Point, b: Point): void {
  const l = m.at(a, b), n = Math.max(1, Math.round(l / 7.2)), step = l / n
  if (l < 5) { plain(m, a, b, 0, TOP, BRICK); return }
  const at = (i: number, t: number): number => step * (i + t), each = (list: (i: number) => Opening[]): Opening[] => Array.from({ length: n }, (_, i) => list(i)).flat()
  const shop = (y0: number, y1: number): Opening[] => each((i) => [{ u: at(i, 0.13), y0, y1, w: 1.15, joinery: WINE }, { u: at(i, 0.45), y0, y1, w: 2.5, joinery: WINE }, { u: at(i, 0.82), y0, y1, w: 1.9, joinery: WINE }])
  m.wall(0, l, 0, base(1), 0, BRICK, shop(0.15, 3.2))
  m.wall(0, l, base(1), base(2), 0, BRICK, shop(base(1) + 0.35, base(2) - 0.5))
  for (const o of shop(3.35, base(1) + 0.35)) m.box(o.u - o.w / 2, o.u + o.w / 2, o.y0, o.y1, 0, 0.05, WINE)
  for (let k = 2; k < 6; k += 1) m.wall(0, l, base(k), base(k + 1), 0, BRICK, each((i) => [
    { u: at(i, 0.13), y0: base(k) + 0.85, y1: base(k) + 2.4, w: 1.05, depth: 0.42, joinery: null },
    { u: at(i, 0.82), y0: base(k) + 0.6, y1: base(k) + 2.5, w: 1.9, depth: 0.42, joinery: null, back: (i + k) % 3 === 0 ? SHUTTER : GLASS },
  ]))
  for (let i = 0; i < n; i += 1) { const u = at(i, 0.45); glassed(m, u, [[u - 1.5, 0], [u - 0.95, 0.85], [u + 0.95, 0.85], [u + 1.5, 0]], base(2) + 0.1, base(6) - 0.5, WINE, WINE) }
}
/** Three faces of glass over sills, from floor to floor: `line` is their outline from above. */
function glassed(m: Mason, u: number, line: readonly Point[], y0: number, y1: number, sash: Paint, body: Paint): void {
  const floors = Math.round((y1 - y0) / 3), h = (y1 - y0) / floors
  for (let k = 0; k < floors; k += 1) for (let i = 0; i < 3; i += 1) {
    const [a, b] = [line[i]!, line[i + 1]!], face = (low: number, high: number, p: Paint, tone = 0.5): void => m.quad([a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]], p, tone), y = y0 + k * h
    face(y, y + 0.85, body)
    m.glaze({ u, y0: y + 0.85, y1: y + h - 0.1, w: 3 }, () => face(y + 0.85, y + h - 0.1, GLASS, m.random()))
    face(y + h - 0.1, y + h, body)
    closer(m, 2, () => {
      const s = (a[0] + b[0]) / 2, d = (a[1] + b[1]) / 2
      for (const [x, z] of [[s, d], b] as const) m.box(x - 0.05, x + 0.05, y + 0.85, y + h, z - 0.05, z + 0.05, sash)
      if (i === 1) m.box(a[0], b[0], y + h * 0.74, y + h * 0.74 + 0.08, a[1] - 0.05, a[1] + 0.05, sash)
    })
  }
  for (const [y, up] of [[y0, -1], [y1, 1]] as const) {
    const q = line.map(([x, d]): Local => [x, y, d]) as [Local, Local, Local, Local]
    if (up > 0) m.quad(q[0], q[1], q[2], q[3], body)
    else m.quad(q[3], q[2], q[1], q[0], body, 0.5, 0.6)
  }
}

/** To the lane: windows and nothing else. */
function plain(m: Mason, a: Point, b: Point, y0: number, y1: number, wall: Paint): void {
  const l = m.at(a, b), n = Math.max(1, Math.floor(l / 3.6))
  for (let k = 0; k < 6; k += 1) if (base(k) >= y0 - 0.01 && base(k) < y1 - 0.01) m.wall(0, l, base(k), Math.min(y1, base(k + 1)), 0, wall, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * l) / n, y0: base(k) + 1, y1: base(k) + 2.4, w: 1.2, depth: 0.3, joinery: null })))
}
/** Three floors on the lane at the back, under a flat roof. */
function low(m: Mason): void {
  const ring: readonly Point[] = [[-235.6, 69.9], [-197.1, 70.9], [-198.3, 75.8], [-235.6, 74.8]]
  plain(m, ring[1]!, ring[0]!, 0, base(3), BRICK)
  plain(m, ring[2]!, ring[1]!, 0, base(3), BRICK)
  m.slab(ring, base(3), GREEN, 0.8)
  for (const [a, b] of [[ring[1]!, ring[0]!], [ring[2]!, ring[1]!]] as const) { const l = m.at(a, b); m.box(0, l, base(3) - 0.2, base(3) + 0.7, -0.25, 0.08, STONE) }
}

function roof(m: Mason): void {
  const eaves = inset(RING, -OUT)
  RING.forEach((_, i) => {
    const j = (i + 1) % RING.length, [a, b, c, d] = [eaves[i]!, eaves[j]!, RIDGE_LINE[j]!, RIDGE_LINE[i]!], [p, q] = [RING[i]!, RING[j]!], brown = i === 9 || i < 3 || i === 8, y = EAVES - 0.1
    m.at([0, 0], [1, 0])
    m.quad([b[0], EAVES, b[1]], [a[0], EAVES, a[1]], [d[0], RIDGE, d[1]], [c[0], RIDGE, c[1]], i === 9 || i === 0 || i === 8 ? OCHRE : PINK)
    // Their underside, lit from the street.
    m.quad([q[0], y, q[1]], [p[0], y, p[1]], [a[0], y, a[1]], [b[0], y, b[1]], brown ? BROWN : SHADE, 0.5, 0.75)
    m.panel(0, m.at(b, a), EAVES - 0.28, EAVES + 0.02, 0, brown ? RUST : SHADE)
    // Seen from the terrace.
    m.panel(0, m.at(d, c), DECK, RIDGE, 0, HUT)
  })
  m.slab(RIDGE_LINE, DECK, RED, 0.75)
  for (const [x0, z0, x1, z1] of YARDS) {
    const ring: readonly Point[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    // Steep enough, for the shader, to keep no snow: what is down there is dark.
    m.slab(ring, DECK + 0.04, DARK, 0.3)
    closer(m, 1, () => ring.forEach((p, i) => { const l = m.at(ring[(i + 1) % 4]!, p); m.box(-0.2, l + 0.2, DECK, DECK + 0.7, -0.2, 0, HUT); m.quad([l, DECK, -0.2], [0, DECK, -0.2], [0, DECK + 0.7, -0.2], [l, DECK + 0.7, -0.2], HUT) }))
  }
  for (const [x, z, w, h] of [[-247.6, 79, 3.2, 2.3], [-233, 82.6, 3, 2.6], [-223.8, 84.4, 3.4, 2.2], [-213, 83.4, 2.6, 2.4]] as const) hut(m, x, z, w, DECK, DECK + h)
  closer(m, 1, () => { for (const [x, z] of [[-246.4, 86], [-230.6, 87], [-226, 87.4], [-220.6, 86.4], [-215.6, 81.8], [-209.8, 82.2]] as const) hut(m, x, z, 0.9, DECK, RIDGE + 0.6) })
}
function hut(m: Mason, x: number, z: number, w: number, y0: number, y1: number): void {
  const h = w / 2, ring: readonly Point[] = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]]
  ring.forEach((p, i) => m.panel(0, m.at(ring[(i + 1) % 4]!, p), y0, y1, 0, HUT))
  m.slab(ring, y1, RED, 0.8)
}
