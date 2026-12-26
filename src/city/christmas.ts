/** Everything that burns: the street lamps' glare, and the tree of the Glorieta. The great one is in `circular.ts`; what hangs over the streets, in `festival.ts`. */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { neon } from './landmarks/towersPlan'
import type { Materials } from './materials'
import { buildFestival } from './festival'
import { DYKE } from './grounds'
import type { Path, Terrain } from './paths'
import { part, seeded, weld } from './shape'
import type { Turns } from './turns'

type Rgb = readonly [number, number, number]
const GOLD: Rgb = [1.5, 0.82, 0.32], ICE: Rgb = [0.75, 1.05, 1.5], RED: Rgb = [1.7, 0.16, 0.09], WHITE: Rgb = [1.5, 1.3, 1.0]
/** Metres of city in each piece. Points cost next to nothing for being many, and each piece is one more thing to draw: a telephone has them all in one. */
const CHUNK = 1024

class Bulbs {
  private readonly chunks = new Map<string, number[]>()
  constructor(private readonly side: number) {}
  add(x: number, y: number, z: number, colour: Rgb, size: number, blink = 0, phase = 0): void {
    const key = `${Math.floor(x / this.side)},${Math.floor(z / this.side)}`
    let chunk = this.chunks.get(key)
    if (!chunk) this.chunks.set(key, (chunk = []))
    chunk.push(x, y, z, colour[0], colour[1], colour[2], size, blink, phase)
  }
  build(material: THREE.Material): THREE.Group {
    const group = new THREE.Group()
    for (const chunk of this.chunks.values()) {
      const buffer = new THREE.InterleavedBuffer(new Float32Array(chunk), 9)
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 3, 0))
      geometry.setAttribute('aBulb', new THREE.InterleavedBufferAttribute(buffer, 4, 3))
      geometry.setAttribute('aBlink', new THREE.InterleavedBufferAttribute(buffer, 2, 7))
      const points = new THREE.Points(geometry, material)
      points.matrixAutoUpdate = false
      points.renderOrder = 10
      group.add(points)
    }
    return group
  }
}

/** Before the town hall, in the market. */
const SQUARE_TREE = { x: -155.9, z: 125.2, height: 12, radius: 3.1 } as const

export function* buildChristmas(data: CityData, paths: Path[], terrain: Terrain, materials: Materials, festive: boolean, small = false): Turns<THREE.Group> {
  const bulbs = new Bulbs(small ? Infinity : CHUNK)
  const random = seeded(24)
  const { lamps } = data
  for (let i = 0; i < lamps.length; i += 5) {
    const tall = lamps[i + 4] === 0
    if (tall) bulbs.add(lamps[i]! + lamps[i + 2]! * 1.6, 8.5, lamps[i + 1]! + lamps[i + 3]! * 1.6, [1.3, 0.92, 0.55], 2.6)
    else if (lamps[i + 4] === 2) for (const s of [0.72, -0.72]) bulbs.add(lamps[i]! + lamps[i + 2]! * s, DYKE + 4.56, lamps[i + 1]! + lamps[i + 3]! * s, [1.25, 0.76, 0.36], 1.7)
    else bulbs.add(lamps[i]!, 3.42, lamps[i + 1]!, [1.25, 0.72, 0.32], 1.7)
  }
  yield
  // The blue glare of the Fuertes towers' neon, all year round.
  for (const [a, b] of neon()) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.5))
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n
      bulbs.add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, [0.1, 0.16, 1.1], 2.8)
    }
  }
  const group = new THREE.Group()
  if (festive) {
    yield
    group.add(yield* buildFestival(data, paths, terrain, materials, small))
    yield
    group.add(coneTree(SQUARE_TREE, 1300, 1))
  }
  group.add(bulbs.build(materials.bulb))
  return group

  function coneTree(tree: { x: number; z: number; height: number; radius: number }, count: number, size: number): THREE.Object3D {
    const { x, z, height, radius } = tree, foot = height * 0.07
    for (let i = 0; i < count; i += 1) {
      const t = 1 - Math.sqrt(1 - (i + 0.5) / count), a = i * 2.39996 * 1.0007, r = radius * (1 - t) + 0.1
      const band = Math.floor(t * 9)
      const colour = band % 3 === 0 ? GOLD : band % 3 === 1 ? WHITE : ICE, bauble = i % 13 === 0
      bulbs.add(x + Math.cos(a) * r, foot + t * (height - foot), z + Math.sin(a) * r, bauble ? RED : colour, (bauble ? 1.15 : 0.34) * size, bauble ? 0 : 0.55, random() * 6.28)
    }
    for (let ring = 1; ring < 9; ring += 1) {
      const t = ring / 9, r = radius * (1 - t) + 0.25
      for (let i = 0; i < r * 9; i += 1) {
        const a = (i / (r * 9)) * Math.PI * 2
        bulbs.add(x + Math.cos(a) * r, foot + t * (height - foot) + Math.sin(a * 5) * 0.25, z + Math.sin(a) * r, GOLD, 0.5 * size)
      }
    }
    bulbs.add(x, height + size * 0.8, z, [2.4, 1.9, 1.0], 9 * size)
    for (let i = 0; i < 48; i += 1) {
      const a = (i / 48) * Math.PI * 2, reach = size * (0.45 + 0.9 * Math.abs(Math.cos(a * 2.5)) ** 3)
      for (const [cx, cz] of [[1, 0], [0, 1]] as const) bulbs.add(x + Math.cos(a) * reach * cx, height + size * 0.8 + Math.sin(a) * reach, z + Math.cos(a) * reach * cz, WHITE, 0.4 * size)
    }
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2
      for (let d = 0; d <= radius; d += 1) if (!terrain.fits(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.1)) break
        else terrain.block(x + Math.cos(a) * d * 0.95, z + Math.sin(a) * d * 0.95)
    }
    const cone = weld([
      part(new THREE.ConeGeometry(radius * 0.97, height - foot, 28), [0.018, 0.045, 0.026], { at: [0, foot + (height - foot) / 2, 0] }),
      part(new THREE.CylinderGeometry(radius * 0.99, radius * 1.02, foot, 28), [0.3, 0.04, 0.03], { at: [0, foot / 2, 0] }),
    ])
    const mesh = new THREE.InstancedMesh(cone, materials.prop, 1)
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(x, 0, z))
    mesh.matrixAutoUpdate = false
    return mesh
  }
}
