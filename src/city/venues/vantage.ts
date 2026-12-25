/**
 * Standing before something worth a long look: the hand walks round it and comes closer, and wherever it lets go there is a good picture.
 * What is good is told by each place (`View`): how low and how high, and where the eye stands and looks for each distance. Here is only
 * the hand: every order moves a goal, the eye follows it, and what is thrown goes on turning a while.
 */
export interface Spot { x: number; y: number; z: number }
/** Where the eye is, and what it looks at. */
export interface Sight { eye: Spot; at: Spot }
/** `yaw`: round it, 0 straight before it; `pitch`: over it; `near`: 0 the furthest, 1 the closest. */
export interface Stand { yaw: number; pitch: number; near: number }
export interface View {
  /** Where one is on arriving. */
  first: Stand
  /** How far to each side; none, if one may go all the way round. */
  sides?: number
  /** The lowest and the highest the eye goes from there. */
  heights(near: number, yaw: number): readonly [number, number]
  /** `aspect` of the picture: an upright one stands further back. */
  sight(stand: Stand, aspect: number): Sight
}

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value))
/** Follows its goal at this pace, per second; and a throw dies at this other. */
const FOLLOWS = 6.5, TIRES = 2.6
/** Radians for a drag as long as the picture is tall, from afar and from close by. */
const HAND = { across: [2.6, 1.15], up: [1.5, 0.75] } as const
/** Left alone this long it breathes: so slow that it is only noticed if one looks away and back. */
const PATIENCE = 3.5, BREATH = { wide: 0.055, tall: 0.012 } as const
const KEYS: Record<string, readonly [number, number, number]> = { ArrowLeft: [0.09, 0, 0], ArrowRight: [-0.09, 0, 0], ArrowUp: [0, 0.07, 0], ArrowDown: [0, -0.07, 0], '+': [0, 0, 0.12], '=': [0, 0, 0.12], '-': [0, 0, -0.12] }

export class Vantage {
  private readonly now: Stand
  private readonly goal: Stand
  private spin = 0
  private thrown = 0
  private idle = 0
  private breath = 0
  constructor(private readonly view: View, private readonly still: boolean) {
    this.now = { ...view.first }
    this.goal = { ...view.first }
  }

  private within(): void {
    const { goal, view } = this
    goal.near = clamp(goal.near, 0, 1)
    if (view.sides !== undefined) goal.yaw = clamp(goal.yaw, -view.sides, view.sides)
    goal.pitch = clamp(goal.pitch, ...view.heights(goal.near, goal.yaw))
  }

  /** A drag, in shares of the picture's height: what is seen goes with the hand. */
  turn(right: number, down: number): void {
    const share = ([far, close]: readonly [number, number]): number => far + (close - far) * this.goal.near, across = -right * share(HAND.across)
    this.goal.yaw += across
    this.goal.pitch += down * share(HAND.up)
    this.thrown = across
    this.spin = this.idle = 0
    this.within()
  }

  /** The hand lets go: what it was turning goes on by itself, unless it had already stopped. */
  release(): void {
    if (!this.still && this.idle < 0.05) this.spin = clamp(this.thrown * 22, -1.6, 1.6)
    this.thrown = 0
  }

  /** Under one comes closer, over one goes away: as the wheel and two fingers tell it to the city. */
  zoom(times: number): void {
    this.goal.near -= Math.log(times) * 0.42
    this.idle = 0
    this.within()
  }

  /** A press: one goes up to it, and from there back to where one was. */
  nearer(): void {
    this.goal.near = this.goal.near < 0.8 ? Math.min(1, this.goal.near + 0.36) : this.view.first.near
    this.spin = this.idle = 0
    this.within()
  }

  /** Whether that key was of any use here. */
  key(name: string): boolean {
    if (name === 'Enter' || name === ' ') { this.nearer(); return true }
    const move = KEYS[name]
    if (!move) return false
    this.goal.yaw += move[0]
    this.goal.pitch += move[1]
    this.goal.near += move[2]
    this.spin = this.idle = 0
    this.within()
    return true
  }

  step(elapsed: number): void {
    this.idle += elapsed
    if (this.spin) {
      this.goal.yaw += this.spin * elapsed
      this.spin *= Math.exp(-elapsed * TIRES)
      if (Math.abs(this.spin) < 0.002) this.spin = 0
      this.within()
    }
    if (!this.still) this.breath += elapsed * clamp((this.idle - PATIENCE) / 3, 0, 1)
    const ease = this.still ? 1 : 1 - Math.exp(-elapsed * FOLLOWS)
    for (const key of ['yaw', 'pitch', 'near'] as const) this.now[key] += (this.goal[key] - this.now[key]) * ease
  }

  get stand(): Readonly<Stand> { return this.now }

  /** Where the eye is now. */
  sight(aspect: number): Sight {
    const { yaw, pitch, near } = this.now, { sides } = this.view, calm = 1 - 0.6 * near
    const wide = yaw + Math.sin(this.breath * 0.16) * BREATH.wide * calm, tall = pitch + Math.sin(this.breath * 0.23) * BREATH.tall * calm
    const turned = sides === undefined ? wide : clamp(wide, -sides, sides)
    return this.view.sight({ yaw: turned, pitch: clamp(tall, ...this.view.heights(near, turned)), near }, aspect)
  }
}

const smooth = (t: number): number => { const s = clamp(t, 0, 1); return s * s * (3 - 2 * s) }
const mix = (a: Spot, b: Spot, t: number): Spot => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
/** From the middle: how far, round it and over it. */
const round = (from: Spot, to: Spot): { far: number; yaw: number; pitch: number } => {
  const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z, far = Math.hypot(x, y, z)
  return { far, yaw: Math.atan2(x, z), pitch: Math.asin(y / Math.max(far, 1e-6)) }
}
/** What is left of the way is counted between metres and halvings: in metres alone it would arrive like a shot, and in halvings alone leave like one. */
const HASTE = 0.35
const eased = (t: number): number => { const s = clamp(t, 0, 1); return s * s * s * (s * (s * 6 - 15) + 10) }
const left = (from: number, to: number, ease: number): number => (from ** HASTE + (to ** HASTE - from ** HASTE) * ease) ** (1 / HASTE)

/**
 * The flight to what `to` looks at, `t` from 0 to 1: straight at it while it is far, and round it to its own side as it gets near.
 * Backwards it is the way out: the same, without turning one's back on it.
 */
export function swoop(from: Sight, to: Sight, t: number): Sight {
  const a = round(to.at, from.eye), b = round(to.at, to.eye), ease = eased(t), far = left(a.far, b.far, ease)
  const spent = Math.abs(Math.log(a.far / b.far)) < 0.2 ? ease : smooth(Math.log(a.far / far) / Math.log(a.far / b.far))
  const yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * spent, pitch = a.pitch + (b.pitch - a.pitch) * spent, flat = Math.cos(pitch) * far
  return { eye: { x: to.at.x + Math.sin(yaw) * flat, y: to.at.y + Math.sin(pitch) * far, z: to.at.z + Math.cos(yaw) * flat }, at: mix(from.at, to.at, smooth(ease * 3)) }
}
/** When it is that many metres from what it goes to; the end, if it never gets so close. */
export function whenAt(from: Sight, to: Sight, metres: number): number {
  const a = round(to.at, from.eye).far, b = round(to.at, to.eye).far
  let low = 0, high = 1
  for (let k = 0; k < 24; k += 1) { const t = (low + high) / 2; if (left(a, b, eased(t)) > metres) low = t; else high = t }
  return high
}
