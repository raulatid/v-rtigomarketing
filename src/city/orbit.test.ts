import { describe, expect, it } from 'vitest'
import { CEILING, Orbit, type Pose, REACH } from './orbit'

const FROM: Pose = { x: -298, y: 152, z: 315, atX: 0, atY: 40, atZ: 0 }
const held = (): Orbit => { const orbit = new Orbit(); orbit.take(FROM); return orbit }
const settle = (orbit: Orbit, seconds = 3): Pose => { for (let t = 0; t < seconds; t += 1 / 60) orbit.step(1 / 60, false); return orbit.pose(40) }

describe('the city held from above', () => {
  it('takes over exactly where the flight was', () => {
    const pose = held().pose(40)
    for (const key of ['x', 'y', 'z', 'atX', 'atY', 'atZ'] as const) expect(pose[key]).toBeCloseTo(FROM[key], 3)
  })

  it('goes round the same point, at the same distance', () => {
    const orbit = held()
    orbit.turn(1, 0)
    const { x, y, z } = settle(orbit)
    expect(Math.hypot(x, z)).toBeCloseTo(Math.hypot(FROM.x, FROM.z), 0)
    expect(y).toBeCloseTo(FROM.y, 0)
    expect(Math.hypot(x - FROM.x, z - FROM.z)).toBeGreaterThan(300)
  })

  it('never goes under the roofs, nor so far that the city ends', () => {
    const orbit = held()
    orbit.turn(0, -9)
    orbit.zoom(0.001)
    expect(settle(orbit).y).toBeGreaterThanOrEqual(CEILING)
    orbit.turn(0, 9)
    orbit.zoom(1000)
    expect(settle(orbit).y).toBeLessThan(REACH.far + 41)
    orbit.pan(50, 50)
    const { atX, atZ } = settle(orbit)
    expect(Math.hypot(atX, atZ)).toBeLessThan(951)
  })

  it('brings what is on the right under the eye when the ground is dragged left', () => {
    const orbit = new Orbit()
    // From the south, looking north: the east is on the right.
    orbit.take({ x: 0, y: 200, z: 300, atX: 0, atY: 0, atZ: 0 })
    orbit.pan(-0.5, 0)
    expect(settle(orbit).atX).toBeGreaterThan(50)
    orbit.pan(0, 0.5)
    expect(settle(orbit).atZ).toBeLessThan(-50)
  })

  it('starts turning again when it is left alone, unless motion is unwelcome', () => {
    const orbit = held()
    orbit.turn(0.01, 0)
    const before = settle(orbit, 4)
    const after = settle(orbit, 20)
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(20)
    const calm = held()
    for (let t = 0; t < 20; t += 1) calm.step(1, true)
    expect(calm.pose(40).x).toBeCloseTo(FROM.x, 3)
  })
})
