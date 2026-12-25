import { statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { coast } from '../coast'
import { SCALE } from '../monteagudo'
import { PLACE } from '../monteagudoModel'
import { FILES, rays } from './christ'
import { christGate } from './christDoor'
import { CHRIST_VIEW } from './christPlan'
import { toCity, toOwn } from './lookout'
import { swoop, Vantage } from './vantage'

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

describe('the drift one arrives with', () => {
  it('is let go of little by little: nobody is stopped short, nor sent back', () => {
    const paces = Array.from({ length: 90 }, (_, i) => (coast(26, (i + 1) / 60) - coast(26, i / 60)) * 60)
    expect(paces[0]).toBeCloseTo(26, 0)
    expect(paces.at(-1)).toBe(0)
    paces.slice(1).forEach((pace, i) => { expect(pace).toBeLessThanOrEqual(paces[i]! + 1e-9); expect(paces[i]! - pace).toBeLessThan(1) })
  })
})

describe('the way back', () => {
  it('is one flight: it never stops where the city takes it over', () => {
    const start = [-240, 128, 330] as const, [gx, gy, gz] = christGate({ x: start[0], y: start[1], z: start[2] })!.at, afar = { foot: { x: PLACE.x, y: 0, z: PLACE.z }, scale: SCALE }
    const him = new Vantage(CHRIST_VIEW, false).sight(0.46), eye = toOwn(afar, { x: gx, y: gy, z: gz }), gate = { eye, at: him.at }
    // As `BACK`, `HANDS` and `MOST` in lookout.ts, and `rise` in createCity.ts.
    const spots: number[][] = [], carried = [0, 0, 0], climb = 3
    let clock = 0
    for (; clock < 3 * 0.96; clock += 1 / 60) { const p = toCity(afar, swoop(gate, him, 1 - clock / 3).eye); spots.push([p.x, p.y, p.z]) }
    const [a, b] = [spots.at(-2)!, spots.at(-1)!], fast = Math.hypot(...b.map((v, i) => (v - a[i]!) * 60))
    b.forEach((v, i) => { carried[i] = (v - a[i]!) * 60 * Math.min(1, 240 / fast) })
    for (let up = 1 / 60; up < climb; up += 1 / 60) { const t = up / climb, ease = t * t * (3 - 2 * t); spots.push(b.map((v, i) => { const from = v + carried[i]! * coast(1, up); return from + (start[i]! - from) * ease })) }
    const paces = spots.slice(1).map((p, i) => Math.hypot(...p.map((v, k) => v - spots[i]![k]!)) * 60), taken = Math.round(3 * 0.96 * 60)
    expect(Math.min(...paces.slice(taken - 20, taken + 40))).toBeGreaterThan(25)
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
