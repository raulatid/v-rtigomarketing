/**
 * Santa Clara la Real, its south front: brick round a carved portal, over it
 * two storeys of slatted windows from where the nuns saw the street without
 * being seen, and two short towers with a curved gable between them. After the
 * photographs of 2008 to 2022; the heights, of the street views.
 */
import { conventLantern } from './santaClaraPortal'
import { EMBER, LATTICE, lattice, lit, pierced } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, curtain, type Frame, strip } from './santoDomingoKit'

export const BRICK = paint(0xc2a184, 'brick'), STONE = paint(0xd3c3a8), PLASTER = paint(0xdcc6b0, 'plaster'), OCHRE = paint(0xd89c44, 'plaster'), TILE = paint(0x9a7453, 'tile'), EAVE = paint(0x69523a, 'plaster'), VOID = paint(0x0e0b0a, 'plaster'), IRONWORK = paint(0x17181b, 'metal'), PALE = paint(0xe8dccb, 'plaster')
/** The stone of the portal in its shade, and what is carved on it, that the lamps find first. */
const GROUND = paint(0xb9a68a), CARVED = paint(0xe6d9c0)
const PAINTED = paint(0x2d4238, 'plaster'), PINK = paint(0xc08468)
/** Width, middle and depth of the front, and how wide each tower is. */
export const W = 15.4, C = W / 2, DEEP = 8, TOWER = 3.65
/** Where the brick ends, and the first floor of slats, its top, the towers and their eaves. */
export const BASE = 10.7, UPPER = 11.62, CROWN = 17, LOFT = 17.55, EAVES = 22.65
const LEVELS = [0, UPPER, LOFT], LEDGES = [BASE, CROWN, EAVES - 0.8]
const AXES = [1.85, 4.75, C, 10.65, 13.55]

/** The ochre ledge that parts one storey from the next, in two steps. */
function ledge(m: Mason, u0: number, u1: number, y: number, h: number, base = 0): void {
  m.mould(u0, u1, y, [[0, 0], [0.12, h * 0.05], [0.15, h * 0.24], [0.09, h * 0.3], [0.09, h * 0.46], [0.27, h * 0.62], [0.34, h * 0.8], [0.34, h * 0.94], [0, h]], OCHRE, base, 4)
}
/** Behind some of the slats somebody has left a lamp. */
const behind = (i: number, j: number): typeof LATTICE => ((i * 7 + j * 5) % 6 === 0 ? EMBER : LATTICE)

export function front(m: Mason, f: Frame): void {
  m.flood = { colour: [1.0, 0.76, 0.48], from: LEVELS, reach: 6 }
  const wide = f.stand(m, 'front', 0, W, -DEEP, 0)
  lit(m, wide, LEVELS, LEDGES, 2.6, 2.2, 0.8)
  // --- Brick at both sides, the portal's stone between them ---
  for (const s of [-1, 1]) {
    const a = s < 0 ? 0 : C + 3, u = C + s * 5.75
    pierced(m, a, a + 4.7, 0, BASE, 0, BRICK, [{ u, w: 1.35 }], [{ y0: 4.6, y1: 5.9 }], 0.3, () => VOID)
    m.box(C + s * 4.4 - 0.45, C + s * 4.4 + 0.45, 0, BASE, 0, 0.13, BRICK)
    closer(m, 1, () => {
      m.surround({ u, y0: 4.6, y1: 5.9, w: 1.35 }, 0.14, 0, 0.06, OCHRE)
      m.disc(u, 1.95, 0.62, 0.02, VOID)
      m.ring(u, 1.95, 0.62, 0.26, 0, 0.09, OCHRE)
    })
    closer(m, 2, () => {
      for (let k = -2; k <= 2; k += 1) { m.box(u + k * 0.26 - 0.02, u + k * 0.26 + 0.02, 4.6, 5.9, -0.1, -0.06, IRONWORK); m.box(u - 0.67, u + 0.67, 5.25 + k * 0.26 - 0.02, 5.25 + k * 0.26 + 0.02, -0.1, -0.06, IRONWORK) }
    })
  }
  m.box(0, W, 0, 0.7, 0, 0.07, STONE)
  portal(m)
  for (const s of [-1, 1]) conventLantern(m, C + s * 4.4, 3.9)
  // --- The two storeys of slats: the towers' bays stand a hand before the rest ---
  const rows = [{ y0: 11.8, y1: 14.05 }, { y0: 14.75, y1: 16.85 }]
  for (const [a, b, d, axes] of [[0, TOWER, 0.1, [0]], [TOWER, W - TOWER, 0, [1, 2, 3]], [W - TOWER, W, 0.1, [4]]] as const) {
    pierced(m, a, b, UPPER, CROWN, d, PLASTER, axes.map((i) => ({ u: AXES[i]!, w: 2.1 })), rows, 0.28, (i, j) => behind(axes[i]!, j))
    for (const i of axes) for (const { y0, y1 } of rows) lattice(m, AXES[i]!, 2.1, y0, y1, d - 0.16)
    ledge(m, a - (d ? 0.1 : 0), b + (d ? 0.1 : 0), BASE, UPPER - BASE, d)
    ledge(m, a - (d ? 0.1 : 0), b + (d ? 0.1 : 0), CROWN, LOFT - CROWN, d)
  }
  flanks(m, f)
  for (const s of [0, 1] as const) tower(m, f, s ? W - TOWER : 0)
  gable(m, f)
  m.weather = null
  m.slab([f.at(0.1, -0.2), f.at(W - 0.1, -0.2), f.at(W - 0.1, 0.2 - DEEP), f.at(0.1, 0.2 - DEEP)], LOFT - 0.05, PINK, 0.8)
}

/** The other three sides of the body: slats again towards the avenue and the convent, a blind back over the nave. */
function flanks(m: Mason, f: Frame): void {
  for (const side of ['right', 'left', 'back'] as const) {
    const l = f.stand(m, side, 0, W, -DEEP, 0), back = side === 'back', near = side === 'left' ? (u: number): number => l - u : (u: number): number => u
    lit(m, l, LEVELS, LEDGES, 3, 3.2)
    if (!back) { m.panel(0, l, side === 'left' ? 7 : 0, BASE, 0, BRICK); if (side === 'right') m.box(0, l, 0, 0.7, 0, 0.07, STONE) }
    const columns = (back ? [2, 4.85, C, 10.55, 13.4] : [near(1.85), near(4.35), near(6.6)]).map((u, i) => ({ u, w: back ? 1.7 : i ? 1.55 : 2 })).sort((a, b) => a.u - b.u)
    const rows = back ? [{ y0: 14.95, y1: 16.7 }] : [{ y0: 12.1, y1: 14.05 }, { y0: 14.75, y1: 16.85 }]
    pierced(m, 0, l, UPPER, CROWN, 0, PLASTER, columns, rows, 0.28, behind)
    for (const { u, w } of columns) for (const { y0, y1 } of rows) lattice(m, u, w, y0, y1, -0.16, 0.36)
    if (!back) ledge(m, 0, l, BASE, UPPER - BASE)
    ledge(m, 0, l, CROWN, LOFT - CROWN)
    // The parapet of the terrace behind the towers, seen from both sides.
    const [a, b] = back ? [0, l] : side === 'right' ? [TOWER, l] : [0, l - TOWER]
    m.box(a, b, LOFT, LOFT + 0.95, -0.22, 0, PLASTER)
    m.quad([b, LOFT, -0.22], [a, LOFT, -0.22], [a, LOFT + 0.95, -0.22], [b, LOFT + 0.95, -0.22], PLASTER)
    m.box(a, b, LOFT + 0.95, LOFT + 1.07, -0.28, 0.06, OCHRE)
  }
}

/** Open to the four winds behind its slats, the lower ones on a box that stands out like a balcony. */
function tower(m: Mason, f: Frame, u0: number): void {
  const at = (side: 'front' | 'right' | 'back' | 'left'): number => f.stand(m, side, u0, u0 + TOWER, 0.1 - TOWER, 0.1), outer = u0 ? 'right' : 'left'
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = at(side), c = l / 2, jutting = side === 'front' || side === outer
    lit(m, l, LEVELS, LEDGES, 1.9, 2.6, 0.7)
    const rows = jutting ? [{ y0: 17.75, y1: 19.4 }, { y0: 19.6, y1: 21.4 }] : [{ y0: 19.6, y1: 21.4 }]
    pierced(m, 0, l, LOFT, EAVES - 0.75, 0, PLASTER, [{ u: c, w: 2.05 }], rows, 0.3, (_, j) => (j === rows.length - 1 && side === 'front' ? EMBER : LATTICE))
    for (const { y0, y1 } of rows) lattice(m, c, 2.05, y0, y1, -0.14)
    if (jutting) {
      m.box(c - 1.28, c + 1.28, 17.68, 19.42, 0, 0.2, LATTICE)
      lattice(m, c, 2.5, 17.72, 19.38, 0.215)
      m.box(c - 1.36, c + 1.36, 19.42, 19.54, 0, 0.27, EAVE)
    }
    m.mould(-0.44, l + 0.44, EAVES - 0.78, [[0, 0], [0.12, 0.04], [0.16, 0.2], [0.3, 0.32], [0.34, 0.54], [0.5, 0.66], [0.5, 0.78], [0, 0.8]], OCHRE, 0, 3)
  }
  m.weather = null
  f.hipped(m, u0, u0 + TOWER, 0.1 - TOWER, 0.1, EAVES + 0.02, EAVES + 1.35, TILE, 0.62)
  const c = u0 + TOWER / 2, d = 0.1 - TOWER / 2
  m.at(f.at(c, d), f.at(c + 1, d))
  m.turned(0, 0, EAVES + 1.25, [[0.16, 0], [0.09, 0.16], [0.19, 0.34], [0.05, 0.55], [0.03, 1.5], [0, 1.52]], IRONWORK, 6)
  m.box(-0.34, 0.34, EAVES + 2.32, EAVES + 2.38, -0.025, 0.025, IRONWORK)
}

/** Between the towers: slats that let the sky through, and the arms and the monstrance painted under a round head. */
function gable(m: Mason, f: Frame): void {
  const span = W - 2 * TOWER, c = span / 2, half = 1.85, y = 19.78
  const line: Point[] = [[0, y], [c - half - 0.35, y], [c - half, y + 0.12], ...Array.from({ length: 11 }, (_, i): Point => { const a = Math.PI * (1 - i / 10); return [c + Math.cos(a) * half * 0.97, y + 0.2 + Math.sin(a) * 1.5] }), [c + half, y + 0.12], [c + half + 0.35, y], [span, y]]
  for (const side of ['front', 'back'] as const) {
    const front_ = side === 'front'
    f.stand(m, side, TOWER, W - TOWER, -0.36, 0)
    lit(m, span, LEVELS, LEDGES, 2, 2.6, 0.6)
    const holes = [c - 2.78, c + 2.78].map((u) => ({ u, w: 2.3 }))
    pierced(m, 0, span, LOFT, y - 0.36, 0, PLASTER, holes, [{ y0: 17.72, y1: 19.3 }], 0.16, () => LATTICE)
    for (const { u, w } of holes) lattice(m, u, w, 17.72, 19.3, -0.08)
    curtain(m, line, y - 0.36, 0, PLASTER)
    if (front_) strip(m, line, 0.3, -0.52, 0.24, OCHRE)
  }
  f.stand(m, 'front', TOWER, W - TOWER, -0.36, 0)
  m.box(c - 0.78, c + 0.78, 17.72, 19.72, 0, 0.03, PALE)
  closer(m, 1, () => {
    m.disc(c, 18.62, 0.42, 0.045, PAINTED, 0.5, 14)
    for (const s of [-1, 1]) { m.panel(c + s * 0.7 - 0.02, c + s * 0.7 + 0.02, 17.8, 19.64, 0.04, PAINTED); m.panel(c - 0.7, c + 0.7, s < 0 ? 17.8 : 19.6, s < 0 ? 17.84 : 19.64, 0.04, PAINTED) }
    m.disc(c, 20.72, 0.2, 0.03, PAINTED, 0.5, 12)
    m.panel(c - 0.05, c + 0.05, 20.05, 20.56, 0.03, PAINTED)
    m.panel(c - 0.2, c + 0.2, 20, 20.08, 0.03, PAINTED)
  })
  closer(m, 2, () => {
    m.arms(c, 18.0, 0.75, 1.35, 0.035, PAINTED)
    for (let k = 0; k < 12; k += 1) { const a = (k / 12) * Math.PI * 2, x = Math.cos(a), h = Math.sin(a); m.quad([c + x * 0.2 - h * 0.02, 20.72 + h * 0.2 + x * 0.02, 0.03], [c + x * 0.2 + h * 0.02, 20.72 + h * 0.2 - x * 0.02, 0.03], [c + x * 0.34, 20.72 + h * 0.34, 0.03], [c + x * 0.34, 20.72 + h * 0.34, 0.03], PAINTED) }
  })
}

/** Cut stone from the pavement to the ledge: the door between doubled brackets, the saint over it, a window at each side. */
function portal(m: Mason): void {
  const d = 0.06, wood = paint(0x4a2a18, 'wood'), l = C - 3, r = C + 3
  m.wall(l, r, 0, 3.6, d, GROUND, [{ u: C, y0: 0, y1: 3.05, w: 2.35, depth: 0.55, back: wood, joinery: null }])
  const windows = [-1, 1].map((s) => ({ u: C + s * 2.05, y0: 7.9, y1: 9.4, w: 1.05 }))
  pierced(m, l, r, 3.6, BASE, d, GROUND, windows, [windows[0]!], 0.32, () => VOID)
  closer(m, 1, () => {
    for (const o of windows) m.surround(o, 0.13, d, 0.07, OCHRE)
    // The jambs and their brackets, the frieze and the ledge the saint stands on.
    m.surround({ u: C, y0: 0, y1: 3.05, w: 2.35 }, 0.26, d, 0.12, CARVED, false)
    for (const s of [-1, 1]) for (const k of [1.72, 2.45]) {
      const u = C + s * k
      m.box(u - 0.3, u + 0.3, 0, 0.7, d, d + 0.34, CARVED)
      m.pilaster(u, 0.44, 0.7, 3.7, d, 0.16, CARVED)
      m.box(u - 0.2, u + 0.2, 3.35, 4.05, d, d + 0.42, CARVED)
    }
    m.box(l + 0.1, r - 0.1, 3.72, 4.45, d, d + 0.2, CARVED)
    m.cornice(l - 0.05, r + 0.05, 4.4, 0.55, 0.55, CARVED, d)
    // The niche: two carved piers and a broken curved pediment.
    m.box(C - 1.05, C + 1.05, 4.95, 5.25, d, d + 0.45, CARVED)
    m.panel(C - 0.6, C + 0.6, 5.25, 7.0, d + 0.02, EAVE, 0.5, 0.55)
    m.arch(C, 7.0, 0.6, 0.6, 0.18, d, d + 0.2, CARVED, 8)
    for (const s of [-1, 1]) {
      m.pilaster(C + s * 0.86, 0.32, 5.25, 7.85, d, 0.26, CARVED, 0.5)
      // A bust on its pedestal at each side.
      m.box(C + s * 1.9 - 0.27, C + s * 1.9 + 0.27, 4.95, 5.75, d, d + 0.42, CARVED)
      m.turned(C + s * 1.9, d + 0.22, 5.75, [[0.24, 0], [0.12, 0.16], [0.26, 0.5], [0.24, 0.68], [0.1, 0.78], [0.15, 0.95], [0.12, 1.12], [0, 1.18]], CARVED, 8)
      m.arch(C + s * 0.62, 8.05, 0.62, 0.5, 0.2, d, d + 0.38, CARVED, 6)
    }
    m.cornice(C - 1.18, C + 1.18, 7.85, 0.32, 0.42, CARVED, d)
    m.turned(C, d + 0.18, 8.35, [[0.3, 0], [0.18, 0.2], [0.34, 0.55], [0.12, 0.95], [0.2, 1.1], [0, 1.6]], CARVED, 7)
    m.statue(C, 5.27, d + 0.24, 1.62, PALE)
  })
  closer(m, 2, () => {
    for (const u of [C - 1.2, C, C + 1.2]) m.relief(u, 4.08, 1.0, 0.44, d + 0.2, CARVED, 10)
    m.palmette(C, 7.0, 0.55, d + 0.05, CARVED)
    // The leaves of the door, with their panels and studs.
    m.box(C - 0.02, C + 0.02, 0, 3.05, d - 0.55, d - 0.5, IRONWORK)
    for (const s of [-1, 1]) for (const y of [0.35, 1.2, 2.1]) m.box(C + s * 0.6 - 0.42, C + s * 0.6 + 0.42, y, y + 0.68, d - 0.55, d - 0.49, wood)
  })
}
