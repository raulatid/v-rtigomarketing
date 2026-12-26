import { describe, expect, it } from 'vitest'
import { DRAWN_AT } from './horizon'
import { ACROSS, PAST, SCALE } from './monteagudo'

/** Half of the card, in metres of the city, and from where the rock is last seen this way, on the way to the Christ. */
const HALF = 350 * SCALE, NEAREST = 1000

describe('what keeps the plain from being painted over Monteagudo', () => {
  it('is nearer than the plain, and farther than any house, all along', () => {
    for (let away = NEAREST; away <= 5000; away += 250) {
      for (let i = 1; i < ACROSS.length; i += 1) {
        const [a, b] = [ACROSS[i - 1]! * HALF, ACROSS[i]! * HALF]
        for (let t = 0; t <= 1; t += 0.25) {
          // Between two edges of the card the depth goes in a straight line; the plain is a ring round the eye.
          const x = a + (b - a) * t, one = Math.hypot(x, away), deep = (PAST * one) / (Math.hypot(a, away) * (1 - t) + Math.hypot(b, away) * t)
          expect(deep).toBeLessThan(DRAWN_AT)
          expect(deep).toBeGreaterThan(3500)
        }
      }
    }
  })
})
