/**
 * The museum of Ramón Gaya in the Plaza de Santa Catalina: a town house of four floors, pale
 * yellow with white pilasters and dark shutters over a foot of grey marble. The plan and its
 * lower terrace are the cadastre's, the tiles are off the aerial photograph, and the heights
 * by eye. From the square its three doors have been counted, and the balconies over them; two
 * trees hide half of it. The side to the east is seen only at a slant and the west not at
 * all: both are taken from the front. Its name is on no photograph and is not drawn.
 */
import { type Mason, type Opening, paint, type Point } from './mason'
import { flat, hut, late, lifts, light, pane, pipes } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const YELLOW = paint(0xe3cf98, 'plaster'), WHITE = paint(0xece5d3, 'plaster'), MARBLE = paint(0x8a93a0, 'ashlar'), SHUTTER = paint(0x43342a, 'wood'), JOINT = paint(0xb7a676, 'plaster'), TILE = paint(0xb87048, 'tile'), TILE_RED = paint(0xa75a3e, 'tile'), GREY = paint(0xb0aca2, 'plaster'), PALE = paint(0xd9cdb0, 'plaster'), DARK = paint(0x2a2c2e, 'plaster')
const GROUND = 4.7, FIRST = 8.7, SECOND = 12.1, EAVES = 14.5
const f = new Frame([-374.4, -80], [-360.3, -83.2]), L = f.length, EAST: Point = [18.2, -13]

export function gaya(m: Mason): void {
  m.flood = { colour: [0.66, 0.5, 0.31], from: [0], reach: 6 }
  front(m, m.at(f.at(0, 0), f.at(L, 0)), [2.9, L / 2, L - 2.9], true)
  const l = m.at(f.at(L, 0), f.at(...EAST))
  front(m, l, [1.9, 5.2, 8.5, 11.7], false)
  front(m, m.at(f.at(-0.3, -5.4), f.at(0, 0)), [2.7], false)
  m.flood = { colour: [0.3, 0.22, 0.13], from: [0], reach: 4.5 }
  rest(m)
  roofs(m)
}

function front(m: Mason, l: number, bays: readonly number[], doors: boolean): void {
  const ground = bays.map((u): Opening => doors ? { u, y0: 0.1, y1: 3.4, w: 1.7, depth: 0.35, joinery: DARK } : { u, y0: 1.7, y1: 3.4, w: 1, depth: 0.3, joinery: SHUTTER })
  m.wall(0, l, 0, GROUND, 0, YELLOW, ground)
  let from = 0
  for (const u of doors ? [...bays, l + 1] : [l + 1]) { m.box(from, Math.min(l, u - 1), 0, 1.4, 0, 0.09, MARBLE); from = u + 1 }
  m.wall(0, l, GROUND, FIRST, 0, YELLOW, bays.map((u): Opening => ({ u, y0: 5.05, y1: 7.8, w: 1.25, depth: 0.3, joinery: SHUTTER })))
  m.wall(0, l, FIRST, SECOND, 0, YELLOW, bays.map((u): Opening => ({ u, y0: 9.05, y1: 11.4, w: 1.2, depth: 0.3, joinery: SHUTTER })))
  m.panel(0, l, SECOND, EAVES, 0, YELLOW)
  m.box(0, l, GROUND - 0.12, GROUND + 0.14, 0, 0.14, WHITE)
  m.cornice(0, l, EAVES - 0.35, 0.45, 0.5, WHITE)
  for (const u of bays) {
    m.balcony(u, 2.2, GROUND + 0.38, 0.6, 0, WHITE); m.balcony(u, 1.8, FIRST + 0.34, 0.35, 0, WHITE)
    pane(m, u, 1, { y0: 12.6, y1: 13.7 }, 0.04, late(m, 5))
    closer(m, 1, () => {
      m.box(0, l, SECOND, SECOND + 0.16, 0, 0.1, WHITE)
      for (const [y0, y1, w] of [[5.05, 7.8, 1.25], [9.05, 11.4, 1.2]] as const) for (const s of [-1, 1]) { const a = u + s * (w / 2 + 0.33); m.box(a - 0.31, a + 0.31, y0, y1, 0, 0.07, SHUTTER) }
      for (const [y, w] of [[8, 1.9], [11.6, 1.8]] as const) m.mould(u - w / 2, u + w / 2, y, [[0, 0], [0.2, 0.14], [0.2, 0.22]], WHITE)
    })
  }
  // White pilasters at the corners and, on the front, between its bays.
  for (const u of [0.35, l - 0.35, ...(doors ? bays.slice(1).flatMap((b, i) => { const c = (b + bays[i]!) / 2; return [c - 0.45, c + 0.45] }) : bays.slice(1).map((b, i) => (b + bays[i]!) / 2))]) m.box(u - 0.27, u + 0.27, GROUND + 0.14, EAVES - 0.35, 0, 0.1, WHITE)
  closer(m, 2, () => { for (let y = 1.9; y < GROUND - 0.3; y += 0.48) { let a = 0; for (const u of [...bays, l + 1]) { m.panel(a, Math.min(l, u - 0.95), y, y + 0.05, 0.02, JOINT); a = u + 0.95 } } })
}

/** The walls to the neighbours, and those that go up round the terrace. */
function rest(m: Mason): void {
  const N: readonly Point[] = [EAST, [7.7, -15.1], [7.8, -16.9], [-1, -17.6], [-0.7, -12.1]]
  for (let i = 0; i + 1 < N.length; i += 1) { const l = m.at(f.at(...N[i]!), f.at(...N[i + 1]!)); lifts(m, 0, l, 0, EAVES, PALE); if (l > 4) for (const y of [5.6, 9, 12.3]) for (let k = 0; k < 2; k += 1) light(m, ((k + 0.5) * l) / 2, 1, y, y + 1.5, 5) }
  let l = m.at(f.at(-0.7, -12.1), f.at(-0.3, -5.4))
  lifts(m, 0, l, 0, 12, YELLOW); m.back(0, l, 11, 12, -0.25, YELLOW); m.quad([0, 12, 0], [l, 12, 0], [l, 12, -0.25], [0, 12, -0.25], WHITE)
  for (const y of [5.4, 9]) for (const u of [1.8, 4.9]) light(m, u, 1.1, y, y + 1.9, 4)
  flat(m, f, [[-0.3, -5.4], [7.7, -5.2], [7.7, -12.1], [-0.7, -12.1]], 11, GREY, 0.9)
  for (const [a, b] of [[[7.7, -5.2], [-0.3, -5.4]], [[7.7, -12.1], [7.7, -5.2]], [[-0.7, -12.1], [7.7, -12.1]]] as const) { l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1])); m.panel(0, l, 11, EAVES, 0, PALE); light(m, l / 2, 1.6, 11.3, 13.3, 2) }
  flat(m, f, [[-0.7, -12.1], [7.7, -12.1], [7.8, -16.9], [-1, -17.6]], EAVES - 0.1, GREY, 0.9)
  hut(m, f, [1.2, 4, -9.8, -7.6], 11, 11.9, GREY, paint(0xdedbd2, 'plaster'))
  l = m.at(f.at(...EAST), f.at(7.7, -15.1)); pipes(m, [0.4, l - 0.4], 0, EAVES)
}

function roofs(m: Mason): void {
  const e = EAVES + 0.08, r = 16.3
  // Along the square, one ridge; behind it to the east, another across.
  f.slope(m, [[-0.4, e, 0.5], [L + 0.4, e, 0.5], [L + 1.5, r, -3.2], [-0.5, r, -3.2]], TILE)
  f.slope(m, [[-0.7, e, -5.3], [16.4, e, -5.3], [L + 1.5, r, -3.2], [-0.5, r, -3.2]], TILE_RED)
  m.at(f.at(-0.3, -5.4), f.at(0, 0)); m.quad([0, e, 0], [5.4, e, 0], [2.2, r, 0], [2.2, r, 0], YELLOW)
  m.at(f.at(L, 0), f.at(16, -5.4)); m.quad([0, e, 0], [5.5, e, 0], [3.3, r, 0], [3.3, r, 0], YELLOW)
  f.slope(m, [[7.6, e, -5.2], [7.6, e, -15.1], [12.6, r, -14.6], [12.6, r, -3.4]], TILE_RED)
  f.slope(m, [[16.4, e, -5.2], [18.6, e, -13], [12.6, r, -14.6], [12.6, r, -3.4]], TILE)
  m.at(f.at(...EAST), f.at(7.7, -15.1)); m.quad([0, e, 0], [10.7, e, 0], [5.8, r, 0], [5.8, r, 0], PALE)
  f.comb(m, [-0.5, r, -3.2], [L + 1.5, r, -3.2], TILE)
  closer(m, 1, () => { for (const [u, d] of [[3.4, -4.2], [11.2, -8.5], [14.8, -10.2]] as const) f.chimney(m, u, d, 15, 17.1, WHITE, GREY) })
}
