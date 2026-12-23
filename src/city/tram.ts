/**
 * Line 1 of Murcia's tram, where it crosses the city: its two tracks, its stops,
 * its wire and the trams that go up and down it. They take the curves module by
 * module, slow down for them, stop where they should and let through whoever is
 * in the way; and the cars wait for them where a street crosses the track.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import type { Extra, ExtraHost } from './extra'
import { MAP_MIN } from './format'
import { seeded } from './shape'
import { reserveTramway } from './tramGround'
import { Line, RAIL, type TrackSpot } from './tramLine'
import { INBOUND, OUTBOUND } from './tramRoute'
import { buildStops } from './tramStops'
import { buildTrains, LONG, setDown, type Tram } from './tramTrain'
import { buildWay, type Stop } from './tramWay'

/** What a tram needs to know of a car, and the metres it may still go before stopping, which it may shorten (`life.ts`). */
export interface Car { x: number; z: number; yaw: number; speed: number; half: number; halt: number }

const STOPS: readonly Stop[] = [{ name: 'juan-carlos', from: 577, to: 623 }, { name: 'circular', from: 1104, to: 1154 }, { name: 'marina', from: 1701, to: 1743 }]
const GO = 0.95, SLOW = 0.9, HARD = 2.4
/** Seconds of a stop with its doors open, and those they take to move. */
const OPEN = 13, DOORS = 1.5
const spot = (): TrackSpot => ({ x: 0, z: 0, dx: 0, dz: 1, y: 0 })

/** Trees and lamps that the map has too near the rails for a tram to go by. Before they are planted. */
export function clearTramway(data: CityData): void {
  const lines = [new Line(OUTBOUND), new Line(INBOUND)], cells = new Map<number, number[]>()
  const key = (x: number, z: number): number => Math.floor(x / 8) * 4096 + Math.floor(z / 8)
  for (const [l, line] of lines.entries()) for (let s = 0; s <= line.length; s += 1) {
    const at = key(line.x[s]!, line.z[s]!), cell = cells.get(at)
    if (cell) cell.push(l, s)
    else cells.set(at, [l, s])
  }
  const away = [0, 0], from = [0, 0]
  const measure = (x: number, z: number): void => {
    away.fill(Infinity)
    for (const dx of [-8, 0, 8]) for (const dz of [-8, 0, 8]) {
      const cell = cells.get(key(x + dx, z + dz))
      if (cell) for (let i = 0; i < cell.length; i += 2) {
        const l = cell[i]!, s = cell[i + 1]!, d = Math.hypot(lines[l]!.x[s]! - x, lines[l]!.z[s]! - z)
        if (d < away[l]!) { away[l] = d; from[l] = s }
      }
    }
  }
  /** Out to `room` metres of the nearest track, on the side it is; between two of them, to the middle. False if there is no place there. */
  const push = (list: Float32Array, o: number, room: number): boolean => {
    measure(list[o]!, list[o + 1]!)
    const near = away[0]! < away[1]! ? 0 : 1, line = lines[near]!, s = from[near]!, d = away[near]!
    if (d >= room) return true
    const nx = d > 0.05 ? (list[o]! - line.x[s]!) / d : 0, nz = d > 0.05 ? (list[o + 1]! - line.z[s]!) / d : 1
    list[o] = line.x[s]! + nx * room
    list[o + 1] = line.z[s]! + nz * room
    const other = 1 - near
    measure(list[o]!, list[o + 1]!)
    if (away[other]! >= room - 0.05) return true
    const a = lines[near]!, b = lines[other]!, sa = from[near]!, sb = from[other]!
    list[o] = (a.x[sa]! + b.x[sb]!) / 2
    list[o + 1] = (a.z[sa]! + b.z[sb]!) / 2
    return Math.hypot(a.x[sa]! - b.x[sb]!, a.z[sa]! - b.z[sb]!) / 2 > Math.min(room, 1.6)
  }
  for (let i = 0; i < data.lamps.length; i += 5) push(data.lamps, i, 1.8)
  // A tree with nowhere to go is planted in the corner of the map, where nobody is.
  for (let i = 0; i < data.trees.length; i += 4) if (!push(data.trees, i, 2.2)) data.trees.set([MAP_MIN.x + 3, MAP_MIN.z + 3], i)
}

/** Chooses what is seen of the tram for the camera that is drawing: three asks this of a `LOD`, and of nothing else. */
class Stage extends THREE.LOD {
  constructor(private readonly deal: (eye: THREE.Vector3) => void) { super() }
  override update(camera: THREE.Camera): void { this.deal(camera.position) }
}

interface Running extends Tram { stops: readonly number[]; next: number; wait: number; patience: number }

export function buildTram(host: ExtraHost, cars: readonly Car[] = []): Extra {
  const out = new Line(OUTBOUND), back = new Line(INBOUND), random = seeded(302)
  const way = buildWay(host, out, back, STOPS), stops = buildStops(host, out, back, STOPS)
  /** Where the nose of a tram is when it stands in the middle of each platform. */
  const halts = [out, back].map((line) => STOPS.map((stop) => {
    const { x, z } = out.at((stop.from + stop.to) / 2, spot())
    return (line === out ? (stop.from + stop.to) / 2 : line.nearest(x, z)) + LONG / 2
  }).sort((a, b) => a - b))
  const start = (line: Line, s: number, standing: boolean): Running => {
    const list = halts[line === out ? 0 : 1]!, next = standing ? list.findIndex((halt) => Math.abs(halt - s) < 1) : list.findIndex((halt) => halt > s + 4)
    const tram: Running = { line, s, speed: standing ? 0 : line.paceAt(s), doors: standing ? 1 : 0, brake: standing ? 1 : 0, seed: random(), modules: new Float32Array(20), stops: list, next, wait: standing ? OPEN * (0.4 + random() * 0.6) : 0, patience: 0 }
    setDown(tram)
    return tram
  }
  // Somebody who comes in finds one at the plaza, another going round it and the rest along the avenues.
  const trams = host.still
    ? [start(out, halts[0]![1]!, true), start(back, halts[1]![2]!, true), start(out, halts[0]![2]!, true)]
    : [start(out, halts[0]![1]!, true), start(out, 330, false), start(out, 1905, false), start(back, 1325, false), start(back, 610, false), start(back, 2060, false)]
  const trains = buildTrains(host, trams.length), ground = reserveTramway(host.data, [out, back])
  ground.watch(trams)

  // --- Who goes first ---------------------------------------------------------------------
  const here = spot(), PATH = 40, path = new Float32Array(PATH * 3)
  /** Points of the street a tram takes up or is about to, x z and metre: only where cars can be. */
  const sweep = (tram: Tram, lead: number): number => {
    let n = 0
    for (let s = Math.max(0, tram.s - LONG - 1.5); s < Math.min(tram.line.length, tram.s + lead) && n < PATH; s += 2.6) {
      if (tram.line.bed[Math.round(s)]! > RAIL - 0.03) continue
      tram.line.at(s, here)
      path[n * 3] = here.x
      path[n * 3 + 1] = here.z
      path[n * 3 + 2] = s
      n += 1
    }
    return n
  }
  /** Stops the cars that would meet it; says how far it can go itself before one that is already there. */
  const meet = (tram: Running): number => {
    const n = sweep(tram, tram.speed * 4.5 + 9)
    let free = Infinity
    if (!n) return free
    for (const car of cars) {
      if (Math.abs(car.x - path[0]!) > 110 || Math.abs(car.z - path[1]!) > 110) continue
      const hx = Math.sin(car.yaw), hz = Math.cos(car.yaw)
      let stop = Infinity, inside = Infinity
      for (let i = 0; i < n; i += 1) {
        const ax = path[i * 3]! - car.x, az = path[i * 3 + 1]! - car.z, ahead = ax * hx + az * hz, aside = Math.abs(ax * hz - az * hx)
        if (aside < 2.3 && Math.abs(ahead) < car.half + 1.5) inside = Math.min(inside, path[i * 3 + 2]!)
        else if (aside < 2.3 && ahead > 0) stop = Math.min(stop, ahead - car.half - 2.6)
      }
      if (inside < Infinity) { if (inside > tram.s - 1) free = Math.min(free, inside - tram.s - 3.5) }
      // Too late for it to stop: it goes through, and the tram lets it.
      else if (stop > (car.speed * car.speed) / 12 - 0.6) car.halt = Math.min(car.halt, Math.max(0, stop))
      else if (stop < Infinity) free = Math.min(free, 2)
    }
    return free
  }
  /** Metres to the scooter, if it stands on the track ahead. */
  const rider = (tram: Tram, eye: THREE.Vector3): number => {
    const [mx, mz] = tram.modules
    if (eye.y > 3 || Math.abs(eye.x - mx!) > 60 || Math.abs(eye.z - mz!) > 60) return Infinity
    for (let s = tram.s + 1; s < tram.s + 34; s += 1.5) {
      tram.line.at(s, here)
      if (Math.hypot(here.x - eye.x, here.z - eye.z) < 2.1) return s - tram.s - 3.5
    }
    return Infinity
  }

  const step = (tram: Running, elapsed: number, eye: THREE.Vector3): void => {
    if (tram.wait > 0) {
      tram.wait -= elapsed
      const open = tram.wait > DOORS ? 1 : 0
      tram.doors += Math.max(-elapsed / DOORS, Math.min(elapsed / DOORS, open - tram.doors))
      if (tram.wait <= 0) { tram.doors = 0; tram.next += 1 }
      return
    }
    const { line, s } = tram, halt = tram.next >= 0 && tram.next < tram.stops.length ? tram.stops[tram.next]! - s : Infinity
    // One behind another keeps its distance; at the ends of the line it waits its turn out of sight.
    let room = Infinity
    for (const other of trams) if (other !== tram && other.line === line && other.s > s) room = Math.min(room, other.s - LONG - 14 - s)
    const seen = Math.hypot(tram.modules[8]! - eye.x, tram.modules[9]! - eye.z) < 340
    const blocked = seen ? Math.min(meet(tram), rider(tram, eye)) : Infinity
    // Whoever blocks it for ever is going nowhere; it creeps on.
    tram.patience = blocked < 3 && tram.speed < 0.2 ? tram.patience + elapsed : Math.max(0, tram.patience - elapsed * 0.2)
    const free = Math.min(room, tram.patience > 25 && eye.y > 3 ? Infinity : blocked)
    const target = Math.min(line.paceAt(s), Math.sqrt(Math.max(0, halt) * 2 * SLOW), Math.sqrt(Math.max(0, free) * 2 * HARD * 0.7))
    const change = Math.max(-HARD * elapsed, Math.min(GO * elapsed, target - tram.speed))
    tram.speed = Math.max(0, tram.speed + change)
    tram.brake += ((change < -0.15 * elapsed || tram.speed < 0.2 ? 1 : 0) - tram.brake) * Math.min(1, elapsed * 5)
    tram.s += Math.max(tram.speed, halt < 1.5 ? 0.12 : 0) * elapsed
    if (halt < 0.06) {
      tram.s = tram.stops[tram.next]!
      tram.speed = 0
      tram.wait = OPEN + DOORS + random() * 5
    }
    // Off the map: it comes back in at the other end when nobody is still there.
    if (tram.s > line.length + LONG && !trams.some((other) => other !== tram && other.line === line && other.s < 260)) {
      tram.s = 0
      tram.next = 0
    }
    setDown(tram)
  }

  let clock = 0
  const object = new Stage((eye) => {
    way.near(eye)
    stops.near(eye, clock)
    trains.deal(trams, eye)
  })
  object.name = 'tram'
  object.add(way.group, trains.group, stops.group)
  object.matrixAutoUpdate = false
  return {
    object,
    update(seconds, elapsed, eye): void {
      clock = seconds
      if (host.still) return
      for (const tram of trams) step(tram, elapsed, eye)
      ground.watch(trams)
    },
  }
}
