/**
 * The helicopter of the hospital, whole: its skin with its real windows, its boom, its rotor and its skids for whoever sees it on the
 * platform, and for whoever sits in it the posts, the desk with its screens, the stick, the lever, the seats and the switches overhead.
 * No maker's name nor anybody's badge on it. In its own metres: x ahead, y up from its middle, z to the right.
 */
import type { Turns } from '../turns'
import { type Clay, unit, type Vec3 } from './belfryClay'
import { MADE, SNOWED } from './craftShader'
import { CRAFT } from './heliPad'
import { FACE, HOOD } from './heliDesk'
import { boom, FAN, HUB, PANES, cowl, SCREENS, skin, TAIL } from './heliShape'

const { PI, sin, cos, abs, min, max, hypot, sign } = Math
/** What moves of it, each drawn round its own middle but for the last two. */
export const HELI = { still: 0, stick: 1, lever: 2, rotor: 3, fan: 4 } as const
/** Where the stick is held, where the lever is, and the foot each swings from. */
export const GRIP: Vec3 = [1.48, -0.02, 0.50], STICK_FOOT: Vec3 = [1.30, -0.86, 0.42], LEVER_TOP: Vec3 = [1.46, -0.01, 0.217]
/** Its own lamps: over the desk, under the roof. */
export const DESK_LAMP: Vec3 = [1.30, 0.22, 0.10], DOME_LAMP: Vec3 = [-0.25, 0.80, 0]

const WHITE: Vec3 = [0.70, 0.71, 0.70], RED: Vec3 = [0.56, 0.022, 0.020], YELLOW: Vec3 = [0.80, 0.50, 0.03], TRIM: Vec3 = [0.33, 0.335, 0.345], BLACK: Vec3 = [0.018, 0.019, 0.021], GREY: Vec3 = [0.25, 0.26, 0.28]
const steps = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

/** `panes`: the glass, apart, that is drawn after everything else. */
export function* layHelicopter(clay: Clay, panes: Clay, festive: boolean): Turns<void> {
  const as = (made: number, tone: Vec3, open = 1, what: number = HELI.still): void => { clay.who = made; clay.tone = tone; clay.open = open; clay.what = what }
  const sweep = (path: readonly Vec3[], r: (t: number) => number, sides = 8, flat = 1): void => {
    let far = 0
    const runs = path.map((p, j) => (far += j ? hypot(...p.map((c, k) => c - path[j - 1]![k]!)) : 0))
    clay.net(sides, path.length - 1, (i, j) => {
      const a = path[max(0, j - 1)]!, b = path[min(path.length - 1, j + 1)]!, way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), base: Vec3 = abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
      const side = unit([way[1] * base[2] - way[2] * base[1], way[2] * base[0] - way[0] * base[2], way[0] * base[1] - way[1] * base[0]]), up: Vec3 = [side[1] * way[2] - side[2] * way[1], side[2] * way[0] - side[0] * way[2], side[0] * way[1] - side[1] * way[0]]
      const t = (-i / sides) * PI * 2, rr = r(j / (path.length - 1)), c = cos(t) * rr, s = sin(t) * rr * flat, p = path[j]!
      return { p: [p[0] + side[0] * c + up[0] * s, p[1] + side[1] * c + up[1] * s, p[2] + side[2] * c + up[2] * s], u: (i / sides) * rr * 6.28, v: runs[j]! }
    })
  }

  /** A net on the skin, by where each corner is on it: its light turns with the skin itself, and does not stop at the edge of each piece. */
  const sheath = (across: number, along: number, s: number, off: number, on: (i: number, j: number) => readonly [u: number, t: number], tone: (t: number) => Vec3, open: (t: number) => number): void => {
    const first = clay.corners, e = 0.004
    for (let j = 0; j <= along; j += 1) for (let i = 0; i <= across; i += 1) {
      const [u, t] = on(i, j), a = skin(u - e, t, s, off), b = skin(u + e, t, s, off), c = skin(u, max(0.001, t - e), s, off), d = skin(u, min(0.999, t + e), s, off), [px, py, pz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [qx, qy, qz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]
      const n = unit([py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx]), out = (off ? -1 : 1) * s
      clay.tone = tone(t)
      clay.vertex(skin(u, t, s, off), [n[0] * out, n[1] * out, n[2] * out], t * 2.6, u, open(t))
    }
    for (let j = 0; j < along; j += 1) for (let i = 0; i < across; i += 1) { const a = first + j * (across + 1) + i, b = a + 1, c = b + across + 1, d = a + across + 1; clay.face(a, b, c); clay.face(a, c, d) }
  }

  // --- The skin: a net of posts and strings, and in some of its squares a window with round corners --------------------------------------
  const us = [TAIL, ...new Set(PANES.flatMap(([a, b]) => [a, b]))].concat([2.72]).sort((a, b) => a - b)
  const pane = (u: number, t: number): (typeof PANES)[number] | undefined => PANES.find(([u0, u1, t0, t1]) => u > u0 && u < u1 && t > t0 && t < t1)
  /** The livery: white, a red band along the sill with a yellow line over it. */
  const livery = (t: number): Vec3 => (t < 0.235 ? WHITE : t < 0.405 ? RED : t < 0.425 ? YELLOW : WHITE)
  /** In pieces small enough to follow the round of it. */
  const cells = (from: number, to: number, size: number): number[] => steps(from, to, max(1, Math.ceil((to - from) / size)))
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < us.length; i += 1) {
      const u0 = us[i]!, u1 = us[i + 1]!, ts = [...new Set([0, 0.235, 0.405, 0.425, 1, ...PANES.filter(([a, b]) => a <= u0 + 1e-6 && b >= u1 - 1e-6).flatMap(([,, a, b]) => [a, b])])].sort((a, b) => a - b)
      for (let j = 0; j + 1 < ts.length; j += 1) {
        const t0 = ts[j]!, t1 = ts[j + 1]!
        if (pane((u0 + u1) / 2, (t0 + t1) / 2)) continue
        const across = cells(t0, t1, 0.045).length - 1, along = cells(u0, u1, 0.11).length - 1
        for (const [off, tone] of [[0, livery((t0 + t1) / 2)], [-0.042, TRIM]] as const) {
          as(off ? MADE.leather : MADE.paint, tone, off ? 0.42 : 1, off ? HELI.still : SNOWED)
          sheath(across, along, s, off, (a, b) => [u0 + ((u1 - u0) * b) / along, t0 + ((t1 - t0) * a) / across], () => tone, (t) => (off ? 0.30 + 0.28 * t : 0.62 + 0.38 * t))
        }
      }
      yield
    }
    for (const [u0, u1, t0, t1, corner] of PANES) {
      // Round corners in metres: a string is some two metres and a half from the belly to the roof.
      const wide = u1 - u0, high = (t1 - t0) * 2.6, N = 6
      /** Round the opening: where its edge goes, and beside it that of the square it is cut in. */
      const rim: { at: readonly [number, number]; square: readonly [number, number] }[] = [], on = (x: number, y: number): readonly [number, number] => [u0 + x, t0 + y / 2.6]
      const [r0, r1, r2, r3] = typeof corner === 'number' ? [corner, corner, corner, corner] as const : corner, corners = [[wide - r0, r0, -PI / 2, r0], [wide - r1, high - r1, 0, r1], [r2, high - r2, PI / 2, r2], [r3, r3, PI, r3]] as const
      corners.forEach(([cx, cy, from, r], n) => {
        for (let k = 0; k <= N; k += 1) { const a = from + (k / N) * (PI / 2), c = cos(a), q = sin(a), most = max(abs(c), abs(q)); rim.push({ at: on(cx + c * r, cy + q * r), square: on(cx + (c / most) * r, cy + (q / most) * r) }) }
        // Along the side in steps, for it to bend as the skin does.
        const [nx, ny, , next] = corners[(n + 1) % 4]!, a = from + PI / 2, x0 = cx + cos(a) * r, y0 = cy + sin(a) * r, x1 = nx + cos(a) * next, y1 = ny + sin(a) * next, parts = Math.ceil(hypot(x1 - x0, y1 - y0) / 0.085)
        for (let k = 1; k < parts; k += 1) { const p = on(x0 + ((x1 - x0) * k) / parts, y0 + ((y1 - y0) * k) / parts); rim.push({ at: p, square: p }) }
      })
      const full = rim.length, at = (k: number): readonly [number, number] => rim[k % full]!.at
      for (const [off, made] of [[0, MADE.paint], [-0.042, MADE.leather]] as const) {
        as(made, TRIM, 1, off ? HELI.still : SNOWED)
        sheath(2, full, s, off, (i, k) => { const { at: a, square: b } = rim[k % full]!, m = i / 2; return [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m] }, (t) => (off ? TRIM : livery(t)), (t) => (off ? 0.30 + 0.28 * t : 0.62 + 0.38 * t))
      }
      // Behind the seam of the two, a strip of the same: nothing dark is seen through it.
      as(MADE.paint, TRIM)
      sheath(1, full, s, -0.007, (i, k) => { const [u, t] = rim[k % full]!.square, [u2, t2] = [(u0 + u1) / 2, (t0 + t1) / 2], m = i ? 1.08 : 0.99; return [u2 + (u - u2) * m, min(0.998, t2 + (t - t2) * m)] }, livery, (t) => 0.62 + 0.38 * t)
      // The rubber round the glass, that shows inside and out.
      as(MADE.rubber, BLACK, 0.8)
      clay.net(4, full, (i, k) => { const [u, t] = at(k), [du, dt] = [u - (u0 + u1) / 2, t - (t0 + t1) / 2], inward = [1.010, 0.984, 0.972, 0.984, 1.016][i]!, off = [0.004, 0.008, -0.020, -0.050, -0.046][i]!; return { p: skin((u0 + u1) / 2 + du * inward, (t0 + t1) / 2 + dt * inward, s, off), u: i * 0.02, v: k * 0.05 } })
      yield
      Object.assign(panes, { who: MADE.glass, tone: [1, 1, 1], open: 1, what: 0 })
      panes.net(full, 5, (k, j) => { const [u, t] = at(k), m = (j / 5) * 0.984; const x = (u0 + u1) / 2 + (u - (u0 + u1) / 2) * m, y = (t0 + t1) / 2 + (t - (t0 + t1) / 2) * m; return { p: skin(x, y, s, -0.018), u: x, v: y * 2.6 * s } })
      yield
    }
  }

  // --- Behind: the boom, the ring of the fan with its fin, the tailplane ---------------------------------------------------------------------
  const tail = steps(0, 1, 14).map(boom)
  as(MADE.paint, WHITE, 1, SNOWED)
  sweep(tail.map(({ x, y }): Vec3 => [x, y, 0]), (t) => boom(t).r, 16)
  as(MADE.paint, RED, 1)
  for (const [a, b] of [[0.30, 0.42], [0.46, 0.50]] as const) sweep(steps(a, b, 2).map((t): Vec3 => { const { x, y } = boom(t); return [x, y, 0] }), (t) => boom(a + (b - a) * t).r + 0.004, 16)
  yield
  const { x: fx, y: fy, r: fr } = FAN
  as(MADE.paint, RED, 1, SNOWED)
  // Its ring, round in section, and the fin over it.
  clay.net(12, 36, (i, j) => { const a = (j / 36) * PI * 2, b = (i / 12) * PI * 2, r = fr + 0.13 + cos(b) * 0.13; return { p: [fx + cos(a) * r, fy + sin(a) * r, sin(b) * 0.115], u: b * 0.13, v: a * fr } })
  yield
  as(MADE.paint, WHITE, 1, SNOWED)
  clay.net(10, 6, (i, j) => { const t = j / 6, a = (i / 10) * PI * 2, chord = 0.50 - 0.16 * t; return { p: [fx - 0.18 - 0.52 * t + cos(a) * chord, fy + fr + 0.10 + 1.0 * t, sin(a) * 0.055 * (1 - 0.4 * t)], u: a * 0.3, v: t } })
  for (const s of [-1, 1]) {
    clay.net(8, 5, (i, j) => { const t = j / 5, a = (i / 8) * PI * 2; return { p: [-4.75 + cos(a) * 0.24, 0.48 + sin(a) * 0.028, s * (0.18 + 1.02 * t)], u: a * 0.2, v: t } })
    as(MADE.paint, RED, 1)
    clay.net(8, 4, (i, j) => { const t = j / 4, a = (i / 8) * PI * 2; return { p: [-4.80 - 0.16 * t + cos(a) * (0.25 - 0.09 * t), 0.24 + 0.56 * t, s * 1.21 + sin(a) * 0.022], u: a * 0.2, v: t } })
    as(MADE.paint, WHITE, 1, SNOWED)
  }
  yield
  as(MADE.iron, [0.10, 0.105, 0.11], 0.6, HELI.fan)
  for (let k = 0; k < 10; k += 1) { const a = (k / 10) * PI * 2, c = cos(a), n = sin(a); clay.net(2, 3, (i, j) => { const r = 0.12 + (j / 3) * (fr - 0.13), w = (i / 2 - 0.5) * 0.10; return { p: [c * r - n * w, n * r + c * w, w * 0.6], u: w, v: r } }) }
  clay.within([0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], () => clay.lathe([[0.13, -0.09], [0.13, 0.07], [0.06, 0.12], [0, 0.125]], 14))
  yield

  // --- Over it: the housing of the engines, the mast and the rotor -------------------------------------------------------------------------------
  as(MADE.paint, WHITE, 1, SNOWED)
  clay.net(22, 34, (i, j) => { const v = j / 34, a = (i / 22) * PI; return { p: cowl(v, a), u: a * 0.4, v: 0.84 - v * 2.81 } })
  yield
  as(MADE.iron, [0.07, 0.07, 0.075], 0.6)
  for (const s of [-1, 1]) {
    // Where the engines breathe in, and where they breathe out.
    // In: a mouth in its side, with a lip round it and slats across.
    const mouth = (a: number, k: number, off: number): Vec3 => { const c = cos(a), n = sin(a), b = 0.92 + sign(n) * abs(n) ** 0.7 * 0.30 * k; return cowl(0.325 + sign(c) * abs(c) ** 0.7 * 0.058 * k, s > 0 ? PI - b : b, off) }
    clay.net(20, 2, (i, j) => ({ p: mouth((i / 20) * PI * 2, j / 2, 0.004), u: i, v: j, open: 0.4 }), s > 0)
    for (let k = -2; k <= 2; k += 1) sweep([-1, 0, 1].map((m) => { const b = 0.92 + k * 0.095, reach = Math.sqrt(1 - (k / 3.2) ** 2) * 0.054; return cowl(0.325 + m * reach, s > 0 ? PI - b : b, 0.012) }), () => 0.008, 5)
    sweep(steps(0, 1, 24).map((t) => mouth(t * PI * 2, 1, 0.006)), () => 0.015, 6)
    sweep([[-1.50, 0.98, s * 0.27], [-1.85, 0.99, s * 0.31], [-2.10, 1.03, s * 0.36]], () => 0.115, 14)
  }
  as(MADE.iron, GREY, 0.9)
  clay.within([HUB.x, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => clay.lathe([[0.16, 1.18], [0.10, 1.26], [0.065, 1.30], [0.065, 1.60]], 16))
  as(MADE.iron, GREY, 1, HELI.rotor)
  clay.lathe([[0.10, -0.06], [0.20, -0.04], [0.20, 0.03], [0.10, 0.07], [0.05, 0.12], [0, 0.13]], 18)
  for (let k = 0; k < HUB.blades; k += 1) {
    const a = (k / HUB.blades) * PI * 2, c = cos(a), n = sin(a)
    as(MADE.iron, [0.05, 0.052, 0.056], 1, HELI.rotor + SNOWED)
    clay.within([0, 0, 0], [c, 0, n], [0, 1, 0], [-n, 0, c], () => {
      clay.box(0.15, 0.62, -0.035, 0.035, -0.055, 0.055, '')
      clay.net(8, 9, (i, j) => { const r = 0.55 + (j / 9) * (CRAFT.rotor - 0.55), b = (i / 8) * PI * 2, twist = 0.14 - 0.02 * r; return { p: [r, sin(b) * 0.016 + cos(b) * 0.14 * twist - 0.0075 * r * r * 0.5, cos(b) * 0.145], u: b * 0.05, v: r } })
    })
    as(MADE.paint, YELLOW, 1, HELI.rotor)
    clay.within([0, 0, 0], [c, 0, n], [0, 1, 0], [-n, 0, c], () => clay.net(8, 1, (i, j) => { const r = CRAFT.rotor - 0.38 + j * 0.24, b = (i / 8) * PI * 2, twist = 0.14 - 0.02 * r; return { p: [r, sin(b) * 0.019 + cos(b) * 0.148 * twist - 0.0075 * r * r * 0.5, cos(b) * 0.149], u: b * 0.05, v: r } }))
    yield
  }

  // --- Under it: the skids, the steps, the lamp that looks for people ---------------------------------------------------------------------------------
  as(MADE.iron, [0.36, 0.37, 0.39], 0.8, SNOWED)
  for (const s of [-1, 1]) {
    const y = -CRAFT.stands + 0.045
    sweep([[-1.35, y, s * 1.0], [-0.5, y, s * 1.0], [0.6, y, s * 1.0], [1.35, y, s * 1.0], [1.62, y + 0.05, s * 1.0], [1.80, y + 0.18, s * 1.0]], () => 0.045, 10)
    for (const x of [-0.75, 0.85]) sweep(steps(0, 1, 8).map((t): Vec3 => [x, -0.92 + (y + 0.92) * t ** 1.6, s * (0.25 + 0.75 * t ** 0.62)]), () => 0.038, 8)
    sweep([[1.05, y + 0.32, s * 1.0], [0.1, y + 0.32, s * 1.0]], () => 0.022, 7)
    for (const x of [1.0, 0.15]) sweep([[x, y + 0.32, s * 1.0], [x, y, s * 1.0]], () => 0.016, 6)
  }
  as(MADE.iron, BLACK, 0.7)
  clay.within([1.72, -1.02, 0.26], unit([0.45, -0.2, 0.87]), [0, 1, 0], unit([0.87, 0, -0.45]), () => clay.lathe([[0, -0.10], [0.10, -0.08], [0.125, 0.0], [0.10, 0.09], [0.03, 0.12]], 14))
  as(MADE.glow, [1.6, 1.55, 1.35])
  clay.within([1.83, -1.04, 0.20], [0, 0, 1], [0, 1, 0], [-1, 0, 0], () => clay.net(14, 2, (i, j) => { const a = (i / 14) * PI * 2, r = (j / 2) * 0.085; return { p: [cos(a) * r, sin(a) * r, 0], u: a, v: r } }))
  // Red to the left, green to the right, and the red one over the fin.
  for (const [p, tone] of [[[-4.92, 0.80, -1.21], [1.6, 0.05, 0.03]], [[-4.92, 0.80, 1.21], [0.05, 1.3, 0.25]], [[fx - 0.72, fy + fr + 1.13, 0], [1.7, 0.06, 0.03]]] as [Vec3, Vec3][]) { as(MADE.glow, tone); clay.within(p, [1, 0, 0], [0, 1, 0], [0, 0, 1], () => clay.lathe([[0.03, 0], [0.034, 0.025], [0.02, 0.05], [0, 0.055]], 8)) }
  yield

  // --- Within. The floor, the pedals and the two seats -----------------------------------------------------------------------------------------------
  as(MADE.rubber, [0.055, 0.057, 0.062], 0.32)
  clay.net(6, 14, (i, j) => { const x = -1.3 + (j / 14) * 3.1, w = min(0.70, abs(skin(x, 0.16, 1, -0.05)[2])); return { p: [x, max(-0.90, skin(x, 0, 1, -0.05)[1]), (i / 3 - 1) * w], u: (i / 3 - 1) * w, v: x } })
  for (const z of [0.42, -0.42]) {
    as(MADE.iron, [0.20, 0.205, 0.21], 0.4)
    for (const k of [-0.09, 0.09]) { sweep([[1.78, -0.88, z + k], [1.84, -0.62, z + k]], () => 0.012, 7); clay.box(1.80, 1.86, -0.66, -0.56, z + k - 0.045, z + k + 0.045, '') }
    as(MADE.leather, [0.085, 0.086, 0.094], 0.55)
    // Cushion, back and head: each a pillow with its corners round.
    const pillow = (c: Vec3, half: Vec3, tip: number, open: number): void => clay.net(16, 10, (i, j) => {
      const a = (i / 16) * PI * 2, b = (j / 10) * PI - PI / 2, q = (v: number, e: number): number => sign(v) * abs(v) ** e, x = q(cos(b), 0.4) * q(cos(a), 0.4) * half[0], y = q(sin(b), 0.5) * half[1], w = q(cos(b), 0.4) * q(sin(a), 0.4) * half[2], groove = 1 - 0.03 * max(0, cos((w / half[2]) * 9))
      return { p: [c[0] + x * cos(tip) - y * sin(tip), c[1] + (x * sin(tip) + y * cos(tip)) * groove, c[2] + w], u: w, v: x + y, open }
    }, true)
    pillow([0.72, -0.55, z], [0.25, 0.075, 0.24], 0.10, 0.55)
    pillow([0.44, -0.16, z], [0.065, 0.40, 0.235], 0.16, 0.5)
    pillow([0.34, 0.38, z], [0.05, 0.12, 0.13], 0.12, 0.55)
    as(MADE.iron, GREY, 0.35)
    clay.box(0.50, 0.92, -0.89, -0.63, z - 0.16, z + 0.16, 'yY')
    // The belts, two over the shoulders and one across, that meet in a buckle.
    as(MADE.rubber, [0.17, 0.165, 0.15], 0.6)
    for (const k of [-0.09, 0.09]) clay.net(1, 8, (i, j) => { const t = j / 8, y = 0.24 - 0.70 * t, w = z + k * (1 - 0.5 * t) + (i - 0.5) * 0.042; return { p: [0.445 + 0.075 + 0.10 * (0.24 - y) + 0.02 * sin(t * PI) + (t > 0.9 ? 0.08 : 0), y, w], u: i * 0.042, v: t } })
    clay.net(1, 12, (i, j) => { const w = (j / 12) * 2 - 1; return { p: [0.655 + (i - 0.5) * 0.04 - 0.10 * w ** 4, -0.462 - 0.075 * w ** 6 + (i - 0.5) * 0.02, z + w * 0.235], u: i * 0.04, v: w * 0.235 } })
    as(MADE.iron, [0.42, 0.42, 0.43], 0.7)
    clay.box(0.628, 0.682, -0.462, -0.446, z - 0.032, z + 0.032, 'y')
    yield
  }

  // --- The desk: a hood of dull black, and under it three screens, turned to whoever flies ------------------------------------------------------------------
  as(MADE.leather, [0.030, 0.031, 0.034], 0.75)
  clay.net(24, 9, (i, j) => { const w = (i / 12 - 1), v = j / 9, x = HOOD.x + v * 0.46 - 0.05 * w * w, half = HOOD.half * (1 - 0.74 * v ** 1.6), edge = 1 - abs(w) ** 4; return { p: [x + 0.05 * (1 - edge), HOOD.y + 0.050 * edge * (1 - v * 0.6) - 0.16 * v * v - 0.03 * (1 - edge), w * half], u: w * half, v: x } }, true)
  clay.net(24, 3, (i, j) => { const w = i / 12 - 1, v = j / 3, edge = 1 - abs(w) ** 4; return { p: [HOOD.x - 0.05 * w * w + 0.05 * (1 - edge) - 0.012 * sin(v * PI), HOOD.y + 0.050 * edge - 0.03 * (1 - edge) - 0.028 * v, w * HOOD.half], u: w * HOOD.half, v } })
  yield
  // Its face leans away from one's knees.
  const W = 0.56, H = 0.36
  clay.within(FACE.foot, FACE.right, FACE.up, FACE.out, () => {
    as(MADE.iron, [0.040, 0.042, 0.046], 0.62)
    clay.box(-W, W, 0, H, -0.10, 0, 'z')
    clay.box(-0.15, 0.15, -0.52, 0, -0.10, 0.02, 'zy')
    SCREENS.forEach(([cx, cy, w, h], k) => {
      as(MADE.rubber, [0.022, 0.023, 0.025], 0.8)
      const bezel = (x0: number, x1: number, y0: number, y1: number): void => clay.box(x0, x1, y0, y1, 0, 0.016, 'z')
      bezel(cx - w - 0.016, cx + w + 0.016, cy + h, cy + h + 0.016); bezel(cx - w - 0.016, cx + w + 0.016, cy - h - 0.018, cy - h); bezel(cx - w - 0.016, cx - w, cy - h, cy + h); bezel(cx + w, cx + w + 0.016, cy - h, cy + h)
      as(MADE.screen, [k / 2, w, h], 1)
      clay.net(1, 1, (i, j) => ({ p: [cx + (i * 2 - 1) * w, cy + (j * 2 - 1) * h, 0.006], u: (i * 2 - 1) * (w / h), v: j * 2 - 1 }))
      // The keys along its foot.
      for (let n = 0; n < 6; n += 1) { as(n % 3 ? MADE.rubber : MADE.glow, n % 3 ? [0.09, 0.095, 0.10] : [0.10, 0.115, 0.12], 0.9); const x = cx + ((n - 2.5) / 3) * w * 0.92; clay.box(x - 0.011, x + 0.011, cy - h - 0.014, cy - h - 0.005, 0.016, 0.0195, 'z') }
    })
    // Where the stick stands before it, nothing to read: a clock that turns, and a row of switches under a guard.
    as(MADE.rubber, [0.022, 0.023, 0.025], 0.8)
    clay.within([0.498, 0.262, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], () => clay.lathe([[0.050, 0], [0.050, 0.014], [0.043, 0.016], [0.041, 0.008]], 28))
    as(MADE.dial, [0, 0, 0], 1)
    clay.net(28, 2, (i, j) => { const a = (i / 28) * PI * 2, r = j / 2; return { p: [0.498 + sin(a) * r * 0.041, 0.262 + cos(a) * r * 0.041, 0.009], u: sin(a) * r, v: cos(a) * r } })
    for (let n = 0; n < 4; n += 1) {
      const x = 0.462 + n * 0.024
      as(n === 1 ? MADE.glow : MADE.iron, n === 1 ? [0.10, 0.80, 0.28] : [0.20, 0.205, 0.21], 0.9)
      clay.rod([x, 0.150, 0], [x, 0.150 + (n % 2 ? 0.008 : -0.008), 0.020], 0.0035, 7)
    }
    // Between the knees: two radios with their small green figures, and a row of knobs.
    for (let r = 0; r < 3; r += 1) {
      const y = -0.09 - r * 0.115
      as(MADE.iron, [0.055, 0.057, 0.062], 0.7)
      clay.box(-0.135, 0.135, y - 0.05, y + 0.05, 0.02, 0.026, 'z')
      as(MADE.screen, [1.5, 0.07, 0.02], 1)
      clay.net(1, 1, (i, j) => ({ p: [-0.03 + (i * 2 - 1) * 0.075, y + 0.012 + (j * 2 - 1) * 0.019, 0.0275], u: (i * 2 - 1) * 3.9 + r * 20, v: j * 2 - 1 }))
      as(MADE.rubber, [0.035, 0.036, 0.04], 0.9)
      for (const x of [-0.115, 0.085, 0.115]) clay.within([x, y - (x > 0.1 ? 0 : 0.02), 0.026], [1, 0, 0], [0, 0, 1], [0, -1, 0], () => clay.lathe([[0.011, 0], [0.011, 0.012], [0.009, 0.015], [0, 0.0155]], 12))
    }
  })
  yield

  // --- The stick: from the floor between the seats, with its bar and its handle in the hand -------------------------------------------------------------------
  // Drawn from its own foot, and the lever from its top.
  const reach: Vec3 = [GRIP[0] - STICK_FOOT[0], GRIP[1] - STICK_FOOT[1], GRIP[2] - STICK_FOOT[2]]
  as(MADE.iron, [0.13, 0.135, 0.14], 0.8, HELI.stick)
  sweep([[0, 0, 0], [0.02, reach[1] * 0.35, 0.01], [0.10, reach[1] * 0.62, reach[2] * 0.5], [reach[0] * 0.98, reach[1] - 0.13, reach[2]], [reach[0], reach[1] - 0.06, reach[2]]], (t) => 0.019 - 0.004 * t, 12)
  as(MADE.rubber, [0.105, 0.108, 0.115], 1, HELI.stick)
  // Swollen where the fingers close, and leaning into them.
  clay.net(16, 16, (i, j) => { const t = j / 16, a = (i / 16) * PI * 2, r = t > 0.97 ? 0.001 : 0.0205 + 0.0035 * sin(t * PI * 5) * (cos(a) > 0 ? 1 : 0.1) + 0.007 * max(0, t - 0.72) * 3 - 0.004 * t; return { p: [reach[0] + 0.012 * t - 0.03 * t * t + cos(a) * r * 1.12, reach[1] - 0.065 + t * 0.145, reach[2] + sin(a) * r], u: a * 0.02, v: t * 0.145 } }, true)
  as(MADE.glow, [1.0, 0.06, 0.03], 1, HELI.stick)
  clay.within([reach[0] - 0.034, reach[1] + 0.066, reach[2]], [0, 0, 1], unit([0.3, 1, 0]), unit([-1, 0.3, 0]), () => clay.lathe([[0.007, 0], [0.007, 0.004], [0, 0.005]], 10))
  as(MADE.rubber, [0.16, 0.165, 0.17], 1, HELI.stick)
  clay.within([reach[0] - 0.006, reach[1] + 0.081, reach[2]], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => clay.lathe([[0.010, 0], [0.006, 0.006], [0.009, 0.011], [0, 0.014]], 10))
  yield
  as(MADE.iron, [0.20, 0.205, 0.21], 0.9, HELI.lever)
  sweep([[-0.05, -0.36, 0.01], [-0.035, -0.20, 0.004], [-0.012, -0.09, 0], [0, -0.05, 0]], () => 0.012, 10)
  as(MADE.rubber, [0.105, 0.108, 0.115], 1, HELI.lever)
  sweep([[0, -0.058, 0], [0, -0.054, 0], [0, 0, 0], [0.001, 0.030, 0], [0.003, 0.046, 0], [0.005, 0.054, 0]], (t) => (t < 0.02 ? 0.012 : t > 0.98 ? 0.001 : t > 0.85 ? 0.018 : 0.0185), 16)
  // What tells it from the stick: a ring of yellow, and its switches on top.
  as(MADE.paint, [0.80, 0.50, 0.03], 1, HELI.lever)
  sweep([[0, -0.044, 0], [0, -0.036, 0]], () => 0.0196, 16)
  as(MADE.glow, [0.85, 0.62, 0.10], 1, HELI.lever)
  clay.box(-0.0215, -0.017, 0.018, 0.026, -0.008, 0.008, 'X')
  as(MADE.iron, [0.045, 0.047, 0.05], 0.7)
  clay.box(LEVER_TOP[0] - 0.10, LEVER_TOP[0] - 0.01, -0.90, LEVER_TOP[1] - 0.20, LEVER_TOP[2] - 0.035, LEVER_TOP[2] + 0.055, 'y')
  yield

  // --- Overhead: the switches in rows, some of them lit; and the lamp of the cabin -------------------------------------------------------------------------------
  const roof = (x: number): number => skin(x + 0.2, 0.985, 1, -0.05)[1]
  as(MADE.iron, [0.045, 0.047, 0.051], 0.6)
  clay.net(4, 6, (i, j) => { const x = 0.34 + (j / 6) * 0.62; return { p: [x, roof(x) - 0.055 + 0.03 * abs(i / 2 - 1) ** 3, (i / 2 - 1) * 0.16], u: i, v: x } }, true)
  for (let i = 0; i < 6; i += 1) for (let j = 0; j < 5; j += 1) {
    const x = 0.40 + i * 0.088, z = -0.12 + j * 0.06, y = roof(x) - 0.058, lit = (i * 7 + j * 3) % 5
    as(lit < 2 ? MADE.glow : MADE.rubber, lit === 0 ? [0.10, 0.85, 0.30] : lit === 1 ? [0.95, 0.52, 0.08] : [0.12, 0.125, 0.13], 0.9)
    if (lit < 2) clay.box(x - 0.014, x + 0.014, y - 0.004, y, z - 0.010, z + 0.010, 'Y')
    else clay.rod([x, y, z], [x + 0.008, y - 0.022, z], 0.0035, 6)
  }
  as(MADE.glow, [0.75, 0.60, 0.42], 0.8)
  clay.within([DOME_LAMP[0], roof(-0.25) - 0.005, 0], [1, 0, 0], [0, -1, 0], [0, 0, -1], () => clay.lathe([[0.07, 0], [0.066, 0.012], [0.04, 0.02], [0, 0.022]], 16))
  yield
  // At one's back, where whoever is brought lies: a stretcher with its blanket, a bag, and two bottles on the wall.
  as(MADE.iron, GREY, 0.35)
  clay.box(-1.25, 0.12, -0.46, -0.41, -0.60, -0.08, '')
  as(MADE.cloth, [0.42, 0.05, 0.03], 0.45)
  clay.net(12, 14, (i, j) => { const u = i / 12, v = j / 14; return { p: [-1.20 + v * 1.0, -0.33 - 0.09 * abs(u - 0.5) ** 3 * 8 + 0.012 * sin(v * 19 + u * 7), -0.62 + u * 0.56], u: u * 0.56, v } }, true)
  as(MADE.cloth, [0.46, 0.10, 0.02], 0.4)
  clay.box(-1.12, -0.76, -0.62, -0.30, 0.12, 0.46, 'y')
  as(MADE.paint, [0.60, 0.61, 0.60], 0.5)
  for (const x of [-1.0, -0.82]) clay.within([x, -0.42, 0.655], [1, 0, 0], [0, 1, 0], [0, 0, 1], () => clay.lathe([[0.058, 0], [0.058, 0.44], [0.045, 0.49], [0.016, 0.51], [0.016, 0.55], [0, 0.55]], 14))
  yield
  // The door: its handle, and the string to hold on to over it.
  for (const s of [-1, 1]) {
    as(MADE.iron, [0.17, 0.175, 0.18], 0.7)
    sweep([skin(0.40, 0.395, s, -0.05), skin(0.48, 0.40, s, -0.09), skin(0.78, 0.40, s, -0.09), skin(0.86, 0.395, s, -0.05)].map(([x, y, z]): Vec3 => [x, y, z]), () => 0.011, 8)
    as(MADE.rubber, [0.05, 0.052, 0.056], 0.6)
    sweep([skin(0.62, 0.835, s, -0.05), skin(0.66, 0.825, s, -0.10), skin(0.90, 0.825, s, -0.10), skin(0.95, 0.835, s, -0.05)].map(([x, y, z]): Vec3 => [x, y, z]), () => 0.012, 8)
  }
  if (!festive) return
  // Somebody has hung a small ball of the tree from the middle post.
  as(MADE.rope, [0.5, 0.4, 0.1])
  clay.rod([1.36, 0.50, 0], [1.36, 0.395, 0], 0.0012, 4)
  as(MADE.brass, [1.1, 0.35, 0.28])
  clay.net(14, 10, (i, j) => { const a = (i / 14) * PI * 2, b = (j / 10) * PI; return { p: [1.36 + sin(b) * cos(a) * 0.021, 0.372 - cos(b) * 0.021, sin(b) * sin(a) * 0.021], u: a, v: b } }, true)
}
