/**
 * The bus station of San Andrés: a horseshoe of platforms under a flat roof with a navy
 * blue edge, the island in its middle, a hall of blue glass on the street between two low
 * blocks, and the long shed to the west. Plan and skylights are off the cadastre and the
 * aerial photograph, and the heights by the shadows in it; the front, the edges and the
 * walls as they are seen from the street. The wall under the canopies, the windows at the
 * back of the hall and those of the block to the west are a guess.
 */
import { GLASS, type Mason, paint, type Point } from './mason'
import { deck, flat, late, pane, UNLIT } from './publicKit'
import { lettering } from './romea'
import { closer, Frame } from './santoDomingoKit'

const CREAM = paint(0xd8c9ab, 'plaster'), NAVY = paint(0x222f52, 'plaster'), GREY = paint(0x9c9d9d, 'plaster'), WHITE = paint(0xe4e2dc, 'plaster'), CLAY = paint(0xa35c40, 'plaster')
const BROWN = paint(0x8d7458, 'plaster'), SAND = paint(0xcbbb9c, 'plaster'), DARK = paint(0x2b2724, 'plaster'), BLUE = paint(0x3d6ea8, 'plaster'), SHOP = paint(0x9a6f50, 'plaster')
/** The hall is one tall room, lit alike from side to side: its light, from the doors up to the ceiling. */
const DOORS = paint(0x7d6d50, 'glow'), LIGHT = [0x6f6047, 0x665840, 0x5c4f39, 0x4e4331].map((hex) => paint(hex, 'glow'))

/** The front, from its corner on the east; `d` is negative towards the platforms. */
const f = new Frame([-930.9, -201.9], [-1008.5, -186.8])
const WIDE = 78.4, END = -120.6, ROOF = 5.3, EDGE = 4.1, BLOCK = 7.5, HALL = 11.7
/** The edge of the horseshoe over the yard, and that of the island: each looks to the coaches. */
const INNER: readonly Point[] = [[60.9, END], [61.1, -47.9], [60.9, -45.4], [60.4, -43], [59.4, -40], [57.7, -36.7], [55.2, -33.5], [52.2, -30.8], [49, -28.8], [46.4, -27.6], [42.6, -26.7], [39.2, -26.4], [35.7, -26.6], [31.8, -27.5], [28.2, -29.3], [25, -31.4], [22.1, -34.3], [19.7, -37.5], [18.4, -40.5], [17.4, -43.8], [16.9, -47.5], [16.4, END]]
const ISLE: readonly Point[] = [[41.5, -42], [43.7, -42.8], [45.3, -44.1], [46.4, -46], [47, -47.5], [47.3, -49.5], [46.9, END], [30.5, END], [30.9, -49.4], [31.2, -47.8], [31.4, -46.8], [33.2, -44], [35.8, -42.2], [39.6, -41.5]]

const stand = (m: Mason, a: Point, b: Point): number => m.at(f.at(...a), f.at(...b))
/** An open line moved `by` metres to the side it looks at. */
function pushed(line: readonly Point[], by: number): Point[] {
  const way = (i: number): Point => { const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }
  return line.map(([u, d], i) => {
    const p = way(Math.max(i - 1, 0)), q = way(Math.min(i, line.length - 2)), x = p[0] + q[0], y = p[1] + q[1], k = (2 * by) / (x * x + y * y)
    return [u + x * k, d + y * k]
  })
}

export function busStation(m: Mason): void {
  m.flood = UNLIT
  horseshoe(m)
  island(m)
  for (const [u0, u1] of [[0, 22], [57.1, WIDE + 0.6]] as const) block(m, u0, u1)
  hall(m)
  shed(m)
}

function horseshoe(m: Mason): void {
  flat(m, f, [[0, -9.9], [WIDE, -9.9], [WIDE, END], ...INNER, [0, END]], ROOF, GREY)
  const back = pushed(INNER, -5)
  INNER.forEach((a, i) => {
    const b = INNER[i + 1]
    if (!b) return
    // At the bottom of the yard the edge is pale.
    const l = stand(m, a, b), long = l > 20, n = long ? 9 : 1
    m.panel(0, l, EDGE, ROOF, 0, Math.min(a[1], b[1]) > -31 ? WHITE : NAVY)
    closer(m, 1, () => { if (long || i % 2) for (let k = 0; k < n; k += 1) m.block(((k + 0.5) * l) / n - 0.22, ((k + 0.5) * l) / n + 0.22, 0, EDGE, -1.3, -0.86, WHITE) })
    const w = stand(m, back[i]!, back[i + 1]!)
    m.panel(0, w, 0, EDGE + 0.3, 0, CREAM)
    closer(m, 1, () => { for (let k = 0, bays = Math.max(1, Math.round(w / 4.6)); k < bays; k += 1) pane(m, ((k + 0.5) * w) / bays, (w / bays) * 0.7, { y0: 0.2, y1: 3 }, 0.05, late(m, 2)) })
  })
  outside(m, f.stand(m, 'left', 0, WIDE, END, -9.9))
  outside(m, f.stand(m, 'right', 0, WIDE, END, -9.9))
  // The two ends to the south, where the platforms are open.
  for (const [u0, u1, w0, w1] of [[0, 16.4, 0, 11.4], [60.9, WIDE, 65.9, WIDE]] as const) {
    m.panel(0, f.stand(m, 'back', w0, w1, END, 0), 0, EDGE, 0, CREAM)
    m.panel(0, f.stand(m, 'back', u0, u1, END, 0), EDGE, ROOF, 0, NAVY)
  }
  // Two skylights where it turns, and the low wall that runs along the west.
  closer(m, 1, () => {
    for (const ring of [[[7, -16.6], [12, -20.5], [7, -24.2]], [[71.4, -24.2], [66.2, -20.5], [71.4, -16.6]]] as const) {
      const c: Point = [(ring[0][0] * 2 + ring[1][0]) / 3, ring[1][1]]
      ring.forEach((a, i) => { const b = ring[(i + 1) % 3]!; f.slope(m, [[a[0], ROOF, a[1]], [b[0], ROOF, b[1]], [c[0], ROOF + 1.1, c[1]], [c[0], ROOF + 1.1, c[1]]], WHITE) })
    }
    f.block(m, 73.9, 74.2, -118, -11, ROOF, ROOF + 0.5, GREY)
    deck(m, f, [73.9, 74.2, -118, -11], ROOF + 0.5, GREY)
  })
}

/** The walls to the two side streets: a wide window between each two pilasters, under the blue. */
function outside(m: Mason, l: number): void {
  const n = 18, bay = l / n
  m.panel(0, l, 0, 0.9, 0.06, CLAY)
  m.panel(0, l, 0.9, EDGE, 0, CREAM)
  m.panel(0, l, EDGE, ROOF, 0.06, NAVY)
  for (let i = 0; i < n; i += 1) {
    pane(m, (i + 0.5) * bay, bay * 0.62, { y0: 2.1, y1: 3.5 }, 0.04, late(m, 4))
    closer(m, 1, () => { m.box(i * bay, i * bay + 0.5, 0, EDGE, 0, 0.18, CREAM); m.panel((i + 0.5) * bay - 0.05, (i + 0.5) * bay + 0.05, 2.1, 3.5, 0.08, WHITE) })
  }
}

/** Two slopes on two rows of pillars, round at the end where the coaches turn. */
function island(m: Mason): void {
  const TOP = 5.5, RIDGE = 6.3, head: Point = [38.9, -49.6], tail: Point = [38.7, END]
  ISLE.forEach((a, i) => {
    const b = ISLE[(i + 1) % ISLE.length]!, l = stand(m, a, b), long = l > 20, south = !long && a[1] === END
    m.panel(0, l, 4.4, TOP, 0, NAVY)
    if (south) { m.quad([0, TOP, 0], [l, TOP, 0], [l / 2, RIDGE, 0], [l / 2, RIDGE, 0], GREY); return }
    const [c, e] = long ? (a[1] === END ? [head, tail] : [tail, head]) : [head, head]
    f.slope(m, [[a[0], TOP, a[1]], [b[0], TOP, b[1]], [c[0], RIDGE, c[1]], [e[0], RIDGE, e[1]]], GREY)
  })
  closer(m, 1, () => { for (let k = 0; k < 10; k += 1) for (const u of [34.4, 43.4]) f.block(m, u - 0.22, u + 0.22, -118 + k * 7.6, -117.56 + k * 7.6, 0, TOP, WHITE) })
}

/** Shops below, a dark line, and one row of square windows. */
function block(m: Mason, u0: number, u1: number): void {
  const RIDGE = 8.35, l = f.stand(m, 'front', u0, u1, -10, 0), n = 5, bay = l / n
  m.panel(0, l, 0, 3.7, 0, SHOP)
  m.panel(0, l, 3.7, 4.1, 0.04, DARK)
  m.panel(0, l, 4.1, BLOCK, 0, CREAM)
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.5) * bay
    pane(m, u, bay * 0.7, { y0: 0.25, y1: 2.9 }, 0.05, late(m, 2))
    pane(m, u, 1.5, { y0: 5.1, y1: 6.5 }, 0.05, late(m, 4))
    closer(m, 1, () => { m.panel(i * bay, i * bay + bay * 0.13, 0, 3.7, 0.06, CREAM); m.panel(u - 0.9, u + 0.9, 4.95, 5.1, 0.08, WHITE); m.panel(u - 0.04, u + 0.04, 5.1, 6.5, 0.09, WHITE) })
  }
  const outer = u0 === 0 ? 'left' : 'right', side = f.stand(m, outer, u0, u1, -10, 0)
  m.panel(0, side, 0, 4.1, 0, SHOP)
  m.panel(0, side, 4.1, BLOCK, 0, CREAM)
  m.quad([0, BLOCK, 0], [side, BLOCK, 0], [side / 2, RIDGE, 0], [side / 2, RIDGE, 0], CREAM)
  for (const k of [0.3, 0.7]) pane(m, side * k, 1.5, { y0: 5.1, y1: 6.5 }, 0.05, late(m, 4))
  m.panel(0, f.stand(m, 'back', u0, u1, -10, 0), ROOF, BLOCK, 0, CREAM)
  f.gabled(m, u0, u1, -10, 0, BLOCK, RIDGE, BROWN, 0.35)
}

/** Glass from side to side between two walls of clay red, under a deep brow. */
function hall(m: Mason): void {
  const U0 = 22, U1 = 57.1, BACK = -13, l = f.stand(m, 'front', U0, U1, BACK, 0), a = 3, b = l - 3, n = 13, bay = (b - a) / n, ROWS = [5.3, 6.75, 8.2, 9.65, 11.1]
  for (const [c, e] of [[0, a], [b, l]] as const) m.panel(c, e, 0, HALL - 0.6, 0.3, CLAY)
  m.quad([a, 0, 0.3], [a, 0, -0.3], [a, HALL - 0.6, -0.3], [a, HALL - 0.6, 0.3], CLAY)
  m.quad([b, 0, -0.3], [b, 0, 0.3], [b, HALL - 0.6, 0.3], [b, HALL - 0.6, -0.3], CLAY)
  m.panel(a, b, 0, HALL - 0.6, -0.3, DARK)
  LIGHT.forEach((p, j) => m.panel(a, b, ROWS[j]! + 0.06, ROWS[j + 1]! - 0.06, -0.24, p))
  // The doors, all of them lit, and over them the white beam with the name.
  for (let i = 0; i < 6; i += 1) {
    const u = a + ((i + 0.5) * (b - a)) / 6
    m.panel(u - 1.8, u + 1.8, 0.05, 2.9, -0.24, DOORS)
    closer(m, 1, () => { m.box(u - 2, u + 2, 2.95, 3.35, -0.3, 0.15, BLUE); for (const w of [-0.9, 0, 0.9]) m.panel(u + w - 0.05, u + w + 0.05, 0.05, 2.9, -0.2, BLUE); m.panel(u - 1.8, u + 1.8, 2.15, 2.25, -0.19, BLUE) })
  }
  m.box(a, b, 3.75, 5.1, -0.3, 0.12, WHITE)
  lettering(m, 'MURCIA', a + 4.6, 4.02, 0.82, 0.15, BLUE, 1, true)
  lettering(m, 'ESTACIÓN DE AUTOBUSES', a + 18, 4.02, 0.82, 0.15, BLUE, 1, true)
  closer(m, 1, () => { for (let i = 0; i <= n; i += 1) m.box(Math.max(a, a + i * bay - 0.05), Math.min(b, a + i * bay + 0.05), 5.1, HALL - 0.6, -0.3, -0.12, BLUE); for (const y of ROWS.slice(1, -1)) m.box(a, b, y - 0.06, y + 0.06, -0.3, -0.16, BLUE) })
  for (const side of ['left', 'right'] as const) {
    m.panel(0, f.stand(m, side, U0, U1, BACK, 0.3), ROOF, HALL - 0.6, 0, CREAM)
  }
  const w = f.stand(m, 'back', U0, U1, BACK, 0)
  m.panel(0, w, ROOF, HALL - 0.6, 0, CREAM)
  for (let i = 0; i < 9; i += 1) pane(m, ((i + 0.5) * w) / 9, 2.7, { y0: 8.4, y1: 9.9 }, 0.05, late(m, 4))
  f.block(m, U0 - 0.4, U1 + 0.4, BACK - 0.3, 1.2, HALL - 0.6, HALL, SAND)
  deck(m, f, [U0 - 0.4, U1 + 0.4, BACK - 0.3, 1.2], HALL, SAND)
}

/** A flat roof on white pillars, open to the coaches, with a low wall behind. */
function shed(m: Mason): void {
  const box = [107.5, 122.9, END, -26.8] as const, [u0, u1, d0, d1] = box, n = 16
  deck(m, f, box, 5, SAND)
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, ...box)
    m.panel(0, l, 4.3, 5, 0, SAND)
    if (side === 'left') { closer(m, 1, () => { for (let i = 0; i <= n; i += 1) { const u = 0.3 + ((l - 0.6) * i) / n; m.block(u - 0.2, u + 0.2, 0, 4.3, -0.7, -0.3, WHITE) } }); continue }
    m.panel(0, l, 0, 2.7, 0, CLAY)
    m.back(0, l, 0, 2.7, -0.2, CLAY)
    m.quad([0, 2.7, 0], [l, 2.7, 0], [l, 2.7, -0.2], [0, 2.7, -0.2], CLAY)
    const bays = Math.round(l / 5.9)
    closer(m, 1, () => {
      for (let i = 0; i <= bays; i += 1) { const u = 0.2 + ((l - 0.4) * i) / bays; m.block(u - 0.2, u + 0.2, 2.7, 4.3, -0.4, 0, WHITE) }
      for (let i = 0; i < bays; i += 1) m.panel(((i + 0.5) * l) / bays - 0.45, ((i + 0.5) * l) / bays + 0.45, 1.5, 2.1, 0.05, GLASS, 0.3)
    })
  }
  // What stands on its platform, half in the dark.
  f.block(m, u0 + 5, u1 - 4, d0 + 3, d1 - 3, 0, 4.4, CREAM, ['left', 'right'])
}

