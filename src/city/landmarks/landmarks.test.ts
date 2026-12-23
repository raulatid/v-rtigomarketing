import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { type CityIndex, MAP_SIZE, WATER_LEVEL } from '../format'
import { Terrain } from '../paths'
import { standLandmarks } from './footings'
import { carveLandmarks, JOINED } from './index'
import { raise, stand } from './raise'

const index = JSON.parse(gunzipSync(fs.readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const mask = new Uint8Array(MAP_SIZE * MAP_SIZE)
standLandmarks(index, mask)
const group = new THREE.Group(), material = new THREE.MeshBasicMaterial()
const landmarks = carveLandmarks(index)
for (const { name, stone } of landmarks) group.add(Object.assign(raise(stone, material), { name }))
const box = (name: string): THREE.Box3 => new THREE.Box3().setFromObject(group.getObjectByName(name)!)

describe('the landmarks', () => {
  // Real heights in metres, from the photographs and the cadastre, chimneys and lift housings included.
  it.each([
    ['catedral', 91, 95], ['ayuntamiento', 19.5, 22.5], ['episcopal', 17, 21], ['moneo', 19.5, 22], ['romea', 16, 22],
    ['cerda', 30, 42], ['casino', 13, 22], ['almudi', 11, 17], ['circo', 12, 24], ['domingo', 29, 34], ['victoria', 19, 22.5], ['fuertes', 95, 102],
  ])('%s stands between %d and %d metres', (name, low, high) => {
    const { min, max } = box(name)
    expect(max.y).toBeGreaterThan(low)
    expect(max.y).toBeLessThan(high)
    expect(min.y).toBeGreaterThan(-1)
  })

  it('draws every plan the data brings', () => {
    for (const [name, [plan]] of Object.entries(index.plans)) {
      // Some share the mesh of what they are always seen with, so what counts is the stone over the plan itself.
      const mesh = group.getObjectByName(JOINED[name] ?? name) as THREE.Mesh, at = mesh.geometry.getAttribute('position')
      const over = new THREE.Box2().setFromPoints(plan!.map(([x, z]) => new THREE.Vector2(x, z))).expandByScalar(1), p = new THREE.Vector2()
      let count = 0
      for (let i = 0; i < at.count; i += 1) if (over.containsPoint(p.set(at.getX(i), at.getZ(i)))) count += 1
      expect(count, name).toBeGreaterThan(200)
    }
  })

  it('has no broken vertex', () => {
    for (const child of group.children) {
      const { array } = (child as THREE.Mesh).geometry.getAttribute('position')
      expect(array.every(Number.isFinite), child.name).toBe(true)
    }
  })

  it('draws from the air a fraction of what it draws at their feet', () => {
    const wear = new THREE.ShaderMaterial({ uniforms: { uHeight: { value: 1400 } } }), stones = { monument: wear, monumentFar: wear, lace: wear, laceFar: wear, beside: { ready: false } }
    const city = new THREE.Group().add(...landmarks.map(({ stone }) => stand(stone, stones))), camera = new THREE.PerspectiveCamera(46, 1.6, 0.3, 4200)
    let frame = 0
    const drawn = (x: number, y: number, z: number): number => {
      let corners = 0
      camera.position.set(x, y, z)
      camera.lookAt(1, 40, 0)
      camera.updateMatrixWorld()
      frame += 1
      const all = [{ info: { render: { frame }, update: (count: number) => { corners += count } }, getContext: () => ({ drawElements: () => {} }) }, null, camera] as unknown as Parameters<THREE.Mesh['onBeforeRender']>
      city.traverse((one) => {
        if (!(one as THREE.Mesh).isMesh) return
        one.onBeforeRender(...all)
        corners += (one as THREE.Mesh).geometry.drawRange.count
        one.onAfterRender(...all)
      })
      return corners / 3
    }
    expect(drawn(-298, 152, 315)).toBeLessThan(300_000)
    expect(drawn(0, 3000, 0)).toBeLessThan(350_000)
  })

  it('puts the old bridge over the water, not in it', () => {
    expect(box('puente').min.y).toBeLessThan(WATER_LEVEL)
    // The house of the chapel shares its mesh, and has three floors under its pediment.
    expect(box('puente').max.y).toBeLessThan(17)
    const at = (group.getObjectByName('puente') as THREE.Mesh).geometry.getAttribute('position')
    let lamps = 0
    for (let i = 0; i < at.count; i += 1) if (at.getZ(i) < 200) lamps = Math.max(lamps, at.getY(i))
    expect(lamps).toBeGreaterThan(3)
    expect(lamps).toBeLessThan(10)
  })

  it('cannot be ridden through', () => {
    const terrain = new Terrain(mask)
    for (const name of ['ayuntamiento', 'moneo', 'victoria', 'romea']) {
      const plan = index.plans[name]![0]!, x = plan.reduce((n, p) => n + p[0], 0) / plan.length, z = plan.reduce((n, p) => n + p[1], 0) / plan.length
      expect(terrain.blocked(x, z), name).toBe(true)
    }
  })
})
