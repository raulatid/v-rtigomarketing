/**
 * The Edificio Hispania, that was the Banco Vitalicio (1967-1972), over the
 * Gran Vía: sixteen floors of raw concrete whose balconies step round the
 * corner one behind another, dark wood and glass between them, a single screen
 * of upright fins and a keel of a pillar by the door. Outline measured on the
 * published plans, the cadastre and what is seen from the square; the back of
 * the party wall and the rooms over the roof, by eye.
 */
import { door, foot } from './hispaniaFoot'
import { belt, bend, block, CONCRETE, DARK, flat, JOINT, planks, start, STREET } from './hispaniaKit'
import { BELT, HIGH, type Line, LOW, pushed, rim, SILL, spot, TENTH, TERRACE, THICK } from './hispaniaPlan'
import { type Flood, GLASS, IRON, type Mason, paint, type Point } from './mason'
import { closer } from './santoDomingoKit'

const PINE = [0x7d4429, 0x6f3a25, 0x874c30].map((hex) => paint(hex, 'wood'))
const SASH = paint(0x4a2718, 'wood'), BLINDS = [0xb9ab93, 0x8c6a4a, 0xa79a86].map((hex) => paint(hex, 'plaster')), PARTY = paint(0x8a7f71, 'plaster'), DECKING = paint(0x7d766b), NET = paint(0x523923, 'glow')
/** Lamps behind the glass of a room, on the terrace before it. */
const ROOM = (y: number, much: number): Flood => ({ colour: [0.95 * much, 0.6 * much, 0.31 * much], from: [y], reach: 3.2 })

/** How far behind the face of the concrete the windows stand. */
const DEEP = 0.27
/** Along one side of the outline, from its left end: windows, or nothing at all before a terrace. The rest of it is pine. */
type Fill = readonly (readonly [from: number, to: number, what: 'w' | 'o'])[]
const OPEN: Fill = [[-1, 99, 'o']]
const WESTERN: readonly Fill[] = [[], [], [[0.4, 2.6, 'w']], [], [[0.6, 3.6, 'w']], [], [[0.6, 3.4, 'w']], []]
const EASTWARDS: Fill = [[0.5, 3.1, 'w'], [3.9, 6.4, 'w'], [7, 8.3, 'w'], [8.6, 10.9, 'o']]
const FILL_HIGH: readonly Fill[] = [...WESTERN, [[0.35, 1.8, 'w'], [2.5, 6, 'o']], OPEN, OPEN, OPEN, OPEN, OPEN, OPEN, OPEN, [], OPEN, [], [[0.5, 3.9, 'w']], [[0.5, 1.5, 'w']], [[0.25, 2.9, 'w']], [], [[2.2, 4.3, 'w']], EASTWARDS]
const FILL_LOW: readonly Fill[] = [...WESTERN, [[0.3, 1.3, 'w'], [1.6, 6, 'o']], OPEN, [], [[0.3, 2.6, 'w']], [], OPEN, OPEN, [[1.3, 4.5, 'w']], [], OPEN, [], [[0.25, 1.4, 'w']], [], OPEN, [], [[0.25, 2.9, 'w']], [], [[2.2, 4.3, 'w']], EASTWARDS]

/** A terrace: the outline before it, the walls behind it with their glass doors, and its ceiling in pieces. */
interface Terrace { edge: Line; back: Line; doors: readonly (readonly [side: number, from: number, to: number, drapes?: true])[]; ceiling: readonly (readonly [u0: number, u1: number, v0: number, v1: number])[] }
const NORTH_EAST: Terrace = { edge: [[26.9, 2.9], [26.9, 0.6]], back: [[26.63, 2.9], [25.2, 2.9], [25.2, 0.6], [26.63, 0.6]], doors: [[1, 0.3, 2]], ceiling: [[25.2, 26.7, 0.6, 2.9]] }
const TERRACES_HIGH: readonly Terrace[] = [
  { ...TERRACE, doors: [[1, 0.2, 2.1], [2, 0.4, 3], [4, 0.4, 3.5], [4, 4.1, 7.2, true], [6, 0.5, 3.8]], ceiling: [[-6.3, -4.3, 15, 17.3], [-4.75, -0.6, 17.3, 19.6], [-0.6, 3, 18.6, 20.7], [3, 6.8, 18.6, 20.7], [6.61, 11, 16.9, 18.9]] },
  { edge: [[11.2, 17.4], [15, 17.4]], back: [[11.46, 17.15], [11.46, 15.2], [14.74, 15.2], [14.74, 17.15]], doors: [[1, 0.4, 2.9]], ceiling: [[11.2, 14.8, 15.2, 17.2]] },
  NORTH_EAST,
]
const TERRACES_LOW: readonly Terrace[] = [
  { edge: [[-6.5, 14.1], [-6.5, 17.5], [-4.95, 17.5]], back: [[-6.24, 14.1], [-4.3, 14.1], [-4.3, 17.24], [-4.69, 17.24]], doors: [[1, 0.5, 2.8]], ceiling: [[-6.3, -4.3, 14.1, 17.3]] },
  { edge: [[-0.8, 21.25], [2.1, 21.25], [2.1, 20.9]], back: [[-0.54, 21], [-0.54, 18.9], [2.36, 18.9], [2.36, 20.65]], doors: [[1, 0.4, 2.5]], ceiling: [[-0.6, 2.36, 18.9, 20.7], [-0.6, 1.9, 20.7, 21.05]] },
  { edge: [[7, 19.1], [11.2, 19.1]], back: [[7.1, 18.9], [7.1, 16.9], [10.94, 16.9], [10.94, 18.9]], doors: [[1, 0.5, 3.3]], ceiling: [[7, 11, 16.9, 18.9]] },
  { edge: [[15, 16], [19.25, 16]], back: [[15.1, 15.8], [15.1, 13.6], [18.99, 13.6], [18.99, 15.8]], doors: [[1, 0.4, 3.3]], ceiling: [[15, 19.05, 13.6, 15.8]] },
  NORTH_EAST,
]

/** The fourteenth and the fifteenth, set back behind a terrace all round; then the sixteenth, and what is over it. */
const UPPER: Line = [[-1.3, 0], [-1.3, 1.5], [-2.6, 1.5], [-2.6, 5], [-3.8, 5], [-3.8, 9.1], [-5.1, 9.1], [-5.1, 17.1], [1.1, 17.1], [1.1, 19.9], [6.7, 19.9], [6.7, 17.9], [10.3, 17.9], [10.3, 16.1], [16.1, 16.1], [16.1, 14], [21.8, 14], [21.8, 11.4], [26, 11.4], [26, 0]]
const FILL_UPPER: readonly Fill[] = [[], [], [[0.5, 2.9, 'w']], [], [[0.7, 3.2, 'w']], [], [[0.8, 3.4, 'w'], [4.6, 7, 'w']], [[0.6, 2.8, 'w'], [3.6, 5.4, 'w']], [[0.4, 2, 'w']], [[0.8, 4.6, 'w']], [], [[0.4, 2.8, 'w']], [], [[0.6, 3, 'w'], [3.6, 5.2, 'w']], [], [[0.5, 3.4, 'w']], [[0.6, 1.9, 'w']], [[0.4, 2.6, 'w']], [[0.6, 3.2, 'w'], [4.4, 7, 'w'], [8, 10.4, 'w']]]
const ATTIC: Line = [[-1.3, 0], [-1.3, 3.2], [0.6, 3.2], [0.6, 13.3], [8.9, 13.3], [8.9, 12.5], [14.7, 12.5], [14.7, 10.7], [20.1, 10.7], [20.1, 5.5], [14.7, 5.5]]
const FILL_ATTIC: readonly Fill[] = [[], [], [[1.5, 3.9, 'w'], [5.6, 8.8, 'w']], [[1.8, 4.2, 'w'], [5.2, 7.6, 'w']], [], [[0.5, 2.6, 'w'], [3.3, 5.4, 'w']], [[0.3, 1.4, 'w']], [[0.6, 4.8, 'w']], [[0.8, 4.2, 'w']], []]
const CROWN: Line = [[0.6, 3.2], [0.6, 13.3], [8.9, 13.3], [8.9, 11.5], [11.6, 11.5], [11.6, 10.3], [14.4, 10.3], [14.4, 6.2], [6, 6.2], [6, 3.2], [0.6, 3.2]]
const CROWN_TOP = 53.6
/** The yard that opens in the party wall, down to the roof of the third. */
const YARD: readonly [u0: number, u1: number, v: number, y: number] = [6, 14.7, 6.2, 10]

export function hispania(m: Mason): void {
  m.flood = STREET
  foot(m)
  door(m)
  for (let floor = 3; floor <= 13; floor += 1) {
    const high = floor > 8, line = high ? HIGH : LOW, terraces = high ? TERRACES_HIGH : TERRACES_LOW
    belt(m, line, rim(floor) - BELT, rim(floor))
    // One evening's lamps: who is in and who is not. Over the tenth and under it they have gone out, for its own to be seen from afar.
    const quiet = Math.abs(floor - TENTH) === 1, home = [m.random() + (quiet ? 1 : 0), m.random(), m.random()].map((chance) => chance < 0.36)
    infill(m, line, high ? FILL_HIGH : FILL_LOW, floor, rim(floor + 1) - BELT, (side) => floor === TENTH && side < 9 ? 1 : home[side < 9 ? 0 : side < 19 ? 1 : 2] ? 0.55 : quiet && side < 9 ? 0 : 0.08)
    terraces.forEach((one, i) => terrace(m, line, one, floor, floor === TENTH && i === 0 ? 1 : m.random() < 0.3 && !(quiet && i === 0) ? 0.5 : 0))
  }
  soffit(m)
  screen(m)
  top(m)
  party(m)
}

/** What closes a floor between its concrete and the next one's: sliding windows, blinds and boards of pine. `lit`: how likely each side is to have somebody in. */
function infill(m: Mason, line: Line, fill: readonly Fill[], floor: number, y1: number, lit: (side: number) => number, y0 = rim(floor) - 0.3): void {
  const plane = pushed(line, DEEP), ground = rim(floor) - SILL
  fill.forEach((holes, i) => {
    const s0 = bend(line, i), shift = s0 * DEEP, l = start(m, plane[i]!, plane[i + 1]!)
    let from = 0
    const wood = (a: number, b: number): void => { if (b - a > 0.02) m.quad([a, y0, 0], [b, y0, 0], [b, y1 + 0.02, 0], [a, y1 + 0.02, 0], PINE[Math.floor(m.random() * PINE.length)]!, 0.5, [0.75, 0.75, 0.5, 0.5]) }
    for (const [a, b, what] of holes) {
      const [u0, u1] = [Math.max(0, a - shift), Math.min(l, b - shift)]
      wood(from, u0)
      if (what === 'w') { const chance = lit(i); pane(m, u0, u1, y0, y1, ground, chance === 1 ? cosy(m) : m.random() < chance ? 0.64 + 0.35 * m.random() : 0.6 * m.random(), chance === 1 ? 0 : 0.45) }
      from = u1
    }
    wood(from, l)
  })
}
/** Lamps of a warm white behind a net curtain, that is how the tenth floor has its rooms. */
const cosy = (m: Mason): number => [0.76, 0.92, 0.65, 0.87][Math.floor(m.random() * 4)]!
/** Two leaves that slide, in their frame. `tone`: over 0.62 there is a lamp behind them. */
function pane(m: Mason, u0: number, u1: number, y0: number, y1: number, ground: number, tone: number, blinds: number): void {
  const middle = (u0 + u1) / 2
  m.glaze({ u: middle, y0: ground, y1, w: u1 - u0 }, () => m.panel(u0, u1, y0, y1, 0, GLASS, tone))
  if (m.random() < blinds) { const half = m.random() < 0.5; m.panel(u0, half ? middle : u1, y1 - (y1 - y0) * (0.2 + 0.75 * m.random()), y1, 0.02, BLINDS[Math.floor(m.random() * BLINDS.length)]!, 0.5, 0.75) }
  closer(m, 2, () => {
    for (const [a, b] of [[u0 - 0.05, u0 + 0.07], [middle - 0.035, middle + 0.035], [u1 - 0.07, u1 + 0.05]] as const) m.panel(a, b, y0, y1, 0.04, SASH)
    m.panel(u0, u1, y1 - 0.08, y1, 0.045, SASH)
  })
}

/** A net curtain drawn before the lamp of the room, darker than the rest of the floor: whoever stands on the terrace is seen against it. Its folds, and the room through it, are for who comes near (`../hispaniaBalcony.ts`). */
const drape = (m: Mason, u0: number, u1: number, y0: number, y1: number): void => m.panel(u0, u1, y0, y1, 0.012, NET)

/** Under the next floor's boards of pine; `lit`, how much light the rooms leave on it. */
function terrace(m: Mason, line: Line, { edge, back, doors, ceiling }: Terrace, floor: number, lit: number): void {
  const y = rim(floor) - SILL, top = rim(floor + 1) - BELT + 0.3
  m.flood = lit ? ROOM(y, lit) : STREET
  const hole = pushed(edge, THICK), wall = (a: Point, b: Point, shade: number): void => { const l = start(m, a, b); m.panel(0, l, y, top + 0.05, 0, PINE[floor % 3]!, 0.5, shade) }
  m.slab([...hole, ...[...back].reverse()].map(spot), y, DECKING, 0.99)
  // From its walls to the concrete at both ends, if they do not cross; in a corner, as far as the boards of the side before.
  const inner = bend(line, line.findIndex(([u, v]) => u === edge[0]![0] && v === edge[0]![1])) < 0
  for (const [a, b] of [[[hole[0]![0] - (inner ? DEEP + 0.03 : 0), back[0]![1]], back[0]!], [back.at(-1)!, hole.at(-1)!]] as const) if (b[0] > a[0]) wall(a, b, 0.45)
  back.slice(1).forEach((b, i) => {
    const l = start(m, back[i]!, b)
    let from = 0
    const wood = (a: number, c: number): void => m.panel(a, c, y, top + 0.05, 0, PINE[(floor + i) % 3]!, 0.5, 0.45)
    for (const [side, u0, u1, drapes] of doors) if (side === i) { wood(from, u0); pane(m, u0, u1, y, top - 0.12, y, lit === 1 ? cosy(m) : lit ? 0.64 + 0.35 * m.random() : 0.6 * m.random(), lit === 1 ? 0 : 0.3); if (drapes && lit === 1) drape(m, u0, u1, y, top - 0.12); m.panel(u0, u1, top - 0.12, top, 0, SASH, 0.5, 0.4); from = u1 }
    wood(from, l)
  })
  flat(m)
  // In pieces a hand apart in height, as the boards are hung.
  ceiling.forEach(([u0, u1, v0, v1], i) => (floor !== 8 || v1 < 21) && planks(m, u0, u1, v0, v1, top - (i % 2) * 0.03, lit ? 0.6 : 0.35))
  m.flood = STREET
}
/** What the third floor flies over the street by. */
function soffit(m: Mason): void {
  const y = rim(3) - BELT + 0.02
  flat(m)
  ;([[-6.4, -4.9, 12.6, 17.4], [-4.9, -0.8, 17.2, 19.7], [-0.8, 2, 19.2, 21.1], [2, 6.9, 19.2, 20.8], [4.4, 6.9, 17.4, 19.2], [6.9, 11.1, 17.4, 19], [11.1, 14.9, 15.4, 17.3], [14.9, 19.2, 13.3, 15.9], [19.2, 22.3, 10.9, 13.8], [22.3, 26.8, 10.6, 11.4], [25.6, 26.8, 5.6, 10.6], [25.6, 26.8, 0.1, 5.6], [-5.2, -3.8, 8.4, 12.5], [-3.9, -2.5, 4.1, 8.4], [-2.6, -1.2, 1, 4.1]] as const)
    .forEach(([u0, u1, v0, v1], i) => planks(m, u0, u1, v0, v1, y + (i % 3) * 0.03, 0.55))
}

/** The only screen of the building: nine ribs, as far from one another as they are wide, and a blade, from the third floor to the eighth. */
function screen(m: Mason): void {
  const l = start(m, [12.75, 17.4], [15, 17.4]), y0 = rim(3) - BELT - 0.25, y1 = rim(9) - BELT, blade = l - 0.3, step = blade / 9, p = CONCRETE[1]!, q = CONCRETE[2]!
  m.panel(0, blade, y0, y1, 0.03, DARK, 0, 0.35)
  for (let i = 0; i < 9; i += 1) {
    // Rounded, as the tubes they were poured in.
    const a = i * step + 0.01, b = a + step * 0.56
    m.quad([a, y0, 0.4], [b, y0, 0.4], [b, y1, 0.4], [a, y1, 0.4], i % 3 ? p : q, 0, 1, [[-0.6, 0, 0.8], [0.6, 0, 0.8], [0.6, 0, 0.8], [-0.6, 0, 0.8]])
    m.quad([a, y0, 0.03], [a, y0, 0.4], [a, y1, 0.4], [a, y1, 0.03], p, 0, [0.15, 1, 1, 0.15], [[-1, 0, 0], [-0.6, 0, 0.8], [-0.6, 0, 0.8], [-1, 0, 0]])
    m.quad([b, y0, 0.4], [b, y0, 0.03], [b, y1, 0.03], [b, y1, 0.4], p, 0, [1, 0.15, 0.15, 1], [[0.6, 0, 0.8], [1, 0, 0], [1, 0, 0], [0.6, 0, 0.8]])
  }
  m.box(blade, l, y0, y1, 0, 0.5, q)
  m.quad([0, y0, 0], [blade, y0, 0], [blade, y0, 0.4], [0, y0, 0.4], p, 0, 0.6)
  closer(m, 2, () => { for (let floor = 3; floor < 9; floor += 1) m.panel(blade, l, rim(floor) - 0.01, rim(floor) + 0.012, 0.503, JOINT, 0) })
}

const closed = (line: Line): Line => [...line, [YARD[1], 0], [YARD[1], YARD[2]], [YARD[0], YARD[2]], [YARD[0], 0]]
function top(m: Mason): void {
  // The terrace of the fourteenth, and everything over it standing back.
  belt(m, HIGH, rim(14) - BELT, rim(14))
  m.slab(closed(pushed(HIGH, THICK)).map(spot), rim(14) - SILL, DECKING)
  infill(m, UPPER, FILL_UPPER, 14, rim(15) - BELT, () => 0.4, rim(14) - SILL)
  belt(m, UPPER, rim(15) - BELT, rim(15))
  infill(m, UPPER, FILL_UPPER, 15, rim(16) - BELT, () => 0.3)
  belt(m, UPPER, rim(16) - BELT, rim(16))
  m.slab(closed(pushed(UPPER, THICK)).map(spot), rim(16) - SILL, DECKING)
  infill(m, ATTIC, FILL_ATTIC, 16, rim(17) - BELT, () => 0.4, rim(16) - SILL)
  belt(m, ATTIC, rim(17) - BELT, rim(17))
  m.slab([...pushed(ATTIC, THICK), [14.5, YARD[2]] as const, [YARD[0], YARD[2]] as const, [YARD[0], 0] as const].map(spot), rim(17) - 0.9, DECKING)
  belt(m, CROWN, rim(17) - 0.02, CROWN_TOP)
  m.slab(pushed(CROWN, THICK).slice(0, -1).map(spot), CROWN_TOP - 0.7, DECKING)
  flat(m)
  const p = CONCRETE[2]!, roof = rim(16) - SILL
  // The chimney stands before the west end like a slab on edge, with its cowl; a lower one behind it; and two lift houses by the yard.
  for (const [u0, u1, v0, v1, y0, y1] of [[-0.6, 1.4, 13.35, 14.3, roof, 55.3], [0.9, 2.8, 12.1, 12.9, CROWN_TOP - 0.7, 54.7], [6.2, 7.9, 6.3, 8, CROWN_TOP - 0.7, 56.2], [12.5, 14.2, 6.3, 8, CROWN_TOP - 0.7, 56.2]] as const) block(m, u0, u1, v0, v1, y0, y1, p)
  block(m, -0.7, 1.5, 13.25, 14.4, 55.6, 56.4, CONCRETE[3]!)
  block(m, -0.5, 1.3, 13.45, 14.2, 55.3, 55.6, DARK)
  for (const [u, v, y0, y1] of [[4.6, 9.4, CROWN_TOP - 0.7, 63.5], [1.6, 12.4, 54.7, 61.5]] as const) mast(m, u, v, y0, y1)
  closer(m, 1, () => {
    for (const [u, v, h] of [[3.1, 6.4, 4.6], [9.8, 10.6, 3.6], [11.2, 7.2, 5.2], [13.4, 9.4, 3], [17.2, 8.2, 4.4], [6.8, 11.9, 3.4]] as const) {
      const y = u > 15 ? rim(17) - 0.9 : CROWN_TOP - 0.7
      block(m, u - 0.05, u + 0.05, v - 0.05, v + 0.05, y, y + h, IRON)
      for (const k of [0.72, 0.86, 1]) block(m, u - 0.5 * k, u + 0.5 * k, v - 0.03, v + 0.03, y + h * k - 0.06, y + h * k, IRON)
      block(m, u + 0.1, u + 0.38, v - 0.1, v + 0.1, y + h * 0.5, y + h * 0.5 + 1.1, BLINDS[0]!)
    }
  })
}
/** A lattice of iron with what the telephone companies hang from it. */
function mast(m: Mason, u: number, v: number, y0: number, y1: number): void {
  const w = 0.24, { across } = m
  m.across = true
  for (const [a, b] of [[-w, -w], [w, -w], [0, w]] as const) block(m, u + a - 0.035, u + a + 0.035, v + b - 0.035, v + b + 0.035, y0, y1, IRON)
  m.across = across
  closer(m, 1, () => {
    for (let y = y0 + 0.5, k = 0; y < y1; y += 0.62, k += 1) for (const v1 of [v - w, v + w * 0.4]) { const s = k % 2 ? 1 : -1; m.quad([u - w * s, y - 0.31, v1], [u - w * s, y - 0.25, v1], [u + w * s, y + 0.31, v1], [u + w * s, y + 0.25, v1], IRON) }
    for (const [k, s] of [[0.62, 1], [0.66, -1], [0.9, 1], [0.94, -1]] as const) block(m, u + s * 0.36, u + s * 0.6, v - 0.12, v + 0.12, y0 + (y1 - y0) * k - 1.4, y0 + (y1 - y0) * k, BLINDS[0]!)
  })
}

/** The blind side, that stands on the houses next door, and the yard in the middle of it. */
function party(m: Mason): void {
  const [u0, u1, v, ground] = YARD, wall = (a: Point, b: Point, y0: number, y1: number, p = PARTY): number => { const l = start(m, a, b); m.panel(0, l, y0, y1, 0, p, 0.5, 0.8); return l }
  const lower = rim(14), upper = rim(16)
  wall([25.7, 0], [u1, 0], 0, lower)
  wall([u0, 0], [-1.3, 0], 0, lower)
  wall([26, 0], [u1, 0], lower - BELT, upper)
  wall([u0, 0], [-1.3, 0], lower, rim(17))
  wall([u1, 0], [u0, 0], 0, ground + 1.2)
  wall([u0, 0], [u1, 0], ground, ground + 1.2)
  for (const [a, b, y1] of [[[u0, v], [u0, 0], rim(17)], [[u1, v], [u0, v], rim(17)], [[u1, 0], [u1, v], upper]] as const) {
    const l = wall(a, b, ground, y1), n = Math.round(l / 2.2)
    for (let y = ground + 1; y < y1 - 2; y += rim(4) - rim(3)) for (let i = 0; i < n; i += 1) if (m.random() < 0.8) m.panel(((i + 0.5) * l) / n - 0.45, ((i + 0.5) * l) / n + 0.45, y, y + 1.2, 0.02, GLASS, m.random() < 0.3 ? 0.64 + 0.3 * m.random() : 0.5 * m.random())
  }
  m.slab(([[u0, 0], [u1, 0], [u1, v], [u0, v]] as const).map(spot), ground, DECKING)
  // The blade that ends the side to the avenue, from the pavement to the terrace.
  block(m, 25.5, 27.25, -0.02, 0.36, 0, lower, CONCRETE[1]!)
}
