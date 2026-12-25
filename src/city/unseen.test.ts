import { PerspectiveCamera } from 'three'
import { expect, it } from 'vitest'
import { createUnseen } from './unseen'

/** A second round the tower at `pace` radians a second. */
const round = (pace: number, covered = false) => {
  const unseen = createUnseen(), camera = new PerspectiveCamera()
  for (let i = 0; i <= 60; i += 1) {
    const a = (pace * i) / 60
    camera.position.set(Math.cos(a) * 410, 128, Math.sin(a) * 410)
    camera.lookAt(0, 28, 0)
    unseen.look(camera, 1 / 60, covered)
  }
  return unseen
}

it('waits while the city hardly moves, and not for ever', () => {
  const tour = round(0.012)
  expect(tour.may(10, 11)).toBe(false)
  expect(tour.may(10, 17.9)).toBe(false)
  expect(tour.may(10, 18)).toBe(true)
})
it('does it with the city going by under the hand, or on the way to a place', () => {
  expect(round(0.8).may(10, 10.1)).toBe(true)
  expect(round(0.012, true).may(10, 10.1)).toBe(true)
})
it('makes a computer wait for nothing', () => { expect(createUnseen(0).may(10, 10)).toBe(true) })
