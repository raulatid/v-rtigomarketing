import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { covered, createCloseups, SIGHTS, type Sight } from './closeups'

const sight = (name: string): Sight => SIGHTS.find((one) => one.name === name)!
const camera = (aspect: number, fov = 46): THREE.PerspectiveCamera => {
  const eye = new THREE.PerspectiveCamera(fov, aspect, 0.3, 4200)
  eye.updateProjectionMatrix()
  return eye
}
/** Before it, a way out and up. */
const stand = (eye: THREE.PerspectiveCamera, { at: [x, y, z], out }: Sight, far: number, up: number): void => {
  eye.position.set(x + out[0] * far, y + up, z + out[1] * far)
  eye.lookAt(x, y, z)
  eye.updateMatrixWorld()
}
const wall = (x0: number, z0: number, x1: number, z1: number, floors: number): Float32Array => new Float32Array([x0, z0, x1, z1, 0, Math.hypot(x1 - x0, z1 - z0), 0, floors, 0, 0, 0, 0])

describe('the windows one can go up to', () => {
  it('face out of their walls, by a metre', () => {
    for (const { out } of SIGHTS) expect(Math.hypot(...out)).toBeCloseTo(1, 3)
    // The one who plays looks at the stadium, the tenth at the square and the office at its avenue.
    expect(sight('player').out[1]).toBeLessThan(-0.9)
    expect(sight('hispania').out[1]).toBeGreaterThan(0.9)
    expect(sight('office').out[0]).toBeGreaterThan(0.5)
  })

  it('are pressed where they are seen, and only from before them', () => {
    const eye = camera(1.6), ups = createCloseups(eye, new Float32Array(), false)
    for (const one of SIGHTS) {
      stand(eye, one, 120, 60)
      expect(ups.under(0, 0, 900, false)).toBe(one)
      expect(ups.under(0.5, 0, 900, false)).toBeNull()
      stand(eye, one, -120, 60)
      expect(ups.under(0, 0, 900, false)).toBeNull()
    }
  })

  it('are not pressed through a house, unless one sees them over it', () => {
    const eye = new THREE.Vector3(0, 60, 100)
    expect(covered(wall(-10, 50, 10, 50, 15), eye, [0, 10, 0])).toBe(true)
    expect(covered(wall(-10, 50, 10, 50, 6), eye, [0, 10, 0])).toBe(false)
    expect(covered(wall(20, 50, 40, 50, 15), eye, [0, 10, 0])).toBe(false)
  })

  it('are whole in the picture on arriving, upright or lying down', () => {
    for (const [aspect, fov] of [[1.6, 46], [0.46, 62]] as const) for (const one of SIGHTS) {
      const eye = camera(aspect, fov), ups = createCloseups(eye, new Float32Array(), false)
      stand(eye, one, 110, 70)
      ups.go(one)
      for (let i = 0; i < 300; i += 1) ups.step(1 / 60)
      eye.updateMatrixWorld()
      expect(ups.moving).toBe(false)
      const [x, y, z] = one.at, [ox, oz] = one.out
      for (const s of [-0.5, 0.5]) for (const h of [-0.5, 0.5]) {
        const corner = new THREE.Vector3(x - oz * one.wide * s, y + one.high * h, z + ox * one.wide * s).project(eye)
        expect(Math.max(Math.abs(corner.x), Math.abs(corner.y))).toBeLessThan(0.85)
      }
    }
  })

  it('never stop the eye behind the wall, wherever the hand leans it', () => {
    const one = sight('player'), eye = camera(1.6), ups = createCloseups(eye, new Float32Array(), false)
    stand(eye, one, 200, 90)
    ups.go(one)
    for (let i = 0; i < 400; i += 1) {
      ups.lean(i % 90 < 45 ? 1 : -1, 1)
      ups.step(1 / 60)
      expect((eye.position.x - one.at[0]) * one.out[0] + (eye.position.z - one.at[2]) * one.out[1]).toBeGreaterThan(1)
    }
    expect(ups.zoom(1.05)).toBe(true)
    expect(ups.zoom(1.6)).toBe(false)
  })
})
