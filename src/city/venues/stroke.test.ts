import { describe, expect, it } from 'vitest'
import { aside, thrown } from './stroke'

describe('a stroke of the hand', () => {
  it('goes to the next or the one before when it is quick and across', () => {
    expect(aside(-0.2, 0.02, 300)).toBe(1)
    expect(aside(0.2, -0.02, 300)).toBe(-1)
    expect(aside(-0.2, 0.02, 900)).toBe(0)
    expect(aside(-0.02, 0, 100)).toBe(0)
    expect(aside(-0.1, 0.1, 200)).toBe(0)
  })

  it('is worth one place of the ring however short, and never against where it was going', () => {
    expect(thrown(0, 0.15, 0.9, true)).toBe(1)
    expect(thrown(2, 1.85, -0.9, true)).toBe(1)
    expect(thrown(0, 0.6, -1, true)).toBe(0)
    expect(thrown(0, 0.15, 0, true)).toBe(0)
    expect(thrown(0, 0.7, 0, false)).toBe(1)
  })

  it('goes no further than one where one fills the picture', () => {
    expect(thrown(3, 3.9, 9, true)).toBe(4)
    expect(thrown(3, 3.9, 9, false)).toBe(6)
  })
})
