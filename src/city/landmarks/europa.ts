/**
 * The Plaza de Europa: a floor of pale stone a man's chest over its streets, on
 * top of a car park. Long steps bring it down to the west, three high benches of
 * granite to the south, under a pergola of slats, and two ramps to the north.
 * Its outline is the aerial photograph's; its heights, of the pictures of the street.
 */
import { hedge } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, Frame } from './santoDomingoKit'

const FLOOR = paint(0xb7b2a6, 'ashlar'), SHADE = paint(0xa9a498, 'ashlar'), STEP = paint(0xa8987a, 'ashlar'), GRANITE = paint(0x55524e, 'plaster'), TREAD = paint(0x9c9a94, 'ashlar'), CONCRETE = paint(0x8f8b84, 'plaster')
const SLATS = paint(0xc4bfb4, 'plaster'), STEEL = paint(0x2c2a2a, 'metal'), POT = paint(0x6e2a62, 'plaster'), RAILING = paint(0x7f8489, 'metal')

/** People cross it all day: told steeper than it is, it keeps less snow, and the two tones of its falls show. */
const SWEPT = 0.7
const f = new Frame([129.5, -190], [163.5, -202.4])
/** Its height, how far it goes to the east and to the north, and where both ramps reach it. */
const TOP = 1.4, LONG = 41.5, DEEP = -29, NORTH = -32, LANDING = [14.8, 18.6] as const

/** What stops whoever walks: the floor with its steps and ramps. */
export const EUROPA: readonly Point[] = ([[-4.1, 2.1], [LONG, 2.1], [LONG, DEEP], [36, NORTH], [-3.2, NORTH], [-4.1, -26]] as const).map(([u, d]) => f.at(u, d))

export function europa(m: Mason): void {
  m.weather = null
  m.flood = { colour: [0.5, 0.42, 0.3], from: [0, TOP], reach: 3.4 }
  // The falls of its paving, that from the air look like the four sides of a tent.
  const [a, b, c, d, peak] = [[0, 0], [LONG, 0], [LONG, DEEP], [0, DEEP], [17.8, -22.4]] as const
  for (const [p, q, stone] of [[a, b, SHADE], [b, c, FLOOR], [c, d, SHADE], [d, a, FLOOR]] as const) f.slope(m, [[p[0], TOP, p[1]], [q[0], TOP, q[1]], [peak[0], TOP + 0.12, peak[1]], [peak[0], TOP + 0.12, peak[1]]], stone, 0.5, SWEPT)
  // --- West: eight steps from end to end ---
  f.slope(m, [[-4.1, -0.02, -26], [0, TOP - 0.2, -26], [0, TOP - 0.2, 0], [-4.1, -0.02, 0]], STEP)
  const n = 8, rise = TOP / n, going = 4.1 / n
  closer(m, 1, () => { for (let k = 0; k < n; k += 1) { const u = -4.1 + k * going, y = (k + 1) * rise, l = f.stand(m, 'left', u, 0, -26, 0); m.panel(0, l, y - rise, y, 0, STEP, 0.5, 0.75); f.slope(m, [[u, y, -26], [u + going, y, -26], [u + going, y, 0], [u, y, 0]], STEP) } })
  f.stand(m, 'front', -4.1, 0, -26, 0)
  m.quad([0, 0, 0], [4.1, 0, 0], [4.1, TOP, 0], [4.1, TOP, 0], CONCRETE)
  closer(m, 2, () => { for (const o of [-8.6, -17.4]) for (const s of [0, 1]) { f.stand(m, 'front', -4.1, 0, o - 0.05, o + 0.05); const x = s * 4; m.box(x, x + 0.05, s * TOP, s * TOP + 0.95, -0.05, 0, RAILING); if (s) m.quad([0, 0.9, 0], [4.05, TOP + 0.9, 0], [4.05, TOP + 0.96, 0], [0, 0.96, 0], RAILING) } })
  // --- South: the benches ---
  for (let k = 0; k < 3; k += 1) {
    const y = TOP * (1 - k / 3), out = k * 1.05
    f.stand(m, 'front', 0, LONG, DEEP, out)
    m.panel(0, LONG, y - TOP / 3, y, 0, GRANITE)
    if (k) f.slope(m, [[0, y, out - 1.05], [LONG, y, out - 1.05], [LONG, y, out], [0, y, out]], TREAD)
  }
  f.stand(m, 'left', 0, LONG, DEEP, -26)
  m.panel(0, -26 - DEEP, 0, TOP, 0, CONCRETE)
  // --- East and north: walls of concrete, and the ramps against the second ---
  f.stand(m, 'right', 0, LONG, DEEP, 2.1)
  m.panel(0, 2.1 - DEEP, 0, TOP, 0, CONCRETE)
  f.stand(m, 'back', 0, LONG, DEEP, 0)
  m.panel(0, LONG, 0, TOP, 0, CONCRETE)
  for (const [low, high] of [[-3.2, LANDING[0]], [37, LANDING[1]]] as const) f.slope(m, [[low, 0.02, NORTH], [high, TOP, NORTH], [high, TOP, DEEP], [low, 0.02, DEEP]], FLOOR)
  f.slope(m, [[LANDING[0], TOP, NORTH], [LANDING[1], TOP, NORTH], [LANDING[1], TOP, DEEP], [LANDING[0], TOP, DEEP]], SHADE)
  f.stand(m, 'back', -3.2, 37, NORTH, DEEP)
  const at = (u: number): number => 37 - u
  m.quad([at(LANDING[1]), 0, 0], [at(LANDING[0]), 0, 0], [at(LANDING[0]), TOP + 0.25, 0], [at(LANDING[1]), TOP + 0.25, 0], CONCRETE)
  m.quad([at(LANDING[0]), 0, 0], [at(-3.2), 0, 0], [at(-3.2), 0.27, 0], [at(LANDING[0]), TOP + 0.25, 0], CONCRETE)
  m.quad([0, 0, 0], [at(LANDING[1]), 0, 0], [at(LANDING[1]), TOP + 0.25, 0], [0, 0.27, 0], CONCRETE)
  closer(m, 1, () => { for (const [u0, u1, y0, y1] of [[0, at(LANDING[1]), 0, TOP], [at(LANDING[1]), at(LANDING[0]), TOP, TOP], [at(LANDING[0]), 40.2, TOP, 0]] as const) for (const h of [0.55, 1.05]) m.quad([u0, y0 + 0.25 + h, 0], [u1, y1 + 0.25 + h, 0], [u1, y1 + 0.31 + h, 0], [u0, y0 + 0.31 + h, 0], RAILING) })
  pergola(m)
  green(m)
}

/** Five bays of white slats on posts of dark steel. */
function pergola(m: Mason): void {
  const [u0, u1, d0, d1] = [4.8, 34, -4, 1.9], y = TOP + 3.3
  f.block(m, u0, u1, d0, d1, y, y + 0.28, SLATS)
  for (const h of [y, y + 0.28]) f.slope(m, [[u0, h, d0], [u1, h, d0], [u1, h, d1], [u0, h, d1]], SLATS)
  closer(m, 1, () => {
    for (let k = 0; k <= 5; k += 1) {
      const u = u0 + 0.15 + (k * (u1 - u0 - 0.3)) / 5
      f.block(m, u - 0.1, u + 0.1, d0 + 0.2, d1 - 0.2, y - 0.2, y, STEEL)
      for (const d of [d0 + 0.3, d1 - 1.75]) f.block(m, u - 0.1, u + 0.1, d - 0.1, d + 0.1, TOP, y - 0.2, STEEL)
    }
  })
  // Between slat and slat, seen from over them.
  closer(m, 2, () => { for (let d = d0 + 0.4; d < d1; d += 0.42) f.slope(m, [[u0 + 0.1, y + 0.32, d], [u1 - 0.1, y + 0.32, d], [u1 - 0.1, y + 0.32, d + 0.09], [u0 + 0.1, y + 0.32, d + 0.09]], STEEL) })
}

/** The bed between ramp and square, the one at the end of the benches, and the purple boxes that stand on them. The trees are in `trees.ts`. */
function green(m: Mason): void {
  for (const [u0, u1, d0, d1, h] of [[3.4, 14.4, -28.9, -27.6, TOP + 0.95], [18.8, 36.5, -28.9, -27.2, TOP + 0.8], [0.9, 4.2, -4.6, -0.4, TOP + 0.8]] as const) hedge(m, f, u0, u1, d0, d1, h)
  closer(m, 1, () => {
    for (const [i, u] of [6.2, 10.6, 15.5, 20.8, 25.6, 30.4, 35.8].entries()) {
      const [y, o] = i % 2 ? [TOP / 3, 1.55] : [(TOP * 2) / 3, 0.52]
      f.block(m, u - 0.6, u + 0.6, o - 0.48, o + 0.48, y, y + 0.95, POT)
      f.slope(m, [[u - 0.6, y + 0.9, o - 0.48], [u + 0.6, y + 0.9, o - 0.48], [u + 0.6, y + 0.9, o + 0.48], [u - 0.6, y + 0.9, o + 0.48]], GRANITE)
      hedge(m, f, u - 0.42, u + 0.42, o - 0.35, o + 0.35, y + 1.75)
    }
  })
}
