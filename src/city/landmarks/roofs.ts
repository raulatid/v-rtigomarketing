/** What the city hall and the bishop's palace show to the sky, measured on the aerial photograph: they open the home. */
import { type Flood, GLASS, IRON, type Mason, paint, type Paint, type Point } from './mason'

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

/** Whether a spot is inside an outline. */
export function within(ring: readonly Point[], x: number, z: number): boolean {
  return ring.reduce((odd, p, i) => { const q = ring[(i + ring.length - 1) % ring.length]!; return p[1] > z !== q[1] > z && x < ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]) + p[0] ? !odd : odd }, false)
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

/** A machine for the air: its box on two rails, the slats of its side and the fan on top. */
function machine(m: Mason, x: number, z: number, y: number, w: number, d: number, h: number): void {
  const shell = paint(0xb4b7b6, 'plaster'), slats = paint(0x4c5052, 'plaster')
  block(m, [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], y + 0.2, y + h, shell, shell)
  world(m)
  m.box(x + 0.1, x + w - 0.1, y, y + 0.2, z + 0.15, z + d - 0.15, IRON)
  m.panel(x + 0.15, x + w - 0.15, y + 0.4, y + h - 0.2, z + d + 0.01, slats)
  for (let f = 0; f < Math.max(1, Math.round(w / 1.5)); f += 1) { const u = x + (w * (f + 0.5)) / Math.max(1, Math.round(w / 1.5)); m.turned(u, z + d / 2, y + h, [[0.5, 0], [0.5, 0.16], [0.42, 0.16], [0.4, 0.06], [0, 0.07]], slats, 10) }
}
/** A wall one leans on, with its coping, along points on a roof: seen from both sides. */
function parapet(m: Mason, line: readonly Point[], y: number, h: number, p: Paint, cap: Paint): void {
  line.forEach((b, i) => {
    const a = line[i - 1]
    if (!a) return
    const l = m.at(a, b)
    m.panel(0, l, y, y + h, 0.13, p)
    m.quad([l, y, -0.13], [0, y, -0.13], [0, y + h, -0.13], [l, y + h, -0.13], p)
    m.box(-0.13, l + 0.13, y + h, y + h + 0.1, -0.2, 0.2, cap)
    m.quad([l + 0.13, y + h, -0.2], [-0.13, y + h, -0.2], [-0.13, y + h + 0.1, -0.2], [l + 0.13, y + h + 0.1, -0.2], cap)
  })
}

/** Terraces of tile, a wing under a ridge along the street behind, and the yard that lights the offices. */
export function townHallRoof(m: Mason, y: number): void {
  const terrace = paint(0xc2ab88), red = paint(0xa85f45), white = paint(0xd9d5ca, 'plaster'), salmon = paint(0xd48c72, 'plaster'), lamp: Flood = { colour: [0.5, 0.38, 0.24], from: [0], reach: 30 }
  const yard: Point[] = [[-163.9, 95.2], [-132.2, 86], [-132.2, 101.2], [-166.4, 101.2]]
  m.slab([[-166.4, 101.2], [-120.6, 101.2], [-122.57, 116.83], [-149.9, 114.47], [-169.19, 113.08], [-167.38, 105.62], [-166.96, 105.55]], y, terrace, 0.55)
  m.slab([[-132.2, 82.4], [-120.6, 78.9], [-122.4, 72.8], [-119.2, 74.2], [-118.45, 76.2], [-120.6, 101.2], [-132.2, 101.2]], y, red, 0.52)
  // Down to the first floor, with the light of whoever stayed late.
  m.flood = { colour: [0.42, 0.33, 0.22], from: [4], reach: 8 }
  lining(m, yard, (l) => {
    const n = Math.max(2, Math.round(l / 3.6)), step = l / n
    for (let floor = 0; floor < 3; floor += 1) {
      const base = 4 + floor * ((y - 4) / 3), high = (y - 4) / 3
      m.wall(0, l, base, base + high, 0, white, Array.from({ length: n }, (_, i) => ({ u: (i + 0.5) * step, y0: base + 0.9, y1: base + 2.7, w: 1.5, joinery: IRON })))
    }
  })
  m.slab(yard, 4, terrace)
  m.flood = lamp
  parapet(m, [...yard, yard[0]!], y, 0.95, white, STONE)
  parapet(m, [[-120.9, 101.2], [-132.2, 101.2]], y, 0.95, salmon, STONE)
  // Over the stairs, in the middle of it, four slopes of tile and a finial.
  const stairs: readonly [Point, Point, Point, Point] = [[-154.6, 93.6], [-142.6, 90.2], [-141.2, 100.6], [-154.2, 101.2]], eaves = inset(stairs, -0.5)
  block(m, stairs, 4, y + 0.5, white, terrace)
  slopes(m, eaves, y + 0.45, stairs.map(() => [-148.2, 96.4] as const), y + 3.1, TILE)
  m.at([-148.2, 96.4], [-147.2, 96.4])
  m.turned(0, 0, y + 2.95, [[0.3, 0], [0.12, 0.25], [0.26, 0.55], [0, 0.95]], STONE, 8)
  // Tile over the wing behind: two slopes and a hip at each end.
  const wing: Point[] = [[-166.1, 85.5], [-122, 72.5], [-119.2, 78.4], [-119.6, 82.2], [-163.6, 95.2]], comb: readonly [Point, Point] = [[-160, 89.6], [-124, 79]]
  world(m)
  const at = ([x, z]: Point, h: number): readonly [number, number, number] => [x, h, z], up = y + 2.3
  m.quad(at(wing[1]!, y + 0.1), at(wing[0]!, y + 0.1), at(comb[0], up), at(comb[1], up), TILE)
  m.quad(at(wing[4]!, y + 0.1), at(wing[3]!, y + 0.1), at(comb[1], up), at(comb[0], up), TILE)
  m.quad(at(wing[0]!, y + 0.1), at(wing[4]!, y + 0.1), at(comb[0], up), at(comb[0], up), TILE)
  m.quad(at(wing[3]!, y + 0.1), at(wing[1]!, y + 0.1), at(comb[1], up), at(comb[1], up), TILE)
  for (const t of [0.12, 0.38, 0.66, 0.9]) chimney(m, comb[0][0] + (comb[1][0] - comb[0][0]) * t, comb[0][1] + (comb[1][1] - comb[0][1]) * t + 1.2, up - 0.3, salmon, STONE)
  // The skylight of the plenary hall: panes with the light on under them, and their bars.
  const [sx, sz, sw, sd] = [-159, 103.4, 9.4, 5.4], panes = paint(0xffca86, 'glow')
  block(m, [[sx, sz], [sx + sw, sz], [sx + sw, sz + sd], [sx, sz + sd]], y, y + 0.6, white, IRON)
  world(m)
  for (const s of [-1, 1]) {
    const eave = sz + sd / 2 + (s * sd) / 2, ridge = sz + sd / 2
    for (let i = 0; i < 6; i += 1) {
      const a = sx + 0.12 + (i * sw) / 6, b = sx - 0.12 + ((i + 1) * sw) / 6, low = y + 0.66, high = y + 1.75, dim = 0.2 + 0.13 * ((i * 5 + (s > 0 ? 2 : 0)) % 4)
      if (s > 0) m.quad([a, low, eave], [b, low, eave], [b, high, ridge], [a, high, ridge], panes, dim, dim)
      else m.quad([b, low, eave], [a, low, eave], [a, high, ridge], [b, high, ridge], panes, dim, dim)
    }
  }
  m.box(sx - 0.1, sx + sw + 0.1, y + 1.72, y + 1.86, sz + sd / 2 - 0.12, sz + sd / 2 + 0.12, IRON)
  // The little red dome over the main stairs, on its drum, with a window to each side.
  m.at([-127.2, 94.4], [-126.2, 94.4])
  m.turned(0, 0, y, [[2.7, 0], [2.7, 1.5], [3, 1.6], [3, 1.85], [2.6, 1.9]], white, 16)
  m.turned(0, 0, y + 1.9, [[2.6, 0], [2.35, 0.9], [1.6, 1.75], [0.55, 2.2], [0, 2.3]], TILE, 16)
  m.turned(0, 0, y + 4.1, [[0.34, 0], [0.34, 0.5], [0.44, 0.55], [0.1, 0.9], [0, 1.4]], STONE, 8)
  for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a); m.at([-127.2 + c * 2.66, 94.4 + s * 2.66], [-127.2 + c * 2.66 - s, 94.4 + s * 2.66 + c]); m.quad([0.4, y + 0.4, 0], [-0.4, y + 0.4, 0], [-0.4, y + 1.25, 0], [0.4, y + 1.25, 0], GLASS, k % 3 ? 0.8 : 0.3) }
  // The way out to the terrace, and the machines nobody looks at.
  block(m, [[-131.6, 103], [-127, 103], [-127, 107], [-131.6, 107]], y, y + 2.7, salmon, terrace)
  world(m)
  m.panel(-130.2, -129.1, y, y + 2.1, 107.02, paint(0x4a5a52, 'wood'))
  m.box(-131.8, -126.8, y + 2.7, y + 2.86, 102.8, 107.2, STONE)
  for (const [x, z, w, d, h] of [[-139.4, 103, 3, 1.4, 1.5], [-139.4, 105.4, 3, 1.4, 1.5], [-144.6, 109.8, 1.6, 1.2, 1.3], [-142.2, 109.9, 1.6, 1.2, 1.3], [-124.6, 108.2, 1.5, 1.2, 1.3], [-124.9, 85.2, 1.6, 1.3, 1.3], [-129.6, 87.8, 1.5, 1.2, 1.2], [-122.8, 90.4, 1.4, 1.1, 1.2]] as const) machine(m, x, z, y, w, d, h)
  // A duct from the machines to the yard, and two masts.
  world(m)
  m.box(-146.2, -139.4, y + 0.5, y + 0.95, 103.4, 103.9, paint(0xa4a8a8, 'plaster'))
  for (const [x, z, h] of [[-134.4, 104.4, 5.2], [-157.5, 111, 3.6]] as const) { m.turned(x, z, y, [[0.05, 0], [0.035, h]], IRON, 5); for (let k = 0; k < 4; k += 1) m.box(x - 0.6 + k * 0.08, x + 0.6 - k * 0.08, y + h - 0.2 - k * 0.32, y + h - 0.16 - k * 0.32, z - 0.02, z + 0.02, IRON) }
}
