/**
 * The convent of the Capuchinas, by the Malecón: a white villa with hipped roofs, a
 * tower of arched windows and a terrace with battlements, a chapel under one slope of
 * tiles with its belfry of concrete, and a long modern wing on the diagonal. The plan
 * is the cadastre's, and the aerial photograph of the IGN for the chapel, the belfry
 * and where each piece of the wing begins. The north and west sides of the villa, and
 * how high the wing goes, were undone from the perspective of the cadastre's
 * photograph; the fence hides the ground there, so every height hangs from a guess:
 * that its upper floor is at 3.6 m. The east side of the tower, the front of the
 * chapel and the cross cut through the belfry have only been looked at from the lane.
 * Guesses: how high the chapel, the belfry and the galleries of the garden are, how
 * wide the belfry is, the picture on the chapel, that is a plain panel here, how many
 * windows the wing has, the ground floor of the villa and the sides to the south.
 */
import { flat, foot } from './barrioKit'
import { LAMPLIT, lit, shutter, spandrels } from './conventKit'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, curtain, Frame, WORLD } from './santoDomingoKit'

const LIME = paint(0xc9c6bf, 'plaster'), TILE = paint(0x99593f, 'tile'), WOOD = paint(0x3a251a, 'wood'), VOID = paint(0x14110f, 'plaster'), SHUT = paint(0x3d2a21, 'plaster'), IRON = paint(0x23221f, 'plaster'), FOOT = paint(0x767879, 'plaster')
const CLAY = paint(0x8a5644, 'plaster'), GLAZED = paint(0x232c52, 'tile'), BRICK = paint(0x85492f, 'plaster'), PANEL = paint(0xa9a59b, 'plaster'), BAND = paint(0x7f7c74, 'plaster'), ROOF = paint(0x8a7a70, 'plaster'), CONCRETE = paint(0x9c8b72, 'plaster'), BRONZE = paint(0x3b4036, 'plaster'), OCHRE = paint(0x8a7446, 'plaster'), GILT = paint(0x6b5530, 'plaster')

/** The villa from the road, its east corner on the left. */
const F = new Frame([-1095, 390.9], [-1102.4, 389.8])
type Side = 'front' | 'right' | 'back' | 'left'
type Block = readonly [u0: number, u1: number, d0: number, d1: number]
const SIDES: readonly Side[] = ['front', 'right', 'back', 'left']
const FRONT: Block = [-0.81, 7.67, -5.5, 0], UPPER: Block = [-0.04, 8, -10.24, -5.45], TOWER: Block = [-5, -0.04, -10.3, -5.66], BACK: Block = [-2.5, 12.45, -19.4, -13.5], WING: Block = [-7.9, -0.2, -5.6, 2.1]
const OVER = 0.61

/** White walls and, under the tiles, the dark brackets that carry them. */
function shell(m: Mason, [u0, u1, d0, d1]: Block, y0: number, y1: number, eaves: number, sides = SIDES): void {
  for (const side of sides) {
    const l = F.stand(m, side, u0, u1, d0, d1)
    lit(m, l, [0], [y1], 5, 5)
    m.panel(0, l, y0, y1, 0, LIME)
    if (y0 === 0) foot(m, 0, l, FOOT, 0.7)
    m.weather = null
    m.box(-0.05, l + 0.05, y1 - 0.12, y1 + 0.16, 0, 0.1, WOOD)
    m.quad([-OVER, eaves - 0.12, OVER], [-0, y1 + 0.16, 0], [l, y1 + 0.16, 0], [l + OVER, eaves - 0.12, OVER], WOOD, 0.4, 0.6)
    m.quad([-OVER, eaves - 0.12, OVER], [l + OVER, eaves - 0.12, OVER], [l + OVER, eaves, OVER], [-OVER, eaves, OVER], WOOD)
    closer(m, 2, () => { const n = Math.round(l / 0.55); for (let i = 0; i <= n; i += 1) m.box((i * l) / n - 0.06, (i * l) / n + 0.06, y1 + 0.02, eaves - 0.08, 0, 0.5, WOOD) })
  }
}
/** A dark window in its hole, some with the lamp on. */
const hole = (m: Mason, a: number, b: number, y0: number, y1: number, back: Paint = VOID): void => shutter(m, (a + b) / 2, b - a, y0, y1, back, LIME)

function villa(m: Mason): void {
  m.flood = { colour: [1, 0.84, 0.6], from: [0], reach: 6 }
  // The body in front, with its roof of three slopes against the one behind.
  shell(m, FRONT, 0, 7.09, 7.55, ['front', 'right', 'left'])
  let l = F.stand(m, 'front', ...FRONT)
  for (const [a, b, p] of [[1.59, 2.69, SHUT], [4.62, 5.7, LAMPLIT]] as const) hole(m, a + 0.81, b + 0.81, 4.45, 6.21, p)
  for (const [a, b] of [[1.7, 2.6], [4.7, 5.6]] as const) hole(m, a + 0.81, b + 0.81, 1.1, 2.6)
  l = F.stand(m, 'right', ...FRONT)
  hole(m, 3.2, 4.25, 4.48, 6.16)
  const low = 7.5, top = [3.25, 9.39, UPPER[3]] as const, [w, e, n, s] = [FRONT[1] + OVER, FRONT[0] - OVER, OVER, UPPER[3]] as const
  for (const four of [[[e, low, n], [w, low, n], top, top], [[w, low, s], [w, low, n], top, top], [[e, low, s], [e, low, n], top, top]] as const) F.slope(m, four, TILE)
  closer(m, 1, () => { for (const u of [w, e]) F.comb(m, [u, low, n], top, TILE) })
  // The one behind, a floor higher, and the tower.
  m.flood = { colour: [1, 0.84, 0.6], from: [0], reach: 5 }
  shell(m, [...UPPER], 6.9, 10.53, 11.02, ['front', 'right', 'back'])
  l = F.stand(m, 'front', ...UPPER)
  for (const [a, b] of [[0.57, 1.87], [5.81, 6.86]] as const) { hole(m, a + 0.24, b - 0.16, 9.2, 10.2); closer(m, 2, () => { for (let i = 0; i <= 6; i += 1) m.box(a + 0.04 + ((b - a) * i) / 6 - 0.012, a + 0.04 + ((b - a) * i) / 6 + 0.012, 8.95, 10.4, 0.16, 0.19, IRON); for (let i = 0; i <= 5; i += 1) m.box(a + 0.04, b + 0.04, 8.95 + i * 0.29, 8.98 + i * 0.29, 0.16, 0.19, IRON) }) }
  l = F.stand(m, 'right', ...UPPER)
  hole(m, 2.25, 3.35, 7.9, 10.05, LAMPLIT)
  const mid = (UPPER[2] + UPPER[3]) / 2, eave = 10.97, r = [5.68, 12.37, mid] as const, q = [UPPER[0], 12.37, mid] as const, [u, d0, d1] = [UPPER[1] + OVER, UPPER[2] - OVER, UPPER[3] + OVER] as const
  F.slope(m, [[q[0], eave, d1], [u, eave, d1], r, q], TILE)
  F.slope(m, [[q[0], eave, d0], [u, eave, d0], r, q], TILE)
  F.slope(m, [[u, eave, d0], [u, eave, d1], r, r], TILE)
  closer(m, 1, () => { F.comb(m, r, q, TILE); for (const d of [d0, d1]) F.comb(m, [u, eave, d], r, TILE) })
  tower(m)
  battlements(m)
  // The body at the back, its slopes hipped at both ends.
  m.flood = { colour: [1, 0.84, 0.6], from: [0], reach: 6 }
  shell(m, BACK, 0, 6.67, 6.95)
  l = F.stand(m, 'right', ...BACK)
  hole(m, 2.7, 3.9, 4.3, 5.85, LAMPLIT)
  l = F.stand(m, 'back', ...BACK)
  for (let i = 0; i < 4; i += 1) for (const y of [1.1, 4.35]) hole(m, (l * (i + 0.5)) / 4 - 0.5, (l * (i + 0.5)) / 4 + 0.5, y, y + 1.55, (i + (y > 2 ? 1 : 0)) % 3 ? VOID : LAMPLIT)
  F.hipped(m, ...BACK, 6.97, 8.1, TILE, OVER)
  // Chimneys, with a little roof of their own.
  for (const [cu, cd, y0, y1] of [[5.96, -3, 7.8, 9.3], [12.15, -13.1, 7.8, 9]] as const) {
    F.block(m, cu - 0.32, cu + 0.32, cd - 0.32, cd + 0.32, y0, y1, LIME)
    F.block(m, cu - 0.27, cu + 0.27, cd - 0.27, cd + 0.27, y1, y1 + 0.35, BRICK)
    F.hipped(m, cu - 0.4, cu + 0.4, cd - 0.4, cd + 0.4, y1 + 0.4, y1 + 0.72, TILE, 0.04)
  }
}

function tower(m: Mason): void {
  m.flood = { colour: [1, 0.84, 0.6], from: [0], reach: 5 }
  shell(m, TOWER, 0, 12.94, 13.29)
  // Three arches to every side but the one that the roof next to it takes up.
  for (const side of SIDES) {
    const l = F.stand(m, side, ...TOWER)
    closer(m, 1, () => {
      for (let i = 0; i < 3; i += 1) { const u = l / 2 + (i - 1) * 1.24; m.panel(u - 0.45, u + 0.45, 11.5, 12.1, 0.03, i === 1 ? LAMPLIT : VOID); m.disc(u, 12.1, 0.45, 0.032, i === 1 ? LAMPLIT : VOID, 0.5, 12); m.arch(u, 12.1, 0.45, 0.45, 0.12, 0, 0.06, LIME, 8) }
      m.box(l / 2 - 1.8, l / 2 + 1.8, 11.38, 11.5, 0, 0.12, LIME)
    })
    if (side === 'front') hole(m, 1.86, 3.07, 7.75, 9.93)
    if (side === 'left') { hole(m, l / 2 - 0.55, l / 2 + 0.55, 7.35, 9.8, LAMPLIT); closer(m, 1, () => m.balcony(l / 2, 1.9, 7.3, 0.6, 0, LIME)) }
    if (side === 'back') hole(m, l / 2 - 0.5, l / 2 + 0.5, 7.9, 9.5)
  }
  F.hipped(m, ...TOWER, 13.29, 15.31, TILE, OVER)
  const [x, z] = F.at((TOWER[0] + TOWER[1]) / 2, (TOWER[2] + TOWER[3]) / 2)
  m.at([x, z], [x + 1, z])
  m.turned(0, 0, 15.25, [[0.1, 0], [0.18, 0.15], [0, 0.35]], LIME, 6)
  m.box(-0.02, 0.02, 15.5, 16.9, -0.02, 0.02, IRON)
  closer(m, 1, () => m.quad([-0.3, 16.35, 0], [0.32, 16.4, 0], [0.24, 16.75, 0], [-0.14, 16.62, 0], IRON))
}

/** The terrace that looks west behind its battlements. */
function battlements(m: Mason): void {
  m.flood = { colour: [1, 0.84, 0.6], from: [0], reach: 6 }
  const ring: readonly Point[] = [[7.85, -4.92], [11.88, -4.89], [12.61, -13.52], [4.2, -13.52]], y = 7.98
  const runs = [[0, 2, [0.5, 2.3]], [1, 4, []], [2, 4, []]] as const
  for (const [i, gaps] of runs) {
    const [a, b] = [F.at(...ring[i]!), F.at(...ring[i + 1]!)], l = m.at(a, b), base = i === 2 ? 6 : 0
    lit(m, l, [0], [y], 4, 5)
    m.panel(0, l, base, y, 0, LIME)
    if (!base) foot(m, 0, l, FOOT, 0.7)
    m.back(0.25, l - 0.25, 7.1, y, -0.25, LIME, 0.7)
    m.quad([0, y, 0], [l, y, 0], [l, y, -0.25], [0, y, -0.25], LIME)
    m.weather = null
    for (let k = 0; k <= gaps; k += 1) { const u = Math.max(0.3, Math.min(l - 0.3, (k * l) / gaps)); m.block(u - 0.3, u + 0.3, y, y + (k ? 0.26 : 0.4), -0.28, 0.04, LIME) }
    if (i === 0) hole(m, 0.35, 1.41, 4.35, 6.09)
    if (i === 1) {
      hole(m, 4.1, 5, 4.55, 6.12, LAMPLIT)
      hole(m, 7, 7.8, 4.5, 6.06)
      closer(m, 1, () => { m.panel(1.15, 1.95, 4.92, 5.75, 0.03, VOID); m.disc(1.55, 5.75, 0.4, 0.032, VOID, 0.5, 10) })
    }
  }
  m.weather = null
  m.panel(0, m.at(F.at(4.2, -13.52), F.at(4.2, -10.2)), 6, y, 0, LIME)
  F.slope(m, [[7.95, 7.12, -5], [11.8, 7.12, -5], [12.5, 7.12, -13.4], [7.95, 7.12, -13.4]], CLAY)
  F.slope(m, [[4.2, 7.12, -10.2], [7.95, 7.12, -10.2], [7.95, 7.12, -13.4], [4.2, 7.12, -13.4]], CLAY)
}

/** One floor with a terrace on top, under a skirt of blue glazed tiles. */
function wing(m: Mason): void {
  m.flood = { colour: [1, 0.84, 0.6], from: [0], reach: 5 }
  const [u0, u1, d0, d1] = WING, y = 4.4
  for (const side of SIDES) {
    const l = F.stand(m, side, ...WING)
    lit(m, l, [0], [3.4], 4, 5)
    m.panel(0, l, 0, y, 0, LIME)
    foot(m, 0, l, FOOT, 0.7)
    m.back(0.25, l - 0.25, 3.6, y, -0.25, LIME, 0.7)
    m.quad([0, y, 0], [l, y, 0], [l - 0.25, y, -0.25], [0.25, y, -0.25], LIME)
    m.weather = null
    m.quad([-0.6, 3.42, 0.6], [l + 0.6, 3.42, 0.6], [l, 3.82, 0], [0, 3.82, 0], GLAZED)
    m.quad([-0.6, 3.3, 0.6], [0, 3.3, 0], [l, 3.3, 0], [l + 0.6, 3.3, 0.6], WOOD, 0.4, 0.6)
    m.quad([-0.6, 3.3, 0.6], [l + 0.6, 3.3, 0.6], [l + 0.6, 3.42, 0.6], [-0.6, 3.42, 0.6], WOOD)
    const n = Math.round(l / 2.6)
    for (let i = 0; i <= n; i += 1) { const u = Math.max(0.32, Math.min(l - 0.32, (i * l) / n)); m.block(u - 0.3, u + 0.3, y, 4.85, -0.4, 0.05, LIME) }
    closer(m, 1, () => { for (let i = 0; i < n; i += 1) { const [a, b] = [(i * l) / n + 0.42, ((i + 1) * l) / n - 0.42]; m.panel(a, b, y, 5.15, -0.12, SHUT, 0.5, 0.9); m.back(a, b, y, 5.15, -0.14, SHUT) } })
    if (side === 'front' || side === 'left') for (let i = 0; i < 2; i += 1) hole(m, (l * (i + 0.5)) / 2 - 0.6, (l * (i + 0.5)) / 2 + 0.6, 0.9, 2.6, i ? LAMPLIT : VOID)
  }
  F.slope(m, [[u0, 3.62, d0], [u1, 3.62, d0], [u1, 3.62, d1], [u0, 3.62, d1]], CLAY)
  // The passage to the chapel, and the two galleries that cross the garden to the long wing.
  for (const [ring, h, roof] of [
    [[[-1093.4, 401.6], [-1091.4, 401.6], [-1092.2, 411.6], [-1094.2, 411.6]], 4.2, LIME],
    [[[-1105.6, 421.6], [-1104.5, 422.7], [-1096.3, 414.3], [-1097.4, 413.2]], 3.3, CLAY],
    [[[-1100.6, 423.6], [-1099.5, 424.7], [-1093.6, 418.4], [-1094.7, 417.3]], 3.3, CLAY],
  ] as const) flat(m, ring, 0, h, LIME, roof, 0.3)
}

/** The chapel: one slope that falls to the lane, its south end turned down, and the belfry at its west corner. */
function chapel(m: Mason): void {
  const K = new Frame([-1086.7, 412.2], [-1094.1, 411.9]), W = 7.4, high = 6.8, fall = 0.26, S = -13.2, cut = 5.45
  const at = (u: number, d: number): number => Math.min(high - fall * (W - u), 6.66 + 0.29 * (d + 6))
  m.flood = { colour: [1, 0.86, 0.64], from: [0], reach: 6 }
  let l = K.stand(m, 'front', 0, W, S, 0)
  lit(m, l, [0], [cut], 4, 5)
  m.panel(0, l, 0, cut, 0, LIME)
  foot(m, 0, l, FOOT, 0.7)
  m.panel(2.6, 5, 2.2, 5.1, 0.05, GILT)
  m.panel(2.72, 4.88, 2.32, 4.98, 0.07, OCHRE)
  m.quad([0, cut, 0], [l, cut, 0], [l, cut, -0.3], [0, cut, -0.3], LIME)
  l = K.stand(m, 'back', 0, W, S, 0)
  lit(m, l, [0], [4], 4, 5)
  curtain(m, [[0, at(W, S)], [W, at(0, S)]], 0, 0, LIME)
  foot(m, 0, l, FOOT, 0.7)
  l = K.stand(m, 'left', 0, W, S, 0)
  lit(m, l, [0], [4.4], 4, 5)
  m.panel(0, l - 0.3, 0, at(0, -0.3), 0, LIME)
  m.panel(l - 0.3, l, 0, cut, 0, LIME)
  foot(m, 0, l, FOOT, 0.7)
  for (let i = 0; i < 4; i += 1) hole(m, 2 + i * 2.9 - 0.35, 2 + i * 2.9 + 0.35, 2.4, 4, LAMPLIT)
  l = K.stand(m, 'right', 0, W, S, 0)
  lit(m, l, [0], [5], 4, 5)
  curtain(m, [[0, high], [6, at(W, -6)], [l, at(W, S)]], 0, 0, LIME)
  foot(m, 0, l, FOOT, 0.7)
  K.stand(m, 'front', 0, W, S, -0.3)
  curtain(m, [[2, at(2, -0.3)], [W, high]], cut - 0.5, 0, LIME)
  m.weather = null
  const o = 0.3
  K.slope(m, [[-o, at(0, 0) - fall * o + 0.05, -9.2], [-o, at(0, 0) - fall * o + 0.05, -0.32], [W, high + 0.05, -0.32], [W, high + 0.05, -6]], TILE)
  K.slope(m, [[-o, at(0, 0) - fall * o + 0.05, -9.2], [3.6, at(3.6, -9.2) + 0.05, -9.2], [W, high + 0.05, -6], [W, high + 0.05, -6]], TILE)
  K.slope(m, [[-o, at(0, S) + 0.05, S - o], [W + 0.1, at(W, S) + 0.05, S - o], [W + 0.1, high + 0.02, -6], [3.6, at(3.6, -9.2) + 0.05, -9.2]], TILE)
  K.slope(m, [[-o, at(0, S) + 0.05, S - o], [-o, at(0, S) + 0.05, S - o], [3.6, at(3.6, -9.2) + 0.05, -9.2], [-o, at(0, 0) - fall * o + 0.05, -9.2]], TILE)
  closer(m, 1, () => K.comb(m, [W, high + 0.05, -6], [3.6, at(3.6, -9.2) + 0.05, -9.2], TILE))
  belfry(m, K)
}

/** Concrete, with a cross cut right through whose foot opens into the place of the big bell. */
function belfry(m: Mason, K: Frame): void {
  const [u0, u1, d0, d1] = [4.75, 6.95, 0.25, 2.55] as const, top = 10.5, w = u1 - u0, thick = 0.5
  m.flood = { colour: [0.92, 0.82, 0.66], from: [0, 7.6], reach: 5 }
  // Its hole, as half widths from the bottom up.
  const steps = [[7.6, 8.45, 0.92], [8.45, 8.73, 0.27], [8.73, 9.04, 0.27], [9.04, 9.53, 0.75], [9.53, 10.16, 0.27]] as const
  for (const side of SIDES) {
    const l = K.stand(m, side, u0, u1, d0, d1)
    lit(m, l, [0], [7.6], 3, 5)
    if (side === 'left' || side === 'right') { m.panel(0, l, 0, top, 0, CONCRETE); foot(m, 0, l, BAND, 0.7); m.weather = null; continue }
    m.panel(0, l, 0, 7.6, 0, CONCRETE)
    foot(m, 0, l, BAND, 0.7)
    m.weather = null
    m.panel(0, l, 10.16, top, 0, CONCRETE)
    for (const [y0, y1, h] of steps) for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [0, w / 2 - h] : [w / 2 + h, w]
      m.panel(a, b, y0, y1, 0, CONCRETE)
      const x = w / 2 + s * h
      if (s < 0) m.quad([x, y0, 0], [x, y0, -thick], [x, y1, -thick], [x, y1, 0], CONCRETE, 0.5, 0.6)
      else m.quad([x, y0, -thick], [x, y0, 0], [x, y1, 0], [x, y1, -thick], CONCRETE, 0.5, 0.6)
    }
    m.panel(w / 2 - 0.92, w / 2 + 0.92, 7.55, 7.6, -0.01, CONCRETE)
    if (side === 'front') spandrels(m, w / 2, 1.84, 8.45, 0.25, 0, thick, CONCRETE, 6)
  }
  K.stand(m, 'front', u0, u1, d0, d1)
  const mid = (d0 - d1) / 2
  m.quad([0.1, 7.61, 0], [w - 0.1, 7.61, 0], [w - 0.1, 7.61, d0 - d1], [0.1, 7.61, d0 - d1], CONCRETE)
  for (const [x, y, r] of [[w / 2 + 0.25, 7.75, 0.42], [w / 2, 9.2, 0.24]] as const) m.turned(x, mid, y, [[r, 0], [r * 0.8, r * 0.35], [r * 0.6, r * 1.3], [0, r * 1.8]], BRONZE, 8)
  m.box(w / 2 - 0.9, w / 2 + 0.9, 8.5, 8.6, mid - 0.05, mid + 0.05, WOOD)
  K.slope(m, [[u0, top, d0], [u1, top, d0], [u1, top, d1], [u0, top, d1]], CONCRETE)
}

/** The long wing: three heights that go up away from the garden, each with its grey band. */
function modern(m: Mason): void {
  const G = new Frame([-1105.5, 428.2], [-1092.8, 440.6]), D0 = -5.9, D1 = 1
  for (const [a, b, y0, y] of [[-18, -14, 0, 4.4], [-14, -6, 0, 7.7], [-6, 20.5, 0, 10.6], [3.5, 6.6, 10, 12.7]] as const) {
    const cabin = y0 > 0, [d0, d1] = cabin ? [-8.6, -5.7] : [D0, D1]
    for (const side of SIDES) {
      const l = G.stand(m, side, a, b, d0, d1), base = cabin && side !== 'back' && side !== 'right' && side !== 'left' ? y0 : 0
      m.flood = { colour: [0.9, 0.78, 0.6], from: [0], reach: 6 }
      lit(m, l, [0], [y], 5, 5)
      m.panel(0, l, base, y, 0, PANEL)
      if (!base) foot(m, 0, l, BAND, 0.7)
      m.back(0.25, l - 0.25, y - 0.5, y, -0.25, PANEL, 0.7)
      m.quad([0, y, 0], [l, y, 0], [l - 0.25, y, -0.25], [0.25, y, -0.25], PANEL)
      if (cabin) continue
      closer(m, 1, () => m.panel(0, l, y - 1.75, y - 1, 0.03, BAND))
      const floors = Math.round((y - 1.2) / 3.1), n = side === 'front' || side === 'back' ? Math.max(1, Math.round((b - a) / 2.65)) : 0
      // Flush with the wall, as they are: there are too many of them for a frame each.
      closer(m, 1, () => {
        for (let f = 0; f < floors; f += 1) for (let i = 0; i < n; i += 1) {
          const u = (l * (i + 0.5)) / n, y1 = 1.1 + f * 3.1
          m.panel(u - 0.42, u + 0.42, y1, y1 + 1.45, 0.03, m.random() < 0.25 ? LAMPLIT : VOID)
          closer(m, 2, () => m.box(u - 0.5, u + 0.5, y1 - 0.08, y1, 0, 0.1, BAND))
        }
      })
    }
    m.weather = null
    G.slope(m, [[a, y - 0.45, d0], [b, y - 0.45, d0], [b, y - 0.45, d1], [a, y - 0.45, d1]], ROOF)
  }
}

export function capuchinas(m: Mason): void {
  villa(m)
  wing(m)
  chapel(m)
  modern(m)
  WORLD.stand(m, 'front', 0, 1, 0, 0)
}
