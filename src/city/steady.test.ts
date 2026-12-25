import { describe, expect, it } from 'vitest'
import { createSteady } from './steady'

const PHONE = [2_300_000, 700_000, 1_300_000, 1_050_000] as const, TURN = 1000 / 60

/** Five minutes in a hand: `ms` a picture with 1.3 million pixels, half of it for the city itself, and a quarter more once it is hot. */
const visit = (ms: number, turns: boolean, seed: number, spell = (_seconds: number): number => 1) => {
  const quality = createSteady(...PHONE), chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const cost = (at: number): number => ms * (0.5 * (1 - 0.06 * quality.spared) + (0.5 * quality.pixels) / 1.3e6) * (1 + 0.25 * Math.min(1, Math.max(0, (at - 100) / 60)))
  quality.measured(cost(0) * 1.1)
  const begun = quality.pixels, sizes: number[] = [], left: number[] = []
  let pixels = begun, spared = 0, owed = 0
  for (let clock = 0; clock < 300_000;) {
    const stolen = chance() < 0.01, one = cost(clock / 1000) * spell(clock / 1000) * (0.97 + 0.06 * chance())
    let gap = Math.max(TURN, one) + (stolen ? TURN * (1 + chance()) : 0)
    if (turns) {
      owed += one
      const many = Math.max(1, Math.floor(owed / TURN)) + (stolen ? 1 : 0)
      owed = Math.max(0, owed - many * TURN)
      gap = many * TURN
    }
    clock += gap
    quality.frame(gap)
    if (quality.pixels !== pixels) sizes.push((pixels = quality.pixels))
    if (quality.spared !== spared) left.push((spared = quality.spared))
  }
  return { begun, sizes, left, end: quality }
}

describe('steady', () => {
  it('changes size once at most in five minutes, and never gives back what it took', () => {
    for (const turns of [true, false]) for (const ms of [12, 14, 16, 18, 20, 22, 24]) for (const seed of [7919, 15838, 101, 4242]) {
      const { begun, sizes, left, end } = visit(ms, turns, seed)
      expect(sizes.length).toBeLessThanOrEqual(1)
      expect([[], [1], [1, 2]]).toContainEqual(left)
      expect(end.pixels).toBeLessThanOrEqual(begun)
      expect(end.pixels).toBeGreaterThanOrEqual(1_050_000)
    }
  })
  it('leaves alone a telephone that keeps up', () => {
    expect(visit(10, true, 7919)).toMatchObject({ sizes: [], left: [], end: { pixels: 1_300_000 } })
  })
  it('is not scared by a bad moment of a few seconds, nor by a stop', () => {
    expect(visit(10, true, 7919, (at) => (at > 30 && at < 34 ? 2 : 1))).toMatchObject({ sizes: [], left: [] })
    const quality = createSteady(...PHONE)
    for (let i = 0; i < 3000; i += 1) quality.frame(i % 40 ? TURN : 130)
    expect([quality.pixels, quality.spared]).toEqual([1_300_000, 0])
  })
  it('says nothing of the first moments, which are of what has just arrived', () => {
    const quality = createSteady(...PHONE)
    for (let clock = 0; clock < 2900; clock += 50) quality.frame(50)
    for (let i = 0; i < 1200; i += 1) quality.frame(TURN)
    expect([quality.pixels, quality.spared]).toEqual([1_300_000, 0])
  })
  it('keeps everything on a telephone that saves its battery', () => {
    const quality = createSteady(...PHONE)
    quality.measured(12)
    for (let i = 0; i < 6000; i += 1) quality.frame(1000 / 30)
    expect([quality.pixels, quality.spared]).toEqual([1_300_000, 0])
  })
  it('looks soft only where it would go at jolts', () => {
    const slow = createSteady(...PHONE)
    for (let i = 0; i < 3000; i += 1) slow.frame(20 + (40 * slow.pixels) / 1e6 - 8 * slow.spared)
    expect(slow.spared).toBe(2)
    expect(slow.pixels).toBeLessThan(1_050_000)
    expect(slow.pixels).toBeGreaterThanOrEqual(700_000)
  })
  it('stops taking when it is of no use', () => {
    const quality = createSteady(...PHONE)
    for (let i = 0; i < 6000; i += 1) quality.frame(28)
    expect([quality.pixels, quality.spared]).toEqual([1_050_000, 1])
  })
  it('measures behind the curtain: more where there is plenty of room, and never under what is seen to be soft', () => {
    const strong = createSteady(...PHONE), fair = createSteady(...PHONE), busy = createSteady(...PHONE)
    expect(strong.measured(4)).toBe(true)
    expect(strong.pixels).toBeGreaterThan(2_000_000)
    expect(fair.measured(15)).toBe(false)
    expect(busy.measured(60)).toBe(true)
    expect(busy.pixels).toBe(1_050_000)
  })
})
