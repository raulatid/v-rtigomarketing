import { describe, expect, it } from 'vitest'
import { report } from './rise'
import { agesOf, lift, newTimeline, ORDERS, SETTLED, tick, type Timeline, waveAt } from './timeline'

interface Load { loaded: (second: number) => number; ends: number; pictures?: number; frame?: number; shown?: number }
interface Seen { shown: number; called: number; closer: number; behind: number; clock: number; wave: number }

/** A whole load, frame by frame, until nothing moves. */
const run = ({ loaded, ends, pictures = 0.3, frame = 1 / 60, shown = 0 }: Load): { line: Timeline; seen: Seen[] } => {
  const line = newTimeline(shown), seen: Seen[] = []
  for (let t = 0; line.lifted < SETTLED; t += frame) {
    report(line.rise, loaded(t))
    if (t >= ends && t >= pictures) lift(line)
    tick(line, frame, t >= pictures)
    seen.push({ shown: line.rise.shown, called: line.called, closer: line.closer, behind: line.behind, clock: line.clock, wave: waveAt(line) })
  }
  return { line, seen }
}
const LOADS: Record<string, Load> = {
  'a second and a half': { loaded: (t) => t / 1.5, ends: 1.5 },
  'four seconds, by jerks': { loaded: (t) => (t < 0.6 ? 0.18 : t < 2.4 ? 0.44 : t < 3.6 ? 0.92 : 1), ends: 4 },
  'twelve seconds, stuck half way': { loaded: (t) => (t < 1 ? t * 0.35 : t < 9 ? 0.35 : 0.9), ends: 12 },
  'a phone that draws ten times a second': { loaded: (t) => t / 4, ends: 4, frame: 0.1 },
  'pictures that come late': { loaded: (t) => t / 3, ends: 3, pictures: 2.5 },
  'a city that was there already': { loaded: () => 1, ends: 0, pictures: 0, shown: 0.05 },
}

describe('the loading screen in time', () => {
  for (const [name, load] of Object.entries(LOADS)) it(`never goes back and ends at rest: ${name}`, () => {
    const { line, seen } = run(load)
    for (let i = 1; i < seen.length; i += 1) for (const key of ['shown', 'called', 'clock', 'wave'] as const) expect(seen[i]![key]).toBeGreaterThanOrEqual(seen[i - 1]![key])
    for (const { shown, called } of seen) expect(called).toBeLessThanOrEqual(shown + 1e-9)
    const end = seen.at(-1)!
    expect(end.shown).toBeCloseTo(1, 6)
    expect(end.called).toBeCloseTo(1, 6)
    // Exactly where the city opens, or the hand-over is a jump.
    expect(Math.abs(end.closer)).toBeLessThan(1e-6)
    expect(Math.abs(end.behind)).toBeLessThan(1e-6)
    expect(end.wave).toBeGreaterThan(13_000)
    for (let i = 1; i < ORDERS; i += 1) expect(line.calls[i]!).toBeGreaterThanOrEqual(line.calls[i - 1]!)
    expect(line.calls[0]).toBeGreaterThanOrEqual(0)
  })
  it('calls no light before the pictures are there, nor all of them at once when they come', () => {
    const line = newTimeline()
    report(line.rise, 1)
    for (let t = 0; t < 2; t += 1 / 60) tick(line, 1 / 60, false)
    expect(line.called).toBe(0)
    tick(line, 1 / 60, true)
    expect(line.called).toBeLessThan(0.05)
  })
  it('moves the eye without a jerk, however the load comes', () => {
    const { seen } = run({ ...LOADS['four seconds, by jerks']!, ends: 4 })
    const pace = seen.map(({ closer }, i) => (i ? (closer - seen[i - 1]!.closer) * 60 : 0))
    for (let i = 1; i < pace.length; i += 1) expect(Math.abs(pace[i]! - pace[i - 1]!)).toBeLessThan(16)
  })
  it('is lifted once', () => {
    const line = newTimeline()
    lift(line)
    tick(line, 0.2, true)
    lift(line)
    expect(line.lifted).toBeCloseTo(0.2)
  })
  it('gives the drawing an age for every step, below nothing until it is called', () => {
    const line = newTimeline(), ages = new Float32Array(ORDERS)
    report(line.rise, 0.5)
    for (let t = 0; t < 1; t += 1 / 60) tick(line, 1 / 60, true)
    agesOf(line, ages)
    expect(ages[0]).toBeGreaterThan(0.8)
    expect(ages[ORDERS - 1]).toBeLessThan(0)
    for (let i = 1; i < ORDERS; i += 1) expect(ages[i]!).toBeLessThanOrEqual(ages[i - 1]!)
  })
})
