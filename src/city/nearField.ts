/**
 * What is only worth modelling close by. Every kind of thing has its places
 * sorted into cells; when the eye has moved enough, the instances are dealt out
 * again among the nearest ones.
 */
import * as THREE from 'three'

const CELL = 48

export class Places {
  private readonly cells = new Map<number, number[]>()
  constructor(readonly data: Float32Array, readonly stride: number) {
    for (let i = 0; i < data.length; i += stride) {
      const key = keyOf(Math.floor(data[i]! / CELL), Math.floor(data[i + 1]! / CELL))
      const cell = this.cells.get(key)
      if (cell) cell.push(i)
      else this.cells.set(key, [i])
    }
  }

  /** Offsets of the places between two distances of a point. */
  around(x: number, z: number, from: number, to: number, visit: (offset: number) => void): void {
    const reach = Math.ceil(to / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL)
    for (let j = -reach; j <= reach; j += 1) {
      for (let i = -reach; i <= reach; i += 1) {
        for (const offset of this.cells.get(keyOf(cx + i, cz + j)) ?? []) {
          const d = Math.hypot(this.data[offset]! - x, this.data[offset + 1]! - z)
          if (d >= from && d < to) visit(offset)
        }
      }
    }
  }
}
const keyOf = (x: number, z: number): number => (x + 512) * 1024 + z + 512

const shapeOf = ({ projectionMatrix: { elements } }: THREE.Camera): number => elements[5]! / elements[0]!

/** Metres more than the ball that is asked for: it is seldom quite the size of what is in it. */
export const SPARE = 5

/**
 * What falls inside the picture, for things dealt out by hand. It leaves room for the few metres and degrees the eye
 * may move before they are dealt out again, and for the river, that shows them upside down.
 */
export class Sight {
  private readonly frustum = new THREE.Frustum()
  private readonly view = new THREE.Matrix4()
  private readonly planes = new Float32Array(20)
  private readonly gaze = new THREE.Vector3()
  private readonly looked = new THREE.Vector3()
  private open = true
  private shape = 0
  private readonly turn: number
  private readonly lean: number
  /** `degrees` and `metres`: how far the eye may turn and go before they are dealt out again. */
  constructor(degrees = 5, public metres = 7) {
    this.turn = Math.cos((degrees * Math.PI) / 180)
    this.lean = Math.tan(((degrees + 1) * Math.PI) / 180)
  }

  /** Whether the eye has turned since the last `look` by more than there was room for, or its picture is of another shape. */
  turned(camera?: THREE.Camera): boolean { return !!camera && (camera.getWorldDirection(this.gaze).dot(this.looked) < this.turn || Math.abs(shapeOf(camera) / this.shape - 1) > 0.02) }
  look(camera?: THREE.Camera): void {
    this.open = !camera
    if (!camera) return
    camera.getWorldDirection(this.looked)
    this.shape = shapeOf(camera)
    // Only its four sides: nothing is dealt out farther than the last plane.
    const { planes } = this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (let i = 0; i < 4; i += 1) {
      const { normal, constant } = planes[i]!
      this.planes.set([normal.x, normal.y, normal.z, constant], i * 4)
    }
    // And what is behind: the sides of a telephone's picture are so close together that, a few metres off, it is not outside any of them.
    const { x, y, z } = this.looked, e = camera.projectionMatrix.elements, corner = Math.atan(Math.hypot(1 / e[0]!, 1 / e[5]!)) + Math.acos(this.turn)
    this.planes.set([x, y, z, corner < 1.45 ? -this.gaze.setFromMatrixPosition(camera.matrixWorld).dot(this.looked) : Infinity], 16)
  }
  /** `far`: metres from the eye. `radius`: of the ball it fits in. */
  sees(x: number, y: number, z: number, radius: number, far: number): boolean {
    if (this.open) return true
    const { planes } = this, near = -(radius + SPARE + this.metres), room = near - far * this.lean
    if (planes[16]! * x + planes[17]! * y + planes[18]! * z + planes[19]! < near) return false
    for (let i = 0; i < 16; i += 4) if (planes[i]! * x + planes[i + 1]! * y + planes[i + 2]! * z + planes[i + 3]! < room) return false
    return true
  }
}

const MATRIX = new THREE.Matrix4()
const POSITION = new THREE.Vector3()
const ROTATION = new THREE.Quaternion()
const SCALE = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)

export class Crowd {
  readonly mesh: THREE.InstancedMesh
  private used = 0
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, readonly capacity: number, coloured = false) {
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.count = 0
    this.mesh.visible = false
    if (coloured) this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
  }
  start(): void { this.used = 0 }
  add(x: number, y: number, z: number, yaw: number, sx = 1, sy = sx, sz = sx, colour?: readonly [number, number, number]): number {
    if (this.used >= this.capacity) return -1
    MATRIX.compose(POSITION.set(x, y, z), ROTATION.setFromAxisAngle(UP, yaw), SCALE.set(sx, sy, sz))
    MATRIX.toArray(this.mesh.instanceMatrix.array, this.used * 16)
    if (colour) (this.mesh.instanceColor!.array as Float32Array).set(colour, this.used * 3)
    this.used += 1
    return this.used - 1
  }
  finish(): void {
    this.mesh.count = this.used
    // With none it would still put on its material, and that is most of what it costs.
    this.mesh.visible = this.used > 0
    if (!this.used) return
    for (const attribute of [this.mesh.instanceMatrix, this.mesh.instanceColor]) {
      if (!attribute) continue
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0, this.used * attribute.itemSize)
      attribute.needsUpdate = true
    }
  }
}
