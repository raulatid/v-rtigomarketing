import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { GREAT_TREE } from '../season'
import { type CityIndex, MAP_MIN, MAP_SIZE, WALL_FIELDS } from '../format'
import { standLandmarks } from '../landmarks/footings'
import { carveLandmarks } from '../landmarks/index'
import { type Asked, CEILING, CRUISE, Flight, Roofs, ROUND, STOPS, TALL, TOP, Tour } from './flightPlan'
import { CRAFT, PAD, PARKED } from './heliPad'

/** A city of flats: a house every sixty metres, some of them high, and none by the platform. */
const walls = (() => { const all: number[] = []; for (let x = -1200; x < 1200; x += 60) for (let z = -1200; z < 1200; z += 60) { if (Math.hypot(x - PAD.x, z - PAD.z) < 60) continue; const one = new Array<number>(WALL_FIELDS).fill(0); one.splice(0, 4, x, z, x + 18, z); one[7] = 4 + (Math.abs(x * 7 + z * 13) / 60) % 12; all.push(...one) } return new Float32Array(all) })()
const roofs = new Roofs(walls), alone: Asked = { aside: 0, pace: 0, lift: 0, alone: true }
const fly = (flight: Flight, seconds: number, asked: (t: number) => Asked, seen: (t: number) => void = () => {}): void => { for (let t = 0; t < seconds; t += 1 / 30) { flight.step(1 / 30, asked(t)); seen(t) } }

describe('the roofs', () => {
  it('are as high as the highest within reach', () => {
    const some = new Roofs(new Float32Array(0), [[115, 115, 14, 40]])
    expect(some.over(115, 115, 5)).toBe(40)
    expect(some.over(160, 115, 10)).toBe(0)
    expect(some.over(160, 115, 45)).toBe(40)
  })
})
describe('what is built by hand', () => {
  it('is all under the least it flies at', () => {
    const index = JSON.parse(gunzipSync(fs.readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex, flight = new Flight(new Roofs(new Float32Array(0))), low: string[] = []
    standLandmarks(index, new Uint8Array(MAP_SIZE * MAP_SIZE))
    for (const { name, stone: { position } } of carveLandmarks(index, () => 0)) for (let i = 0; i < position.length; i += 3) {
      const [x, y, z] = [position[i]!, position[i + 1]!, position[i + 2]!]
      if (y > 20 && Math.hypot(x - PAD.x, z - PAD.z) > 27 && y > flight.least(x, z) - CRAFT.stands) low.push(`${name} ${x.toFixed(0)} ${y.toFixed(0)} ${z.toFixed(0)}`)
    }
    expect(low.slice(0, 5)).toEqual([])
  })
})
describe('the helicopter', () => {
  it('goes up from the platform by itself, round the city, and comes down on it again', () => {
    const flight = new Flight(roofs), marks = [[0, 0], [GREAT_TREE.x, GREAT_TREE.z], [912, -788]].map(([x, z]) => ({ x: x!, z: z!, near: Infinity }))
    let landed = -1, least = Infinity, most = 0, tilted = 0
    fly(flight, 420, () => alone, (t) => {
      if (flight.down && t > 30 && landed < 0) landed = t
      if (landed >= 0) return
      if (Math.hypot(flight.x - PAD.x, flight.z - PAD.z) > 30) least = Math.min(least, flight.y - CRAFT.stands - roofs.over(flight.x, flight.z, CRAFT.rotor))
      most = Math.max(most, flight.y)
      tilted = Math.max(tilted, Math.abs(flight.roll))
      for (const mark of marks) mark.near = Math.min(mark.near, Math.hypot(flight.x - mark.x, flight.z - mark.z))
    })
    expect(landed).toBeGreaterThan(120)
    expect(landed).toBeLessThan(400)
    expect(least).toBeGreaterThan(4)
    expect(most).toBeLessThan(CEILING)
    for (const { near } of marks) { expect(near).toBeGreaterThan(40); expect(near).toBeLessThan(170) }
  })
  it('never goes through a roof nor out of the map, however it is flown', () => {
    for (const seed of [1, 2, 3, 4]) {
      const flight = new Flight(roofs)
      // The extremes of the whole flight, looked at once: an `expect` for each picture was most of the test.
      let least = Infinity, high = -Infinity, near = Infinity, far = -Infinity
      fly(flight, 240, (t) => ({ aside: Math.sin(t * 0.13 * seed + seed), pace: 0.65 + 0.35 * Math.sin(t * 0.05 + seed), lift: t < 6 ? 1 : Math.sin(t * 0.09 * seed) - 0.5, alone: false }), () => {
        if (Math.hypot(flight.x - PAD.x, flight.z - PAD.z) > 30) least = Math.min(least, flight.y - CRAFT.stands - roofs.over(flight.x, flight.z, CRAFT.rotor))
        high = Math.max(high, flight.y)
        near = Math.min(near, flight.x - MAP_MIN.x, flight.z - MAP_MIN.z)
        far = Math.max(far, flight.x - MAP_MIN.x, flight.z - MAP_MIN.z)
      })
      expect(high).toBeLessThan(CEILING + 3)
      expect(near).toBeGreaterThan(40)
      expect(far).toBeLessThan(MAP_SIZE - 40)
      expect(least).toBeGreaterThan(0)
    }
  })
  it('straight at a tower goes over it or waits before it', () => {
    const [x, z, r, high] = TALL[0]!, flight = new Flight(roofs)
    flight.hang(x + 260, z, 50, Math.PI)
    fly(flight, 40, () => ({ aside: 0, pace: 1, lift: 0, alone: false }), () => { if (Math.hypot(flight.x - x, flight.z - z) < r) expect(flight.y - CRAFT.stands).toBeGreaterThan(high) })
  })
  it('turned loose far from its round goes back to it', () => {
    const flight = new Flight(roofs)
    flight.hang(-700, 500, 120, 0)
    fly(flight, 60, () => alone)
    const { tour } = flight, here = tour.at(flight.s!)
    expect(Math.hypot(here.x - flight.x, here.z - flight.z)).toBeLessThan(60)
  })
  it('goes to where the city was pressed, and round it', () => {
    const flight = new Flight(roofs)
    flight.hang(400, 400, 90, 0)
    flight.goal = { x: -400, z: -300 }
    fly(flight, 75, () => ({ aside: 0, pace: CRUISE, lift: 0, alone: false }))
    let near = Infinity, far = 0
    fly(flight, 40, () => ({ aside: 0, pace: CRUISE, lift: 0, alone: false }), () => { const d = Math.hypot(flight.x + 400, flight.z + 300); near = Math.min(near, d); far = Math.max(far, d) })
    expect(near).toBeGreaterThan(25)
    expect(far).toBeLessThan(260)
  })
  it('stands still on the platform until it is lifted, and turns to the right when it is asked to', () => {
    const flight = new Flight(roofs), idle: Asked = { aside: 0, pace: 0, lift: 0, alone: false }
    fly(flight, 5, () => idle)
    expect(flight.down).toBe(true)
    expect(flight.heading).toBe(PARKED)
    fly(flight, 6, () => ({ ...idle, lift: 1 }))
    expect(flight.y).toBeGreaterThan(PAD.y + 15)
    const { heading } = flight
    fly(flight, 1, () => ({ ...idle, aside: 1 }))
    expect(flight.heading - heading).toBeGreaterThan(0.1)
    expect(TOP).toBeGreaterThan(30)
  })
  it('has every stop and every turn of its round over the roofs and in the map', () => {
    for (const { x, z, y } of [...STOPS, ...ROUND]) { expect(y - CRAFT.stands).toBeGreaterThan(roofs.over(x, z, CRAFT.rotor)); expect(Math.abs(x)).toBeLessThan(1200) }
    expect(new Tour().length).toBeGreaterThan(4000)
  })
})
