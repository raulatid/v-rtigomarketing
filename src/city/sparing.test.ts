import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { Sparing } from './sparing'

const dress = (): THREE.Material => new THREE.ShaderMaterial(), piece = (): THREE.Mesh => new THREE.Mesh(new THREE.BufferGeometry())

describe('the shaders the city does not wait for', () => {
  it('opens with the others, and changes to them once they are written', () => {
    const sparing = new Sparing(), [short, long] = [dress(), dress()], [one, two] = [piece(), piece()]
    sparing.begin(one, short, long)
    sparing.begin(two, short, long)
    expect([one.material, two.material]).toEqual([long, long])
    expect(sparing.kinds.map(({ own }) => own)).toEqual([short])
    sparing.end()
    expect(one.material).toBe(short)
    expect(two.material).toBe(short)
    expect(sparing.kinds).toEqual([])
  })
  it('leaves alone what a visit has dressed meanwhile', () => {
    const sparing = new Sparing(), [short, long, house] = [dress(), dress(), dress()], one = piece()
    sparing.begin(one, short, long)
    one.material = house
    sparing.end()
    expect(one.material).toBe(house)
  })
  it('has nothing to wait for if both are the same, or if they are there already', () => {
    const sparing = new Sparing(), [short, long] = [dress(), dress()], one = piece()
    sparing.begin(one, short, short)
    expect(sparing.kinds).toEqual([])
    sparing.end()
    sparing.begin(one, short, long)
    expect(one.material).toBe(short)
  })
})
