import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { CaseChart } from '../../content/types'
import { MONUMENT_FRAGMENT } from '../glsl'
import type { Stone } from '../landmarks/mason'
import { stand, type Stones } from '../landmarks/raise'
import { CHART, sculpt } from './arenaChart'
import { houseFragment } from './arenaLight'
import { atShare, readFigure, tintOf } from './arenaStage'

describe('the bullring by night', () => {
  it('takes the city\'s own shader and puts out its light', () => {
    // Written over the city's: if that one changes its last line, the house would stay lit and nobody would be told.
    expect(houseFragment()).toContain('float lit = house(fromMiddle);')
    expect(houseFragment().length).toBeGreaterThan(MONUMENT_FRAGMENT.length + 800)
  })

  it('keeps on what the visit dresses it in, though the city changes its landmarks as one comes near', () => {
    const none = { index: new Uint32Array(), upTo: [0, 0, 0, 0] }, dress = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { uHeight: { value: 900 } } })
    const stones = { monument: dress(), monumentFar: dress(), lace: dress(), laceFar: dress(), beside: { ready: true } } as unknown as Stones
    const stone = { position: new Float32Array(9), face: new Float32Array(12), paint: new Uint8Array(12), wash: new Uint8Array(12), ...none } as unknown as Stone
    const mesh = stand(stone, stones, [none, none] as unknown as Parameters<typeof stand>[2]), camera = new THREE.PerspectiveCamera(), drawn = (): THREE.Material => { mesh.onBeforeRender(...([null, null, camera] as unknown as Parameters<typeof mesh.onBeforeRender>)); return mesh.material as THREE.Material }
    expect(drawn()).toBe(stones.monument)
    camera.position.set(0, 0, 900)
    camera.updateMatrixWorld()
    expect(drawn()).toBe(stones.monumentFar)
    const house = dress()
    mesh.material = house
    expect(drawn()).toBe(house)
  })

  it('counts up to exactly what was written', () => {
    for (const whole of ['+38%', '412 kws', '2,1M', '96/100', '9 nuevos', '\u221227%', '1.250.000', '12.400 €', 'x3', '0,85 s']) {
      const count = readFigure(whole)!
      expect(atShare(count, 1) + count.after).toBe(whole)
    }
    expect(atShare(readFigure('2,1M')!, 0.5)).toBe('1,1')
    expect(atShare(readFigure('12.400 €')!, 0.5)).toBe('6.200')
    expect(readFigure('Sin datos')).toBeNull()
  })

  const chart = (type: CaseChart['type'], values: number[], labels?: string[]): CaseChart => ({ type, title: 'Prueba', values, ...(labels ? { labels } : {}) })
  it('makes a sculpture of any chart, inside its plinth', () => {
    const odd = [chart('line', [5]), chart('line', [3, 3, 3]), chart('area', [1, 9]), chart('bars', [0, 0]), chart('bars', Array.from({ length: 24 }, (_, i) => i)), chart('donut', [1]), chart('donut', [46, 27, 17, 10], ['a', 'b', 'c', 'd'])]
    for (const one of odd) {
      const { geometry } = sculpt(one), at = geometry.getAttribute('position')
      expect(at.count).toBeGreaterThan(0)
      for (let i = 0; i < at.count; i += 1) {
        expect(Number.isFinite(at.getX(i) + at.getY(i) + at.getZ(i))).toBe(true)
        expect(Math.abs(at.getX(i))).toBeLessThan(CHART.w / 2 + 0.1)
        expect(at.getY(i)).toBeGreaterThan(-0.05)
        expect(at.getY(i)).toBeLessThan(CHART.h + 0.1)
      }
    }
  })

  it('measures bars from nought', () => {
    const { geometry, marks } = sculpt(chart('bars', [50, 100], ['uno', 'dos'])), at = geometry.getAttribute('position')
    const top = (side: number): number => Math.max(...Array.from({ length: at.count }, (_, i) => (Math.sign(at.getX(i)) === side ? at.getY(i) : 0)))
    expect(top(-1) / top(1)).toBeCloseTo(0.5, 5)
    expect(marks.map((mark) => mark.value)).toEqual(['50', '100'])
  })

  it('gives white light to a brand with no colour', () => {
    expect(tintOf('#000000').getHexString()).toBe('ffffff')
    expect(Math.max(...tintOf('#123456').toArray())).toBeCloseTo(1)
  })
})
