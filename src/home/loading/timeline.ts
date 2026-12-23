/**
 * What the loading screen does with the time it is given, be it one second or twelve: how much of the town has been
 * called to light, where the eye is and how the last of it ends. Only numbers: `show.ts` draws them.
 *
 * The lights have a clock of their own. It is the page's until the city is ready, and then it hurries, so that whatever
 * was in the air lands in time.
 */
import { arrive } from './flight'
import { advance, newRise, type Rise } from './rise'

/** Steps in the order of the lights: what the map tells apart. */
export const ORDERS = 256
/** Seconds of the end: when the last light has been called, when the wave sets off, and when it has all settled. */
const LAST = 0.36, WAVE = 0.26
export const SETTLED = 0.92
/** How much faster the lights' clock runs at the end. */
const HURRY = 2.6
/** Share of the town that may be called in a second: the pictures may come when the load is half way. */
const CALL = 1.5
/** Metres the eye goes in towards the tower, seconds of flight it stays behind, and how readily it moves. */
const CLOSER = 74, BEHIND = 2.6, SPRING = 1.9
/** Metres from the tower: where the wave is born and where nothing is left for it to reach. */
const BORN = 24, GONE = 14_000

export interface Timeline {
  rise: Rise
  /** Seconds since the first picture. */
  age: number
  /** The lights' own seconds, and how fast they go by. */
  clock: number
  rate: number
  /** How much of the town has been called, 0 to 1, and when each step of it was, by the lights' clock; -1 before. */
  called: number
  calls: Float32Array
  closer: number
  behind: number
  /** Seconds since the city was ready, -1 before. */
  lifted: number
  left: { shown: number; closer: number; behind: number; inwards: number; along: number }
}

/** `shown`: what the page already says has loaded. */
export function newTimeline(shown = 0): Timeline {
  const rise = newRise()
  rise.shown = shown
  return {
    rise, age: 0, clock: 0, rate: 1, called: 0, calls: new Float32Array(ORDERS).fill(-1), closer: 0, behind: 0, lifted: -1,
    left: { shown: 0, closer: 0, behind: 0, inwards: 0, along: 0 },
  }
}

export function lift(line: Timeline): void {
  if (line.lifted >= 0) return
  line.lifted = 0
  Object.assign(line.left, { shown: line.rise.shown, closer: line.closer, behind: line.behind })
}

const smooth = (from: number, to: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t) }

/** `ready`: the lights have the pictures they come from. Before that they may fall, but none lands. */
export function tick(line: Timeline, elapsed: number, ready: boolean): void {
  const { left, rise } = line
  line.age += elapsed
  if (line.lifted < 0) advance(rise, elapsed)
  else {
    line.lifted += elapsed
    rise.shown = left.shown + (1 - left.shown) * Math.min(1, line.lifted / LAST)
  }
  line.rate = 1 + (HURRY - 1) * (line.lifted < 0 ? 0 : smooth(0, 0.3, line.lifted))
  line.clock += elapsed * line.rate
  if (ready) {
    const before = line.called
    line.called = Math.min(rise.shown, before + CALL * line.rate * elapsed)
    const from = Math.ceil(before * (ORDERS - 1)), to = line.called * (ORDERS - 1), step = line.called - before
    for (let i = from; i <= to; i += 1) if (line.calls[i]! < 0) line.calls[i] = line.clock - elapsed * line.rate * (step > 0 ? 1 - (i / (ORDERS - 1) - before) / step : 0)
  }
  if (line.lifted < 0) {
    // In while the light comes down, and back as it spreads: a spring, so that no jerk of the load is ever seen.
    const dark = 1 - line.called, lean = smooth(0, 1.6, line.age)
    const pull = (at: number, pace: number, goal: number): number => pace + ((goal - at) * SPRING * SPRING - 2 * SPRING * pace) * Math.min(elapsed, 0.05)
    left.inwards = pull(line.closer, left.inwards, CLOSER * lean * dark ** 1.2)
    left.along = pull(line.behind, left.along, BEHIND * lean * (0.25 + 0.75 * dark))
    line.closer += left.inwards * elapsed
    line.behind += left.along * elapsed
  } else {
    line.closer = arrive(left.closer, left.inwards, SETTLED, line.lifted / SETTLED)
    line.behind = arrive(left.behind, left.along, SETTLED, line.lifted / SETTLED)
  }
}

/** Metres from the tower the last wave has got to. Far away is flat on the screen, so it goes by ratios. */
export function waveAt(line: Timeline): number {
  const t = (line.lifted - WAVE) / (SETTLED - WAVE)
  return t <= 0 ? 0 : BORN * (GONE / BORN) ** Math.min(1, t)
}

/** Seconds, by the lights' clock, since each step was called; before it is, how far it is from it, below 0. */
export function agesOf(line: Timeline, out: Float32Array): void {
  for (let i = 0; i < ORDERS; i += 1) out[i] = line.calls[i]! < 0 ? Math.min(-0.002, (line.called - i / (ORDERS - 1)) * 4) : Math.min(24, line.clock - line.calls[i]!)
}
