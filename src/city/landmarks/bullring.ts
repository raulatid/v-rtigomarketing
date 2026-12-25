/**
 * La Condomina from the street, measured on its photographs and on the aerial
 * one: a ring of equal bays, cream render between ochre pilasters with brick
 * only round the holes, under a roof of corrugated sheet; and over its main
 * door a taller block with its crest. What is inside is `venues/arenaBowl.ts`.
 */
import { bowl, RING } from '../venues/arenaBowl'
import { FORECOURT } from './footings'
import { type Flood, type Mason, paint, type Paint, type Point } from './mason'
import { halfway } from './publicKit'
import { lettering } from './romea'

const CREAM = paint(0xe9d3a9, 'plaster'), OCHRE = paint(0xd4b47c, 'plaster'), ROSE = paint(0xd9b293, 'plaster'), BRICK = paint(0xc79f82, 'brick'), PALE_BRICK = paint(0xcfaa90, 'plaster'), RED_BRICK = paint(0xb0806a, 'plaster')
const OXIDE = paint(0x86574c, 'wood'), GATE = paint(0x5a2a2c, 'wood'), BLACK = paint(0x0c0a09, 'plaster'), IRON = paint(0x1a1412, 'iron'), GOLD = paint(0xffd9a0, 'glow')
/** Fibre cement gone the colour of sand; its tone tells the shader that it is corrugated. */
const SHEET = paint(0xd2bb98, 'metal'), CORRUGATED = 1
/** What is seen through a hole: a gallery with few lamps on, or none. */
const WITHIN = [BLACK, BLACK, paint(0x2a1b10, 'glow'), paint(0xc98c4c, 'glow')]
const LAMPS: Flood = { colour: [0.80, 0.60, 0.37], from: [0], reach: 10 }

/** Metres: the face of the wall, the eaves, the inner edge of the roof; the storeys by their courses, and the bays with no block before them. */
const FACE = 53, EAVES = 53.7, INNER = 41.65, HIGH = 13.4, BAYS = 91
const COURSES = [4.3, 7.05, 10.35] as const
/** Where the block meets the ring, to its left and to its right as seen from the street. */
const FROM = 2.134, TO = 1.927

/** What only shows from this side of the river. */
function fine(m: Mason, draw: () => void): void { const { least } = m; if (!least) m.least = 1; draw(); m.least = least }

type Rise = readonly Point[]
interface Hole { sill: number; /** The outline of its head, from left to right. */ head: Rise; depth: number; back: Paint; jambs?: Paint }
/** A wall with one hole in it whose head is any line. */
function pierced(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, { sill, head, depth, back, jambs = p }: Hole): void {
  const [l, low] = head[0]!, [r, end] = head[head.length - 1]!, deep = d - depth
  m.panel(u0, l, y0, y1, d, p)
  m.panel(r, u1, y0, y1, d, p)
  m.panel(l, r, y0, sill, d, p)
  for (let i = 0; i + 1 < head.length; i += 1) {
    const [a, ya] = head[i]!, [b, yb] = head[i + 1]!
    m.quad([a, ya, d], [b, yb, d], [b, y1, d], [a, y1, d], p)
    fine(m, () => m.quad([a, ya, deep], [b, yb, deep], [b, yb, d], [a, ya, d], jambs, 0.5, 0.45))
    m.quad([a, sill, deep], [b, sill, deep], [b, yb, deep], [a, ya, deep], back)
  }
  fine(m, () => {
    m.quad([l, sill, d], [l, sill, deep], [l, low, deep], [l, low, d], jambs, 0.5, 0.6)
    m.quad([r, sill, deep], [r, sill, d], [r, end, d], [r, end, deep], jambs, 0.5, 0.6)
    if (sill) m.quad([l, sill, d], [r, sill, d], [r, sill, deep], [l, sill, deep], jambs)
  })
}
/** A block with a face less than usual: one that stands on the ground and shows its top, or one that hangs from what covers it. */
function stub(m: Mason, l: number, r: number, y0: number, y1: number, d0: number, d1: number, p: Paint, shade: number, top: boolean): void {
  const front = (): void => m.panel(l, r, y0, y1, d1, p, 0.5, shade)
  if (top) front()
  fine(m, () => {
    if (!top) front()
    m.quad([l, y0, d0], [l, y0, d1], [l, y1, d1], [l, y1, d0], p, 0.5, shade)
    m.quad([r, y0, d1], [r, y0, d0], [r, y1, d0], [r, y1, d1], p, 0.5, shade)
    if (top) m.quad([l, y1, d1], [r, y1, d1], [r, y1, d0], [l, y1, d0], p, 0.5, shade)
    else m.quad([l, y0, d0], [r, y0, d0], [r, y0, d1], [l, y0, d1], p, 0.5, shade * 0.8)
  })
}
/** Upright bars before a hole: for who stands close. */
const bars = (m: Mason, l: number, r: number, y0: number, y1: number, d: number, every: number): void => { for (let u = l + every / 2; u < r; u += every) m.panel(u - 0.016, u + 0.016, y0, y1, d, IRON) }
/** A course that runs along the wall: its face, the snow on it and its shadow. */
function course(m: Mason, u0: number, u1: number, y: number, h: number, out: number, p: Paint, d = 0): void {
  if (y) fine(m, () => m.quad([u0, y, d], [u1, y, d], [u1, y, d + out], [u0, y, d + out], p, 0.5, 0.4))
  m.panel(u0, u1, y, y + h, d + out, p)
  m.quad([u0, y + h, d + out], [u1, y + h, d + out], [u1, y + h, d], [u0, y + h, d], p)
}

const PANE = 0.62, PIER = 0.35
/** `n` windows with brick piers between them. Those of the top storey fall away to the sides. */
function windows(m: Mason, c: number, n: number, y0: number, y1: number, fall: number, u0: number, u1: number, floor: number, top: number, d: number, p: Paint): void {
  const half = (n * PANE + (n - 1) * PIER) / 2, back = WITHIN[Math.floor(m.random() * (fall ? 4 : 3.3))]!
  pierced(m, u0, u1, floor, top, d, p, { sill: y0, depth: 0.42, back, jambs: BRICK, head: fall ? [[c - half, y1 - fall], [c - half + PANE, y1], [c + half - PANE, y1], [c + half, y1 - fall]] : [[c - half, y1], [c + half, y1]] })
  for (let i = 1; i < n; i += 1) {
    const l = c - half + i * PANE + (i - 1) * PIER, r = l + PIER, near = d - 0.05
    halfway(m, () => m.panel(l, r, y0, y1, near, BRICK))
    fine(m, () => { for (const [u, a, b] of [[l, d - 0.42, near], [r, near, d - 0.42]] as const) m.quad([u, y0, a], [u, y0, b], [u, y1, b], [u, y1, a], BRICK, 0.5, 0.55) })
  }
  if (!fall) for (let i = 0; i < n; i += 1) { const l = c - half + i * (PANE + PIER); bars(m, l, l + PANE, y0, y1, d - 0.12, 0.155) }
  course(m, c - half - 0.12, c + half + 0.12, y0 - 0.12, 0.12, 0.07, OCHRE, d)
}
/** A round window in its ring of bricks on edge. */
function oculus(m: Mason, c: number, y: number, d: number): void {
  const r = 0.43, out = 0.72, n = 14
  m.panel(c - r * 0.7, c + r * 0.7, y - r * 0.7, y + r * 0.7, d + 0.006, BLACK)
  halfway(m, () => m.disc(c, y, r, d + 0.012, BLACK, 0.5, 14))
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [i, i + 1].map((k) => (k / n) * Math.PI * 2) as [number, number], at = (angle: number, s: number): readonly [number, number, number] => [c + Math.cos(angle) * s, y + Math.sin(angle) * s, d + 0.045]
    m.quad(at(a, r), at(a, out), at(b, out), at(b, r), i % 2 ? PALE_BRICK : RED_BRICK, 0.5, 0.86 + 0.14 * m.random())
  }
  for (const s of [-0.15, 0.15]) { const h = Math.sqrt(r * r - s * s); m.panel(c + s - 0.02, c + s + 0.02, y - h, y + h, d + 0.03, IRON); m.panel(c - h, c + h, y + s - 0.02, y + s + 0.02, d + 0.03, IRON) }
}
/** A pilaster from the pavement to the cornice, broken by every course; the lower storey is a tone redder. */
function pilaster(m: Mason, u: number, w: number, d: number, top: number): void {
  const l = u - w / 2, r = u + w / 2, out = d + 0.17
  for (const [y0, y1, p] of [[0, COURSES[0], ROSE], [COURSES[0], top, OCHRE]] as const) {
    m.panel(l, r, y0, y1, out, p)
    halfway(m, () => { for (const [x, a, b] of [[l, d - 0.06, out], [r, out, d - 0.06]] as const) m.quad([x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a], p, 0.5, 0.75) })
  }
  halfway(m, () => stub(m, l - 0.05, r + 0.05, 0, 0.72, d - 0.06, out + 0.06, ROSE, 0.85, true))
  fine(m, () => { for (const y of COURSES) m.box(l - 0.08, r + 0.08, y - 0.02, y + 0.36, d - 0.06, out + 0.13, y === COURSES[0] ? ROSE : OCHRE) })
  // The points it is dressed with, halfway up each of the two storeys of windows.
  halfway(m, () => { for (const y of [9.35, 11.95]) for (const s of [-1, 1]) {
    const a = s < 0 ? l : u, b = s < 0 ? u : r, ya = s < 0 ? y : y - 0.24, yb = s < 0 ? y - 0.24 : y
    m.quad([a, ya, out + 0.05], [b, yb, out + 0.05], [b, yb + 0.17, out + 0.05], [a, ya + 0.17, out + 0.05], OCHRE, 0.5, 0.8)
  } })
}
/** The brackets under the cornice, and the cornice. */
function crown(m: Mason, u0: number, u1: number, y: number, d: number): void {
  course(m, u0, u1, y, 0.1, 0.07, OCHRE, d)
  const n = Math.max(1, Math.round((u1 - u0) / 0.46)), step = (u1 - u0) / n
  for (let i = 0; i < n; i += 1) {
    const l = u0 + (i + 0.25) * step, r = l + step * 0.5
    m.panel(l, r, y + 0.14, y + 0.4, d + 0.19, OCHRE)
    for (const [x, a, b] of [[l, d, d + 0.19], [r, d + 0.19, d]] as const) m.quad([x, y + 0.14, a], [x, y + 0.14, b], [x, y + 0.4, b], [x, y + 0.4, a], OCHRE, 0.5, 0.6)
  }
  halfway(m, () => course(m, u0, u1, y + 0.4, 0.2, 0.3, OCHRE, d))
}
const arched = (c: number, half: number, spring: number, peak: number): Rise => [[c - half, spring], [c - half * 0.45, spring + (peak - spring) * 0.82], [c + half * 0.45, spring + (peak - spring) * 0.82], [c + half, spring]]
/** Two leaves of planks with a grille over them. */
function leaves(m: Mason, c: number, half: number, top: number, d: number, p: Paint): void {
  const rail = top * 0.68
  m.panel(c - half, c + half, 0, rail, d, p)
  bars(m, c - half, c + half, rail, top, d - 0.02, 0.14)
  for (const u of [c - half, c, c + half]) m.panel(u - 0.06, u + 0.06, 0, top, d + 0.03, p, 0.5, 0.8)
  for (const y of [0.12, rail * 0.5, rail - 0.12]) m.panel(c - half, c + half, y, y + 0.13, d + 0.035, p, 0.5, 0.85)
}

/** One bay of the ring, from the middle of a pilaster to the middle of the next. */
function bay(m: Mason, wide: number, door: boolean): void {
  const c = wide / 2, [first, second, third] = COURSES
  if (door) {
    pierced(m, 0, wide, 0, first, 0, CREAM, { sill: 0, head: arched(c, 1.02, 2.75, 3.12), depth: 0.2, back: BLACK, jambs: OXIDE })
    leaves(m, c, 1.02, 2.75, -0.14, OXIDE)
  } else {
    pierced(m, 0, wide, 0, first, 0, CREAM, { sill: 2.2, head: arched(c, 0.98, 2.65, 2.98), depth: 0.3, back: WITHIN[m.random() < 0.7 ? 0 : 2]! })
    bars(m, c - 0.98, c + 0.98, 2.2, 2.75, -0.08, 0.13)
  }
  for (const [a, b] of door ? [[0.4, c - 1.02], [c + 1.02, wide - 0.4]] as const : [[0.4, wide - 0.4]] as const) course(m, a, b, 0, 0.62, 0.07, ROSE)
  halfway(m, () => { stub(m, c - 0.16, c + 0.16, 3.6, first, 0, 0.12, ROSE, 1, false); course(m, 0.38, wide - 0.38, first, 0.34, 0.14, ROSE) })
  m.panel(0, wide, first, second, 0, CREAM)
  oculus(m, c, 5.85, 0)
  halfway(m, () => course(m, 0.38, wide - 0.38, second, 0.3, 0.12, OCHRE))
  windows(m, c, 3, 8.2, 9.75, 0, 0, wide, second, third, 0, CREAM)
  course(m, 0.38, wide - 0.38, third, 0.14, 0.08, OCHRE)
  windows(m, c, 3, 11, 12.35, 0.36, 0, wide, third, HIGH, 0, CREAM)
  crown(m, 0.38, wide - 0.38, 12.72, 0)
  pilaster(m, 0, 0.74, 0, HIGH)
}

/** The roof over a bay: one fall of sheet from the gallery to the street, and its edge. */
function roof(m: Mason, wide: number, half: number): void {
  const c = wide / 2, at = (r: number, y: number, s: number): readonly [number, number, number] => [c + s * r * Math.sin(half), y, (r - FACE) * Math.cos(half)], low = HIGH + 0.32, top = RING.roof
  m.quad(at(EAVES, low, -1), at(EAVES, low, 1), at(INNER, top, 1), at(INNER, top, -1), SHEET, CORRUGATED)
  m.quad(at(EAVES, low - 0.07, -1), at(EAVES, low - 0.07, 1), at(EAVES, low, 1), at(EAVES, low, -1), SHEET, 0.5, 0.5)
  fine(m, () => m.quad(at(FACE - 0.1, low - 0.07, -1), at(FACE - 0.1, low - 0.07, 1), at(EAVES, low - 0.07, 1), at(EAVES, low - 0.07, -1), SHEET, 0.5, 0.3))
}

const CREST = 14.25
/** The crest of the block: a frieze, a parapet with teeth and a pinnacle over each pilaster. */
function crest(m: Mason, u0: number, u1: number, pilasters: readonly number[]): void {
  m.panel(u0, u1, 12.72, CREST, 0, CREAM)
  crown(m, u0, u1, 12.95, 0)
  m.quad([u0, CREST, 0], [u1, CREST, 0], [u1, CREST, -0.35], [u0, CREST, -0.35], OCHRE)
  m.quad([u1, 13.4, -0.35], [u0, 13.4, -0.35], [u0, CREST, -0.35], [u1, CREST, -0.35], CREAM, 0.5, 0.7)
  // Two rows of bricks set on their corners, light over shadow.
  for (let u = u0 + 0.12; u < u1 - 0.2; u += 0.33) {
    m.quad([u, 13.86, 0.05], [u + 0.165, 13.7, 0.05], [u + 0.33, 13.86, 0.05], [u + 0.165, 14.02, 0.05], OCHRE, 0.5, 0.72)
    m.box(u + 0.05, u + 0.24, CREST, CREST + 0.17, -0.3, 0.02, OCHRE)
  }
  for (const u of pilasters) {
    m.box(u - 0.46, u + 0.46, 13.5, 14.45, -0.5, 0.3, OCHRE)
    m.pediment(u - 0.5, u + 0.5, 14.45, 0.3, 0.26, 0.08, OCHRE, OCHRE)
    m.turned(u, -0.05, 14.6, [[0.3, 0], [0.26, 0.2], [0.13, 0.38], [0, 0.44]], OCHRE, 8)
  }
}
function lantern(m: Mason, u: number, y: number): void {
  m.box(u - 0.025, u + 0.025, y + 0.62, y + 0.68, 0.1, 0.95, IRON)
  m.turned(u, 0.82, y - 0.12, [[0.03, 0], [0.11, 0.1], [0.19, 0.55], [0.21, 0.58], [0.05, 0.76], [0.02, 0.84]], IRON, 6)
  m.turned(u, 0.82, y, [[0.125, 0], [0.2, 0.42]], GOLD, 6)
}

/** The block of the main door: three bays to the street and one to each side. */
function block(m: Mason, front: readonly [Point, Point], sides: readonly (readonly [Point, Point])[]): void {
  const [first, second, third] = COURSES, long = m.at(...front), c = long / 2, posts = [0.42, c - 2.05, c + 2.05, long - 0.42]
  for (const [k, [a, b]] of ([[posts[0]!, posts[1]!], [posts[1]!, posts[2]!], [posts[2]!, posts[3]!]] as const).entries()) {
    const u = (a + b) / 2, middle = k === 1, l = k === 0 ? 0 : a, r = k === 2 ? long : b
    pierced(m, l, r, 0, first, 0, ROSE, { sill: 0, head: middle ? arched(u, 1.45, 3.35, 4.1) : arched(u, 0.72, 2.9, 3.35), depth: 0.6, back: BLACK })
    leaves(m, u, middle ? 1.45 : 0.72, middle ? 3.7 : 3, -0.5, GATE)
    m.panel(l, r, first, second, 0, CREAM)
    if (middle) {
      // Its name, on a gable of render.
      const plate = [[u - 1.66, first + 0.3], [u + 1.66, first + 0.3], [u + 1.66, 6], [u, 6.85], [u - 1.66, 6]] as const
      m.figure([plate], 0.1, ROSE)
      for (const s of [-1, 1]) m.quad([u + (s < 0 ? -1.72 : 0), s < 0 ? 5.98 : 6.85, 0.16], [u + (s < 0 ? 0 : 1.72), s < 0 ? 6.85 : 5.98, 0.16], [u + (s < 0 ? 0 : 1.72), s < 0 ? 6.99 : 6.12, 0.16], [u + (s < 0 ? -1.72 : 0), s < 0 ? 6.12 : 6.99, 0.16], OCHRE)
      lettering(m, 'PLAZA DE TOROS', u, 5.5, 0.44, 0.13, GATE, 0.52)
      lettering(m, '1887', u, 5.0, 0.3, 0.13, GATE, 0.8)
    } else oculus(m, u, 5.85, 0)
    windows(m, u, middle ? 3 : 2, 8.2, 9.75, 0, l, r, second, third, 0, CREAM)
    windows(m, u, middle ? 3 : 2, 11, 12.35, 0.3, l, r, third, 12.72, 0, CREAM)
    course(m, a + 0.36, b - 0.36, second, 0.3, 0.12, OCHRE)
    course(m, a + 0.36, b - 0.36, third, 0.14, 0.08, OCHRE)
    if (!middle) course(m, a + 0.36, b - 0.36, first, 0.34, 0.14, ROSE)
  }
  for (const u of posts) pilaster(m, u, 0.76, 0, 13)
  for (const s of [-1, 1]) lantern(m, c + s * 2.05, 3.35)
  crest(m, 0, long, posts)
  // Its own roof behind the crest, in two falls.
  const deep = -7.5
  for (const s of [-1, 1]) m.quad([s < 0 ? 0.2 : c, s < 0 ? 13.55 : 14.05, -0.35], [s < 0 ? c : long - 0.2, s < 0 ? 14.05 : 13.55, -0.35], [s < 0 ? c : long - 0.2, s < 0 ? 14.35 : 13.85, deep], [s < 0 ? 0.2 : c, s < 0 ? 13.85 : 14.35, deep], SHEET, CORRUGATED)
  for (const [i, side] of sides.entries()) {
    const wide = m.at(...side), post = i ? 0.42 : wide - 0.42, u = i ? wide / 2 + 0.2 : wide / 2 - 0.2
    pierced(m, 0, wide, 0, first, 0, ROSE, { sill: 0, head: arched(u, 0.72, 2.6, 3), depth: 0.3, back: BLACK })
    leaves(m, u, 0.72, 2.7, -0.22, GATE)
    m.panel(0, wide, first, second, 0, CREAM)
    oculus(m, u, 5.85, 0)
    windows(m, u, 3, 8.2, 9.75, 0, 0, wide, second, third, 0, CREAM)
    windows(m, u, 3, 11, 12.35, 0.36, 0, wide, third, 12.72, 0, CREAM)
    for (const [y, h, out, p] of [[first, 0.34, 0.14, ROSE], [second, 0.3, 0.12, OCHRE], [third, 0.14, 0.08, OCHRE]] as const) course(m, 0, wide, y, h, out, p)
    pilaster(m, post, 0.76, 0, 13)
    crest(m, 0, wide, [i ? wide - 0.9 : 0.9])
  }
}

/** What closes its forecourt: rendered piers with a stone cap, a low brick wall between them and dark red bars on it. */
const PIER_WALL = paint(0xe4d1a8, 'plaster'), CAP = paint(0x9d9488, 'plaster'), FOOT = paint(0x8d857b, 'plaster'), LOW_BRICK = paint(0x966a55, 'brick'), COPING = paint(0xc9c0b2, 'plaster')
const RED_IRON = paint(0x5c2427, 'iron'), RED_BARS = paint(0x5c2427, 'rail'), RED_SHEET = paint(0x54191e, 'plaster'), UPRIGHT = 0.2
/** The lamps of the street, and not the ones that look up at the façade. */
const STREET: Flood = { colour: [0.40, 0.30, 0.19], from: [0], reach: 5 }
const [WEST, CORNER, EAST] = FORECOURT
/** Along each street, metres from the corner to each pier, the last one against the ring; and which stretches open. */
const FENCE = [
  { to: WEST, piers: [0, 9, 12.4, 21.9, 25.3, 35.4], gates: [1, 3] },
  { to: EAST, piers: [0, 5, 8.9, 11.7, 20.2, 23.4, 35.9], gates: [0, 2, 4] },
] as const

/** The face to the street of something low and long, and what lies on top of it: nobody sees the rest. */
function ledge(m: Mason, l: number, r: number, y0: number, y1: number, d: number, p: Paint, shade = 1): void {
  m.panel(l, r, y0, y1, d, p, 0.5, shade)
  m.quad([l, y1, d], [r, y1, d], [r, y1, -d], [l, y1, -d], p)
}
/** A square pier with its corners cut off, on its foot and under two steps of stone. */
function pier(m: Mason, u: number): void {
  const ring = (y0: number, y1: number, half: number, cut: number, p: Paint, shade = 1, covered = false): void => {
    const h = half, k = half - cut, line = [[-k, h], [k, h], [h, k], [h, -k], [k, -h], [-k, -h], [-h, -k], [-h, k]] as const
    line.forEach(([a, d], i) => { const [b, e] = line[(i + 1) % 8]!; m.quad([u + a, y0, d], [u + b, y0, e], [u + b, y1, e], [u + a, y1, d], p, 0.5, [shade, shade, 1, 1]) })
    if (!covered) for (const [w, d, v, e] of [[k, h, h, k], [h, k, h, -k], [h, -k, k, -h]] as const) m.quad([u - w, y1, d], [u + w, y1, d], [u + v, y1, e], [u - v, y1, e], p)
  }
  ring(0, 0.16, 0.52, 0.18, FOOT, 0.7)
  ring(0.16, 2.48, 0.46, 0.17, PIER_WALL, 0.72, true)
  ring(2.48, 2.64, 0.56, 0.19, CAP, 0.6)
  ring(2.64, 2.78, 0.38, 0.13, CAP, 0.8)
}
function bracedBars(m: Mason, l: number, r: number, y0: number, y1: number): void {
  m.panel(l, r, y0, y1, 0, RED_BARS, UPRIGHT)
  for (const y of [y0 + 0.12, y1 - 0.14]) ledge(m, l, r, y - 0.018, y + 0.018, 0.02, RED_IRON)
}
function fence(m: Mason): void {
  const { least, flood } = m
  m.least = 1
  m.flood = STREET
  FENCE.forEach(({ to, piers, gates }, side) => {
    // The corner is to the right of who looks at the first from the street, and to the left of who looks at the second.
    const long = side ? m.at(CORNER, to) : m.at(to, CORNER), end = piers[piers.length - 1]!, along = (s: number): number => (side ? s : end - s) * (long / end)
    piers.forEach((s, i) => {
      if (i || side) pier(m, along(s))
      const next = piers[i + 1]
      if (next === undefined) return
      const [a, b] = [along(s), along(next)].sort((p, q) => p - q) as [number, number], l = a + 0.46, r = b - 0.46
      if ((gates as readonly number[]).includes(i)) {
        const c = (l + r) / 2
        for (const [u, v] of [[l + 0.03, c - 0.01], [c + 0.01, r - 0.03]] as const) {
          m.panel(u, v, 0.06, 0.42, 0.02, RED_SHEET, 0.5, 0.8)
          bracedBars(m, u, v, 0.42, 2.26)
          for (const x of [u, v - 0.06]) m.box(x, x + 0.06, 0.06, 2.3, -0.03, 0.03, RED_IRON)
        }
        return
      }
      ledge(m, l, r, 0, 0.14, 0.21, FOOT, 0.7)
      m.panel(l, r, 0.14, 0.66, 0.17, LOW_BRICK, 0.5, 0.85)
      ledge(m, l, r, 0.66, 0.74, 0.21, COPING)
      bracedBars(m, l, r, 0.78, 2.2)
      const n = Math.max(1, Math.round((r - l) / 2.1))
      for (let k = 1; k < n; k += 1) { const u = l + ((r - l) * k) / n; m.panel(u - 0.022, u + 0.022, 0.74, 2.2, 0.022, RED_IRON) }
    })
  })
  m.least = least
  m.flood = flood
}

export function bullring(m: Mason, plan: readonly Point[]): void {
  m.flood = LAMPS
  const at = (a: number, r: number): Point => [RING.x + Math.cos(a) * r, RING.z + Math.sin(a) * r]
  const half = (TO + Math.PI * 2 - FROM) / BAYS / 2
  for (let i = 0; i < BAYS; i += 1) {
    const a = FROM + (i * 2 + 1) * half, wide = m.at(at(a + half, FACE), at(a - half, FACE))
    bay(m, wide, i % 2 === 1)
    roof(m, wide, half)
  }
  // Behind the block the roof goes on, and nobody sees what is under it.
  const rest = (FROM - TO) / 6
  for (let i = 0; i < 3; i += 1) { const a = TO + (i * 2 + 1) * rest; roof(m, m.at(at(a + rest, FACE), at(a - rest, FACE)), rest) }
  // The four corners of the block: the plan has nothing else outside the ring.
  const [left, right] = plan.filter(([x, z]) => Math.hypot(x - RING.x, z - RING.z) > FACE + 2).sort((p, q) => p[0] - q[0]) as [Point, Point]
  block(m, [left, right], [[at(FROM, FACE - 1.2), left], [right, at(TO, FACE - 1.2)]])
  fence(m)
  bowl(m)
}
