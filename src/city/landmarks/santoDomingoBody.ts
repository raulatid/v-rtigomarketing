/**
 * Behind the towers: the transept under its dome of glazed tile, the nave
 * under one long roof, the chapels with their buttresses stepping down, and
 * the low sacristy at the corner of the school. Laid out on the aerial photograph.
 */
import { type Mason, type Opening, paint, type Point, RAIL } from './mason'
import { closer, type Four, type Frame, glazed } from './santoDomingoKit'
import { AFAR, CROWN, DEEP, FOOT, FRONT, GLAZE, GLAZE_PALE, LEAD, VOID } from './santoDomingoTowers'
import { weathered } from './weather'

const CREAM = paint(0xd8bf95, 'plaster'), OCHRE = paint(0xbd8748, 'plaster'), YELLOW = paint(0xdcb878, 'plaster'), RIB = paint(0xcfc8bb), WHITE = paint(0xe6e0d2, 'lacquer')
const TILE = paint(0x8a5638, 'tile'), OLD = paint(0x7a4c34, 'tile')
/** Of the nave: its two walls, where it ends to the west, its eaves and its ridge. */
const SOUTH = 4.3, NORTH = 16.6, WEST = -50.6, EAVES = 15.3, RIDGE = 18
/** Of the transept, from front to back; and the outer walls of the chapels. */
const NEAR = -DEEP, FAR = -20.7, CHAPEL_S = 0.35, CHAPEL_N = 21.3
const CUPOLA: Point = [10.4, -14.7]

export function body(m: Mason, f: Frame): void {
  m.flood = { colour: [0.85, 0.6, 0.36], from: [0, 11, 16.4], reach: 7 }
  nave(m, f)
  transept(m, f)
  dome(m, f)
  sacristy(m, f)
}

function nave(m: Mason, f: Frame): void {
  const bays = 6, step = (FAR - WEST) / bays
  for (const side of ['left', 'right'] as const) {
    const left = side === 'left', wall = left ? SOUTH : NORTH, out = left ? CHAPEL_S : CHAPEL_N
    // The nave's own wall over the chapels, with a blind arch in each bay and a window in it.
    const l = f.stand(m, side, left ? wall : 0, left ? 0 : wall, WEST, FAR), bay = Array.from({ length: bays }, (_, i) => (i + 0.5) * step)
    m.weather = { cell: 2.3, at: weathered({ lamps: bay, levels: [0, 10.4], ledges: [EAVES - 0.2], dirt: 0.9 }) }
    m.wall(0, l, 9.6, EAVES, 0, CREAM, bay.map((u): Opening => ({ u, y0: 11.6, y1: 14.5, w: 2.3, arch: 1.15, depth: 0.22, back: OCHRE, joinery: null })))
    for (const u of bay) m.panel(u - 0.5, u + 0.5, 12.2, 13.7, -0.18, VOID)
    m.cornice(0, l, EAVES - 0.4, 0.4, 0.4, OCHRE)
    // The chapels: a low wall, a slope of tile up to the nave.
    f.stand(m, side, left ? out : 0, left ? 0 : out, WEST, FAR)
    m.weather = { cell: 2.3, at: weathered({ lamps: bay, levels: [0], ledges: [8.3], dirt: 1.1 }) }
    m.wall(0, l, 0, 8.4, 0, CREAM, bay.map((u): Opening => ({ u, y0: 5, y1: 6.7, w: 1.1, arch: 0.55, joinery: WHITE })))
    m.box(0, l, 0, 1, 0, 0.08, FOOT)
    m.cornice(0, l, 8.1, 0.35, 0.35, OCHRE)
    const over = left ? -0.45 : 0.45
    f.slope(m, [[out + over, 8.35, WEST], [out + over, 8.35, FAR], [wall, 10.6, FAR], [wall, 10.6, WEST]], TILE)
    m.weather = null
    // Buttresses between the bays, in two steps with a cap of tile on each.
    for (let i = 0; i < bays; i += 1) {
      const d = WEST + 0.55 + i * step, half = 0.42, mid = wall + (out - wall) * 0.48
      for (const [a, b, y0, high, low] of [[wall, mid, 9.4, 14.6, 13.7], [mid, out, 8.2, 12.2, 10.6]] as const) {
        const u0 = Math.min(a, b), u1 = Math.max(a, b)
        for (const face of ['front', 'back'] as const) {
          const w = f.stand(m, face, u0, u1, d - half, d + half), up = (face === 'front') === left // is the high side to the right?
          m.quad([0, y0, 0], [w, y0, 0], [w, up ? high : low, 0], [0, up ? low : high, 0], CREAM)
        }
        const end = f.stand(m, left ? 'left' : 'right', u0, u1, d - half, d + half)
        m.panel(0, end, y0, low, 0, CREAM)
        f.slope(m, [[b + (left ? -0.12 : 0.12), low + 0.02, d - half - 0.1], [b + (left ? -0.12 : 0.12), low + 0.02, d + half + 0.1], [a, high + 0.08, d + half + 0.1], [a, high + 0.08, d - half - 0.1]], OLD)
      }
    }
  }
  f.gabledAcross(m, SOUTH, NORTH, WEST - 0.3, CUPOLA[1], EAVES, RIDGE, TILE)
  // Its west gable, over the shoulders of the other front.
  f.stand(m, 'back', SOUTH, NORTH, WEST, 0)
  const wide = NORTH - SOUTH
  m.panel(0, wide, 8, EAVES, 0, CREAM)
  m.quad([0, EAVES, 0], [wide, EAVES, 0], [wide / 2, RIDGE - 0.05, 0], [wide / 2, RIDGE - 0.05, 0], CREAM)
  // The dormers along both slopes.
  for (const s of [-1, 1]) for (const d of [-45, -36.5, -28]) {
    const u = (SOUTH + NORTH) / 2 + s * 3.3, y = RIDGE - 3.3 * ((RIDGE - EAVES) / (wide / 2))
    f.block(m, u - 0.45, u + 0.45, d - 0.45, d + 0.45, y - 0.4, y + 0.75, CREAM)
    f.gabled(m, u - 0.55, u + 0.55, d - 0.45, d + 0.45, y + 0.75, y + 1.1, TILE, 0.12)
    f.stand(m, s < 0 ? 'left' : 'right', u - 0.45, u + 0.45, d - 0.45, d + 0.45)
    m.panel(0.2, 0.7, y + 0.05, y + 0.6, 0.01, VOID)
  }
}

function transept(m: Mason, f: Frame): void {
  const from = CHAPEL_S, to = CHAPEL_N, middle = (NEAR + FAR) / 2, half = (NEAR - FAR) / 2
  for (const side of ['left', 'right'] as const) {
    const l = f.stand(m, side, from, to, FAR, NEAR), low = side === 'left' ? 11.5 : 0, c = l / 2
    m.weather = { cell: 2, at: weathered({ lamps: [1, c, l - 1], levels: [0, 11.5], ledges: [EAVES], dirt: 1 }) }
    const blind: Opening[] = side === 'left' ? [] : [{ u: c - 3.4, y0: 6.5, y1: 11, w: 2.4, arch: 1.2, depth: 0.2, back: OCHRE, joinery: null }, { u: c + 3.4, y0: 6.5, y1: 11, w: 2.4, arch: 1.2, depth: 0.2, back: OCHRE, joinery: null }]
    m.wall(0, l, low, EAVES - 1.8, 0, YELLOW, blind)
    // The half moon that lights the crossing.
    m.wall(0, l, EAVES - 1.8, EAVES + 0.5, 0, YELLOW, [{ u: c, y0: EAVES - 1.6, y1: EAVES + 0.4, w: 3.8, arch: 1.9, depth: 0.4, joinery: null }])
    closer(m, 1, () => m.arch(c, EAVES - 1.5, 1.9, 1.9, 0.25, 0, 0.12, OCHRE))
    for (const s of [-1, 1]) {
      const near = c + s * c, far = c + s * c * (1 - 0.5 / (RIDGE - EAVES))
      m.quad([Math.min(near, c), EAVES, 0.001], [Math.max(near, c), EAVES, 0.001], [s < 0 ? c : far, EAVES + 0.5, 0.001], [s < 0 ? far : c, EAVES + 0.5, 0.001], YELLOW)
    }
    const y = EAVES + 0.5, cut = c * (1 - 0.5 / (RIDGE - EAVES))
    m.quad([c - cut, y, 0], [c + cut, y, 0], [c, RIDGE - 0.05, 0], [c, RIDGE - 0.05, 0], YELLOW)
    for (const u of [0.35, l - 0.35]) m.pilaster(u, 0.7, low, EAVES - 0.4, 0, 0.12, OCHRE)
  }
  m.weather = null
  for (const side of ['front', 'back'] as const) for (const [u0, u1] of [[from, SOUTH], [NORTH, to]] as const) {
    const l = f.stand(m, side, u0, u1, FAR, NEAR)
    m.panel(0, l, 8, EAVES, 0, YELLOW)
    m.cornice(0, l, EAVES - 0.4, 0.4, 0.4, OCHRE)
  }
  f.gabled(m, from - 0.35, to + 0.35, FAR, NEAR, EAVES, RIDGE, TILE)
  // A hipped roof of its own over the high altar, down to the back of the towers.
  f.slope(m, [[SOUTH, CROWN - 0.35, NEAR + 0.4], [NORTH, CROWN - 0.35, NEAR + 0.4], [NORTH - 3.5, RIDGE - 0.2, middle + half * 0.4], [SOUTH + 3.5, RIDGE - 0.2, middle + half * 0.4]], OLD)
}

/** The corners of an octagon round the crossing, a face to the front. */
const corner = (r: number, k: number): Point => { const a = ((k + 0.5) * Math.PI) / 4, q = r / Math.cos(Math.PI / 8); return [CUPOLA[0] + Math.sin(a) * q, CUPOLA[1] + Math.cos(a) * q] }

function octagon(m: Mason, f: Frame, r: number, draw: (l: number, k: number) => void): void {
  for (let k = 0; k < 8; k += 1) draw(m.at(f.at(...corner(r, k - 1)), f.at(...corner(r, k))), k)
}

function dome(m: Mason, f: Frame): void {
  const r = 5.75, foot = 15.6, spring = 21.1, top = 25.1
  m.flood = { colour: [1, 0.72, 0.4], from: [16.4, 25], reach: 6 }
  octagon(m, f, r, (l, k) => {
    const c = l / 2
    m.weather = { cell: 1.6, at: weathered({ lamps: [0.4, l - 0.4], levels: [16.6], ledges: [spring - 0.7], dirt: 0.9 }) }
    const o: Opening = { u: c, y0: 18.1, y1: 20, w: 1.15, joinery: WHITE }
    m.wall(0, l, foot, spring - 0.6, 0, YELLOW, k % 2 ? [] : [o])
    // Every other face is blind, with its frame painted on.
    if (k % 2) m.panel(o.u - 0.575, o.u + 0.575, o.y0, o.y1, 0.02, OCHRE)
    closer(m, 1, () => { m.surround(o, 0.24, 0, 0.1, OCHRE); m.box(-0.05, l + 0.05, 17.1, 17.4, 0, 0.16, OCHRE) })
    for (const u of [0.28, l - 0.28]) m.panel(u - 0.28, u + 0.28, foot + 0.6, spring - 0.6, 0.02, RIB)
    closer(m, 1, () => { for (const u of [0.28, l - 0.28]) m.pilaster(u, 0.56, foot + 0.6, spring - 0.6, 0, 0.14, RIB, 0.4) })
    m.cornice(-0.32, l + 0.32, spring - 0.75, 0.75, 0.62, OCHRE)
  })
  m.weather = null
  // The shell: ten rows of tile, blue and white in turns, between eight ribs.
  const reach = r + 0.35, across = (t: number): number => reach * Math.cos(t * 1.36), height = (t: number): number => spring + (top - spring) * Math.sin(t * Math.PI / 2 * 0.97)
  for (let k = 0; k < 8; k += 1) {
    const edge = (s: number, t: number): Point => { const q = across(t), a = corner(q, k - 1), b = corner(q, k); return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s] }
    for (let j = 0; j < 4; j += 1) {
      const t0 = j / 4, t1 = (j + 1) / 4, [a, b, c, d] = [edge(0, t0), edge(1, t0), edge(1, t1), edge(0, t1)]
      f.slope(m, [[a[0], height(t0) - 0.16, a[1]], [b[0], height(t0) - 0.16, b[1]], [c[0], height(t1) - 0.16, c[1]], [d[0], height(t1) - 0.16, d[1]]], AFAR, 0.5, 0.5)
    }
    closer(m, 1, () => glazed(10, reach * 0.828, (s, t) => { const [u, d] = edge(s, t); return [u, height(t), d] }, (c, pale) => f.slope(m, c, pale ? GLAZE_PALE : GLAZE, 0.5, 0.5), 0.21, 0.6))
    for (let i = 0; i < 6; i += 1) {
      const t0 = i / 6, t1 = (i + 1) / 6, a = corner(across(t0) + 0.1, k), b = corner(across(t1) + 0.1, k), n = ((k + 0.5) * Math.PI) / 4, w = 0.16, x = Math.cos(n) * w, z = -Math.sin(n) * w
      f.slope(m, [[a[0] - x, height(t0) + 0.12, a[1] - z], [a[0] + x, height(t0) + 0.12, a[1] + z], [b[0] + x, height(t1) + 0.14, b[1] + z], [b[0] - x, height(t1) + 0.14, b[1] - z]] satisfies Four, RIB, 0.5, 0.5)
    }
  }
  // The lantern, its little roof, ball and vane.
  octagon(m, f, 1.25, (l) => {
    const o: Opening = { u: l / 2, y0: top + 0.75, y1: top + 2.45, w: 0.52, arch: 0.26, depth: 0.2, joinery: null }
    m.wall(0, l, top - 0.3, top + 2.9, 0, YELLOW, [o])
    closer(m, 1, () => { m.box(-0.05, l + 0.05, top + 0.3, top + 0.55, 0, 0.16, OCHRE); m.box(-0.02, 0.12, top + 0.55, top + 2.75, 0, 0.1, OCHRE); m.box(l - 0.12, l + 0.02, top + 0.55, top + 2.75, 0, 0.1, OCHRE) })
    m.cornice(-0.15, l + 0.15, top + 2.7, 0.42, 0.32, OCHRE)
  })
  m.at(f.at(...CUPOLA), f.at(CUPOLA[0] + 1, CUPOLA[1]))
  m.turned(0, 0, top + 3.1, [[1.62, 0], [1.2, 0.34], [0.62, 0.72], [0.22, 1.05]], GLAZE, 8)
  m.turned(0, 0, top + 4.1, [[0.2, 0], [0.12, 0.25], [0.3, 0.5], [0.3, 0.7], [0.1, 0.92], [0.035, 1], [0.03, 2.3], [0, 2.32]], LEAD, 8)
  m.box(-0.36, 0.36, top + 5.75, top + 5.81, -0.02, 0.02, LEAD)
}

/** One floor of yellow plaster round the north corner, up to the gate of the school. */
function sacristy(m: Mason, f: Frame): void {
  const ring: Point[] = [[FRONT, 0.02], [22.2, 0], [23.4, -0.45], [24.1, -1.3], [24.4, -2.7], [22.9, -20.7]]
  m.flood = { colour: [1, 0.72, 0.42], from: [0], reach: 4 }
  for (let i = 0; i + 1 < ring.length; i += 1) {
    const l = m.at(f.at(...ring[i]!), f.at(...ring[i + 1]!)), o: Opening = { u: l / 2 + 0.1, y0: 1.7, y1: 3.2, w: 1.1, joinery: WHITE }
    const holes = i === 0 ? [o] : i === 4 ? [3.5, 8, 12.5].map((u): Opening => ({ ...o, u })) : []
    m.weather = { cell: 1.5, at: weathered({ lamps: [l / 2], levels: [0], ledges: [4.1], dirt: 1 }) }
    m.wall(0, l, 0, 4.3, 0, YELLOW, holes)
    m.box(0, l, 0, 1.05, 0, 0.1, FOOT)
    for (const h of holes) { closer(m, 1, () => m.surround(h, 0.14, 0, 0.06, WHITE)); m.panel(h.u - 0.62, h.u + 0.62, h.y0 - 0.05, h.y1 + 0.05, 0.12, RAIL, 0.2) }
    m.cornice(-0.05, l + 0.05, 4.05, 0.3, 0.35, OCHRE)
    const [a, b] = [ring[i]!, ring[i + 1]!], out = ([u, d]: Point): Point => [u + (u > FRONT + 0.1 ? 0.35 : 0), d + (d > -0.6 ? 0.35 : 0)], [c, e] = [out(a), out(b)]
    f.slope(m, [[c[0], 4.3, c[1]], [e[0], 4.3, e[1]], [FRONT, 6.1, Math.min(-1.2, b[1])], [FRONT, 6.1, Math.min(-1.2, a[1])]], TILE)
  }
  m.weather = null
}
