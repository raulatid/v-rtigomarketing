import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { Extra, ExtraHost } from './extra'
import { buildHispania } from './hispania'
import { spot } from './landmarks/hispaniaPlan'

const plain = new THREE.MeshBasicMaterial()
/** Built at one go, with nobody to stop for. */
function tenth(over: Partial<ExtraHost>): Extra {
  const work = buildHispania({ festive: true, still: false, materials: { prop: plain, bulb: plain }, ...over } as unknown as ExtraHost)
  for (;;) { const step = work.next(); if (step.done) return step.value }
}
const places = (object: THREE.Object3D): Float32Array => (object.children[0] as THREE.Mesh).geometry.getAttribute('position').array as Float32Array
const [x, z] = spot([4, 45]), street = new THREE.Vector3(x, 2, z), far = new THREE.Vector3(x, 60, z + 700), [nx, nz] = spot([4.36, 23.5]), beside = new THREE.Vector3(nx, 32.5, nz)
const drawn = (object: THREE.Object3D): number => (object.children[0] as THREE.Mesh).geometry.drawRange.count

describe('the tenth floor of the Hispania', () => {
  it('is a mesh and a cloud of lamps, and light on both, besides what only comes out near', () => {
    const { object } = tenth({})
    expect(object.children.map(({ visible }) => visible)).toEqual([true, true, false])
    expect(places(object).length / 9).toBeLessThan(6000)
  })
  it('puts Christmas away and keeps its two women', () => {
    const { object } = tenth({ festive: false })
    expect(object.children.map(({ visible }) => visible)).toEqual([true, false])
    expect(places(object).length / 9).toBeGreaterThan(2500)
  })
  it('moves them only for who is near, and never for who asked for no motion', () => {
    for (const [still, eye, moves] of [[false, street, true], [false, far, false], [true, street, false]] as const) {
      const { object, update } = tenth({ still }), before = places(object).slice()
      update!(0, 9, eye)
      expect(places(object).some((v, i) => v !== before[i])).toBe(moves)
    }
  })
  it('leaves from afar only the garland', () => {
    const { object, update } = tenth({}), [mesh, lamps] = object.children as [THREE.Mesh, THREE.Points]
    update!(0, 0, far)
    expect(mesh.visible).toBe(false)
    expect(lamps.geometry.drawRange.count).toBeLessThan(lamps.geometry.getAttribute('position').count)
  })
  it('gives way to the balcony seen close, and takes over again', () => {
    const { object, update } = tenth({}), [, lamps, balcony] = object.children as [THREE.Mesh, THREE.Points, THREE.Group]
    update!(0, 0, street)
    const whole = drawn(object)
    expect(balcony.visible).toBe(false)
    expect(lamps.geometry.drawRange.start).toBe(0)
    update!(0, 0, beside)
    expect(balcony.visible).toBe(true)
    expect(drawn(object)).toBeLessThan(whole)
    expect(lamps.geometry.drawRange.start).toBeGreaterThan(0)
    update!(0, 0, street)
    expect(balcony.visible).toBe(false)
    expect(drawn(object)).toBe(whole)
  })
  it('has the balcony measured before it is sent ahead, and within what a phone draws', () => {
    for (const festive of [true, false]) {
      const balcony = tenth({ festive }).object.children.at(-1) as THREE.Group
      let triangles = 0
      balcony.traverse((one) => {
        const mesh = one as THREE.InstancedMesh
        if (!mesh.geometry) return
        const { index, attributes, boundingSphere } = mesh.geometry
        expect(mesh.boundingSphere ?? boundingSphere).toBeTruthy()
        if (mesh.isMesh) triangles += ((index?.count ?? attributes.position!.count) / 3) * (mesh.isInstancedMesh ? mesh.count : 1)
      })
      expect(triangles).toBeLessThan(festive ? 140_000 : 20_000)
    }
  })
})
