import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { apart } from '../landmarks/cut'
import type { Stone } from '../landmarks/mason'
import { FACADE, PORCH } from './theatreDoors'
import { porchOf, seal } from './theatrePorch'
import type { VenueHost } from './venue'

/** From the pavement before the middle door: along the façade, up and out of it. */
const local = (x: number, y: number, z: number): THREE.Vector3 => {
  const { ux, uz } = FACADE, dx = x - FACADE.x, dz = z - FACADE.z
  return new THREE.Vector3(dx * ux + dz * uz, y, dz * ux - dx * uz)
}

function city(evenly = true) {
  const scene = new THREE.Scene(), romea = Object.assign(new THREE.Mesh(), { name: 'romea' }), order: string[] = [], monument = new THREE.ShaderMaterial()
  scene.add(romea)
  const compile = vi.fn(() => { order.push('written') }), renderer = { compile, initTexture: vi.fn(() => { order.push('leaves') }), properties: { get: () => ({}) }, getRenderTarget: () => null, setRenderTarget: () => {} }
  const warm = vi.fn(async (_group: THREE.Object3D, _aloft?: boolean) => { order.push('sent'); expect(scene.children).toEqual([romea]) })
  const host = { scene, camera: new THREE.PerspectiveCamera(), renderer, materials: { monument }, shared: { uLeaves: { value: new THREE.Texture() } }, warm, rest: async () => {}, evenly } as unknown as VenueHost<never> & { evenly: boolean }
  return { scene, romea, order, monument, warm, host }
}

describe('the way into the theatre', () => {
  it('is shut to the landmark behind it: a sheet fills each of its three arches', () => {
    const sheet = seal(), at = sheet.getAttribute('position'), index = sheet.index!, middles: number[] = []
    let area = 0
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => { const v = index.getX(i + k); return local(at.getX(v), at.getY(v), at.getZ(v)) }) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]
      const face = b.clone().sub(a).cross(c.clone().sub(a))
      // It looks at the square, or nobody would draw it.
      expect(face.z).toBeGreaterThanOrEqual(0)
      area += face.length() / 2
      for (const one of [a, b, c]) { expect(one.z).toBeCloseTo(PORCH.out, 3); middles.push(PORCH.bays.reduce((near, u) => (Math.abs(one.x - u) < Math.abs(one.x - near) ? u : near), 99)) }
    }
    const spring = PORCH.top - PORCH.arch, one = PORCH.w * (spring - PORCH.step) + (Math.PI * (PORCH.w / 2) * PORCH.arch) / 2
    expect(area / 3).toBeGreaterThan(one * 0.995)
    expect(area / 3).toBeLessThanOrEqual(one)
    expect(new Set(middles)).toEqual(new Set(PORCH.bays))
  })

  it('is cut first and met whole on a telephone, as it always was', async () => {
    const { scene, order, warm, host } = city(false)
    await porchOf(host)
    expect(order).toEqual(['written', 'written', 'sent'])
    expect(warm.mock.calls).toEqual([[scene.children[1], true]])
  })

  it('is on the card before anybody sees it, and does not wait for the gate', async () => {
    const { scene, romea, order, monument, warm, host } = city()
    await porchOf(host)
    // The shader of the stone, and that of the sheet that nobody sees; the leaves on their own; then both shaders met on a chip, and only after that all of it.
    expect(order.filter((one) => one !== 'leaves')).toEqual(['written', 'written', 'sent', 'sent'])
    expect(order.filter((one) => one === 'leaves')).toHaveLength(1)
    expect(order.indexOf('leaves')).toBeLessThan(order.indexOf('sent'))
    expect(warm.mock.calls.map(([, aloft]) => aloft)).toEqual([true, true])
    const [chip] = (warm.mock.calls[0]![0].children as THREE.Mesh[]).filter(({ material }) => material === monument), like = (scene.children[1]!.children as THREE.Mesh[]).find(({ material }) => material === monument)!
    expect(chip!.geometry.getAttribute('position').count).toBeLessThan(9)
    // The card makes a shader ready for one way of laying the corners down, and has to do it again for another.
    for (const [name, { itemSize, normalized, array }] of Object.entries(like.geometry.attributes as Record<string, THREE.BufferAttribute>)) {
      const own = chip!.geometry.getAttribute(name) as THREE.BufferAttribute
      expect([own.itemSize, own.normalized, own.array.constructor], name).toEqual([itemSize, normalized, array.constructor])
    }
    const group = scene.children[1]!, solids = (group.children as THREE.Mesh[]).filter(({ material }) => material === monument), [sheet] = (group.children as THREE.Mesh[]).filter(({ material }) => material !== monument)
    // The three bays, the ground before them, and the four leaves that turn.
    expect(solids).toHaveLength(6)
    // Nothing is seen through any of them, or that shader would show it shut.
    for (const { geometry } of solids) {
      const of = (name: string): THREE.BufferAttribute => geometry.getAttribute(name) as THREE.BufferAttribute, index = geometry.index!, end = index.count
      const [, holed] = apart({ position: of('position').array, face: of('aFace').array, paint: of('aPaint').array, wash: of('aWash').array, index: index.array, upTo: [end, end, end, end] } as unknown as Stone)
      expect(holed.index).toHaveLength(0)
    }
    // The sheet goes after them, and before the landmark.
    for (const one of solids) expect(one.renderOrder).toBeLessThan(sheet!.renderOrder)
    expect(sheet!.renderOrder).toBeLessThan(romea.renderOrder)
    // The three bays: none of them is left as the landmark has it.
    const walls = solids.reduce((a, b) => (a.geometry.getAttribute('position').count > b.geometry.getAttribute('position').count ? a : b)).geometry.getAttribute('position')
    for (const u of PORCH.bays) {
      let there = 0
      for (let i = 0; i < walls.count; i += 1) if (Math.abs(local(walls.getX(i), walls.getY(i), walls.getZ(i)).x - u) < PORCH.w / 2) there += 1
      expect(there).toBeGreaterThan(2000)
    }
  })

  it('is one for the whole city, and is left as it was found', async () => {
    const { scene, host } = city(), porch = await porchOf(host)
    expect(await porchOf(host)).toBe(porch)
    expect(scene.children).toHaveLength(2)
    const spots = (): number[][] => (scene.children[1]!.children as THREE.Mesh[]).map(({ geometry }) => [...geometry.getAttribute('position').array.slice(0, 60)]), shut = spots()
    porch.open(1, 1)
    expect(spots().filter((one, i) => one.some((x, k) => x !== shut[i]![k]))).toHaveLength(4)
    porch.open(0, 0)
    spots().forEach((one, i) => one.forEach((x, k) => expect(x).toBeCloseTo(shut[i]![k]!, 3)))
  })

  it('is made again if whoever it was for went away', async () => {
    const { scene, host, warm } = city()
    warm.mockRejectedValueOnce(new Error('nobody came for it'))
    const first = porchOf(host), second = porchOf(host)
    await expect(first).rejects.toThrow()
    expect(await second).toBe(await porchOf(host))
    expect(warm).toHaveBeenCalledTimes(3)
    expect(scene.children).toHaveLength(2)
  })
})
