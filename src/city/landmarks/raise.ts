/** From carved stone to something the renderer draws. */
import * as THREE from 'three'
import { handOver } from '../shape'
import type { Landmark } from '.'
import { apart, type Cut, type Part } from './cut'
import type { DrawnUpTo, Stone } from './mason'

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
  beside: { ready: boolean } }
/** One that stands in the city: its stone, and as a child of it whatever can be seen through. */
export function stand(stone: Stone, { monument, monumentFar, lace, laceFar, beside }: Stones, cut: Cut = apart(stone)): THREE.Mesh {
  const [solid, holed] = cut, mesh = farther(raise({ ...stone, ...solid }, monumentFar), monument, monumentFar, beside)
  if (!holed.index.length) return mesh
  const railings = farther(new THREE.Mesh(handOver(openwork(mesh.geometry, holed)), laceFar), lace, laceFar, beside, mesh)
  railings.userData.upTo = holed.upTo
  railings.matrixAutoUpdate = false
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
  mesh.userData.upTo = solid.upTo
  if (railings) {
    railings.geometry.dispose()
    railings.geometry = handOver(openwork(mesh.geometry, holed))
    railings.userData.upTo = holed.upTo
  }
  before.dispose()
}

/** How many metres of stone a pixel takes where a landmark changes to the short half of its shader. */
const AFAR = 0.075
/**
 * Each looks where it is seen from as it is drawn, and the next picture has it right. What a visit has put on one is not
 * for the city to take off (`venues/arena.ts`): its railings, that hang from `stone`, wear what comes with it.
 */
function farther(mesh: THREE.Mesh, near: THREE.ShaderMaterial, far: THREE.ShaderMaterial, beside: { ready: boolean }, stone?: THREE.Mesh): THREE.Mesh {
  const { center, radius } = mesh.geometry.boundingSphere!, height = near.uniforms.uHeight as { value: number }, at = new THREE.Vector3()
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    // The river's own eye takes them as they are.
    if (!camera.layers.isEnabled(0)) return
    const worn = stone ? (stone.material as THREE.Material).userData.railings as THREE.Material | undefined : mesh.material !== near && mesh.material !== far ? mesh.material : undefined
    mesh.material = worn ?? (!beside.ready || (at.setFromMatrixPosition(camera.matrixWorld).distanceTo(center) - radius) * 2 > AFAR * height.value * camera.projectionMatrix.elements[5]! ? far : near)
  }
  return mesh
}

/** Leaves out of each landmark what would be thinner than a pixel from here. `sharp`: 1 for a picture as fine as the city is ever drawn, and less for a smaller one. */
export function trimTo(eye: THREE.Vector3, landmarks: THREE.Group, sharp = 1): void {
  for (const child of landmarks.children) {
    const { geometry, userData } = child as THREE.Mesh, { center, radius } = geometry.boundingSphere!
    const away = eye.distanceTo(center) - radius, upTo = userData.upTo as DrawnUpTo
    const fineness = away < 150 * sharp ? 3 : away < 270 * sharp ? 2 : away < 500 * sharp ? 1 : 0, railings = child.children[0] as THREE.Mesh | undefined
    geometry.setDrawRange(0, upTo[fineness])
    railings?.geometry.setDrawRange(0, (railings.userData.upTo as DrawnUpTo)[fineness])
  }
}
