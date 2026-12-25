import { describe, expect, it } from 'vitest'
import { createQuality } from './quality'

/** A screen of sixty a second, and a computer that takes `fixed` plus so much for every million pixels. */
const play = (seconds: number, fixed: number, each: number, stolen = 0, period = 1000 / 60, light = 0) => {
  const most = 3_400_000
  const quality = createQuality(most, 420_000)
  let spare = 0, late = 0, frames = 0, changes = 0, seed = 7, sum = 0, all = 0
  const chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let clock = 0; clock < seconds * 1000;) {
    const cost = fixed * (1 - light * quality.spared) + (each * quality.pixels) / 1e6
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
  return { pixels: quality.pixels, usual: sum / all, late: late / frames, changes, spared: quality.spared }
}

describe('quality', () => {
  it('leaves alone a computer that keeps up', () => {
    expect(play(60, 3, 2)).toMatchObject({ pixels: 3_400_000, late: 0, changes: 0 })
  })
  it('hears one late picture in six, and ends without them', () => {
    const { pixels, late } = play(60, 8, 3.3)
    expect(late).toBeLessThan(0.03)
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
    // The card is still busy: a little over what it will cost is not a reason to blur the picture.
    expect(quality.measured(13.5)).toBe(false)
    expect(quality.measured(28)).toBe(true)
    expect(quality.pixels).toBe(1_700_000)
  })
  it('begins low, and goes up at once where there is room for it', () => {
    const strong = createQuality(3_400_000, 1_000_000, 2_200_000), fair = createQuality(3_400_000, 1_000_000, 2_200_000)
    expect(strong.measured(3)).toBe(true)
    expect(strong.pixels).toBe(3_400_000)
    expect(fair.measured(11)).toBe(false)
    expect(fair.measured(20)).toBe(true)
    expect(fair.pixels).toBeLessThan(1_700_000)
  })
  it('spares some of the city when the least pixels are still too many, and not before', () => {
    // What weighs is the city, not its pixels: with some of it left out, it flows.
    const { spared, late } = play(90, 18, 1, 0, 1000 / 60, 0.25)
    expect(spared).toBeGreaterThan(0)
    expect(late).toBeLessThan(0.05)
    expect(play(90, 8, 3.3, 0, 1000 / 60, 0.25).spared).toBe(0)
    expect(play(90, 3, 2, 0, 1000 / 60, 0.25).spared).toBe(0)
  })
  it('gives it back if the screen was the slow one', () => {
    const quality = createQuality(2_300_000, 420_000)
    for (let i = 0; i < 4000; i += 1) quality.frame(33.3)
    expect([quality.spared, quality.pixels]).toEqual([0, 2_300_000])
  })
  it('hears whoever goes at an even forty-five a second, where the browser does not wait for the screen', () => {
    const quality = createQuality(3_400_000, 420_000, 2_200_000)
    const cost = (): number => 5 + (8 * quality.pixels) / 1e6
    let late = 0
    for (let i = 0; i < 3600; i += 1) { const gap = Math.max(1000 / 60, cost() + (i % 3) - 1); if (i > 1800 && gap > 19) late += 1; quality.frame(gap) }
    expect(quality.pixels).toBeLessThan(1_800_000)
    expect(late).toBeLessThan(180)
    expect(quality.spared).toBe(0)
  })
  it('asks a screen of fifty only once, and one of forty', () => {
    for (const pace of [20, 25]) {
      const quality = createQuality(3_400_000, 420_000)
      let changes = 0
      for (let i = 0; i < 6000; i += 1) if (quality.frame(pace)) changes += 1
      expect([quality.pixels, quality.spared]).toEqual([3_400_000, 0])
      expect(changes).toBeLessThan(3)
    }
  })
  describe('after a bad moment', () => {
    /** Two minutes with something else on the same card, in the middle of a calm that has its odd late picture, as they all do. Safari's way, or by turns of the screen. */
    const spell = (fixed: number, each: number, times: number, turns: boolean, seed = 7919) => {
      const quality = createQuality(3_400_000, 1_300_000, 2_200_000, 2_000_000), period = 1000 / 60
      const chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
      let spare = 0, before = 0, least = Infinity, back = Infinity, unspared = false
      for (let clock = 0; clock < 420_000;) {
        const bad = clock > 90_000 && clock < 210_000, stolen = chance() < (bad ? 0.04 : 0.004)
        const cost = (fixed * (1 - 0.12 * quality.spared) + (each * quality.pixels) / 1e6) * (bad ? times : 1)
        let gap = Math.max(period, cost) + (stolen ? period * (1 + chance()) : 0)
        if (turns) {
          spare += cost
          const many = Math.max(1, Math.floor(spare / period)) + (stolen ? 1 : 0)
          spare = Math.max(0, spare - many * period)
          gap = many * period
        }
        clock += gap
        quality.frame(gap)
        if (clock < 90_000) before = quality.pixels
        if (bad) { least = Math.min(least, quality.pixels); if (quality.pixels < 1_950_000 && quality.spared < 2) unspared = true }
        else if (clock > 210_000 && quality.pixels > before * 0.85) back = Math.min(back, (clock - 210_000) / 1000)
      }
      return { before, least, back, unspared, end: quality }
    }
    it('it is all as sharp as it was, and in less than two minutes', () => {
      for (const turns of [true, false]) for (const times of [1.6, 2.2, 3]) for (const [fixed, each] of [[4, 2.6], [6, 3], [5, 5]] as const) for (const seed of [7919, 15838, 101]) {
        const { before, back, end } = spell(fixed, each, times, turns, seed)
        expect(before).toBeGreaterThan(1_900_000)
        expect(back).toBeLessThan(135)
        expect(end.pixels).toBeGreaterThan(before * 0.85)
      }
    })
    it('and in the meantime people and snow go first, and what is seen to be soft only if it still goes at jolts', () => {
      for (const seed of [7919, 15838, 101]) {
        expect(spell(4, 2.6, 2, false, seed).least).toBeGreaterThanOrEqual(1_950_000)
        const hard = spell(6, 3, 3, false, seed)
        expect(hard.least).toBeLessThan(1_950_000)
        expect(hard.unspared).toBe(false)
      }
    })
  })
  it('asks nothing of a tab nobody was looking at', () => {
    const quality = createQuality(3_400_000, 420_000)
    for (let i = 0; i < 200; i += 1) expect(quality.frame(i % 3 ? 1000 : 16.7)).toBe(false)
  })
})
