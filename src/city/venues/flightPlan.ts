/**
 * The numbers of the helicopter over Murcia: how high the roofs are under it, how it flies, and the round it makes by itself when nobody
 * touches it. No drawing here. In the city's metres; a heading of zero looks east and grows towards the south, which is to the right.
 */
import { heightOf, MAP_MIN, MAP_SIZE, WALL_FIELDS } from '../format'
import { smooth, wrap } from './boatPlan'
import { CRAFT, PAD, PARKED } from './heliPad'

const { abs, atan2, ceil, cos, exp, floor, hypot, max, min, PI, sin, sqrt } = Math
const clamp = (v: number, a: number, b: number): number => max(a, min(b, v))

/** Metres a second, ahead and up; the pace it flies at with nobody hurrying it; the highest it goes over the streets. */
export const TOP = 46, CLIMB = 9, CRUISE = 0.5, CEILING = 235
/** What stays between its skids and the highest roof about, and the least over a street. */
const CLEAR = 13, LOWEST = 44
/** Metres from the edge of the map at which it begins to be turned back, and at which it is. */
const EDGE = { from: 330, to: 120 } as const

/** What is built by hand and higher than the least it flies at: where, how wide and how high. The cathedral, the Torres Fuertes, the Hispania; and the wheel is the one of `wheelPlan.ts`. */
export const TALL: readonly (readonly [x: number, z: number, r: number, high: number])[] = [
  [-4.8, 0.6, 11, 95], [-2, -4, 30, 64], [-336, -558, 30, 58], [897, -798, 24, 100], [921, -782, 24, 100], [-370, 155, 38, 66], [PAD.x, PAD.z, 15, PAD.y],
]

/** Metres to a side of each square of the map of roofs. */
const SQUARE = 12, ACROSS = ceil(MAP_SIZE / SQUARE)
export class Roofs {
  private readonly high = new Float32Array(ACROSS * ACROSS)

  constructor(walls: Float32Array, tall = TALL) {
    const raise = (x: number, z: number, y: number): void => {
      const i = floor((x - MAP_MIN.x) / SQUARE), j = floor((z - MAP_MIN.z) / SQUARE)
      if (i >= 0 && j >= 0 && i < ACROSS && j < ACROSS) this.high[j * ACROSS + i] = max(this.high[j * ACROSS + i]!, y)
    }
    for (let i = 0; i < walls.length; i += WALL_FIELDS) {
      const x = walls[i]!, z = walls[i + 1]!, dx = walls[i + 2]! - x, dz = walls[i + 3]! - z, y = heightOf(walls[i + 7]!) + 2.5, n = ceil(hypot(dx, dz) / SQUARE)
      for (let k = 0; k <= n; k += 1) raise(x + (dx * k) / max(1, n), z + (dz * k) / max(1, n), y)
    }
    for (const [x, z, r, y] of tall) for (let a = -r; a <= r; a += SQUARE / 2) for (let b = -r; b <= r; b += SQUARE / 2) if (hypot(a, b) <= r) raise(x + a, z + b, y)
  }
  /** The highest within `reach` metres of a point: a rotor needs room to its sides. */
  over(x: number, z: number, reach: number): number {
    const i0 = floor((x - reach - MAP_MIN.x) / SQUARE), i1 = floor((x + reach - MAP_MIN.x) / SQUARE), j0 = floor((z - reach - MAP_MIN.z) / SQUARE), j1 = floor((z + reach - MAP_MIN.z) / SQUARE)
    let most = 0
    for (let j = max(0, j0); j <= min(ACROSS - 1, j1); j += 1) for (let i = max(0, i0); i <= min(ACROSS - 1, i1); i += 1) most = max(most, this.high[j * ACROSS + i]!)
    return most
  }
}

/** Where the round goes: over which point, how high, and what there is to see from it. */
export interface Turn { x: number; z: number; y: number; see?: readonly [number, number, number]; say?: string }
/** From the platform up the river, round the tower of the cathedral, by the Gran Vía to the Plaza Circular and its great tree, out to the Torres Fuertes, and back along the water. */
export const ROUND: readonly Turn[] = [
  { x: 640, z: 206, y: 62 }, { x: 500, z: 262, y: 78 }, { x: 330, z: 250, y: 84, say: 'Río arriba, con la ciudad encendida a la derecha.' }, { x: 170, z: 170, y: 92, see: [0, 60, 0] },
  { x: 60, z: 118, y: 96, see: [0, 66, 0], say: 'La catedral. El helicóptero rodea la torre a la altura de las campanas.' }, { x: -70, z: 104, y: 98, see: [0, 66, 0] }, { x: -128, z: 10, y: 98, see: [0, 66, 0] }, { x: -104, z: -110, y: 98, see: [0, 60, 0] },
  { x: -176, z: -250, y: 96, say: 'Por encima de la Gran Vía, hacia el norte.' }, { x: -226, z: -450, y: 94 }, { x: -272, z: -650, y: 92, see: [-192, 22, -875] }, { x: -302, z: -830, y: 90, see: [-192, 20, -875], say: 'La plaza Circular, con el gran árbol de Navidad.' }, { x: -236, z: -982, y: 92, see: [-192, 20, -875] }, { x: -84, z: -950, y: 94, see: [-192, 20, -875] },
  { x: 190, z: -860, y: 98 }, { x: 520, z: -770, y: 108 }, { x: 720, z: -700, y: 114, see: [912, 60, -788] }, { x: 880, z: -662, y: 118, see: [912, 64, -788], say: 'Las Torres Fuertes, las dos más altas de Murcia.' }, { x: 1030, z: -710, y: 118, see: [912, 64, -788] }, { x: 1062, z: -830, y: 116, see: [912, 64, -788] },
  { x: 1128, z: -660, y: 108 }, { x: 1070, z: -400, y: 98 }, { x: 990, z: -150, y: 88 }, { x: 905, z: 60, y: 80, say: 'De vuelta al río y al helipuerto del Reina Sofía.' }, { x: 815, z: 175, y: 68 }, { x: PAD.x + 42, z: PAD.z - 6, y: 52 },
]
/** A closed line through those points, and through the platform between the last and the first. */
export class Tour {
  readonly length: number
  private readonly rows: { x: number; z: number; y: number; s: number; turn: number }[] = []
  constructor(readonly turns: readonly Turn[] = ROUND) {
    const all = [{ x: PAD.x, z: PAD.z, y: PAD.y + CRAFT.stands }, ...turns, { x: PAD.x, z: PAD.z, y: PAD.y + CRAFT.stands }], at = (i: number): { x: number; z: number; y: number } => all[clamp(i, 0, all.length - 1)]!
    let s = 0
    for (let i = 0; i + 1 < all.length; i += 1) for (let k = 0; k < 12; k += 1) {
      const t = k / 12, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      const bend = (p: number, q: number, r: number, w: number): number => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - w) * t * t + (3 * q - p - 3 * r + w) * t ** 3)
      const one = { x: bend(a.x, b.x, c.x, d.x), z: bend(a.z, b.z, c.z, d.z), y: b.y + (c.y - b.y) * smooth(t), s, turn: i + t }, last = this.rows[this.rows.length - 1]
      if (last) one.s = s += hypot(one.x - last.x, one.z - last.z)
      this.rows.push(one)
    }
    const last = this.rows[this.rows.length - 1]!, end = all[all.length - 1]!
    this.rows.push({ ...end, s: (s += hypot(end.x - last.x, end.z - last.z)), turn: all.length - 1 })
    this.length = s
  }
  at(s: number): { x: number; z: number; y: number; turn: number } {
    const { rows } = this
    let a = 0, b = rows.length - 1
    while (b - a > 1) { const m = (a + b) >> 1; if (rows[m]!.s > s) b = m; else a = m }
    const p = rows[a]!, q = rows[b]!, t = clamp((s - p.s) / (q.s - p.s || 1), 0, 1)
    return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, y: p.y + (q.y - p.y) * t, turn: p.turn + (q.turn - p.turn) * t }
  }
  /** The point of it nearest to one of the city, leaving out where it goes up and comes down. */
  nearest(x: number, z: number): number {
    let best = 0, least = Infinity
    for (const one of this.rows) { if (one.turn < 1 || one.turn > this.turns.length) continue; const far = hypot(one.x - x, one.z - z); if (far < least) { least = far; best = one.s } }
    return best
  }
  /** What is being shown there, and how much one should be looking at it. */
  seen(turn: number): { at: readonly [number, number, number]; much: number } | null {
    const i = floor(turn) - 1, a = this.turns[i], b = this.turns[i + 1], t = turn - floor(turn), at = a?.see ?? b?.see
    if (!at) return null
    return { at: a?.see && b?.see ? (at.map((c, k) => c + (b.see![k]! - c) * smooth(t)) as unknown as readonly [number, number, number]) : at, much: a?.see ? (b?.see ? 1 : 1 - smooth(t * 1.4)) : smooth(t * 1.4 - 0.4) }
  }
}

export interface Asked { /** To the right, -1 to 1. */ aside: number; /** Share of the top speed. */ pace: number; /** Up, -1 to 1. */ lift: number; /** Nobody is flying it. */ alone: boolean }

export class Flight {
  /** The edge of the map is turning it back. */
  edge = false
  x: number = PAD.x
  z: number = PAD.z
  y: number = PAD.y + CRAFT.stands
  heading: number = PARKED
  /** Metres a second, as it goes. */
  vx = 0
  vz = 0
  vy = 0
  /** Radians a second. */
  turn = 0
  /** To the right, and nose up. */
  roll = 0
  pitch = 0
  /** How fast the rotor goes, 0 to 1: it lifts nothing until it is whole. */
  rotor = 0
  /** Where the stick is, whoever holds it: to the right and ahead. */
  stick = { x: 0, y: 0 }
  lever = 0
  /** On the platform; and seconds it has been there. */
  down = true
  rested = 0
  /** How far along the round it is, for whoever is not flying it, or `null`. */
  s: number | null = 0
  /** Somewhere of the city that was pressed: there, and round it. */
  goal: { x: number; z: number } | null = null
  private rolling = 0
  private pitching = 0

  constructor(private readonly roofs: Roofs, readonly tour = new Tour()) {}
  get speed(): number { return this.vx * cos(this.heading) + this.vz * sin(this.heading) }
  /** The lowest it may be over that point, its skids clear of whatever is there. */
  least(x: number, z: number): number {
    // Over the platform it may come down to it.
    const near = hypot(x - PAD.x, z - PAD.z), roof = max(LOWEST, this.roofs.over(x, z, CRAFT.rotor + 7) + CLEAR)
    return PAD.y + CRAFT.stands + max(0, roof - PAD.y - CRAFT.stands) * smooth((near - 4) / 22)
  }
  /** Puts it somewhere, hanging in the air. */
  hang(x: number, z: number, y: number, heading: number): void { Object.assign(this, { x, z, y: max(y, this.least(x, z)), heading, vx: 0, vz: 0, vy: 0, turn: 0, roll: 0, pitch: 0, rotor: 1, down: false, goal: null, s: null }) }

  step(elapsed: number, asked: Asked): void {
    this.rotor = min(1, this.rotor + elapsed / 2.4)
    const ready = this.rotor > 0.97, { heading } = this
    let aside = asked.aside, speed = asked.pace * TOP, height: number | null = null, climb = asked.lift * CLIMB
    if (abs(aside) > 0.05 || abs(asked.lift) > 0.05) this.goal = null
    if (asked.alone && !this.goal) {
      const { tour } = this
      if (this.s === null) this.s = tour.nearest(this.x, this.z)
      if (this.down) {
        // A breath on the platform between one round and the next.
        this.rested += elapsed
        if (this.rested < 1.2 || !ready) return
        this.s = 0
      }
      const here = tour.at(this.s), off = hypot(here.x - this.x, here.z - this.z), left = tour.length - this.s
      // The point it goes after waits for it.
      this.s = min(tour.length, this.s + max(2.5, this.speed * 1.02) * elapsed * clamp(1.6 - off / 40, 0, 1))
      const ahead = tour.at(min(tour.length, this.s + 14 + this.speed * 1.1)), way = atan2(ahead.z - this.z, ahead.x - this.x), wrong = wrap(way - heading)
      const last = left < 46
      aside = last && off < 9 ? clamp(wrap(PARKED - heading) * 0.8, -0.5, 0.5) : clamp(wrong * 1.5, -1, 1)
      // Up first, and then away; and on the way back it arrives before it comes down.
      height = left < 30 ? (off < 5 && hypot(PAD.x - this.x, PAD.z - this.z) < 5 ? PAD.y + CRAFT.stands : PAD.y + 15) : this.s < 40 ? max(here.y, PAD.y + 16) : here.y
      speed = min(21 + clamp((off - 40) * 0.12, 0, 17), 2.6 + max(0, this.y - PAD.y - 6) * 1.4, last ? max(1.6, left * 0.42) : 21) * (1 - 0.45 * min(1, abs(wrong)))
      if (last) {
        // Over the platform it is let down on its mark.
        const [dx, dz] = [PAD.x - this.x, PAD.z - this.z], far = hypot(dx, dz), v = min(5.5, far * 0.5)
        this.drift(elapsed, (dx / (far || 1)) * v, (dz / (far || 1)) * v, 1.3)
        this.go(elapsed, aside, null, height, 0, ready)
        if (this.y <= PAD.y + CRAFT.stands + 0.04 && far < 1.5) { this.down = true; this.rested = 0; this.vx = this.vz = this.vy = 0; this.x += dx * min(1, elapsed); this.z += dz * min(1, elapsed); this.s = 0 }
        return
      }
    } else if (this.goal) {
      const [dx, dz] = [this.goal.x - this.x, this.goal.z - this.z], far = hypot(dx, dz), near = 95
      // Straight to it, and then round it with it to the left.
      const way = atan2(dz, dx) + (far < near * 2.2 ? (PI / 2) * clamp((near * 2.2 - far) / (near * 1.2), 0, 1.25) : 0)
      aside = clamp(wrap(way - heading) * 1.5, -1, 1)
      speed = max(0.3, asked.pace) * TOP * (far < near * 2 ? 0.7 : 1)
      height = max(this.y - 4, 62)
      this.s = null
    } else this.s = null
    if (this.down && !asked.alone) { if (!ready || (asked.lift <= 0.05 && asked.pace <= 0.02)) { this.rested += elapsed; return } climb = max(climb, 5) }
    this.go(elapsed, aside, speed, height, climb, ready)
  }

  /** The body itself: it turns, it tilts to go, and it climbs; and the roofs push it up. */
  private go(elapsed: number, aside: number, speed: number | null, height: number | null, climb: number, ready: boolean): void {
    if (!ready) return
    this.stick.x += (aside - this.stick.x) * (1 - exp(-elapsed * 6))
    const quick = min(1, abs(this.speed) / TOP), before = this.speed
    this.turn += (this.stick.x * (0.62 - 0.22 * quick) - this.turn) * (1 - exp(-elapsed * 2))
    this.heading = wrap(this.heading + this.turn * elapsed + this.hold(elapsed))
    if (speed !== null) {
      // From the ground it goes up before it goes anywhere.
      const clear = smooth((this.y - this.least(this.x, this.z) + 12) / 10)
      this.drift(elapsed, cos(this.heading) * speed * clear, sin(this.heading) * speed * clear, 0.75)
    }
    this.stick.y += (clamp((this.speed - before) / max(elapsed, 1e-3) / 9, -1, 1) - this.stick.y) * (1 - exp(-elapsed * 3))
    // What is under it, and what will be in a moment, before it gets there.
    let least = this.least(this.x, this.z), rise = (least - this.y) * 1.6
    for (const t of [0.8, 1.7, 2.8, 4.2]) { const there = this.least(this.x + this.vx * t, this.z + this.vz * t); rise = max(rise, (there - this.y) / t); least = max(least, there) }
    let up = height === null ? climb : clamp((max(height, least) - this.y) * 0.55, -5.5, CLIMB)
    // Coming down on something it goes slower the nearer it is.
    up = max(up, min(0, -(this.y - this.least(this.x, this.z)) * 0.9))
    if (rise > up) up = min(rise, CLIMB * 1.7)
    if (up > 0) up = min(up, max(0, (CEILING - this.y) * 0.7))
    this.lever += (clamp(up / CLIMB, -1, 1) - this.lever) * (1 - exp(-elapsed * 4))
    this.vy += (up - this.vy) * (1 - exp(-elapsed * 2.6))
    // If it does not get over in time, it waits in front.
    const wall = this.least(this.x + this.vx * 1.1, this.z + this.vz * 1.1) - this.y
    if (wall > 5) { const brake = exp(-elapsed * min(4, wall * 0.22)); this.vx *= brake; this.vz *= brake }
    this.x += this.vx * elapsed
    this.z += this.vz * elapsed
    this.y += this.vy * elapsed
    const under = PAD.y + CRAFT.stands
    if (hypot(this.x - PAD.x, this.z - PAD.z) < 5 && this.y <= under) { this.y = under; this.vy = max(0, this.vy); if (hypot(this.vx, this.vz) < 0.8 && up <= 0) { this.down = true; this.rested = 0 } } else this.down = false
    this.lean(elapsed, (this.speed - before) / max(elapsed, 1e-3))
  }
  private drift(elapsed: number, vx: number, vz: number, soon: number): void {
    const k = 1 - exp(-elapsed * soon), most = 9 * elapsed, dx = (vx - this.vx) * k, dz = (vz - this.vz) * k, l = hypot(dx, dz), share = l > most ? most / l : 1
    this.vx += dx * share
    this.vz += dz * share
  }
  /** Near the edge of the map the air turns it back: how much more to turn. */
  private hold(elapsed: number): number {
    const x0 = MAP_MIN.x, z0 = MAP_MIN.z, off = [this.x - x0, x0 + MAP_SIZE - this.x, this.z - z0, z0 + MAP_SIZE - this.z], ways = [0, PI, PI / 2, -PI / 2]
    let more = 0
    this.edge = false
    off.forEach((left, i) => {
      if (left > EDGE.from) return
      const much = clamp((EDGE.from - left) / (EDGE.from - EDGE.to), 0, 1.6), wrong = wrap(ways[i]! - this.heading)
      if (abs(wrong) > PI / 2.4) { more += (wrong > 0 ? 1 : -1) * much * 0.75 * elapsed; this.edge = true }
      const c = cos(ways[i]!), s = sin(ways[i]!), out = -(this.vx * c + this.vz * s), most = 2.4 * max(0, left - EDGE.to * 0.6) ** 0.62
      if (out > most) { this.vx += c * (out - most); this.vz += s * (out - most) }
    })
    return more
  }
  private lean(elapsed: number, push: number): void {
    const roll = clamp(this.turn * this.speed * 0.030, -0.42, 0.42), pitch = clamp(-push * 0.030, -0.16, 0.14) - 0.075 * min(1, max(0, this.speed) / TOP) * sqrt(min(1, max(0, this.speed) / TOP))
    this.rolling += ((roll - this.roll) * 9 - this.rolling * 5) * elapsed
    this.pitching += ((pitch - this.pitch) * 9 - this.pitching * 5) * elapsed
    this.roll += this.rolling * elapsed
    this.pitch += this.pitching * elapsed
  }
}

/** Where one hangs still, for whoever asked for no motion. */
export const STOPS: readonly { x: number; z: number; y: number; see: readonly [number, number, number]; say: string }[] = [
  { x: PAD.x + 30, z: PAD.z + 24, y: 62, see: [0, 30, 0], say: 'En un helicóptero, sobre el Hospital Reina Sofía. Delante, el río y la torre de la catedral.' },
  { x: 86, z: 96, y: 92, see: [0, 60, 0], say: 'Junto a la torre de la catedral, a la altura de las campanas.' },
  { x: -232, z: -745, y: 86, see: [-192, 18, -875], say: 'Sobre la plaza Circular, con el gran árbol de Navidad.' },
  { x: 800, z: -640, y: 112, see: [912, 62, -788], say: 'Frente a las Torres Fuertes.' },
  { x: 330, z: 330, y: 84, see: [-150, 10, 180], say: 'Sobre el Segura, río arriba, con sus puentes.' },
]
