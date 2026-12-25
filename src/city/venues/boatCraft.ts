/**
 * The boat: five metres of a launch such as those that take people about the Segura at the fair, blue outside and white within, with a
 * varnished deck before one, a wheel to steer it and a lantern at its prow; and at Christmas a string of small lamps along its sides.
 * In its own metres: x ahead, y up from the water, z to the right.
 */
import { seeded } from '../shape'
import type { Turns } from '../turns'
import { type Clay, unit, type Vec3 } from './belfryClay'
import { beam, HULL, sheer } from './boatPlan'
import { MADE, SNOWED, SOLID_WOOD } from './craftShader'

const { PI, sin, cos, abs, min, max, hypot, round } = Math
const { half: LONG } = HULL
/** What moves of it. */
export const PART = { still: 0, wheel: 1, lever: 2, card: 3 } as const
/** The middle of its wheel and which way it faces: to whoever sits behind it. The lever, and the bowl of the compass. */
export const WHEEL_AT: Vec3 = [0.335, 0.915, 0], WHEEL_LEAN = 0.42, WHEEL_WIDE = 0.235
export const LEVER_AT: Vec3 = [0.43, 0.9, 0.225], COMPASS_AT: Vec3 = [0.545, 0.985, 0]
/** Where the lantern burns. */
export const LANTERN: Vec3 = [2.36, 1.09, 0]

const keel = (x: number): number => { const fore = max(0, (x / LONG - 0.35) / 0.65); return -0.3 + 0.5 * fore ** 3.2 }
/** A point of its skin: `v` from the keel to the rail, `s` the side, `off` metres off it. */
const skin = (x: number, v: number, s: number, off = 0): Vec3 => {
  const wide = beam(x), low = keel(x), top = sheer(x), at = v ** 1.12, y = low + (top - low) * at, w = wide * (0.16 * v + 0.84 * (1 - (1 - v) ** 2.6) ** 0.72)
  return [x, y, s * max(0.012, w + off)]
}
const FLOOR = 0.09, DECK = 1.12

export function* layBoat(clay: Clay, festive: boolean): Turns<void> {
  const random = seeded(1851)
  const as = (made: number, tone: Vec3, open = 1, what: number = PART.still): void => { clay.who = made; clay.tone = tone; clay.open = open; clay.what = what }
  /** A moulding along a path: `profile` in metres to the right of the way and up. */
  const sweep = (path: readonly Vec3[], profile: readonly (readonly [number, number])[], upright: Vec3 = [0, 1, 0]): void => {
    let far = 0
    const runs = path.map((p, j) => (far += j ? hypot(...p.map((c, k) => c - path[j - 1]![k]!)) : 0))
    clay.net(profile.length - 1, path.length - 1, (i, j) => {
      const a = path[max(0, j - 1)]!, b = path[min(path.length - 1, j + 1)]!, way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), side = unit([way[1] * upright[2] - way[2] * upright[1], way[2] * upright[0] - way[0] * upright[2], way[0] * upright[1] - way[1] * upright[0]])
      const up: Vec3 = [side[1] * way[2] - side[2] * way[1], side[2] * way[0] - side[0] * way[2], side[0] * way[1] - side[1] * way[0]], [s, u] = profile[i]!, p = path[j]!
      return { p: [p[0] + side[0] * s + up[0] * u, p[1] + side[1] * s + up[1] * u, p[2] + side[2] * s + up[2] * u], u: (i / (profile.length - 1)) * 0.06, v: runs[j]! }
    })
  }
  const round_ = (r: number, sides = 8, flat = 1): (readonly [number, number])[] => Array.from({ length: sides + 1 }, (_, i) => { const a = (-i / sides) * PI * 2; return [cos(a) * r, sin(a) * r * flat] as const })
  const cord = (path: readonly Vec3[], r: number, sides = 7): void => sweep(path, round_(r, sides))
  const stations = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

  // --- Outside: planks that lap over one another, blue, with a white one under the rail -----------------------------------
  const long = stations(-LONG, LONG - 0.03, 40), STRAKES = 7
  for (const s of [-1, 1]) {
    for (let k = 0; k < STRAKES; k += 1) {
      const white = k === STRAKES - 1
      as(MADE.paint, white ? [0.70, 0.70, 0.66] : k < 2 ? [0.20, 0.035, 0.030] : [0.035, 0.125, 0.30])
      clay.net(3, long.length - 1, (i, j) => { const v = (k + [0, 0.02, 0.6, 1.06][i]!) / STRAKES, x = long[j]!; return { p: skin(x, min(1, v), s, 0.004 + [0.004, 0.015, 0.012, 0.002][i]!), u: v * 0.9, v: x, open: 0.55 + 0.45 * v } }, s < 0)
      yield
    }
  }
  as(MADE.paint, [0.035, 0.125, 0.30])
  clay.net(8, 6, (i, j) => { const p = skin(-LONG, 0.05 + (j / 6) * 0.95, 1), z = (i / 4 - 1) * p[2]; return { p: [-LONG - 0.05 * (1 - (z / 0.75) ** 2), p[1], z], u: z, v: p[1] } }, true)
  yield

  // --- Within: white, with its frames; boards on the floor ------------------------------------------------------------------
  as(MADE.paint, [0.60, 0.585, 0.53])
  for (const s of [-1, 1]) {
    clay.net(5, 30, (i, j) => { const x = -LONG + 0.03 + ((DECK + LONG + 0.35) * j) / 30, v = 0.42 + (i / 5) * 0.57; return { p: skin(x, v, s, -0.022), u: v, v: x, open: 0.34 + 0.6 * (i / 5) } }, s > 0)
    yield
  }
  for (let x = -LONG + 0.22; x < DECK; x += 0.34) for (const s of [-1, 1]) {
    as(SOLID_WOOD, [0.40, 0.21, 0.095], 0.7)
    sweep(stations(0.44, 0.985, 6).map((v) => skin(x, v, s, -0.034)), [[-0.019, 0.02], [-0.019, -0.012], [0.019, -0.012], [0.019, 0.02]], [0, 0.3, s])
  }
  yield
  as(MADE.plank, [0.42, 0.29, 0.17], 0.62, SNOWED)
  clay.net(8, 26, (i, j) => { const x = -LONG + 0.06 + ((DECK + LONG + 0.3) * j) / 26, w = min(0.66, skin(x, 0.5, 1)[2] - 0.05), z = (i / 4 - 1) * w; return { p: [x, FLOOR + 0.012 * (z / 0.6) ** 2, z], u: z, v: x, open: 0.42 + 0.3 * (1 - abs(z) / 0.7) - 0.22 * max(0, (x - 0.4) / 0.8) } })
  yield

  // --- The rail, and the rope along it that takes the knocks ---------------------------------------------------------------
  for (const s of [-1, 1]) {
    const line = stations(-LONG + 0.02, LONG - 0.06, 44).map((x): Vec3 => [x, sheer(x) + 0.012, s * (beam(x) - 0.012)])
    as(SOLID_WOOD, [0.46, 0.19, 0.075], 1, SNOWED)
    sweep(line, [[-0.040, -0.016], [-0.040, 0.012], [-0.028, 0.022], [0.028, 0.022], [0.040, 0.012], [0.040, -0.016]])
    as(MADE.brass, [0.8, 0.8, 0.8])
    sweep(line.map(([x, y, z]): Vec3 => [x, y - 0.028, z + s * 0.030]), round_(0.010, 6))
    yield
    as(MADE.rope, [0.56, 0.44, 0.28])
    cord(line.map(([x, y, z], i): Vec3 => [x, y - 0.085 - 0.02 * abs(sin((i * PI) / 6)), z + s * 0.028]), 0.021)
    yield
  }
  // The back closes with a board of the same.
  as(SOLID_WOOD, [0.46, 0.19, 0.075], 1, SNOWED)
  sweep(stations(-1, 1, 12).map((t): Vec3 => [-LONG - 0.04 * (1 - t * t), sheer(-LONG) + 0.02, t * beam(-LONG)]), [[-0.045, -0.02], [-0.045, 0.016], [0.045, 0.016], [0.045, -0.02]])

  // --- The deck before one: strips of cedar on a gentle arch, with its coaming -------------------------------------------------
  const camber = (x: number, z: number): number => sheer(x) + 0.022 + 0.052 * (1 - (z / max(0.05, beam(x))) ** 2)
  as(MADE.varnish, [0.66, 0.30, 0.12], 1, SNOWED)
  clay.net(14, 22, (i, j) => { const back = DECK - 0.02 + 0.10 * (1 - (i / 7 - 1) ** 2), x = back + ((LONG - 0.05 - back) * j) / 22, z = (i / 7 - 1) * max(0.02, beam(x) - 0.028); return { p: [x, camber(x, z), z], u: z + 0.033, v: x, open: 0.86 + 0.14 * (1 - abs(z)) } })
  yield
  as(SOLID_WOOD, [0.36, 0.13, 0.05], 1, SNOWED)
  // Its middle plank, and the coaming that keeps the water out.
  clay.net(3, 14, (i, j) => { const x = DECK + 0.08 + ((LONG - 0.21 - DECK) * j) / 14, z = [-0.062, -0.052, 0.052, 0.062][i]!; return { p: [x, camber(x, 0) + (i % 3 ? 0.014 : 0), z], u: z, v: x } })
  const coaming = stations(-1, 1, 22).map((t): Vec3 => { const z = t * (beam(DECK) - 0.03), x = DECK - 0.02 + 0.10 * (1 - t * t); return [x, camber(x, z), z] })
  sweep(coaming, [[-0.014, -0.10], [-0.014, 0.085], [-0.006, 0.096], [0.006, 0.096], [0.014, 0.085], [0.014, -0.10]])
  yield
  // The dark under it.
  as(MADE.paint, [0.02, 0.018, 0.016], 0.12)
  clay.net(6, 5, (i, j) => { const x = DECK + 0.32, v = 0.45 + (j / 5) * 0.53, [, y, z] = skin(x, v, 1, -0.02); return { p: [x, y, (i / 3 - 1) * z], u: z, v: y } }, true)
  as(SOLID_WOOD, [0.40, 0.21, 0.095], 0.45)
  clay.box(DECK + 0.02, DECK + 0.30, FLOOR + 0.02, FLOOR + 0.30, -0.5, 0.5, 'y')

  // --- At the prow: the stem, a cleat, a fairlead at each side, the line made fast, and the lantern -----------------------------
  as(SOLID_WOOD, [0.46, 0.19, 0.075], 1, SNOWED)
  sweep([[LONG - 0.02, keel(LONG) - 0.1, 0], [LONG + 0.015, 0.42, 0], [LONG + 0.05, sheer(LONG) + 0.06, 0], [LONG + 0.06, sheer(LONG) + 0.13, 0]], [[-0.035, -0.05], [-0.035, 0.03], [0.035, 0.03], [0.035, -0.05]], [-1, 0, 0])
  as(MADE.brass, [1, 1, 1])
  const cleat = (x: number, z: number, y: number, l: number): void => {
    for (const s of [-1, 1]) clay.within([x + s * l * 0.42, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => clay.lathe([[0.020, 0], [0.012, 0.012], [0.011, 0.034]], 10))
    sweep(stations(-1, 1, 10).map((t): Vec3 => [x + t * l, y + 0.040 + 0.012 * t * t, z]), round_(0.0115, 8, 0.8))
  }
  cleat(1.72, 0, camber(1.72, 0) + 0.014, 0.085)
  for (const s of [-1, 1]) { const x = 2.16; clay.within([x, camber(x, s * 0.2), s * 0.21], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => { clay.box(-0.045, 0.045, 0, 0.008, -0.018, 0.018, 'y'); for (const e of [-1, 1]) clay.rod([e * 0.034, 0, 0], [e * 0.018, 0.036, 0], 0.008, 7) }) }
  yield
  as(MADE.rope, [0.62, 0.50, 0.33], 0.95)
  // Coiled flat, as whoever knows leaves it.
  cord(Array.from({ length: 150 }, (_, i): Vec3 => { const a = i * 0.21, r = 0.030 + i * 0.00088, x = 1.42 + cos(a) * r, z = 0.30 + sin(a) * r; return [x, camber(x, z) + 0.012, z] }), 0.0095, 6)
  yield
  cord([[1.42 + 0.155, camber(1.57, 0.27) + 0.012, 0.27], [1.62, camber(1.62, 0.17) + 0.011, 0.17], [1.68, camber(1.68, 0.05) + 0.03, 0.05], [1.70, camber(1.7, 0) + 0.036, -0.02], [1.76, camber(1.76, 0) + 0.036, 0.02], [1.75, camber(1.75, 0) + 0.04, -0.02], [1.69, camber(1.69, 0) + 0.042, 0.02], [1.72, camber(1.72, 0) + 0.046, 0]], 0.0095, 6)
  const [lx, ly] = LANTERN, foot = camber(lx, 0)
  as(MADE.brass, [1, 1, 1])
  clay.within([lx, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => {
    clay.lathe([[0.040, foot - 0.01], [0.038, foot + 0.010], [0.012, foot + 0.022], [0.0105, ly - 0.075], [0.022, ly - 0.068], [0.036, ly - 0.060], [0.038, ly - 0.048], [0.030, ly - 0.046]], 16)
    clay.lathe([[0.032, ly + 0.046], [0.041, ly + 0.050], [0.040, ly + 0.056], [0.024, ly + 0.078], [0.013, ly + 0.083], [0.013, ly + 0.092], [0.006, ly + 0.098], [0, ly + 0.099]], 16)
    for (let i = 0; i < 6; i += 1) { const a = (i * PI) / 3; clay.rod([cos(a) * 0.0345, ly - 0.05, sin(a) * 0.0345], [cos(a) * 0.0345, ly + 0.05, sin(a) * 0.0345], 0.0022, 5) }
    clay.net(10, 6, (i, j) => { const a = (i / 10) * PI, b = (j / 6) * PI * 2; return { p: [cos(a) * 0.030, ly + 0.098 + sin(a) * 0.030 + 0.0022 * cos(b), 0.0022 * sin(b)], u: 0, v: 0 } })
    as(MADE.glass, [1.5, 0.86, 0.36])
    clay.lathe([[0.030, ly - 0.046], [0.0325, ly - 0.02], [0.0325, ly + 0.02], [0.030, ly + 0.046]], 16)
    as(MADE.glow, [1.9, 1.35, 0.72])
    clay.lathe([[0, ly - 0.022], [0.0085, ly - 0.010], [0.0055, ly + 0.008], [0, ly + 0.030]], 8)
  })
  yield

  // --- The desk of whoever steers: mahogany, a compass in its bowl, two dials ----------------------------------------------------
  const wood: Vec3 = [0.40, 0.145, 0.055]
  as(SOLID_WOOD, wood, 0.8)
  const slab = (z0: number, z1: number, outline: readonly (readonly [number, number])[]): void => {
    // Its two sides, and what goes round them.
    for (const [z, s] of [[z0, -1], [z1, 1]] as const) for (let i = 1; i + 1 < outline.length; i += 1) {
      const [a, b, c] = [outline[0]!, outline[i]!, outline[i + 1]!].map(([x, y]): Vec3 => [x, y, z]) as [Vec3, Vec3, Vec3]
      const at = clay.vertex(a, [0, 0, s], a[1], a[0])
      clay.vertex(b, [0, 0, s], b[1], b[0])
      clay.vertex(c, [0, 0, s], c[1], c[0])
      clay.face(at, at + 1, at + 2)
    }
    outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]!; clay.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0]) })
  }
  slab(-0.285, 0.285, [[0.43, FLOOR], [0.70, FLOOR], [0.70, 0.93], [0.665, 0.955], [0.47, 0.955], [0.405, 0.80]])
  // Its door, seen by whoever looks down: a frame, a raised panel in it, a skirting that boots have knocked, two hinges and a knob.
  const lean = unit([-0.025, 0.80 - FLOOR, 0])
  clay.within([0.43, FLOOR, 0], [0, 0, 1], lean, [-lean[1], lean[0], 0], () => {
    const mitred = (half: number, y0: number, y1: number, steps: readonly (readonly [inward: number, out: number, open: number])[]): void => {
      const corners = (i: number): Vec3[] => { const [d, out] = steps[i]!; return [[-half + d, y0 + d, out], [half - d, y0 + d, out], [half - d, y1 - d, out], [-half + d, y1 - d, out]] }
      for (let i = 0; i + 1 < steps.length; i += 1) { const a = corners(i), b = corners(i + 1); clay.open = steps[i]![2]; for (let k = 0; k < 4; k += 1) clay.quad(a[k]!, a[(k + 1) % 4]!, b[(k + 1) % 4]!, b[k]!) }
      const [a, b, c, d] = corners(steps.length - 1)
      clay.open = steps[steps.length - 1]![2]
      clay.quad(a!, b!, c!, d!)
    }
    as(SOLID_WOOD, [0.44, 0.165, 0.062])
    mitred(0.268, 0.082, 0.735, [[0, 0, 0.35], [0, 0.012, 0.8], [0.003, 0.015, 0.95], [0.054, 0.015, 0.85], [0.058, 0.013, 0.6], [0.066, 0.004, 0.42], [0.078, 0.0035, 0.55], [0.112, 0.011, 0.95]])
    as(SOLID_WOOD, [0.30, 0.105, 0.042])
    mitred(0.291, -0.002, 0.066, [[0, 0, 0.5], [0, 0.018, 0.75], [0.006, 0.023, 0.8]])
    as(MADE.brass, [0.9, 0.9, 0.9], 0.8)
    for (const y of [0.17, 0.64]) { clay.rod([-0.272, y - 0.028, 0.013], [-0.272, y + 0.028, 0.013], 0.0052, 8); clay.box(-0.268, -0.236, y - 0.024, y + 0.024, 0.0148, 0.0166, 'z') }
    clay.within([0.241, 0.43, 0.015], [1, 0, 0], [0, 0, 1], [0, -1, 0], () => clay.lathe([[0.016, 0], [0.016, 0.003], [0.007, 0.005], [0.0065, 0.014], [0.013, 0.020], [0.014, 0.027], [0.009, 0.032], [0, 0.033]], 18))
  })
  yield
  as(SOLID_WOOD, [0.50, 0.21, 0.085], 1, SNOWED)
  sweep(stations(-0.31, 0.31, 8).map((z): Vec3 => [0.572, 0.962, z]), [[-0.135, -0.010], [-0.135, 0.004], [-0.126, 0.011], [0.112, 0.011], [0.121, 0.004], [0.121, -0.010]])
  yield
  const [cx, cy, cz] = COMPASS_AT
  clay.within([cx, cy, cz], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => {
    as(MADE.brass, [1, 1, 1])
    clay.lathe([[0.078, -0.014], [0.080, 0.004], [0.072, 0.018], [0.070, 0.040], [0.074, 0.046], [0.070, 0.054], [0.060, 0.055]], 30)
    as(MADE.card, [1, 1, 1], 1, PART.card)
    clay.net(24, 3, (i, j) => { const a = (i / 24) * PI * 2, r = (j / 3) * 0.0585; return { p: [cos(a) * r, 0.040, sin(a) * r], u: (cos(a) * r) / 0.0585, v: (sin(a) * r) / 0.0585 } }, true)
  })
  yield
  // Two dials on its slanted face.
  clay.within([0.4165, 0.872, 0], [0, 0, 1], unit([0.065, 0.155, 0]), unit([-0.155, 0.065, 0]), () => {
    for (const [i, x] of [-0.205, 0.205].entries()) {
      as(MADE.brass, [1, 1, 1])
      clay.net(26, 5, (k, j) => { const a = (k / 26) * PI * 2, [r, d] = ([[0.043, 0], [0.043, 0.008], [0.040, 0.013], [0.036, 0.013], [0.034, 0.008], [0.034, 0.002]] as const)[j]!; return { p: [x + cos(a) * r, sin(a) * r - 0.005, d], u: a, v: r } })
      as(MADE.dial, [i, 0, 0])
      clay.net(24, 2, (k, j) => { const a = (k / 24) * PI * 2, r = (j / 2) * 0.035; return { p: [x + cos(a) * r, sin(a) * r - 0.005, 0.004], u: (cos(a) * r) / 0.035, v: (sin(a) * r) / 0.035 } })
    }
  })
  yield

  // --- The wheel: eight spokes with their handles, turned, on a brass boss --------------------------------------------------------
  // Drawn round its own middle: it turns there, and `boatRide.ts` puts it in its place. `z` looks at whoever steers.
  const rim = WHEEL_WIDE * 0.70, ring = (r: number, profile: readonly (readonly [number, number])[], sides = 48): void => clay.net(sides, profile.length - 1, (i, j) => { const a = (i / sides) * PI * 2, [d, z] = profile[j]!; return { p: [cos(a) * (r + d), sin(a) * (r + d), z], u: d + z, v: a * r } })
  as(SOLID_WOOD, [0.60, 0.25, 0.095], 1, PART.wheel)
  ring(rim, [[-0.021, -0.012], [-0.021, 0.010], [-0.015, 0.016], [0.015, 0.016], [0.021, 0.010], [0.021, -0.012], [0.015, -0.017], [-0.015, -0.017], [-0.021, -0.012]])
  yield
  as(MADE.brass, [1, 1, 1], 1, PART.wheel)
  ring(rim, [[-0.004, 0.0165], [-0.003, 0.0185], [0.003, 0.0185], [0.004, 0.0165]])
  for (let k = 0; k < 8; k += 1) {
    const a = (k * PI) / 4 + PI / 2, c = cos(a), s = sin(a)
    // The king spoke has a ring of brass: with it on top, the rudder is straight.
    as(SOLID_WOOD, [0.60, 0.25, 0.095], 1, PART.wheel)
    clay.within([0, 0, 0], [s, -c, 0], [c, s, 0], [0, 0, 1], () => {
      clay.lathe([[0.010, 0.030], [0.011, 0.045], [0.0085, 0.060], [0.0115, 0.088], [0.0085, 0.116], [0.0105, rim - 0.022]], 10)
      clay.lathe([[0.0085, rim + 0.020], [0.0125, rim + 0.026], [0.0085, rim + 0.033], [0.0135, rim + 0.050], [0.0145, rim + 0.066], [0.0115, WHEEL_WIDE + 0.004], [0.006, WHEEL_WIDE + 0.010], [0, WHEEL_WIDE + 0.011]], 10)
      if (!k) { as(MADE.brass, [1, 1, 1], 1, PART.wheel); clay.lathe([[0.0128, rim + 0.040], [0.0150, rim + 0.042], [0.0150, rim + 0.050], [0.0136, rim + 0.052]], 12) }
    })
    yield
  }
  as(MADE.brass, [1, 1, 1], 1, PART.wheel)
  clay.within([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], () => clay.lathe([[0.044, -0.014], [0.046, 0.008], [0.036, 0.018], [0.018, 0.021], [0.016, 0.034], [0.010, 0.039], [0, 0.040]], 26))
  as(MADE.brass, [0.9, 0.9, 0.9], 0.7)
  clay.rod([0.45, 0.862, 0], [WHEEL_AT[0] + 0.012, WHEEL_AT[1] - 0.004, 0], 0.016, 12)
  yield
  // The lever of the engine, from its quadrant, drawn upright.
  as(MADE.brass, [1, 1, 1], 1, PART.lever)
  clay.rod([0, 0, 0], [0, 0.135, 0], 0.0062, 9)
  clay.within([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => clay.lathe([[0.010, 0.128], [0.010, 0.136], [0.006, 0.138]], 12))
  as(MADE.paint, [0.62, 0.025, 0.022], 1, PART.lever)
  clay.net(14, 9, (i, j) => { const a = (i / 14) * PI * 2, b = (j / 9) * PI; return { p: [sin(b) * cos(a) * 0.019, 0.152 - cos(b) * 0.019, sin(b) * sin(a) * 0.019], u: a, v: b } }, true)
  as(MADE.brass, [0.95, 0.95, 0.95])
  clay.within([LEVER_AT[0] + 0.02, LEVER_AT[1] + 0.054, LEVER_AT[2]], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => { clay.box(-0.075, 0.075, 0, 0.012, -0.026, 0.026, 'y') })
  yield

  // --- Where one sits, and what is lying about ---------------------------------------------------------------------------------------
  as(SOLID_WOOD, [0.48, 0.24, 0.11], 0.9, SNOWED)
  const bench = (x0: number, x1: number, y: number): void => {
    const w = beam((x0 + x1) / 2) - 0.05
    sweep([[(x0 + x1) / 2, y, -w], [(x0 + x1) / 2, y, 0], [(x0 + x1) / 2, y, w]], [[(x0 - x1) / 2, -0.016], [(x0 - x1) / 2, 0.012], [(x0 - x1) / 2 + 0.01, 0.018], [(x1 - x0) / 2 - 0.01, 0.018], [(x1 - x0) / 2, 0.012], [(x1 - x0) / 2, -0.016]])
  }
  bench(-0.88, -0.50, 0.42)
  bench(-2.38, -1.86, 0.46)
  bench(0.82, 1.06, 0.40)
  as(SOLID_WOOD, [0.40, 0.21, 0.095], 0.4)
  for (const x of [-0.68, -2.1, 0.94]) clay.box(x - 0.02, x + 0.02, FLOOR, 0.40, -0.16, 0.16, 'yY')
  yield
  // A blanket over the bench behind, for the cold of the river.
  as(MADE.cloth, [0.36, 0.022, 0.026], 0.95)
  clay.net(16, 18, (i, j) => {
    const z = -0.52 + (i / 16) * 0.86, t = j / 18, fold = 0.012 * sin(z * 23 + t * 4) + 0.008 * sin(z * 41 - t * 9), over = t < 0.32 ? [-1.80 + 0.004, 0.18 + t * 0.94] : [-1.80 - (t - 0.32) * 0.78, 0.487 + 0.006 * sin(t * 30)]
    return { p: [over[0]! + (t < 0.32 ? fold * 1.6 : 0), over[1]! + (t < 0.32 ? 0 : abs(fold) * 1.2), z + 0.03 * sin(t * 5)], u: z, v: t * 0.86, open: 0.75 + 0.2 * t }
  }, true)
  yield
  // Two oars along the right side, in case.
  as(SOLID_WOOD, [0.70, 0.46, 0.25], 0.8, SNOWED)
  for (const [k, z] of [0.60, 0.66].entries()) {
    const path = stations(-1.75 - k * 0.12, 0.62 - k * 0.1, 8).map((x): Vec3 => [x, 0.455 + 0.02 * k + 0.01 * x, z + 0.02 * x])
    sweep(path, round_(0.019, 8))
    const [ex, ey, ez] = path[0]!
    clay.net(6, 8, (i, j) => { const a = (i / 6) * PI * 2, t = j / 8, w = 0.02 + 0.055 * min(1, t * 2.2) * (1 - max(0, t - 0.85) * 2); return { p: [ex - t * 0.5, ey + sin(a) * (0.017 - 0.010 * t), ez + cos(a) * w], u: a * 0.03, v: t * 0.5 } }, true)
  }
  yield
  // A bucket, that never fails.
  as(MADE.iron, [0.30, 0.32, 0.34], 0.7)
  clay.within([-1.35, FLOOR, -0.42], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => clay.lathe([[0.075, 0.005], [0.105, 0.20], [0.110, 0.203], [0.110, 0.209], [0.103, 0.209], [0.073, 0.012], [0, 0.012]], 18))

  // --- What the night has left on it --------------------------------------------------------------------------------------------------
  if (!festive) return
  as(MADE.snow, [1, 1, 1])
  /** A pillow of it: along x and z, how thick. */
  const heap = (x: number, z: number, long_: number, wide: number, thick: number, on: (x: number, z: number) => number): void => {
    const seed = random() * 40
    clay.net(12, 14, (i, j) => {
      const a = (i / 12) * 2 - 1, b = (j / 14) * 2 - 1, r = hypot(a, b) * (1 + 0.12 * sin(seed + a * 5) + 0.10 * cos(seed * 1.3 + b * 7)), up = max(0, 1 - r * r) ** 0.6, px = x + b * long_, pz = z + a * wide
      return { p: [px, on(px, pz) - 0.004 + thick * up * (0.85 + 0.2 * sin(seed + a * 9 + b * 6)), pz], u: a, v: b }
    })
  }
  for (const s of [-1, 1]) { heap(DECK + 0.20, s * 0.47, 0.14, 0.19, 0.045, camber); heap(1.86, s * 0.26, 0.17, 0.09, 0.026, camber) }
  yield
  heap(2.02, 0, 0.17, 0.035, 0.020, (x) => camber(x, 0) + 0.014)
  heap(0.625, -0.17, 0.045, 0.10, 0.026, () => 0.973)
  heap(0.60, 0.235, 0.05, 0.055, 0.020, () => 0.973)
  heap(LANTERN[0], 0, 0.026, 0.026, 0.020, () => ly + 0.074)
  heap(-2.2, 0.42, 0.12, 0.26, 0.05, () => 0.478)
  yield
  // Small lamps on their wire, tacked under the rail every half a metre, all the way round.
  let lamp = 0
  for (const s of [-1, 1]) {
    const at = (x: number): Vec3 => [x, sheer(x) - 0.030 - 0.036 * abs(sin((x * PI) / 0.5)), s * (beam(x) - 0.066)], line = stations(-LONG + 0.08, LONG - 0.22, round((LONG * 2 - 0.3) / 0.0625))
    as(MADE.rubber, [0.02, 0.05, 0.025])
    cord(line.map(at), 0.0026, 4)
    yield
    line.forEach((x, i) => {
      if (i % 2) return
      const [px, py, pz] = at(x)
      lamp += 1
      as(MADE.rubber, [0.02, 0.05, 0.025])
      clay.rod([px, py, pz], [px, py - 0.012, pz - s * 0.003], 0.0042, 5)
      as(MADE.bulb, [1, 1, 1])
      const drop = [[0, 0.004], [0.0058, 0.011], [0.0066, 0.017], [0.0042, 0.025], [0, 0.031]] as const
      clay.net(6, 4, (k, j) => { const a = (k / 6) * PI * 2, [r, d] = drop[j]!; return { p: [px + cos(a) * r, py - 0.008 - d, pz - s * 0.004 + sin(a) * r], u: lamp, v: 0 } })
    })
    yield
  }
}

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)
/** The light of the string on what is near it, and the desk's own: the rail again, as `beam` and `sheer` have it. */
export const BOAT_LIGHTS = /* glsl */ `
uniform float uGarland;
vec3 hung(vec3 p, vec3 n) {
  if (uGarland <= 0.0) return vec3(0.0);
  float u = p.x / ${f(LONG)}, fore = max(0.0, (u + 0.1) / 1.1), aft = max(0.0, (-0.1 - u) / 0.9);
  float wide = 0.92 * (1.0 - 0.985 * pow(fore, 2.5)) - 0.2 * aft * aft, high = 0.5 + 0.33 * fore * fore + 0.07 * aft * aft;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec2 to = vec2(s * (wide - 0.070) - p.z, high - 0.070 - p.y);
    float far = dot(to, to), at = p.x / 0.125, bead = 1.0 + 0.55 * cos(at * 6.2832) * exp(-far * 260.0);
    sum += vec3(1.0, 0.60, 0.24) * bead * max(dot(n.zy, to) / sqrt(far + 1e-5) * 0.75 + 0.25, 0.0) * 0.0135 / (far + 0.0016);
  }
  return sum * uGarland;
}
`
/** The rose of the compass, and two hands: how fast it goes, and how far down the river it is. */
export const BOAT_DIALS = /* glsl */ `
float hand(vec2 p, float turn, float long_, float px) { vec2 d = vec2(sin(turn), cos(turn)); float t = dot(p, d); return smoothstep(0.045 + px * 25.0, 0.03 - px * 8.0, abs(dot(p, vec2(d.y, -d.x))) + 0.03 * max(t, 0.0) / long_) * step(-0.22, t) * step(t, long_); }
vec3 dial(vec2 at, vec3 tint, float px) {
  float r = length(at), a = atan(at.x, at.y);
  vec3 paper = vec3(0.86, 0.66, 0.36) * (0.62 + 0.38 * smoothstep(1.0, 0.2, r)) * 0.42, ink = vec3(0.012, 0.010, 0.008);
  if (vMade < 11.5) {
    // A star of sixteen points, half of each in shadow, and its north in red.
    vec3 c = paper;
    float ring = min(abs(r - 0.93), abs(r - 0.80));
    c = mix(ink, c, smoothstep(0.0, 0.03, ring - 0.008));
    float tick = abs(fract(a / 0.17453) - 0.5) * 0.17453 * r;
    c = mix(c, ink, step(0.82, r) * step(r, 0.92) * smoothstep(0.035, 0.02, 0.087 * r - tick));
    for (int k = 0; k < 2; k++) {
      float n = k == 0 ? 8.0 : 4.0, wide = 6.28318 / n, b = mod(a + (k == 0 ? wide * 0.5 : 0.0) + wide * 0.5, wide) - wide * 0.5, tip = k == 0 ? 0.56 : 0.76;
      vec2 q = vec2(sin(b), cos(b)) * r;
      float inside = q.y / tip + abs(q.x) / (k == 0 ? 0.13 : 0.15);
      if (inside < 1.0 && q.y > 0.0) c = q.x > 0.0 ? ink : k == 1 && abs(a) < 0.6 ? vec3(0.62, 0.02, 0.015) : vec3(0.80, 0.60, 0.32) * 0.55;
    }
    return c * step(r, 1.0);
  }
  bool speed = tint.r < 0.5;
  vec3 c = paper * 0.9;
  float span = 4.2, along = clamp((a + span * 0.5) / span, 0.0, 1.0), n = speed ? 12.0 : 10.0, tick = abs(fract(along * n + 0.5) - 0.5) / n * span * r;
  c = mix(c, ink, step(0.72, r) * step(r, 0.90) * smoothstep(0.03, 0.015, tick) * step(abs(a), span * 0.5 + 0.03));
  c = mix(c, vec3(0.55, 0.02, 0.012), step(0.90, r) * step(0.8, along) * (speed ? 1.0 : 0.0) * step(abs(a), span * 0.5));
  c = mix(c, vec3(0.30, 0.015, 0.010), hand(at, (speed ? uGauge.x : uGauge.y) * span - span * 0.5, 0.80, px));
  return mix(c, vec3(0.20, 0.13, 0.05), smoothstep(0.11, 0.09, r)) * step(r, 1.0);
}
vec3 screen(vec2 at, vec3 tint, float px) { return vec3(0.0); }
`
