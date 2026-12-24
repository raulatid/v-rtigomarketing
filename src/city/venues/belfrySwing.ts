/**
 * How a bell moves: a heavy pendulum on its yoke, and inside it another one, the clapper, that hangs from the first and sounds when
 * the bronze stops it. Nobody says when it rings: the hand pushes, and it rings when they meet.
 */
export interface Weights {
  swings: boolean
  /** Of the clapper, and from the bell's pin to the clapper's, in metres. */
  clapper: number
  hinge: number
  /** How far the clapper goes to either side of the bell's middle. */
  reach: number
  /** Across its mouth: the wide ones are slower. */
  wide: number
}
/** What a hand is doing to it: an angle it wants, and how strongly it pulls, both with their sign. */
export interface Pull { to: number; grip: number; most: number }
export interface Blow { /** Metres a second, one against the other. */ speed: number; side: 1 | -1 }

const G = 9.81, STEP = 1 / 240
/** What is left of the speed after a blow. */
const BOUNCE = 0.22
const { sin, cos, abs, sign, sqrt, max, min } = Math

export class Swing {
  /** The bell, the clapper in the open air, and how fast each goes. */
  bell = 0
  clapper = 0
  bellSpeed = 0
  clapperSpeed = 0
  /** A bell that never turns still gives a little when struck. */
  shiver = 0
  private shiverSpeed = 0
  private left = 0
  private tug: { force: number; left: number } | null = null
  /** The slowness of a bell with a yoke that weighs almost as much as it does: that of a much longer pendulum. */
  readonly slow: number

  constructor(readonly of: Weights) { this.slow = 2.1 + of.wide * 2.1 }

  /** Beats a second of the bell, for a small swing. */
  get beat(): number { return sqrt(G / this.slow) / (2 * Math.PI) }
  get resting(): boolean { return abs(this.bellSpeed) + abs(this.clapperSpeed) + abs(this.bell) + abs(this.clapper) + abs(this.shiver) + abs(this.shiverSpeed) < 0.004 && !this.tug }

  /**
   * One pull and let go. On a great one it brings the clapper to the bronze at `speed` metres a second; on the others it pushes the
   * bell, the way it was going already.
   */
  ring(speed: number): void {
    const { of } = this
    if (of.swings) {
      const way = abs(this.bellSpeed) > 0.05 ? sign(this.bellSpeed) : this.bell > 0.02 ? -1 : 1
      this.tug = { force: (way * speed * 0.95) / 0.34, left: 0.34 }
      return
    }
    const way = abs(this.clapperSpeed) > 0.15 ? sign(this.clapperSpeed) : sign(this.clapper) || 1, wanted = speed / of.clapper, room = max(0.12, of.reach - way * this.clapper)
    const force = (wanted * wanted) / (2 * room) + (G / of.clapper) * sin(of.reach) * 0.5
    this.tug = { force: way * force, left: 3 }
  }

  /** Answers the blows there have been. */
  step(elapsed: number, pull: Pull | null = null): Blow[] {
    const blows: Blow[] = []
    this.left = min(0.1, this.left + elapsed)
    while (this.left >= STEP) {
      this.left -= STEP
      const blow = this.advance(STEP, pull)
      if (blow) blows.push(blow)
    }
    // Once it has gone right over, upright is upright again.
    const turns = Math.round(this.bell / (2 * Math.PI)) * 2 * Math.PI
    this.bell -= turns
    this.clapper -= turns
    return blows
  }

  private advance(dt: number, pull: Pull | null): Blow | null {
    const { of, tug } = this
    let push = 0, haul = 0
    if (tug) {
      if (of.swings) push = tug.force
      else haul = tug.force
      if ((tug.left -= dt) <= 0) this.tug = null
    }
    if (pull) {
      const [at, speed] = of.swings ? [this.bell, this.bellSpeed] : [this.clapper, this.clapperSpeed]
      const force = max(-pull.most, min(pull.most, (pull.to - at) * pull.grip - speed * sqrt(pull.grip) * 1.1))
      if (of.swings) push += force
      else haul += force
    }
    let turning = 0
    if (of.swings) {
      // Its pins turn in grease: it takes a minute to stop, and the last of it is a rub.
      turning = push - (G / this.slow) * sin(this.bell) - 0.055 * this.bellSpeed - 0.018 * Math.tanh(this.bellSpeed * 40)
      this.bellSpeed += turning * dt
      this.bell += this.bellSpeed * dt
    }
    this.shiverSpeed += (-900 * this.shiver - 9 * this.shiverSpeed) * dt
    this.shiver += this.shiverSpeed * dt
    // The clapper hangs from a pin that goes with the bell.
    const { bell, clapper, bellSpeed } = this, off = bell - clapper
    haul -= (G * sin(clapper) + of.hinge * (turning * cos(off) - bellSpeed * bellSpeed * sin(off))) / of.clapper + 0.16 * (this.clapperSpeed - bellSpeed)
    this.clapperSpeed += haul * dt
    this.clapper += this.clapperSpeed * dt
    const beyond = this.clapper - this.bell, side = beyond > 0 ? 1 : -1
    if (abs(beyond) < of.reach) return null
    this.clapper = this.bell + side * of.reach
    const speed = (this.clapperSpeed - this.bellSpeed) * side * of.clapper
    if (speed <= 0) return null
    this.clapperSpeed = this.bellSpeed - (side * speed * BOUNCE) / of.clapper
    if (!of.swings) this.tug = null
    else this.bellSpeed += (side * speed * 0.012) / of.wide
    this.shiverSpeed += side * speed * 0.03
    // Leaning on the bronze is not striking it.
    return speed > 0.12 ? { speed, side } : null
  }
}
/** How hard a blow is, 0 to 1: as hard as a clapper goes when a bell turns right over. */
export const strengthOf = (speed: number): number => min(1, max(0, speed / 4.2)) ** 0.8
