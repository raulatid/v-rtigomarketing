/**
 * The wheel in numbers: where it stands, how it turns, what a cabin measures, and where the eyes of whoever rides in it go. No
 * drawing here, so that what cannot be seen to fail (an eye through a beam, a jolt, a cabin that sinks into its platform) can be
 * tried without a picture. What draws it from the city is `../wheel.ts`; what draws it for whoever is on it, `wheelRide*.ts`.
 *
 * Its own metres: `u` along the avenue, `y` over the ground and `w` along the axle, towards the river. A turn grows from `u` up, so
 * what goes up goes up on the side of the cathedral.
 */
import type { Gate } from './venue'

const { PI, sin, cos, abs, min, max, hypot, atan2, floor } = Math
export type Vec3 = readonly [number, number, number]

/** Its axle over the ground, and which way the avenue runs there. */
export const WHEEL = { x: -376, z: 159.5, along: -0.2, hub: 15.7, radius: 12.5, cabins: 30 } as const
export const TURN = (PI * 2) / WHEEL.cabins
/** Where the platform is, for the turn of a cabin. */
export const LOW = -PI / 2
/** The rims: the one the cabins hang from and the one inside it, how thick, and how far from the middle of the axle. */
export const RIM = { outer: WHEEL.radius, inner: WHEEL.radius - 1.5, aside: 1, thick: 0.09, thin: 0.055 } as const
/** The spokes: from the axle, wide apart, to the rim. */
export const SPOKE = { from: 0.9, wide: 1.7, thick: 0.042 } as const
/**
 * A cabin from the pin it hangs by: half its width along the avenue and along the axle, and downwards the top of its roof, its
 * ceiling, the top and the bottom of its windows, its floor and its underside. It fits between the rims, and by a hand's breadth
 * over the platform.
 */
export const CABIN = { half: 0.84, deep: 0.8, roof: -0.21, ceiling: -0.42, lintel: -0.5, sill: -1.55, floor: -2.08, foot: -2.17, door: 0.4 } as const
/** The top of the platform. */
export const PLATFORM = 0.99
/** The legs, a side: from the axle to the ground, and how thick. */
export const LEGS: readonly { from: Vec3; to: Vec3; thick: number }[] = [-1, 1].flatMap((side) => [
  ...[-6.4, 6.4].map((u) => ({ from: [u * 0.03, WHEEL.hub, side * 2.05] as const, to: [u, 0.9, side * 3.9] as const, thick: 0.3 })),
  { from: [0, WHEEL.hub, side * 2.05] as const, to: [0, 0.9, side * 4.4] as const, thick: 0.2 },
])

/** The great figs between it and the river (`KNOWN` in `../trees.ts`): where, how wide and how tall. */
export const FIGS: readonly (readonly [number, number, number, number])[] = [[13.2, 8.9, 6.4, 11.6], [-7.6, 12.8, 5.5, 11.6], [-15.5, 14.4, 6.2, 11.6]]

/** From the wheel's own metres to the city's and back. */
export const toCity = ([u, y, w]: Vec3): [number, number, number] => { const c = cos(WHEEL.along), s = sin(WHEEL.along); return [WHEEL.x + u * c + w * s, y, WHEEL.z - u * s + w * c] }
export const toWheel = ([x, y, z]: Vec3): [number, number, number] => { const c = cos(WHEEL.along), s = sin(WHEEL.along), dx = x - WHEEL.x, dz = z - WHEEL.z; return [dx * c - dz * s, y, dx * s + dz * c] }
/** The pin a cabin hangs by, for its turn. */
export const pinAt = (turn: number): [number, number, number] => [cos(turn) * WHEEL.radius, WHEEL.hub + sin(turn) * WHEEL.radius, 0]

// --- How it turns ------------------------------------------------------------------------------------------------------------
/** Radians a second: a whole turn in two minutes for whoever looks at it, and in some three quarters of one for whoever is on it, who has come for the views. */
export const PACE = 0.052, RIDE = (PI * 2) / 44
/** It takes its time at the top and makes it up below. */
export const rideAt = (turn: number): number => RIDE * (1 - 0.2 * sin(turn))
/** How soon it takes up another pace, in radians a second: it weighs forty tons, and nobody should be thrown off the bench. */
const HASTE = 1.35

/** What it does by itself, by whoever points at it and by whoever rides: always from the pace it has, so that nothing ever jumps. */
export class Turning {
  /** From nought to a whole turn. */
  angle = 0
  pace: number = PACE
  /** What it is on its way to, given its turn. */
  goal: (angle: number) => number = () => PACE
  private push = 0
  private halt: { from: number; way: number; pace: number; at: number; long: number } | null = null

  /** Brings a cabin to the platform in so many seconds and waits there with it. Answers which one. */
  call(seconds: number): number {
    const long = max(0.4, seconds), ahead = (((LOW - this.angle) % TURN) + TURN) % TURN
    // Far enough for it only to slow down: never back, and never with a jerk.
    let way = ahead
    while (way < this.pace * long * 0.45) way += TURN
    this.halt = { from: this.angle, way, pace: this.pace, at: 0, long }
    this.push = 0
    return this.lowest(this.angle + way)
  }
  /** The one that waits at the platform, or that is on its way to it. */
  get coming(): number { return this.lowest(this.halt ? this.halt.from + this.halt.way : this.angle) }
  /** Which is at the platform, or nearest to it. */
  lowest(angle = this.angle): number { return ((Math.round((LOW - angle) / TURN) % WHEEL.cabins) + WHEEL.cabins) % WHEEL.cabins }
  /** On again, or on at another pace. */
  go(goal: (angle: number) => number): void { this.goal = goal; this.halt = null }
  /** On its way to the platform, or at it. */
  get halted(): boolean { return this.halt !== null }
  get waiting(): boolean { return this.halt !== null && this.halt.at >= this.halt.long }

  step(elapsed: number): void {
    const { halt } = this
    if (halt) {
      halt.at = min(halt.long, halt.at + elapsed)
      const t = halt.at / halt.long, before = this.angle
      this.angle = halt.from + halt.pace * halt.long * t * (1 - t) * (1 - t) + halt.way * t * t * (3 - 2 * t)
      this.pace = elapsed > 0 ? (this.angle - before) / elapsed : this.pace
      if (t >= 1) this.pace = 0
      return
    }
    const wanted = this.goal(this.angle)
    this.push += ((wanted - this.pace) * HASTE * HASTE - 2 * HASTE * this.push) * elapsed
    this.pace = max(0, this.pace + this.push * elapsed)
    this.angle = (this.angle + this.pace * elapsed) % (PI * 2)
  }
}

// --- Whoever is in it --------------------------------------------------------------------------------------------------------
/** Sitting, from the pin. */
export const EYES = -0.95
/** Standing on the platform. */
export const STANDING = PLATFORM + 1.65
/**
 * Where the eyes are, looking one way: back from the window one looks through, so that its frame is in the picture; on a screen that
 * stands upright, by the glass, because there a frame would leave little of the city.
 */
export function seated(yaw: number, upright: boolean): [number, number, number] {
  const back = upright ? -0.17 : 0.36
  return [-sin(yaw) * back, EYES, -cos(yaw) * back * 0.9]
}

export const smooth = (t: number): number => { const k = max(0, min(1, t)); return k * k * (3 - 2 * k) }
/** What there is to look at: the cathedral with the river beside it, and the footbridge over the weir. Radians, from the axle towards the avenue. The tower itself is at 2.17: to the left of the picture on the way up, for the river to be in it too, and in the middle at the top, clear of the next cabin. */
export const SIGHTS = { cathedral: 1.93, bridge: 5.67 } as const
/**
 * Where whoever has not taken hold of the view looks, for the turn of the cabin: the cathedral all the way up and over the top, then
 * round by the snow of the roofs, the market and the Malecón on the way down, and at the bottom by the footbridge and the river to
 * the cathedral again. Always the same way round, and never faster than one turns one's head. `first`: just sitting down, with the cathedral ahead.
 */
export function gazeAt(turn: number, first = false): { yaw: number; pitch: number } {
  const { cathedral, bridge } = SIGHTS, whole = PI * 2, t = (((turn - LOW) % whole) + whole) % whole
  const round = (at: number): number => cathedral + 0.26 * smooth((at - 1.3) / 2) + (bridge - cathedral - 0.26) * smooth((at - 3.25) / 2.25) + (cathedral + whole - bridge) * smooth((at - 5.5) / 2.15)
  return { yaw: first && t < 2 ? cathedral : t < 2 ? round(t + whole) - whole : round(t), pitch: 0.075 * cos(t) - 0.03 }
}

// --- The way in --------------------------------------------------------------------------------------------------------------
/** From the gate: before the cabin that waits, to its door and through it, ducking, to the bench. `side`: by which end of the platform one comes. */
export const wayIn = (side: number, upright: boolean, yaw: number): Vec3[] => {
  const pin = pinAt(LOW), seat = seated(yaw, upright)
  return [[side * 1.9, STANDING, 5.4], [side * 0.92, STANDING - 0.04, 3], [side * 0.05, pin[1] + EYES + 0.05, 1.1], [seat[0], pin[1] + seat[1], seat[2]]]
}
/** Along points, smoothly: a spline with no corners. */
export function along(points: readonly Vec3[], t: number): [number, number, number] {
  const n = points.length - 1, s = max(0, min(1, t)) * n, i = min(n - 1, floor(s)), k = s - i, at = (j: number): Vec3 => points[max(0, min(n, j))]!, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
  return [0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * k + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * k * k + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * k * k * k)) as [number, number, number]
}

/** Seconds the wheel has to bring a cabin to the platform: those of the flight there (`visits.ts`), less a moment. */
export const bringing = (away: number): number => max(1.4, min(4.2, 1.9 + away / 520) - 0.5)

/**
 * The gate, by the end of the platform one comes from. The city's flight (`visits.ts`) ends with a stretch from `from`, and it is
 * chosen so that it goes neither through the wheel nor through the figs: from the river between them, over them, or round one end or the other.
 */
export function gateFrom(eye: Vec3): Gate {
  const from = toWheel(eye), near = from[0] >= 0 ? 1 : -1, share = min(1, hypot(from[0], from[1] - STANDING, from[2] - 5.4) / 260)
  const ways = [near, -near].flatMap((side) => ([[side * 2, 12, 36], [side * 3, 26, 34], [side * 34, 17, 15], [side * 30, 30, 20], [side * 12, 44, 30], [side * 46, 34, 10], [side * 24, 62, 95], [side * 4, 74, 44], [side * 2, 96, 24], [side * 2, 100, 120], [side * 60, 60, 4]] as const).map((way) => ({ side, last: [way[0] / share, way[1] / share, way[2] / share] as const })))
  const { side, last } = ways.find(({ side: one, last: way }) => clearFlight(from, [one * 1.9, STANDING, 5.4], way)) ?? ways.at(-1)!
  const at = toCity([side * 1.9, STANDING, 5.4]), [ox, , oz] = toCity([0, 0, 0]), [fx, fy, fz] = toCity(last)
  return {
    at, look: toCity([side * 0.2, STANDING - 0.15, 0]), from: [fx - ox, fy, fz - oz],
    spot: { x: WHEEL.x, z: WHEEL.z, radius: WHEEL.radius + 2, height: WHEEL.hub + WHEEL.radius }, light: [0.6, 0.78, 1], sign: [0.6, 0.78, 1],
  }
}
/** The flight of `visits.ts`, in the wheel's metres: whether it leaves the wheel, its legs and the figs alone. */
export function clearFlight(from: Vec3, gate: Vec3, last: Vec3): boolean {
  const away = hypot(gate[0] - from[0], gate[1] - from[1], gate[2] - from[2]), share = min(1, away / 260)
  const p1: Vec3 = [from[0] + (gate[0] - from[0]) * 0.3, from[1] + min(30, away * 0.06), from[2] + (gate[2] - from[2]) * 0.3], p2: Vec3 = [gate[0] + last[0] * share, gate[1] + last[1] * share, gate[2] + last[2] * share]
  for (let i = 0; i <= 240; i += 1) {
    const t = i / 240, k = 1 - t, q = (c: number): number => k * k * k * from[c]! + 3 * k * k * t * p1[c]! + 3 * k * t * t * p2[c]! + t * t * t * gate[c]!, u = q(0), y = q(1), w = q(2)
    if (abs(w) < 4.6 && hypot(u, max(0, y - WHEEL.hub)) < WHEEL.radius + 1.6) return false
    if (FIGS.some(([at, out, wide, tall]) => hypot((u - at) / (wide + 0.9), (w - out) / (wide + 0.9), (y - tall * 0.6) / (tall * 0.46 + 0.9)) < 1)) return false
  }
  return true
}

// --- The way out -------------------------------------------------------------------------------------------------------------
const between = (p: Vec3, a: Vec3, b: Vec3): number => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, t = max(0, min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2])))
  return hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t)
}
/** How far a point is from everything of iron, from the figs and from the cabins, in metres; under zero, inside one. `angle`: the wheel's; `mine`: the cabin that does not count. */
export function clearance([u, y, w]: Vec3, angle: number, mine: number): number {
  const p: Vec3 = [u, y, w], up = y - WHEEL.hub, r = hypot(u, up), aside = abs(abs(w) - RIM.aside)
  let least = min(hypot(r - RIM.outer, aside) - RIM.thick, hypot(r - RIM.inner, aside) - RIM.thin, y - PLATFORM)
  for (const { from, to, thick } of LEGS) least = min(least, between(p, from, to) - thick)
  for (const [at, out, wide, tall] of FIGS) least = min(least, y < tall * 0.6 ? hypot(u - at, w - out) - wide : hypot(u - at, w - out, (y - tall * 0.6) * (wide / (tall * 0.4))) - wide)
  if (r < RIM.outer) {
    const spoke = (Math.round((atan2(up, u) - angle) / TURN - 0.5) + 0.5) * TURN + angle, c = cos(spoke), s = sin(spoke), side = w < 0 ? -1 : 1
    least = min(least, between(p, [c * SPOKE.from, WHEEL.hub + s * SPOKE.from, side * SPOKE.wide], [c * RIM.outer, WHEEL.hub + s * RIM.outer, side * RIM.aside]) - 0.12)
  }
  // Of the cabins, those about it: the rest are further than any answer that matters. They hang, so those over a point come first.
  const about = Math.round((atan2(up + 1.2, u) - angle) / TURN)
  for (let i = about - 3; i <= about + 3; i += 1) {
    if ((i - mine) % WHEEL.cabins === 0) continue
    const [pu, py] = pinAt(angle + i * TURN), dx = max(0, abs(u - pu) - CABIN.half), dy = max(0, y - py - CABIN.roof, py + CABIN.foot - y), dz = max(0, abs(w) - CABIN.deep)
    // The pin itself goes from rim to rim.
    least = min(least, hypot(dx, dy, dz) || -0.1, hypot(u - pu, y - py, max(0, abs(w) - RIM.aside)) - 0.05)
  }
  return least
}
/** Seconds the way out takes, and how far it goes. */
export const GOES = 2.7, FAR = 11
/** From the pin, how far along the way out one is: through a window, and then away from it and up. */
export function leaving(from: Vec3, by: Exit, t: number): [number, number, number] {
  const through = smooth(t / 0.3), out = smooth((t - 0.1) / 0.9), [du, dw] = by.out, far = FAR * out * (0.35 + 0.65 * out), pane = du ? CABIN.half : CABIN.deep
  // To the middle of the pane, and from there straight on.
  const at: Vec3 = [du ? 0 : by.aside, EYES + 0.1, dw ? 0 : by.aside], ahead = max(far, pane * through * 0.6), astray = by.astray * far
  return [from[0] + (at[0] - from[0]) * through + du * ahead + dw * dw * astray, from[1] + (at[1] - from[1]) * through + 3.2 * out * out, from[2] + (at[2] - from[2]) * through + dw * ahead + du * du * astray]
}
export interface Exit { out: readonly [number, number]; /** How far to one side of the middle of the window. */ aside: number; /** And how much of the way it goes to that side once out, for what stands before the window. */ astray: number }
/** By which window: the one with most room outside it, and of those the nearest to where one is looking. It slows down meanwhile, from the pace of whoever rides to its own. */
export function wayOut(turn: number, yaw: number, from: Vec3): Exit {
  let best: Exit = { out: [1, 0], aside: 0, astray: 0 }, score = -Infinity
  for (const out of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const aside of out[1] === 1 ? [-0.2, 0.2] : [0, -0.2, 0.2, -0.36, 0.36]) for (const astray of [0, -0.5, 0.5]) {
    const exit = { out, aside, astray }
    let room = Infinity
    const wish = 0.4 * (sin(yaw) * out[0] + cos(yaw) * out[1]) - abs(aside) * 0.2 - abs(astray) * 0.2
    for (const pace of [PACE, rideAt(turn)]) for (let i = 3; i <= 40 && room * 8 + wish > score; i += 1) { const t = i / 40, now = turn + pace * GOES * t, [pu, py] = pinAt(now), [a, b, c] = leaving(from, exit, t); room = min(room, clearance([pu + a, py + b, c], now, 0)) }
    const mark = min(room, 0.45) * 8 + wish
    if (mark > score) { score = mark; best = exit }
  }
  return best
}

// --- How it hangs ------------------------------------------------------------------------------------------------------------
/** A cabin on its pin: it lags when the wheel starts, leads when it stops, and the wind has it a little to one side and the other. */
export class Hanging {
  /** Radians, along the avenue and along the axle. */
  lean = 0
  roll = 0
  private leaning = 0
  private rolling = 0
  private before: number | null = null
  /** `turn`, `pace`: the cabin's; `gust`: 0 to 1. */
  step(elapsed: number, turn: number, pace: number, now: number, gust: number): void {
    // Its pin goes sideways at this pace: what changes of it is what throws the cabin.
    const u = -sin(turn) * pace * WHEEL.radius, push = this.before !== null && elapsed > 0 ? max(-1.2, min(1.2, (u - this.before) / elapsed)) : 0
    this.before = u
    const pull = 9.81 / 1.7
    // Dampers: a real one would swing five times as much.
    this.leaning += (-pull * this.lean - 0.75 * this.leaning - (0.18 * push) / 1.7 + 0.034 * gust * sin(now * 1.27) * sin(now * 0.31 + 1)) * elapsed
    this.rolling += (-pull * 1.15 * this.roll - 0.7 * this.rolling + 0.03 * gust * sin(now * 1.61 + 2) * sin(now * 0.23)) * elapsed
    this.lean = max(-0.05, min(0.05, this.lean + this.leaning * elapsed))
    this.roll = max(-0.03, min(0.03, this.roll + this.rolling * elapsed))
  }
}
