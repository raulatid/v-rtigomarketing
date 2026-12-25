/**
 * The Hospital Reina Sofía: eight floors of grey stone in two wings, one that bends
 * along the river and one down the avenue, over a porch of glass two floors high,
 * under a dark roof of solar panels that rises towards the back, with the round
 * platform for helicopters on the corner. Its plan is the cadastre's; the roofs, the
 * platform and the height (the shadow comes to the foot of the houses across the
 * street, thirty metres) are off the aerial photograph. The windows are counted, not
 * measured: twenty-nine columns to the river, nine of them in bands under the name
 * and twenty in pairs that turn about, and twenty-three to the avenue; they share out
 * the width. A floor is as high as a column is wide, as in the elevation that its
 * architects published. The height of the porch, how much the roof rises and the
 * windows at the back, that are only known to run in rows, are a guess.
 */
import { type Mason, paint, type Point, sides } from './mason'
import { late, pane, UNLIT } from './publicKit'
import { lettering } from './romea'
import { closer, type Local } from './santoDomingoKit'

const STONE = paint(0xd3d0c8, 'ashlar'), WHITE = paint(0xdad7cf, 'plaster'), ROOF = paint(0x4b5156, 'metal'), CELLS = paint(0x101a2c, 'glow'), DARK = paint(0x2f3336, 'metal'), PAD = paint(0xa39c8d, 'plaster')
const PAINTED = paint(0xe6e3da, 'plaster'), LIGHT = paint(0xbfe8c8, 'glow'), GREEN = paint(0x5fae3e, 'glow'), GREY = paint(0xb4b2aa, 'glow'), NET = paint(0x6b7075, 'rail'), RED = paint(0x8f2a22, 'plaster')

/** The front to the river from west to east, the one to the avenue from south to north, and the way back. */
const RIVER: readonly Point[] = [[615.8, 231.1], [641.8, 223.8], [664, 217.6], [672, 215.7], [679.6, 214.4], [684.3, 213.8], [693.1, 213.1], [703.9, 212.9], [707.8, 213], [718.9, 214]]
const AVENUE: readonly Point[] = [[718.9, 214], [754.5, 117.6]]
const BACK: readonly Point[] = [[736.3, 122.7], [718.3, 171.4], [715.2, 179.7], [703.8, 184.8], [669.5, 200.1], [611.6, 216.4]]
const PORCH = 7.2, FLOOR = 3.6, TOP = 30.6, IN = 3.6
/** The foot of the windows of each of the five floors of bedrooms. */
const BEDS = [0, 1, 2, 3, 4].map((i) => 12.6 + i * FLOOR)
/** Of the floor between them and the porch, glass from end to end. */
const STRIP = { y0: 9, y1: 10.9 }
/** How much the roof goes up for every metre it goes back. */
const RISE = 0.2, EAVES = TOP + 0.35

const long = (line: readonly Point[]): number => line.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0), 0)
/** The point at `s` along a line, `d` out of it. */
function spot(line: readonly Point[], s: number, d = 0): Point {
  let left = s, i = 1
  for (; i < line.length - 1; i += 1) { const l = long(line.slice(i - 1, i + 1)); if (left <= l) break; left -= l }
  const [a, b] = [line[i - 1]!, line[i]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, z = (b[1] - a[1]) / l
  return [a[0] + x * left - z * d, a[1] + z * left + x * d]
}

export function reinaSofia(m: Mason): void {
  m.flood = { colour: [0.42, 0.46, 0.52], from: [0, PORCH], reach: 15 }
  river(m)
  avenue(m)
  m.flood = UNLIT
  back(m)
  roofs(m)
  helipad(m)
}

function faced(m: Mason, line: readonly Point[], y0: number, y1: number): void {
  for (let i = 0; i + 1 < line.length; i += 1) { const l = m.at(line[i]!, line[i + 1]!); m.panel(0, l, y0, y1, 0, STONE) }
}
/** The window of a bedroom: a tall one, and a small one that hangs beside it on the other side in the next room. */
function room(m: Mason, c: number, y: number, s: number): void {
  const lit = late(m, 2)
  pane(m, c + s * 0.55, 1.05, { y0: y + 0.4, y1: y + 2.25 }, 0.05, lit)
  closer(m, 1, () => pane(m, c - s * 0.55, 1.05, { y0: y, y1: y + 1.35 }, 0.05, lit))
}

const COLUMNS = 29, BANDS = 9
function river(m: Mason): void {
  const l = long(RIVER), bay = l / (COLUMNS + 0.5), start = bay * 0.35, at = (i: number, d = 0): Point => spot(RIVER, i <= 0 ? 0 : Math.min(start + i * bay, l), d)
  faced(m, RIVER, PORCH, TOP)
  for (let i = 0; i < COLUMNS; i += 1) {
    const w = m.at(at(i), at(i + 1)), c = w / 2
    pane(m, c, w * 0.94, STRIP, 0.05, late(m, 3))
    closer(m, 2, () => { for (const u of [-0.25, 0.25]) m.panel(c + u * w - 0.05, c + u * w + 0.05, STRIP.y0, STRIP.y1, 0.1, WHITE) })
    BEDS.forEach((y, j) => {
      if (i < BANDS) pane(m, c, w * 0.84, { y0: y + 0.4, y1: y + 1.45 }, 0.05, late(m, 2))
      else if (j) room(m, c, y, i % 2 ? 1 : -1)
      // The last three of the lowest floor open on a terrace cut out of the corner.
      else if (i < COLUMNS - 3) pane(m, c, 2.1, { y0: y, y1: y + 1.35 }, 0.05, late(m, 2))
      else m.panel(0, w, y - 0.3, y + 1.9, 0.05, DARK)
    })
  }
  // The porch: glass set back behind pillars, and to the west a low white block in it with a terrace on top.
  for (let i = 0; i < COLUMNS; i += 2) {
    const w = m.at(at(i, -IN), at(Math.min(i + 2, COLUMNS + 1), -IN))
    if (i < 8) pane(m, w / 2, w, { y0: 3.9, y1: PORCH }, 0, 0.5)
    else pane(m, w / 2, w, { y0: 0, y1: PORCH }, 0, 0.72 + 0.2 * m.random())
    closer(m, 2, () => { for (const y of [2.4, 4.8]) if (i >= 8 || y > 4) m.panel(0, w, y - 0.05, y + 0.05, 0.05, DARK); m.panel(w / 2 - 0.05, w / 2 + 0.05, i < 8 ? 3.9 : 0, PORCH, 0.05, DARK) })
    if (i >= 8) { m.at(at(i), at(i + 1)); m.block(-0.35, 0.35, 0, PORCH, -0.9, -0.1, WHITE) }
    else {
      const f = m.at(at(i), at(i + 2))
      m.panel(0, f, 0, 3.9, 0, WHITE)
      m.slab([at(i, -IN), at(i), at(i + 2), at(i + 2, -IN)].reverse(), 3.9, WHITE)
      closer(m, 1, () => { for (const u of [0.25, 0.75]) pane(m, u * f, 2.4, { y0: 1.7, y1: 2.8 }, 0.05, late(m, 3)) })
      closer(m, 2, () => m.railing(0, f, 3.9, 1, -0.3, -0.25, NET))
    }
  }
  const [a, b] = [at(8), at(8, -IN)], side = m.at(a, b)
  m.panel(0, side, 0, 3.9, 0, WHITE)
  // The two ends of the porch, as seen from inside it.
  const near = m.at(spot(RIVER, 0), spot(RIVER, 0, -IN))
  m.panel(0, near, 3.9, PORCH, 0, WHITE)
  const far = m.at(spot(RIVER, l, -IN), spot(RIVER, l))
  m.panel(0, far, 0, PORCH, 0, WHITE)
  // The canopies of its two doors.
  closer(m, 1, () => { for (const [i, n] of [[23, 3], [9, 2]] as const) { const w = m.at(at(i), at(i + n)); m.block(0, w, 3.1, 3.7, -IN, 1.4, DARK) } })
  // Its name, on the bands of windows of the west.
  closer(m, 2, () => {
    const w = m.at(RIVER[0]!, RIVER[1]!), y = BEDS[4]! - 1.45
    lettering(m, 'HOSPITAL GENERAL', w * 0.31, y, 1.15, 0.12, GREEN, 0.84, true)
    lettering(m, 'REINA SOFIA', w * 0.8, y, 1.15, 0.12, GREY, 0.84, true)
  })
}

const STAIR = [8, 11] as const
function avenue(m: Mason): void {
  const l = m.at(AVENUE[0]!, AVENUE[1]!), from = 4.2, bay = (l - from - 3.4) / 23, u = (i: number): number => from + i * bay
  m.panel(0, l, 0, TOP, 0, STONE)
  for (let i = 0; i < 23; i += 1) BEDS.forEach((y, j) => {
    const c = u(i + 0.5)
    if (i < 2 || i === 22) pane(m, c, 1.05, { y0: y, y1: y + 2.25 }, 0.05, late(m, 2))
    else if (j || i > 7) room(m, c, y, i % 2 ? -1 : 1)
    else pane(m, c, 2.1, { y0: y, y1: y + 1.9 }, 0.05, late(m, 2))
  })
  m.panel(0.2, u(0.2), BEDS[0]! - 0.3, BEDS[0]! + 1.9, 0.05, DARK)
  // Glass to the ground at the corner, and rows of small windows to the stairs and past them.
  for (let i = 0; i < STAIR[0]; i += 1) pane(m, u(i + 0.5), bay * 0.94, STRIP, 0.05, late(m, 3))
  pane(m, 3.2, 5.6, { y0: 0.4, y1: PORCH - 0.3 }, 0.05, 0.8)
  pane(m, 9.2, 5.2, { y0: 0.4, y1: PORCH - 0.3 }, 0.05, 0.66)
  closer(m, 1, () => {
    for (let i = 2; i < STAIR[0]; i += 1) { pane(m, u(i + 0.5), bay * 0.9, { y0: 4.6, y1: PORCH - 0.3 }, 0.05, late(m, 3)); pane(m, u(i + 0.5), bay * 0.9, { y0: 1.8, y1: 2.8 }, 0.05, late(m, 3)) }
    for (let i = STAIR[1]; i < 23; i += 1) for (const y of [1.8, 5.4, 9.3]) pane(m, u(i + 0.5), bay * 0.86, { y0: y, y1: y + 1.1 }, 0.05, late(m, 3))
  })
  const [a, b] = [u(STAIR[0]) + 0.6, u(STAIR[1]) - 0.6]
  m.box(a, b, 0, 11.6, 0, 1.4, STONE)
  closer(m, 1, () => { for (const y of [1.6, 5.8, 9.4]) pane(m, a + 3.4, 4, { y0: y, y1: y + 1.1 }, 1.45, 0.7) })
}

function back(m: Mason): void {
  const end = m.at(AVENUE[1]!, BACK[0]!)
  m.panel(0, end, 0, TOP, 0, STONE)
  for (let i = 0; i < 7; i += 1) pane(m, end * 0.45, 0.9, { y0: 4.6 + i * FLOOR, y1: 6.5 + i * FLOOR }, 0.05, late(m, 3))
  const w = m.at(BACK.at(-1)!, RIVER[0]!)
  m.panel(0, w, 0, TOP, 0, STONE)
  for (let i = 0; i < 6; i += 1) pane(m, w * 0.48, 0.9, { y0: 8.6 + i * FLOOR, y1: 10.5 + i * FLOOR }, 0.05, late(m, 3))
  for (let k = 0; k + 1 < BACK.length; k += 1) {
    const l = m.at(BACK[k]!, BACK[k + 1]!), n = Math.max(1, Math.round(l / 8.4))
    m.panel(0, l, 0, TOP, 0, STONE)
    // It is what looks to the centre, from a kilometre: without them, a blank wall sixty metres long.
    for (let i = 0; i < n; i += 1) for (let j = 0; j < 6; j += 1) pane(m, ((i + 0.5) * l) / n, (l / n) * 0.8, { y0: 9.2 + j * FLOOR, y1: 10.3 + j * FLOOR }, 0.05, late(m, 3))
    closer(m, 2, () => { for (let i = 0; i < n; i += 1) for (const o of [0.3, 0.5, 0.7]) m.panel(((i + o) * l) / n - 0.15, ((i + o) * l) / n + 0.15, 9.2, 10.3 + 5 * FLOOR, 0.1, WHITE) })
  }
}

/** A roof that goes up from its front, over the points `s` along a line and as deep as each says: dark metal with rows of panels, closed at the back and at the ends. */
function lean(m: Mason, line: readonly Point[], cuts: readonly Point[], rows: readonly Point[]): void {
  const up = (s: number, d: number, more = 0): Local => { const [x, z] = spot(line, s, 1.1 - d); return [x, EAVES + d * RISE + more, z] }
  m.at([0, 0], [1, 0])
  const last = cuts.length - 1
  cuts.forEach(([s1, d1], i) => {
    if (!i) return
    const [s0, d0] = cuts[i - 1]!, low = (p: Local): Local => [p[0], TOP - 0.05, p[2]]
    m.quad(up(s0, 0), up(s1, 0), up(s1, d1), up(s0, d0), ROOF)
    m.quad(low(up(s0, 0)), low(up(s1, 0)), up(s1, 0), up(s0, 0), DARK)
    m.quad(low(up(s1, d1)), low(up(s0, d0)), up(s0, d0), up(s1, d1), DARK)
    closer(m, 2, () => { const wall = (s: number): Local => { const [x, z] = spot(line, s); return [x, TOP - 0.05, z] }; m.quad(wall(s0), wall(s1), low(up(s1, 0)), low(up(s0, 0)), DARK) })
    if (i === 1) m.quad(low(up(s0, d0)), low(up(s0, 0)), up(s0, 0), up(s0, d0), DARK)
    if (i === last) m.quad(low(up(s1, 0)), low(up(s1, d1)), up(s1, d1), up(s1, 0), DARK)
    for (const [r0, r1] of rows) if (m.random() > 0.12) m.quad(up(s0 + 0.2, r0 * d0, 0.12), up(s1 - 0.2, r0 * d1, 0.12), up(s1 - 0.2, r1 * d1, 0.12), up(s0 + 0.2, r1 * d0, 0.12), CELLS)
  })
}

const PANELS: readonly Point[] = [[0.05, 0.2], [0.24, 0.42], [0.46, 0.6], [0.64, 0.8], [0.84, 0.96]]
function roofs(m: Mason): void {
  const l = long(AVENUE), w = long(RIVER)
  m.slab([...RIVER, ...AVENUE.slice(1), ...BACK].reverse(), TOP, WHITE)
  lean(m, RIVER, [[0, 16.2], [9, 16.6], [18, 17], [27, 17.6], [36, 18.2], [45, 18.8], [54, 19.4], [62, 20], [69, 20.4]], PANELS)
  lean(m, RIVER, [[69, 5.5], [78, 5.5], [w - 2, 5.5]], [[0.12, 0.46], [0.54, 0.9]])
  // The lifts that come up to the platform.
  m.at([682.6, 203.6], [689.6, 201.6])
  m.block(0, 7, TOP, TOP + 3.4, -8.6, 0, WHITE)
  m.slab([[682.6, 203.6], [689.6, 201.6], [687.2, 193.3], [680.2, 195.3]], TOP + 3.4, WHITE)
  lean(m, AVENUE, [[2, 7], [14, 7], [24, 13], [34, 18.4], [46, 18.4], [58, 18.4], [70, 18.4], [82, 18.4], [l - 12, 18.4], [l, 4]], PANELS)
}

const CENTRE: Point = [707.4, 198], R = 14, DECK = TOP + 3.9
/** A drop of concrete held over the corner, clean of snow, with its cross, its ring of lights and its net. */
function helipad(m: Mason): void {
  const round = (r: number, n: number): Point[] => Array.from({ length: n }, (_, i): Point => { const a = (i / n) * 2 * Math.PI; return [CENTRE[0] + r * Math.cos(a), CENTRE[1] + r * Math.sin(a)] })
  // From the east round by the river to the west, and to the two points of the north.
  const drop: Point[] = [...round(R, 28).filter(([x, z]) => z > CENTRE[1] - 2 || (x > CENTRE[0] && z > CENTRE[1] - 8)), [689.7, 192], [713.7, 180.7]]
  const about = (p: Point): number => Math.atan2(p[1] - CENTRE[1], p[0] - CENTRE[0]), ring = drop.sort((a, b) => about(b) - about(a))
  m.slab(ring, DECK, PAD, 0.72)
  for (const [a, b] of sides(ring)) { const l = m.at(a, b); m.panel(0, l, DECK - 0.7, DECK, 0, PAD) }
  m.at([0, 0], [1, 0])
  m.turned(...CENTRE, TOP - 0.1, [[9.5, 0], [9.5, 2.3], [12.9, 3.25]], DARK, 16)
  const y = DECK + 0.06, c = CENTRE
  for (const [a, b] of [[1.3, 4.2], [4.2, 1.3]] as const) m.slab([[c[0] - a, c[1] + b], [c[0] + a, c[1] + b], [c[0] + a, c[1] - b], [c[0] - a, c[1] - b]], a > b ? y : y + 0.03, PAINTED, 0.72)
  closer(m, 1, () => {
    const inner = round(11.6, 28), outer = round(12.2, 28)
    inner.forEach((p, i) => { const q = inner[(i + 1) % 28]!, s = outer[(i + 1) % 28]!, t = outer[i]!; m.quad([p[0], y, p[1]], [q[0], y, q[1]], [s[0], y, s[1]], [t[0], y, t[1]], PAINTED) })
    for (const [x, z] of round(13.4, 14)) { m.turned(x, z, DECK, [[0.24, 0], [0.24, 0.07], [0.15, 0.09]], DARK, 8); m.turned(x, z, DECK + 0.08, [[0.14, 0], [0.13, 0.10], [0.07, 0.17], [0, 0.18]], LIGHT, 8) }
    // The net leans out all round.
    for (const [a, b] of sides(ring)) { const l = m.at(a, b); m.quad([0, DECK - 0.4, 0], [l, DECK - 0.4, 0], [l, DECK + 0.5, 1.4], [0, DECK + 0.5, 1.4], NET) }
  })
  closer(m, 2, () => { m.at([0, 0], [1, 0]); m.turned(692.5, 200.5, TOP, [[0.09, 0], [0.06, 7]], WHITE, 5); m.turned(692.5, 200.5, TOP + 6.6, [[0.3, 0], [0.22, 0.5]], RED, 6) })
}
