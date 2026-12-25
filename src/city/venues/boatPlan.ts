/**
 * The numbers of the boat on the Segura: how the water runs between its banks, what stands in it, and how a hull of five metres goes
 * along it. No drawing here. In the city's metres; a heading of zero looks east and grows towards the south, which is to the right.
 */
import type { Point } from '../landmarks/ring'
import { BANKS, bankOf, CROSSED, OLD, type Span, WEIR } from '../landmarks/riverPlan'

const { abs, min, max, hypot, cos, sin, atan2, exp, sqrt, sign, PI } = Math
const clamp = (v: number, a: number, b: number): number => max(a, min(b, v))
export const wrap = (a: number): number => atan2(sin(a), cos(a))
export const smooth = (t: number): number => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k) }

/** The boat: half its length and half its beam, how high over the water the eyes are of whoever sits at its wheel, and how far behind its middle. */
export const HULL = { half: 2.55, beam: 0.92, eyes: 1.42, seat: -0.62 } as const
/** Half its width at the rail, and how high the rail is over the water, by how far ahead of its middle. */
export const beam = (x: number): number => { const u = x / HULL.half, fore = max(0, (u + 0.1) / 1.1), aft = max(0, (-0.1 - u) / 0.9); return HULL.beam * (1 - 0.985 * fore ** 2.5) - 0.2 * aft * aft }
export const sheer = (x: number): number => { const u = x / HULL.half, fore = max(0, (u + 0.1) / 1.1), aft = max(0, (-0.1 - u) / 0.9); return 0.5 + 0.33 * fore * fore + 0.07 * aft * aft }
/** Metres a second, all it does and what it does with nobody hurrying it. */
export const TOP = 11, CRUISE = 0.52
/** Where it is boarded: beside the sardine, with the old bridge and the wheel before it. */
export const BERTH = { x: -146, z: 212.5 } as const

/** What stands in the water: from one point to another, and how thick. */
export type Block = readonly [number, number, number, number, number]
export const BLOCKS: readonly Block[] = [
  // The sardine, whole: what is under the water too.
  [-189.4, 198.9, -166.5, 202.1, 1.25],
  // The pier of the old bridge with its two cutwaters.
  [-256.6, 181.7, -271.6, 185.3, 2.5],
  // The row of legs of the Miguel Caballero, the two piers of the old one at the hospital, and those of the iron one of 1903.
  row(CROSSED.caballero, 0.45, 4.6, 0.5), row(CROSSED.hospitalOld, 0.33, 0.5, 1.45), row(CROSSED.hospitalOld, 0.68, 0.5, 1.45),
  row(CROSSED.nuevo, 4.6 / 55.15, 3.05, 1.25), row(CROSSED.nuevo, 1 - 4.6 / 55.15, 3.05, 1.25),
  // The boats tied under the south wall, and the one with the awning.
  [-337.5, 217.4, -309, 212.2, 2.2],
  [-101.3, 237.2, -106.7, 248, 1.9],
]
/** What holds up a bridge: `u` of the way over it from its north end, as far as `d` metres to each side of its axis, and `r` thick. */
function row({ from, to }: Span, u: number, d: number, r: number): Block {
  const l = hypot(to[0] - from[0], to[1] - from[1]), tx = (to[0] - from[0]) / l, tz = (to[1] - from[1]) / l, x = from[0] + tx * u * l, z = from[1] + tz * u * l
  return [x - tz * d, z + tx * d, x + tz * d, z - tx * d, r]
}

/** The two lines of floats, north end first: under the weir, where the water is white; and where the river leaves the city for its canes. */
export const FLOATS: readonly (readonly [Point, Point])[] = [
  [[WEIR[0]![0] + 24, 184.4], [WEIR[7]![0] + 24.6, 222.4]],
  [[1311, 153.6], [1316, 189.4]],
]
/** Metres from a line of floats at which the bow stays. */
const SHORT = 3.4

/** From the foot of the wall to where the boat may come: past the bank and the reeds along it (`boatBanks.ts`), that do not grow under a bridge. */
const edge = (bank: number, x: number): number => {
  const under = [OLD, ...Object.values(CROSSED)].some(({ from, to, half }) => x > min(from[0], to[0]) - half - 7 && x < max(from[0], to[0]) + half + 7)
  return bank * 1.12 + (bank > 1.2 && !under ? 1.25 : 0.35)
}

export interface Station { x: number; z: number; /** The way downstream. */ way: number; /** Clear water to each side. */ north: number; south: number }
const EVERY = 6, FIRST = -378, LAST = 1332

/** The channel, from the weir to where the map ends, by how far down it one is. */
export class Channel {
  private readonly rows: (Station & { s: number })[] = []
  /** As far as the floats let one go, at either end. */
  readonly ends: readonly [number, number]

  constructor(ring: readonly Point[]) {
    const at = (x: number): readonly [number, number] => {
      let north = Infinity, south = -Infinity
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length]!
        if (a[0] > x === b[0] > x) return
        const z = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
        north = min(north, z)
        south = max(south, z)
      })
      return [north, south]
    }
    const banks = Array.from({ length: Math.floor((LAST - FIRST) / EVERY) + 1 }, (_, i) => {
      const x = FIRST + i * EVERY, [north, south] = at(x)
      return { x, north: north + edge(bankOf(x, BANKS.north), x), south: south - edge(bankOf(x, BANKS.south), x) }
    })
    // The middle of the water, without the corners of the map.
    const middle = banks.map((_, i) => {
      let sum = 0, all = 0
      for (let k = -9; k <= 9; k += 1) { const b = banks[i + k]; if (!b) continue; const w = 10 - abs(k); sum += ((b.north + b.south) / 2) * w; all += w }
      return sum / all
    })
    let s = 0
    banks.forEach(({ x, north, south }, i) => {
      const a = max(0, i - 1), b = min(banks.length - 1, i + 1), way = atan2(middle[b]! - middle[a]!, banks[b]!.x - banks[a]!.x), z = middle[i]!
      if (i) s += hypot(EVERY, z - middle[i - 1]!)
      this.rows.push({ s, x, z, way, north: (z - north) * cos(way), south: (south - z) * cos(way) })
    })
    const reach = ([[ax, az], [bx, bz]]: readonly [Point, Point]): number => this.find((ax + bx) / 2, (az + bz) / 2).s
    this.ends = [reach(FLOATS[0]!) + SHORT + HULL.half, reach(FLOATS[1]!) - SHORT - HULL.half]
  }
  get length(): number { return this.rows[this.rows.length - 1]!.s }

  at(s: number): Station {
    const { rows } = this
    let i = clamp(Math.floor(s / (this.length / (rows.length - 1))), 0, rows.length - 2)
    while (i > 0 && rows[i]!.s > s) i -= 1
    while (i < rows.length - 2 && rows[i + 1]!.s < s) i += 1
    const a = rows[i]!, b = rows[i + 1]!, t = clamp((s - a.s) / (b.s - a.s), 0, 1), mix = (p: number, q: number): number => p + (q - p) * t
    return { x: mix(a.x, b.x), z: mix(a.z, b.z), way: mix(a.way, b.way), north: mix(a.north, b.north), south: mix(a.south, b.south) }
  }
  /** Where a point of the city is: down the channel, and to the south of its middle. */
  find(x: number, z: number): { s: number; d: number; here: Station } {
    const { rows } = this, near = rows[clamp(Math.round((x - FIRST) / EVERY), 0, rows.length - 1)]!
    let s = near.s, here: Station = near
    for (let k = 0; k < 3; k += 1) { here = this.at(s); s += (x - here.x) * cos(here.way) + (z - here.z) * sin(here.way) }
    s = clamp(s, 0, this.length)
    here = this.at(s)
    return { s, d: (z - here.z) * cos(here.way) - (x - here.x) * sin(here.way), here }
  }
  /** The point `d` metres to the south of its middle. */
  point(s: number, d: number): Point { const { x, z, way } = this.at(s); return [x - sin(way) * d, z + cos(way) * d] }
}

/** From a point to the nearest of one of the blocks: how far off its skin, and the way out of it. */
export function offBlock(x: number, z: number, [ax, az, bx, bz, r]: Block): { far: number; nx: number; nz: number } {
  const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = x - ax - dx * t, pz = z - az - dz * t, far = hypot(px, pz) || 1e-6
  return { far: far - r, nx: px / far, nz: pz / far }
}

/** Three rounds that hold the hull: the bow, the middle and the stern. */
const ROUNDS = [1.75, 0, -1.75] as const, ROUND = 1.02
/** How fast it may still be closing on something, in metres a second for each metre that is left. */
const EASE = 1.15
/** Clear water left on both sides of what it goes round by itself, from its middle; and how far ahead it starts to. */
const BERTHS = 2.7, AHEAD = 46

export interface Asked { /** To the right, -1 to 1. */ aside: number; /** Share of the top speed. */ pace: number; /** Somebody has a hand on it. */ steered: boolean }

/** The hull on the water. */
export class Hull {
  x = BERTH.x
  z = BERTH.z
  heading: number
  /** Its way over the water, which is not quite where it points. */
  vx = 0
  vz = 0
  /** Radians a second. */
  turn = 0
  /** How far over it leans, and how far its bow is up. */
  roll = 0
  pitch = 0
  /** Which way along the river it is bound: 1 downstream. */
  bound: 1 | -1 = -1
  /** How far down the river it is, and off the middle. */
  s: number
  d: number
  /** What its wheel does, whoever moves it. */
  rudder = 0
  /** Seconds before the floats, and whether it is going round there by itself. */
  waited = 0
  round: 0 | 1 | -1 = 0
  /** The line it keeps when nobody steers: metres to the south of the middle. */
  lane: number
  private rolling = 0
  private pitching = 0

  constructor(readonly channel: Channel, readonly blocks: readonly Block[] = BLOCKS) {
    const { s, d, here } = channel.find(this.x, this.z)
    this.s = s
    this.d = this.lane = d
    this.heading = here.way + PI
  }
  /** Forwards, in metres a second. */
  get speed(): number { return this.vx * cos(this.heading) + this.vz * sin(this.heading) }
  /** Metres to the floats it is bound for. */
  get left(): number { return this.bound > 0 ? this.channel.ends[1] - this.s : this.s - this.channel.ends[0] }

  /** Puts it somewhere, still, looking along the river. */
  moor(s: number, lane: number, bound: 1 | -1): void {
    const [x, z] = this.channel.point(s, lane)
    Object.assign(this, { x, z, vx: 0, vz: 0, turn: 0, roll: 0, pitch: 0, s, d: lane, lane, bound, round: 0, waited: 0, rudder: 0, heading: this.channel.at(s).way + (bound > 0 ? 0 : PI) })
  }

  /** The line it should be on there: its own, or the nearest one that goes clear of what stands ahead. */
  clear(lane: number): number {
    const { channel, s, bound } = this, { north, south } = channel.at(s + bound * 16)
    let at = lane
    for (const [ax, az, bx, bz, r] of this.blocks) {
      const a = channel.find(ax, az), b = channel.find(bx, bz), first = (min(a.s, b.s) - s) * bound, last = (max(a.s, b.s) - s) * bound
      if (min(first, last) - r > AHEAD || max(first, last) + r < -HULL.half - 1) continue
      const low = min(a.d, b.d) - r - BERTHS, high = max(a.d, b.d) + r + BERTHS
      if (at <= low || at >= high) continue
      // By the side it is nearer to, if there is a way there.
      const up = low > -north + 1.6, down = high < south - 1.6
      at = up && (!down || at - low < high - at) ? low : high
    }
    return clamp(at, -north + 2.4, south - 2.4)
  }

  step(elapsed: number, { aside, pace, steered }: Asked): void {
    const { channel } = this, { way } = channel.at(this.s), along = cos(this.heading - way)
    if (!this.round && abs(along) > 0.12) this.bound = along > 0 ? 1 : -1
    const { left } = this, stopped = left < 2.4 && abs(this.speed) < 0.9
    // Before the floats: a breath, and round.
    this.waited = stopped && pace >= 0 && abs(aside) < 0.25 ? this.waited + elapsed : 0
    if (this.waited > 1.5) { this.round = (this.d * this.bound > 0 ? -1 : 1); this.waited = 0 }
    if (this.round && ((steered && abs(aside) > 0.25) || pace < 0)) this.round = 0

    let want: number
    if (this.round) {
      const off = wrap(way + (this.bound > 0 ? PI : 0) - this.heading)
      if (abs(off) < 0.3) { this.bound = this.bound > 0 ? -1 : 1; this.round = 0; this.lane = this.d; want = 0 }
      // Always round the same way, until it points back.
      else want = this.round * min(1, abs(off) * 1.4 + 0.25)
    } else if (abs(aside) > 0.02) { want = aside; this.lane = this.d }
    else {
      const ahead = 11 + max(0, this.speed) * 1.5, lane = this.clear(this.lane), [tx, tz] = channel.point(clamp(this.s + this.bound * ahead, 0, channel.length), lane)
      want = pace < 0 ? 0 : clamp(wrap(atan2(tz - this.z, tx - this.x) - this.heading) * 1.9, -0.8, 0.8)
    }
    this.rudder += (want - this.rudder) * (1 - exp(-elapsed * (abs(aside) > 0.02 ? 9 : 3.2)))

    // It turns with the water that goes by its rudder; and on the spot, if asked, as with an oar.
    const { speed } = this, bite = 0.42 + 0.42 * min(1, abs(speed) / 4) - 0.14 * min(1, max(0, speed - 5) / 6)
    this.turn += (this.rudder * bite * (speed < -0.4 ? -1 : 1) - this.turn) * (1 - exp(-elapsed * 2.6))
    this.heading = wrap(this.heading + this.turn * elapsed)

    const c = cos(this.heading), q = sin(this.heading), wanted = this.round ? min(1.5, max(pace, 0.1) * TOP) : pace * TOP * (1 - 0.25 * abs(this.rudder) * min(1, max(0, speed) / 5))
    let go = this.vx * c + this.vz * q, slide = this.vz * c - this.vx * q
    const before = go
    go += clamp(wanted - go, -3.4 * elapsed, 2.3 * elapsed)
    slide *= exp(-elapsed * 1.7)
    this.vx = go * c - slide * q
    this.vz = go * q + slide * c
    this.hold(elapsed)
    this.x += this.vx * elapsed
    this.z += this.vz * elapsed
    const at = channel.find(this.x, this.z)
    this.s = at.s
    this.d = at.d
    this.lean(elapsed, (this.speed - before) / max(elapsed, 1e-3))
  }

  /** What it may not go through slows it before it gets there, and turns its bow along. */
  private hold(elapsed: number): void {
    const { channel } = this, c = cos(this.heading), q = sin(this.heading)
    const keep = (far: number, nx: number, nz: number, arm: number): void => {
      const closing = -(this.vx * nx + this.vz * nz), most = EASE * max(0, far)
      if (closing > most) { this.vx += nx * (closing - most); this.vz += nz * (closing - most) }
      if (far < 0) { const out = -far * min(1, elapsed * 16); this.x += nx * out; this.z += nz * out }
      // The bow is turned away from it, by the side it leans to already.
      if (arm > 0 && far < 1.6) { const side = nz * c - nx * q, lean = abs(side) < 0.05 ? 0.05 * (sign(side) || 1) : side; this.heading += lean * (1.6 - far) * 0.55 * elapsed * min(1, abs(this.speed) + 0.4) }
    }
    for (const arm of ROUNDS) {
      const x = this.x + c * arm, z = this.z + q * arm, { d, here } = channel.find(x, z), tx = cos(here.way), tz = sin(here.way)
      keep(d + here.north - ROUND, -tz, tx, arm)
      keep(here.south - d - ROUND, tz, -tx, arm)
      for (const block of this.blocks) { const { far, nx, nz } = offBlock(x, z, block); if (far < 14) keep(far - ROUND, nx, nz, arm) }
    }
    // The floats: nothing turns it there but the wheel.
    const { way } = channel.at(this.s), tx = cos(way), tz = sin(way)
    for (const [end, back] of [[channel.ends[0], 1], [channel.ends[1], -1]] as const) {
      const far = max(0, (this.s - end) * back), closing = -(this.vx * tx + this.vz * tz) * back, most = min(EASE * 0.8 * far, sqrt(3.4 * far))
      if (closing > most) { this.vx += tx * back * (closing - most); this.vz += tz * back * (closing - most) }
    }
  }

  private lean(elapsed: number, push: number): void {
    // Into the turn, as a small one does; and its bow up when it is hurried.
    const roll = clamp(this.turn * this.speed * 0.035, -0.11, 0.11), pitch = clamp(push * 0.012, -0.03, 0.03) + 0.0016 * this.speed
    this.rolling += ((roll - this.roll) * 14 - this.rolling * 4.4) * elapsed
    this.pitching += ((pitch - this.pitch) * 16 - this.pitching * 5) * elapsed
    this.roll += this.rolling * elapsed
    this.pitch += this.pitching * elapsed
  }
}

/** Where one stands still, for whoever asked for no motion: metres down the river, off its middle, and which way it looks. By the point of the city each is at. */
export const STOPS: readonly { at: Point; bound: 1 | -1; yaw: number; say: string }[] = [
  { at: [-146, 212.5], bound: -1, yaw: 0, say: 'En una barca por el Segura, junto a la sardina. Delante, el Puente Viejo y la noria.' },
  { at: [-232, 193], bound: -1, yaw: 0, say: 'Delante de los arcos del Puente Viejo.' },
  { at: [-338, 197], bound: -1, yaw: 0, say: 'Bajo el Malecón, con el azud al fondo. Las boyas no dejan pasar.' },
  { at: [-96, 219], bound: 1, yaw: 0.35, say: 'Río abajo, hacia el puente de Miguel Caballero, con la torre de la catedral a la izquierda.' },
  { at: [96, 306], bound: 1, yaw: 0, say: 'Llegando al Puente Nuevo, de hierro.' },
  { at: [540, 325], bound: 1, yaw: 0, say: 'Entre los arcos blancos del puente del Hospital.' },
  { at: [880, 253], bound: 1, yaw: 0, say: 'Hacia la pasarela de Vistabella.' },
  { at: [1200, 187], bound: 1, yaw: 0, say: 'El puente de La Fica. Detrás, las cañas cierran el río.' },
]

/** What one goes under or by, and at which point of the river. */
export const PASSES: readonly (readonly [number, string])[] = [
  [-264, 'Bajo los arcos del Puente Viejo.'], [-178, 'La sardina del Segura, con su chorro de agua.'], [-67, 'Bajo el puente de Miguel Caballero.'], [157, 'Bajo el Puente Nuevo, el de hierro.'],
  [613, 'Bajo el puente del Hospital.'], [936, 'Bajo la pasarela de Vistabella.'], [1260, 'Bajo el puente de La Fica.'],
]
