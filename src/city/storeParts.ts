/** What the pieces of the cuckoo clock on the department store share: measures, matter and movement. */
import * as THREE from 'three'
import { ball as globe, lathe as turned, type Paint, rod as stick } from './shape'

/** From the canopy up: the balcony's floor, how far out of the wall its figures stand, the ridge, the fall of the roof and the middle of the dial. */
export const FLOOR = 1, FRONTAGE = 1.75, RIDGE = 14.4, SLOPE = 0.64, DIAL = 6.7
export type Parts = THREE.BufferGeometry[]
export type V3 = readonly [number, number, number]
/** `pivot` and `elbow` are the points a limb turns on; `spin` never stops; `role`: 1 the cuckoo, 2 its doors, 4 a head that looks about. */
export interface Act { pivot?: readonly [number, number]; swing?: number; spin?: number; elbow?: readonly [number, number]; bend?: number; lean?: number; turn?: number; phase?: number; centre?: number; role?: number }
export type Play = (parts: Parts, act?: Act) => void

/** What it is made of travels in tens, in the fourth number of its colour. */
const made = (kind: number) => (r: number, g: number, b: number, burn = 0): Paint => ({ colour: [r, g, b], burn: kind * 10 + burn })
export const lacquer = made(0), cloth = made(1), metal = made(2), wood = made(3), plaster = made(4), skin = made(5), flat = made(6)
export const SNOW = made(7)(0.8, 0.86, 0.97), CANVAS = made(8)(0, 0, 0), ENAMEL = made(9)(0, 0, 0), NEEDLES = made(10)(0.02, 0.085, 0.04)
export const GILT = metal(1, 0.6, 0.16), WHITE = lacquer(0.82, 0.8, 0.74), TIMBER = lacquer(0.2, 0.014, 0.018), OAK = wood(0.24, 0.105, 0.036), TEAL = lacquer(0.02, 0.21, 0.17), LIT = lacquer(0.9, 0.5, 0.16, 0.42)

/** Nobody sees them from nearer than the pavement below: this share of the usual facets is enough. */
const few = (n: number): number => Math.max(3, Math.ceil(n * 0.6))
export const ball = (r: number, w = 10, h = 7): THREE.BufferGeometry => (r < 0.05 ? globe(r, 5, 3) : r < 0.12 ? globe(r, 6, 4) : globe(r, few(w), few(h)))
export const rod = (r0: number, r1: number, h: number, sides = 8): THREE.BufferGeometry => stick(r0, r1, h, few(sides))
export const ring = (r: number, thick: number, w: number, sides: number, arc?: number): THREE.BufferGeometry => new THREE.TorusGeometry(r, thick, few(w), few(sides), arc)
export const lathe = (points: readonly (readonly [number, number])[], sides = 14): THREE.BufferGeometry => turned(points, few(sides))

const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1)
/** A stick from one point to another, as thick at each end as it is told, and open: what it joins closes it. */
export function limb(a: V3, b: V3, r0: number, r1: number, sides = 9): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), l = way.length()
  return new THREE.CylinderGeometry(r1, r0, l, few(sides), 1, true).applyMatrix4(new THREE.Matrix4().compose(from.addScaledVector(way, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, way.normalize()), ONE))
}
/** Loose triangles, three numbers a corner. */
export function facets(points: readonly number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.computeVertexNormals()
  geometry.userData = { sheet: true }
  return geometry
}
/** The same solid without what looks at the wall it stands against: from the side one sees the inside of the rest, which is the same paint. */
export function front(solid: THREE.BufferGeometry): THREE.BufferGeometry {
  if (solid.userData.sheet) return solid
  solid.computeBoundingBox()
  const p = solid.getAttribute('position'), middle = (solid.boundingBox!.min.z + solid.boundingBox!.max.z) / 2 - 0.004, kept: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
    const back = (a.z + b.z + c.z) / 3 < middle, n = b.sub(a).cross(c.sub(a)), size = n.length()
    if (size > 1e-8 && !(back && Math.abs(n.z) > 0.45 * size)) kept.push(i, i + 1, i + 2)
  }
  const left = new THREE.BufferGeometry()
  for (const [name, { array, itemSize }] of Object.entries(solid.attributes) as [string, THREE.BufferAttribute][]) left.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(kept.flatMap((i) => [...array.slice(i * itemSize, (i + 1) * itemSize)])), itemSize))
  return left
}
