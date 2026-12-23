import { describe, expect, it } from 'vitest'
import { advance, newRise, report } from './rise'

/** `loaded(second)` is what the page has reported by then. */
const run = (seconds: number, loaded: (second: number) => number): number[] => {
  const rise = newRise(), seen: number[] = []
  for (let t = 0; t < seconds; t += 1 / 60) {
    report(rise, loaded(t))
    seen.push(advance(rise, 1 / 60))
  }
  return seen
}

describe('the rise of the lights', () => {
  it('never goes back, whatever it is told', () => {
    const seen = run(12, (t) => (t < 4 ? t / 4 : t < 6 ? 0.2 : NaN))
    for (let i = 1; i < seen.length; i += 1) expect(seen[i]!).toBeGreaterThanOrEqual(seen[i - 1]!)
  })
  it('keeps moving while the load is stuck, and does not finish on its own', () => {
    const seen = run(20, (t) => Math.min(0.8, t / 4))
    const at = (second: number): number => seen[Math.round(second * 60)]!
    expect(at(9)).toBeGreaterThan(at(7) + 0.005)
    expect(Math.max(...seen)).toBeLessThan(0.9)
  })
  it('does not jump when everything comes at once', () => {
    const seen = run(1, () => 1)
    for (let i = 1; i < seen.length; i += 1) expect(seen[i]! - seen[i - 1]!).toBeLessThan(0.013)
    expect(seen[59]!).toBeGreaterThan(0.5)
  })
})
