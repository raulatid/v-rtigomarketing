/** Small solids built in code: painted, moved and welded into one geometry. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type Colour = readonly [number, number, number]
/** The instance's own colour, times this grey. */
export const own = (grey = 1): Paint => ({ colour: [grey, grey, grey], burn: -1 })
/** The same, for a panel that `RAILING` cuts into bars. */
export const ownBars: Paint = { colour: [1, 1, 1], burn: -3 }
export interface Paint { colour: Colour; burn?: number }
export interface Placed {
  at?: readonly [number, number, number]
  turn?: readonly [number, number, number]
  scale?: readonly [number, number, number]
}

const EULER = new THREE.Euler()
const QUATERNION = new THREE.Quaternion()

export function part(source: THREE.BufferGeometry, paint: Colour | Paint, placed: Placed = {}): THREE.BufferGeometry {
  const geometry = source.index ? source.toNonIndexed() : source.clone()
  const { colour, burn = 0 } = 'colour' in paint ? paint : { colour: paint }
  for (const name of Object.keys(geometry.attributes)) {
    if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name)
  }
  const { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1] } = placed
  geometry.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...at), QUATERNION.setFromEuler(EULER.set(...turn)), new THREE.Vector3(...scale),
  ))
  const count = geometry.getAttribute('position').count
  const colours = new Float32Array(count * 4)
  for (let i = 0; i < count; i += 1) colours.set([...colour, burn], i * 4)
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colours, 4))
  return geometry
}

export function weld(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts)
  if (!merged) throw new Error('[city] parts do not share their attributes')
  parts.forEach((geometry) => geometry.dispose())
  return merged
}

export const box = (w: number, h: number, d: number): THREE.BoxGeometry => new THREE.BoxGeometry(w, h, d)
export const rod = (r0: number, r1: number, h: number, sides = 8): THREE.CylinderGeometry => new THREE.CylinderGeometry(r0, r1, h, sides)
export const ball = (r: number, w = 10, h = 7): THREE.SphereGeometry => new THREE.SphereGeometry(r, w, h)
export const lathe = (points: readonly (readonly [number, number])[], sides = 14): THREE.LatheGeometry =>
  new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides)
/** A tube along points. */
export const tube = (points: readonly (readonly [number, number, number])[], r: number, steps = 16, sides = 8): THREE.TubeGeometry =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), steps, r, sides)

/** mulberry32 */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function forget(this: THREE.BufferAttribute): void { (this as { array: unknown }).array = null }
/** A canvas nobody needs any more keeps its pixels until the browser thinks of collecting it, and that may be never: emptied, they go at once. */
export const wipe = (...canvases: HTMLCanvasElement[]): void => { for (const one of canvases) one.width = one.height = 0 }
/** For a picture nobody paints on or reads again: the same, and what one takes is what thirty buildings do. */
export function handOverPicture<T extends THREE.Texture>(texture: T): T {
  texture.onUpdate = () => {
    const image = texture.image as { width: number; height: number; depth?: number }, { width, height, depth } = image
    texture.onUpdate = () => {}
    texture.source.data = { width, height, depth }
    if (image instanceof HTMLCanvasElement) wipe(image)
  }
  return texture
}
/** For geometry nobody reads again: once the card has it, the page's own copy goes. Ninety megabytes in all, and a phone has few to spare. */
export function handOver<T extends THREE.BufferGeometry>(geometry: T): T {
  // Measured while it can be: the river asks for it later, when a small window grows.
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  for (const attribute of [...Object.values(geometry.attributes), geometry.index]) if (attribute instanceof THREE.BufferAttribute) attribute.onUpload(forget)
  return geometry
}
