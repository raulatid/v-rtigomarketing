/**
 * How anything is driven here, the boat on the river and the helicopter over the roofs, so that whoever has learnt one knows the other.
 * Each gesture does one thing, and none is in the way of the rest: a drag looks about; the wheel, taken with the hand, turns to the
 * sides and goes faster upwards; a press on a place goes there; the arrows and WASD do the same as the wheel. Whoever lets go does not
 * stop: it goes on at the pace it was left at, straight, so that one finger drives for a moment and then looks about. Nothing is drawn
 * here and nothing is known of water or air: only what the hand asks for.
 */
const { abs, min, max, exp, sign } = Math

/** How far the hand goes, in pixels, from where it took the wheel to the end of it: to a side, and up from no speed to all of it. */
export const REACH = { side: 74, up: 128 } as const
/** Seconds the head stays where it was turned to before it goes back to the front, and only for whoever is driving. */
const GAZES = 1.7
/** What the arrows do in a second: to the speed, and how soon the wheel follows them. */
const KEY = { more: 0.62, less: 1.05, turn: 5.5 } as const
/** Up and down, in radians, that a head goes. */
const NOD = { down: -1.02, up: 1.12 } as const

export interface HelmRange {
  /** The pace it starts at, in shares of the top one. */
  cruise: number
  /** The slowest: under zero, backwards. */
  astern: number
  /** Seconds without a hand on it before it is on its own; none for what never needs a pilot. */
  alone: number
  /** It also goes up and down, by its own lever. */
  climbs: boolean
}

type Way = 'ahead' | 'back' | 'left' | 'right' | 'up' | 'down'
/** By `event.key`, in lower case. Those for up and down only where there is any. */
const WAYS: Record<string, Way> = { arrowup: 'ahead', w: 'ahead', arrowdown: 'back', s: 'back', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }
const HEIGHTS: Record<string, Way> = { ' ': 'up', e: 'up', pageup: 'up', q: 'down', pagedown: 'down' }

const clamp = (v: number, a: number, b: number): number => max(a, min(b, v))
/** A hand near the middle steers finely, and at the end of its reach all the way. */
const eased = (v: number): number => { const k = clamp(v, -1, 1); return sign(k) * abs(k) ** 1.45 }

export type Hold = 'wheel' | 'lever'

export class Helm {
  /** What is asked of the craft: to the right, -1 to 1; the pace, from `astern` to 1; and up, -1 to 1. */
  aside = 0
  pace: number
  lift = 0
  /** Where the head is turned, in radians from the front of the craft: to the left and up. */
  yaw = 0
  pitch = 0
  /** Seconds since a hand was on it. */
  idle = 0
  /** Somebody has driven already. */
  driven = false
  private readonly down = new Set<Way>()
  private hold: Hold | null = null
  private from = { x: 0, y: 0, pace: 0 }
  private to = { x: 0, y: 0 }
  private looking = false
  private want = { yaw: 0, pitch: 0 }
  private fling = { yaw: 0, pitch: 0 }
  private gazed = Infinity
  /** Braking stops first; backwards is another press. */
  private stopped = false

  constructor(readonly range: HelmRange, private readonly still = false) { this.pace = range.cruise }

  /** Which of its levers has a hand on it. */
  get held(): Hold | null { return this.hold }
  /** Somebody is steering at this moment. */
  get steered(): boolean { return this.hold !== null || this.down.size > 0 }
  /** It is going by itself. */
  get alone(): boolean { return !this.steered && this.idle >= this.range.alone }

  /** A drag, in radians to the left and up. */
  look(left: number, up: number): void {
    this.looking = true
    this.gazed = 0
    this.want.yaw += left
    this.want.pitch = clamp(this.want.pitch + up, NOD.down, NOD.up)
    if (this.still) return
    this.fling.yaw = this.fling.yaw * 0.6 + left * 8.4
    this.fling.pitch = this.fling.pitch * 0.6 + up * 8.4
  }
  /** Turns the head there at once: where there is something to see. */
  face(yaw: number, pitch: number): void { this.want = { yaw, pitch }; this.fling = { yaw: 0, pitch: 0 } }

  /** The head is there already: whoever was turning it lets it go where it is. */
  put(yaw: number, pitch: number): void { this.face(yaw, clamp(pitch, NOD.down, NOD.up)); this.yaw = yaw; this.pitch = this.want.pitch }
  /** Seconds since the head was turned by hand. */
  get gazing(): number { return this.looking ? 0 : this.gazed }
  /** Back to the front, little by little, the short way round. */
  settle(elapsed: number): void {
    const { want } = this, turns = Math.round(want.yaw / (Math.PI * 2)) * Math.PI * 2, back = exp(-elapsed * 1.9)
    want.yaw = (want.yaw - turns) * back
    this.yaw -= turns
    want.pitch *= back
  }

  /** The hand closes on one of its levers, in pixels of the picture, down and to the right. */
  take(what: Hold, x: number, y: number): void {
    this.hold = what
    this.from = { x, y, pace: this.pace }
    this.to = { x, y }
    this.touch()
  }
  pull(x: number, y: number): void { this.to = { x, y } }
  /** The hand lets go. `view`: only of the view, and another finger goes on at the wheel. */
  release(view = false): void { if (!view) this.hold = null; this.looking = false }

  /** A key goes down: whether it is one of the helm's. */
  press(key: string): boolean {
    const way = this.wayOf(key)
    if (!way) return false
    if (!this.down.has(way)) { this.down.add(way); this.stopped = false }
    this.touch()
    return true
  }
  loose(key: string): void { const way = this.wayOf(key); if (way) this.down.delete(way) }
  /** The page is not being listened to any more: no key is down. */
  drop(): void { this.down.clear(); this.release() }

  step(elapsed: number): void {
    const { down, range } = this, has = (way: Way): number => (down.has(way) ? 1 : 0)
    if (this.steered) this.touch()
    else this.idle += elapsed
    let aside = has('right') - has('left'), lift = has('up') - has('down')
    if (this.hold === 'wheel') {
      aside = eased((this.to.x - this.from.x) / REACH.side)
      // Down past the middle it stops, and only well below that it goes back.
      const up = (this.from.y - this.to.y) / REACH.up, asked = this.from.pace + up
      this.pace = clamp(asked > 0 ? asked : min(0, asked + 0.18), range.astern, 1)
    } else if (this.hold === 'lever') lift = eased((this.from.y - this.to.y) / REACH.side)
    const more = has('ahead') * KEY.more - has('back') * KEY.less
    if (more) {
      const next = this.pace + more * elapsed
      if (this.pace > 0 && next <= 0 && !this.stopped) { this.pace = 0; this.stopped = true }
      else if (!(this.stopped && more < 0)) this.pace = clamp(next, range.astern, 1)
    }
    const soon = 1 - exp(-elapsed * (this.hold ? 14 : KEY.turn))
    this.aside += (aside - this.aside) * soon
    this.lift += (lift - this.lift) * soon
    if (abs(this.aside) < 1e-3 && !aside) this.aside = 0
    if (abs(this.lift) < 1e-3 && !lift) this.lift = 0
    this.turnHead(elapsed)
  }

  private touch(): void { this.idle = 0; this.driven = true }
  private wayOf(key: string): Way | undefined { const k = key.toLowerCase(); return WAYS[k] ?? (this.range.climbs ? HEIGHTS[k] : undefined) }
  private turnHead(elapsed: number): void {
    const { want, fling } = this
    if (!this.looking) {
      this.gazed += elapsed
      want.yaw += fling.yaw * elapsed
      want.pitch = clamp(want.pitch + fling.pitch * elapsed, NOD.down, NOD.up)
      const rub = exp(-elapsed * 4.6)
      fling.yaw *= rub
      fling.pitch *= rub
      if (this.steered && this.gazed > GAZES) this.settle(elapsed)
    }
    const near = this.still ? 1 : 1 - exp(-elapsed * 15)
    this.yaw += (want.yaw - this.yaw) * near
    this.pitch += (want.pitch - this.pitch) * near
  }
}
