/**
 * The old seminary of San Fulgencio, today a school of drama: one long pale
 * front to the river, from the bishop's palace to Hacienda, with two portals of
 * stone and four rows of small windows. Its roofs and yards are the packed
 * city's; only the fronts are drawn here, where `remade.ts` has taken those away.
 * Length and storeys are the cadastre's, and the openings, counted, share it evenly.
 */
import { heightOf, PARAPET } from '../format'
import { type Flood, type Mason, type Opening, paint, RAIL } from './mason'
import { SEMINARY } from './remade'
import { closer } from './santoDomingoKit'

const WALL = paint(0xcfaa92, 'plaster'), STONE = paint(0xd6c6a6, 'plaster'), ASHLAR = paint(0xc8b48e, 'ashlar'), DARK = paint(0x33241a, 'wood'), GATE = paint(0x51606a, 'wood'), TILE = paint(0x8a5638, 'tile')
const NIGHT: Flood = { colour: [0.5, 0.36, 0.22], from: [0], reach: 9 }
/** Its roof starts where the packed city lays it: on top of the parapet. */
const ROWS = [heightOf(1), heightOf(2) + 0.2, heightOf(3) + 0.45, heightOf(4) + PARAPET] as const
const COLUMNS = 11, PORTALS = [2, 8], ATTIC = 16

export function seminary(m: Mason): void {
  m.ledge = 0.8
  for (const [i, [ax, az, bx, bz]] of SEMINARY.entries()) {
    const l = m.at([ax, az], [bx, bz]), river = i === 0
    m.flood = NIGHT
    side(m, l, river ? COLUMNS : Math.round(l / 5.6), river ? ATTIC : Math.round(l / 4), river)
  }
  m.ledge = 0.32
}

function side(m: Mason, l: number, columns: number, attic: number, river: boolean): void {
  const [first, second, third, top] = ROWS, at = (i: number, n: number): number => ((i + 0.5) * l) / n
  const row = (n: number, y0: number, y1: number, w: number, but: readonly number[] = []): Opening[] => Array.from({ length: n }, (_, i): Opening => ({ u: at(i, n), y0, y1, w, depth: 0.3, joinery: DARK })).filter((_, i) => !but.includes(i))
  const doors = river ? PORTALS : [], ground = row(columns, 1.55, 3.45, 1.25, doors), one = row(columns, first + 0.75, first + 2.5, 1.15), two = row(columns, second + 0.8, second + 2.4, 1.1).map((o, i) => (doors.includes(i) ? { ...o, y0: o.y0 + 0.15, y1: o.y1 + 0.15, arch: 0.5 } : o)), high = row(attic, third + 0.95, third + 2.25, 0.95)
  m.wall(0, l, 0, first, 0, WALL, [...ground, ...doors.map((i): Opening => ({ u: at(i, columns), y0: 0.12, y1: 3.3, w: 2.1, arch: 1.05, depth: 0.5, back: GATE, joinery: null }))].sort((a, b) => a.u - b.u))
  m.wall(0, l, first, second, 0, WALL, one)
  m.wall(0, l, second, third, 0, WALL, two)
  m.wall(0, l, third, top, 0, WALL, high)
  // A foot of worn stone, a thin string at each floor and stone at both corners.
  const gates = [0, ...doors.flatMap((i) => [at(i, columns) - 1.95, at(i, columns) + 1.95]), l]
  for (let i = 0; i < gates.length; i += 2) m.box(gates[i]!, gates[i + 1]!, 0, 0.85, 0, 0.1, ASHLAR)
  for (const y of [first, second, third]) m.box(0, l, y - 0.12, y + 0.06, 0, 0.07, STONE)
  for (const [a, b] of [[0, 0.8], [l - 0.8, l]] as const) m.box(a, b, 0.85, top - 0.35, 0, 0.08, ASHLAR)
  for (const o of ground) { m.surround(o, 0.24, 0, 0.1, STONE); closer(m, 2, () => m.railing(o.u - 0.66, o.u + 0.66, o.y0, o.y1 - o.y0, 0, 0.12, RAIL)) }
  for (const o of [...one, ...two]) m.surround(o, 0.2, 0, 0.08, STONE)
  closer(m, 2, () => { for (const o of high) m.surround(o, 0.14, 0, 0.05, STONE) })
  // Eaves: a moulding of plaster and the last row of tiles over it.
  m.cornice(-0.3, l + 0.3, top - 0.74, 0.42, 0.5, STONE)
  m.quad([-0.5, top - 0.2, 0.75], [l + 0.5, top - 0.2, 0.75], [l + 0.5, top + 0.04, 0], [-0.5, top + 0.04, 0], TILE)
  m.panel(-0.5, l + 0.5, top - 0.32, top - 0.2, 0.75, TILE)
  if (!river) return
  portal(m, at(PORTALS[0]!, columns), false)
  portal(m, at(PORTALS[1]!, columns), true)
}

/** An arch between pilasters, and over it a window crowned in stone: the eastern one, richer, with a balcony. */
function portal(m: Mason, c: number, rich: boolean): void {
  const [first, second] = ROWS, out = 0.3
  const door: Opening = { u: c, y0: 0.12, y1: 3.3, w: 2.1, arch: 1.05 }
  m.wall(c - 1.95, c + 1.95, 0, first, 0.14, ASHLAR, [{ ...door, depth: 0.64, back: GATE, joinery: null }])
  m.surround(door, 0.28, 0.14, 0.1, STONE, false)
  for (const s of [-1, 1]) m.pilaster(c + s * 1.62, 0.44, 0.1, first - 0.35, 0.14, 0.16, STONE, 0.3)
  m.cornice(c - 2.1, c + 2.1, first - 0.38, 0.42, 0.34, STONE, out - 0.1)
  // The window, on its own order.
  const o: Opening = { u: c, y0: first + 0.3, y1: first + 2.5, w: 1.25 }
  m.surround(o, 0.34, 0, 0.18, STONE, false)
  for (const s of [-1, 1]) { m.pilaster(c + s * 1.12, 0.3, first + 0.05, second - 0.2, 0, 0.2, STONE, 0.25); closer(m, 1, () => m.palmette(c + s * 1.62, first + 0.1, 0.95, 0.1, STONE, 5)) }
  m.pediment(c - 1.4, c + 1.4, second - 0.25, 0.55, 0.05, 0.34, STONE, STONE)
  if (rich) m.balcony(c, 2.9, first + 0.12, 0.7, 0.1, STONE)
}
