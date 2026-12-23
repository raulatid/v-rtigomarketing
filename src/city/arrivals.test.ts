import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { send } from './arrivals'

const camera = new THREE.Camera()
const cardThat = (render: (object: THREE.Object3D) => void) =>
  ({ setScissor() {}, setScissorTest() {}, render }) as unknown as THREE.WebGLRenderer

describe('what is only put out near the visitor', () => {
  const rail = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), 5)
  const leaves = new THREE.Mesh(new THREE.InstancedBufferGeometry(), rail.material)
  const count = (): void => { leaves.geometry.instanceCount = 0 }
  const group = new THREE.Group().add(rail, leaves)
  const reset = (): void => {
    rail.count = leaves.geometry.instanceCount = 0
    rail.visible = false
    leaves.onBeforeRender = count
  }

  it('is sent to the card although there is none of it yet, and is left as it was', () => {
    reset()
    send(cardThat(() => {
      leaves.onBeforeRender(...([] as unknown as Parameters<typeof leaves.onBeforeRender>))
      expect([rail.count, leaves.geometry.instanceCount, rail.visible, rail.frustumCulled]).toEqual([1, 1, true, false])
    }), camera, group)
    expect([rail.count, leaves.geometry.instanceCount, rail.visible, rail.frustumCulled]).toEqual([0, 0, false, true])
    expect(leaves.onBeforeRender).toBe(count)
  })

  it('is left as it was if the card complains', () => {
    reset()
    expect(() => send(cardThat(() => { throw new Error('lost') }), camera, group)).toThrow('lost')
    expect([rail.count, leaves.geometry.instanceCount, rail.visible]).toEqual([0, 0, false])
  })
})
