import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { CityIndex } from '../format'
import type { Shared } from '../materials'
import { growBanks } from './boatBanks'
import { Channel, HULL, offBlock, BLOCKS } from './boatPlan'

const { river } = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const ring = river[0]!, channel = new Channel(ring)
const grow = (full: boolean) => { const work = growBanks({ ring, lamps: [[[0, -4, 200], [0, -0.15, 199]], [[40, -4, 200], [40, -0.15, 199]]], shared: {} as Shared, still: false, festive: true, full }); for (;;) { const step = work.next(); if (step.done) return step.value } }
const meshes = (group: THREE.Group): THREE.Mesh<THREE.InstancedBufferGeometry>[] => group.children.filter((one): one is THREE.Mesh<THREE.InstancedBufferGeometry> => !!(one as THREE.Mesh<THREE.InstancedBufferGeometry>).geometry.getAttribute('aSpot'))
/** Somebody in the boat at that point of the river, looking along it one way or the other. */
const eyeAt = (x: number, way: number): THREE.PerspectiveCamera => { const eye = new THREE.PerspectiveCamera(60, 1.6), { z } = channel.at(channel.find(x, 200).s); eye.position.set(x, -3.6, z); eye.lookAt(x + way * 50, -4.5, z); eye.updateMatrixWorld(); return eye }
const weight = (banks: ReturnType<typeof grow>, x: number, way = 1): number => { banks.update(eyeAt(x, way)); return meshes(banks.group).filter(({ visible }) => visible).reduce((sum, { geometry }) => sum + (geometry.index!.count / 3) * geometry.instanceCount, 0) }

describe('the banks', () => {
  const full = grow(true), light = grow(false), PLACES = [[-146, -1], [100, 1], [400, 1], [800, -1], [1200, 1]] as const

  it('weigh what a computer, and what a telephone, can draw twice in a picture', () => {
    const heavy = PLACES.map(([x, way]) => weight(full, x, way)), small = PLACES.map(([x, way]) => weight(light, x, way))
    expect(Math.max(...heavy)).toBeLessThan(240000)
    expect(Math.max(...small)).toBeLessThan(80000)
  })
  it('leave the channel clear: nobody sails through a reed', () => {
    for (const [x, way] of PLACES) for (const { geometry } of (full.update(eyeAt(x, way)), meshes(full.group))) {
      const { array } = (geometry.getAttribute('aSpot') as THREE.InterleavedBufferAttribute).data
      for (let i = 0; i < geometry.instanceCount * 8; i += 8) {
        const [x, z] = [array[i]!, array[i + 2]!]
        expect(Number.isFinite(x + z)).toBe(true)
        // The canes beyond the last floats close the river, and the floats are where they are; the rope is drawn whole.
        const { s, d, here } = channel.find(x, z)
        if (s > channel.ends[1] || s < channel.ends[0] || (!x && !z)) continue
        // The hull keeps a metre off the edge of it.
        expect(Math.min(d + here.north, here.south - d)).toBeLessThan(0.35)
      }
    }
  })
  it('are kept out of what stands in the water', () => {
    // Not a test of the plants: of the numbers both files share.
    for (const block of BLOCKS) expect(offBlock((block[0] + block[2]) / 2, (block[1] + block[3]) / 2, block).far).toBeLessThan(0)
    expect(HULL.beam).toBeLessThan(1)
  })
})
