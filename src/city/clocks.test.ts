import { describe, expect, it } from 'vitest'
import { handsAt, hereInMurcia } from './clocks'
import { towerDials } from './landmarks/dials'

const degrees = (turn: number): number => ((turn * 180) / Math.PI + 360) % 360

describe('the clocks of the city', () => {
  it('tell the time of Murcia, summer and winter', () => {
    expect(hereInMurcia(new Date('2026-12-23T10:30:15Z'))).toBeCloseTo(11 * 3600 + 30 * 60 + 15)
    expect(hereInMurcia(new Date('2027-07-01T22:05:00Z'))).toBeCloseTo(5 * 60)
  })
  it('put each hand where it goes', () => {
    const [hour, minute] = handsAt(15 * 3600 + 45 * 60 + 30)
    expect(degrees(minute)).toBeCloseTo(270)
    expect(degrees(hour)).toBeCloseTo(112.5)
    expect(degrees(handsAt(0, true)[0])).toBeCloseTo(0)
  })
  it('face out of the tower on its four sides', () => {
    const dials = towerDials(), middle = [dials.reduce((all, { at }) => all + at[0] / 4, 0), dials.reduce((all, { at }) => all + at[2] / 4, 0)] as const
    for (const { at, right } of dials) expect((at[0] - middle[0]) * -right[1] + (at[2] - middle[1]) * right[0]).toBeGreaterThan(8.7)
  })
})
