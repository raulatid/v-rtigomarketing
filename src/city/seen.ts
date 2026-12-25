/** Of each big piece of the city, asks the card only for the blocks in sight: see `blocks.ts`. */
import * as THREE from 'three'
import { BLOCK, type Blocks, WAYS } from './blocks'
import { Sight } from './nearField'

/** Two stretches this near in the index go in one order: a few triangles more cost less than another order. Where all of them go in one, that is a few. */
const BRIDGED = 600, TOGETHER = 60
let bridged = BRIDGED
/** Metres from which one does not look for the inner side of a parapet, which is all there is to see of a wall that turns its back: a point and a half of a telephone. */
const BACKS = 440

/** Of each way a wall may look, its middle, and how far to its sides. */
const NORMALS = Array.from({ length: WAYS }, (_, way) => [Math.cos((way / WAYS) * Math.PI * 2), Math.sin((way / WAYS) * Math.PI * 2)] as const), ASIDE = Math.sin(Math.PI / WAYS) + 0.01
/** Every wall of the block has its back to the eye, from far away: the ones across from it hide them, but for that edge. */
function turned([x, z]: readonly [number, number], x0: number, z0: number, x1: number, z1: number): boolean {
  if (Math.hypot(Math.max(x0 - EYE.x, 0, EYE.x - x1), Math.max(z0 - EYE.z, 0, EYE.z - z1)) < BACKS) return false
  for (let corner = 0; corner < 4; corner += 1) {
    const dx = EYE.x - (corner & 1 ? x1 : x0), dz = EYE.z - (corner & 2 ? z1 : z0)
    if (dx * x + dz * z > -ASIDE * Math.hypot(dx, dz)) return false
  }
  return true
}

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

/** Fills `runs` with where each stretch in sight starts and ends, and says how many numbers that is. A reach under nothing is of what is only drawn from there on. */
export function stretches(blocks: Blocks, reach: ArrayLike<number>, runs: number[]): number {
  let used = 0, gap = bridged
  // What is there from some distance on has its other self in the same index: whatever lies between two stretches would be there twice.
  for (let i = 0; i < reach.length; i += 1) if (reach[i]! < 0) gap = 0
  next: for (let b = 0; b < blocks.length; b += BLOCK) {
    const far = reach[blocks[b + 8]!]!
    if (!far) continue
    const x0 = blocks[b]!, y0 = blocks[b + 1]!, z0 = blocks[b + 2]!, x1 = blocks[b + 3]!, y1 = blocks[b + 4]!, z1 = blocks[b + 5]!
    if (far < Infinity) {
      const x = Math.max(x0 - EYE.x, 0, EYE.x - x1), y = Math.max(y0 - EYE.y, 0, EYE.y - y1), z = Math.max(z0 - EYE.z, 0, EYE.z - z1)
      if (x * x + y * y + z * z > far * far === far > 0) continue
    }
    for (let p = 0; p < 20; p += 4) {
      const a = planes[p]!, h = planes[p + 1]!, c = planes[p + 2]!
      if (a * (a > 0 ? x1 : x0) + h * (h > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + planes[p + 3]! < 0) continue next
    }
    const way = blocks[b + 9]!
    if (way >= 0 && turned(NORMALS[way]!, x0, z0, x1, z1)) continue
    const start = blocks[b + 6]!, end = blocks[b + 7]!
    if (used && start - runs[used - 1]! <= gap) { runs[used - 1] = end; continue }
    runs[used] = start
    runs[used + 1] = end
    used += 2
  }
  return used
}

/** Whether this browser takes many stretches in one order, asked once. */
const asked: { of: THREE.WebGLRenderer | null; multi: WEBGL_multi_draw | null } = { of: null, multi: null }
function several(renderer: THREE.WebGLRenderer): boolean {
  if (asked.of !== renderer) { asked.of = renderer; asked.multi = renderer.getContext().getExtension('WEBGL_multi_draw') }
  return !!asked.multi
}
/** What the orders after the first are written on. */
let counts = new Int32Array(64), starts = new Int32Array(64)

/** Whether any of some ways to look, `x y z` each, may be in the picture: for what stands round the eye wherever it goes. */
export function ahead(renderer: THREE.WebGLRenderer, camera: THREE.Camera, ways: ArrayLike<number>): boolean {
  look(camera, renderer.info.render.frame)
  next: for (let p = 0; p < 16; p += 4) {
    for (let i = 0; i < ways.length; i += 3) if (planes[p]! * ways[i]! + planes[p + 1]! * ways[i + 1]! + planes[p + 2]! * ways[i + 2]! >= 0) continue next
    return false
  }
  return true
}

/** `reach`: how many metres away each fineness is still drawn, for this camera. The blocks are looked up each time: a landmark is given others when its detail comes. */
export function onlySeen<T extends THREE.Mesh>(mesh: T, reach: (camera: THREE.Camera) => ArrayLike<number>): T {
  return inRuns(mesh, (renderer, camera, runs) => {
    const blocks = mesh.userData.blocks as Blocks | undefined
    if (!blocks) return -1
    look(camera, renderer.info.render.frame)
    bridged = several(renderer) ? TOGETHER : BRIDGED
    return stretches(blocks, reach(camera), runs)
  })
}

/** Draws of a mesh, whose index is of whole numbers of 32 bits, only what `find` leaves in `runs`; it says how many numbers that is, or under nothing for all of it. */
export function inRuns<T extends THREE.Mesh>(mesh: T, find: (renderer: THREE.WebGLRenderer, camera: THREE.Camera, runs: number[]) => number): T {
  const runs: number[] = [], before = mesh.onBeforeRender
  let used = 0
  mesh.onBeforeRender = function (this: THREE.Mesh, ...all) {
    before.apply(this, all)
    used = find(all[0], all[2], runs)
    // Under none, and the renderer does not ask the card for anything; for none, it does.
    if (used >= 0) mesh.geometry.setDrawRange(used ? runs[0]! : 1, used ? runs[1]! - runs[0]! : -1)
  }
  // The rest of them right after the first, with everything still in place: in a single order, where the browser knows how.
  mesh.onAfterRender = (renderer) => {
    if (used < 4) return
    const gl = renderer.getContext(), many = used / 2 - 1
    if (many > counts.length) { counts = new Int32Array(many * 2); starts = new Int32Array(many * 2) }
    let all = 0
    for (let i = 0; i < many; i += 1) {
      starts[i] = runs[i * 2 + 2]! * 4
      all += counts[i] = runs[i * 2 + 3]! - runs[i * 2 + 2]!
    }
    const { multi } = asked
    if (multi) multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, starts, 0, many)
    else for (let i = 0; i < many; i += 1) gl.drawElements(gl.TRIANGLES, counts[i]!, gl.UNSIGNED_INT, starts[i]!)
    renderer.info.update(all, gl.TRIANGLES, 1)
    if (!multi) renderer.info.render.calls += many - 1
    used = 0
  }
  return mesh
}

/**
 * Things of one kind that are written by hand for the picture, all in one draw call: `write` puts down those `sight` sees, with
 * room to spare, and says how many. It is asked again when the eye has gone `stride` metres, turned or changed of lens; or in the next
 * picture, if it says there is more to come.
 */
export function inHand<T extends THREE.Mesh>(mesh: T, stride: number, write: (sight: Sight, eye: THREE.Vector3) => { count: number; more?: boolean }): T {
  const sight = new Sight(5, stride), eye = new THREE.Vector3(), from = new THREE.Vector3(Infinity, 0, 0), all = mesh as THREE.Mesh | THREE.InstancedMesh
  const written = Object.values(mesh.geometry.attributes).filter((one): one is THREE.InstancedBufferAttribute => one instanceof THREE.InstancedBufferAttribute)
  if (all instanceof THREE.InstancedMesh) written.push(all.instanceMatrix)
  let count = 0, more = false, lens = 0
  mesh.frustumCulled = false
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    // The card took what was written in the last picture as this one began; what is written now, it has not seen.
    if (all instanceof THREE.InstancedMesh) all.count = count
    else (all.geometry as THREE.InstancedBufferGeometry).instanceCount = count
    if (!camera.layers.isEnabled(0)) return
    const zoom = camera.projectionMatrix.elements[5]!
    if (!more && from.distanceToSquared(eye.setFromMatrixPosition(camera.matrixWorld)) < stride * stride && !sight.turned(camera) && Math.abs(zoom - lens) < lens * 0.05) return
    from.copy(eye.setFromMatrixPosition(camera.matrixWorld))
    lens = zoom
    sight.look(camera)
    ;({ count, more = false } = write(sight, eye))
    for (const one of written) {
      one.clearUpdateRanges()
      one.addUpdateRange(0, count * one.itemSize)
      one.needsUpdate = true
    }
  }
  return mesh
}
