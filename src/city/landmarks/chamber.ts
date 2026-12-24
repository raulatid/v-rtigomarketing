/**
 * The Chamber of Commerce in the Plaza de San Bartolomé: a corner house of the time of the
 * modernists, cream and red, with a crest of stone over its cut corner, and behind it a block
 * of pink brick of the last century that takes the rest of the parcel. Plans and floors are
 * the cadastre's and the roofs are off the aerial photograph; every height is by eye. The
 * corner and the two bays to the square are as they are seen from it. To the calle de
 * Frutos Baeza the gate and the bays next to the corner have been seen, and there are taken
 * to be five; the windows of the brick block, in pairs, are seen only at its east end.
 */
import { heightOf } from '../format'
import { type Mason, type Opening, paint, type Point } from './mason'
import { coolers, exit, late, lifts, light, pane, pipes } from './publicKit'
import { closer, Frame, WORLD } from './santoDomingoKit'

const CREAM = paint(0xe6d6ae, 'plaster'), RED = paint(0xb4523f, 'plaster'), MARBLE = paint(0x74463a, 'ashlar'), GREEN = paint(0x8fb5a2, 'plaster'), WOOD = paint(0x5a2f1c, 'wood'), FRAME = paint(0x9a6a3a, 'wood'), JOINT = paint(0xa8966c, 'plaster')
const BRICK = paint(0xc4917a, 'brick'), BASE = paint(0xd9c39a, 'plaster'), COPING = paint(0xd8cfbd, 'plaster'), FELT = paint(0xc2b698, 'plaster'), GLASS_SLOT = paint(0x3a4d63, 'plaster'), HOLE = paint(0x0d1014, 'glow'), LID = paint(0xdad9d2, 'plaster')
const GROUND = 5, FRIEZE = 12.9, CORNICE = 13.65, TOP = 14.2, ATTIC = 16.4, ROOF = 17.6
const LAMPS = { colour: [0.72, 0.54, 0.34], from: [0], reach: 6 } as const, YARD = { colour: [0.34, 0.25, 0.15], from: [0], reach: 4.5 } as const

const EAST: Point = [-207.2, -86.5], NORTH: Point = [-213.4, -84.8], WEST: Point = [-215.8, -81.2], SOUTH: Point = [-212.5, -62.2]
/** Where the house ends and the floor over its cornice starts. */
const SET_BACK: readonly Point[] = [[-206.8, -84.2], [-211.9, -82.8], [-213, -80.9], [-210.1, -63.2], [-207.1, -64.3], [-202, -67.8], [-202.2, -70.2], [-205.7, -71]]
const BLOCK: readonly Point[] = [[-183.7, -71.9], [-177.7, -65.3], [-175.1, -61.3], [-168.5, -63], [-168.2, -61.7], [-165.1, -62.5], [-164.3, -59.1], [-160.3, -59.7], [-161.3, -70.7], [-167.9, -78], [-171.1, -75.5], [-175.3, -79.4], [-177.7, -77.2], [-183, -81.8], [-181.1, -86.5], [-186.4, -85.7], [-186.9, -89.7], [-207.2, -86.5], [-205.7, -71], [-198.2, -69.8]]
/** A piece of it to the street that stops a floor short, and the shaft beside it. */
const LOW: readonly Point[] = [[-175.1, -61.3], [-172.4, -57.3], [-167.2, -58.5], [-168.5, -63]], SHAFT: readonly Point[] = [[-168.2, -61.7], [-167.2, -58.5], [-164.3, -59.1], [-165.1, -62.5]]
const YARDS: readonly (readonly Point[])[] = [[[-205.1, -88.7], [-204.7, -87.2], [-186.9, -89.7], [-186.4, -85.7], [-181.1, -86.5], [-187.8, -95.8]], [[-207.1, -64.3], [-189.8, -71], [-202.2, -70.2], [-202, -67.8]], [[-189.3, -66.6], [-181.3, -63.9], [-177.7, -65.3], [-183.7, -71.9], [-189.8, -71]], [[-183, -81.8], [-177.7, -77.2], [-175.3, -79.4], [-181.2, -84.8]], SHAFT]

export function chamber(m: Mason): void {
  m.flood = LAMPS
  // To the square two bays, and five to the street with the gate in the middle.
  front(m, m.at(EAST, NORTH), [1.55, 4.3], 'dd')
  front(m, m.at(WEST, SOUTH), [2, 5.8, 9.64, 13.5, 17.3], 'dwgww')
  corner(m, m.at(NORTH, WEST))
  m.panel(0, m.at(SOUTH, SET_BACK[3]!), 0, TOP, 0, BASE)
  m.slab([EAST, NORTH, WEST, SOUTH, SET_BACK[3]!, SET_BACK[2]!, SET_BACK[1]!, SET_BACK[0]!], TOP - 0.1, FELT, 0.9)
  m.flood = YARD
  SET_BACK.forEach((a, i) => { const l = m.at(a, SET_BACK[(i + 1) % SET_BACK.length]!); m.panel(0, l, i < 3 ? TOP - 0.2 : 0, ATTIC, 0, i < 3 ? CREAM : BASE); if (i === 2) for (let k = 0; k < 5; k += 1) light(m, 2 + k * 3.5, 1.4, TOP + 0.3, TOP + 1.8, 4) })
  m.slab(SET_BACK, ATTIC, FELT, 0.9)
  block(m)
  for (const ring of YARDS) { m.slab(ring, 4.2, COPING, 0.9); ring.forEach((a, i) => m.panel(0, m.at(a, ring[(i + 1) % ring.length]!), 0, 4.2, 0, BASE)) }
}

/** What stands on the cornice: its frieze of glazed green, the brackets, and pedestals with a railing between them. */
function crown(m: Mason, l: number, posts: readonly number[]): void {
  m.panel(0, l, FRIEZE, CORNICE, 0.06, GREEN)
  m.cornice(0, l, CORNICE, TOP - CORNICE, 0.6, CREAM, 0, true)
  m.back(0, l, TOP - 0.1, TOP, 0, CREAM)
  closer(m, 1, () => {
    for (let u = 0.4; u < l; u += 1.15) m.mould(u - 0.13, u + 0.13, FRIEZE - 0.15, [[0.06, 0], [0.22, 0.15], [0.5, 0.8]], CREAM)
    m.railing(0, l, TOP, 0.85, -0.12, -0.06)
  })
  for (const u of posts) { m.block(u - 0.3, u + 0.3, TOP, TOP + 0.75, -0.35, 0.25, CREAM); closer(m, 1, () => m.block(u - 0.18, u + 0.18, TOP + 0.75, TOP + 1.05, -0.22, 0.13, CREAM)) }
}

/** Bays of cream between fields of red; below, a `d`oor, a `w`indow with its bars or the `g`ate. */
function front(m: Mason, l: number, bays: readonly number[], below: string): void {
  const ground = bays.map((u, i): Opening => below[i] === 'g' ? { u, y0: 0.05, y1: 4.1, w: 3.4, arch: 0.6, depth: 0.5, joinery: null, back: WOOD } : below[i] === 'd' ? { u, y0: 0.05, y1: 3.8, w: 1.6, depth: 0.3, joinery: null, back: WOOD } : { u, y0: 1.7, y1: 3.8, w: 0.95, depth: 0.3, joinery: FRAME })
  m.wall(0, l, 0, GROUND, 0, CREAM, ground)
  let from = 0
  for (const o of [...ground, null]) {
    const to = o ? (o.y0 < 1 ? o.u - o.w / 2 - 0.2 : from) : l
    if (to > from + 0.05) m.box(from, to, 0, 1.35, 0, 0.08, MARBLE)
    if (o && o.y0 < 1) from = o.u + o.w / 2 + 0.2
  }
  // Red only between the bays: behind them it would show through their windows.
  for (const [u0, u1] of gaps(bays.map((u) => ({ u, w: 1.9, y0: 0, y1: 1 })), l)) if (u1 > u0) m.panel(u0, u1, GROUND, FRIEZE, 0, RED)
  for (const [u0, u1] of [[0, 0.5], [l - 0.5, l]] as const) m.box(u0, u1, GROUND, FRIEZE, 0, 0.12, CREAM)
  for (const u of bays) {
    m.wall(u - 1.05, u + 1.05, GROUND, 9.2, 0.09, CREAM, [{ u, y0: 5.3, y1: 8.1, w: 1.3, arch: 0.22, depth: 0.32, joinery: FRAME }])
    m.wall(u - 1.05, u + 1.05, 9.2, FRIEZE, 0.09, CREAM, [{ u, y0: 9.5, y1: 12, w: 1.2, arch: 0.35, depth: 0.32, joinery: FRAME }])
    m.balcony(u, 2.3, 5.05, 0.75, 0.09, CREAM); m.balcony(u, 1.9, 9.25, 0.6, 0.09, CREAM)
    closer(m, 1, () => {
      // The carving over the windows, as a bracket and a shell.
      for (const y of [8.35, 12.15]) { m.mould(u - 0.85, u + 0.85, y, [[0.09, 0], [0.3, 0.2]], CREAM); m.disc(u, y + 0.05, 0.3, 0.32, CREAM, 0.5, 8) }
      for (const s of [-0.8, 0.8]) m.mould(u + s - 0.1, u + s + 0.1, GROUND - 0.65, [[0, 0], [0.3, 0.3], [0.7, 0.65]], CREAM)
    })
  }
  closer(m, 2, () => { for (let y = 1.8; y < GROUND - 0.4; y += 0.45) for (const [u0, u1] of gaps(ground, l)) m.panel(u0, u1, y, y + 0.04, 0.02, JOINT) })
  crown(m, l, [0.3, ...bays.slice(1).map((u, i) => (u + bays[i]!) / 2), l - 0.3])
}
function gaps(openings: readonly Opening[], l: number): [number, number][] {
  const out: [number, number][] = []
  let from = 0
  for (const { u, w } of openings) { out.push([from, u - w / 2 - 0.1]); from = u + w / 2 + 0.1 }
  return [...out, [from, l]]
}

/** The cut corner: a gate, the great arched window with its balcony, three lights in a row, and the crest on top. */
function corner(m: Mason, l: number): void {
  const u = l / 2, gate: Opening = { u, y0: 0.05, y1: 4, w: 1.9, depth: 0.4, joinery: null, back: WOOD }, great: Opening = { u, y0: 5.4, y1: 8.7, w: 2.1, arch: 0.95, depth: 0.4, joinery: FRAME }
  m.wall(0, l, 0, GROUND, 0, CREAM, [gate])
  for (const [a, b] of [[0, u - 1.2], [u + 1.2, l]] as const) m.box(a, b, 0, 1.35, 0, 0.08, MARBLE)
  m.wall(0, l, GROUND, 9.4, 0, CREAM, [great])
  m.wall(0, l, 9.4, FRIEZE, 0, CREAM, [-1.05, 0, 1.05].map((s): Opening => ({ u: u + s, y0: 10.3, y1: 12.1, w: s ? 0.6 : 1, depth: 0.3, joinery: FRAME })))
  m.surround(great, 0.3, 0, 0.18, CREAM, false)
  m.balcony(u, 3.3, 5.1, 0.95, 0, CREAM)
  closer(m, 1, () => {
    m.palmette(u, 8.75, 0.75, 0.2, CREAM)
    m.mould(u - 1.7, u + 1.7, 9.55, [[0, 0], [0.22, 0.15], [0.22, 0.3]], CREAM)
    for (const s of [-1.3, 0, 1.3]) m.mould(u + s - 0.13, u + s + 0.13, GROUND - 0.75, [[0, 0], [0.35, 0.3], [0.85, 0.8]], CREAM)
  })
  closer(m, 2, () => { for (let y = 1.8; y < FRIEZE - 0.3; y += 0.45) if (Math.abs(y - 9.5) > 0.3) for (const [a, b] of [[0, 0.75], [l - 0.75, l]] as const) m.panel(a, b, y, y + 0.05, 0.02, JOINT) })
  crown(m, l, [])
  for (const s of [-1, 1]) {
    m.block(u + s * 0.85 - 0.28, u + s * 0.85 + 0.28, TOP, 16.5, -0.5, 0.2, CREAM)
    m.block(u + s * 1.7 - 0.32, u + s * 1.7 + 0.32, TOP, 15.5, -0.5, 0.2, CREAM)
  }
  m.block(u - 0.57, u + 0.57, TOP, 14.9, -0.35, 0.05, CREAM)
  closer(m, 1, () => { m.railing(u - 0.57, u + 0.57, 14.9, 1.2, -0.12, -0.06); for (const s of [-0.3, 0, 0.3]) m.box(u + s - 0.02, u + s + 0.02, 16.1, 17.2 - Math.abs(s), -0.1, -0.06, paint(0x1c1c1e, 'iron')) })
}

/** The brick block behind, with its two windows at a time, a slot of glass where it meets the house, and what lies on its roof. */
function block(m: Mason): void {
  const eaves = ROOF + 0.8
  BLOCK.forEach((a, i) => {
    const b = BLOCK[(i + 1) % BLOCK.length]!, l = m.at(a, b)
    m.panel(0, l, 0, 4.2, 0, BASE); lifts(m, 0, l, 4.2, eaves, BRICK); m.back(0, l, ROOF, eaves, -0.25, BRICK)
    m.quad([0, eaves, 0], [l, eaves, 0], [l, eaves, -0.25], [0, eaves, -0.25], COPING)
    closer(m, 1, () => m.box(0, l, 4.2, 4.5, 0, 0.12, COPING))
    if (l < 4) return
    const n = Math.max(1, Math.round(l / 4.4)), slot = i === 15 ? 2.2 : 0
    for (let k = 0; k < n; k += 1) for (let j = 0; j < 4; j += 1) for (const s of [-0.62, 0.62]) {
      const u = ((k + 0.5) * (l - slot)) / n + s, y = 5.4 + j * 3.2
      pane(m, u, 0.95, { y0: y, y1: y + 1.6 }, 0.04, late(m, 5))
      closer(m, 1, () => m.box(u - 0.56, u + 0.56, y - 0.14, y, 0, 0.12, COPING))
    }
    if (slot) { m.panel(l - 1.9, l - 0.2, 0, eaves, 0.04, GLASS_SLOT); for (let j = 0; j < 8; j += 1) light(m, l - 1.05, 1.5, 1 + j * 2.1, 2.7 + j * 2.1, 4, undefined, 0.05) }
    if (i === 6) { exit(m, 2); pipes(m, [0.3, l - 0.3], 0, eaves) }
  })
  m.slab(BLOCK, ROOF, FELT, 0.9)
  m.slab(LOW, 14.4, FELT, 0.9)
  LOW.slice(0, 3).forEach((a, i) => { const l = m.at(a, LOW[i + 1]!); lifts(m, 0, l, 0, 15.1, BRICK); m.back(0, l, 14.4, 15.1, -0.2, BRICK); m.quad([0, 15.1, 0], [l, 15.1, 0], [l, 15.1, -0.2], [0, 15.1, -0.2], COPING); if (i < 2) for (let j = 0; j < 4; j += 1) light(m, l / 2, 1.3, 1.6 + j * 3.3, 3.2 + j * 3.3, 4) })
  // The house next door, over the yard.
  m.panel(0, m.at([-181.2, -84.8], [-180.4, -85.5]), 0, heightOf(5), 0, BASE)
  const f = new Frame([-206, -83.5], [-187, -86.5])
  coolers(m, f, [[4, 0.6, 2.4], [7, 0.6, 2], [10.4, 0.4, 2.6], [13.6, 0.8, 1.8], [16.4, 0.4, 2.2], [5.6, 2.6, 1.6], [12.4, 2.8, 1.8]], ROOF)
  // Light wells, that from above are only their dark mouths; and the white glass over the hall.
  for (const [x, z] of [[-204, -77.6], [-189.6, -81.4]] as const) {
    WORLD.block(m, x - 1.4, x + 1.4, z - 1.4, z + 1.4, ROOF, ROOF + 0.6, BRICK)
    WORLD.slope(m, [[x - 1.3, ROOF + 0.61, z - 1.3], [x + 1.3, ROOF + 0.61, z - 1.3], [x + 1.3, ROOF + 0.61, z + 1.3], [x - 1.3, ROOF + 0.61, z + 1.3]], HOLE, 0.5, 0.5)
  }
  const g = new Frame([-181, -71.4], [-172.4, -78.8])
  closer(m, 1, () => { for (let i = 0; i < 4; i += 1) for (const d of [0.4, 4]) g.slope(m, [[i * 2.7, ROOF + 0.5, d], [i * 2.7 + 2.4, ROOF + 0.5, d], [i * 2.7 + 2.4, ROOF + 0.5, d + 3.3], [i * 2.7, ROOF + 0.5, d + 3.3]], LID, 0.5, 0.75) })
}
