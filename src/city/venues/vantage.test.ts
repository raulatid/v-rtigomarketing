import { describe, expect, it } from 'vitest'
import { type Sight, type Stand, swoop, Vantage, type View, whenAt } from './vantage'

const VIEW: View = {
  first: { yaw: 0.2, pitch: 0.1, near: 0.3 }, sides: 1.2,
  heights: (near) => [-0.3 + 0.2 * near, 0.6],
  sight({ yaw, pitch, near }: Stand): Sight {
    const reach = 40 - 34 * near, flat = Math.cos(pitch) * reach
    return { eye: { x: Math.sin(yaw) * flat, y: 10 + Math.sin(pitch) * reach, z: Math.cos(yaw) * flat }, at: { x: 0, y: 10, z: 0 } }
  },
}
const run = (one: Vantage, seconds: number): void => { for (let t = 0; t < seconds; t += 1 / 60) one.step(1 / 60) }

describe('standing before something', () => {
  it('begins where the place says', () => { expect(new Vantage(VIEW, false).stand).toEqual(VIEW.first) })
  it('follows the hand and never leaves the limits, however hard it is pulled', () => {
    const one = new Vantage(VIEW, false)
    for (let i = 0; i < 80; i += 1) { one.turn(-0.3, 0.4); one.step(1 / 60) }
    run(one, 3)
    expect(one.stand.yaw).toBeCloseTo(1.2, 2)
    expect(one.stand.pitch).toBeCloseTo(0.6, 2)
    for (let i = 0; i < 80; i += 1) { one.turn(0.3, -0.4); one.zoom(0.7); one.step(1 / 60) }
    run(one, 3)
    expect(one.stand.yaw).toBeCloseTo(-1.2, 2)
    expect(one.stand.near).toBeCloseTo(1, 2)
    expect(one.stand.pitch).toBeCloseTo(-0.1, 2)
  })
  it('gets up by itself when coming closer would leave it too low', () => {
    const one = new Vantage(VIEW, false)
    for (let i = 0; i < 20; i += 1) one.turn(0, -0.5)
    run(one, 2)
    expect(one.stand.pitch).toBeCloseTo(-0.24, 2)
    one.zoom(0.01)
    run(one, 2)
    expect(one.stand.pitch).toBeCloseTo(-0.1, 2)
  })
  it('goes on turning when it is thrown, and stops', () => {
    const one = new Vantage(VIEW, false)
    one.turn(-0.04, 0)
    one.step(1 / 60)
    one.release()
    run(one, 0.1)
    const early = one.stand.yaw
    run(one, 2.5)
    const late = one.stand.yaw
    expect(late).toBeGreaterThan(early + 0.1)
    run(one, 1)
    expect(Math.abs(one.stand.yaw - late)).toBeLessThan(0.02)
  })
  it('stays where it is left if the hand had stopped before letting go', () => {
    const one = new Vantage(VIEW, false)
    one.turn(-0.04, 0)
    run(one, 2)
    const { yaw } = one.stand
    one.release()
    run(one, 1)
    expect(one.stand.yaw).toBeCloseTo(yaw, 4)
  })
  it('obeys and does nothing else for whoever asked for less motion', () => {
    const one = new Vantage(VIEW, true)
    one.turn(0.1, 0)
    one.release()
    one.step(1 / 60)
    const { yaw } = one.stand, { eye } = one.sight(1.6)
    run(one, 30)
    expect(one.stand.yaw).toBe(yaw)
    expect(one.sight(1.6).eye).toEqual(eye)
  })
  it('comes up to it at a press, and goes back at another', () => {
    const one = new Vantage(VIEW, false)
    for (let i = 0; i < 2; i += 1) one.nearer()
    run(one, 2)
    expect(one.stand.near).toBeCloseTo(1, 2)
    expect(one.key('Enter')).toBe(true)
    run(one, 2)
    expect(one.stand.near).toBeCloseTo(VIEW.first.near, 2)
  })
  it('breathes when it is left alone, and not much', () => {
    const one = new Vantage(VIEW, false), start = one.sight(1.6).eye
    let far = 0
    for (let t = 0; t < 60; t += 1 / 60) {
      one.step(1 / 60)
      const { eye } = one.sight(1.6)
      far = Math.max(far, Math.hypot(eye.x - start.x, eye.y - start.y, eye.z - start.z))
    }
    expect(far).toBeGreaterThan(0.4)
    expect(far).toBeLessThan(3)
  })
  it('takes the arrows and the signs, and leaves the rest of the keyboard alone', () => {
    const one = new Vantage(VIEW, false)
    expect(one.key('ArrowLeft')).toBe(true)
    expect(one.key('+')).toBe(true)
    expect(one.key('Escape')).toBe(false)
    run(one, 2)
    expect(one.stand.near).toBeCloseTo(0.42, 2)
  })
})

describe('the flight to it', () => {
  const gate: Sight = { eye: { x: -300, y: -60, z: 2200 }, at: { x: 0, y: 40, z: 0 } }, stand: Sight = { eye: { x: 14, y: -6, z: 20 }, at: { x: 0, y: 2, z: 1 } }
  const far = ({ eye }: Sight): number => Math.hypot(eye.x - stand.at.x, eye.y - stand.at.y, eye.z - stand.at.z)
  it('leaves from the gate and arrives at the stand', () => {
    const first = swoop(gate, stand, 0), last = swoop(gate, stand, 1)
    for (const k of ['x', 'y', 'z'] as const) {
      expect(first.eye[k]).toBeCloseTo(gate.eye[k], 5)
      expect(last.eye[k]).toBeCloseTo(stand.eye[k], 5)
    }
    expect(first.at).toEqual(gate.at)
    expect(last.at).toEqual(stand.at)
  })
  it('always gets nearer, with no jolt', () => {
    let before = swoop(gate, stand, 0)
    for (let k = 1; k <= 200; k += 1) {
      const now = swoop(gate, stand, k / 200)
      expect(far(now)).toBeLessThanOrEqual(far(before) + 1e-6)
      expect(far(before) / far(now)).toBeLessThan(1.09)
      before = now
    }
  })
  it('says when it is as near as is asked', () => {
    expect(far(swoop(gate, stand, whenAt(gate, stand, 400)))).toBeCloseTo(400, 0)
    expect(whenAt(gate, stand, 2)).toBeCloseTo(1, 5)
  })
})
