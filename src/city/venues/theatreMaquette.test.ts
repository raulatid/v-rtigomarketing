import * as THREE from 'three'
import { expect, it } from 'vitest'
import type { Materials } from '../materials'
import { buildMaquette } from './theatreMaquette'

it('draws the landmark that stands in the city, also after it is given all its detail', () => {
  const material = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }' })
  const city = new THREE.Scene(), stone = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), material)
  stone.geometry.computeBoundingBox()
  city.add(stone)
  const maquette = buildMaquette(city, { monumentFar: material } as unknown as Materials, { at: [0, 0], far: [0, 1], half: [10, 10] })!
  const copy = maquette.group.children[0] as THREE.Mesh
  expect(copy.geometry).toBe(stone.geometry)
  stone.geometry = new THREE.BoxGeometry(4, 4, 4, 2, 2, 2)
  expect(copy.geometry).toBe(stone.geometry)
})
