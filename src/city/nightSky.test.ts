import { describe, expect, it, vi } from 'vitest'
import { createShared } from './materials'
import { dusky, NIGHT, NIGHT_AIR, NIGHT_SKY } from './nightSky'

vi.mock('./folk', () => ({ paintFolk: () => null }))

describe('what the sky gives at night', () => {
  it('is what the city begins with', () => {
    const { uSkyLight, uFogNear, uFogFar, uFogDensity } = createShared()
    expect(uSkyLight.value.toArray()).toEqual([...NIGHT])
    expect([uFogNear.value.toArray(), uFogFar.value.toArray(), uFogDensity.value]).toEqual([[...NIGHT_AIR.near], [...NIGHT_AIR.far], NIGHT_AIR.density])
    expect(NIGHT_SKY).toContain(`vec3(${NIGHT.join(', ')})`)
  })
  it('gives a shader a colour of its own sky, already darker', () => {
    expect(dusky(0, 0, 0)).toBe('vec3(0.0000, 0.0000, 0.0000)')
    const [r, , b] = /vec3\(([\d.]+), ([\d.]+), ([\d.]+)\)/.exec(dusky(0.1, 0.2, 0.3))!.slice(1).map(Number) as [number, number, number]
    expect(b / r).toBeCloseTo(3, 1)
    expect(r).toBeLessThan(0.1)
  })
})
