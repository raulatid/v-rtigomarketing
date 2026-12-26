import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { Landmark } from '.'
import { BLOCK } from '../blocks'
import { AfarLandmarks } from './afar'
import { apart } from './cut'
import { joined, LEFT_OUT } from './joined'
import { Mason } from './mason'
import { paint } from './paint'
import { stand, type Stones } from './raise'

/** A tower `x` metres away, with a shelf on it that is told from no further than the other end of the city, and a moulding that is not told from afar. */
function tower(name: string, x: number, afar = 0): Landmark {
  const m = new Mason(0, afar), p = paint(0x888888, 'stone')
  m.at([x, 0], [x + 10, 0])
  m.quad([0, 0, 0], [10, 0, 0], [10, 20, 0], [0, 20, 0], p)
  m.quad([0, 5, 0.1], [10, 5, 0.1], [10, 5.6, 0.1], [0, 5.6, 0.1], p)
  m.quad([0, 9, 0.1], [10, 9, 0.1], [10, 9.1, 0.1], [0, 9.1, 0.1], p)
  const stone = m.carve()
  return { name, stone, cut: apart(stone, afar > 0) }
}
const dress = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { uHeight: { value: 800 } } })
const count = ({ cut }: Pick<Landmark, 'cut'>): number => (cut[0].index.length + cut[1].index.length) / 3

it('tells each landmark once: in the piece of all of them, or by itself from close by', () => {
  const wear = new THREE.ShaderMaterial({ uniforms: { uHeight: { value: 1350 } } }), stones: Stones = { monument: wear, monumentFar: wear, lace: wear, laceFar: wear, beside: { ready: false } }
  const { metres, from } = LEFT_OUT, plain = joined([tower('near', 0, metres), tower('far', 900, metres)]), all = new AfarLandmarks(plain, stones)
  expect(count(plain)).toBe(8)
  expect(plain.cut[0].blocks.length / BLOCK).toBe(4)
  // How far each block of the piece is asked for, by the name of its tower.
  const whole = all.group.children[0] as THREE.Mesh, reach = (all as unknown as { reach: number[] }).reach
  expect(whole.name).toBe('landmarks-afar')
  const eye = new THREE.Vector3(5, 10, 100)
  // Its detail has not come: it goes on being plain.
  all.choose(eye)
  expect(reach).toEqual([Infinity, 650, Infinity, 650])
  const { aside, swap } = all.finer(tower('near', 0))
  // Nor may it be told by it until the card has it: somebody goes by before that.
  all.choose(eye)
  expect(all.meshes[0]!.parent!.visible).toBe(false)
  swap()
  // What was sent is what is seen: another one would have to be sent again.
  expect(all.meshes[0]!.geometry).toBe(aside.geometry)
  expect(whole.userData.came).toEqual([true, false])
  all.choose(eye)
  expect(reach).toEqual([0, 0, Infinity, 650])
  const near = all.meshes[0]!
  expect(near.parent!.visible).toBe(true)
  // A visit has put it out of the way, and has something of its own there.
  near.visible = false
  all.choose(eye)
  expect(reach).toEqual([0, 0, Infinity, 650])
  near.visible = true
  // It takes some more metres to leave it than to come to it.
  all.choose(eye.set(5, 10, from + near.geometry.boundingSphere!.radius + 10))
  expect(near.parent!.visible).toBe(true)
  all.choose(eye.set(5, 10, 600))
  expect(near.parent!.visible).toBe(false)
  expect(reach).toEqual([Infinity, 650, Infinity, 650])
})

describe('the long half of the stone', () => {
  it('is asked for by whoever comes close enough to tell it, and is not drawn until it is there', () => {
    const all: Stones = { monument: dress(), monumentFar: dress(), lace: dress(), laceFar: dress(), beside: { ready: false } }, mesh = stand(tower('one', 0).stone, all), camera = new THREE.PerspectiveCamera(46, 1.6)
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
