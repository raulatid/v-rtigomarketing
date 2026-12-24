/** What the whole Hispania is made of: its concrete, poured in belts, its boards of pine, and the plain blocks of its roof. */
import { type Line, spot, THICK } from './hispaniaPlan'
import { type Flood, type Mason, paint, type Paint, type Point } from './mason'
import { closer } from './santoDomingoKit'

/** No two pours of concrete came out alike. */
export const CONCRETE: readonly Paint[] = [0xa18e74, 0x97856c, 0xa8957b, 0x917f67, 0x9d8a71].map((hex) => paint(hex))
export const JOINT = paint(0x625744), DARK = paint(0x2c2723)
/** The lines between two boards of the formwork. */
const GRAIN = [0x8b7a62, 0x7f6f59].map((hex) => paint(hex)), RAILING = paint(0x5a3220, 'wood'), PLANKS = paint(0x8a5032, 'wood')
/** Nobody lights this building: only the street does, from below, and the whole Gran Vía what is left of it higher up. */
export const STREET: Flood = { colour: [0.45, 0.35, 0.24], from: [0], reach: 27 }
/** How far the edges are rounded, and how far in the concrete goes under the windows that stand on it. */
const ROUND = 0.07, LIP = 0.3

export const start = (m: Mason, a: Point, b: Point): number => m.at(spot(a), spot(b))
/** On its own axes: along u, up, and out along v. */
export const flat = (m: Mason): void => { start(m, [0, 0], [1, 0]) }
/** 1 where the outline turns a corner towards the street, -1 where it turns back, 0 at its ends. */
export function bend(line: Line, i: number): number {
  const [a, b, c] = [line[i - 1], line[i]!, line[i + 1]]
  return a && c ? -Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) : 0
}

/** The concrete before one floor: poured in lengths of some two metres and a half, its edges rounded, the boards of its formwork printed on it, and a wooden rail along the top. */
export function belt(m: Mason, line: Line, y0: number, y1: number): void {
  for (let i = 0; i + 1 < line.length; i += 1) {
    const l = start(m, line[i]!, line[i + 1]!), s0 = bend(line, i), s1 = bend(line, i + 1), a = s0 > 0 ? ROUND : 0, b = l - (s1 > 0 ? ROUND : 0), ia = s0 * THICK, ib = l - s1 * THICK, ra = s0 * ROUND, rb = l - s1 * ROUND, low = y0 + ROUND, high = y1 - ROUND
    const n = Math.max(1, Math.round((b - a) / 2.45)), step = (b - a) / n
    for (let k = 0; k < n; k += 1) m.panel(a + k * step, a + (k + 1) * step, low, high, 0, CONCRETE[Math.floor(m.random() * CONCRETE.length)]!, 0)
    const p = CONCRETE[0]!
    // Its top, where the snow stays, its underside and what one leans on.
    m.quad([ra, y1, -ROUND], [rb, y1, -ROUND], [ib, y1, -THICK], [ia, y1, -THICK], p, 0, 1)
    m.quad([s0 * LIP, y0, -LIP], [l - s1 * LIP, y0, -LIP], [rb, y0, -ROUND], [ra, y0, -ROUND], p, 0, 0.7)
    m.quad([ib, y0, -THICK], [ia, y0, -THICK], [ia, y1, -THICK], [ib, y1, -THICK], p, 0, 0.6)
    closer(m, 1, () => {
      m.quad([ra, y0, -ROUND], [rb, y0, -ROUND], [b, low, 0], [a, low, 0], p, 0, 0.85, [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, 1]])
      m.quad([a, high, 0], [b, high, 0], [rb, y1, -ROUND], [ra, y1, -ROUND], p, 0, 1, [[0, 0, 1], [0, 0, 1], [0, 0.6, 0.8], [0, 0.6, 0.8]])
      if (s1 <= 0) return
      m.quad([b, low, 0], [l, low, -ROUND], [l, high, -ROUND], [b, high, 0], p, 0, 1, [[0, 0, 1], [1, 0, 0], [1, 0, 0], [0, 0, 1]])
      m.quad([b, y0, -ROUND], [l, low, -ROUND], [b, low, 0], [b, low, 0], p, 0, 0.85, [[0, -1, 0], [1, 0, 0], [0, 0, 1], [0, 0, 1]])
      m.quad([b, high, 0], [l, high, -ROUND], [b, y1, -ROUND], [b, y1, -ROUND], p, 0, 1, [[0, 0, 1], [1, 0, 0], [0, 0.6, 0.8], [0, 0.6, 0.8]])
    })
    closer(m, 2, () => {
      for (let k = s0 < 0 ? 0 : 1; k < n + (s1 < 0 ? 1 : 0); k += 1) { const u = Math.min(l - 0.012, Math.max(0.012, a + k * step)); m.panel(u - 0.011, u + 0.011, low, high, 0.004, JOINT, 0, 0.8) }
      // No two boards were as wide, and few went from end to end.
      for (let y = low + 0.05 + 0.1 * m.random(); y < high - 0.04; y += 0.08 + 0.17 * m.random()) {
        const from = m.random() < 0.5 ? a : a + (b - a) * 0.6 * m.random(), to = m.random() < 0.5 ? b : from + (b - from) * (0.3 + 0.6 * m.random())
        m.panel(from, to, y, y + 0.006 + 0.012 * m.random(), 0.004, GRAIN[m.random() < 0.6 ? 0 : 1]!, 0)
      }
      const at = (d: number): readonly [number, number] => [s0 * d, l - s1 * d], [f0, f1] = at(0.06), [g0, g1] = at(0.15)
      m.panel(f0, f1, y1, y1 + 0.07, -0.06, RAILING)
      m.quad([f0, y1 + 0.07, -0.06], [f1, y1 + 0.07, -0.06], [g1, y1 + 0.07, -0.15], [g0, y1 + 0.07, -0.15], RAILING)
      m.quad([g1, y1, -0.15], [g0, y1, -0.15], [g0, y1 + 0.07, -0.15], [g1, y1 + 0.07, -0.15], RAILING)
    })
  }
}

/** Boards of pine seen from below, along u. */
export function planks(m: Mason, u0: number, u1: number, v0: number, v1: number, y: number, shade: number): void {
  m.quad([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], PLANKS, 0.5, shade)
  closer(m, 2, () => { for (let v = v0 + 0.24; v < v1 - 0.05; v += 0.24) m.quad([u0, y - 0.004, v], [u1, y - 0.004, v], [u1, y - 0.004, v + 0.02], [u0, y - 0.004, v + 0.02], DARK, 0, shade * 0.6) })
}

/** Four sides and a top. */
export function block(m: Mason, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, p: Paint, shade = 1): void {
  flat(m)
  m.box(u0, u1, y0, y1, v0, v1, p, shade)
  m.quad([u1, y0, v0], [u0, y0, v0], [u0, y1, v0], [u1, y1, v0], p, 0.5, shade)
}
