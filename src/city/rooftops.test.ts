import * as THREE from 'three'
import { expect, it } from 'vitest'
import type { Mesh } from './cityWorker'
import { buildRooftops } from './rooftops'

/** Twenty-five tiles of a hundred metres, each with four flat roofs of different heights. */
const tiles = Array.from({ length: 25 }, (_, t): Mesh => {
  const x = (t % 5) * 100 - 250, z = Math.floor(t / 5) * 100 - 250, position: number[] = [], info: number[] = [], tint: number[] = [], index: number[] = []
  for (const [k, [dx, dz]] of ([[4, 4], [54, 4], [4, 54], [54, 54]] as const).entries()) {
    const first = position.length / 3, y = 9 + 3 * k
    for (const [cx, cz] of [[0, 0], [40, 0], [40, 40], [0, 40]] as const) { position.push(x + dx + cx, y, z + dz + cz); info.push(0, 2 + k, (t * 41 + k * 90) % 256, 0); tint.push(150, 140, 130, 0) }
    index.push(first, first + 2, first + 1, first, first + 3, first + 2)
  }
  return { position: new Float32Array(position), info: new Uint8Array(info), tint: new Uint8Array(tint), index: new Uint32Array(index), bounds: [x, 9, z, x + 100, 18, z + 100] }
})

it('draws, of what stands on the roofs, all that is in the picture, once, and from what the card has', () => {
  const mesh = buildRooftops(tiles, new THREE.Material(), false), geometry = mesh.geometry as THREE.InstancedBufferGeometry, at = geometry.getAttribute('aAt') as THREE.InstancedBufferAttribute
  const camera = new THREE.PerspectiveCamera(62, 0.46, 0.3, 4200), frustum = new THREE.Frustum(), view = new THREE.Matrix4(), spot = new THREE.Vector3()
  // The card takes what has been written before anything is drawn, and never in the middle of a picture.
  let card = at.array.slice(), taken = -1
  const picture = (): string[] => {
    if (taken !== at.version) { card = at.array.slice(); taken = at.version }
    camera.updateMatrixWorld()
    mesh.onBeforeRender(null as never, null as never, camera, geometry, mesh.material as THREE.Material, null as never)
    return Array.from({ length: geometry.instanceCount }, (_, i) => card.slice(i * 4, i * 4 + 4).join())
  }
  const look = (x: number, y: number, z: number, turn: number): void => { camera.position.set(x, y, z); camera.lookAt(x + Math.sin(turn) * 50, y - 25, z + Math.cos(turn) * 50) }
  // Every tile is worked out by looking all round from its middle, and that says what there is.
  const all = new Set<string>()
  for (const [x, z] of [[-120, -120], [120, -120], [120, 120], [-120, 120]] as const) for (let turn = 0; turn < 6.4; turn += 0.4) { look(x, 60, z, turn); for (let i = 0; i < 12; i += 1) for (const one of picture()) all.add(one) }
  expect(all.size).toBeGreaterThan(500)
  const names = [...all], spots = names.map((one) => one.split(',').map(Number))
  let seen = 0
  for (let step = 0; step < 400; step += 1) {
    // Some metres and some degrees to a picture.
    look(Math.sin(step / 45) * 190, 30 + (step % 200) / 4, Math.cos(step / 38) * 190, step / 25)
    const now = picture()
    if (!step) continue
    expect(new Set(now).size).toBe(now.length)
    const drawn = new Set(now)
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const [k, one] of spots.entries()) {
      // From farther they are inside their roofs, or are thinner than what shows.
      if (spot.set(one[0]!, one[1]!, one[2]!).distanceTo(camera.position) > 140 || !frustum.containsPoint(spot)) continue
      seen += 1
      if (!drawn.has(names[k]!)) throw new Error(`missing at step ${step}: ${one.join()}`)
    }
  }
  expect(seen).toBeGreaterThan(5000)
})
