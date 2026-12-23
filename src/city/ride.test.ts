import { describe, expect, it } from 'vitest'
import { MAP_MIN, MAP_SIZE } from './format'
import { Terrain } from './paths'
import { advance, type Controls, nearestFree, type Ride, TOP_SPEED } from './ride'

const STEP = 1 / 60
const still = (): Ride => ({ x: 0, z: 0, yaw: 0, speed: 0, steer: 0, stuck: 0 })
const go = (ride: Ride, controls: Controls, terrain: Terrain, seconds: number): void => {
  for (let t = 0; t < seconds; t += STEP) advance(ride, controls, terrain, STEP)
}
const full: Controls = { throttle: 1, steer: 0, boost: false }

/** An empty square with a wall across it, twenty metres to the south. */
function square(): Terrain {
  const mask = new Uint8Array(MAP_SIZE * MAP_SIZE)
  for (let x = -40; x < 40; x += 1) mask[(20 - MAP_MIN.z) * MAP_SIZE + x - MAP_MIN.x] = 1
  return new Terrain(mask)
}

describe('riding the scooter', () => {
  it('reaches twenty-five kilometres an hour and no more', () => {
    const ride = still()
    ride.yaw = Math.PI
    go(ride, full, square(), 12)
    expect(ride.speed * 3.6).toBeGreaterThan(23)
    expect(ride.speed).toBeLessThanOrEqual(TOP_SPEED + 0.05)
    expect(ride.z).toBeLessThan(-50)
  })

  it('stops at a wall, says it is stuck, and backs off', () => {
    const ride = still(), terrain = square()
    go(ride, full, terrain, 10)
    expect(ride.z).toBeLessThan(20)
    expect(ride.stuck).toBeGreaterThan(2.5)
    go(ride, { throttle: -1, steer: 0, boost: false }, terrain, 3)
    expect(ride.z).toBeLessThan(18)
  })

  it('slides along a wall met at an angle', () => {
    const ride = still()
    ride.yaw = 0.9
    go(ride, full, square(), 6)
    expect(ride.z).toBeLessThan(20)
    expect(ride.x).toBeGreaterThan(20)
  })

  it('rolls to a halt when nobody pushes', () => {
    const ride = still()
    ride.yaw = Math.PI
    go(ride, full, square(), 4)
    go(ride, { throttle: 0, steer: 0, boost: false }, square(), 8)
    expect(Math.abs(ride.speed)).toBeLessThan(0.05)
  })

  it('never puts anybody inside a wall', () => {
    const terrain = square(), free = nearestFree(terrain, 0, 20.5)
    expect(terrain.fits(free.x, free.z, 1)).toBe(true)
  })
})
