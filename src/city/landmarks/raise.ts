/** From carved stone to something the renderer draws. */
import * as THREE from 'three'
import { handOver } from '../shape'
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
export interface Stones { monument: THREE.ShaderMaterial; monumentFar: THREE.ShaderMaterial; lace: THREE.ShaderMaterial; laceFar: THREE.ShaderMaterial }
/** One that stands in the city: its stone, and as a child of it whatever can be seen through. */
export function stand(stone: Stone, { monument, monumentFar, lace, laceFar }: Stones, first = false): THREE.Mesh {
  const [solid, holed] = apart(stone)
  // Both halves of the shader have to be on the card from the start.
  const mesh = farther(raise({ ...stone, ...solid }, first ? monument : monumentFar), monument, monumentFar)
  if (!holed.index.length) return mesh
  const open = new THREE.BufferGeometry()
  open.attributes = { ...mesh.geometry.attributes }
  open.setIndex(new THREE.BufferAttribute(holed.index, 1))
  open.boundingSphere = mesh.geometry.boundingSphere
  open.boundingBox = mesh.geometry.boundingBox
  const railings = farther(new THREE.Mesh(handOver(open), first ? lace : laceFar), lace, laceFar)
  railings.userData.upTo = holed.upTo
  railings.matrixAutoUpdate = false
  mesh.add(railings)
  return mesh
}
/** Worked iron, balusters and hedges on one side, and on the other what nothing shows through. Each keeps its three finenesses. */
function apart({ index, face, paint, upTo }: Stone): readonly [Pick<Stone, 'index' | 'upTo'>, Pick<Stone, 'index' | 'upTo'>] {
  const solid = new Uint32Array(index.length), holed = new Uint32Array(index.length), solidTo: DrawnUpTo = [0, 0, 0], holedTo: DrawnUpTo = [0, 0, 0]
  let s = 0, h = 0, i = 0
  upTo.forEach((end, fineness) => {
    for (; i < end; i += 3) {
      const a = index[i]!, kind = face[a * 4 + 3], tone = paint[a * 4 + 3]!
      if (kind === 6 || kind === 11 || (kind === 5 && tone > 0 && tone < 255)) { holed[h] = a; holed[h + 1] = index[i + 1]!; holed[h + 2] = index[i + 2]!; h += 3 }
      else { solid[s] = a; solid[s + 1] = index[i + 1]!; solid[s + 2] = index[i + 2]!; s += 3 }
    }
    solidTo[fineness] = s
    holedTo[fineness] = h
  })
  return [{ index: solid.slice(0, s), upTo: solidTo }, { index: holed.slice(0, h), upTo: holedTo }]
}

/** How many metres of stone a pixel takes where a landmark changes to the short half of its shader. */
const AFAR = 0.075
/** Each looks where it is seen from as it is drawn, and the next picture has it right. */
function farther(mesh: THREE.Mesh, near: THREE.ShaderMaterial, far: THREE.ShaderMaterial): THREE.Mesh {
  const { center, radius } = mesh.geometry.boundingSphere!, height = near.uniforms.uHeight as { value: number }, at = new THREE.Vector3()
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    // The river's own eye takes them as they are.
    if (!camera.layers.isEnabled(0)) return
    mesh.material = (at.setFromMatrixPosition(camera.matrixWorld).distanceTo(center) - radius) * 2 > AFAR * height.value * camera.projectionMatrix.elements[5]! ? far : near
  }
  return mesh
}

/** Leaves out of each landmark what would be thinner than a pixel from here. `sharp`: 1 for a picture as fine as the city is ever drawn. */
export function trimTo(eye: THREE.Vector3, landmarks: THREE.Group, sharp = 1): void {
  for (const child of landmarks.children) {
    const { geometry, userData } = child as THREE.Mesh, { center, radius } = geometry.boundingSphere!
    const away = eye.distanceTo(center) - radius, upTo = userData.upTo as DrawnUpTo
    const fineness = away < 150 * sharp ? 2 : away < 270 * sharp ? 1 : 0, railings = child.children[0] as THREE.Mesh | undefined
    geometry.setDrawRange(0, upTo[fineness])
    railings?.geometry.setDrawRange(0, (railings.userData.upTo as DrawnUpTo)[fineness])
  }
}
