import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { Landmark } from '.'
import { AfarLandmarks } from './afar'
import { apart } from './cut'
import { joined } from './joined'
import type { Stone } from './mason'
import { stand, type Stones } from './raise'

const wall = (name: string, x: number): Landmark => {
  const stone: Stone = {
    position: new Float32Array([x, 0, 0, x + 10, 0, 0, x + 10, 6, 0, x, 6, 0]), face: new Int8Array(16), paint: new Uint8Array(16), wash: new Uint8Array(16),
    index: new Uint32Array([0, 1, 2, 0, 2, 3]), upTo: [6, 6, 6, 6],
  }
  return { name, stone, cut: apart(stone, true) }
}
const dress = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { uHeight: { value: 800 } } })
const stones = (): Stones => ({ monument: dress(), monumentFar: dress(), lace: dress(), laceFar: dress(), beside: { ready: false } })

describe('a landmark on a telephone, with its detail', () => {
  it('is not seen until the card has it', () => {
    const afar = new AfarLandmarks(joined([wall('one', 0), wall('two', 2000)]), stones()), beside = new THREE.Vector3(5, 3, 40), [one] = afar.meshes, plain = one!.geometry
    const { aside, swap } = afar.finer(wall('one', 0))
    afar.choose(beside)
    // Somebody goes by before it has been sent: it goes on being the one of the whole.
    expect(one!.parent!.visible).toBe(false)
    expect(one!.geometry).toBe(plain)
    swap()
    afar.choose(beside)
    expect(one!.parent!.visible).toBe(true)
    // What was sent is what is seen: another one would have to be sent again.
    expect(one!.geometry).toBe(aside.geometry)
    afar.choose(new THREE.Vector3(5, 3, 900))
    expect(one!.parent!.visible).toBe(false)
  })
})

describe('the long half of the stone', () => {
  it('is asked for by whoever comes close enough to tell it, and is not drawn until it is there', () => {
    const all = stones(), mesh = stand(wall('one', 0).stone, all), camera = new THREE.PerspectiveCamera(46, 1.6)
    const renderer = { info: { render: { frame: 0 } }, getContext: () => ({ getExtension: () => null }) }
    const seenFrom = (z: number): THREE.Material | THREE.Material[] => {
      camera.position.set(5, 3, z)
      camera.updateMatrixWorld()
      mesh.onBeforeRender(...([renderer, null, camera] as unknown as Parameters<typeof mesh.onBeforeRender>))
      return mesh.material
    }
    expect([seenFrom(400), all.beside.wanted]).toEqual([all.monumentFar, undefined])
    expect([seenFrom(30), all.beside.wanted]).toEqual([all.monumentFar, true])
    all.beside.ready = true
    expect([seenFrom(30), seenFrom(400)]).toEqual([all.monument, all.monumentFar])
  })
})
