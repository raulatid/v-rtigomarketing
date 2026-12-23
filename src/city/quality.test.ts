import { describe, expect, it } from 'vitest'
import { createQuality } from './quality'

/** A screen of sixty a second, and a computer that takes `fixed` plus so much for every million pixels. */
const play = (seconds: number, fixed: number, each: number, stolen = 0, period = 1000 / 60) => {
  const most = 3_400_000
  const quality = createQuality(most, 420_000)
  let spare = 0, late = 0, frames = 0, changes = 0, seed = 7, sum = 0, all = 0
  const chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let clock = 0; clock < seconds * 1000;) {
    const cost = fixed + (each * quality.pixels) / 1e6
    // Pictures wait for the screen's turn; what one runs over is carried to the next.
    spare += cost
    const turns = Math.max(1, Math.floor(spare / period)) + (chance() < stolen ? 1 : 0)
    spare = Math.max(0, spare - turns * period)
    clock += turns * period
    sum += quality.pixels
    all += 1
    if (clock > seconds * 500) { frames += 1; if (turns > 1) late += 1 }
    if (quality.frame(turns * period)) changes += 1
  }
  return { pixels: quality.pixels, usual: sum / all, late: late / frames, changes }
}

describe('quality', () => {
  it('leaves alone a computer that keeps up', () => {
    expect(play(60, 3, 2)).toMatchObject({ pixels: 3_400_000, late: 0, changes: 0 })
  })
  it('hears one late picture in six, and ends without them', () => {
    const { pixels, late } = play(60, 8, 3.3)
    expect(late).toBeLessThan(0.02)
    expect(pixels).toBeGreaterThan(1_600_000)
  })
  it('does not go up and down for ever', () => {
    expect(play(240, 8, 3.3).changes).toBeLessThan(14)
  })
  it('gets there in seconds when everything is too much', () => {
    expect(play(20, 9, 9).late).toBeLessThan(0.03)
  })
  it('never draws less than the least', () => {
    expect(play(30, 40, 30).pixels).toBe(420_000)
  })
  it('keeps them on a telephone that saves its battery, thirty pictures a second whatever they cost', () => {
    const { pixels, changes } = play(60, 3, 2, 0, 1000 / 30)
    expect(pixels).toBe(3_400_000)
    expect(changes).toBeLessThan(6)
  })
  it('does not pay with its pixels for what another program takes', () => {
    expect(play(120, 5, 2, 0.06).usual).toBeGreaterThan(3_000_000)
  })
  it('hears also whoever goes at ten pictures a second', () => {
    expect(play(12, 5, 28).pixels).toBeLessThan(600_000)
  })
  it('is not scared by a stop', () => {
    const quality = createQuality(3_400_000, 420_000)
    for (let i = 0; i < 900; i += 1) quality.frame(i % 12 ? 16.7 : 130)
    expect(quality.pixels).toBe(3_400_000)
  })
  it('takes a measure before the curtain goes up', () => {
    const quality = createQuality(3_400_000, 420_000)
    expect(quality.measured(9)).toBe(false)
    expect(quality.measured(17)).toBe(true)
    expect(quality.pixels).toBeGreaterThan(1_700_000)
    expect(quality.pixels).toBeLessThan(2_200_000)
  })
  it('asks nothing of a tab nobody was looking at', () => {
    const quality = createQuality(3_400_000, 420_000)
    for (let i = 0; i < 200; i += 1) expect(quality.frame(i % 3 ? 1000 : 16.7)).toBe(false)
  })
})
