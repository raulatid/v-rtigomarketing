import { describe, expect, it } from 'vitest'
import { groundAt, PLACE } from '../monteagudoModel'
import { CHRIST_VIEW, fromHim, HEIGHTS, metresAt } from './christPlan'
import { Vantage } from './vantage'

const { first, heights, sight } = CHRIST_VIEW
/** Every stand there is, more or less. */
const stands = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].flatMap((near) => Array.from({ length: 24 }, (_, k) => (k / 12) * Math.PI - Math.PI).flatMap((yaw) => heights(near, yaw).map((pitch) => ({ near, yaw, pitch }))))
/** Where a point of him is in the picture, -1 to 1 both ways. */
const seen = (p: { x: number; y: number; z: number }, stand: { yaw: number; pitch: number; near: number }, aspect: number, fov: number): [number, number] => {
  const { eye, at } = sight(stand, aspect), f = [at.x - eye.x, at.y - eye.y, at.z - eye.z] as const, l = Math.hypot(...f), [fx, fy, fz] = [f[0] / l, f[1] / l, f[2] / l], flat = Math.hypot(fx, fz)
  const rx = -fz / flat, rz = fx / flat, ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy
  const d = [p.x - eye.x, p.y - eye.y, p.z - eye.z] as const, deep = d[0] * fx + d[1] * fy + d[2] * fz, tall = Math.tan((fov * Math.PI) / 360)
  return [(d[0] * rx + d[2] * rz) / (deep * tall * aspect), (d[0] * ux + d[1] * uy + d[2] * uz) / (deep * tall)]
}

describe('where one stands before the Christ', () => {
  it('has him whole on arriving, on any screen', () => {
    for (const [aspect, fov] of [[1440 / 900, 46], [812 / 375, 46], [390 / 844, 62]] as const) for (const p of [fromHim(-5.4, 134.6, 0.4), fromHim(5.4, 134.6, 0.4), fromHim(0, HEIGHTS.crown + 0.6, 0), fromHim(0, HEIGHTS.top, 0)]) {
      const [x, y] = seen(p, first, aspect, fov)
      expect(Math.abs(x)).toBeLessThan(0.97)
      expect(Math.abs(y)).toBeLessThan(0.97)
    }
  })
  it('leaves the sign of the page over his head on a telephone held on its side', () => {
    // It takes up the first 70 of its 375 points.
    expect(seen(fromHim(0, HEIGHTS.crown + 0.9, -0.5), first, 812 / 375, 46)[1]).toBeLessThan(1 - (2 * 70) / 375)
  })
  it('has his face in the middle from as close as one gets', () => {
    const [x, y] = seen(fromHim(0, HEIGHTS.eyes, 0.7), { yaw: 0, pitch: -0.1, near: 1 }, 1.6, 46)
    expect(Math.abs(x)).toBeLessThan(0.02)
    expect(Math.abs(y)).toBeLessThan(0.25)
  })
  it('never lets one into the ground, his arms or his walls', () => {
    for (const stand of stands) {
      const { eye } = sight(stand, 1.6), x = eye.x - PLACE.x, z = eye.z - PLACE.z, far = Math.hypot(x, z)
      // The towers of the upper ward reach 110 metres, and those of the lower one 82.
      expect(eye.y).toBeGreaterThan(far < 27 ? 112 : 84)
      expect(eye.y).toBeGreaterThan(groundAt(x, z) + 6)
      const own = fromHim(0, 0, 0), dx = eye.x - own.x, dz = eye.z - own.z, side = Math.abs(dx * (fromHim(1, 0, 0).x - own.x) + dz * (fromHim(1, 0, 0).z - own.z)), ahead = Math.abs(dx * (fromHim(0, 0, 1).x - own.x) + dz * (fromHim(0, 0, 1).z - own.z))
      if (side < 6 && ahead < 1.6 && far < 7) expect(eye.y).toBeGreaterThan(135.6)
    }
  })
  it('keeps what it was looking at while one gets closer', () => {
    const one = new Vantage(CHRIST_VIEW, true)
    let last = one.sight(1.6)
    for (let k = 0; k < 40; k += 1) {
      one.zoom(0.95)
      one.step(1 / 60)
      const now = one.sight(1.6)
      expect(Math.abs(now.at.y - last.at.y)).toBeLessThan(1)
      last = now
    }
    expect(metresAt(one.stand.near)).toBeLessThan(12)
  })
})
