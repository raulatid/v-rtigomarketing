/** What the public buildings of the last seventy years share: plain walls with one window over and over, and flat roofs behind a parapet. */
import { closer, type Frame, type Local, WORLD } from './santoDomingoKit'
import { heightOf } from '../format'
import { GLASS, type Mason, paint, type Paint, type Point } from './mason'
import type { Row } from './conventKit'

export const UNLIT = { colour: [0, 0, 0], from: [0], reach: 1 } as const

/** What is drawn from half a kilometre at most, however big it is: `closer` begins at 270 metres. A telephone draws what is slim from anywhere: there it waits for the landmark's detail. */
export function halfway(m: Mason, draw: () => void): void {
  if (m['afar']) return
  m.slim = true
  draw()
  m.slim = false
}

/** The tone of a pane: one in `one` has somebody working late behind it. */
export function late(m: Mason, one = 5): number {
  const r = m.random()
  return r < 1 / one ? 0.63 + 0.36 * r * one : ((r - 1 / one) / (1 - 1 / one)) * 0.6
}

/** A pane laid over the wall, that knows its window. */
export function pane(m: Mason, u: number, w: number, { y0, y1 }: Row, d: number, tone: number, p: Paint = GLASS): void {
  m.glaze({ u, y0, y1, w }, () => m.panel(u - w / 2, u + w / 2, y0, y1, d, p, tone))
}

export interface Grid { from: number; to: number; columns: number; w: number; rows: readonly Row[]; sill: Paint; blind?: Paint; one?: number; skip?: (column: number, row: number) => boolean }
/** The same window in rows and columns, on a wall that is not cut for it: a pane and, nearer, its sill, its blind half down and its bar. All of it flat: there are hundreds, and nobody flies closer to them than fifty metres. */
export function grid(m: Mason, { from, to, columns, w, rows, sill, blind, one = 5, skip }: Grid, d = 0): void {
  const pitch = (to - from) / columns
  rows.forEach((row, j) => {
    for (let i = 0; i < columns; i += 1) {
      if (skip?.(i, j)) continue
      const u = from + (i + 0.5) * pitch, l = u - w / 2, r = u + w / 2, tone = late(m, one), down = m.random()
      pane(m, u, w, row, d + 0.05, tone)
      closer(m, 1, () => {
        m.panel(l - 0.1, r + 0.1, row.y0 - 0.42, row.y0, d + 0.06, sill)
        if (blind && down > 0.35) m.panel(l, r, row.y1 - (row.y1 - row.y0) * (0.25 + 0.5 * down), row.y1, d + 0.09, blind)
      })
      closer(m, 2, () => m.panel(u - 0.03, u + 0.03, row.y0, row.y1, d + 0.13, sill))
    }
  })
}

/** The wall that ends over a flat roof: its two faces and its coping. */
export function parapet(m: Mason, l: number, y0: number, y1: number, p: Paint, coping: Paint, out = 0.1): void {
  m.block(0, l, y0, y1, -0.3, 0, p)
  m.block(-out, l + out, y1, y1 + 0.38, -0.36, out, coping)
  m.quad([-out, y1, 0], [l + out, y1, 0], [l + out, y1, out], [-out, y1, out], coping, 0.5, 0.7)
}

/** The four walls of a yard, seen from inside it. */
export function yard(m: Mason, f: Frame, [u0, u1, d0, d1]: readonly [number, number, number, number], draw: (l: number, side: number) => void): void {
  const walls: readonly (readonly [Point, Point])[] = [[[u0, d0], [u1, d0]], [[u1, d1], [u0, d1]], [[u0, d1], [u0, d0]], [[u1, d0], [u1, d1]]]
  walls.forEach(([a, b], i) => draw(m.at(f.at(...a), f.at(...b)), i))
}

/** A level polygon in the frame of the building. */
export function flat(m: Mason, f: Frame, ring: readonly Point[], y: number, p: Paint, up = 1): void { m.slab(ring.map(([u, d]) => f.at(u, d)), y, p, up) }
/** The same for a rectangle. */
export function deck(m: Mason, f: Frame, [u0, u1, d0, d1]: readonly [number, number, number, number], y: number, p: Paint, up = 1): void { flat(m, f, [[u0, d1], [u1, d1], [u1, d0], [u0, d0]], y, p, up) }
/** Something square on a roof, with its lid. */
export function hut(m: Mason, f: Frame, [u0, u1, d0, d1]: readonly [number, number, number, number], y0: number, y1: number, p: Paint, lid: Paint): void {
  f.block(m, u0, u1, d0, d1, y0, y1, p)
  deck(m, f, [u0, u1, d0, d1], y1, lid)
}

/** A window laid on the wall: those with a light, from wherever they are seen; the rest, as slim things are. */
export function light(m: Mason, u: number, w: number, y0: number, y1: number, one: number, blind?: Paint, d = 0): void {
  const tone = late(m, one), down = m.random()
  m.slim = tone < 0.62
  pane(m, u, w, { y0, y1 }, d + 0.05, tone)
  m.slim = false
  if (blind && down > 0.3) closer(m, 1, () => m.panel(u - w / 2, u + w / 2, y1 - (y1 - y0) * (0.2 + 0.6 * down), y1, d + 0.09, blind))
}

const CELLS = paint(0x101a2c, 'glow')
/** Solar panels in rows, `u` along the rows from their first corner. */
export function field(m: Mason, [x, z]: Point, [ux, uz]: Point, w: number, h: number, across: number, rows: number, y: number, fill = 0.86): void {
  const spot = (u: number, v: number): readonly [number, number, number] => [x + ux * u - uz * v, y + 0.4, z + uz * u + ux * v], a = w / across, b = h / rows
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < across; i += 1) WORLD.slope(m, [spot(i * a, (j + fill) * b), spot((i + 0.94) * a, (j + fill) * b), spot((i + 0.94) * a, j * b), spot(i * a, j * b)], CELLS)
}

/** A plain wall in lifts: the light of the street is worked out at their corners, so on one tall sheet it would climb to the eaves. */
export function lifts(m: Mason, u0: number, u1: number, y0: number, y1: number, p: Paint, d = 0, lift = 3): void {
  const n = Math.max(1, Math.round((y1 - y0) / lift))
  for (let i = 0; i < n; i += 1) m.panel(u0, u1, y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n, d, p)
}
/** The joints of a wall clad in panels: every so far along, and at some heights. */
export function joints(m: Mason, u0: number, u1: number, y0: number, y1: number, across: number, levels: readonly number[], p: Paint, d = 0): void {
  const n = Math.max(1, Math.round((u1 - u0) / across))
  closer(m, 1, () => {
    for (let i = 1; i < n; i += 1) { const u = u0 + ((u1 - u0) * i) / n; m.panel(u - 0.04, u + 0.04, y0, y1, d + 0.03, p) }
    for (const y of levels) m.panel(u0, u1, y - 0.04, y + 0.04, d + 0.035, p)
  })
}
const STEEL = paint(0x7d8285, 'plaster'), SLAT = paint(0x54585b, 'plaster'), HATCH = paint(0x33383b, 'plaster'), BULB = paint(0xffe2b0, 'glow')
/** Rainwater pipes down a wall. */
export function pipes(m: Mason, at: readonly number[], y0: number, y1: number, p: Paint = STEEL): void {
  closer(m, 1, () => { for (const u of at) m.box(u - 0.07, u + 0.07, y0, y1, 0.03, 0.17, p) })
}
/** A steel door, or a wide one that rolls up. */
export function shutter(m: Mason, u0: number, u1: number, y0: number, y1: number, d = 0): void {
  m.panel(u0, u1, y0, y1, d + 0.05, STEEL)
  closer(m, 2, () => { for (let y = y0 + 0.3; y < y1 - 0.1; y += 0.3) m.panel(u0, u1, y, y + 0.05, d + 0.07, SLAT) })
}
/** A way out for emergencies, and the lamp over it. */
export function exit(m: Mason, u: number, y = 0): void {
  m.panel(u - 0.95, u + 0.95, y, y + 2.2, 0.06, HATCH)
  closer(m, 1, () => { m.panel(u - 0.03, u + 0.03, y, y + 2.2, 0.08, STEEL); m.box(u - 0.22, u + 0.22, y + 2.5, y + 2.72, 0.03, 0.25, BULB) })
}
/** A grille of the ventilation. */
export function grille(m: Mason, u0: number, u1: number, y0: number, y1: number): void {
  m.panel(u0, u1, y0, y1, 0.05, HATCH)
  closer(m, 2, () => { for (let y = y0 + 0.12; y < y1; y += 0.24) m.panel(u0, u1, y, y + 0.09, 0.09, STEEL) })
}
/** Air conditioners on a flat roof: a dark side for the fan and a pale lid. */
export function coolers(m: Mason, f: Frame, at: readonly (readonly [u: number, d: number, w: number])[], y: number): void {
  closer(m, 1, () => { for (const [u, d, w] of at) { hut(m, f, [u - w / 2, u + w / 2, d - 0.6, d + 0.6], y, y + 1.3, STEEL, LID); f.stand(m, 'front', u - w / 2, u + w / 2, d - 0.6, d + 0.6); m.panel(0.15, w - 0.15, y + 0.2, y + 1.1, 0.03, HATCH) } })
}
const LID = paint(0xb9bab6, 'plaster')

export interface Skin { wall: Paint; coping: Paint; roof: Paint }
/**
 * A body under a flat roof, on a ring of the frame with its outside to the right: its walls from
 * `from` up, which may change from side to side, its parapet and its deck. A side that starts no
 * lower than the roof is one that another body hides.
 */
export function mass(m: Mason, f: Frame, ring: readonly Point[], from: number | ((side: number) => number), top: number, { wall, coping, roof }: Skin, face?: (l: number, side: number) => void, brow = 0.9): void {
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, y0 = typeof from === 'number' ? from : from(i)
    if (y0 >= top) return
    const l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1])), y = top + brow
    lifts(m, 0, l, y0, y, wall)
    m.back(0, l, top, y, -0.25, wall)
    m.quad([0, y, 0], [l, y, 0], [l, y, -0.25], [0, y, -0.25], coping, 0.5, 0.9)
    face?.(l, i)
  })
  flat(m, f, ring, top, roof, 0.85)
}
/** The ring of a rectangle, for `mass`: its sides are the front, the right, the back and the left. */
export const block = (u0: number, u1: number, d0: number, d1: number): Point[] => [[u0, d1], [u1, d1], [u1, d0], [u0, d0]]

/** Where a storey starts, the first being nought. */
export const level = (k: number): number => (k ? heightOf(k) : 0)
export interface Storeys { pitch: number; w: number; sill: Paint; blind?: Paint; one?: number; low?: number; high?: number; skip?: (u: number, storey: number) => boolean }
/** Rows of the same window, storey by storey, over the course that carries their sills. */
export function storeys(m: Mason, l: number, first: number, last: number, { pitch, w, sill, blind, one = 4, low = 1, high = 2.5, skip }: Storeys): void {
  const n = Math.floor((l - 0.6) / pitch), margin = (l - n * pitch) / 2
  for (let k = first; k < last; k += 1) {
    const y = level(k) + (k ? 0 : 0.5)
    for (let i = 0; i < n; i += 1) { const u = margin + (i + 0.5) * pitch; if (!skip?.(u, k)) light(m, u, w, y + low, y + high, one, blind) }
    if (n) closer(m, 1, () => m.box(0, l, y + low - 0.14, y + low, 0, 0.09, sill))
  }
}

const NIGHT = paint(0x39424f, 'plaster')
export interface Ribbon { bay: number; blank: Paint; every?: number; one?: number; blind?: Paint; d?: number; sheet?: Paint }
/** A window from end to end: a dark sheet, that is all of it from afar, with its panes and, one in `every`, a blank panel between them. Given its own `sheet`, nobody has curtains and only the lit panes are laid. */
export function ribbon(m: Mason, u0: number, u1: number, y0: number, y1: number, { bay, blank, every = 3, one = 5, blind, d = 0, sheet }: Ribbon): void {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), w = (u1 - u0) / n
  m.panel(u0, u1, y0, y1, d + 0.03, sheet ?? NIGHT)
  for (let i = 0; i < n; i += 1) {
    const u = u0 + (i + 0.5) * w
    if (every && i % every === every - 1) closer(m, 1, () => m.panel(u - w / 2, u + w / 2, y0, y1, d + 0.07, blank))
    else if (!sheet) light(m, u, w - 0.14, y0, y1, one, blind, d + 0.02)
    else { const tone = late(m, one); if (tone > 0.62) pane(m, u, w - 0.14, { y0, y1 }, d + 0.07, tone); closer(m, 2, () => m.panel(u + w / 2 - 0.04, u + w / 2 + 0.04, y0, y1, d + 0.09, blank)) }
  }
}
/** A window with a round head, laid on the wall: its trim, its pane and what is left of the arch in one piece. */
export function arched(m: Mason, u: number, w: number, y0: number, y1: number, one: number, trim: Paint): void {
  const tone = late(m, one), h = w / 2, spring = y1 - h * 0.85, head = (o: number, d: number, p: Paint): void => m.quad([u - h - o, spring, d], [u + h + o, spring, d], [u + h * 0.5 + o * 0.7, y1 + o, d], [u - h * 0.5 - o * 0.7, y1 + o, d], p, p === trim ? 0.5 : tone)
  closer(m, 1, () => { m.panel(u - h - 0.16, u + h + 0.16, y0 - 0.12, spring, 0.03, trim); head(0.16, 0.03, trim) })
  m.slim = tone < 0.62
  m.glaze({ u, y0, y1, w }, () => { m.panel(u - h, u + h, y0, spring, 0.06, GLASS, tone); head(0, 0.06, GLASS) })
  m.slim = false
}

/** A band that lies along a line of the city, from so far to one side of it to so far to the other. */
export function trail(m: Mason, line: readonly Point[], from: number, to: number, y: number, p: Paint, up = 1): void {
  const beside = (i: number, by: number): Local => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, z] = line[i]!
    return [x - ((b[1] - a[1]) / l) * by, y, z + ((b[0] - a[0]) / l) * by]
  }
  for (let i = 0; i + 1 < line.length; i += 1) WORLD.slope(m, [beside(i, from), beside(i, to), beside(i + 1, to), beside(i + 1, from)], p, 0.5, up)
}
