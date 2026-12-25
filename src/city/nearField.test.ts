import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { Sight } from './nearField'

const camera = new THREE.PerspectiveCamera(46, 1.6, 0.5, 4000), frustum = new THREE.Frustum()
const stand = (x: number, yaw: number, aspect = 1.6): THREE.PerspectiveCamera => {
  camera.aspect = aspect
  camera.position.set(x, 120, 0)
  camera.rotation.set(-0.2, yaw, 0, 'YXZ')
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return camera
}

describe.each([[5, 7], [15, 60]])('a sight with room for %i degrees and %i metres', (degrees, metres) => {
  const sight = new Sight(degrees, metres), turn = ((degrees * Math.PI) / 180) * 0.99
  it('has all that comes into the picture until it says that the eye has turned', () => {
    sight.look(stand(0, 0))
    let shown = 0
    for (const yaw of [-turn, 0, turn]) for (const gone of [-metres, 0, metres]) {
      expect(sight.turned(stand(gone, yaw))).toBe(false)
      frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      for (let x = -1500; x <= 1500; x += 50) for (let z = -1500; z <= 0; z += 50) {
        if (!frustum.containsPoint(new THREE.Vector3(x, 5, z))) continue
        shown += 1
        expect(sight.sees(x, 5, z, 0, Math.hypot(x, 115, z))).toBe(true)
      }
    }
    expect(shown).toBeGreaterThan(1000)
    expect(sight.sees(0, 5, 1200, 5, 1200)).toBe(false)
  })
  it('leaves out what is behind a telephone as well, whose sides are close together', () => {
    sight.look(stand(0, 0, 0.46))
    expect(sight.sees(0, 120, metres + 15, 5, metres + 15)).toBe(false)
    expect(sight.sees(0, 120, metres, 5, metres)).toBe(true)
  })
  it('says so past that, or when the window has another shape', () => {
    sight.look(stand(0, 0))
    expect(sight.turned(stand(0, turn * 1.05))).toBe(true)
    expect(sight.turned(stand(0, 0, 2))).toBe(true)
    expect(sight.turned()).toBe(false)
  })
})
