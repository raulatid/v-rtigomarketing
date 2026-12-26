import { describe, expect, it } from 'vitest'
import * as acts from './theatreActShader'
import { area, Form, rounded, section } from './theatreForm'
import { CURTAIN_FRAGMENT } from './theatreShader'

/** Six times the volume a closed solid holds: negative or short, and one of its faces looks the wrong way or is missing. */
function volume(form: Form): number {
  const { index, attributes } = form.fill(), p = attributes.position!
  let sum = 0
  for (let i = 0; i < index!.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => { const v = index!.getX(i + k); return [p.getX(v), p.getY(v), p.getZ(v)] as const }) as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]]
    sum += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])
  }
  return sum / 6
}

describe('the solids of the show', () => {
  it('are closed and look outwards, holes included', () => {
    const plate = new Form(), hole = rounded(1, 1, 0.2).reverse()
    plate.solid([rounded(3, 2, 0.3), hole], section(0.5, 0.02, 0.02), [0, 0, 0], true)
    const whole = (area(rounded(3, 2, 0.3)) + area(hole)) * 0.5
    expect(volume(plate)).toBeGreaterThan(whole * 0.97)
    expect(volume(plate)).toBeLessThan(whole)
  })
  it('keep their round edges inside a strip narrower than they are', () => {
    const strip = new Form()
    strip.solid([[[0, 0], [2, 0], [2, 0.03], [0, 0.03]]], section(0.1, 0.05), [0, 0, 0], true)
    expect(volume(strip)).toBeGreaterThan(0.0045)
    expect(volume(strip)).toBeLessThanOrEqual(0.00601)
  })
})

describe('what the boards see of the stage', () => {
  it('is drawn with the shaders of the stage itself', () => {
    const seen = Object.entries({ ...acts, CURTAIN_FRAGMENT }).filter(([name, code]) => name.endsWith('_FRAGMENT') && typeof code === 'string' && /uBelow\b/.test(code) && name !== 'LACQUER_FRAGMENT')
    expect(seen.length).toBeGreaterThan(4)
    for (const [name, code] of seen) {
      // One constant that depends on where it is drawn, and there would be two of each again.
      expect(code, name).not.toMatch(/#if.*TONE_MAPPING/)
      expect(code, name).toMatch(/if \(uBelow < 0\.5\) \{[\s\S]*#include <colorspace_fragment>/)
    }
  })
})
