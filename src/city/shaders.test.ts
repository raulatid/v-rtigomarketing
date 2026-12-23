import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { kinds, writeShaders } from './shaders'

/** A card that takes some pictures to write each shader, and says how many it had at once. */
function card(pictures: number) {
  const coming = new Map<object, number>(), targets: unknown[] = [], asked: THREE.Object3D[] = []
  let now = 0, target: unknown = null, most = 0
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: (to: unknown) => { target = to },
    compile(mesh: THREE.Mesh) {
      expect(mesh.children).toHaveLength(0)
      asked.push(mesh)
      targets.push(target)
      coming.set(mesh.material as THREE.Material, now + pictures)
      most = Math.max(most, [...coming.values()].filter((at) => at > now).length)
    },
    properties: { get: (material: object) => ({ currentProgram: { isReady: () => coming.get(material)! <= now } }) },
  } as unknown as THREE.WebGLRenderer
  return { writer: { renderer, camera: new THREE.Camera(), rest: async () => { now += 1 } }, asked, targets, get most() { return most }, get now() { return now }, get target() { return target } }
}
const shape = new THREE.PlaneGeometry()
const pieces = (many: number): THREE.Mesh[] => Array.from({ length: many }, () => new THREE.Mesh(shape, new THREE.MeshBasicMaterial()))

describe('writing shaders', () => {
  it('asks for one of each, and for a crowd apart', () => {
    const [one] = pieces(1), group = new THREE.Group()
    group.add(one!, new THREE.Mesh(shape, one!.material), new THREE.InstancedMesh(shape, one!.material, 2))
    expect(kinds(group)).toHaveLength(2)
  })
  it('never has more than two on their way, and waits for the last', async () => {
    const all = pieces(9), group = new THREE.Group().add(...all), slow = card(5)
    all[0]!.add(all[1]!)
    await writeShaders(slow.writer, group, new THREE.Scene())
    expect(slow.asked).toHaveLength(9)
    expect(slow.most).toBe(2)
    expect(slow.now).toBeGreaterThanOrEqual(20)
    expect(all[0]!.children).toEqual([all[1]])
  })
  it('writes them for where they will be drawn, and leaves the screen as it was', async () => {
    const mirror = new THREE.WebGLRenderTarget(4, 4), quick = card(0)
    await writeShaders(quick.writer, pieces(3), new THREE.Scene(), mirror)
    expect(quick.targets).toEqual([mirror, mirror, mirror])
    expect(quick.target).toBeNull()
  })
  it('does not wait for ever for a card that does not answer', async () => {
    const lost = card(Infinity)
    await writeShaders(lost.writer, pieces(2), new THREE.Scene())
    expect(lost.now).toBeLessThan(400)
  })
})
