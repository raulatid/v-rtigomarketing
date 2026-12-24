/**
 * What stands at the feet of the Torres Fuertes, in a mesh of its own because
 * the towers' is put away while the blog is open: the round entrance between
 * the two, the shopping centre behind it, and across the street the two halls
 * of a car dealer under their solar panels. Outlines and floors are the
 * cadastre's, the roofs those of the aerial photograph; the entrance and the
 * dealer's front were looked at from the street, and the rest is left plain.
 */
import { GLASS, type Mason, paint, type Paint, type Point } from './mason'
import { palm } from './plano'
import { inset } from './roofs'
import { closer, type Local } from './santoDomingoKit'

const CREAM = paint(0xe2d3b4, 'plaster'), BLUE = paint(0x173a80, 'curtain'), LAMP = paint(0xd8c8a4, 'glow'), ROOMS = [0x131419, 0x2b2823, 0x474034, 0x615746].map((hex) => paint(hex, 'glow')), STEEL = paint(0x4a4f55, 'iron'), GRAVEL = paint(0xb9a888, 'plaster'), PAVED = paint(0x86705f, 'plaster')
const SHEET = paint(0xdfe2e4, 'plaster'), FASCIA = paint(0x8d939b, 'plaster')
/** Said as light, though dim: no snow stays on them, and they do not turn as white as the sky they would mirror. */
const CELLS = paint(0x0c1120, 'glow'), WATER = paint(0x12323f, 'glow')
const base = (floor: number): number => (floor ? 1.15 + 3.05 * floor : 0)

// All of them go against the clock on a map: of each wall, its left end first.
const ROUND: readonly Point[] = [[889.6, -799.8], [893.2, -779.8], [894.9, -776.3], [897.5, -773.2], [900.8, -770.9], [904.7, -769.7], [908.6, -769.3], [927, -774]]
const GAP: readonly [Point, Point] = [[921, -786], [906, -800]]
const MALL: readonly Point[] = [[883.8, -829], [886.4, -815.4], [889.6, -799.8], GAP[1], GAP[0], [924, -792.7], [916.1, -833.7], [923.9, -835.2], [934.9, -837.2], [947.4, -839.6], [948.5, -841.2], [947.5, -846.2], [923.3, -851.9], [899.9, -857.4]]
const SHOPS: readonly Point[] = [[924, -792.7], [938.1, -796.3], [941.7, -777.8], [961.7, -782.9], [956.6, -809.6], [940.2, -806.4], [934.6, -835.4], [916.1, -833.7]]
const YARD: readonly Point[] = [[930.1, -803], [936.6, -804.2], [931, -832.9], [924.6, -831.7]]
const ANNEXE: readonly Point[] = [[961.7, -782.9], [973, -785.8], [963.5, -848], [947.5, -846.2], [948.5, -841.2], [951, -838.6], [956.6, -809.6]]
const RIDGE = 7.4, HALL = base(2) + 0.6

export function atalayas(m: Mason): void {
  entrance(m)
  m.flood = { colour: [0.34, 0.27, 0.19], from: [0], reach: 9 }
  centre(m)
  m.flood = { colour: [0, 0, 0], from: [0], reach: 9 }
  workshop(m)
  showroom(m)
  m.at([0, 0], [1, 0])
}

function world(m: Mason): void { m.at([0, 0], [1, 0]) }
/** Lit from inside, no two bays alike and some already dark; from close by, the line of lamps along the ceiling. */
function shopfront(m: Mason, l: number, y0: number, y1: number, bay: number): void {
  const n = Math.max(1, Math.round(l / bay))
  for (let k = 0; k < n; k += 1) {
    const i = Math.floor(m.random() * ROOMS.length), u0 = (k * l) / n, u1 = ((k + 1) * l) / n, sill = y0 + 0.9 + 0.5 * m.random()
    m.panel(u0, u1, y0, sill, -0.02, ROOMS[Math.max(0, i - 1)]!)
    m.panel(u0, u1, sill, y1, -0.02, ROOMS[i]!)
    if (i) closer(m, 2, () => m.panel(u0 + 0.15, u1 - 0.15, y1 - 0.42, y1 - 0.3, 0, LAMP))
  }
}
/** A flat roof and the inner side of its parapet; the outer goes with each wall. */
function deck(m: Mason, ring: readonly Point[], y: number, p: Paint): void {
  world(m)
  m.slab(ring, y, p, 0.8)
}
function parapet(m: Mason, a: Point, b: Point, y: number, p: Paint, h = 0.9): void {
  const l = m.at(a, b)
  m.block(0, l, y + h - 0.16, y + h, -0.25, 0.08, p)
  m.quad([l, y, -0.22], [0, y, -0.22], [0, y + h - 0.16, -0.22], [l, y + h - 0.16, -0.22], p)
}

function entrance(m: Mason): void {
  const top = base(3)
  m.flood = { colour: [0.62, 0.5, 0.35], from: [0], reach: 9 }
  ROUND.slice(1).forEach((b, i) => {
    const l = m.at(ROUND[i]!, b)
    m.panel(0, l, 0, 0.35, 0, CREAM)
    shopfront(m, l, 0.35, 4, 3.4)
    m.box(-0.04, l + 0.04, 4, 5.7, 0, 0.3, CREAM)
    m.panel(0, l, 5.7, 7.9, 0, BLUE, 0.3)
    m.box(-0.04, l + 0.04, 7.9, top + 0.75, 0, 0.3, CREAM)
    closer(m, 1, () => { for (let k = 0, n = Math.max(1, Math.round(l / 1.7)); k <= n; k += 1) { const u = (k * l) / n; m.box(u - 0.05, u + 0.05, 0.35, 4, 0, 0.1, STEEL) } })
    closer(m, 2, () => { m.box(0, l, 2.5, 2.58, 0, 0.08, STEEL); for (let u = 1.2; u < l; u += 1.2) m.box(u - 0.03, u + 0.03, 5.7, 7.9, 0, 0.05, STEEL) })
    parapet(m, ROUND[i]!, b, top, CREAM)
  })
  m.flood = { colour: [0, 0, 0], from: [0], reach: 9 }
  const l = m.at(...GAP)
  m.panel(0, l, base(2), top + 0.9, 0, CREAM)
  deck(m, [...ROUND, ...GAP], top, GRAVEL)
  // The square before it: planters and palms at both sides of the way in.
  closer(m, 1, () => {
    for (const [a, b] of [[[880, -760.5], [889.5, -757.6]], [[906.5, -761], [921, -764.6]]] as const) {
      const w = m.at(a, b)
      m.block(0, w, 0, 0.95, -2.2, 0, CREAM)
    }
  })
  for (const [x, z, h] of [[884.2, -760.4, 11.5], [886.6, -761, 6.4], [881.8, -761.2, 5.2], [910.2, -763.4, 11], [915.4, -764.8, 9.6]] as const) palm(m, x, z, h)
}

/** Plain, in the entrance's colours: from the avenue it has not been looked at. */
function side(m: Mason, a: Point, b: Point, y0: number, y1: number): void {
  const l = m.at(a, b)
  if (y0 < 1) {
    m.panel(0, l, 0, 0.5, 0, CREAM)
    shopfront(m, l, 0.5, 3.3, 5.2)
    m.panel(0, l, 3.3, Math.min(y1, 5.4), 0, CREAM)
    closer(m, 1, () => { for (let k = 0, n = Math.max(1, Math.round(l / 5.2)); k <= n; k += 1) { const u = (k * l) / n; m.box(u - 0.22, u + 0.22, 0, 3.3, 0, 0.12, CREAM) } })
  }
  const from = y0 < 1 ? Math.min(y1, 5.4) : y0
  if (y1 - from > 2.6) {
    m.panel(0, l, from, y1 - 1.9, 0, CREAM)
    m.panel(0, l, y1 - 1.9, y1 - 0.5, 0, BLUE, 0.3)
    m.panel(0, l, y1 - 0.5, y1, 0, CREAM)
  } else m.panel(0, l, from, y1, 0, CREAM)
  m.panel(0, l, y1, y1 + 0.9, 0, CREAM)
  parapet(m, a, b, y1, CREAM)
}

function centre(m: Mason): void {
  const [low, mid, high] = [base(1), base(2), base(3)]
  for (const i of [11, 12, 13, 0]) side(m, MALL[i]!, MALL[(i + 1) % MALL.length]!, 0, mid)
  for (const i of [9, 10]) side(m, MALL[i]!, MALL[i + 1]!, low, mid)
  deck(m, MALL, mid, PAVED)
  SHOPS.forEach((a, i) => {
    if (i === 4 || i === 5) return // against the block of offices
    side(m, a, SHOPS[(i + 1) % SHOPS.length]!, i > 5 ? mid : i === 3 ? low : 0, high)
  })
  deck(m, SHOPS, high, GRAVEL)
  for (const i of [0, 1, 2]) side(m, ANNEXE[i]!, ANNEXE[i + 1]!, 0, low)
  deck(m, ANNEXE, low, GRAVEL)
  // Glass over the yard, the pool on the terrace and the sheds by the tower.
  YARD.forEach((a, i) => m.panel(0, m.at(a, YARD[(i + 1) % 4]!), high, high + 0.5, 0, STEEL))
  deck(m, YARD, high + 0.5, CELLS)
  const round = (r: number): Point[] => Array.from({ length: 16 }, (_, i): Point => [911 + r * Math.cos((i * Math.PI) / 8), -836 - r * Math.sin((i * Math.PI) / 8)])
  closer(m, 1, () => {
    const rim = round(7.2)
    rim.forEach((a, i) => m.box(0, m.at(a, rim[(i + 1) % 16]!), mid, mid + 0.5, -0.45, 0, CREAM))
    deck(m, round(6.8), mid + 0.35, WATER)
  })
  const sheds: readonly Point[] = [[889, -831.5], [890, -819.5], [897, -819.5], [896, -831.5]]
  sheds.forEach((a, i) => m.panel(0, m.at(a, sheds[(i + 1) % 4]!), mid, mid + 3, 0, CREAM))
  deck(m, sheds, mid + 3, SHEET)
}

/** White sheet in two slopes as steep as each other, so the walls are lower the further they are from the ridge; to the north, its rows of cells. */
function workshop(m: Mason): void {
  const nw: Point = [884.8, -735], sw: Point = [878.4, -710.9], s: Point = [886.1, -709.2], se: Point = [941.9, -714.9], ne: Point = [945.6, -748.7], w: Point = [882.7, -727], e: Point = [943.7, -731.4]
  const y = ([x, z]: Point): number => RIDGE - 0.104 * Math.abs((x - w[0]) * 0.072 + (z - w[1]) * 0.9974)
  const wall = (a: Point, b: Point): void => { const l = m.at(a, b); m.quad([0, 0, 0], [l, 0, 0], [l, y(b), 0], [0, y(a), 0], SHEET) }
  const roof = (up: number, p: Paint, ...corners: readonly [Point, Point, Point, Point]): void => { const [a, b, c, d] = corners.map((q): Local => [q[0], y(q) + up, q[1]]) as [Local, Local, Local, Local]; m.quad(a, b, c, d, p, 0.2) }
  for (const [a, b] of [[nw, w], [w, sw], [sw, s], [s, se], [ne, nw]] as const) wall(a, b)
  const l = m.at(ne, nw)
  for (let u = 4; u < l - 3; u += 6) m.panel(u, u + 3.4, 3.4, 4.6, 0.02, GLASS, m.random())
  // The way in from the street, under the same roof.
  const [p, q, r, t]: readonly Point[] = [[920.8, -743.1], [920.8, -748], [912.6, -746.6], [912.6, -741.3]]
  for (const [a, b] of [[p, q], [q, r], [r, t]] as const) wall(a!, b!)
  world(m)
  roof(0, SHEET, ne, nw, w, e)
  roof(0, SHEET, s, se, e, w)
  roof(0, SHEET, sw, s, w, w)
  roof(0, SHEET, p!, q!, r!, t!)
  const row = (x0: number, z0: number, x1: number, z1: number, wide: number): void => roof(0.16, CELLS, [x0, z0], [x1, z1], [x1, z1 - wide], [x0, z0 - wide])
  row(889.2, -728.9, 936, -732.6, 3.3)
  row(895.8, -733.5, 910.5, -734.7, 1.8)
  row(910.7, -735.9, 939, -738.2, 2.7)
  row(928, -741.2, 940.4, -742.2, 1.4)
}

/** The hall by the avenue: glass to the street under a deep fascia, grey over one half and white over the other. */
function showroom(m: Mason): void {
  const ring: readonly Point[] = [[945.6, -748.7], [943.5, -729.3], [941.9, -714.9], [974.9, -715.7], [976.7, -732.4], [979, -753.9], [977.2, -755.5]]
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, front = i === 3 || i === 4 || i === 5, p = i === 3 ? FASCIA : SHEET, l = m.at(a, b)
    if (front) {
      m.panel(0, l, 0, 0.5, 0, FASCIA)
      shopfront(m, l, 0.5, 4.7, 5.2)
      m.box(-0.05, l + 0.05, 4.7, HALL + 0.6, 0, 0.45, p)
      closer(m, 1, () => { for (let k = 0, n = Math.max(1, Math.round(l / 2.6)); k <= n; k += 1) { const u = (k * l) / n; m.box(u - 0.05, u + 0.05, 0.5, 4.7, 0, 0.1, STEEL) } })
    } else m.panel(0, l, 0, HALL + 0.6, 0, p)
    parapet(m, a, b, HALL, SHEET, 0.6)
  })
  deck(m, inset(ring, 0.2), HALL, SHEET)
  const x = (from: number, z: number): number => from + (-716 - z) * 0.1
  for (let i = 0; i < 6; i += 1) {
    const l = 948.4 + i * 4.3, r = l + 3.4
    for (const [z0, z1] of [[-717.6, -731.6], [-734, -745.6 - i * 1.1]] as const) m.quad([x(l, z0), HALL + 0.35, z0], [x(r, z0), HALL + 0.35, z0], [x(r, z1), HALL + 0.35, z1], [x(l, z1), HALL + 0.35, z1], CELLS, 0.2)
  }
}
