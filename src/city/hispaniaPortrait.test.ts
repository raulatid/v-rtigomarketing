import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Extra, ExtraHost } from './extra'
import { buildCompany } from './hispaniaPortrait'
import { spot } from './landmarks/hispaniaPlan'

const plain = new THREE.MeshBasicMaterial()
function tenth(over: Partial<ExtraHost> = {}): Extra {
  const work = buildCompany({ festive: true, still: false, small: false, shared: {}, materials: { prop: plain, bulb: plain }, ...over } as unknown as ExtraHost)
  for (;;) { const step = work.next(); if (step.done) return step.value }
}
const at = (v: number, y: number): THREE.Vector3 => { const [x, z] = spot([4.36, v]); return new THREE.Vector3(x, y, z) }
const beside = at(23.5, 32.5), below = at(23.5, 24), street = at(70, 2)
const company = ({ object }: Extra): THREE.Group => object.getObjectByName('company') as THREE.Group
const mesh = ({ object }: Extra): THREE.BufferGeometry => (object.children[0] as THREE.Mesh).geometry
/** A second and a half at the same spot, with time for what was asked for to arrive. */
const stay = async (one: Extra, eye: THREE.Vector3): Promise<void> => { for (let k = 0; k < 15; k += 1) { one.update!(k * 0.1, 0.1, eye); for (let i = 0; i < 6; i += 1) await Promise.resolve() } }

describe('the lady of the tenth floor and her company, from near', () => {
  let arrives = true
  beforeEach(() => {
    arrives = true
    vi.stubGlobal('Image', class { src = ''; decode = async () => { if (!arrives) throw new Error('no network') } })
    vi.stubGlobal('document', { createElement: () => ({ paused: true, readyState: 0, currentTime: 0, setAttribute: () => {}, pause: () => {}, play: async () => { throw new Error('NotAllowedError') } }) })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('takes the place of the plain ones, and gives it back', async () => {
    const one = tenth()
    await stay(one, street)
    expect([company(one).visible, mesh(one).drawRange.start]).toEqual([false, 0])
    await stay(one, beside)
    const { start, count } = mesh(one).drawRange
    expect(company(one).visible).toBe(true)
    expect(start).toBeGreaterThan(0)
    expect(start % 3).toBe(0)
    expect(count === Infinity || start + count <= mesh(one).getAttribute('position').count).toBe(true)
    await stay(one, street)
    expect([company(one).visible, mesh(one).drawRange.start]).toEqual([false, 0])
  })
  it('leaves the plain ones if theirs never arrives', async () => {
    arrives = false
    const one = tenth()
    await stay(one, beside)
    expect([company(one).visible, mesh(one).drawRange.start]).toEqual([false, 0])
  })
  it('darkens the snow only where there is snow to be seen', async () => {
    for (const [festive, eye, seen] of [[true, beside, true], [false, beside, false], [true, below, false]] as const) {
      const one = tenth({ festive })
      await stay(one, eye)
      expect(company(one).children.map(({ visible }) => visible)).toEqual([seen, true])
    }
  })
  it('is measured before it is sent ahead', () => {
    for (const child of company(tenth()).children) expect((child as THREE.Mesh).geometry.boundingSphere!.radius).toBeGreaterThan(0.5)
  })
})
