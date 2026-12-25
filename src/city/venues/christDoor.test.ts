import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { PLACE } from '../monteagudoModel'
import { buildChristDoor, christGate } from './christDoor'
import { behindRoofs } from './horizonDoor'

/** One wall across the way to him, a hundred metres off, so high. */
const wall = (top: number): Float32Array => { const far = Math.hypot(PLACE.x, PLACE.z), dx = PLACE.x / far, dz = PLACE.z / far; return new Float32Array([dx * 100 + dz * 60, dz * 100 - dx * 60, dx * 100 - dz * 60, dz * 100 + dx * 60, 0, 120, 0, top, 0, 0, 0, 0]) }
const looking = (y: number, aspect: number): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(aspect < 1 ? 62 : 46, aspect, 0.3, 4200)
  camera.position.set(0, y, 0)
  camera.lookAt(PLACE.x, 292, PLACE.z)
  camera.updateMatrixWorld()
  return camera
}
const doorWith = (walls: Float32Array) => buildChristDoor({ data: { wallList: walls } as never, still: false }).door

describe('the Christ, pressed from the city', () => {
  it('answers on him and round him, more to a finger than to a pointer', () => {
    const door = doorWith(new Float32Array()), camera = looking(165, 390 / 844)
    expect(door.under(0, 0, camera, 844, true)).toBe(true)
    expect(door.under((25 * 2) / 390, 0, camera, 844, true)).toBe(true)
    expect(door.under(0, (25 * 2) / 844, camera, 844, true)).toBe(true)
    expect(door.under(0, (25 * 2) / 844, camera, 844, false)).toBe(false)
    expect(door.under(0.6, 0.3, camera, 844, true)).toBe(false)
  })
  it('is not there for whoever has a house before it, nor behind one', () => {
    const camera = looking(60, 1.6)
    expect(doorWith(wall(200)).under(0, 0, camera, 900, false)).toBe(false)
    expect(doorWith(wall(20)).under(0, 0, camera, 900, false)).toBe(true)
    camera.lookAt(-PLACE.x, 60, -PLACE.z)
    camera.updateMatrixWorld()
    expect(doorWith(new Float32Array()).under(0, 0, camera, 900, false)).toBe(false)
  })
  it('does not take for a house in the way what is behind one', () => {
    expect(behindRoofs({ x: 0, y: 50, z: 0 }, { x: -PLACE.x, y: 0, z: -PLACE.z }, wall(200))).toBe(false)
  })
  it('leaves from over the roofs, looking at him, and comes back to where the city can be held', () => {
    for (const eye of [{ x: 0, y: 165, z: 0 }, { x: -900, y: 60, z: 900 }, { x: 700, y: 520, z: -900 }]) {
      const { at, look } = christGate(eye), way = Math.atan2(PLACE.x - at[0], PLACE.z - at[2])
      expect(at[1]).toBeGreaterThan(120)
      expect(Math.atan2(look[0] - at[0], look[2] - at[2])).toBeCloseTo(way, 5)
      // The orbit does not go further than 950 from the tower.
      expect(Math.hypot(look[0], look[2])).toBeLessThan(950)
    }
  })
})
