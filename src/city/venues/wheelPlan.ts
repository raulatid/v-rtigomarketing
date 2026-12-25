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

/** Its axle over the ground, and which way the avenue runs there. Fifty-eight metres, twice the one that comes to Murcia: at its size it was a toy among the roofs (`noria-en-primera-persona.md`). */
export const WHEEL = { x: -370, z: 155.1, along: -0.2, hub: 31, radius: 26.6, cabins: 42 } as const
export const TURN = (PI * 2) / WHEEL.cabins
/** Where the platform is, for the turn of a cabin. */
export const LOW = -PI / 2
/** The rims: the one the cabins hang from and the one inside it, how thick, and how far from the middle of the axle. The inner one passes under the windows of the cabin at the top, and not before them. */
export const RIM = { outer: WHEEL.radius, inner: WHEEL.radius - 2.7, aside: 1.36, thick: 0.17, thin: 0.11 } as const
/** The spokes: from the axle, wide apart, to the rim. */
export const SPOKE = { from: 1.7, wide: 2.6, thick: 0.075 } as const
/** Its leds: metres from one to the next, from where to where a spoke carries them, and how much of a wave there is along it, in radians. */
export const LED = 0.2, LIT = { from: SPOKE.from + 0.4, to: WHEEL.radius - 0.3 } as const, WAVE = 5.4
/** A cabin is drawn to the measures of one for six, and stands this much larger: to be more than a dot from the city, and the same room from inside, with the eyes in the same place of it. */
export const SIZE = 1.25
/**
 * A cabin as it is drawn, from the pin it hangs by: half its width along the avenue and along the axle, and downwards the top of
 * its roof, its ceiling, the top and the bottom of its windows, its floor and its underside.
 */
export const DRAWN = { half: 0.84, deep: 0.8, roof: -0.21, ceiling: -0.42, lintel: -0.5, sill: -1.55, floor: -2.08, foot: -2.17, door: 0.4 } as const
/** How thick its walls and its posts are. */
export const FRAME = 0.055
/** And as it hangs. It fits between the rims, and by a hand's breadth over the platform. */
export const CABIN = Object.fromEntries(Object.entries(DRAWN).map(([name, metres]) => [name, metres * SIZE])) as Readonly<Record<keyof typeof DRAWN, number>>
/** The top of the platform, half its length and half its width, and half the way in through its rail. */
export const PLATFORM = 1.62, DECK = { wide: 14, long: 5.6, way: 2.4 } as const
/** Where a leg is at a height: along the avenue and along the axle. */
const FOOT = 1.2, legAt = (y: number): [number, number] => { const t = (WHEEL.hub - y) / (WHEEL.hub - FOOT); return [0.6 + 12.9 * t, 3.5 + 4.1 * t] }
/** What holds it, a side: two legs, two ties from one to the other and a cross between them. How thick each is. */
export const LEGS: readonly { from: Vec3; to: Vec3; thick: number }[] = [-1, 1].flatMap((side) => {
  const at = (y: number, end: number): Vec3 => { const [u, w] = legAt(y); return [u * end, y, w * side] }
  return [
    ...[-1, 1].map((end) => ({ from: at(WHEEL.hub, end), to: at(FOOT, end), thick: 0.56 })),
    ...[11, 21].map((y) => ({ from: at(y, -1), to: at(y, 1), thick: 0.2 })),
    ...[-1, 1].map((end) => ({ from: at(11, end), to: at(21, -end), thick: 0.12 })),
  ]
})

/** The great figs between it and the river (`KNOWN` in `../trees.ts`): where, how wide and how tall. */
export const FIGS: readonly (readonly [number, number, number, number])[] = [[8.2, 14.5, 6.4, 11.6], [-12.6, 18.3, 5.5, 11.6], [-20.5, 19.9, 6.2, 11.6], [24.8, 8.3, 6.4, 11.6]]

/** From the wheel's own metres to the city's and back. */
export const toCity = ([u, y, w]: Vec3): [number, number, number] => { const c = cos(WHEEL.along), s = sin(WHEEL.along); return [WHEEL.x + u * c + w * s, y, WHEEL.z - u * s + w * c] }
export const toWheel = ([x, y, z]: Vec3): [number, number, number] => { const c = cos(WHEEL.along), s = sin(WHEEL.along), dx = x - WHEEL.x, dz = z - WHEEL.z; return [dx * c - dz * s, y, dx * s + dz * c] }
/** The pin a cabin hangs by, for its turn. */
export const pinAt = (turn: number): [number, number, number] => [cos(turn) * WHEEL.radius, WHEEL.hub + sin(turn) * WHEEL.radius, 0]

// --- How it turns ------------------------------------------------------------------------------------------------------------
/** Radians a second: a whole turn in two minutes for whoever looks at it, and in less than one for whoever is on it, who has come for the views. */
export const PACE = 0.052, RIDE = (PI * 2) / 50
/** It takes its time at the top and makes it up below. */
export const rideAt = (turn: number): number => RIDE * (1 - 0.2 * sin(turn))
/** How soon it takes up another pace, in radians a second: it weighs three hundred tons, and nobody should be thrown off the bench. */
const HASTE = 0.95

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
export const EYES = -0.95 * SIZE
/** Standing on the platform. */
export const STANDING = PLATFORM + 1.65
/**
 * Where the eyes are, looking one way: back from the window one looks through, so that its frame is in the picture; on a screen that
 * stands upright, by the glass, because there a frame would leave little of the city. `lean`: towards the door, or away from it.
 */
export function seated(yaw: number, upright: boolean, lean = 0): [number, number, number] {
  const back = (upright ? -0.17 : 0.36) * SIZE, room = CABIN.deep - 0.47
  return [-sin(yaw) * back, EYES, max(-room, min(room, lean - cos(yaw) * back * 0.9))]
}
export const smooth = (t: number): number => { const k = max(0, min(1, t)); return k * k * (3 - 2 * k) }
/** What there is to look at: the cathedral with the river beside it, and the footbridge over the weir. Radians, from the axle towards the avenue. The tower itself is at 2.17: to the left of the picture on the way up, for the river to be in it too. */
export const SIGHTS = { cathedral: 1.93, bridge: 5.67 } as const
/** Radians from the platform, for the turn of a cabin: half a turn at the top. */
const since = (turn: number): number => (((turn - LOW) % (PI * 2)) + PI * 2) % (PI * 2)
/**
 * Where whoever has not taken hold of the view looks, for the turn of the cabin: the cathedral all the way up; at the top the roofs, with
 * the tower at the side of them, clear of the next cabin; then round by the market and the Malecón on the way down, by the footbridge and
 * the river, and at the bottom the next cabin again with the cathedral behind it, as on sitting down. Always the same way round, and never faster than one turns one's head. `upright`:
 * a screen that shows less to the sides keeps the tower nearer the middle. `first`: just sitting down, with the cathedral ahead; on such a
 * screen, at the next cabin, that would be cut in half, until it has gone up out of the picture.
 */
export function gazeAt(turn: number, upright = false, first = false): { yaw: number; pitch: number } {
  const { cathedral, bridge } = SIGHTS, whole = PI * 2, t = since(turn), over = upright ? 0.32 : 0.5
  const round = (at: number): number => cathedral + over * smooth((at - 1.5) / 1.6) + (bridge - cathedral - over) * smooth((at - 3.12) / 1.85) + (cathedral + whole - bridge) * smooth((at - 4.85) / 1.8)
  return { yaw: first && t < 2 ? cathedral - (upright ? 0.35 * (1 - smooth((t - 0.2) / 0.8)) : 0) : t < 2 ? round(t + whole) - whole : round(t), pitch: 0.085 * cos(t) - 0.03 }
}
/** And how far one leans to see it: on the way up towards the door, or the tower would be behind the corner post, and at the top to the other window, or a spoke of the wheel and the next cabin would be before it. */
export const leanAt = (turn: number): number => { const t = since(turn); return 0.4 * smooth((t - 0.4) / 0.7) - 1.12 * smooth((t - 1.8) / 1.1) + 0.72 * smooth((t - 3.6) / 1) }

// --- The way in --------------------------------------------------------------------------------------------------------------
/** Where one gets to, on the steps: so far to one side, and so far out. */
export const GATE = [2, 7.4] as const
/** From the gate: before the cabin that waits, to its door and through it, ducking, to the bench. `side`: by which end of the platform one comes. */
export const wayIn = (side: number, upright: boolean, yaw: number): Vec3[] => {
  const pin = pinAt(LOW), seat = seated(yaw, upright)
  return [[side * GATE[0], STANDING, GATE[1]], [side * 1.1, STANDING - 0.04, 3.9], [side * 0.05, pin[1] + EYES + 0.05, 1.4], [seat[0], pin[1] + seat[1], seat[2]]]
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
  const from = toWheel(eye), near = from[0] >= 0 ? 1 : -1, share = min(1, hypot(from[0], from[1] - STANDING, from[2] - GATE[1]) / 260)
  const ways = [near, -near].flatMap((side) => WAYS.map((way) => ({ side, last: [(side * way[0]) / share, way[1] / share, way[2] / share] as const })))
  const { side, last } = ways.find(({ side: one, last: way }) => clearFlight(from, [one * GATE[0], STANDING, GATE[1]], way)) ?? ways.at(-1)!
  const at = toCity([side * GATE[0], STANDING, GATE[1]]), [ox, , oz] = toCity([0, 0, 0]), [fx, fy, fz] = toCity(last)
  return {
    at, look: toCity([side * 0.2, STANDING - 0.15, 0]), from: [fx - ox, fy, fz - oz],
    spot: { x: WHEEL.x, z: WHEEL.z, radius: WHEEL.radius + 2, height: WHEEL.hub + WHEEL.radius }, light: [0.6, 0.78, 1], sign: [0.6, 0.78, 1],
  }
}
/** By where the last stretch may come, the most natural first. */
const WAYS: readonly Vec3[] = [[2, 14, 40], [3, 30, 40], [25, 40, 70], [40, 60, 45], [60, 85, 30], [2, 60, 60], [2, 80, 70], [2, 110, 70], [2, 150, 70], [100, 150, 110], [2, 150, 110], [2, 150, 5], [80, 150, 150], [25, 150, 70], [2, 330, 80], [2, 330, -40]]
/** The flight of `visits.ts`, in the wheel's metres: whether it leaves the wheel, its legs and the figs alone. */
export function clearFlight(from: Vec3, gate: Vec3, last: Vec3): boolean {
  const away = hypot(gate[0] - from[0], gate[1] - from[1], gate[2] - from[2]), share = min(1, away / 260)
  const p1: Vec3 = [from[0] + (gate[0] - from[0]) * 0.3, from[1] + min(30, away * 0.06), from[2] + (gate[2] - from[2]) * 0.3], p2: Vec3 = [gate[0] + last[0] * share, gate[1] + last[1] * share, gate[2] + last[2] * share]
  for (let i = 0; i <= 240; i += 1) {
    const t = i / 240, k = 1 - t, q = (c: number): number => k * k * k * from[c]! + 3 * k * k * t * p1[c]! + 3 * k * t * t * p2[c]! + t * t * t * gate[c]!, u = q(0), y = q(1), w = q(2)
    if (abs(w) < 3 && hypot(u, max(0, y - WHEEL.hub)) < WHEEL.radius + 2.2) return false
    if (abs(w) < 10 && y < WHEEL.hub + 4 && LEGS.some(({ from: a, to: b, thick }) => between([u, y, w], a, b) < thick + 1)) return false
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
  // Between its faces the legs are further than any answer that matters.
  if (abs(w) > 2.2 && up < 2) for (const { from, to, thick } of LEGS) least = min(least, between(p, from, to) - thick)
  for (const [at, out, wide, tall] of FIGS) least = min(least, y < tall * 0.6 ? hypot(u - at, w - out) - wide : hypot(u - at, w - out, (y - tall * 0.6) * (wide / (tall * 0.4))) - wide)
  if (r < RIM.outer) {
    const spoke = (Math.round((atan2(up, u) - angle) / TURN - 0.5) + 0.5) * TURN + angle, c = cos(spoke), s = sin(spoke), side = w < 0 ? -1 : 1
    // And the bar that ties the inner rims, where it meets them.
    if (abs(w) < RIM.aside) least = min(least, hypot(u - c * RIM.inner, up - s * RIM.inner) - 0.09)
    least = min(least, between(p, [c * SPOKE.from, WHEEL.hub + s * SPOKE.from, side * SPOKE.wide], [c * RIM.outer, WHEEL.hub + s * RIM.outer, side * RIM.aside]) - 0.17)
  }
  // Of the cabins, those about it: the rest are further than any answer that matters. They hang, so those over a point come first.
  const about = Math.round((atan2(up + 1.2 * SIZE, u) - angle) / TURN)
  for (let i = about - 3; i <= about + 3; i += 1) {
    if ((i - mine) % WHEEL.cabins === 0) continue
    const [pu, py] = pinAt(angle + i * TURN), dx = max(0, abs(u - pu) - CABIN.half), dy = max(0, y - py - CABIN.roof, py + CABIN.foot - y), dz = max(0, abs(w) - CABIN.deep)
    // The pin itself goes from rim to rim.
    least = min(least, hypot(dx, dy, dz) || -0.1, hypot(u - pu, y - py, max(0, abs(w) - RIM.aside)) - 0.08)
  }
  return least
}
/** Seconds the way out takes, and how far straight out of the window it goes. */
export const GOES = 4.2, FAR = 13
/** From where one sees it whole, having gone out by a window: over the river, over the avenue, or over the Malecón, higher than the mast of its footbridge. Further on an upright screen, that shows less to the sides. */
export function vantage({ out: [du, dw] }: Exit, upright: boolean): Vec3 {
  const far = upright ? 1.36 : 1
  return dw > 0 ? [18 * far, 36, 82 * far] : dw < 0 ? [14 * far, 66, -82 * far] : du > 0 ? [58 * far, 36, 60 * far] : [-64 * far, 42, 52 * far]
}
/** From the pin, how far along the way out one is: through a window, straight on, and then to where the whole wheel is in the picture. `pin`: where it is by then. */
export function leaving(from: Vec3, by: Exit, t: number, pin: Vec3, upright: boolean): [number, number, number] {
  const through = smooth(t / 0.2), out = smooth((t - 0.06) / 0.6), away = smooth((t - 0.2) / 0.8) ** 1.25, rise = smooth((t - 0.18) / 0.62), [du, dw] = by.out, far = FAR * out * (0.35 + 0.65 * out), pane = du ? CABIN.half : CABIN.deep, whole = vantage(by, upright)
  // To the middle of the pane, and from there straight on.
  const at: Vec3 = [du ? 0 : by.aside, EYES + 0.1, dw ? 0 : by.aside], ahead = max(far, pane * through * 0.6), astray = by.astray * far
  const on: Vec3 = [from[0] + (at[0] - from[0]) * through + du * ahead + dw * dw * astray, from[1] + (at[1] - from[1]) * through + 3.2 * out * out, from[2] + (at[2] - from[2]) * through + dw * ahead + du * du * astray]
  // On the side of the avenue up before back: there are roofs behind.
  return on.map((c, i) => c + (whole[i]! - pin[i]! - c) * (i === 1 && dw < 0 ? rise : away)) as [number, number, number]
}
export interface Exit { out: readonly [number, number]; /** How far to one side of the middle of the window. */ aside: number; /** And how much of the way it goes to that side once out, for what stands before the window. */ astray: number }
/** Room enough, in metres. */
const ROOMY = 0.6
/** By which window: the nearest to where one is looking of those with room outside, or the one with most of it. The wheel slows down meanwhile, from the pace of whoever rides to its own. */
export function wayOut(turn: number, yaw: number, from: Vec3, upright: boolean): Exit {
  const exits = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).flatMap((out) => (out[1] === 1 ? [-0.25, 0.25] : [0, -0.25, 0.25, -0.45, 0.45]).flatMap((aside) => [0, -0.5, 0.5, -1, 1, -2, 2].map((astray) => (
    { exit: { out, aside, astray } as Exit, wish: 0.4 * (sin(yaw) * out[0] + cos(yaw) * out[1]) - abs(aside) * 0.2 - abs(astray) * 0.2 }
  )))).sort((a, b) => b.wish - a.wish)
  let best = exits[0]!.exit, score = -Infinity
  for (const { exit, wish } of exits) {
    let room = Infinity
    // Further on there is no iron left to meet.
    for (const pace of [PACE, rideAt(turn)]) for (let i = 7; i <= 140 && room * 8 + wish > score; i += 1) { const t = i / 220, now = turn + pace * GOES * t, pin = pinAt(now), [a, b, c] = leaving(from, exit, t, pin, upright); room = min(room, clearance([pin[0] + a, pin[1] + b, c], now, 0)) }
    const mark = min(room, ROOMY) * 8 + wish
    if (mark > score) { score = mark; best = exit }
    // The rest are further from where one looks, and room is not going to win for them.
    if (room >= ROOMY) break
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
    const pull = 9.81 / (1.7 * SIZE)
    // Dampers: a real one would swing five times as much.
    this.leaning += (-pull * this.lean - 0.75 * this.leaning - (0.18 * push) / (1.7 * SIZE) + 0.034 * gust * sin(now * 1.27) * sin(now * 0.31 + 1)) * elapsed
    this.rolling += (-pull * 1.15 * this.roll - 0.7 * this.rolling + 0.03 * gust * sin(now * 1.61 + 2) * sin(now * 0.23)) * elapsed
    this.lean = max(-0.05, min(0.05, this.lean + this.leaning * elapsed))
    this.roll = max(-0.03, min(0.03, this.roll + this.rolling * elapsed))
  }
}
