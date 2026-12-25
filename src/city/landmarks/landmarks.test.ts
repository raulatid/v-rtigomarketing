import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { type CityIndex, MAP_SIZE, WATER_LEVEL } from '../format'
import { putBack } from '../columns'
import { Terrain } from '../paths'
import { standLandmarks } from './footings'
import { carveLandmarks, JOINED } from './index'
import { raise, stand } from './raise'
import { covered, gaps, unheld } from './unheld'

const index = JSON.parse(gunzipSync(fs.readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const mask = new Uint8Array(MAP_SIZE * MAP_SIZE)
standLandmarks(index, mask)
const group = new THREE.Group(), material = new THREE.MeshBasicMaterial()
const landmarks = carveLandmarks(index)
const packed = gunzipSync(fs.readFileSync('public/city/murcia.bin.gz')), bin = putBack(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length) as ArrayBuffer, index)
for (const { name, stone } of landmarks) group.add(Object.assign(raise(stone, material), { name }))
const box = (name: string): THREE.Box3 => new THREE.Box3().setFromObject(group.getObjectByName(name)!)

/**
 * Roofs that are open below in the real building too: whose, between which heights, how many metres of edge at most, and
 * why. The metres are what they measure today and a little more, so that a wall lost beside one of them still fails.
 */
const OPEN: readonly (readonly [name: string, from: number, to: number, metres: number, why: string])[] = [
  ['toros', 11, 11.2, 135, 'the boxes and the covered stand look at the ring through their arches'],
  ['zaraiche', 4.3, 4.5, 165, 'the platform of the old station, on posts'],
  ['zaraiche', 5.2, 6, 170, 'the canopy of the bus station, on posts'],
  ['derecho', 4.7, 4.9, 95, 'the pergola of the Plaza de la Universidad, on posts'],
  ['zaraiche', 3.2, 3.9, 13, 'the porch of the hospital of La Vega, on posts'],
  ['condomina', 3.2, 3.4, 59, 'the porch of the Siete Coronas and the awning of its terrace, on posts'],
  ['condomina', 15.8, 16.3, 80, 'the roof of the grandstand, that flies over it from its trusses'],
  ['condomina', 30.4, 33.9, 52, 'the eaves of the Hospital Reina Sofía, and its helicopter platform, that reach out over the street'],
  ['condomina', 2.3, 12, 36, 'the ends of the terraces: the last step of each one'],
  ['auditorio', 2.9, 21.4, 245, 'terraces and glazed galleries, set back under their slabs'],
  ['ayuntamiento', 2.6, 3.5, 105, 'the pergolas of the Glorieta and the shelter of its bus stop'],
  ['carmen', 8.8, 9, 50, 'the deep eaves of its aisles, 1.9 m'],
  ['constancia', 22.4, 22.8, 98, 'the visor of its terrace, on posts: its top and its underside'],
  ['constancia', 31.5, 31.7, 1.5, 'the slit between its two towers'],
  ['tornel', 19.4, 19.6, 46, 'the eaves of the top floor, 3 m deep, on wooden posts'],
  ['flomesta', 4.2, 5.2, 14, 'the porch and the balcony over it'],
  ['sannicolas', 9, 9.2, 12, 'the front is set back between the ends of its eaves'],
  ['moneo', 21.6, 21.8, 2, 'the roof of the lift house, over its door'],
  ['domingo', 16.3, 16.5, 3.5, 'behind the scroll of the façade: only its back sees it'],
  ['atalayas', 10.2, 10.4, 16, 'the terrace runs on inside the blue tower'],
  ['almodovar', 4.4, 4.6, 2, 'the yard, between the backs of its houses'],
  ['norte', 10.6, 12.9, 28, 'the lattice of the Pabellón Príncipe de Asturias, that narrows downwards'],
  ['norte', 7.3, 7.5, 28, 'the boxes that carry its name, over the doors'],
  ['artilleria', 7.9, 8.5, 40, 'the deep eave over the door of the swimming hall'],
  ['norte', 4.6, 13.4, 126, 'the terraces of the Biblioteca Regional, three of them, on posts before the glass'],
  ['atalayas', 5, 5.2, 70, 'the porch of the Palacio de los Deportes, on posts'],
  ['santaana', 4.4, 5.1, 51, 'the porch of Jesús-María and the canopy of the Centrofama, on posts'],
  ['sanmiguel', 4.4, 4.6, 8, 'the first floor of the Confederación, over the pavement'],
  ['santaana', 4.2, 4.4, 64, 'the first floor of the Centrofama, that leans out over the pavement'],
  ['sanlorenzo', 4.6, 5.1, 60, 'the pergola of the Plaza de Europa, on posts'],
  ['palaciosanesteban', 2.4, 3.5, 40, 'the canvas over two corners of the dig of San Esteban'],
  ['estacion', 10.9, 17, 155, 'the roof of the station, that flies over its walls and, on pillars, over the street'],
  ['estacion', 4.6, 5.2, 780, 'the canopies of its platforms, on posts'],
  ['estacion', 5.9, 10.6, 205, 'its footbridge, on posts'],
]
/** Plans that are not covered from side to side, with the part of them that is. */
const YARDS: Record<string, readonly [part: number, why: string]> = {
  salzillo: [0.87, 'the yard behind the chapel'], agustinas: [0.94, 'the orchard, that looks over its wall'], banco: [0.83, 'the light well under the glass of the hall'],
}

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

  it('stands every one on its plan, and fills it', () => {
    // New data may number the corners of a plan anew: whoever counts them then builds the church askew.
    for (const { name, part } of covered(landmarks, index)) expect(part, name).toBeGreaterThan(YARDS[name]?.[0] ?? 0.965)
  })

  it('leaves no roof in the air', () => {
    const bare = new Map<string, { metres: number; most: number; allowed: number; at: string }>()
    for (const { name, x, y, z, metres } of unheld(landmarks, index, bin)) {
      const why = OPEN.find(([whose, from, to]) => whose === name && y > from && y < to), key = why ? why.slice(0, 3).join() : `${name},${y.toFixed(1)}`
      // Half a metre is one step of the measure.
      const row = bare.get(key) ?? { metres: 0, most: 0, allowed: why?.[3] ?? 0.75, at: '' }
      bare.set(key, { ...row, metres: row.metres + metres, ...(metres > row.most && { most: metres, at: `${name} at ${y.toFixed(1)} m, by (${x.toFixed(0)}, ${z.toFixed(0)})` }) })
    }
    expect([...bare.values()].filter(({ metres, allowed }) => metres > allowed).map(({ at, metres }) => `${at}: ${metres.toFixed(1)} m with nothing under them`)).toEqual([])
  }, 60_000)

  it('gives a wall to every side of the plain houses', () => {
    // A house next door that a landmark has replaced took its wall away with it: `scripts/murcia-city/retouch.py` puts it back.
    const missing = gaps(landmarks, index, bin)
    expect(missing.map(({ body, line: [x0, z0, x1, z1], low, top }) => `house ${body} from (${x0 / 10}, ${z0 / 10}) to (${x1 / 10}, ${z1 / 10}), floors ${low} to ${top}`)).toEqual([])
  }, 60_000)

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
      const all = [{ info: { render: { frame }, update: (count: number) => { corners += count } }, getContext: () => ({ drawElements: () => {}, getExtension: () => null }) }, null, camera] as unknown as Parameters<THREE.Mesh['onBeforeRender']>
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
