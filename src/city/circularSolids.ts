/** What is set up in the Plaza Circular for Christmas, measured from the middle of its fountain. */
import * as THREE from 'three'
import { type At, around, bar, garden, IRON, letters, masts, STONE } from './circularGarden'
import { CENTRE, HOOP, MAST, RING, STAR } from './circularLamps'
import type { CityData } from './cityWorker'
import { MAP_MIN, MAP_SIZE } from './format'
import { box, type Colour, type Paint, part, rod, weld } from './shape'

const GOLD: Paint = { colour: [1.0, 0.55, 0.12], burn: 0.75 }, WHITE: Paint = { colour: [0.92, 0.97, 1.0], burn: 0.9 }
/** Red, gold, pine, cream and clay. */
const WARES: readonly Colour[] = [[0.4, 0.025, 0.03], [0.55, 0.31, 0.06], [0.03, 0.13, 0.05], [0.5, 0.44, 0.35], [0.3, 0.12, 0.05]]
const LYING = [Math.PI / 2, 0, 0] as const, UP = new THREE.Vector3(0, 1, 0)

export function treeSolids(market: readonly Stall[]): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  // The mast: a square lattice that narrows as it climbs.
  const half = (y: number): number => 1.0 - 0.42 * (y / MAST), corner = (k: number, y: number): At => around(half(y) * Math.SQRT2, (k / 4 + 0.125) * Math.PI * 2, y)
  for (let k = 0; k < 4; k += 1) {
    parts.push(bar(corner(k, 0.4), corner(k, MAST), 0.2, GOLD))
    for (let i = 0; i < 17; i += 1) {
      const y0 = 0.6 + (i * (MAST - 0.8)) / 17, y1 = 0.6 + ((i + 1) * (MAST - 0.8)) / 17
      parts.push(bar(corner(k + (i % 2), y0), corner(k + 1 - (i % 2), y1), 0.13, GOLD, 3), bar(corner(k, y1), corner(k + 1, y1), 0.13, GOLD, 3))
    }
  }
  // Its star: a spike over each face of an icosahedron.
  const core = new THREE.IcosahedronGeometry(0.95, 0), corners = core.getAttribute('position'), middle: At = [0, STAR.y, 0], tip = new THREE.Vector3()
  parts.push(part(core, WHITE, { at: middle }), part(rod(0.09, 0.12, 2.6, 6), IRON, { at: [0, MAST + 0.9, 0] }))
  for (let i = 0; i < corners.count; i += 3) {
    tip.set(0, 0, 0)
    for (let k = 0; k < 3; k += 1) tip.add(new THREE.Vector3().fromBufferAttribute(corners, i + k))
    const spike = new THREE.ConeGeometry(0.46, STAR.radius - 0.55, 3, 1, true)
    spike.translate(0, (STAR.radius - 0.55) / 2 + 0.55, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, tip.normalize()))
    parts.push(part(spike, { colour: [0.9, 0.96, 1.0], burn: 0.75 }, { at: middle }))
  }
  // The rim: two tubes and the blue net between them.
  for (const y of [0.72, HOOP.y]) parts.push(part(new THREE.TorusGeometry(HOOP.radius, 0.09, 4, 72), { colour: [0.6, 0.82, 1.0], burn: 0.6 }, { at: [0, y, 0], turn: LYING }))
  parts.push(part(new THREE.CylinderGeometry(HOOP.radius, HOOP.radius, HOOP.y - 0.72, 72, 1, true), { colour: [0.03, 0.09, 0.3], burn: 0.5 }, { at: [0, (HOOP.y + 0.72) / 2, 0] }))
  // The floor one walks on inside the tree, laid over the water of the fountain. It burns a little: that keeps the snow off it.
  parts.push(part(new THREE.CylinderGeometry(HOOP.radius, HOOP.radius, 0.1, 48), { colour: [0.10, 0.075, 0.062], burn: 1 }, { at: [0, 0.66, 0] }))
  parts.push(...truss())
  // The projectors: a box, its yoke and the lens looking up.
  for (const [many, radius] of [[36, RING.radius + 0.9], [18, HOOP.radius + 2.4]] as const) for (let i = 0; i < many; i += 1) {
    const [x, , z] = around(radius, ((i + 0.5) / many) * Math.PI * 2, 0)
    parts.push(part(box(0.5, 0.22, 0.42), IRON, { at: [x, 0.11, z] }), part(box(0.62, 0.3, 0.1), IRON, { at: [x, 0.34, z] }), part(new THREE.CylinderGeometry(0.24, 0.19, 0.46, 6, 1, true), [0.09, 0.095, 0.105], { at: [x, 0.52, z] }), part(new THREE.CircleGeometry(0.22, 6), { colour: [0.85, 0.95, 1.0], burn: 1.6 }, { at: [x, 0.74, z], turn: [-Math.PI / 2, 0, 0] }))
  }
  // Posts of the way in from the north.
  for (const side of [-7.4, 1]) for (let i = 0; i <= 5; i += 1) parts.push(bar([side - 0.6 * i, 0, -24 - 6.8 * i], [side - 0.6 * i, 4.75, -24 - 6.8 * i], 0.12, IRON))
  // First what one makes out from the other end of the city; `far` is where that ends.
  const tree = above(weld(parts)), far = tree.getAttribute('position').count, whole = weld([tree, above(weld([...stalls(market), ...letters(), ...masts(), ...garden()]))])
  whole.userData = { far }
  return whole
}
/** Without the undersides of what stands on the ground: a sixth of every box, and nobody looks at them. */
function above(solid: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = solid.getAttribute('position'), n = solid.getAttribute('normal'), kept: number[] = [], left = new THREE.BufferGeometry()
  for (let i = 0; i < p.count; i += 3) if (n.getY(i) > -0.9 || n.getY(i + 1) > -0.9 || p.getY(i) > 1.3) kept.push(i, i + 1, i + 2)
  for (const [name, { array, itemSize }] of Object.entries(solid.attributes) as [string, THREE.BufferAttribute][]) {
    const out = new Float32Array(kept.length * itemSize)
    kept.forEach((from, to) => { for (let k = 0; k < itemSize; k += 1) out[to * itemSize + k] = array[from * itemSize + k]! })
    left.setAttribute(name, new THREE.BufferAttribute(out, itemSize))
  }
  solid.dispose()
  return left
}

/** The ring overhead: a truss of three tubes and their struts on slender posts, and the line of light it carries underneath. */
function truss(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [], arc = RING.to - RING.from, high = RING.y + 0.46, steel: Colour = [0.2, 0.21, 0.23]
  const bow = (r: number, thick: number, y: number, paint: Colour | Paint, sides: number): THREE.BufferGeometry => part(new THREE.TorusGeometry(r, thick, sides, 72, arc).rotateX(Math.PI / 2).rotateY(arc / 2 - Math.PI / 2), paint, { at: [0, y, 0] })
  for (const [r, y] of [[-0.24, RING.y], [0.24, RING.y], [0, high]] as const) parts.push(bow(RING.radius + r, 0.04, y, steel, 3))
  for (const r of [-0.1, 0.1]) parts.push(bow(RING.radius + r, 0.05, RING.y - 0.07, { colour: [0.72, 0.89, 1.0], burn: 1.1 }, 3))
  const many = 60
  for (let i = 0; i < many; i += 1) {
    const a = RING.from + (arc * i) / many, b = RING.from + (arc * (i + 1)) / many, mid = (a + b) / 2
    for (const r of [RING.radius - 0.24, RING.radius + 0.24]) parts.push(bar(around(r, a, RING.y), around(RING.radius, mid, high), 0.035, steel, 3), bar(around(RING.radius, mid, high), around(r, b, RING.y), 0.035, steel, 3))
    parts.push(bar(around(RING.radius - 0.24, a, RING.y), around(RING.radius + 0.24, a, RING.y), 0.035, steel, 3))
  }
  for (let i = 0; i <= 18; i += 1) {
    const a = RING.from + (arc * i) / 18
    parts.push(bar(around(RING.radius, a, 0), around(RING.radius, a, RING.y), 0.11, IRON, 6), part(box(0.6, 0.06, 0.6), IRON, { at: around(RING.radius, a, 0.03), turn: [0, a, 0] }))
  }
  return parts
}

/** The rest of the year. */
export const fountainSolids = (): THREE.BufferGeometry => weld([...letters(), ...masts(), ...garden(),
  part(new THREE.TorusGeometry(4.3, 0.07, 4, 48), IRON, { at: [0, 0.5, 0], turn: LYING }), part(rod(0.5, 0.7, 0.5, 10), STONE, { at: [0, 0.4, 0] })])

/** Where a stall of the market stands, from the middle of the square, and its heading from there. */
export type Stall = readonly [x: number, z: number, heading: number]
/** The Christmas market: a dozen or so wooden stalls on the paved side, the north-west, wherever there is room between the trees. */
export function market({ mask, trees }: CityData): Stall[] {
  const found: Stall[] = [], near: number[] = [], free = (x: number, z: number): boolean => mask[Math.floor(CENTRE.z + z - MAP_MIN.z) * MAP_SIZE + Math.floor(CENTRE.x + x - MAP_MIN.x)] === 0
  for (let i = 0; i < trees.length; i += 4) if (Math.hypot(trees[i]! - CENTRE.x, trees[i + 1]! - CENTRE.z) < 60) near.push(trees[i]! - CENTRE.x, trees[i + 1]! - CENTRE.z)
  for (const radius of [35, 41.5, 48]) for (let a = radius > 45 ? -2.5 : -2.66; a < -1.8 && found.length < 14; a += 4.5 / radius) {
    const [x, , z] = around(radius, a, 0)
    if (!free(x, z) || !free(x + 2, z) || !free(x - 2, z)) continue
    if (Math.hypot(x + 13.4, z + 27.6) < 4.6 || Math.hypot(x + 36.4, z + 40.6) < 5.6) continue // the two beds that stand in the paving
    if (near.every((_, i) => i % 2 === 1 || Math.hypot(near[i]! - x, near[i + 1]! - z) >= 2.6)) found.push([x, z, a])
  }
  return found
}
/** Boards, a counter with its wares under a lit eave, a thick roof, and a door behind. */
function stalls(market: readonly Stall[]): THREE.BufferGeometry[] {
  return market.flatMap(([x, z, a], i) => {
    const tone = i % 3, wood = (k: number): Colour => { const s = [0.8, 1, 1.22][(k * 7 + i) % 3]!; return tone === 1 ? [0.2 * s, 0.1 * s, 0.045 * s] : tone === 2 ? [0.26 * s, 0.15 * s, 0.075 * s] : [0.16 * s, 0.075 * s, 0.032 * s] }
    const light: Paint = { colour: [1.0, 0.62, 0.26], burn: 0.62 }, roof: Colour = ([[0.3, 0.04, 0.03], [0.05, 0.12, 0.06], [0.16, 0.08, 0.04]] as const)[tone]!, slope = 0.52
    // The common material draws the boards on whatever is brown: here, only the volumes.
    const parts = [part(box(3.1, 2.44, 1.95), wood(0), { at: [0, 1.24, 0.06] }), part(new THREE.PlaneGeometry(2.6, 1.05).rotateY(Math.PI), [0.36, 0.2, 0.095], { at: [0, 1.62, -0.93] }), part(new THREE.PlaneGeometry(0.86, 1.86), wood(5), { at: [0.45, 0.97, 1.06] }), part(new THREE.PlaneGeometry(0.5, 0.36), light, { at: [-0.85, 1.65, 1.06] })]
    for (const [w, h] of [[0.04, 0.36], [0.5, 0.03]] as const) parts.push(part(new THREE.PlaneGeometry(w, h), wood(2), { at: [-0.85, 1.65, 1.07] }))
    for (const y of [0.45, 1.6]) parts.push(part(new THREE.PlaneGeometry(0.8, 0.09), IRON, { at: [0.45, y, 1.08] }))
    // The front: skirting, counter, shelf and posts.
    parts.push(part(box(3.0, 0.95, 0.06), wood(1), { at: [0, 0.5, -0.96] }), part(box(3.2, 0.08, 0.62), wood(4), { at: [0, 1.0, -1.18] }), part(box(2.6, 0.04, 0.24), wood(3), { at: [0, 1.6, -1.03] }))
    for (const s of [-1, 1]) parts.push(part(box(0.11, 2.3, 0.11), wood(0), { at: [s * 1.45, 1.15, -1.36] }))
    // On sale: jars, little firs, clay figures and trays of sweets; and glass balls hung from the eave.
    for (let k = 0; k < 13; k += 1) {
      const low = k < 7, n = (k * 5 + i * 3) % 7, hue = WARES[(k * 3 + i * 2) % WARES.length]!, at: At = [low ? (k - 3) * 0.41 : (k - 9.5) * 0.4, low ? 1.04 : 1.62, low ? -1.2 - 0.12 * (k % 2) : -1.03]
      const put = (solid: THREE.BufferGeometry, paint: Colour, y: number): void => { parts.push(part(solid, paint, { at: [at[0], at[1] + y, at[2]], turn: [0, k, 0] })) }
      if (n < 2) put(new THREE.ConeGeometry(0.12, 0.34, 6, 1, true), WARES[2]!, 0.17)
      else if (n < 4) { put(new THREE.CylinderGeometry(0.075, 0.085, 0.2, 6, 1, true), hue, 0.1); put(new THREE.ConeGeometry(0.095, 0.06, 6, 1, true), WARES[1]!, 0.23) }
      else if (n < 5) put(box(0.32, 0.09, 0.24), hue, 0.045)
      else { put(new THREE.ConeGeometry(0.1, 0.26, 6, 1, true), hue, 0.13); put(new THREE.OctahedronGeometry(0.055), WARES[3]!, 0.27) }
    }
    for (let k = 0; k < 6; k += 1) parts.push(part(new THREE.OctahedronGeometry(0.065), WARES[(k + i) % 3]!, { at: [(k - 2.5) * 0.46, 1.98 + 0.07 * (k % 2), -1.34] }))
    parts.push(part(box(3.72, 0.16, 0.06), wood(6), { at: [0, 2.28, -1.46] }), part(box(3.1, 0.05, 0.05), light, { at: [0, 2.17, -1.42] }))
    for (const s of [-1, 1]) parts.push(part(new THREE.CylinderGeometry(0, 1.12, 0.78, 3, 1, true).rotateY(Math.PI / 6), wood(2), { at: [s * 1.5, 2.62, 0.05], scale: [0.04, 1, 1] }))
    // No snow falls under a roof: what lies flat there leans to the front, for the light.
    for (const one of parts) { const n = one.getAttribute('normal'); for (let k = 0; k < n.count; k += 1) if (n.getY(k) > 0.5) n.setXYZ(k, n.getX(k) * 0.5, 0.5, -0.8) }
    // Two slopes as thick as a hand.
    for (const s of [-1, 1]) parts.push(part(box(3.7, 0.15, 1.72), roof, { at: [0, 2.72, s * 0.7], turn: [s * slope, 0, 0] }))
    return parts.map((one) => one.rotateY(a).translate(x, 0, z))
  })
}
