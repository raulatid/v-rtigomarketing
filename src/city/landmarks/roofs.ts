/** What the city hall and the bishop's palace show to the sky, measured on the aerial photograph: they open the home. */
import { GLASS, IRON, type Mason, paint, type Paint, type Point } from './mason'

/** From here on the mason speaks in the city's own coordinates: x, height, z. */
const world = (m: Mason): void => { m.at([0, 0], [1, 0]) }

/** The same outline, pushed in. Corners go clockwise on a map with the north on top. */
export function inset(ring: readonly Point[], by: number): Point[] {
  const n = ring.length
  const edge = (i: number): readonly [Point, Point] => {
    const a = ring[(i + n) % n]!, b = ring[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), d: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    return [[a[0] - d[1] * by, a[1] + d[0] * by], d]
  }
  return ring.map((_, i) => {
    const [p, d] = edge(i - 1), [q, e] = edge(i), cross = d[0] * e[1] - d[1] * e[0]
    if (Math.abs(cross) < 0.02) return q
    const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / cross
    return [p[0] + d[0] * t, p[1] + d[1] * t]
  })
}

/** One slope for each side, from an outline up or down to another. */
function slopes(m: Mason, outer: readonly Point[], y0: number, inner: readonly Point[], y1: number, p: Paint): void {
  world(m)
  outer.forEach((a, i) => {
    const j = (i + 1) % outer.length, b = outer[j]!, c = inner[i]!, d = inner[j]!
    m.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], p)
  })
}
/** The walls round a hole, seen from inside it. */
function lining(m: Mason, ring: readonly Point[], draw: (length: number) => void): void {
  ring.forEach((a, i) => draw(m.at(a, ring[(i + 1) % ring.length]!)))
}
function chimney(m: Mason, x: number, z: number, y: number, p: Paint, cap: Paint): void {
  world(m)
  m.box(x - 0.55, x + 0.55, y - 1.5, y + 1.5, z - 0.4, z + 0.4, p)
  m.quad([x + 0.55, y - 1.5, z - 0.4], [x - 0.55, y - 1.5, z - 0.4], [x - 0.55, y + 1.5, z - 0.4], [x + 0.55, y + 1.5, z - 0.4], p)
  m.box(x - 0.7, x + 0.7, y + 1.5, y + 1.72, z - 0.55, z + 0.55, cap)
}
/** A block that stands on a roof, seen from every side. */
function block(m: Mason, [a, b, c, d]: readonly [Point, Point, Point, Point], y0: number, y1: number, wall: Paint, top: Paint): void {
  for (const [p, q] of [[d, c], [c, b], [b, a], [a, d]] as const) { const l = m.at(p, q); m.panel(0, l, y0, y1, 0, wall) }
  m.slab([a, b, c, d], y1, top)
}

const TILE = paint(0x8a5638, 'tile'), STONE = paint(0xc3a27a), PALE = paint(0xe0d3b6, 'plaster'), BRICK = paint(0xb98a63, 'brick')

/** A square of two rings of tile, one lower than the other, round the cloister; and the long wing to the river. */
export function palaceRoof(m: Mason, eaves: number): void {
  const wall: Point[] = [[-110.97, 68.35], [-62.02, 74.16], [-67.42, 122.96], [-116.89, 117.06]]
  const edge = inset(wall, -0.95), ridge = inset(wall, 5.8), fall = inset(wall, 11), low = eaves + 0.15
  slopes(m, edge, eaves, ridge, eaves + 2.8, TILE)
  slopes(m, ridge, eaves + 2.8, fall, eaves + 0.75, TILE)
  lining(m, fall, (l) => { m.panel(0, l, low - 0.2, eaves + 0.75, 0, PALE); m.box(0, l, eaves + 0.55, eaves + 0.85, 0, 0.3, STONE) })
  const court = inset(wall, 17.2), lip = inset(wall, 16.6), foot = low - 1.75
  slopes(m, fall, low, lip, foot, TILE)
  // The cloister: three arches a side, balconies over them, and its lamps.
  m.flood = { colour: [0.95, 0.62, 0.34], from: [0], reach: 9 }
  const joinery = paint(0x3d7f74, 'wood'), red = paint(0xa4533f, 'plaster')
  lining(m, court, (l) => {
    const bays = [l / 2 - 4.7, l / 2, l / 2 + 4.7]
    m.wall(0, l, 0, 5.4, 0, STONE, bays.map((u) => ({ u, y0: 0, y1: 4.6, w: 3.3, arch: 1.65, depth: 0.9, joinery: null })))
    m.wall(0, l, 5.4, 10.4, 0, red, bays.map((u) => ({ u, y0: 5.6, y1: 8.8, w: 1.5, joinery })))
    m.wall(0, l, 10.4, foot, 0, PALE, bays.map((u) => ({ u, y0: 11.0, y1: 12.9, w: 1.2, joinery })))
    for (const u of bays) { m.surround({ u, y0: 5.6, y1: 8.8, w: 1.5 }, 0.28, 0, 0.1, STONE); m.balcony(u, 2.3, 5.6, 0.55, 0, STONE) }
    m.cornice(0, l, 5.1, 0.5, 0.35, STONE)
    m.cornice(0, l, foot - 0.45, 0.6, 0.6, STONE)
  })
  m.slab(court, 0.04, paint(0xb7a990))
  // Three chimneys on each slope, as the photograph has them.
  for (const [i, a] of ridge.entries()) {
    const b = ridge[(i + 1) % 4]!
    for (const t of [0.16, 0.5, 0.86]) chimney(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, eaves + 3, BRICK, STONE)
  }
  // The wing: hipped over the Glorieta, its ridge running back into the square.
  const west: Point = [-72.56, 160.15], east: Point = [-58.22, 161.77], north: Point = [-54.97, 130.26], back: Point = [-67.42, 122.96], rise = eaves + 3
  const o = 0.95, hip: Point = [-64.6, 153.6], far: Point = [-61.6, 121.5], mid: Point = [-62.31, 129.1]
  world(m)
  m.quad([back[0] - o, eaves, back[1] - 2], [west[0] - o, eaves, west[1] + o], [hip[0], rise, hip[1]], [far[0], rise, far[1]], TILE)
  m.quad([west[0] - o, eaves, west[1] + o], [east[0] + o, eaves, east[1] + o], [hip[0], rise, hip[1]], [hip[0], rise, hip[1]], TILE)
  m.quad([east[0] + o, eaves, east[1] + o], [north[0] + o, eaves, north[1] - o], [mid[0], rise, mid[1]], [hip[0], rise, hip[1]], TILE)
  m.quad([north[0] + o, eaves, north[1] - o], [-59.26, eaves, 129.29 - o], [mid[0], rise, mid[1]], [mid[0], rise, mid[1]], TILE)
  m.quad([-59.26 + o, eaves + 0.6, 129.29], [-58.34 + o, eaves + 0.6, 121], [far[0], rise, far[1]], [mid[0], rise, mid[1]], TILE)
  for (const t of [0.12, 0.45, 0.78]) chimney(m, far[0] + (hip[0] - far[0]) * t, far[1] + (hip[1] - far[1]) * t, rise + 0.1, BRICK, STONE)
  // The low houses between the palace and the seminary.
  m.slab([[-62.02, 74.16], [-46.82, 82.36], [-50.52, 90.62], [-54.55, 90.72], [-58.67, 89.29], [-62.82, 84.11]], eaves - 0.1, TILE)
}

/** Terraces of tile, a wing under a ridge along the street behind, and the yard that lights the offices. */
export function townHallRoof(m: Mason, y: number): void {
  const terrace = paint(0xb9ab92), red = paint(0x9a5a42), white = paint(0xd9d5ca, 'plaster')
  const yard: Point[] = [[-163.9, 95.2], [-132.2, 86], [-132.2, 101.2], [-166.4, 101.2]]
  m.slab([[-166.4, 101.2], [-120.6, 101.2], [-122.57, 116.83], [-149.9, 114.47], [-169.19, 113.08], [-167.38, 105.62], [-166.96, 105.55]], y, terrace)
  m.slab([[-132.2, 82.4], [-119.2, 78.4], [-118.4, 79], [-120.6, 101.2], [-132.2, 101.2]], y, red)
  // Down to the first floor, with the light of whoever stayed late.
  m.flood = { colour: [0.42, 0.33, 0.22], from: [4], reach: 8 }
  lining(m, yard, (l) => {
    const n = Math.max(2, Math.round(l / 3.6)), step = l / n
    for (let floor = 0; floor < 3; floor += 1) {
      const base = 4 + floor * ((y - 4) / 3), high = (y - 4) / 3
      m.wall(0, l, base, base + high, 0, white, Array.from({ length: n }, (_, i) => ({ u: (i + 0.5) * step, y0: base + 0.9, y1: base + 2.7, w: 1.5, joinery: IRON })))
    }
    m.box(0, l, y, y + 0.7, -0.25, 0, white)
  })
  m.slab(yard, 4, terrace)
  // The lantern over the stairs, in the middle of it.
  const lantern: readonly [Point, Point, Point, Point] = [[-154.6, 93.6], [-142.6, 90.2], [-141.2, 100.6], [-154.2, 101.2]], glass = paint(0xb9c4cc)
  block(m, lantern, 4, y + 0.4, white, terrace)
  slopes(m, lantern, y + 0.45, lantern.map(() => [-148.2, 96.4] as const), y + 2.6, glass)
  // Tile over the wing behind: two slopes and a hip at each end.
  const wing: Point[] = [[-165.2, 86.3], [-121.9, 73.6], [-119.2, 78.4], [-119.6, 82.2], [-163.6, 95.2]], comb: readonly [Point, Point] = [[-160, 89.6], [-124, 79]]
  world(m)
  const at = ([x, z]: Point, h: number): readonly [number, number, number] => [x, h, z], up = y + 2.3
  m.quad(at(wing[1]!, y + 0.1), at(wing[0]!, y + 0.1), at(comb[0], up), at(comb[1], up), TILE)
  m.quad(at(wing[4]!, y + 0.1), at(wing[3]!, y + 0.1), at(comb[1], up), at(comb[0], up), TILE)
  m.quad(at(wing[0]!, y + 0.1), at(wing[4]!, y + 0.1), at(comb[0], up), at(comb[0], up), TILE)
  m.quad(at(wing[3]!, y + 0.1), at(wing[1]!, y + 0.1), at(comb[1], up), at(comb[1], up), TILE)
  // The skylight of the plenary hall: a lit grid, half under the snow.
  const sky: readonly [Point, Point, Point, Point] = [[-158.6, 103.2], [-149.4, 103.6], [-149.8, 109], [-159, 108.6]]
  block(m, sky, y, y + 0.7, white, GLASS)
  world(m)
  for (let i = 0; i <= 6; i += 1) { const x = sky[0][0] + (i / 6) * 9.2; m.box(x - 0.06, x + 0.06, y + 0.7, y + 0.82, 103.3, 108.8, IRON) }
  // The little red dome over the main stairs, on its drum.
  m.at([-127.2, 94.4], [-126.2, 94.4])
  m.turned(0, 0, y, [[2.7, 0], [2.7, 1.5], [3, 1.6], [3, 1.85], [2.6, 1.9]], white, 16)
  m.turned(0, 0, y + 1.9, [[2.6, 0], [2.35, 0.9], [1.6, 1.75], [0.55, 2.2], [0, 2.3]], TILE, 16)
  // Lift housing and the machines nobody looks at.
  block(m, [[-131.6, 103], [-127, 103], [-127, 107], [-131.6, 107]], y, y + 2.6, white, terrace)
  for (const [x, z, w, h] of [[-138, 104.4, 2.4, 1.3], [-141.8, 104.6, 2.4, 1.3], [-145.4, 109.6, 1.8, 1.1], [-136.4, 110.2, 3.2, 1.5], [-124.6, 108.8, 1.6, 1.2], [-125, 86.6, 2.2, 1.2], [-129.4, 85.6, 1.6, 1]] as const) {
    block(m, [[x, z], [x + w, z], [x + w, z + 1.4], [x, z + 1.4]], y + 0.15, y + h, paint(0xa9adae, 'plaster'), paint(0x7d8283))
  }
}
