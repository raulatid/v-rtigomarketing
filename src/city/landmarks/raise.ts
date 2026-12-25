/** From carved stone to something the renderer draws. */
import * as THREE from 'three'
import { onlySeen } from '../seen'
import { handOver } from '../shape'
import type { Sparing } from '../sparing'
import type { Landmark } from '.'
import { apart, type Cut, type Part } from './cut'
import type { Stone } from './mason'

export function raise({ position, face, paint, wash, index, upTo }: Stone, material: THREE.Material): THREE.Mesh {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('aFace', new THREE.BufferAttribute(face, 4))
  geometry.setAttribute('aPaint', new THREE.BufferAttribute(paint, 4, true))
  geometry.setAttribute('aWash', new THREE.BufferAttribute(wash, 4, true))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  geometry.computeBoundingSphere()
  const mesh = new THREE.Mesh(handOver(geometry), material)
  mesh.userData.upTo = upTo
  mesh.matrixAutoUpdate = false
  return mesh
}

/** The four ways the city has of drawing them (`materials.ts`). */
export interface Stones { monument: THREE.ShaderMaterial; monumentFar: THREE.ShaderMaterial; lace: THREE.ShaderMaterial; laceFar: THREE.ShaderMaterial
  /** Whether the long programs are on the card yet: they come after the city is open, and nobody waits for them. */
  beside: { ready: boolean }
  /** And whether the short one of what has no holes is: until then the one for what has them does for all of it. */
  sparing?: Sparing }
/** One that stands in the city: its stone, and as a child of it whatever can be seen through. */
export function stand(stone: Stone, { monument, monumentFar, lace, laceFar, beside, sparing }: Stones, cut: Cut = apart(stone), reachOf = byFineness): THREE.Mesh {
  const [solid, holed] = cut, mesh = onlySeen(farther(raise({ ...stone, ...solid }, monumentFar), monument, monumentFar, beside, undefined, sparing && { sparing, first: laceFar }), reachOf)
  sparing?.begin(mesh, monumentFar, laceFar)
  mesh.userData.blocks = solid.blocks
  const railings = onlySeen(farther(new THREE.Mesh(handOver(openwork(mesh.geometry, holed)), laceFar), lace, laceFar, beside, mesh), reachOf)
  railings.userData.blocks = holed.blocks
  railings.userData.upTo = holed.upTo
  railings.matrixAutoUpdate = false
  // There may be none until its detail comes.
  railings.visible = holed.index.length > 0
  mesh.add(railings)
  return mesh
}
function openwork(whole: THREE.BufferGeometry, { index }: Part): THREE.BufferGeometry {
  const open = new THREE.BufferGeometry()
  open.attributes = { ...whole.attributes }
  open.setIndex(new THREE.BufferAttribute(index, 1))
  open.boundingSphere = whole.boundingSphere
  open.boundingBox = whole.boundingBox
  return open
}
/** The same landmark with more of its detail, in the place of the one that stands: whoever holds it goes on holding it. */
export function refine(mesh: THREE.Mesh, { stone, cut: [solid, holed] }: Pick<Landmark, 'stone' | 'cut'>): void {
  const railings = mesh.children[0] as THREE.Mesh | undefined, before = mesh.geometry, { boundingSphere, boundingBox } = before
  mesh.geometry = raise({ ...stone, ...solid }, mesh.material as THREE.Material).geometry
  // Where it stands was measured already, and whoever measured it remembers.
  mesh.geometry.boundingSphere = boundingSphere
  mesh.geometry.boundingBox = boundingBox
  Object.assign(mesh.userData, { upTo: solid.upTo, blocks: solid.blocks })
  if (railings) {
    railings.geometry.dispose()
    railings.geometry = handOver(openwork(mesh.geometry, holed))
    Object.assign(railings.userData, { upTo: holed.upTo, blocks: holed.blocks })
    railings.visible = holed.index.length > 0
  }
  before.dispose()
}

/** From how many metres each fineness is told, on a picture as fine as the city is ever drawn: from further it is thinner than a pixel. */
const REACH = [Infinity, 500, 270, 150] as const
const reach: number[] = [...REACH]
/** The ripples of the river have no use for mouldings. */
const PLAIN = [Infinity, 0, 0, 0] as const
const byFineness = (camera: THREE.Camera): readonly number[] => (camera.layers.isEnabled(0) ? reach : PLAIN)
/**
 * `sharp`: 1 for the finest picture, and less for a smaller one. Railings of which nothing is told from here are not asked
 * for at all: with nothing to draw, putting on their material would cost the same.
 */
export function trimTo(sharp: number, eye: THREE.Vector3, landmarks: readonly THREE.Object3D[]): void {
  REACH.forEach((far, fineness) => { reach[fineness] = far * sharp })
  for (const { children } of landmarks) {
    const railings = children[0] as THREE.Mesh | undefined
    if (!railings) continue
    const { upTo } = railings.userData as { upTo: Part['upTo'] }, { center, radius } = railings.geometry.boundingSphere!, away = eye.distanceTo(center) - radius
    railings.visible = upTo.some((end, fineness) => end > (upTo[fineness - 1] ?? 0) && away < reach[fineness]!)
  }
}

/** How many metres of stone a pixel takes where a landmark changes to the short half of its shader. */
const AFAR = 0.075
/**
 * Each looks where it is seen from as it is drawn, and the next picture has it right. What a visit has put on one is not
 * for the city to take off (`venues/arena.ts`): its railings, that hang from `stone`, wear what comes with it.
 */
function farther(mesh: THREE.Mesh, near: THREE.ShaderMaterial, far: THREE.ShaderMaterial, beside: { ready: boolean }, stone?: THREE.Mesh, until?: { sparing: Sparing; first: THREE.ShaderMaterial }): THREE.Mesh {
  const { center, radius } = mesh.geometry.boundingSphere!, height = near.uniforms.uHeight as { value: number }, at = new THREE.Vector3()
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    // The river's own eye takes them as they are.
    if (!camera.layers.isEnabled(0)) return
    const worn = stone ? (stone.material as THREE.Material).userData.railings as THREE.Material | undefined : ![near, far, until?.first].includes(mesh.material as THREE.ShaderMaterial) ? mesh.material : undefined
    mesh.material = worn ?? (!beside.ready || (at.setFromMatrixPosition(camera.matrixWorld).distanceTo(center) - radius) * 2 > AFAR * height.value * camera.projectionMatrix.elements[5]! ? (until && !until.sparing.ready ? until.first : far) : near)
  }
  return mesh
}
