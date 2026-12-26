import { expect, it } from 'vitest'
import { catchUp, spill } from './spill'

const lit = (light: Uint8Array): number => light.reduce((sum, value) => sum + value, 0)

it('lights the street whether the lamp or the map of its light comes first', () => {
  const lamp = [[0, 0], 60, [0.5, 0.4, 0.2]] as const, first = new Uint8Array(256 * 256 * 4), after = new Uint8Array(256 * 256 * 4), none = new Uint8Array(0)
  spill(first, ...lamp)
  spill(none, ...lamp)
  catchUp(after, none)
  expect(lit(first)).toBeGreaterThan(1000)
  // But for the chance that smooths its fall.
  expect(Math.abs(lit(after) - lit(first))).toBeLessThan(lit(first) * 0.05)
  // Once, and not again if another map came.
  const another = new Uint8Array(256 * 256 * 4)
  catchUp(another, none)
  expect(lit(another)).toBe(0)
})
