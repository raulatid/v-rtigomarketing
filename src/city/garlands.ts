/**
 * The lines of light over the streets, all in one piece: of each block of the city, only what is in sight, and told as it
 * can be told from there. An arch of twelve stretches is a point or two of the screen from the other side of the river.
 */
import * as THREE from 'three'
import { BLOCK, ROUND } from './blocks'
import { onlySeen } from './seen'
import { handOver } from './shape'
import { type At, type Change, type Rgb, Trace } from './trace'
import { atOnce, type Turns } from './turns'

/** Metres of a block, and from how far the plain one takes over through the lens of the first picture. */
const SIDE = 64, PLAIN = 420, LENS = 2.36
/** What is there from anywhere; from nearer than that; and from further. */
const ALWAYS = 0, NEAR = 1, AFAR = 2
type When = typeof ALWAYS | typeof NEAR | typeof AFAR
/** From where to where, one colour and the other, and how it changes: the sixteen numbers of `Trace`. */
const NUMBERS = 16

export class Garlands extends Trace {
  private readonly cells = new Map<string, [number[], number[], number[]]>()
  private when: When = ALWAYS
  private home: At | null = null

  override line(a: At, b: At, colour: Rgb, across: number, change?: Change): void {
    const [x, , z] = this.home ?? a, key = `${Math.floor(x / SIDE)},${Math.floor(z / SIDE)}`
    let cell = this.cells.get(key)
    if (!cell) this.cells.set(key, (cell = [[], [], []]))
    cell[this.when].push(...a, ...b, ...colour, ...(change?.to ?? colour), across, change?.pace ?? 0, change?.phase ?? 0, change?.edge ?? 0.5)
  }
  /** The same ornament twice, whole and plain, with the same light in all. It hangs round `at`: both belong to that block, or for a moment there would be two, or none. */
  either(at: At, whole: () => void, plain: () => void): void {
    this.home = at
    this.when = NEAR
    whole()
    this.when = AFAR
    plain()
    this.when = ALWAYS
    this.home = null
  }

  override build(material: THREE.Material): THREE.Group { return atOnce(this.building(material)) }
  *building(material: THREE.Material): Turns<THREE.Group> {
    const cells = [...this.cells].map(([key, lists]) => { const [x, z] = key.split(',').map(Number) as [number, number]; return { x, z, lists, box: boxOf(lists) } }).sort((a, b) => a.x - b.x || a.z - b.z)
    const lines = cells.reduce((sum, { lists }) => sum + lists.reduce((all, list) => all + list.length, 0), 0) / NUMBERS, corners = lines * 4
    const corner = new Int8Array(corners * 4), from = new Float32Array(corners * 3), to = new Float32Array(corners * 3), one = new Uint16Array(corners * 4), two = new Uint16Array(corners * 4), change = new Uint16Array(corners * 4)
    const index = new Uint32Array(lines * 6), blocks: number[] = [], half = THREE.DataUtils.toHalfFloat, bits = new Uint16Array(10)
    let line = 0
    for (const when of [ALWAYS, NEAR, AFAR]) for (const { lists, box } of cells) {
      const list = lists[when]
      if (!list.length) continue
      const start = line * 6
      for (let o = 0; o < list.length; o += NUMBERS, line += 1) {
        for (let k = 0; k < 10; k += 1) bits[k] = half(list[o + 6 + k]!)
        for (let c = 0; c < 4; c += 1) {
          const v = line * 4 + c
          corner[v * 4] = c === 1 || c === 2 ? 1 : 0
          corner[v * 4 + 1] = c > 1 ? 1 : -1
          for (let k = 0; k < 3; k += 1) {
            from[v * 3 + k] = list[o + k]!
            to[v * 3 + k] = list[o + 3 + k]!
            one[v * 4 + k] = bits[k]!
            two[v * 4 + k] = bits[k + 3]!
          }
          for (let k = 0; k < 4; k += 1) change[v * 4 + k] = bits[k + 6]!
        }
        const v = line * 4, i = line * 6
        index[i] = v; index[i + 1] = v + 1; index[i + 2] = v + 2
        index[i + 3] = v; index[i + 4] = v + 2; index[i + 5] = v + 3
      }
      blocks.push(...box, start, line * 6, when, ROUND)
      yield
    }
    if (blocks.length % BLOCK) throw new Error('[city] a block of garlands is not whole')
    const geometry = new THREE.BufferGeometry(), all = new THREE.Box3()
    geometry.setAttribute('position', new THREE.BufferAttribute(corner, 4))
    geometry.setAttribute('aFrom', new THREE.BufferAttribute(from, 3))
    geometry.setAttribute('aTo', new THREE.BufferAttribute(to, 3))
    geometry.setAttribute('aOne', new THREE.Float16BufferAttribute(one, 4))
    geometry.setAttribute('aTwo', new THREE.Float16BufferAttribute(two, 4))
    geometry.setAttribute('aChange', new THREE.Float16BufferAttribute(change, 4))
    geometry.setIndex(new THREE.BufferAttribute(index, 1))
    for (const { box: [x0, y0, z0, x1, y1, z1] } of cells) all.expandByPoint(new THREE.Vector3(x0, y0, z0)).expandByPoint(new THREE.Vector3(x1, y1, z1))
    geometry.boundingBox = all
    geometry.boundingSphere = all.getBoundingSphere(new THREE.Sphere())
    const reach = [Infinity, 0, 0]
    const mesh = Object.assign(onlySeen(new THREE.Mesh(handOver(geometry), material), (camera) => {
      reach[NEAR] = (PLAIN * camera.projectionMatrix.elements[5]!) / LENS
      reach[AFAR] = -reach[NEAR]
      return reach
    }), { name: 'garlands' })
    mesh.userData.blocks = new Float32Array(blocks)
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = 10
    return new THREE.Group().add(mesh)
  }
}

/** All that hangs in a block, whole or plain, and the metre or two that its glare takes. */
function boxOf(lists: readonly number[][]): number[] {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], GLARE = 1.5
  for (const list of lists) for (let o = 0; o < list.length; o += NUMBERS) for (let k = 0; k < 6; k += 1) {
    const value = list[o + k]!, c = k % 3
    if (value - GLARE < box[c]!) box[c] = value - GLARE
    if (value + GLARE > box[c + 3]!) box[c + 3] = value + GLARE
  }
  return box
}
