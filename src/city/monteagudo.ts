/**
 * Monteagudo: a rock that comes straight up out of the flat vega, the rammed earth castle of the kings of Murcia round
 * its crown in two tiers, and on top, since 1951, the Christ with his arms open. Rock from the national elevation model
 * up to where its filter shaves the crag off, and from photographs over that; walls from the aerial photograph.
 *
 * Built once in metres of its own (x east, z south, y over the vega, the Christ at the origin), with its floodlights
 * already on it, and drawn where it stands: the only thing out there that needs to hide parts of itself.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import type { Shared } from './materials'
import {
  BRICK, CONCRETE, EARTH, HOUSE, IRON, LAMP, Model, PLACE, ROCK, STATUE, TREE, cell, groundAt, heightOf, mix, noise, reach, smooth,
  type Flood, type Vec,
} from './monteagudoModel'
import { streetLamps, village } from './monteagudoVillage'
import { dusky } from './nightSky'
import { ahead } from './seen'
import { atOnce, type Turns } from './turns'

/**
 * Times its real size, standing on the same spot. As it is, the Christ would be two pixels of a laptop: whoever looks at
 * Monteagudo from Murcia sees nothing else out there, and remembers it as big as this.
 */
export const SCALE = 2.2
/** Where the Christ looks: south, a little towards the city. The plinth and the wall under it are square to him. */
export const FACING = (194 * Math.PI) / 180
/** Metres from the eye: farther than any house, nearer than where the rest of the horizon is drawn. */
export const PAST = 3620
/** How far from the Christ the last house stands. */
const EDGE = 350

const bell = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2))
/** From the plinth's own axes to the map's. */
export const square = (x: number, z: number): readonly [number, number] => [-x * Math.cos(FACING) + z * Math.sin(FACING), -x * Math.sin(FACING) - z * Math.cos(FACING)]

/**
 * Every lamp stands at the foot of a wall and throws its light up it: from Murcia at night that is the castle, bright at the
 * foot of each tower and black between them, and of the rock only what is right under it.
 */
export function floods(): { castle: Flood[]; christ: Flood[] } {
  const castle: Flood[] = [], christ: Flood[] = []
  const lamp = (x: number, y: number, z: number, far = 6.5, power = 3.2): void => { castle.push({ at: [x, y, z], far, power }) }
  const at = (x: number, y: number, z: number, far: number, power: number): Flood => { const [a, b] = square(x, z); return { at: [a, y, b], far, power } }
  // In the yard, on the towers of the upper ward that show over the crest.
  for (const x of [-23.5, -15.6, -7, 1.2, 9.4, 17.6]) lamp(x, 99, -10, 5.5, 3.6)
  // The bastion to the west, the ruined steps behind it, and the tower to the east.
  lamp(-34, 82, -5, 5, 4); lamp(-28, 82, -0.5, 5, 4); lamp(27, 88, 2, 5.5, 4.4); lamp(23, 95, 4, 5, 2)
  // The lower ward: from inside, where the city sees it, and from outside.
  for (const [x, z] of [[62.5, -22.5], [68, -14.5], [75.5, -4], [82, -3]] as const) lamp(x, groundAt(x, z) + 1, z, 6, 5)
  for (const [x, z] of [[-1, -58], [11, -61], [26, -60], [41, -56], [54, -49], [68, -40], [81, -28]] as const) lamp(x, groundAt(x, z) + 2, z, 9, 3.4)
  for (const x of [-15.4, -2.6, 9.6, 21]) lamp(x, 89, -25, 8, 3.4)
  // The south wall and the plinth.
  for (const [x, y, z] of [[-17, 98.6, 14], [-9.6, 98.4, 16.5], [-2.6, 99.6, 14.5], [4, 100.4, 13.5], [9.5, 100, 10]] as const) castle.push(at(x, y, z, 5.5, 3.4))
  for (const [x, y, z] of [[-6.5, 109.6, 9.2], [6.5, 109.6, 9.2], [-9.5, 108.6, -2], [9.5, 107.6, 2], [0, 107, -9.6]] as const) castle.push(at(x, y, z, 9, 4))
  // His own, at the four corners he stands between; and two from the towers, for his face and his arms.
  christ.push(at(-3, 124.2, 4.4, 8, 2.1), at(3, 124.2, 4.4, 8, 1.3), at(-3.3, 124.2, -3.3, 5.5, 1.5), at(3.3, 124.2, -3.3, 5.5, 1.2))
  christ.push(at(-26, 116, 30, 40, 1.5), at(20, 111, 34, 40, 0.6))
  return { castle, christ }
}

/** The cliff breaks into pillars. Which one a point of it is on, and where on it: from -1 to 1, with a crack at each end. */
function pillar(along: number, wide: number, seed: number): readonly [across: number, one: number] {
  const edge = (k: number): number => (k + (cell(k, seed, 7) - 0.5) * 0.8) * wide
  let k = Math.floor(along / wide)
  if (along < edge(k)) k -= 1
  else if (along >= edge(k + 1)) k += 1
  return [((along - edge(k)) / (edge(k + 1) - edge(k))) * 2 - 1, k]
}

function crag(m: Model): void {
  // More of it on the side the city sees.
  const cols = 116, bearing = (i: number): number => { const t = (i / cols) * 2 - 1; return 214 + 180 * (t - 0.18 * Math.sin(Math.PI * t)) }
  const rows: number[] = [-2, -1]
  for (let level = 0; level < 7; level += 0.27) rows.push(level)
  for (let level = 7; level <= 12; level += 0.5) rows.push(level)
  const dark: number[] = []
  m.cloth(cols, rows.length - 1, (i, j) => {
    const level = rows[j]!, b = bearing(i), a = (b * Math.PI) / 180, sx = Math.sin(a), sz = -Math.cos(a)
    if (level < 0) { const r = level === -2 ? 0 : reach(b, 0) * 0.5; return [sx * r, level === -2 ? 104.6 : 104.4, sz * r] }
    const y = heightOf(level), r = reach(b, level), x = sx * r, z = sz * r, over = Math.max(0, level - 0.6), under = Math.min(12, level + 0.6)
    const steep = smooth(1.5, 0.6, (reach(b, under) - reach(b, over)) / (heightOf(over) - heightOf(under)))
    // Broad pillars that stand one before another, each broken off at its own height; on them, others three times narrower.
    const along = a * 34 + (noise(x * 0.05, y * 0.06, z * 0.05) - 0.5) * 9 + y * 0.09
    const [u, one] = pillar(along, 11, 5), [v, two] = pillar(along + 40 + (noise(x * 0.1, y * 0.09 + 9, z * 0.1) - 0.5) * 5, 3.9, 8)
    const broken = smooth(-1.4, 1.4, y - 86 - cell(one, 1, 1) * 15) * 2.4 + smooth(-1.4, 1.4, y - 66 - cell(one, 2, 2) * 13) * 2.4 + smooth(-1.1, 1.1, y - 62 - cell(two, 3, 3) * 34) * 1.3
    const cut = (1 - Math.abs(u) ** 3) * 2.8 + (cell(one, 4, 4) - 0.5) * 5 + (1 - Math.abs(v) ** 3) * 1.1 + (cell(two, 5, 5) - 0.5) * 1.5 - broken
    const crack = smooth(0.7, 1, Math.abs(u)) * 0.6 + smooth(0.62, 1, Math.abs(v)) * 0.34
    // Off the cliff, outcrops that lie the way the strata do.
    const lump = noise(x * 0.06, y * 0.13, z * 0.06) - 0.5, grain = noise(x * 0.2, y * 0.3, z * 0.2) - 0.5
    const out = mix(lump * 9 + grain * 3, cut + grain * 1.6, steep) * smooth(0, 1.6, level) * smooth(12, 9.5, level)
    dark[j * cols + i] = 1 - steep * Math.min(0.9, crack) - (1 - steep) * smooth(0, -0.3, lump) * 0.35
    const lift = grain * 2.4 * smooth(0, 1, level) * smooth(12, 11, level)
    return [sx * (r + out), y + lift, sz * (r + out)]
  }, { kind: ROCK, wrap: true, share: (i, j) => (dark[j * cols + (i % cols)] ?? 1) ** 2, open: (i, j) => dark[j * cols + (i % cols)] ?? 1 })
}

export function castle(m: Model): void {
  const earth = { kind: EARTH, batter: 0.3, ragged: 1.3 }
  // The upper ward. To the north its towers stand almost shoulder to shoulder; between them the wall hides in the dark.
  m.block({ ...earth, x: 18.6, z: -15, wide: 8.4, deep: 8, from: 88, to: 109.8 })
  for (const [x, to] of [[9.6, 109], [1.4, 109.8], [-6.8, 109], [-15, 109.8]] as const) m.block({ ...earth, x, z: -16, wide: 4.8, deep: 6.4, from: 90, to })
  m.block({ ...earth, x: -22.8, z: -14.5, wide: 5.2, deep: 6, from: 88, to: 108.4 })
  m.block({ ...earth, x: -2, z: -14.8, wide: 43, deep: 2.6, from: 90, to: 104.2, share: 0.12 })
  m.block({ ...earth, x: 22, z: -6, wide: 2.6, deep: 14, from: 92, to: 105, share: 0.5 })
  // Down the west: a bastion lower than the rest, and what is left of the steps that climb from it to the plinth.
  m.block({ ...earth, x: -27, z: -7, wide: 7.4, deep: 7.4, turn: 0.1, from: 79, to: 96.4, ragged: 0.6 })
  for (const [x, z, to] of [[-22.6, -1.6, 98.6], [-20, 2.6, 101.6], [-17.4, 6, 104.8]] as const) m.block({ ...earth, x, z, wide: 4.6, deep: 4.4, turn: 0.5, from: 88, to, ragged: 0.8, share: 0.7 })
  // The south wall, right under his feet, with one tower that comes forward and a door that leads nowhere.
  const wall = (across: number, forward: number, wide: number, deep: number, from: number, to: number): void => { const [x, z] = square(across, forward); m.block({ ...earth, x, z, wide, deep, turn: FACING - Math.PI, from, to, ragged: 0.6 }) }
  wall(-5.4, 7.6, 26.4, 2.4, 95, 109.2)
  wall(-10.2, 9, 5, 4, 94, 109.8)
  wall(9.4, 3.4, 3, 9, 96, 107.6)
  const [door, sill] = [-1.6, 105], on = (x: number, y: number): Vec => { const [a, b] = square(x, 8.86); return [a, y, b] }
  m.face4([on(door - 0.8, sill), on(door + 0.8, sill), on(door + 0.8, sill + 1.4), on(door, sill + 2), on(door - 0.8, sill + 1.4)], IRON, 0)
  m.block({ ...earth, x: 27.5, z: -5, wide: 5.6, deep: 5.4, from: 82, to: 102.4, ragged: 1.4 })
  // The lower ward goes round it from the north, a step down, and shows again past the crag, over the houses.
  const WARD = [[-3.5, -40, 80, 0], [2.6, -49.6, 79, 0.1], [18, -51.8, 78, 0], [33.4, -49.4, 77, 0.15], [48.4, -43.8, 76, 0.45], [58, -37, 75.4, 0.65], [66.6, -29, 75, 0.85], [73.4, -20, 74.6, 1.05], [80.4, -9.6, 73.6, 1.15]] as const
  WARD.forEach(([x, z, to, turn], k) => {
    // The crag hides the first of them from every roof in the city: they do without the wear.
    const own = k < 5 ? { ...earth, ragged: 0 } : earth, next = WARD[k + 1]
    m.block({ ...own, x, z, wide: 5.8, deep: 5.6, turn, from: 54, to })
    if (next) m.block({ ...own, x: (x + next[0]) / 2, z: (z + next[1]) / 2, wide: Math.hypot(next[0] - x, next[1] - z), deep: 2.2, turn: Math.atan2(next[1] - z, next[0] - x), from: 54, to: Math.min(to, next[2]) - 4.4, share: 0.4 })
  })
}

/** Brick at the corners, concrete between them, and on the front the Virgin with her child. */
function plinth(m: Model): void {
  const on = (x: number, y: number, z: number): Vec => { const [a, b] = square(x, z); return [a, y, b] }
  const turned = (x: number, z: number, wide: number, from: number, to: number, kind: number, batter = 0, share = 1): void => { const [a, b] = square(x, z); m.block({ x: a, z: b, wide, deep: wide, turn: FACING - Math.PI, from, to, kind, batter, share }) }
  const foot = 109, head = 123.1, low = 3.8, high = 2.95
  turned(0, 0, 11, 102, 106.4, BRICK, 0.5)
  for (const sx of [-4.2, 4.2]) for (const sz of [-4.2, 4.2]) {
    // Beams that cross at the corner, one course over another.
    turned(sx, sz, 3.5, 104, 109.8, BRICK)
    turned(sx, sz, 3, 109.8, 110.7, BRICK, 0, 0.1)
    turned(sx, sz, 3.7, 110.7, 112.5, BRICK)
  }
  turned(0, 0, 7.8, 104, foot, CONCRETE)
  // The shaft: four sides alike, each a panel sunk between two pillars.
  for (let side = 0; side < 4; side += 1) {
    const a = (side * Math.PI) / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
    const at = (u: number, t: number, sunk: number): Vec => { const half = mix(low, high, t), x = u * half, z = half - sunk; return on(x * c + z * s, mix(foot, head, t), -x * s + z * c) }
    for (const [u0, u1, sunk, kind] of [[-1, -0.56, 0, BRICK], [-0.56, 0.56, 0.4, CONCRETE], [0.56, 1, 0, BRICK]] as const) {
      m.cloth(2, 7, (i, j) => at(mix(u0, u1, i / 2), 1 - j / 7, sunk), { kind, flip: true })
    }
    for (const u of [-0.56, 0.56]) m.cloth(1, 5, (i, j) => at(u, 1 - j / 5, (u < 0 ? i : 1 - i) * 0.4), { kind: BRICK, flip: true, share: () => 0.6 })
    if (side) continue
    // Her veil and her halo, her lap, the child on it, and the cloud under them.
    for (const [u, t, wide, tall, thick] of [[0, 0.82, 0.31, 0.075, 0.25], [0.02, 0.8, 0.17, 0.058, 0.62], [-0.02, 0.68, 0.3, 0.11, 0.6], [0.19, 0.7, 0.12, 0.06, 0.78], [-0.05, 0.58, 0.38, 0.07, 0.66], [-0.22, 0.5, 0.2, 0.05, 0.5], [0.2, 0.51, 0.22, 0.05, 0.55], [0, 0.47, 0.2, 0.045, 0.6]] as const) m.cloth(10, 4, (i, j) => {
      const b = (i / 10) * Math.PI * 2, r = (j / 4) * Math.PI * 0.5
      return at(u + Math.sin(b) * Math.sin(r) * wide, t + Math.cos(b) * Math.sin(r) * tall, 0.4 - Math.cos(r) * thick)
    }, { kind: CONCRETE, wrap: true, share: (_, j) => 1.35 - 0.2 * j })
    // The door, behind the wall.
    m.face4([at(-0.2, 0.02, 0.36), at(0.2, 0.02, 0.36), at(0.2, 0.22, 0.36), at(-0.2, 0.22, 0.36)], IRON, 0.2)
  }
  turned(0, 0, 6.5, head, 123.8, CONCRETE)
}

/** Feet at 0, crown of the head at 12.2; he looks to +z and his left hand is at +x. */
function christ(m: Model): void {
  const FEET = 125.5, LAP = Math.PI * 2
  const set = (x: number, y: number, z: number): Vec => { const [a, b] = square(x, z); return [a, FEET + y, b] }
  const flesh = { kind: STATUE, wrap: true, flip: true }
  // The clouds he stands on.
  m.cloth(26, 7, (i, j) => {
    const a = (i / 26) * LAP, t = j / 7, r = Math.sin(t * Math.PI * 0.5) * 1.85 * (1 + 0.08 * Math.sin(a * 6 + t * 5) + 0.05 * Math.sin(a * 11))
    return set(Math.sin(a) * r, 0.25 - (1 - Math.cos(t * Math.PI * 0.5)) * 1.95, Math.cos(a) * r)
  }, { ...flesh, thin: 1.4 })

  // Tunic and cloak. Angles go from his front to his left.
  const RINGS: readonly Vec[] = [[0, 1.28, 1.24], [0.5, 1.28, 1.22], [2.5, 1.22, 1.1], [5, 1.18, 1], [6.6, 1.17, 0.95], [8, 1.34, 1.02], [8.8, 1.5, 0.95], [9.35, 1.36, 0.78], [9.75, 0.72, 0.56], [10.3, 0.5, 0.5]] // height, across, deep
  const folds: number[] = [], COLS = 50, ROWS = 28
  m.cloth(COLS, ROWS, (i, j) => {
    const a = (i / COLS) * LAP, y = 10.2 * (1 - j / ROWS), sx = Math.sin(a), sz = Math.cos(a)
    const k = Math.max(1, RINGS.findIndex((ring) => ring[0] >= y)), under = RINGS[k - 1]!, over = RINGS[k]!, t = smooth(under[0], over[0], y)
    const across = mix(under[1], over[1], t), deep = mix(under[2], over[2], t), x = sx * across
    const skirt = smooth(7.4, 1.5, y), front = smooth(-0.1, 0.35, sz)
    // Long pleats that open towards the hem, and the knee that moves forward.
    let out = 0.1 * skirt * Math.sin(a * 10 + Math.sin(y * 0.5) * 0.7) + 0.045 * skirt * Math.sin(a * 17 + 2) + 0.2 * bell((a > Math.PI ? a - LAP : a) + 0.42, 0.42) * bell(y - 3.5, 1.5)
    // The cloak: over his left shoulder and straight down to the shin; round the back; gathered from the right hip up to the left.
    const stole = front * smooth(0.34, 0.46, x) * smooth(1.42, 1.2, x) * smooth(1.9, 2.2, y + Math.sin(x * 9) * 0.2) * smooth(9.9, 9.2, y)
    const back = smooth(-0.05, -0.4, sz) * smooth(1, 1.4, y)
    const rise = 6 + x * 0.75, gather = front * bell(y - rise, 0.95) * smooth(1.35, 0.9, x), hem = 0.5 * Math.sin(a * 14)
    const right = smooth(-0.55, -0.85, sx) * smooth(3.6 + hem, 4.2 + hem, y) * smooth(8.6, 7.6, y)
    out += stole * (0.27 + 0.06 * Math.sin(x * 15)) + back * (0.14 + 0.07 * Math.sin(a * 9)) + gather * (0.15 + 0.085 * Math.sin((y - rise) * 4.6)) + right * (0.24 + 0.1 * Math.sin(a * 17 + y * 1.2))
    // The heart, on his chest, and the fold of the neck over it.
    out += 0.17 * front * bell(x + 0.02, 0.2) * bell(y - 8.05, 0.26) - 0.1 * front * bell(Math.abs(x) - (y - 8.5) * 0.55, 0.12) * smooth(8.4, 8.7, y) * smooth(9.9, 9.5, y)
    folds[j * COLS + i] = smooth(-0.13, 0.12, out - 0.8 * (stole * 0.27 + back * 0.14 + gather * 0.15 + right * 0.24))
    return set(sx * (across + out), y, sz * (deep + out))
  }, { ...flesh, thin: 1.25, share: (i, j) => mix(0.22, 1.12, folds[j * COLS + (i % COLS)] ?? 1) })
  // Toes under the hem.
  for (const x of [-0.52, 0.52]) m.cloth(8, 4, (i, j) => { const a = (i / 8) * LAP, t = j / 4, r = Math.sin(t * Math.PI); return set(x + Math.cos(a) * 0.3 * r, 0.32 + 0.22 * Math.sin(a) * r, 0.7 + t * 0.95) }, { ...flesh, flip: false, thin: 0.4 })

  for (const s of [-1, 1]) {
    const limb = { ...flesh, flip: s > 0 }
    // The arm: level, a little forward; from it the sleeve hangs like a bell, wider at the cuff.
    const U = 20, V = 14, sleeve: number[] = []
    m.cloth(V, U, (i, j) => {
      const a = (i / V) * LAP, t = Math.min(1, j / (U - 2)), up = Math.sin(a), low = Math.max(0, -up), cuff = j > U - 2 ? (j === U ? 0 : 0.86) : 1
      const middle = mix(8.75, 9.08, smooth(0, 0.6, t)), top = mix(0.55, 0.34, t), drop = mix(1.65, 0.86, smooth(0.05, 0.75, t)) + 0.2 * smooth(0.75, 1, t)
      const pleat = up < 0 ? 0.09 * Math.sin(t * 17 + a * 2) * low : 0.03 * Math.sin(t * 23)
      const thick = mix(0.62, 0.42, t) * mix(1, 0.52, low) + pleat
      sleeve[j * V + i] = j >= U - 1 ? 0.22 : mix(0.5, 1.15, smooth(-0.07, 0.07, pleat))
      return set(s * (mix(0.5, 4.5, t) - 0.28 * t * low - (cuff === 1 ? 0 : 0.12)), middle + (up > 0 ? top : drop) * up * cuff, 0.3 * t * t + Math.cos(a) * thick * cuff)
    }, { ...limb, thin: 0.45, share: (i, j) => sleeve[j * V + (i % V)] ?? 1 })
    // Wrist and hand, open, its palm to the vega.
    m.cloth(8, 6, (i, j) => {
      const a = (i / 8) * LAP, t = j / 6, palm = smooth(0.35, 0.6, t), end = j === 6 ? 0.55 : 1
      return set(s * mix(4.2, 5.15, t), mix(9.02, 9.16, t) + Math.sin(a) * mix(0.24, 0.13, palm) * end, 0.3 + t * 0.05 + Math.cos(a) * mix(0.24, 0.34, palm) * end)
    }, { ...limb, thin: 0.2 })
    for (const [z, long, rise] of [[-0.25, 0.5, 0.06], [-0.08, 0.62, 0.1], [0.09, 0.6, 0.08], [0.25, 0.44, 0]] as const) m.cloth(5, 2, (i, j) => {
      const a = (i / 5) * LAP, t = j / 2, r = j === 2 ? 0.03 : 0.085
      return set(s * (5.08 + t * long), 9.16 + rise * t + Math.sin(a) * r, 0.35 + z * (1 + t * 0.22) + Math.cos(a) * r)
    }, { ...limb, thin: 0.16 })
    m.cloth(5, 2, (i, j) => { const a = (i / 5) * LAP, t = j / 2, r = j === 2 ? 0.03 : 0.09; return set(s * (4.72 + t * 0.3), 9.12 - t * 0.1 + Math.sin(a) * r, 0.6 + t * 0.36 + Math.cos(a) * r) }, { ...limb, thin: 0.16 })
  }

  // The head, bowed to those below: long hair parted in the middle, and a beard.
  const nod = 0.3, tilt = (x: number, y: number, z: number): Vec => set(x, 10.35 + (y - 10.35) * Math.cos(nod) - z * Math.sin(nod), 0.2 + z * Math.cos(nod) + (y - 10.35) * Math.sin(nod))
  const shades: number[] = []
  m.cloth(30, 22, (i, j) => {
    const a = (i / 30) * LAP, t = (j / 22) * Math.PI, turn = Math.abs(a > Math.PI ? a - LAP : a), h = Math.cos(t), around = Math.sin(t)
    const face = smooth(0.98, 0.7, turn) * smooth(0.72, 0.5, h), lock = Math.sin(a * 13 + h * 5) * (1 - face), eye = bell(turn - 0.36, 0.17) * bell(h - 0.2, 0.12)
    let r = 1 + (1 - face) * 0.1 + lock * 0.035 - 0.05 * face
    r += face * (0.2 * bell(turn, 0.14) * smooth(-0.32, -0.12, h) * smooth(0.4, 0.1, h) - 0.13 * eye + 0.06 * bell(h - 0.4, 0.08))
    r += smooth(0.8, 0.3, turn) * bell(h + 0.72, 0.34) * (0.2 + 0.03 * Math.sin(a * 17))
    shades[j * 30 + i] = mix(0.7 + 0.28 * lock, 1.25, face) - 0.85 * face * eye - 0.45 * bell(turn - 0.86, 0.13) * smooth(0.6, 0.3, h) - 0.35 * bell(turn, 0.3) * bell(h + 0.42, 0.06)
    return tilt(Math.sin(a) * around * 0.68 * r, 11.12 + h * 1.1 * (h < 0 ? mix(1, r, 0.5) : 1), Math.cos(a) * around * 0.8 * r)
  }, { ...flesh, thin: 0.75, share: (i, j) => shades[j * 30 + (i % 30)] ?? 1 })
  // The hair on his shoulders.
  m.cloth(18, 5, (i, j) => { const a = ((i / 18) * 2 - 1) * 2.35 + Math.PI, t = j / 5, r = mix(0.74, 1.02, smooth(0.2, 1, t)) + 0.05 * Math.sin(a * 9 + t * 2); return set(Math.sin(a) * r, mix(11.1, 9.15, t), mix(0.32, -0.08, t) + Math.cos(a) * r * 0.82) }, { kind: STATUE, flip: true, thin: 0.6, share: (i) => 0.62 + 0.3 * Math.sin(i * 2.4) })
  // Three sheaves of iron rays: one up, one to each side.
  for (const lean of [-1.35, 0, 1.35]) for (const k of [-1, 0, 1]) {
    const a = lean + k * 0.34, long = k ? 0.75 : 1, sx = Math.sin(a), sy = Math.cos(a)
    const ray = (along: number, side: number): Vec => tilt(sx * along + sy * side, 11.7 + sy * along - sx * side, -0.15)
    m.face4([ray(0.4, 0), ray(0.4 + long * 0.65, 0.12), ray(0.4 + long, 0), ray(0.4 + long * 0.65, -0.12)], IRON, 0.35)
  }
}

const VERTEX = /* glsl */ `
attribute vec4 aFace; // normal, and what it is made of
attribute vec4 aLit; // the lamps on it, and what vertex() says of the last one
uniform float uHeight;
uniform vec3 uFoot;
varying vec3 vP;
varying vec3 vN;
varying vec4 vLit;
varying float vFar;
flat varying float vKind;
void main() {
  vN = aFace.xyz;
  vKind = floor(aFace.w * 127.0 + 0.5);
  vLit = vec4(aLit.rgb * aLit.rgb * 6.0, aLit.w * 2.55);
  vP = position;
  mat4 look = projectionMatrix * viewMatrix;
  float far = (look * vec4(uFoot, 1.0)).w;
  vFar = far;
  // An arm narrower than a pixel comes and goes as the eye moves: nothing of his gets thinner than that.
  float pixel = far * 2.0 / (uHeight * projectionMatrix[1][1]), thin = vKind == ${LAMP}.0 ? 1.7 : vKind == ${STATUE}.0 ? 0.6 : 0.0;
  vec3 p = position * ${SCALE.toFixed(2)} + normalize(aFace.xyz + 0.0001) * max(0.0, pixel * thin - vLit.w * ${SCALE.toFixed(2)}) * step(0.01, thin);
  // Except his crown: black and that thin, from afar it would only eat his head.
  if (vKind == ${IRON}.0 && position.y > 130.0) p = mix(p, vec3(0.0, ${(133 * SCALE).toFixed(1)}, 0.0), step(0.32, pixel));
  gl_Position = look * vec4(uFoot + p, 1.0);
  // The camera reaches 4200 metres and this is farther. It is drawn first of all, on a clean slate, with every depth there
  // is for itself.
  vec2 own = 1.0 / vec2(far - ${(EDGE * SCALE).toFixed(1)}, far + ${(EDGE * SCALE).toFixed(1)});
  gl_Position.z = mix(-0.95, 0.95, (own.x - 1.0 / gl_Position.w) / (own.x - own.y)) * gl_Position.w;
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vN;
varying vec4 vLit;
varying float vFar;
flat varying float vKind;
const vec3 MOON = vec3(0.740, 0.404, -0.538), CITY = vec3(-0.548, 0.174, 0.818); // which way each of them is
void main() {
  vec3 N = normalize(vN);
  int kind = int(vKind + 0.5);
  float px = max(length(dFdx(vP)), length(dFdy(vP))); // metres of it in a pixel
  float along = dot(vP.xz, abs(N.y) > 0.75 || kind == ${ROCK} ? vec2(0.83, 0.56) : normalize(vec2(-N.z, N.x) + 0.0001)), y = vP.y;
  vec2 uv = vec2(along, y);
  // What is finer than a pixel goes out, and leaves its mean behind.
  float close = 1.0 - smoothstep(0.25, 0.9, px), broad = 1.0 - smoothstep(0.5, 1.9, px);
  vec3 albedo, light = vLit.rgb, glow = vec3(0.0);
  float rough = fbm(uv * 0.21) - 0.5, fine = 0.0, white = 1.0, open = 1.0, bed = 0.0;
  if (close > 0.0 && kind != ${LAMP}) fine = (fbm(uv * 0.83 + 7.0) - 0.5) * close; // and from the city it is not even worked out
  if (kind == ${ROCK}) {
    // Limestone: grey where the weather has had it for ages, tan and a little rust where the cliff broke.
    open = vLit.w;
    float cliff = 1.0 - smoothstep(0.52, 0.76, N.y), fresh = smoothstep(0.40, 0.60, fbm(vec2(along * 0.055, y * 0.03) + 3.0));
    albedo = mix(vec3(0.26, 0.235, 0.20), mix(vec3(0.36, 0.305, 0.245), vec3(0.42, 0.30, 0.21), fresh), cliff) * (1.0 + 0.9 * rough * broad + 1.5 * fine);
    // Split from top to bottom, and what each facet turns to the light past what the smooth of it says.
    float split = 1.0 - abs(fbm(uv * vec2(0.34, 0.075) + 3.0) * 2.0 - 1.0), chink = 0.0;
    if (close > 0.0) chink = 1.0 - abs(fbm(uv * vec2(0.95, 0.24) + 11.0) * 2.0 - 1.0);
    open *= (1.0 - 0.55 * smoothstep(0.88, 0.98, split) * broad * cliff) * (1.0 - 0.45 * smoothstep(0.86, 0.98, chink) * close * cliff);
    vec3 facet = normalize(cross(dFdx(vP), dFdy(vP)));
    light *= clamp(1.0 + 0.8 * close * (N.y - facet.y * sign(dot(facet, N))), 0.6, 1.5) * mix(1.0, open / max(vLit.w, 0.05), 0.8);
    N = normalize(mix(N, facet * sign(dot(facet, N)), 0.45 * close));
    // Thorn and prickly pear on what is not a cliff, thicker here than there, and the banks of old terraces: they show through the snow.
    float thick = 0.28 + 0.56 * smoothstep(0.38, 0.62, fbm(vP.xz * 0.045 + 9.0)), tiny = 1.0 - smoothstep(0.4, 1.3, px);
    float bank = smoothstep(0.62, 0.86, abs(fract((y + 4.0 * fbm(vP.xz * 0.05)) / 4.6) - 0.5) * 2.0) * smoothstep(52.0, 40.0, y);
    float scrub = thick;
    if (tiny > 0.0) scrub = mix(thick, smoothstep(-0.05, 0.05, thick - 0.5 + 1.5 * (fbm(vP.xz * 0.55) - 0.5)), tiny);
    scrub = clamp(scrub + 0.35 * bank * broad, 0.0, 1.0) * smoothstep(1.0, 9.0, y);
    albedo = mix(albedo, vec3(0.080, 0.078, 0.052) * (1.0 + 1.6 * fine), scrub * (1.0 - cliff) * 0.85);
    // Snow lies where there is somewhere for it to lie: ledges, shelves and terraces.
    bed = smoothstep(0.56, 0.74, N.y + 0.30 * rough * broad) * (1.0 - 0.80 * scrub);
  } else if (kind == ${EARTH}) {
    // Rammed in courses, washed by nine centuries.
    float course = abs(fract(y / 0.88) - 0.5) * 2.0;
    light *= mix(1.2, 1.0, close); // smooth walls over broken rock: from afar only their light tells them apart
    albedo = vec3(0.54, 0.425, 0.31) * (1.0 + 1.0 * (fbm(vec2(along * 0.55, y * 0.14)) - 0.5) * broad + 1.1 * fine);
    if (close > 0.0) albedo *= 1.0 - 0.28 * smoothstep(0.75, 0.97, course) * smoothstep(0.36, 0.60, fbm(vec2(along * 0.33, y * 0.7 + 3.0))) * close;
  } else if (kind == ${BRICK}) {
    albedo = vec3(0.45, 0.255, 0.16) * (1.0 + 0.4 * fine);
  } else if (kind == ${CONCRETE}) {
    albedo = vec3(0.54, 0.48, 0.40) * (1.0 + 0.4 * rough * broad);
  } else if (kind == ${STATUE}) {
    albedo = vec3(0.80, 0.775, 0.72) * (0.94 + 0.12 * fbm(vec2(along * 0.9, y * 0.25)));
    white = 0.55;
    // A few pixels have to say it is him: from afar his folds even out and he shines more.
    light = mix(max(light, vec3(1.25, 1.14, 0.96)) * 1.3, light, 1.0 - smoothstep(0.4, 1.4, px));
  } else if (kind == ${HOUSE}) {
    // Most of them white, some ochre, a few the red of the earth: each has its number, and that is what it does with it.
    float tone = vLit.w, one = hash1(tone * 91.7 + 0.37), roof = step(0.5, N.y);
    albedo = tone < 0.6 ? vec3(0.52, 0.49, 0.44) : tone < 0.84 ? vec3(0.50, 0.37, 0.21) : vec3(0.38, 0.24, 0.17);
    albedo = mix(albedo, vec3(0.30, 0.150, 0.095), roof);
    vec2 room = uv / vec2(2.6, 3.0), hole = abs(fract(room) - 0.5);
    float window = step(hole.x, 0.17) * step(hole.y, 0.24) * (1.0 - roof), lit = step(0.72, hash2(floor(room) + floor(one * 90.0)));
    glow = vec3(0.95, 0.52, 0.20) * mix((0.015 + 0.05 * one * one) * (1.0 - roof), window * lit * 0.8, close);
    albedo *= 1.0 - 0.7 * window * close;
  } else if (kind == ${TREE}) {
    albedo = vec3(0.055, 0.066, 0.042);
    white = 0.8;
  } else {
    albedo = vec3(0.035);
    white = 0.0;
  }
  if (kind != ${ROCK}) bed = smoothstep(0.48, 0.76, N.y + 0.62 * rough) * white;
  albedo = mix(albedo, vec3(0.74, 0.80, 0.90), bed * uSnow * (kind == ${HOUSE} ? mix(0.6, 0.92, close) : 0.92));
  // The sky, the moon that comes up behind it, and the glare of the city on the side it sees.
  vec3 night = uSkyLight * (0.55 + 0.45 * N.y) + ${dusky(0.2, 0.235, 0.31)} * max(dot(N, MOON), 0.0) + ${dusky(0.05, 0.044, 0.046)} * max(0.3 + 0.7 * dot(N, CITY), 0.0);
  // A lamp has no edge: one a pixel wide would jump from one to the next.
  vec3 color = kind == ${LAMP} ? mix(uFogFar * 0.8, vLit.rgb, smoothstep(0.30, 1.0, dot(N, CITY)) * 0.9 + 0.1 * close) : albedo * (light + night * (kind == ${ROCK} ? mix(0.25, 1.0, open) : kind == ${HOUSE} ? 0.62 + 0.38 * N.y : 1.0)) + glow;
  // Air before it, and less before what shines. Its foot is lost in the breath of the plain.
  float shine = dot(vLit.rgb + glow * 4.0, vec3(0.3, 0.6, 0.1));
  float haze = (1.0 - exp(-vFar / 13500.0)) * mix(1.0, 0.35, smoothstep(0.05, 0.7, shine));
  // Among its own houses the air is full of their smoke.
  if (kind == ${HOUSE} || kind == ${TREE}) haze = mix(haze, 1.0, 0.46 - 0.41 * close);
  haze = mix(haze, 1.0, kind == ${ROCK} ? exp(-max(y, 0.0) * 0.16) : exp(-max(y, 0.0) * 0.55));
  gl_FragColor = vec4(mix(color, uFogFar, haze), 1.0);
${OUTPUT}
}
`

/** Across the card, from side to side: straight as it is, it has to be as deep all along as the ring the plain is drawn on. */
export const ACROSS: readonly number[] = Array.from({ length: 17 }, (_, i) => i / 8 - 1)
/**
 * An upright card where the rock stands, as deep as if it had been drawn nearer and smaller like the rest of the horizon:
 * the same metres from the eye wherever one looks. With the depth of a flat one the plain came before it to both sides.
 */
const card = (half: number, height: number, away: number): string => /* glsl */ `
uniform vec3 uFoot;
varying vec2 vUv;
void main() {
  vUv = position.xy;
  vec2 d = uFoot.xz - cameraPosition.xz;
  float far = length(d);
  vec3 p = uFoot + vec3(-d.y / far * position.x, position.y, d.x / far * position.x) * ${half.toFixed(1)} + vec3(0.0, ${height.toFixed(1)}, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_Position.z = projectionMatrix[3][2] * distance(p.xz, cameraPosition.xz) / ${away.toFixed(1)} - projectionMatrix[2][2] * gl_Position.w;
}
`
/** Whatever the rock covered ends up right past the last house, and nearer than anything else on the horizon. */
const SEAL_VERTEX = card(EDGE * SCALE, 0, PAST)
const SEAL_FRAGMENT = /* glsl */ `void main() { gl_FragColor = vec4(1.0); }`

/** What the floodlights leave in the falling snow round him: behind him, not over him, and never as bright as he is. */
const HALO_VERTEX = card(15 * SCALE, 131 * SCALE, PAST + 20)
const HALO_FRAGMENT = /* glsl */ `
varying vec2 vUv;
void main() {
  float r = length(vUv);
  gl_FragColor = vec4(vec3(0.95, 0.82, 0.60) * 0.016 * exp(-r * r * 4.0) * smoothstep(1.0, 0.7, r), 1.0);
  #include <colorspace_fragment>
}
`

const EYE = new THREE.Vector3(), CORNERS = new Float64Array(12)
/** Whether any of it may be in the picture: it is past what the camera reaches, so nobody else can tell. */
function beside(renderer: THREE.WebGLRenderer, camera: THREE.Camera): boolean {
  EYE.setFromMatrixPosition(camera.matrixWorld)
  const east = PLACE.x - EYE.x, south = PLACE.z - EYE.z, wide = (EDGE * SCALE) / Math.hypot(east, south)
  for (let k = 0; k < 4; k += 1) CORNERS.set([east + (k & 1 ? south : -south) * wide, (k & 2 ? 150 * SCALE : -10) - EYE.y, south + (k & 1 ? -east : east) * wide], k * 3)
  return ahead(renderer, camera, CORNERS)
}

/** `small`: for a telephone, where the whole rock is not a finger high. */
export const buildMonteagudo = (shared: Shared, small = false): THREE.Group => atOnce(raiseMonteagudo(shared, small))
export function* raiseMonteagudo(shared: Shared, small = false): Turns<THREE.Group> {
  const street = streetLamps(), model = new Model({ ...floods(), street })
  model.coarse = small
  castle(model)
  yield
  plinth(model)
  yield
  christ(model)
  yield
  village(model, street)
  yield
  const cliff = model.index.length
  crag(model) // the last one: it is what costs most to paint, and the rest hides a good part of it
  yield

  const { count, at, face, lit, index, plain } = model
  const geometry = new THREE.BufferGeometry(), sheet = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(at.slice(0, count * 3), 3))
  geometry.setAttribute('aFace', new THREE.BufferAttribute(face.slice(0, count * 4), 4, true))
  geometry.setAttribute('aLit', new THREE.BufferAttribute(lit.slice(0, count * 4), 4, true))
  // From the city its cloths are told with half the threads: the fine ones are for whoever goes up to him.
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(small ? index : [...index, ...plain]), 1))
  // Whoever goes up to him sees this same rock, and all the rest made again (`venues/christGround.ts`). To whoever paints it in one go it makes no difference.
  geometry.addGroup(cliff, index.length - cliff, 0)
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(ACROSS.flatMap((x) => [x, -1, 0, x, 1, 0]), 3))
  sheet.setIndex(ACROSS.slice(1).flatMap((_, i) => [i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1]))
  const group = new THREE.Group(), uFoot = { value: new THREE.Vector3(PLACE.x, 0, PLACE.z) }
  group.name = 'monteagudo'
  const add = (shape: THREE.BufferGeometry, order: number, material: THREE.ShaderMaterial): void => {
    const mesh = new THREE.Mesh(shape, material)
    if (shape === geometry && !small) {
      mesh.onBeforeRender = () => geometry.setDrawRange(index.length, plain.length)
      mesh.onAfterRender = () => geometry.setDrawRange(0, Infinity)
    }
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = order
    group.add(mesh)
  }
  add(geometry, -20, new THREE.ShaderMaterial({ uniforms: { ...shared, uFoot }, vertexShader: VERTEX, fragmentShader: FRAGMENT }))
  // Only where it was drawn is there anything nearer than this.
  add(sheet, -19, new THREE.ShaderMaterial({ uniforms: { uFoot }, vertexShader: SEAL_VERTEX, fragmentShader: SEAL_FRAGMENT, colorWrite: false, depthFunc: THREE.GreaterDepth }))
  add(sheet, 7.1, new THREE.ShaderMaterial({ uniforms: { uFoot }, vertexShader: HALO_VERTEX, fragmentShader: HALO_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }))
  const rock = group.children[0] as THREE.Mesh, { onBeforeRender, onAfterRender } = rock
  rock.onBeforeRender = (...all) => {
    onBeforeRender.apply(rock, all)
    if (!beside(all[0], all[2])) geometry.setDrawRange(0, 0)
  }
  rock.onAfterRender = (...all) => {
    onAfterRender.apply(rock, all)
    geometry.setDrawRange(0, Infinity)
  }
  return group
}
