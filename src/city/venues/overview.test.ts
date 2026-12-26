import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Shared } from '../materials'
import { hangMoon } from '../moon'
import { Orbit } from '../orbit'
import { atOnce } from '../turns'
import { WORDS } from './signLetters'
import { buildNames, names, overlook, reachOf } from './overview'
import { buildSigns, GOLD, HEADER, SIGNS } from './signs'
import { GATES } from './venue'

/** The three windows it was made for, and the ones that people have. */
const WINDOWS = [[1440, 900], [375, 812], [812, 375], [1920, 1080], [2560, 1080], [1280, 640], [1024, 768], [1100, 1000], [768, 1024], [820, 1180], [932, 430], [667, 375], [430, 932], [390, 664], [360, 640], [320, 568]] as const
const AIR = { uTime: { value: 0 }, uFogDensity: { value: 0 } } as Shared
afterEach(() => vi.unstubAllGlobals())

function write(festive: boolean) {
  const signs = buildSigns(AIR, new THREE.Vector3(), { value: 1 }, false)
  return { signs, object: atOnce(buildNames({ festive }, signs)).object }
}
/** Bending the glass is what takes long: once for all the windows. */
let kept: ReturnType<typeof write> | null = null

/** The eye where the map has it, and its names once they are written. */
function opened(width: number, height: number, festive = true, fresh = false) {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  const camera = new THREE.PerspectiveCamera(width < height ? 78 : 46, width / height, 2, 4200), pose = overlook(festive, width, height, camera.fov)
  camera.position.set(pose.x, pose.y, pose.z)
  camera.lookAt(pose.atX, pose.atY, pose.atZ)
  camera.updateMatrixWorld()
  const { signs, object } = festive && !fresh ? (kept ??= write(true)) : write(festive)
  const step = (seconds: number, named = true, chart = 1): void => { for (let t = 0; t < seconds; t += 1 / 30) signs.update(1 / 30, true, camera, chart, named) }
  /** On the picture, in pixels: the middle, and half of what it is wide and high. */
  const boxes = () => signs.order.filter(({ box }) => box).map(({ id, box, spot }) => {
    const { x, y } = new THREE.Vector3(spot.x, spot.height, spot.z).project(camera)
    return { id, x: ((box!.x + 1) * width) / 2, y: ((1 - box!.y) * height) / 2, w: (box!.w * width) / 2, h: (box!.h * height) / 2, at: [((x + 1) * width) / 2, ((1 - y) * height) / 2] as const }
  })
  return { camera, signs, object, step, boxes, pose }
}

describe('the city as a map', () => {
  it.each(WINDOWS)('has the eight places and their names inside a window of %i by %i, and no two on each other', (width, height) => {
    const { step, boxes } = opened(width, height)
    step(4)
    const all = boxes()
    expect(all.map(({ id }) => id).sort()).toEqual(['belfry', 'blog', 'boat', 'cases', 'christ', 'helicopter', 'services', 'wheel'])
    for (const { id, x, y, w, h, at } of all) {
      expect(x - w, id).toBeGreaterThan(0)
      expect(x + w, id).toBeLessThan(width)
      expect(y - h, id).toBeGreaterThanOrEqual(HEADER - 0.5)
      expect(at[0], id).toBeGreaterThan(8)
      expect(at[0], id).toBeLessThan(width - 8)
      expect(at[1], id).toBeLessThan(height - 20)
      // Over its place, and not anywhere: the thread goes down to it.
      expect(y, id).toBeLessThan(at[1])
      expect(Math.abs(x - at[0]), id).toBeLessThanOrEqual(w)
    }
    all.forEach((one, i) => { for (const other of all.slice(i + 1)) if (Math.abs(one.x - other.x) < one.w + other.w) expect(Math.abs(one.y - other.y), `${one.id} and ${other.id}`).toBeGreaterThan(30) })
  })

  it('leaves room for the way out, under them or beside them on a phone on its side', () => {
    for (const [width, height] of WINDOWS) {
      const { step, boxes } = opened(width, height), low = width > height && height <= 520
      step(4)
      // `.home-visit__leave`, in `home.css`.
      const [x, y] = low ? [width - 14 - 26, height / 2 + 52 + 26] : [width / 2, height - (width <= 720 ? 54 : 32) - 28]
      for (const one of boxes()) expect(Math.abs(one.x - x) > one.w + 28 || Math.abs(one.y - y) > one.h + 28, `${one.id} at ${width}`).toBe(true)
    }
  })

  it('answers to a finger on each of its names, and to nothing in the sky', () => {
    const { step, boxes, signs } = opened(375, 812)
    step(4)
    for (const { id, x, y } of boxes()) expect(signs.under((x / 375) * 2 - 1, 1 - (y / 812) * 2, 812, 375 / 812)).toBe(id)
    expect(signs.under(0, 0.72, 812, 375 / 812)).toBeNull()
  })

  it('takes the thread of each name down to its place', () => {
    const { step, object, signs, camera, boxes } = opened(1440, 900), seen = new THREE.Vector3()
    step(4)
    for (const { id, at } of boxes()) {
      const { page, slot, at: foot, across, up } = signs.order.find((one) => one.id === id)!
      if (page.mesh.parent !== object) continue
      const position = page.mesh.geometry.getAttribute('position'), i = slot * 8 + 4
      seen.set(foot.x, foot.y, foot.z).addScaledVector(across, position.getX(i) * foot.w).addScaledVector(up, position.getY(i) * foot.w).project(camera)
      expect(((seen.x + 1) * 1440) / 2, id).toBeCloseTo(at[0], 0)
      expect(((1 - seen.y) * 900) / 2, id).toBeCloseTo(at[1], 0)
    }
  })

  it('has five names that are not there from the air, and go when it is over', () => {
    const { step, boxes, object, signs } = opened(1440, 900, true, true)
    step(2, false, 0)
    expect(boxes().map(({ id }) => id).sort()).toEqual([...SIGNS].sort())
    for (const mesh of object.children) expect(mesh.visible).toBe(false)
    step(4)
    for (const mesh of object.children) expect(mesh.visible).toBe(true)
    step(1, false, 0.5)
    for (const mesh of object.children) expect(mesh.visible).toBe(false)
    expect(signs.order.filter(({ box }) => box)).toHaveLength(3)
  })

  it('has the eight of them in the same gold and at the same distance, and gives the three of the city their own colour back', () => {
    const { step, signs, camera } = opened(1440, 900, true, true), own = SIGNS.map((id) => [...GATES[id].sign, 1])
    const three = () => SIGNS.map((id) => signs.order.find((one) => one.id === id)!.gas.toArray())
    step(2, false, 0)
    expect(three()).toEqual(own)
    // Up, all the way and closed half way, and down: a little in each picture, and never back.
    for (const top of [1, 0.4]) {
      let before = three()
      for (const way of [1, -1]) for (let k = 0; k <= 42; k += 1) {
        step(1 / 60, false, (way > 0 ? k / 42 : 1 - k / 42) * top)
        const now = three()
        now.forEach((gas, i) => gas.forEach((v, j) => {
          expect(Math.abs(v - before[i]![j]!)).toBeLessThan(0.03)
          expect((v - before[i]![j]!) * (GOLD[j]! - own[i]![j]!) * way).toBeGreaterThanOrEqual(-1e-12)
        }))
        before = now
      }
      expect(three()).toEqual(own)
    }
    step(4)
    expect(signs.order).toHaveLength(8)
    for (const { id, gas, at } of signs.order) {
      gas.toArray().forEach((v, j) => expect(v, id).toBeCloseTo(GOLD[j]!, 9))
      expect(Math.hypot(at.x - camera.position.x, at.y - camera.position.y, at.z - camera.position.z), id).toBeCloseTo(200, 6)
    }
  })

  it.each([[375, 812], [375, 720], [375, 635], [390, 664], [430, 932]] as const)('fills a phone of %i by %i from the header to the way out, with the towers of the blog clear', (width, height) => {
    const { step, boxes, camera } = opened(width, height)
    step(4)
    const all = boxes(), high = Math.min(...all.map(({ y, h }) => y - h)), low = Math.max(...all.map(({ at }) => at[1])), room = [56, height - 110] as const
    expect(low - high).toBeGreaterThan((room[1] - room[0]) * 0.66)
    expect(Math.abs((high + low - room[0] - room[1]) / 2)).toBeLessThan(height * 0.06)
    const { blog } = GATES, foot = new THREE.Vector3(blog.spot.x, 0, blog.spot.z).project(camera), cases = all.find(({ id }) => id === 'cases')!
    expect(cases.y - cases.h).toBeGreaterThan(((1 - foot.y) * height) / 2)
    for (const { id, x, w } of all) { expect(x + w, id).toBeLessThan(width - 15); expect(x - w, id).toBeGreaterThan(15) }
  })

  it('has the moon clear of the header and of every name', () => {
    for (const [width, height] of [[1440, 900], [1280, 800], [1512, 860], [1920, 1080], [375, 812], [390, 664]] as const) {
      const { step, boxes, camera } = opened(width, height), moon = hangMoon(new THREE.ShaderMaterial(), height > width).multiplyScalar(1e5).add(camera.position).project(camera)
      step(4)
      const x = ((moon.x + 1) * width) / 2, y = ((1 - moon.y) * height) / 2, r = (0.0225 * height) / 2 / Math.tan((camera.fov * Math.PI) / 360)
      // Of the ask, 48 pixels from the side and 120 wide; on a phone, of the mark in the middle.
      if (width > height) expect(x + r < width - 168 || y - r > 71, `${width}`).toBe(true); else expect(y - r, `${width}`).toBeGreaterThan(56)
      for (const one of boxes()) expect(Math.abs(one.x - x) > one.w + r || Math.abs(one.y - y) > one.h + r, `${one.id} at ${width}`).toBe(true)
    }
  })

  it('has no wheel out of Christmas', () => {
    expect(names(false).map(({ id }) => id)).toEqual(['belfry', 'boat', 'helicopter', 'christ'])
    for (const { id } of names(true)) expect(WORDS[id].length).toBeGreaterThan(4)
    const { step, boxes } = opened(1440, 900, false)
    step(4)
    expect(boxes()).toHaveLength(7)
  })

  it('is drawn with the one shader there is for the words', () => {
    const { signs, object } = opened(1440, 900), first = signs.mesh.material
    for (const { material } of object.children as (typeof signs.mesh)[]) {
      expect([material.vertexShader, material.fragmentShader]).toEqual([first.vertexShader, first.fragmentShader])
      for (const name of ['uAt', 'uAcross', 'uUp', 'uTint']) expect(material.uniforms[name]!.value).toHaveLength(3)
    }
  })

  it('can be held by hand: the orbit has the eye just there, and turns round the middle of the town', () => {
    for (const [width, height] of WINDOWS) {
      const pose = overlook(true, width, height, width < height ? 78 : 46), orbit = new Orbit()
      orbit.take(pose)
      const held = orbit.pose(pose.atY)
      for (const key of ['x', 'y', 'z', 'atX', 'atY', 'atZ'] as const) expect(held[key], key).toBeCloseTo(pose[key], 3)
      expect(reachOf(pose)).toBeCloseTo(orbit.reach, 3)
      expect(Math.hypot(pose.atX, pose.atZ)).toBeLessThan(150)
      expect(pose.y).toBeGreaterThan(250)
      expect(pose.y).toBeLessThan(900)
    }
  })
})
