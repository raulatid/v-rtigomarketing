import { describe, expect, it } from 'vitest'
import { isChristmas } from './season'

describe('the Christmas season', () => {
  it('starts in December and ends after the Three Kings', () => {
    expect(isChristmas(new Date(2026, 10, 30, 23))).toBe(false)
    expect(isChristmas(new Date(2026, 11, 23))).toBe(true)
    expect(isChristmas(new Date(2027, 0, 6, 23))).toBe(true)
    expect(isChristmas(new Date(2027, 0, 7))).toBe(false)
  })
})
