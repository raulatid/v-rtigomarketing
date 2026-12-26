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
  expect(copy.geometry.index).toBe(stone.geometry.index)
  const last = copy.geometry
  expect(copy.geometry).toBe(last)
  let kept = true
  last.addEventListener('dispose', () => { kept = last.index !== null })
  stone.geometry = new THREE.BoxGeometry(4, 4, 4, 2, 2, 2)
  expect(copy.geometry.index).toBe(stone.geometry.index)
  // What is thrown away is only the list of what to draw: the corners are the city's.
  expect(kept).toBe(false)
  expect(stone.geometry.index).not.toBeNull()
})

it('draws of what is as wide as the city only what stands there, and what has not come by itself', () => {
  const material = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }' })
  const city = new THREE.Scene(), whole = new THREE.Mesh(new THREE.BoxGeometry(900, 4, 900), material), came = [false, false]
  whole.geometry.computeBoundingBox()
  const at = (x: number, from: number, to: number, whose: number): number[] => [x, 0, 0, x + 4, 4, 4, from, to, whose * 2, -1]
  Object.assign(whole.userData, { blocks: new Float32Array([...at(-400, 0, 6, 1), ...at(0, 6, 18, 0), ...at(400, 18, 36, 1)]), came })
  city.add(whole)
  const copy = buildMaquette(city, { monumentFar: material } as unknown as Materials, { at: [0, 0], far: [0, 1], half: [10, 10] })!.group.children[0] as THREE.Mesh
  const drawn = (): number[][] => copy.geometry.groups.map(({ start, count }) => [start, count])
  expect(drawn()).toEqual([[6, 12]])
  copy.geometry.setDrawRange(0, 3)
  expect(copy.geometry.drawRange).toEqual({ start: 6, count: 3 })
  came[0] = true
  expect(drawn()).toEqual([])
})
