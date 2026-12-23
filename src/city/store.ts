/**
 * What the department store of the Avenida de la Libertad wears at Christmas:
 * the curtain of white lamps over its corner and both of its long walls, and before
 * one of them the cuckoo clock with its automata. All year round, its signs and its ground floor: the bare
 * building is in `landmarks/modern.ts`.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { DECK, LONG, SOUTH } from './landmarks/storePlan'
import { spill } from './spill'
import { storeCurtain } from './storeCurtain'
import { DIAL, FLOOR, RIDGE, SLOPE } from './storeParts'
import { storeShop } from './storeShop'
import { storeSign } from './storeSign'
import { frame, STAGE, storeStage } from './storeStage'
import type { Turns } from './turns'

type Rgb = readonly [number, number, number]
const WARM: Rgb = [1.5, 0.98, 0.46]

export function* buildStore({ data, festive, materials, shared, still }: ExtraHost): Turns<Extra> {
  const object = new THREE.Group(), clock = { value: 4 }, update = (_seconds: number, elapsed: number): void => { if (!still) clock.value += elapsed }
  object.add(storeSign(materials.prop))
  yield
  object.add(storeShop(shared, clock, festive))
  yield
  if (!festive) return { object, update }
  const stage = yield* storeStage(shared, clock, data), { far } = stage.geometry.userData as { far: number }
  yield
  object.add(storeCurtain(shared, clock), stage, garlands(materials.bulb))
  // The curtain whitens the avenue and the Gran Vía before it, and the stage tints it.
  const wall = frame(LONG[0], LONG[1]), other = frame(SOUTH[0], SOUTH[1])
  for (const [side, from, to] of [[wall, -4, 90], [other, 4, 128]] as const) for (let u = from; u < to; u += 8.5) {
    yield
    spill(data.light, side(u, 6), 17, [0.80, 0.90, 0.95])
    spill(data.light, side(u, 15), 38, [0.30, 0.34, 0.37])
  }
  for (let u = STAGE - 11; u <= STAGE + 11; u += 7.3) spill(data.light, wall(u, 5), 15, [0.62, 0.42, 0.24])
  for (const child of object.children) child.matrixAutoUpdate = false
  // From afar one tells the house, not who lives in it.
  stage.onBeforeRender = (_renderer, _scene, { matrixWorld: { elements: e } }) => stage.geometry.setDrawRange(0, Math.hypot(e[12]! - LONG[0][0], e[13]!, e[14]! - LONG[0][1]) < 420 ? Infinity : far)
  return { object, update }
}

/** Lamps one by one along the eaves of the clock, round its dial and on its balcony. */
function garlands(material: THREE.Material): THREE.Points {
  const rows: number[] = [], wall = frame(LONG[0], LONG[1])
  const lamp = (u: number, y: number, d: number, size: number, blink: number): void => { const [x, z] = wall(STAGE + u, d); rows.push(x, DECK + y, z, ...WARM, size, blink, rows.length * 0.7) }
  for (let u = -11.7; u <= 11.7; u += 0.42) lamp(u, RIDGE - SLOPE * Math.abs(u) - 0.62, 2.86, 0.34, 0.25)
  for (let i = 0; i < 36; i += 1) { const a = (i / 36) * Math.PI * 2; lamp(Math.sin(a) * 3.88, DIAL + Math.cos(a) * 3.88, 1.78, 0.3, 0.1) }
  for (let u = -17; u <= 17; u += 0.8) lamp(u, FLOOR - 0.36, 2.78, 0.3, 0.2)
  const buffer = new THREE.InterleavedBuffer(new Float32Array(rows), 9), geometry = new THREE.BufferGeometry()
  for (const [name, size, at] of [['position', 3, 0], ['aBulb', 4, 3], ['aBlink', 2, 7]] as const) geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, at))
  geometry.computeBoundingSphere()
  const points = new THREE.Points(geometry, material)
  points.renderOrder = 10
  return points
}
