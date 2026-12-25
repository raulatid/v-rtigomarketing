import { statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FILES, rays } from './christ'
import { toCity, toOwn } from './lookout'

describe('a lookout', () => {
  const afar = { foot: { x: 2100, y: 0, z: -3400 }, scale: 2.2 }

  it('goes from the city to the size a thing has, and back to the same place', () => {
    const eye = { x: 120, y: 260, z: 40 }, own = toOwn(afar, eye), back = toCity(afar, own)
    for (const k of ['x', 'y', 'z'] as const) expect(back[k]).toBeCloseTo(eye[k], 9)
    expect(Math.hypot(own.x - afar.foot.x, own.y, own.z - afar.foot.z) * afar.scale).toBeCloseTo(Math.hypot(eye.x - afar.foot.x, eye.y, eye.z - afar.foot.z), 9)
  })

  it('sees each point of it in the same place of the picture from the one as from the other', () => {
    const eye = { x: 900, y: 420, z: -1200 }, point = { x: 2104, y: 131, z: -3398 }, big = toCity(afar, point), own = toOwn(afar, eye)
    const way = (a: typeof eye, b: typeof eye): number[] => { const d = [b.x - a.x, b.y - a.y, b.z - a.z], l = Math.hypot(...d); return d.map((v) => v / l) }
    way(eye, big).forEach((v, k) => expect(v).toBeCloseTo(way(own, point)[k]!, 9))
  })
})

describe('the iron round the head of the Christ', () => {
  const at = rays().getAttribute('position').array as Float32Array, points = Array.from({ length: at.length / 3 }, (_, i) => [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!] as const)

  it('is the same to each side, and as wide and as tall as on the photographs', () => {
    const across = points.map(([x]) => x), up = points.map(([, y]) => y)
    expect(Math.max(...across)).toBeCloseTo(-Math.min(...across), 1)
    expect(Math.max(...across)).toBeGreaterThan(1.05)
    expect(Math.max(...across)).toBeLessThan(1.2)
    // Over his crown, the blade and then the rod.
    expect(Math.max(...up)).toBeGreaterThan(12.9)
    expect(Math.max(...up)).toBeLessThan(13.4)
  })

  it('leans back, out of his face', () => { expect(Math.max(...points.map(([, , z]) => z))).toBeLessThan(0.1) })
})

it('asks for each of his files by the bytes it has', () => {
  for (const size of [FILES.large, FILES.small]) for (const [name, bytes] of Object.values(size)) expect([name, bytes]).toEqual([name, statSync(`public/city/${name}`).size])
})
