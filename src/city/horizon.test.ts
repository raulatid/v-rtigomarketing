import * as THREE from 'three'
import { expect, it } from 'vitest'
import { buildHorizon } from './horizon'
import type { Shared } from './materials'
import { SCALE } from './monteagudo'
import { PLACE } from './monteagudoModel'
import { atOnce } from './turns'

const uniforms = new Proxy({}, { get: (_, name) => (name === 'uSnow' ? { value: 1 } : { value: 0 }), ownKeys: () => [] }) as Shared
const { group } = atOnce(buildHorizon(uniforms, { uMoon: { value: new THREE.Vector3() }, uMoonSun: { value: new THREE.Vector4() } }, true))
const meshes: THREE.Mesh[] = []
group.traverse((one) => { if ((one as THREE.Mesh).isMesh) meshes.push(one as THREE.Mesh) })
const range = meshes.find(({ geometry }) => geometry.getAttribute('aFar'))!, rock = meshes.find(({ geometry }) => geometry.getAttribute('aLit'))!

let frame = 0
/** Which corners of its index are drawn from there. */
function drawn(mesh: THREE.Mesh, camera: THREE.Camera): Set<number> {
  const kept = new Set<number>(), keep = (from: number, count: number): void => { for (let i = 0; i < count; i += 1) kept.add(from + i) }
  const gl = { getExtension: () => null, drawElements: (_: number, count: number, __: number, offset: number) => keep(offset / 4, count) }
  const all = [{ info: { render: { frame: (frame += 1) }, update: () => {} }, getContext: () => gl }, null, camera, mesh.geometry, mesh.material, null] as unknown as Parameters<THREE.Mesh['onBeforeRender']>
  mesh.onBeforeRender(...all)
  const { start, count } = mesh.geometry.drawRange, index = mesh.geometry.index!.count
  keep(start, Math.min(count, index - start))
  mesh.onAfterRender(...all)
  return kept
}

it('leaves out of the ranges and of Monteagudo nothing that is in the picture', () => {
  const eye = new THREE.Vector3(), at = new THREE.Vector3(), far = range.geometry.getAttribute('aFar'), body = rock.geometry.getAttribute('position'), shares: number[] = []
  let hidden = 0
  for (const aspect of [0.46, 1.6]) for (const height of [2, 152, 600]) for (let turn = 0; turn < 24; turn += 1) {
    const camera = new THREE.PerspectiveCamera(aspect < 1 ? 62 : 46, aspect, 0.3, 9000)
    camera.position.copy(eye.set(-298 + turn * 40, height, 315 - turn * 30))
    camera.lookAt(eye.x + Math.sin(turn * 0.2618) * 300, height * (turn % 3 ? 0.3 : 1), eye.z - Math.cos(turn * 0.2618) * 300)
    camera.updateMatrixWorld()
    const inside = (): boolean => { at.project(camera); return Math.abs(at.x) < 1 && Math.abs(at.y) < 1 && Math.abs(at.z) < 1 }
    const ranges = drawn(range, camera), order = range.geometry.index!
    for (let i = 0; i < order.count; i += 1) if (!ranges.has(i)) {
      const v = order.getX(i), k = 3700 / far.getZ(v)
      at.set(eye.x + far.getX(v) * 3700, eye.y + (far.getW(v) - eye.y) * k, eye.z + far.getY(v) * 3700)
      if (inside()) throw new Error(`${aspect} ${height} ${turn}: a range is missing`)
    }
    shares.push(ranges.size / order.count)
    if (drawn(rock, camera).size) continue
    hidden += 1
    for (let v = 0; v < body.count; v += 7) {
      at.set(PLACE.x + body.getX(v) * SCALE, body.getY(v) * SCALE, PLACE.z + body.getZ(v) * SCALE)
      if (inside()) throw new Error(`${aspect} ${height} ${turn}: Monteagudo is missing`)
    }
  }
  expect(shares.reduce((a, b) => a + b) / shares.length).toBeLessThan(0.45)
  expect(hidden).toBeGreaterThan(80)
})
