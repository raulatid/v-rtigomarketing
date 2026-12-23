/** Of each big piece of the city, asks the card only for the blocks in sight: see `blocks.ts`. */
import * as THREE from 'three'
import { BLOCK, type Blocks } from './blocks'

/** Two stretches this near in the index go in one order: a few triangles more cost less than another order. */
const BRIDGED = 600

const VIEW = new THREE.Matrix4(), EYE = new THREE.Vector3()
/** The sides of the picture and what is behind the eye, as `x y z w`. The far end is beyond the city. */
const planes = new Float64Array(20)
let picture = -1, looking: THREE.Camera | null = null

function look(camera: THREE.Camera, frame: number): void {
  if (frame === picture && camera === looking) return
  picture = frame
  looking = camera
  EYE.setFromMatrixPosition(camera.matrixWorld)
  const e = VIEW.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
  for (let k = 0; k < 5; k += 1) {
    const row = k < 2 ? 0 : k < 4 ? 1 : 2, sign = k % 2 && k < 4 ? -1 : 1
    for (let c = 0; c < 4; c += 1) planes[k * 4 + c] = e[c * 4 + 3]! + sign * e[c * 4 + row]!
  }
}

/** Fills `runs` with where each stretch in sight starts and ends, and says how many numbers that is. */
export function stretches(blocks: Blocks, reach: ArrayLike<number>, runs: number[]): number {
  let used = 0
  next: for (let b = 0; b < blocks.length; b += BLOCK) {
    const far = reach[blocks[b + 8]!]!
    if (far <= 0) continue
    const x0 = blocks[b]!, y0 = blocks[b + 1]!, z0 = blocks[b + 2]!, x1 = blocks[b + 3]!, y1 = blocks[b + 4]!, z1 = blocks[b + 5]!
    if (far < Infinity) {
      const x = Math.max(x0 - EYE.x, 0, EYE.x - x1), y = Math.max(y0 - EYE.y, 0, EYE.y - y1), z = Math.max(z0 - EYE.z, 0, EYE.z - z1)
      if (x * x + y * y + z * z > far * far) continue
    }
    for (let p = 0; p < 20; p += 4) {
      const a = planes[p]!, h = planes[p + 1]!, c = planes[p + 2]!
      if (a * (a > 0 ? x1 : x0) + h * (h > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + planes[p + 3]! < 0) continue next
    }
    const start = blocks[b + 6]!, end = blocks[b + 7]!
    if (used && start - runs[used - 1]! <= BRIDGED) { runs[used - 1] = end; continue }
    runs[used] = start
    runs[used + 1] = end
    used += 2
  }
  return used
}

/** `reach`: how many metres away each fineness is still drawn, for this camera. The blocks are looked up each time: a landmark is given others when its detail comes. */
export function onlySeen<T extends THREE.Mesh>(mesh: T, reach: (camera: THREE.Camera) => ArrayLike<number>): T {
  const runs: number[] = [], before = mesh.onBeforeRender
  let used = 0
  mesh.onBeforeRender = function (this: THREE.Mesh, ...all) {
    before.apply(this, all)
    const [renderer, , camera] = all, blocks = mesh.userData.blocks as Blocks | undefined
    used = 0
    if (!blocks) return
    look(camera, renderer.info.render.frame)
    used = stretches(blocks, reach(camera), runs)
    mesh.geometry.setDrawRange(used ? runs[0]! : 0, used ? runs[1]! - runs[0]! : 0)
  }
  // The rest of them right after the first, with everything still in place: no order is cheaper.
  mesh.onAfterRender = (renderer) => {
    if (used < 4) return
    const gl = renderer.getContext()
    for (let i = 2; i < used; i += 2) {
      const count = runs[i + 1]! - runs[i]!
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, runs[i]! * 4)
      renderer.info.update(count, gl.TRIANGLES, 1)
    }
    used = 0
  }
  return mesh
}
