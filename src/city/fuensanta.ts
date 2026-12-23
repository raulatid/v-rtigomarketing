/**
 * The sanctuary of La Fuensanta on its terrace: a front of white plaster between two towers that looks at the vega, with
 * its portal of carved stone; behind it the nave with its dome on a round drum, and to the left the big brick house of
 * three floors round a yard. After photographs, the satellite and the plan of OpenStreetMap. It is half as big again as it is: at five kilometres
 * the real one is seven pixels wide.
 */
import { BRICK, CONCRETE, EARTH, HOUSE, IRON, PANE, STATUE, TILE, TREE, cell, mix, type Flood, type Model, type Vec } from './monteagudoModel'
import { TERRACE, groundAt } from './sierraRelief'

const SIZE = 1.5
/** The middle of its front, on the ground; which way its right is, and which way it looks: north west. */
const DOOR = { x: 1000, z: 5166.6 }, RIGHT = [-0.666, 0.746] as const, OUT = [-0.746, -0.666] as const, TURNED = Math.atan2(RIGHT[1], RIGHT[0])
/** Metres of its own: to the right of the door, forward of it, up from the terrace. */
const on = (u: number, v: number, y: number): Vec => [DOOR.x + (RIGHT[0] * u + OUT[0] * v) * SIZE, TERRACE.y + y * SIZE, DOOR.z + (RIGHT[1] * u + OUT[1] * v) * SIZE]

/** What lights it: two rows of warm white from the ground, one more at each tower, and a little of the street on the brick. */
export function shrineFloods(): { white: Flood[]; amber: Flood[] } {
  const white: Flood[] = []
  for (const u of [-9, -3.4, 3.4, 9]) white.push({ at: on(u, 9, 0.8), far: 13, power: 2.5 })
  // The side of the tower the city sees has its own, and the belfries what gets up there.
  white.push({ at: on(-16, -3, 0.8), far: 11, power: 1.9 }, { at: on(-7, 8, 17), far: 6, power: 0.9 }, { at: on(7, 8, 17), far: 6, power: 0.9 }, { at: on(-14, -4, 17), far: 6, power: 0.7 })
  const amber: Flood[] = [on(-22, 9, 5), on(-34, 6, 5), on(-45, -10, 5), on(-45, -26, 5), on(14, 12, 5)].map((at) => ({ at, far: 9, power: 0.72 }))
  return { white, amber }
}

/** A box turned with the front. */
function box(m: Model, u: number, v: number, wide: number, deep: number, from: number, to: number, kind: number, batter = 0, share = 1): void {
  const [x, , z] = on(u, v, 0)
  m.block({ x, z, wide: wide * SIZE, deep: deep * SIZE, turn: TURNED, from: TERRACE.y + from * SIZE, to: TERRACE.y + to * SIZE, kind, batter: batter * SIZE, share })
}
/** A wall that looks where the front does, cut fine enough for a lamp at its foot to show. */
function wall(m: Model, u0: number, u1: number, v: number, y0: number, y1: number, cols: number, rows: number, kind: number): void {
  m.cloth(cols, rows, (i, j) => on(mix(u0, u1, i / cols), v, mix(y1, y0, j / rows)), { kind, flip: true })
}
/** A dark opening, `round` metres of arch over it, on the front or on the side that looks north east. */
function hole(m: Model, side: boolean, at: number, off: number, half: number, y0: number, y1: number, round = 0, kind = IRON): void {
  const p = (s: number, y: number): Vec => side ? on(off, at + s, y) : on(at + s, off, y)
  const arch = round ? [p(half * 0.7, y1 + round * 0.7), p(0, y1 + round), p(-half * 0.7, y1 + round * 0.7)] : []
  m.face4([p(-half, y0), p(half, y0), p(half, y1), ...arch, p(-half, y1)], kind, 0.5)
}
function disc(m: Model, side: boolean, at: number, off: number, y: number, r: number, kind: number, share = 1): void {
  const corner = (k: number): Vec => { const a = (k / 10) * Math.PI * 2, s = Math.cos(a) * r, up = y + Math.sin(a) * r; return side ? on(off, at + s, up) : on(at + s, off, up) }
  m.face4(Array.from({ length: 10 }, (_, k) => corner(k)), kind, share)
}

function tower(m: Model, u: number, clock: boolean): void {
  const v = -3.2
  // The shaft, plain, with two windows one over another and a round one: on the left the clock.
  box(m, u, v, 6.4, 6.4, 0, 1.5, EARTH, 0, 0.9)
  wall(m, u - 3.2, u + 3.2, 0, 1.5, 16.4, 3, 8, STATUE)
  m.cloth(3, 8, (i, j) => on(u - 3.2, mix(-6.4, 0, i / 3), mix(16.4, 1.5, j / 8)), { kind: STATUE, flip: true })
  box(m, u, v, 6.36, 6.36, 14, 16.4, STATUE)
  for (const y of [4.6, 9]) hole(m, false, u + (clock ? -0.6 : 0.6), 0.05, 0.6, y, y + 1.9)
  if (u < 0) for (const y of [4.6, 9]) hole(m, true, v, u - 3.25, 0.6, y, y + 1.9)
  disc(m, false, u, 0.06, 13.4, 1.25, CONCRETE, 0.8)
  disc(m, false, u, 0.1, 13.4, 0.9, clock ? STATUE : IRON, 1.5)
  // The cornice, the belfry with an arch on each side, and another cornice.
  box(m, u, v, 7.3, 7.3, 16.4, 17.2, STATUE, 0, 0.75)
  box(m, u, v, 5.3, 5.3, 17.2, 22.4, STATUE, 0.05)
  for (const side of [false, true]) {
    hole(m, side, side ? v : u, side ? u - 2.7 : v + 2.7, 0.95, 18, 20.3, 0.95)
    for (const s of [-2.2, 2.2]) if (side) box(m, u - 2.6, v + s, 0.35, 0.75, 17.2, 22.4, STATUE, 0, 1.25); else box(m, u + s, v + 2.6, 0.75, 0.35, 17.2, 22.4, STATUE, 0, 1.25)
  }
  box(m, u, v, 6.5, 6.5, 22.4, 23.2, STATUE, 0, 0.9)
  // Dark glazed tiles, a lantern and the spire with its weathercock.
  box(m, u, v, 5.7, 5.7, 23.2, 25.4, TILE, 1.9)
  box(m, u, v, 1.7, 1.7, 25.2, 27.9, STATUE, 0.1, 1.1)
  box(m, u, v, 2.1, 2.1, 27.9, 28.3, STATUE)
  box(m, u, v, 1.6, 1.6, 28.3, 32.6, TILE, 0.7)
  m.gem(on(u, v, 33), 0.35 * SIZE, 0.7 * SIZE, TILE)
}

function church(m: Model): void {
  // Steps, the front, and its pediment with an oval in the middle.
  box(m, 0, 2.6, 17, 5.2, -0.4, 0.5, EARTH)
  box(m, 0, 1.8, 14, 3.6, 0.5, 1.1, EARTH)
  wall(m, -3.8, 3.8, -0.3, 1, 15.6, 6, 8, STATUE)
  wall(m, -4.3, 4.3, 0.15, 15.6, 16.2, 4, 1, STATUE)
  m.face4([on(-4.2, 0, 16.2), on(4.2, 0, 16.2), on(0, 0, 19.2)], STATUE, 1.2)
  for (const s of [-1, 1]) m.face4(s < 0 ? [on(-4.7, 0.3, 16.1), on(0, 0.3, 19.4), on(0, 0.3, 19.9), on(-4.7, 0.3, 16.7)] : [on(0, 0.3, 19.4), on(4.7, 0.3, 16.1), on(4.7, 0.3, 16.7), on(0, 0.3, 19.9)], STATUE, 1.5)
  disc(m, false, 0, 0.05, 17.3, 0.55, IRON)
  for (const s of [-2.7, 2.7]) disc(m, false, s, -0.2, 13.2, 0.45, IRON)
  // The portal: columns two by two, a broken cornice, and the Virgin in her niche over it.
  for (const [u, wide, from, to, v] of [[-2.3, 1.1, 1, 7.2, 0.35], [2.3, 1.1, 1, 7.2, 0.35], [0, 6, 7.2, 8, 0.45], [-1.3, 0.7, 8, 11.6, 0.3], [1.3, 0.7, 8, 11.6, 0.3], [0, 3.6, 11.6, 12.2, 0.4], [0, 1.6, 12.2, 13.2, 0.25]] as const) box(m, u, v, wide, 0.9, from, to, CONCRETE, 0, from > 7 ? 1.25 : 1)
  wall(m, -1.9, 1.9, 0.1, 1, 7.2, 2, 4, CONCRETE)
  hole(m, false, 0, 0.2, 1.25, 1.1, 4.7, 1.2)
  hole(m, false, 0, 0.2, 0.7, 8.4, 10.4, 0.7)
  m.gem(on(0, 0.4, 9.3), 0.4 * SIZE, 1 * SIZE, STATUE)
  tower(m, -7, true)
  tower(m, 7, false)
  // Behind: the nave under its two slopes, and over its middle the dome, on a round drum of brick.
  box(m, 0, -19, 14.5, 25.5, 0, 12.4, BRICK)
  box(m, 0, -22, 19.5, 9, 0, 11.4, BRICK)
  for (const s of [-1, 1]) m.face4(s < 0 ? [on(-7.6, -32, 12.4), on(-7.6, -6, 12.4), on(0, -6, 15.4), on(0, -32, 15.4)] : [on(7.6, -6, 12.4), on(7.6, -32, 12.4), on(0, -32, 15.4), on(0, -6, 15.4)], TILE)
  const round = (i: number, r: number, y: number): Vec => { const a = (i / 16) * Math.PI * 2; return on(Math.sin(a) * r, Math.cos(a) * r - 16, y) }
  m.cloth(16, 3, (i, j) => round(i, 6.7, mix(16.2, 11, j / 3)), { kind: BRICK, wrap: true, flip: true })
  m.cloth(16, 1, (i, j) => round(i, 7.3, mix(16.9, 16.1, j)), { kind: BRICK, wrap: true, flip: true, share: () => 1.4 })
  m.cloth(16, 5, (i, j) => { const t = (j / 5) * Math.PI * 0.5; return round(i, Math.sin(t) * 6.9, 16.8 + Math.cos(t) * 5) }, { kind: TILE, wrap: true, flip: true, share: (i) => (i % 2 ? 0.7 : 1.3) })
  box(m, 0, -16, 1.7, 1.7, 21.5, 23.6, STATUE, 0.1)
  box(m, 0, -16, 1.9, 1.9, 23.6, 25.4, TILE, 0.85)
}

/** Three floors of brick and rubble round a yard: five windows on the short side and eight on the long one. */
function lodge(m: Model): void {
  const u0 = -38.2, u1 = -15.9, front = -2.9, back = -35.8, top = 13.4
  wall(m, u0, u1, front, 0, top, 10, 4, BRICK)
  m.cloth(12, 4, (i, j) => on(u0, mix(back, front, i / 12), mix(top, 0, j / 4)), { kind: BRICK, flip: true })
  box(m, (u0 + u1) / 2, (front + back) / 2, u1 - u0 - 0.1, front - back - 0.1, 1, top, BRICK)
  // Stone at the foot, a line between floors, and an eave that throws a shadow.
  for (const [from, to, over] of [[-0.5, 1.5, 0.25], [4.7, 5, 0.2], [8.9, 9.2, 0.2], [top - 0.1, top + 0.8, 0.8]] as const) box(m, (u0 + u1) / 2, (front + back) / 2, u1 - u0 + over * 2, front - back + over * 2, from, to, from < 0 ? EARTH : BRICK, 0, 1.3)
  for (let floor = 0; floor < 3; floor += 1) {
    const y = 2.1 + floor * 4.1, high = floor === 2 ? 1.6 : 2.2
    for (let k = 0; k < 5; k += 1) hole(m, false, mix(u0, u1, (k + 0.5) / 5), front + 0.12, 0.8, y, y + high, 0, cell(k, floor, 5) < 0.24 ? PANE : IRON)
    for (let k = 0; k < 8; k += 1) hole(m, true, mix(back, front, (k + 0.5) / 8), u0 - 0.12, 0.8, y, y + high, 0, cell(k, floor, 9) < 0.2 ? PANE : IRON)
  }
  // The low passage that joins it to the church.
  box(m, -13, -9, 6, 12, 0, 8.6, BRICK)
  hole(m, false, -13, -2.9, 1.1, 0, 3, 1.1)
}

/** The wall of brick and rubble that holds the terrace up over the slope, its parapet and its lamps. */
function terrace(m: Model): void {
  const { x, y, z, reach } = TERRACE, n = 26, ring = (i: number, far: number, high: number): Vec => { const a = ((-128 + (i / n) * 220) * Math.PI) / 180; return [x + Math.sin(a) * far, high, z - Math.cos(a) * far] }
  m.cloth(n, 3, (i, j) => ring(i, reach + 2, mix(y + 1.6, y - 10, j / 3)), { kind: BRICK, share: () => 0.8 })
  m.cloth(n, 1, (i, j) => ring(i, reach + 2 - j * 1.6, y + 1.6), { kind: EARTH, flip: true })
}

/** Everything on the spur: also the house of the Cabildo on its knoll, and the old seminary on the next hill. */
export function shrine(m: Model): void {
  church(m)
  lodge(m)
  terrace(m)
  hall(m, 1052, 5045, 26, 15, 0.35, 8.5, 3.2, 0.7)
  hall(m, 764, 5250, 74, 15, -0.9, 13, 3.6, 0.3)
}
/** A long house under two slopes of tiles. */
function hall(m: Model, x: number, z: number, wide: number, deep: number, turn: number, high: number, rise: number, tone: number): void {
  const c = Math.cos(turn), s = Math.sin(turn), floor = groundAt(x, z), at = (u: number, v: number, y: number): Vec => [x + (u * wide * c - v * deep * s) / 2, floor + y, z + (u * wide * s + v * deep * c) / 2]
  for (const [u0, v0, u1, v1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const) {
    m.face4(u0 === u1 ? [at(u0, v0, -7), at(u1, v1, -7), at(u1, v1, high), at(u0, 0, high + rise), at(u0, v0, high)] : [at(u0, v0, -7), at(u1, v1, -7), at(u1, v1, high), at(u0, v0, high)], HOUSE, 1, tone)
  }
  for (const v of [1, -1]) m.face4([at(-v * 1.02, v * 1.1, high - 0.3), at(v * 1.02, v * 1.1, high - 0.3), at(v * 1.02, 0, high + rise), at(-v * 1.02, 0, high + rise)], TILE)
}

/** The lamps of the terrace, for those who draw every lamp there is. */
export const TERRACE_LAMPS: readonly Vec[] = [on(-24, 15, 5), on(-40, 4, 5), on(-9, 23, 5), on(8, 22, 5), on(20, 10, 5), on(-43, -16, 5), on(-43, -32, 5)]

/** Pines round it, one by one: from the city what tells a hill from a cloud is that something grows on it. */
export function pines(m: Model, clear: (x: number, z: number) => boolean): void {
  for (let k = 0; k < 1500; k += 1) {
    const a = cell(k, 1, 3) * Math.PI * 2, far = 66 + Math.sqrt(cell(k, 2, 3)) * 470, x = TERRACE.x + Math.sin(a) * far, z = TERRACE.z + Math.cos(a) * far * 0.8, y = groundAt(x, z)
    // In stands, with clearings between them.
    if (z > 5480 || y < 50 || cell(Math.floor(x / 46), 6, Math.floor(z / 46)) < 0.3 || clear(x, z)) continue
    const thin = cell(k, 5, 3) < 0.06, tall = 6 + cell(k, 4, 3) * 6, wide = thin ? 1.5 : tall * 0.4, turn = 1.35 + cell(k, 7, 3) * 0.5
    // An Aleppo pine is a round head on a trunk nobody sees; the thin ones are cypresses. Only the half that looks at the city.
    const ring = (i: number, r: number, h: number): Vec => { const b = turn + (i / 4) * 3.5; return [x + Math.sin(b) * wide * r, y + h * tall, z + Math.cos(b) * wide * r] }
    m.cloth(4, 2, (i, j) => j === 0 ? ring(i, 0.2, thin ? 1.7 : 1) : j === 1 ? ring(i, 1, 0.58) : ring(i, 0.74, 0), { kind: TREE, flip: true })
  }
}
