/** What the convents and parishes built from their photographs share: pierced walls, slatted windows, arcades, clipped hedges and still water. */
import { type Mason, type Paint, paint, type Point } from './mason'
import { closer, type Frame, type Local } from './santoDomingoKit'
import { weathered } from './weather'

export const LATTICE = paint(0x2e2018, 'wood'), SLAT = paint(0x6a4a34, 'wood'), EMBER = paint(0x2a1506, 'glow'), LAMPLIT = paint(0x8a5522, 'glow')
export const HEDGE = [0x2c3f1c, 0x35491f, 0x3f5524].map((hex) => paint(hex, 'leaf'))
const OUT: Local = [0, 0, 1]
const WATER = paint(0x3f8c8e, 'plaster'), CLAY = paint(0x9c5f45, 'plaster')

export interface Column { u: number; w: number }
export interface Row { y0: number; y1: number }

/** A wall with its holes in rows and columns. Unlike `Mason.wall` it keeps no shadow at its foot, so several can be piled up. */
export function pierced(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, columns: readonly Column[], rows: readonly Row[], depth: number, back: (column: number, row: number) => Paint): void {
  let from = u0
  for (const [i, { u, w }] of columns.entries()) {
    const l = u - w / 2, r = u + w / 2
    m.panel(from, l, y0, y1, d, p)
    let foot = y0
    for (const [j, row] of rows.entries()) {
      m.panel(l, r, foot, row.y0, d, p)
      m.panel(l, r, row.y0, row.y1, d - depth, back(i, j), 0.3)
      closer(m, 1, () => {
        m.quad([l, row.y0, d], [l, row.y0, d - depth], [l, row.y1, d - depth], [l, row.y1, d], p, 0.5, 0.6)
        m.quad([r, row.y0, d - depth], [r, row.y0, d], [r, row.y1, d], [r, row.y1, d - depth], p, 0.5, 0.6)
        m.quad([l, row.y0, d], [r, row.y0, d], [r, row.y0, d - depth], [l, row.y0, d - depth], p, 0.5, 0.8)
        m.quad([l, row.y1, d - depth], [r, row.y1, d - depth], [r, row.y1, d], [l, row.y1, d], p, 0.5, 0.75)
      })
      foot = row.y1
    }
    m.panel(l, r, foot, y1, d, p)
    from = r
  }
  m.panel(from, u1, y0, y1, d, p)
}

/** Slats crossed so close that the street sees a dark skin and whoever is behind sees the street. */
export function lattice(m: Mason, u: number, w: number, y0: number, y1: number, d: number, pitch = 0.27): void {
  const across = Math.max(2, Math.round(w / pitch)), up = Math.max(2, Math.round((y1 - y0) / pitch))
  closer(m, 2, () => {
    for (let i = 0; i <= across; i += 1) { const x = u - w / 2 + (i * w) / across; m.panel(Math.max(u - w / 2, x - 0.035), Math.min(u + w / 2, x + 0.035), y0, y1, d, SLAT) }
    for (let i = 0; i <= up; i += 1) { const y = y0 + (i * (y1 - y0)) / up; m.panel(u - w / 2, u + w / 2, Math.max(y0, y - 0.035), Math.min(y1, y + 0.035), d + 0.012, SLAT) }
  })
}

/** A small window with its frame, laid over the wall instead of cut in it: for the walls that nobody goes up to. */
export function shutter(m: Mason, u: number, w: number, y0: number, y1: number, back: Paint, trim: Paint, d = 0): void {
  closer(m, 1, () => {
    const t = 0.12
    m.panel(u - w / 2, u + w / 2, y0, y1, d + 0.03, back, 0.3, 0.8)
    m.box(u - w / 2 - t, u - w / 2, y0, y1, d, d + 0.13, trim)
    m.box(u + w / 2, u + w / 2 + t, y0, y1, d, d + 0.13, trim)
    m.box(u - w / 2 - t, u + w / 2 + t, y1, y1 + t, d, d + 0.16, trim)
    m.box(u - w / 2 - t * 1.4, u + w / 2 + t * 1.4, y0 - t, y0, d, d + 0.2, trim)
  })
  closer(m, 2, () => { m.box(u - 0.03, u + 0.03, y0, y1, d + 0.03, d + 0.07, SLAT); m.box(u - w / 2, u + w / 2, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, d + 0.03, d + 0.07, SLAT) })
}

/** Lamps every so many metres along a wall, and what the years have left on it. */
export function lit(m: Mason, length: number, levels: readonly number[], ledges: readonly number[], every = 4, cell = 2.6, dirt = 1): void {
  const n = Math.max(1, Math.round(length / every))
  m.weather = { cell, at: weathered({ lamps: Array.from({ length: n }, (_, i) => ((i + 0.5) * length) / n), levels, ledges, dirt }) }
}

export interface Windows { rows: readonly Row[]; every: number; w: number }
/** One wall of a plain house: its render, the row of its windows, some with the lamp on, and its eaves. */
export function side(m: Mason, l: number, eaves: number, wall: Paint, eave: Paint, windows: Windows | undefined, dark: Paint, foot?: Paint, base = 0): void {
  lit(m, l, [base], [eaves - 0.3], 5, 5, 1.2)
  m.panel(0, l, base, eaves, 0, wall)
  const n = windows ? Math.max(1, Math.floor(l / windows.every)) : 0
  for (let i = 0; i < n; i += 1) for (const { y0, y1 } of windows!.rows) shutter(m, ((i + 0.5) * l) / n, windows!.w, y0, y1, m.random() < 0.2 ? LAMPLIT : dark, wall)
  if (foot) closer(m, 1, () => m.box(0, l, base, base + 0.8, 0, 0.07, foot))
  m.mould(-0.3, l + 0.3, eaves - 0.32, [[0, 0], [0.2, 0.16], [0.42, 0.26], [0.42, 0.34], [0, 0.34]], eave, 0, 2)
}
/** Four of them under a hipped roof. */
export function house(m: Mason, f: Frame, [u0, u1, d0, d1]: readonly [number, number, number, number], eaves: number, ridge: number, wall: Paint, tile: Paint, eave: Paint, windows: Partial<Record<'front' | 'right' | 'back' | 'left', Windows>>, dark: Paint, foot?: Paint): void {
  for (const face of ['front', 'right', 'back', 'left'] as const) side(m, f.stand(m, face, u0, u1, d0, d1), eaves, wall, eave, windows[face], dark, foot)
  m.weather = null
  f.hipped(m, u0, u1, d0, d1, eaves, ridge, tile, 0.6)
}

/** The corners that make an arch of a square hole, for whoever is near enough to tell. */
export function spandrels(m: Mason, u: number, w: number, y1: number, rise: number, d: number, depth: number, p: Paint, steps = 8): void {
  const at = (i: number): Point => { const a = Math.PI * (1 - i / steps); return [u + (Math.cos(a) * w) / 2, y1 - rise + Math.sin(a) * rise] }
  closer(m, 1, () => {
    for (let i = 0; i < steps; i += 1) {
      const [ua, ya] = at(i), [ub, yb] = at(i + 1)
      // Told its normal: beside the crown one of its edges has no length to work it out from.
      m.quad([ua, ya, d], [ub, yb, d], [ub, y1, d], [ua, y1, d], p, 0.5, 1, [OUT, OUT, OUT, OUT])
      m.quad([ua, ya, d - depth], [ub, yb, d - depth], [ub, yb, d], [ua, ya, d], p, 0.5, 0.75)
    }
  })
}

/** A gallery of two storeys: wide low arches below, a row of small ones over them, all white. */
export function arcade(m: Mason, length: number, eaves: number, wall: Paint, wide: number, narrow: number, below: Paint, above: Paint): void {
  const n = Math.round(length / wide), k = Math.round(length / narrow), a = length / n, b = length / k, floor = eaves * 0.62, head = floor - 0.55, high = eaves - 0.32
  const low = Array.from({ length: n }, (_, i) => ({ u: (i + 0.5) * a, w: a - 0.72 })), small = Array.from({ length: k }, (_, i) => ({ u: (i + 0.5) * b, w: b - 0.4 }))
  pierced(m, 0, length, 0, floor, 0, wall, low, [{ y0: 0.12, y1: head }], 0.7, () => below)
  // From across the river the row above is a dark band; its little columns come out nearer.
  m.panel(0, length, floor, floor + 0.42, 0, wall)
  m.panel(0, length, high, eaves, 0, wall)
  m.panel(0, length, floor + 0.42, high, -0.35, above, 0.3)
  for (const { u, w } of low) spandrels(m, u, w, head, 1, 0, 0.7, wall)
  closer(m, 1, () => {
    for (let i = 0; i <= k; i += 1) { const u = Math.max(0.1, Math.min(length - 0.1, i * b)); m.box(u - 0.2, u + 0.2, floor + 0.42, high, -0.35, 0, wall); m.box(u - 0.25, u + 0.25, high - 0.55, high - 0.42, -0.3, 0.06, wall) }
    m.box(0, length, floor + 0.28, floor + 0.42, 0, 0.12, wall)
    m.panel(0, length, high, high + 0.01, -0.35, wall)
  })
  for (const { u, w } of small) spandrels(m, u, w, high, 0.42, 0, 0.3, wall, 6)
  // Doors of dark wood with their panes, behind the arches.
  closer(m, 2, () => { for (let i = 0; i < n; i += 1) for (const s of [-0.33, 0, 0.33]) { const u = (i + 0.5 + s * 0.62) * a; m.box(u - 0.05, u + 0.05, 0.12, floor - 0.75, -0.68, -0.6, SLAT) } })
}

/** A hedge clipped square, not quite even, in the frame's own metres. */
export function hedge(m: Mason, f: Frame, u0: number, u1: number, d0: number, d1: number, h: number): void {
  const long = u1 - u0 > d1 - d0, n = Math.max(1, Math.round(Math.max(u1 - u0, d1 - d0) / 4.5))
  for (let i = 0; i < n; i += 1) {
    const s = i / n, t = (i + 1) / n, y = h * (0.94 + 0.1 * m.random()), p = HEDGE[i % 3]!
    const [a, b, c, e] = long ? [u0 + (u1 - u0) * s, u0 + (u1 - u0) * t, d0, d1] : [u0, u1, d0 + (d1 - d0) * s, d0 + (d1 - d0) * t]
    f.block(m, a, b, c, e, 0, y * 0.86, p)
    const k = 0.14
    f.slope(m, [[a + k, y, c + k], [b - k, y, c + k], [b - k, y, e - k], [a + k, y, e - k]], p)
    closer(m, 1, () => { for (const [p0, p1, q0, q1] of [[[a, c], [b, c], [b - k, c + k], [a + k, c + k]], [[b, c], [b, e], [b - k, e - k], [b - k, c + k]], [[b, e], [a, e], [a + k, e - k], [b - k, e - k]], [[a, e], [a, c], [a + k, c + k], [a + k, e - k]]] as const) f.slope(m, [[p0[0], y * 0.86, p0[1]], [p1[0], y * 0.86, p1[1]], [q0[0], y, q0[1]], [q1[0], y, q1[1]]], p) })
  }
}

/** A cypress: a spindle of dark leaves. */
export function cypress(m: Mason, f: Frame, u: number, d: number, h: number, r: number): void {
  const [x, z] = f.at(u, d)
  m.at([x, z], [x + 1, z])
  m.turned(0, 0, 0, [[r * 0.35, 0.5], [r, h * 0.2], [r * 0.95, h * 0.45], [r * 0.5, h * 0.8], [0, h]], HEDGE[0]!, 6, 0.1)
}

/** A sheet of water lit from under it, clearer near its lamps. */
export function pond(m: Mason, f: Frame, u0: number, u1: number, d0: number, d1: number, y: number, rim: number): void {
  const nu = Math.max(2, Math.round((u1 - u0) / 2.9)), nd = Math.max(2, Math.round((d1 - d0) / 3.3)), n: Local = [0.05, 0.3, 0.95]
  m.flood = { colour: [0.12, 0.27, 0.26], from: [0], reach: 4 }
  m.weather = null
  const glow = (i: number, j: number): number => 0.14 + 0.62 * (i === 0 || i === nu ? 1 : 0.42) * (0.55 + 0.45 * Math.cos(j * 1.57)) + 0.08 * Math.sin(i * 2.7 + j * 1.9)
  const at = (i: number, j: number): Local => { const [x, z] = f.at(u0 + ((u1 - u0) * i) / nu, d0 + ((d1 - d0) * j) / nd); return [x, y, z] }
  m.at([0, 0], [1, 0])
  for (let i = 0; i < nu; i += 1) for (let j = 0; j < nd; j += 1) m.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), WATER, 0.5, [glow(i, j + 1), glow(i + 1, j + 1), glow(i + 1, j), glow(i, j)], [n, n, n, n])
  // Its kerb of brick, on the four sides.
  m.flood = { colour: [0.5, 0.42, 0.3], from: [0], reach: 3 }
  for (const [a, b, c, e] of [[u0 - rim, u0, d0 - rim, d1 + rim], [u1, u1 + rim, d0 - rim, d1 + rim], [u0, u1, d0 - rim, d0], [u0, u1, d1, d1 + rim]] as const) {
    f.block(m, a, b, c, e, 0, y + 0.12, CLAY)
    f.slope(m, [[a, y + 0.12, c], [b, y + 0.12, c], [b, y + 0.12, e], [a, y + 0.12, e]], CLAY)
  }
}
