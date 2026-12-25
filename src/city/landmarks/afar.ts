/**
 * The landmarks on a telephone: all of them in one piece, as they are told from across the city, which the card is asked for
 * once; and each of them again, with what its plans have, for whoever is near it.
 */
import * as THREE from 'three'
import type { Landmark } from '.'
import type { Afar } from './joined'
import { type Finer, finer, stand, type Stones } from './raise'

/** Metres at which what the plain one leaves out (`FAINT`, in `mason.ts`) would take a point and a half of the screen. */
const NEAR = 260
/** And how much farther one has to go for it to be left again. */
const LEFT = 25
const NOTHING = { position: new Float32Array(0), face: new Int8Array(0), paint: new Uint8Array(0), wash: new Uint8Array(0), index: new Uint32Array(0), upTo: [0, 0, 0, 0] as [number, number, number, number] }

export class AfarLandmarks {
  readonly group = new THREE.Group()
  private readonly whole: THREE.Mesh
  /** Each by its name, empty until its detail comes. What holds it is shown or not by whoever chooses here; the mesh itself, by whoever visits it. */
  readonly meshes: THREE.Mesh[]
  private readonly holders: THREE.Group[]
  private readonly came: boolean[]
  /** How far each is drawn as part of the whole: always, or not at all. */
  private readonly reach: number[]

  constructor({ stone, cut, among }: Afar, stones: Stones) {
    this.reach = among.map(() => Infinity)
    this.came = among.map(() => false)
    this.group.add((this.whole = Object.assign(stand(stone, stones, cut, () => this.reach), { name: 'landmarks-afar' })))
    this.meshes = among.map(({ name, ball: [x, y, z, radius] }) => {
      const mesh = Object.assign(stand(NOTHING, stones), { name })
      mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), radius)
      mesh.geometry.boundingBox = mesh.geometry.boundingSphere.getBoundingBox(new THREE.Box3())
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
    return {
      aside,
      swap: () => {
        swap()
        this.came[i] = true
        // The river may have chosen what it reflects by now.
        this.meshes[i]!.layers.mask |= this.whole.layers.mask
      },
    }
  }

  /** Which of the two each is drawn as from here. */
  choose(eye: THREE.Vector3): void {
    this.meshes.forEach((mesh, i) => {
      const { center, radius } = mesh.geometry.boundingSphere!, away = eye.distanceTo(center) - radius, holder = this.holders[i]!
      holder.visible = this.came[i]! && away < NEAR + (holder.visible ? LEFT : 0)
      // Somebody who visits it may have put it out of the way, with something of theirs in its place.
      this.reach[i] = holder.visible || !mesh.visible ? 0 : Infinity
    })
  }
}
