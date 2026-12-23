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

/** Leaves out of each landmark what would be thinner than a pixel from here. `sharp`: 1 for a picture as fine as the city is ever drawn. */
export function trimTo(eye: THREE.Vector3, landmarks: THREE.Group, sharp = 1): void {
  for (const child of landmarks.children) {
    const { geometry, userData } = child as THREE.Mesh, { center, radius } = geometry.boundingSphere!
    const away = eye.distanceTo(center) - radius, upTo = userData.upTo as DrawnUpTo
    geometry.setDrawRange(0, upTo[away < 150 * sharp ? 2 : away < 420 * sharp ? 1 : 0])
  }
}
