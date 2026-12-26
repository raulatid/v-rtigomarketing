import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { expect, it, vi } from 'vitest'
import type { CityData } from './cityWorker'
import { grow } from './crownsGrow'
import { TURNS } from './crownsShader'
import { FACADE_BYTES, WALL_FIELDS } from './format'
import type { Materials, Shared } from './materials'
import { buildStreet } from './street'
import type { Planted } from './trees'
import type { Made, Turns } from './turns'

vi.mock('./lawn', () => ({ buildLawn: () => ({ group: new THREE.Group(), update: () => {} }) }))

const whole = <T,>(turns: Turns<T>): T => { for (;;) { const { done, value } = turns.next(); if (done) return value as T } }
/** A town of straight streets, balconies on one side and bays on the other, with the trees that the real one has written down. */
function town(small: boolean) {
  const walls: number[] = [], lamps: number[] = [], facades = new Uint8Array(FACADE_BYTES * 2)
  for (const [record, kind] of [[0, 1], [1, 2]] as const) for (let row = 0; row < 3; row += 1) {
    facades[record * FACADE_BYTES + 32 + row * 4] = kind
    facades[record * FACADE_BYTES + 44 + row] = 1
    facades[record * FACADE_BYTES + 47] = 31
  }
  for (let x = -200; x <= 0; x += 25) for (let z = 200; z <= 400; z += 25) {
    walls.push(x, z, x + 18, z, 0, 18, 0, 6, 0, 1, x * 0.3, (z / 25) % 2, x, z + 18, x, z, 0, 18, 0, 6, 0, 1, z * 0.3, (x / 25) & 1)
    lamps.push(x - 3, z - 3, 1, 0, (x / 25) & 1)
  }
  expect(walls.length % WALL_FIELDS).toBe(0)
  const index = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityData['index']
  const data = { index, tiles: [], trees: new Float32Array(0), crowns: new Float32Array(0), lamps: new Float32Array(lamps), facades, wallList: new Float32Array(walls), mask: new Uint8Array(4096 * 4096).fill(1) } as unknown as CityData
  const material = new THREE.MeshBasicMaterial(), shared = { uHeight: { value: 1600 }, uLeaves: { value: null } } as unknown as Shared, sparing = { begin: () => {} }
  const alone = { value: 1 }, planted = { painted: { boughs: { dispose: () => {} } }, grown: grow(), zoom: { value: 1700 }, alone, uniforms: {}, cut: {}, far: { material, solid: material, develop: () => {} } } as unknown as Planted
  const street = whole(buildStreet(data, { prop: material, balcony: material, railing: material, sparing } as unknown as Materials, shared, small, planted))
  const hung: Made<typeof street.nearby> = whole(street.nearby())
  return { street, hung, alone }
}
const stand = (x: number, y: number, z: number, yaw: number, fov = 62): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(fov, 375 / 812, 0.3, 4200)
  camera.position.set(x, y, z)
  camera.rotation.set(-0.08, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  return camera
}

it('hangs from the houses all that comes into the picture, and little of what is behind one', () => {
  const { street, hung } = town(true), crowds = hung.children as THREE.InstancedMesh[], matrix = new THREE.Matrix4(), at = new THREE.Vector3()
  const places = (): string[][] => crowds.map((crowd) => Array.from({ length: crowd.count }, (_, i) => { crowd.getMatrixAt(i, matrix); return at.setFromMatrixPosition(matrix).toArray().map((n) => n.toFixed(2)).join(' ') }))
  let there = 0, dealt = 0, shown = 0
  for (const [x, z] of [[-103, 303], [-4, 290], [-128, 391]] as const) for (let turn = 0; turn < 12; turn += 1) {
    const yaw = turn * 0.5236, from = stand(x, 1.7, z, yaw)
    street.update(from.position)
    const all = places()
    street.update(new THREE.Vector3(9e3, 60, 9e3))
    street.update(from.position, from)
    // As far as one may go and turn with no more being dealt out.
    for (const [dx, dy, dyaw] of [[0, 0, 0], [2, 0, 0.14], [0, 2, -0.14], [-2, 0, 0.14]] as const) {
      const camera = stand(x + dx, 1.7 + Math.abs(dy) / 2, z + dy, yaw + dyaw), sight = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      const before = crowds.map(({ instanceMatrix }) => instanceMatrix.version)
      street.update(camera.position, camera)
      expect(crowds.map(({ instanceMatrix }) => instanceMatrix.version)).toEqual(before)
      const now = places()
      crowds.forEach((crowd, k) => {
        crowd.geometry.computeBoundingSphere()
        const kept = new Set(now[k])
        for (const one of all[k]!) {
          const [px, py, pz] = one.split(' ').map(Number) as [number, number, number], { center, radius } = crowd.geometry.boundingSphere!
          // Anything of it: from its foot to its top, and as wide as a bay.
          if (![0, center.y, center.y * 2].some((up) => sight.containsPoint(at.set(px, py + up, pz))) && !sight.intersectsSphere(new THREE.Sphere(at.set(px, py + center.y, pz).clone(), radius * 0.6))) continue
          shown += 1
          if (!kept.has(one)) throw new Error(`${x} ${z} ${turn} ${dx} ${dy}: ${k} is missing at ${one}`)
        }
      })
    }
    there += all.flat().length
    dealt += places().flat().length
  }
  expect(shown).toBeGreaterThan(500)
  expect(dealt).toBeLessThan(there * 0.3)
  // A wider lens has more in it; the same eye, from the air, nothing.
  street.update(stand(-103, 1.7, 303, 0, 30).position, stand(-103, 1.7, 303, 0, 30))
  const narrow = places().flat().length
  street.update(stand(-103, 1.7, 303, 0).position, stand(-103, 1.7, 303, 0))
  expect(places().flat().length).toBeGreaterThan(narrow)
  street.update(new THREE.Vector3(-103, 60, 303), stand(-103, 60, 303, 0))
  expect(places().flat()).toEqual([])
})

it('draws the bark of each tree once, fading or not', () => {
  const { street, alone } = town(true), gl = { TRIANGLES: 4, UNSIGNED_INT: 5125, UNSIGNED_SHORT: 5123, drawElementsInstanced: vi.fn() }, renderer = { getContext: () => gl, info: { update: () => {} } }
  street.leaves.update()
  expect(alone.value).toBe(0)
  const groves = street.leaves.object.children.filter((one) => (one as THREE.Mesh).isMesh) as THREE.Mesh<THREE.InstancedBufferGeometry>[]
  let fading = 0, plain = 0
  for (const [x, z] of [[-150, 100], [-159, -600], [-140, 380], [-195, -870]] as const) for (let turn = 0; turn < 8; turn += 1) for (const [dx, dz] of [[0, 0], [6.5, 0], [0, -6.5]] as const) {
    if (!dx && !dz) street.update(new THREE.Vector3(9e3, 9, 9e3), stand(9e3, 9, 9e3, 0))
    const camera = stand(x + dx, 1.7, z + dz, turn * 0.785), scale = (1600 * camera.projectionMatrix.elements[5]!) / 2
    street.update(camera.position, camera)
    groves.forEach((leaves, g) => {
      const solid = groves[g + 1], { instanceCount, drawRange, attributes, index } = leaves.geometry
      // Each with holes goes before the same without them; the bulbs have no other.
      if (!drawRange.start) return
      expect(solid!.geometry.drawRange).toEqual({ start: 0, count: drawRange.start })
      expect(solid!.geometry.instanceCount).toBe(instanceCount)
      gl.drawElementsInstanced.mockClear()
      ;(leaves.onAfterRender as unknown as (renderer: unknown) => void)(renderer)
      const [, count = 0, type, from, late = 0] = (gl.drawElementsInstanced.mock.lastCall ?? []) as number[], place = attributes.aPlace as THREE.InterleavedBufferAttribute, size = attributes.aSize as THREE.InterleavedBufferAttribute
      if (late) expect([count, type, from]).toEqual([drawRange.start, index!.array instanceof Uint32Array ? 5125 : 5123, 0])
      for (let i = 0; i < instanceCount; i += 1) {
        // As `CROWN_VERTEX` has it: whole, its bark is the solid one's; fading, of whoever draws its leaves.
        const far = camera.position.distanceTo(new THREE.Vector3(place.getX(i), size.getY(i) * 0.6, place.getY(i))), left = (far * TURNS) / (scale * Math.max(size.getY(i), 2 * size.getX(i)))
        if (left > 0.94 && left < 1) { fading += 1; expect(i).toBeLessThan(late) } else if (i >= late) plain += 1
      }
    })
  }
  expect(fading).toBeGreaterThan(10)
  expect(plain).toBeGreaterThan(fading * 3)
})
