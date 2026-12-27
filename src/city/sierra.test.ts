import * as THREE from 'three'
import { expect, it } from 'vitest'
import { PLACE } from './monteagudoModel'
import type { Shared } from './materials'
import { buildSierra, facesSierra } from './sierra'
import { atOnce } from './turns'

const uniforms = new Proxy({}, { get: () => ({ value: 0 }), ownKeys: () => [] }) as Shared
const land = (atOnce(buildSierra(uniforms, { value: new THREE.Texture() })).children as THREE.Mesh[])[0]!, body = land.geometry.getAttribute('position')

const eyeAt = (x: number, y: number, z: number, way: number, down: number, aspect: number, roll = 0): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(aspect < 1 ? 62 : 46, aspect, 0.3, 9000), a = (way * Math.PI) / 180
  camera.position.set(x, y, z)
  camera.lookAt(x + Math.sin(a) * 100, y - down * 100, z - Math.cos(a) * 100)
  camera.rotateZ(roll)
  camera.updateMatrixWorld()
  return camera
}

it('has the sierra drawn whenever any of it is in the picture, and not when none can be', () => {
  // It is there or not as a whole: the sphere it had left its eastern end out, and a hill jumped in from one picture to the next.
  expect(land.frustumCulled).toBe(false)
  const at = new THREE.Vector3()
  let drawn = 0, needed = 0, looks = 0
  // Over the city, its edges, and at the foot of the Christ of Monteagudo, that looks at it too.
  for (const [x, y, z] of [[0, 40, 0], [-458, 328, 632], [700, 62, 200], [-1500, 235, -1400], [1500, 90, 1300], [-1300, 90, 1300], [1368, -3, 250], [PLACE.x, 120, PLACE.z]] as const) for (const aspect of [0.46, 1.6]) for (const down of [0, 0.5]) for (let way = 0; way < 360; way += 5) {
    // Whoever flies leans.
    const camera = eyeAt(x, y, z, way, down, aspect, (way % 3) * 0.12), said = facesSierra(camera)
    looks += 1
    drawn += Number(said)
    let inside = false
    // The planes near and far say nothing here: it is drawn nearer than it is.
    for (let v = 0; v < body.count && !inside; v += 3) { at.fromBufferAttribute(body, v).applyMatrix4(camera.matrixWorldInverse); if (at.z < 0) { at.applyMatrix4(camera.projectionMatrix); inside = Math.abs(at.x) < 1 && Math.abs(at.y) < 1 } }
    needed += Number(inside)
    if (inside && !said) throw new Error(`from ${x} ${z}, looking ${way}, ${down} down: the sierra is missing`)
  }
  expect(drawn / looks).toBeLessThan(needed / looks + 0.12)
})

/** Where one is on arriving, and the map on a telephone and on a computer: the eye, and what it looks at. */
const OPENS = [[-298, 152, 315], [0, 40, 0]] as const, TALL = [[-672.9, 829.8, 715.9], [100, 0, 20]] as const, WIDE = [[-458.5, 328.8, 632.2], [30, 0, 50]] as const
it('leaves the sierra out of what one sees on arriving, and out of the map', () => {
  for (const aspect of [0.46, 1.6, 2.2]) {
    const camera = new THREE.PerspectiveCamera(aspect < 1 ? 62 : 46, aspect, 0.3, 9000)
    for (const [eye, to] of [OPENS, aspect < 1 ? TALL : WIDE]) {
      camera.position.set(eye[0], eye[1], eye[2])
      camera.lookAt(to[0], to[1], to[2])
      camera.updateMatrixWorld()
      expect(facesSierra(camera)).toBe(false)
    }
  }
})
