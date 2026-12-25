import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { createArrivals, send } from './arrivals'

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

describe('sending ahead', () => {
  it('goes on with the rest of the line when the card refuses a piece', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {}), sent: THREE.Object3D[] = []
    const renderer = Object.assign(cardThat((object) => {
      sent.push(object)
      if (object.name === 'gone') throw new TypeError('null is not an object')
    }), { properties: { get: () => ({}) } })
    const arrivals = createArrivals({ renderer, camera, scene: new THREE.Scene(), pause: async () => {}, joined() {} }, [])
    const pieces = ['gone', 'here'].map((name) => Object.assign(new THREE.Mesh(), { name }))
    await arrivals.sendAll(new THREE.Group().add(...pieces))
    expect(sent.map(({ name }) => name)).toEqual(['gone', 'here'])
    expect(said).toHaveBeenCalledOnce()
    said.mockRestore()
  })
})

describe('what is only for whoever comes down', () => {
  it('waits for its moment before each piece, and is in the city when all of it has been sent', async () => {
    const sent: string[] = [], scene = new THREE.Scene(), joined = vi.fn()
    const renderer = Object.assign(cardThat((object) => { sent.push(object.name) }), { properties: { get: () => ({}) }, compile() {}, getRenderTarget: () => null, setRenderTarget() {} })
    const arrivals = createArrivals({ renderer, camera, scene, pause: async () => {}, joined }, [])
    const object = new THREE.Group().add(...['lamp', 'rail'].map((name) => Object.assign(new THREE.Mesh(), { name })))
    const turns: (readonly [number, boolean])[] = []
    await arrivals.later(() => ({ object }), async () => { turns.push([sent.length, scene.children.includes(object)]) })
    expect(turns).toEqual([[0, false], [1, false]])
    expect(sent).toEqual(['lamp', 'rail'])
    expect(scene.children).toContain(object)
    expect(joined).toHaveBeenCalledOnce()
  })
})
