import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { ExtraHost } from './extra'
import { MAP_SIZE, WALL_FIELDS } from './format'
import { SNOW_VERTEX } from './glsl'
import { traceMaterial } from './trace'
import { PACE, TURN, WHEEL } from './venues/wheelPlan'
import { snowFound } from './venues/wheelShader'
import { buildWheel, goldFound, type WheelHand } from './wheel'
import { clearWheel, SITE } from './wheelRoom'

const { PI, abs, cos, sin } = Math
const host = (festive: boolean, still = false, walls: number[] = []): ExtraHost => ({
  data: { mask: new Uint8Array(MAP_SIZE * MAP_SIZE), light: new Uint8Array(4 * 256 * 256), wallList: new Float32Array(walls) },
  materials: { prop: new THREE.MeshBasicMaterial() }, shared: { uTime: { value: 0 }, uHeight: { value: 900 } }, festive, still, small: false, tall: false,
}) as unknown as ExtraHost
/** From so far on the side of the river, looking at a point. */
const looking = (from: readonly [number, number, number], at: readonly [number, number, number]): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(46, 1.6, 1, 9000)
  camera.position.set(...from)
  camera.lookAt(...at)
  camera.updateMatrixWorld()
  return camera
}
const hub = [WHEEL.x, WHEEL.hub, WHEEL.z] as const, river = [WHEEL.x + 60, 100, WHEEL.z + 260] as const

describe('the wheel seen from the city', () => {
  it('is there only at Christmas, and only then is there something to press', () => {
    const { object, door } = buildWheel(host(false))
    expect(object.children).toHaveLength(0)
    expect(door).toBeUndefined()
    expect(buildWheel(host(true)).door?.id).toBe('wheel')
  })

  it('answers where it is, and not beside it nor behind a building', () => {
    const door = buildWheel(host(true)).door!, camera = looking(river, hub)
    expect(door.under(0, 0, camera, 900, false)).toBe(true)
    expect(door.under(0.5, 0, camera, 900, false)).toBe(false)
    expect(door.under(0, 0.5, camera, 900, false)).toBe(false)
    expect(door.under(0, 0, looking(river, [river[0], 90, river[2] + 500]), 900, false)).toBe(false)
    const wall = new Array<number>(WALL_FIELDS).fill(0)
    wall.splice(0, 4, WHEEL.x - 40, WHEEL.z + 60, WHEEL.x + 60, WHEEL.z + 60)
    wall[7] = 40
    expect(buildWheel(host(true, false, wall)).door!.under(0, 0, camera, 900, false)).toBe(false)
  })

  it('is never too small for a finger, however far one is', () => {
    const door = buildWheel(host(true)).door!, camera = looking([WHEEL.x + 400, 500, WHEEL.z + 2600], hub), tall = 844, off = (22 / tall) * 2
    expect(door.under(0, off, camera, tall, true)).toBe(true)
    expect(door.under(0, off, camera, tall, false)).toBe(false)
  })

  it('turns by itself, quicker under a hand, and not at all for whoever wants less motion', () => {
    const turned = (still: boolean, on: boolean): number => {
      const wheel = buildWheel(host(true, still)), { turning } = wheel.object.userData.hand as WheelHand, from = turning.angle
      wheel.door!.point(on)
      for (let i = 0; i < 300; i += 1) wheel.update!(i / 30, 1 / 30, new THREE.Vector3(...river))
      return turning.angle - from
    }
    expect(abs(turned(false, false))).toBeCloseTo(PACE * 10, 1)
    expect(abs(turned(false, true))).toBeGreaterThan(PACE * 15)
    expect(turned(true, false)).toBe(0)
  })

  it('goes on by itself when whoever had called a cabin does not come', () => {
    const wheel = buildWheel(host(true)), { turning } = wheel.object.userData.hand as WheelHand
    wheel.door!.gate({ x: river[0], y: river[1], z: river[2] })
    const pass = (seconds: number): void => { for (let i = 0; i < seconds * 30; i += 1) wheel.update!(0, 1 / 30, new THREE.Vector3(...river)) }
    pass(6)
    expect(turning.waiting).toBe(true)
    const at = turning.angle
    pass(14)
    expect(turning.angle - at).toBeGreaterThan(TURN / 4)
  })
})

describe('room for the wheel', () => {
  it('is made where the wheel stands', () => { expect(SITE).toEqual([WHEEL.x, WHEEL.z, WHEEL.along]) })

  it('takes away the young trees that would be in its cabins, and neither the great fig nor those further on', () => {
    const c = cos(SITE[2]), s = sin(SITE[2]), at = (u: number, w: number): number[] => [SITE[0] + u * c + w * s, SITE[1] - u * s + w * c, 0, 0]
    const trees = new Float32Array([...at(5, 3), ...at(8.2, 14.5), ...at(-12.6, 18.3), ...at(-24, 0)]), before = trees.slice(), crowns = new Float32Array([3, 7.5, 3, 3])
    clearWheel({ trees, crowns } as unknown as Parameters<typeof clearWheel>[0])
    expect(trees[0]).not.toBe(before[0])
    expect([...trees.slice(4)]).toEqual([...before.slice(4)])
  })
})

it('finds in the snow of the city what it changes for whoever is in a cabin', () => { expect(snowFound(SNOW_VERTEX)).toBe(true) })
it('finds in the leds of the city what turns them to gold', () => { expect(goldFound(traceMaterial({}).vertexShader)).toBe(true) })
it('counts its turns in whole cabins', () => { expect(TURN * WHEEL.cabins).toBeCloseTo(PI * 2) })
