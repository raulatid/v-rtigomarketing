/**
 * Santa Clara behind its front: a long blind wall of brick on the avenue with its
 * buttresses, and over the crossing a low dome of blue tile. Heights, undone from the
 * perspective of two photographs of the avenue, with the front's own for scale: within
 * a hand on the wall, half a metre on the dome.
 */
import { LAMPLIT, lit, pierced, spandrels } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { BRICK, DEEP, EAVE, IRONWORK, TILE, VOID, W } from './santaClaraFront'
import { closer, type Four, type Frame, type Local } from './santoDomingoKit'

const PIER = paint(0xc8bba4, 'ashlar'), WHITE = paint(0xd6cbb8, 'plaster'), BLUE = paint(0x4a6488, 'tile'), RIB = paint(0x7f93ad, 'tile')
const EAVES = 9.3, RIDGE = 12.3, NORTH = -31.2
/** Of the transept: from the south, along the wall of the avenue, and its ridge. */
const ARM = [8.2, 18.4] as const, COMB = 11.7, SHOULDER = 9.7
const CUPOLA: Point = [7.5, -DEEP - (ARM[0] + ARM[1]) / 2], R = 4.65

export function church(m: Mason, f: Frame): void {
  m.flood = { colour: [0.95, 0.7, 0.44], from: [0, 13], reach: 5.5 }
  avenue(m, f)
  // Towards the convent only its top shows, over the terrace.
  const l = f.stand(m, 'left', 0, W, NORTH, -DEEP)
  lit(m, l, [7], [EAVES], 6, 5)
  pierced(m, 0, l, 6.5, EAVES, 0, BRICK, [3, 7.5, 18.5].map((u) => ({ u, w: 1.2 })), [{ y0: 7.8, y1: 8.8 }], 0.3, () => VOID)
  f.stand(m, 'back', 0, W, NORTH, -DEEP)
  m.panel(0, W, 6.5, EAVES, 0, BRICK)
  m.quad([0, EAVES, 0], [W, EAVES, 0], [W / 2, RIDGE - 0.04, 0], [W / 2, RIDGE - 0.04, 0], BRICK)
  m.weather = null
  f.gabledAcross(m, 0, W, NORTH - 0.3, -DEEP, EAVES, RIDGE, TILE, 0.55)
  closer(m, 1, () => f.comb(m, [W / 2, RIDGE, NORTH - 0.3], [W / 2, RIDGE, -DEEP], TILE))
  // The arms of the crossing, a step over the nave.
  const [a, b] = [-DEEP - ARM[1], -DEEP - ARM[0]]
  f.gabled(m, -0.4, W + 0.4, a, b, SHOULDER, COMB, TILE, 0.4)
  closer(m, 1, () => f.comb(m, [-0.4, COMB, (a + b) / 2], [W + 0.4, COMB, (a + b) / 2], TILE))
  dome(m, f)
}

function avenue(m: Mason, f: Frame): void {
  const l = f.stand(m, 'right', 0, W, NORTH, -DEEP), c = (ARM[0] + ARM[1]) / 2, half = (ARM[1] - ARM[0]) / 2
  lit(m, l, [0], [EAVES - 0.2, 7.6], 4.6, 2.5, 1.1)
  const small = [1.75, 6.75].map((u) => ({ u, w: 1.15 })), slope = (u: number): number => COMB - 0.05 - ((COMB - SHOULDER) * Math.abs(u - c)) / half, near = 1.15
  pierced(m, 0, ARM[0], 0, EAVES, 0, BRICK, small, [{ y0: 6.45, y1: 7.85 }], 0.32, () => VOID)
  // The window of the arm goes up into its gable.
  pierced(m, c - near, c + near, 0, 10.4, 0, BRICK, [{ u: c, w: 1.6 }], [{ y0: 7.7, y1: 10 }], 0.32, () => VOID)
  for (const s of [-1, 1]) { m.panel(s < 0 ? ARM[0] : c + near, s < 0 ? c - near : ARM[1], 0, SHOULDER, 0, BRICK); const [o, i] = [c + s * half, c + s * near]; if (s < 0) m.quad([o, SHOULDER, 0], [i, SHOULDER, 0], [i, slope(i), 0], [i, slope(i), 0], BRICK); else m.quad([i, SHOULDER, 0], [o, SHOULDER, 0], [i, slope(i), 0], [i, slope(i), 0], BRICK) }
  for (const [p, q] of [[c - near, c], [c, c + near]] as const) m.quad([p, 10.4, 0], [q, 10.4, 0], [q, slope(q), 0], [p, slope(p), 0], BRICK)
  m.panel(ARM[1], l, 0, EAVES, 0, BRICK)
  m.box(0, l, 0, 0.75, 0, 0.07, PIER)
  for (const [u0, u1] of [[0, ARM[0]], [ARM[1], l]] as const) m.mould(u0, u1, EAVES - 0.35, [[0, 0], [0.12, 0.08], [0.18, 0.2], [0.45, 0.3], [0.45, 0.38], [0, 0.38]], EAVE, 0, 3)
  closer(m, 1, () => {
    for (const { u } of small) m.surround({ u, y0: 6.45, y1: 7.85, w: 1.15 }, 0.16, 0, 0.05, WHITE)
    m.surround({ u: c, y0: 7.7, y1: 10, w: 1.6 }, 0.16, 0, 0.05, WHITE)
    m.box(c - 1.2, c + 1.2, 10.3, 10.45, 0, 0.42, EAVE)
    for (const s of [-1, 1]) { const at = (t: number): Point => [c + s * half * t, COMB - (COMB - SHOULDER) * t]; const [p, q] = s < 0 ? [at(1), at(0)] : [at(0), at(1)]; m.quad([p[0], p[1] - 0.22, 0.2], [q[0], q[1] - 0.22, 0.2], [q[0], q[1] + 0.04, 0.3], [p[0], p[1] + 0.04, 0.3], EAVE) }
  })
  closer(m, 2, () => {
    for (const u of [...small.map((o) => o.u), c]) for (let k = -2; k <= 2; k += 1) m.box(u + k * 0.27 - 0.02, u + k * 0.27 + 0.02, u === c ? 7.7 : 6.45, u === c ? 10 : 7.85, -0.12, -0.07, IRONWORK)
  })
  // Buttresses of stone in deep courses, each under its own little roof.
  for (const u of [4.15, 9.4, 18.1]) {
    const w = 0.6, out = 1.05, top = 7.8
    m.box(u - w, u + w, 0, top, 0, out, PIER)
    m.box(u - w - 0.1, u + w + 0.1, top, top + 0.14, 0, out + 0.12, EAVE)
    m.quad([u - w - 0.12, top + 0.14, out + 0.16], [u + w + 0.12, top + 0.14, out + 0.16], [u + w * 0.5, top + 0.72, 0], [u - w * 0.5, top + 0.72, 0], TILE)
    for (const s of [-1, 1]) { const o = u + s * (w + 0.12), i = u + s * w * 0.5; if (s < 0) m.quad([o, top + 0.14, 0], [o, top + 0.14, out + 0.16], [i, top + 0.72, 0], [i, top + 0.72, 0], TILE); else m.quad([o, top + 0.14, out + 0.16], [o, top + 0.14, 0], [i, top + 0.72, 0], [i, top + 0.72, 0], TILE) }
  }
}

const corner = (r: number, k: number): Point => { const a = ((k + 0.5) * Math.PI) / 4, q = r / Math.cos(Math.PI / 8); return [CUPOLA[0] + Math.sin(a) * q, CUPOLA[1] + Math.cos(a) * q] }

function dome(m: Mason, f: Frame): void {
  const foot = 11, spring = 13.2, top = 16.5
  // The crossing comes out over the roofs as a square of brick, and its four corners have a low tiled cap of their own: any
  // steeper and it would bury the windows of the four slanting sides.
  const s = R + 0.05, [cu, cd] = CUPOLA
  m.weather = null
  f.block(m, cu - s, cu + s, cd - s, cd + s, EAVES, 11.2, BRICK)
  f.hipped(m, cu - s, cu + s, cd - s, cd + s, 11.25, 12, TILE, 0.3)
  for (let k = 0; k < 8; k += 1) {
    const l = m.at(f.at(...corner(R, k - 1)), f.at(...corner(R, k))), c = l / 2
    lit(m, l, [11.4], [spring - 0.4], 2.3, 5, 0.8)
    // A low drum: panels of brick between white piers, a flat-headed window in each.
    pierced(m, 0, l, foot, spring - 0.25, 0, BRICK, [{ u: c, w: 1.6 }], [{ y0: 11.5, y1: 12.45 }], 0.4, () => (k % 3 ? VOID : LAMPLIT))
    spandrels(m, c, 1.6, 12.45, 0.32, 0, 0.4, BRICK, 6)
    m.box(0, 0.34, foot, spring - 0.3, 0, 0.07, WHITE)
    m.box(l - 0.34, l, foot, spring - 0.3, 0, 0.07, WHITE)
    m.box(0, l, spring - 0.5, spring - 0.2, 0, 0.08, WHITE)
    closer(m, 1, () => { m.box(0.34, l - 0.34, 11.25, 11.4, 0, 0.07, WHITE); m.arch(c, 12.13, 0.8, 0.32, 0.16, 0, 0.05, WHITE, 6) })
    m.mould(-0.2, l + 0.2, spring - 0.22, [[0, 0], [0.2, 0.08], [0.5, 0.2], [0.5, 0.28], [0, 0.28]], EAVE, 0, 2)
  }
  m.weather = null
  m.flood = { colour: [0.95, 0.72, 0.46], from: [spring - 1], reach: 7 }
  const reach = R + 0.55, across = (t: number): number => reach * (0.13 + 0.87 * Math.cos(t * 1.5)), height = (t: number): number => spring + 0.06 + (top - spring) * Math.sin(t * 1.5)
  for (let k = 0; k < 8; k += 1) for (let j = 0; j < 5; j += 1) {
    const t0 = j / 5, t1 = (j + 1) / 5, [a, b, c, d] = [corner(across(t0), k - 1), corner(across(t0), k), corner(across(t1), k), corner(across(t1), k - 1)]
    f.slope(m, [[a[0], height(t0), a[1]], [b[0], height(t0), b[1]], [c[0], height(t1), c[1]], [d[0], height(t1), d[1]]] satisfies Four, BLUE, 0.5, 0.56)
    // A row of round tiles down every edge.
    const e: Local = [b[0], height(t0), b[1]], h: Local = [c[0], height(t1), c[1]], n = ((k + 0.5) * Math.PI) / 4, x = Math.cos(n) * 0.15, z = -Math.sin(n) * 0.15
    closer(m, 1, () => f.slope(m, [[e[0] - x, e[1] + 0.11, e[2] - z], [e[0] + x, e[1] + 0.11, e[2] + z], [h[0] + x, h[1] + 0.11, h[2] + z], [h[0] - x, h[1] + 0.11, h[2] - z]] satisfies Four, RIB, 0.5, 0.56))
  }
  m.at(f.at(...CUPOLA), f.at(CUPOLA[0] + 1, CUPOLA[1]))
  // Not a lantern but a needle: a collar, a cone of glazed tile, a stem with its ball, and the vane.
  m.turned(0, 0, top - 0.15, [[0.92, 0], [0.92, 0.7], [0.66, 0.85], [0.34, 1.3], [0.2, 2.1], [0.14, 2.9], [0.3, 3.1], [0.36, 3.4], [0.22, 3.7], [0.05, 3.85], [0.03, 5.6], [0, 5.62]], RIB, 8)
  m.box(-0.42, 0.42, top + 4.55, top + 4.61, -0.02, 0.02, IRONWORK)
  m.box(-0.5, -0.1, top + 5, top + 5.22, -0.015, 0.015, IRONWORK)
}
