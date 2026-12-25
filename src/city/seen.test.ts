import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { BLOCK, intoBlocks } from './blocks'
import { onlySeen } from './seen'

/** A carpet of triangles over a square of the city, of two finenesses, and with its order shaken. */
const carpet = (across: number) => {
  const position: number[] = [], index: number[] = []
  for (let i = 0; i < across * across; i += 1) {
    const at = (i * 7919) % (across * across), x = (at % across) * 10 - across * 5, z = Math.floor(at / across) * 10 - across * 5
    index.push(position.length / 3, position.length / 3 + 1, position.length / 3 + 2)
    position.push(x, 0, z, x + 5, 2, z, x, 0, z + 5)
  }
  const half = Math.floor(index.length / 6) * 3
  return { position: new Float32Array(position), index: new Uint32Array(index), ends: [half, index.length] }
}
/** The triangles drawn from there, as the numbers of their first corners. */
const drawn = (mesh: THREE.Mesh, camera: THREE.Camera, frame: number, several?: (orders: number) => void): number[] => {
  const orders: [number, number][] = [], together = { multiDrawElementsWEBGL: (_: number, counts: Int32Array, __: number, ___: number, starts: Int32Array, ____: number, many: number) => { several!(many); for (let i = 0; i < many; i += 1) orders.push([starts[i]! / 4, counts[i]!]) } }
  const gl = { getExtension: () => (several ? together : null), drawElements: (_: number, count: number, __: number, offset: number) => orders.push([offset / 4, count]) }
  const all = [{ info: { render: { frame }, update: () => {} }, getContext: () => gl }, null, camera, mesh.geometry, mesh.material, null] as unknown as Parameters<THREE.Mesh['onBeforeRender']>
  mesh.onBeforeRender(...all)
  const { start, count } = mesh.geometry.drawRange
  orders.push([start, count])
  mesh.onAfterRender(...all)
  return orders.flatMap(([from, many]) => Array.from({ length: many / 3 }, (_, i) => mesh.geometry.index!.getX(from + i * 3)))
}

describe('the blocks of the city', () => {
  const { position, index, ends } = carpet(60), whole = [...index].filter((_, i) => i % 3 === 0).sort((a, b) => a - b), blocks = intoBlocks(index, position, ends, 50)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  const camera = new THREE.PerspectiveCamera(46, 0.46, 0.3, 4200)
  camera.position.set(-200, 60, 0)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  const piece = (reach: number[]): THREE.Mesh => {
    const mesh = onlySeen(new THREE.Mesh(geometry), () => reach)
    mesh.userData.blocks = blocks
    return mesh
  }

  it('keep every triangle, each in the block it stands in', () => {
    expect([...index].filter((_, i) => i % 3 === 0).sort((a, b) => a - b)).toEqual(whole)
    for (let b = 0, end = 0; b < blocks.length; b += BLOCK) {
      expect(blocks[b + 6]).toBe(end)
      end = blocks[b + 7]!
      expect(blocks[b + 3]! - blocks[b]!).toBeLessThanOrEqual(55)
    }
  })

  it('leave out nothing that is in the picture, and most of what is not', () => {
    const asked = drawn(piece([Infinity, Infinity]), camera, 1), kept = new Set(asked), at = new THREE.Vector3()
    expect(kept.size).toBe(asked.length)
    for (const corner of whole) {
      const inside = [0, 1, 2].some((c) => { at.fromArray(position, (corner + c) * 3).project(camera); return Math.abs(at.x) < 1 && Math.abs(at.y) < 1 && at.z < 1 })
      if (inside) expect(kept.has(corner)).toBe(true)
    }
    expect(asked.length).toBeLessThan(whole.length * 0.6)
  })

  it('leave the finest for whoever is near', () => {
    const near = drawn(piece([Infinity, 120]), camera, 2).length, all = drawn(piece([Infinity, Infinity]), camera, 3).length
    expect(near).toBeLessThan(all * 0.8)
    expect(drawn(piece([0, 0]), camera, 4)).toEqual([])
  })

  it('ask for the same all together, where the browser knows how', () => {
    const one = drawn(piece([Infinity, Infinity]), camera, 5), orders: number[] = [], other = drawn(piece([Infinity, Infinity]), camera, 6, (many) => orders.push(many))
    expect(orders).toHaveLength(1)
    const shown = new Set(one)
    // It does not fill the gaps with what is behind, so there is a little less.
    expect(other.length).toBeLessThanOrEqual(one.length)
    expect(other.every((corner) => shown.has(corner))).toBe(true)
  })

  it('leave out from far away the walls that turn their back, and only from there', () => {
    // A house of four walls, each looking out and with enough stones to be worth an order: the corners go round so that the outside is the one that is seen.
    const stones = 250
    const sides = [[-5, 5, 5, 5], [5, 5, 5, -5], [5, -5, -5, -5], [-5, -5, -5, 5]] as const, walls = new Float32Array(sides.flatMap(([a, b, c, d]) => Array.from({ length: stones }, () => [a, 0, b, c, 0, d, c, 9, d]).flat())), order = new Uint32Array(Array.from({ length: walls.length / 3 }, (_, i) => i))
    const house = new THREE.BufferGeometry()
    house.setAttribute('position', new THREE.BufferAttribute(walls, 3))
    const cells = intoBlocks(order, walls, [order.length], 50, true)
    house.setIndex(new THREE.BufferAttribute(order, 1))
    const looking = (z: number, frame: number): number[] => {
      const mesh = onlySeen(new THREE.Mesh(house), () => [Infinity]), eye = new THREE.PerspectiveCamera(46, 1, 0.3, 4200)
      mesh.userData.blocks = cells
      eye.position.set(0, 20, z)
      eye.lookAt(0, 0, 0)
      eye.updateMatrixWorld()
      return [...new Set(drawn(mesh, eye, frame).map((corner) => Math.floor(corner / 3 / stones)))].sort()
    }
    expect(looking(100, 7)).toEqual([0, 1, 2, 3])
    expect(looking(600, 8)).toContain(0)
    expect(looking(600, 9)).not.toContain(2)
    expect(looking(-600, 10)).toContain(2)
    expect(looking(-600, 11)).not.toContain(0)
  })
})
