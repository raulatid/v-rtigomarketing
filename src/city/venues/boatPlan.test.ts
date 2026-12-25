import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { CityIndex } from '../format'
import { type Asked, BERTH, BLOCKS, Channel, CRUISE, FLOATS, Hull, HULL, offBlock, STOPS, TOP } from './boatPlan'

const { river } = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const channel = new Channel(river[0]!.slice(0, -1)), IDLE: Asked = { aside: 0, pace: CRUISE, steered: false }
/** How far the hull is from the nearest thing it could touch: under zero, in it. */
const room = (hull: Hull): number => {
  let least = Infinity
  for (const arm of [HULL.half - 0.5, 0, -HULL.half + 0.5]) {
    const x = hull.x + Math.cos(hull.heading) * arm, z = hull.z + Math.sin(hull.heading) * arm, { d, here } = channel.find(x, z)
    least = Math.min(least, d + here.north - 0.5, here.south - d - 0.5, ...BLOCKS.map((block) => offBlock(x, z, block).far - 0.5))
  }
  return least
}
const sail = (hull: Hull, seconds: number, asked: (t: number) => Asked, seen: (t: number) => void = () => {}): void => { for (let t = 0; t < seconds; t += 1 / 30) { hull.step(1 / 30, asked(t)); seen(t) } }

describe('the river', () => {
  it('has a channel from the weir to the canes, with room for the boat all along', () => {
    expect(channel.ends[0]).toBeGreaterThan(0)
    expect(channel.ends[1] - channel.ends[0]).toBeGreaterThan(1650)
    for (let s = channel.ends[0]; s < channel.ends[1]; s += 5) {
      const { north, south, way } = channel.at(s)
      expect(north).toBeGreaterThan(12)
      expect(south).toBeGreaterThan(12)
      expect(Math.abs(way)).toBeLessThan(0.7)
    }
  })
  it('knows where a point of the city is along it', () => {
    for (const s of [40, 300, 777, 1500]) for (const d of [-9, 0, 12]) {
      const [x, z] = channel.point(s, d), at = channel.find(x, z)
      expect(Math.abs(at.s - s)).toBeLessThan(0.6)
      expect(Math.abs(at.d - d)).toBeLessThan(0.3)
    }
  })
  it('is closed from bank to bank by the floats', () => {
    for (const [a, b] of FLOATS) {
      const north = channel.find(...a), south = channel.find(...b)
      expect(north.d + north.here.north).toBeLessThan(2.5)
      expect(south.here.south - south.d).toBeLessThan(2.5)
    }
  })
  it('has the berth and the stops in clear water', () => {
    for (const { at: [x, z] } of [{ at: [BERTH.x, BERTH.z] }, ...STOPS]) {
      const hull = new Hull(channel), { s, d } = channel.find(x!, z!)
      hull.moor(s, d, 1)
      expect(room(hull)).toBeGreaterThan(1.2)
      expect(s).toBeGreaterThan(channel.ends[0])
      expect(s).toBeLessThan(channel.ends[1])
    }
  })
})

describe('the boat', () => {
  it('goes up to the weir by itself, turns before the floats, down to the canes, and turns again, without touching a thing', () => {
    const hull = new Hull(channel)
    let least = Infinity, west = Infinity, east = 0, turns = 0, bound = hull.bound, still = 0, longest = 0
    sail(hull, 900, () => IDLE, () => {
      least = Math.min(least, room(hull))
      west = Math.min(west, hull.s)
      east = Math.max(east, hull.s)
      if (hull.bound !== bound) { turns += 1; bound = hull.bound }
      still = Math.abs(hull.speed) < 0.3 ? still + 1 / 30 : 0
      longest = Math.max(longest, still)
    })
    expect(least).toBeGreaterThan(0.9)
    expect(west - channel.ends[0]).toBeLessThan(4)
    expect(channel.ends[1] - east).toBeLessThan(4)
    expect(west).toBeGreaterThan(channel.ends[0] - 0.6)
    expect(east).toBeLessThan(channel.ends[1] + 0.6)
    expect(turns).toBeGreaterThanOrEqual(2)
    expect(longest).toBeLessThan(6)
  })
  it('goes by either arch of the old bridge, whichever is nearer', () => {
    for (const lane of [-14, -6, 3, 12]) {
      const hull = new Hull(channel), { s } = channel.find(-215, 190)
      hull.moor(s, lane, -1)
      let least = Infinity
      sail(hull, 16, () => IDLE, () => { least = Math.min(least, room(hull)) })
      expect(hull.x).toBeLessThan(-280)
      expect(least).toBeGreaterThan(0.6)
    }
  })
  it('goes through nothing, however it is driven', () => {
    let seed = 7
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let k = 0; k < 14; k += 1) {
      const hull = new Hull(channel), [x, z] = k < BLOCKS.length ? BLOCKS[k]! : [0, 250], { s, d } = channel.find(x - 26, z)
      hull.moor(Math.max(channel.ends[0] + 6, s), Math.max(-10, Math.min(10, d)), k % 2 ? 1 : -1)
      let asked: Asked = { aside: 0, pace: 1, steered: true }, until = 0, least = Infinity
      sail(hull, 90, (t) => { if (t > until) { until = t + 0.4 + random() * 3; asked = { aside: random() < 0.3 ? 0 : random() * 2 - 1, pace: random() < 0.12 ? -0.3 : 1, steered: true } } return asked }, () => { least = Math.min(least, room(hull)) })
      expect(least).toBeGreaterThan(-0.15)
      expect(hull.s).toBeGreaterThan(channel.ends[0] - 1)
      expect(hull.s).toBeLessThan(channel.ends[1] + 1)
    }
  })
  it('turns to the right when it is asked to, and faster the more it is hurried', () => {
    const hull = new Hull(channel)
    hull.moor(500, 0, 1)
    const before = hull.heading
    sail(hull, 1, () => ({ aside: 1, pace: CRUISE, steered: true }))
    expect(hull.heading).toBeGreaterThan(before + 0.2)
    const fast = new Hull(channel)
    fast.moor(500, 0, 1)
    sail(fast, 9, () => ({ ...IDLE, pace: 1 }))
    expect(fast.speed).toBeGreaterThan(TOP * 0.95)
    sail(fast, 5, () => ({ ...IDLE, pace: 0 }))
    expect(Math.abs(fast.speed)).toBeLessThan(0.1)
  })
  it('before the floats, whoever goes on pushing is turned round; and whoever steers turns by themselves', () => {
    const hull = new Hull(channel)
    hull.moor(channel.ends[1] - 30, 0, 1)
    sail(hull, 24, () => ({ aside: 0, pace: 1, steered: true }))
    expect(hull.bound).toBe(-1)
    expect(hull.speed).toBeGreaterThan(1)
    hull.moor(channel.ends[0] + 1, 0, -1)
    sail(hull, 4.5, () => ({ aside: 1, pace: 0.2, steered: true }))
    expect(Math.cos(hull.heading)).toBeGreaterThan(0)
  })
  it('hardly leans', () => {
    const hull = new Hull(channel)
    hull.moor(600, 0, 1)
    let most = 0
    sail(hull, 20, (t) => ({ aside: Math.sin(t) > 0 ? 1 : -1, pace: 1, steered: true }), () => { most = Math.max(most, Math.abs(hull.roll), Math.abs(hull.pitch)) })
    expect(most).toBeLessThan(0.16)
  })
})
