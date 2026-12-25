/** Cars, always the ones around whoever is looking, and those parked along the kerbs; and those on foot, once somebody goes down to the street. */
import * as THREE from 'three'
import type { Pedestrians } from './crowds'
import { jointKey, jointsOf, startsOf } from './joints'
import { yardCars } from './landmarks/dials'
import type { Materials } from './materials'
import { Places, Sight } from './nearField'
import { along, isRoad, type Path, type Spot, type Terrain } from './paths'
import { seeded } from './shape'
import { isAvenue, signalAt } from './signals'
import type { Made } from './turns'
import { aBus, anyVehicle, Fleet, halfLength, halfWidth, OMNIBUS, type Stance, type Vehicle } from './vehicles'

interface Driver extends Stance { path: Path; lane: number; s: number; way: 1 | -1; what: Vehicle; half: number; stuck: number; halt: number }
/** What the traffic needs of the town besides its streets: x, z, along x, along z, width; and x, z, arm x, arm z, sort. */
interface Town { crossings: Float32Array; lamps: Float32Array }

export type Life = Made<typeof buildLife>
export function* buildLife(paths: Path[], terrain: Terrain, materials: Materials, small: boolean, town?: Town) {
  const group = new THREE.Group()
  const random = seeded(1711)
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
  const CARS = small ? 22 : 38, CAR_REACH = 260
  let many = CARS

  const fleet = yield* Fleet.of(materials, small, town?.lamps)
  group.add(fleet.group)
  yield

  const spot: Spot = { x: 0, z: 0, dx: 1, dz: 0 }
  const roads = paths.filter((p) => isRoad(p) && p.kind < 11 && p.length > 14)
  const roadStarts = startsOf(roads, 24)
  yield

  // Junctions: which roads touch each point.
  const joints = jointsOf(roads)
  yield

  // Parked in line along the kerbs of the residential streets, clear of corners and zebras.
  const crossings = town ? new Places(town.crossings, 5) : null
  const openRoad = (x: number, z: number, dx: number, dz: number, half: number): boolean => {
    let open = true
    crossings?.around(x, z, 0, 14, (o) => {
      const c = crossings.data, rx = x - c[o]!, rz = z - c[o + 1]!
      if (Math.abs(rx * c[o + 2]! + rz * c[o + 3]!) < half + 3.4 && Math.abs(rx * c[o + 3]! - rz * c[o + 2]!) < c[o + 4]! / 20 + 1.6) open = false
    })
    for (const [x0, z0, r] of corners.get(`${Math.floor(x / 24)},${Math.floor(z / 24)}`) ?? []) if (Math.abs((x - x0!) * dx + (z - z0!) * dz) < r! + half && Math.hypot(x - x0!, z - z0!) < 14) open = false
    return open
  }
  const corners = new Map<string, number[][]>()
  for (const [key, joint] of joints) {
    yield
    if (joint.length < 3 && new Set(joint.map((j) => j.path)).size < 2) continue
    const [x, z] = key.split(',').map(Number) as [number, number], r = Math.max(...joint.map((j) => j.path.width)) / 2 + 2.2
    for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) {
      const cell = `${Math.floor(x / 24) + i},${Math.floor(z / 24) + j}`, list = corners.get(cell)
      if (list) list.push([x, z, r])
      else corners.set(cell, [[x, z, r]])
    }
  }
  const standing: Vehicle[] = [], parkedList: number[] = []
  /** Narrow streets with a line of cars on their right: whoever drives keeps to what is left of them. */
  const lined = new Set<Path>()
  for (const path of roads) {
    yield
    if (path.kind < 7 || path.kind > 10 || path.width < 5 || path.length < 25) continue
    // Whole stretches full, with a gap now and then.
    for (let s = 7 + random() * 3; s < path.length - 7;) {
      const what = anyVehicle(random, false), half = halfLength(what.model), at = s + half
      s = at + half + 0.55 + random() * 0.7 + (random() < 0.24 ? 5 : 0)
      if (at + half > path.length - 7) break
      along(path, at, spot)
      const off = path.width / 2 - halfWidth(what.model) - 0.12 - random() * 0.12, x = spot.x - spot.dz * off, z = spot.z + spot.dx * off
      if (!terrain.fits(x, z, 1.1) || !terrain.fits(x + spot.dx * 2, z + spot.dz * 2, 0.5) || terrain.reach(spot.x, spot.z, spot.dz, -spot.dx, 5) < 2.6 || !openRoad(x, z, spot.dx, spot.dz, half)) continue
      const wrong = path.way === 0 && random() < 0.2, yaw = Math.atan2(spot.dx, spot.dz) + (path.way === -1 || wrong ? Math.PI : 0) + (random() - 0.5) * 0.035
      parkedList.push(x, z, yaw, standing.length)
      standing.push(what)
      if (path.width < 6) lined.add(path)
    }
  }
  for (const [x, z, yaw] of yardCars(small)) { parkedList.push(x, z, yaw, standing.length); standing.push(anyVehicle(random, false)) }
  const parkedPlaces = new Places(new Float32Array(parkedList), 4)
  for (let i = 0; i < parkedList.length; i += 4) {
    if (i % 64 === 0) yield
    const yaw = parkedList[i + 2]!, half = halfLength(standing[parkedList[i + 3]!]!.model)
    for (let d = 0.4 - half; d < half; d += 0.8) terrain.block(parkedList[i]! + Math.sin(yaw) * d, parkedList[i + 1]! + Math.cos(yaw) * d)
  }

  let people: Pedestrians | null = null

  const drivers: Driver[] = []
  const candidates: number[] = []
  let chosenFrom = Infinity, chosenX = Infinity, chosenZ = Infinity
  /** Where they may start from here. Found again only when the eye has gone some way. */
  const choose = (eye: THREE.Vector3, from: number): boolean => {
    if (from !== chosenFrom || Math.hypot(eye.x - chosenX, eye.z - chosenZ) > 12) {
      chosenFrom = from
      chosenX = eye.x
      chosenZ = eye.z
      candidates.length = 0
      roadStarts.around(eye.x, eye.z, from, CAR_REACH, (o) => candidates.push(o))
    }
    return candidates.length > 0
  }
  const BUSES = small ? 2 : 4
  // Both ways on paper, but with cars down one side only one of them goes through.
  const waysOf = (path: Path): 1 | -1 => path.way !== 0 ? path.way : lined.has(path) ? 1 : random() < 0.5 ? 1 : -1
  /** Looked for a few times in each picture, at most: the rest wait for the next one. */
  let searches = 0
  const newDriver = (eye: THREE.Vector3, from: number, bus: boolean): Driver | null => {
    if (searches <= 0) return null
    searches -= 1
    if (!choose(eye, from)) return null
    for (let tries = bus ? 40 : 14; tries > 0; tries -= 1) {
      const o = pick(candidates)
      const path = roads[roadStarts.data[o + 2]!]!
      // Nothing as long as a bus turns into a side street; and most of the rest are on the avenues too.
      if (path.lanes < 2 && (bus || (tries > 1 && random() < 0.6))) continue
      const s = roadStarts.data[o + 3]!, way = waysOf(path)
      // Coming this way: whoever starts out going off would never be seen.
      along(path, s, spot)
      if (tries > 1 && from > 30 && ((eye.x - spot.x) * spot.dx + (eye.z - spot.z) * spot.dz) * way < 0) continue
      if (drivers.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < 16)) continue
      const what = bus ? aBus(random) : anyVehicle(random, true)
      return {
        path, lane: bus ? 0 : Math.floor(random() * 3), s, way, speed: 5, what, half: halfLength(what.model), stuck: 0, halt: Infinity,
        x: Infinity, z: Infinity, yaw: 0, lit: true, brake: 0, spin: random() * 6, steer: 0, snow: 0.18 + random() * 0.3, lamps: new Float32Array(6),
      }
    }
    return null
  }
  const stand: Stance = { x: 0, z: 0, yaw: 0, lit: false, brake: 0, spin: 0, steer: 0, snow: 1, speed: 0, lamps: new Float32Array(6) }

  /** Metres to the first zebra ahead with its light against, or with somebody on it or about to be. */
  const zebra = (driver: Driver, x: number, z: number, hx: number, hz: number): number => {
    let first = Infinity
    const seconds = performance.now() / 1000, lights = isAvenue(driver.path)
    crossings?.around(x + hx * 16, z + hz * 16, 0, 16, (o) => {
      const c = crossings.data, cx = c[o]!, cz = c[o + 1]!, dx = c[o + 2]!, dz = c[o + 3]!, half = c[o + 4]! / 20
      const ahead = (cx - x) * hx + (cz - z) * hz - driver.half - 3.1
      // Too late to stop: it goes through. The bit less is for whoever stands at the line already.
      if (ahead < (driver.speed * driver.speed) / 12 - 0.5 || ahead > first || Math.abs((cx - x) * hz - (cz - z) * hx) > half + 0.5) return
      if (lights && Math.abs((cx - spot.x) * hz - (cz - spot.z) * hx) < 2 && signalAt(cx, cz, seconds) < 2) first = Math.max(0, ahead)
      else if (people?.parties.some((party) => Math.abs((party.x - cx) * dx + (party.z - cz) * dz) < 2.6 && Math.abs((party.x - cx) * dz - (party.z - cz) * dx) < half + 0.4)) first = Math.max(0, ahead)
    })
    return first
  }

  let lastX = Infinity, lastZ = Infinity, lastLow = false, count = 0
  const sight = new Sight()
  const seen = (x: number, z: number, eye: THREE.Vector3): boolean => sight.sees(x, 1, z, 7, Math.hypot(x - eye.x, eye.y, z - eye.z))
  /** `rider` is where the scooter is, or null when nobody rides. */
  const update = (eye: THREE.Vector3, rider: THREE.Vector3 | null, step: number, camera?: THREE.Camera): void => {
    group.visible = eye.y < 260
    if (!group.visible) return
    const low = eye.y < 45, moved = Math.hypot(eye.x - lastX, eye.z - lastZ) > 5 || low !== lastLow || sight.turned(camera)
    // Whoever has just got here finds the street already going.
    const leapt = !(Math.hypot(eye.x - lastX, eye.z - lastZ) < 80)
    fleet.start(moved)
    if (moved) {
      lastX = eye.x
      lastZ = eye.z
      lastLow = low
      sight.look(camera)
      parkedPlaces.around(eye.x, eye.z, 0, low ? 170 : 420, (o) => {
        const d = parkedPlaces.data, what = standing[d[o + 3]!]!
        if (!seen(d[o]!, d[o + 1]!, eye)) return
        stand.x = d[o]!
        stand.z = d[o + 1]!
        stand.yaw = d[o + 2]!
        // Most have been there since before it began to snow.
        stand.snow = what.seed < 0.16 ? 0.35 : 0.78 + 0.22 * ((what.seed * 7) % 1)
        stand.spin = what.seed * 9
        stand.steer = (((what.seed * 13) % 1) - 0.5) * 0.3
        fleet.lampsAt(stand.x, stand.z, stand.lamps)
        fleet.add(what, stand, eye)
      })
      fleet.settle()
    }

    people?.update(eye, rider, step)

    searches = leapt ? 60 : 4

    while (drivers.length < many) {
      const driver = newDriver(eye, 15, drivers.length < BUSES)
      if (!driver) break
      drivers.push(driver)
    }
    count += 1
    for (const [i, driver] of drivers.entries()) {
      along(driver.path, driver.s, spot)
      // Down the middle of a lane that goes its way: the one on the right.
      const { path } = driver, wide = (path.width - 0.8) / path.lanes, mine = path.way === 0 ? Math.max(1, Math.floor(path.lanes / 2)) : path.lanes
      const lane = lined.has(path) ? -0.95 * driver.way : path.lanes === 1 ? (path.way === 0 && path.width > 4.5 ? path.width / 4 : 0) : path.width / 2 - 0.4 - (Math.min(driver.lane, mine - 1) + 0.5) * wide
      const hx = spot.dx * driver.way, hz = spot.dz * driver.way
      const x = spot.x - hz * lane, z = spot.z + hx * lane
      // Whatever stands ahead in the same lane: another car, or the scooter.
      let room = 60, before: Driver | null = null
      const look = (ox: number, oz: number, half: number, who: Driver | null): void => {
        const ax = ox - x, az = oz - z, ahead = ax * hx + az * hz
        if (ahead > 0.5 && ahead - half < room && Math.abs(ax * hz - az * hx) < 1.9) { room = ahead - half; before = who }
      }
      // Those who come the other way keep to their side; of two that cross, one lets the other by. And whoever has waited too long goes.
      if (driver.stuck >= 0) for (const [j, other] of drivers.entries()) {
        if (j === i || Math.abs(other.x - x) > 70 || Math.abs(other.z - z) > 70) continue
        const alike = hx * Math.sin(other.yaw) + hz * Math.cos(other.yaw)
        if (alike > 0.7 || (alike > -0.3 && j < i)) look(other.x, other.z, alike > 0.7 ? other.half : 1, alike > 0.7 ? other : null)
      }
      if (rider) look(rider.x, rider.z, 0.6, null)
      if ((count + i) % 8 === 0) driver.halt = low && Math.hypot(x - eye.x, z - eye.z) < 170 ? zebra(driver, x, z, hx, hz) : Infinity
      else driver.halt -= driver.speed * step
      const gap = Math.min(room - driver.half - 1.6, driver.halt)
      // As fast as still lets it stop in what it has ahead.
      const target = Math.min(path.kind < 6 ? 9.5 : 6, Math.sqrt(Math.max(0, gap) * 5)), change = Math.max(-7 * step, Math.min(2.2 * step, target - driver.speed))
      driver.speed += change
      // In a queue nobody is more impatient than the one in front, and at a red light nobody is at all.
      const first = before as Driver | null
      driver.stuck = driver.stuck < 0 ? Math.min(0, driver.stuck + step) : driver.speed > 0.4 || driver.halt < 2 ? 0 : driver.stuck > 6 ? -4 : Math.min(driver.stuck, first ? Math.max(0, first.stuck) : Infinity) + step
      driver.brake += ((change < -0.9 * step || driver.speed < 0.3 ? 1 : 0) - driver.brake) * Math.min(1, step * 9)
      driver.spin += driver.speed * step
      driver.s += driver.way * driver.speed * step
      const yaw = Math.atan2(hx, hz)
      let turn = yaw - driver.yaw
      turn = Math.atan2(Math.sin(turn), Math.cos(turn))
      const jump = driver.x === Infinity
      const ease = Math.min(1, step * (driver.what.model === OMNIBUS ? 2.2 : 5))
      driver.yaw += jump ? turn : turn * ease
      driver.steer = jump ? 0 : Math.max(-0.5, Math.min(0.5, turn * 1.2))
      driver.x = jump ? x : driver.x + (x - driver.x) * Math.min(1, step * 6)
      driver.z = jump ? z : driver.z + (z - driver.z) * Math.min(1, step * 6)
      if (driver.s < 0 || driver.s > driver.path.length) {
        const end = driver.s < 0 ? 0 : driver.path.at.length - 1
        const ways = (joints.get(jointKey(driver.path.points[end * 2]!, driver.path.points[end * 2 + 1]!)) ?? []).filter((j) => j.path !== driver.path && !(j.path.way === 1 && j.s > j.path.length - 1) && !(j.path.way === -1 && j.s < 1)
          && !(lined.has(j.path) && j.path.way === 0 && j.s > j.path.length - 1) && (driver.what.model !== OMNIBUS || j.path.lanes > 1))
        const next = ways.length ? pick(ways) : null
        if (next) {
          const toEnd = next.path.way !== 0 ? next.path.way : lined.has(next.path) ? 1 : next.s < 1 ? 1 : next.s > next.path.length - 1 ? -1 : random() < 0.5 ? 1 : -1
          driver.path = next.path
          driver.s = next.s
          driver.way = toEnd
        } else driver.s = -1e6
      }
      const far = Math.hypot(driver.x - eye.x, driver.z - eye.z), leaving = (driver.x - eye.x) * hx + (driver.z - eye.z) * hz > 0
      // Down in the street, who goes away soon makes room for who comes.
      if (driver.s < -1e5 || far > (low && leaving ? 180 : CAR_REACH + 40)) {
        const next = newDriver(eye, leapt ? 15 : Math.min(150, CAR_REACH * 0.6), driver.what.model === OMNIBUS)
        if (next) drivers[i] = next
        else {
          driver.s = Math.max(0, Math.min(driver.path.length, driver.s))
          driver.x = Infinity
        }
        continue
      }
      if (jump || (count + i) % 6 === 0) fleet.lampsAt(driver.x, driver.z, driver.lamps)
      if (seen(driver.x, driver.z, eye)) fleet.add(driver.what, driver, eye)
    }
    fleet.finish()
  }
  /** Those on foot come out: the cars let them cross. */
  const populate = (crowd: Pedestrians): void => { people = crowd; group.add(crowd.group) }
  /** Fewer cars, for whom they are too much: from 0, all of them. */
  const spare = (steps: number): void => {
    many = Math.round(CARS / (1 + steps))
    drivers.length = Math.min(drivers.length, many)
  }
  return { group, update, drivers, populate, spare }
}
