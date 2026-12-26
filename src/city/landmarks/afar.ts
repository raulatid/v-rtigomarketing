/**
 * The landmarks on a telephone: all of them in one piece, as they are told from across the city, which the card is asked for
 * once; and each of them again, with what its plans have, for whoever is near it.
 */
import * as THREE from 'three'
import type { Landmark } from '.'
import { type Afar, FINENESSES, LEFT_OUT } from './joined'
import { type Finer, finer, stand, type Stones } from './raise'

/** The river shows what stands on its banks. */
const BANKS = 450
/** From here on what is slim in the plain one is about a pixel, and is left out too. */
const ACROSS = 650
/** And how much farther one has to go for it to be left again. */
const LEFT = 25
const NOTHING = { position: new Float32Array(0), face: new Int8Array(0), paint: new Uint8Array(0), wash: new Uint8Array(0), index: new Uint32Array(0), upTo: [0, 0, 0, 0] as [number, number, number, number] }

export class AfarLandmarks {
  readonly group = new THREE.Group()
  /** Each by its name, empty until its detail comes. What holds it is shown or not by whoever chooses here; the mesh itself, by whoever visits it. */
  readonly meshes: THREE.Mesh[]
  private readonly holders: THREE.Group[]
  private readonly came: boolean[]
  /** How far each is drawn as part of the whole, by its two finenesses; and how far the river takes it. */
  private readonly reach: number[]
  private readonly banks: number[]

  constructor({ stone, cut, among }: Afar, stones: Stones) {
    this.reach = among.flatMap(() => [Infinity, ACROSS])
    this.banks = among.flatMap(() => [BANKS, 0])
    this.came = among.map(() => false)
    const whole = Object.assign(stand(stone, { ...stones, monument: stones.monumentFar, lace: stones.laceFar }, cut, (camera) => (camera.layers.isEnabled(0) ? this.reach : this.banks)), { name: 'landmarks-afar' })
    // For whoever draws a piece of the city somewhere else (`venues/theatreMaquette.ts`): these stand there by themselves.
    whole.traverse((one) => { one.userData.came = this.came })
    this.group.add(whole)
    this.meshes = among.map(({ name, box: [x0, y0, z0, x1, y1, z1] }) => {
      const mesh = Object.assign(stand(NOTHING, stones), { name })
      mesh.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1))
      mesh.geometry.boundingSphere = mesh.geometry.boundingBox.getBoundingSphere(new THREE.Sphere())
      return mesh
    })
    this.holders = this.meshes.map((mesh) => {
      const holder = new THREE.Group()
      holder.visible = false
      holder.add(mesh)
      this.group.add(holder)
      return holder
    })
  }

  /** One with its detail, that is not chosen until `swap` says that it may be. */
  finer(one: Landmark): Finer {
    const i = this.meshes.findIndex(({ name }) => name === one.name), { aside, swap } = finer(this.meshes[i]!, one)
    return { aside, swap: () => { swap(); this.came[i] = true } }
  }

  /** Which of the two each is drawn as from here. */
  choose(eye: THREE.Vector3): void {
    this.meshes.forEach((mesh, i) => {
      const { center, radius } = mesh.geometry.boundingSphere!, away = eye.distanceTo(center) - radius, holder = this.holders[i]!
      holder.visible = this.came[i]! && away < LEFT_OUT.from + (holder.visible ? LEFT : 0)
      // Somebody who visits it may have put it out of the way, with something of theirs in its place.
      const told = !holder.visible && mesh.visible, at = i * FINENESSES
      this.reach[at] = told ? Infinity : 0
      this.reach[at + 1] = told ? ACROSS : 0
      // Not every one of them stands on the river, that chooses them one by one.
      this.banks[at] = told && mesh.layers.mask > 1 ? BANKS : 0
    })
  }
}
