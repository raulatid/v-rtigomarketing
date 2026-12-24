/**
 * The Biblioteca Regional (1995), as its photographs show it: to the avenue,
 * three rows of deep boxes, green and oxblood in turns between white lines; to
 * the park, white terraces on round posts before a wall of glass; and to the
 * lane a blind wall of pale stone. Plan of the cadastre; the roof and the height,
 * by its shadow, from the aerial photograph. Of the back only its end is seen in
 * one, so the rest of it is plain.
 */
import { lit } from './conventKit'
import { GLASS, type Mason, paint, type Paint } from './mason'
import { deck, hut, late, pane, UNLIT } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const GREEN = paint(0x2f4a42, 'plaster'), RED = paint(0x9c2f36, 'plaster'), WHITE = paint(0xdedcd4, 'plaster'), STONE = paint(0xc6bfb1, 'ashlar'), STEEL = paint(0x1c2422, 'iron')
const CREAM = paint(0xd6c7a8, 'plaster'), GRAVEL = paint(0xa39788, 'plaster'), MACHINE = paint(0xb9b9b4, 'metal'), CELLS = paint(0x1a212c, 'plaster'), PALE = paint(0xaebcc4, 'plaster')

/** To the avenue, from the park to the lane; `d` runs back from it, below nought. */
const f = new Frame([-784.5, -1546.4], [-809, -1576.6])
const WIDE = 38.9, DEEP = 82
/** The floors, and how far back the last one stands. */
const FLOORS = [0, 4.9, 9.9, 13.3] as const, TOP = 14, BACK = 3
/** The glass behind the terraces. */
const INSIDE = 4.2

export function library(m: Mason): void {
  m.flood = { colour: [0.95, 0.76, 0.52], from: [0, FLOORS[2]], reach: 6 }
  front(m)
  lane(m)
  terraces(m)
  end(m)
  roof(m)
}

/** One box: its coloured rim, its sides going in and the glass at the bottom of it, in a lattice of bars. */
function box(m: Mason, a: number, b: number, y0: number, y1: number, d: number, p: Paint, rim: number, sill: number, bars: number): void {
  const l = a + rim, r = b - rim, low = y0 + sill, high = y1 - (y1 - y0) * 0.2, deep = 1.3
  if (sill) m.panel(a, b, y0, low, d, y0 ? p : STONE)
  m.panel(a, b, high, y1, d, p)
  for (const [s, e] of [[a, l], [r, b]] as const) {
    m.panel(s, e, low, y0 ? high : 1.7, d, y0 ? p : STONE)
    if (!y0) m.panel(s, e, 1.7, high, d, p)
  }
  m.quad([l, low, d], [l, low, d - deep], [l, high, d - deep], [l, high, d], p, 0.5, 0.7)
  m.quad([r, low, d - deep], [r, low, d], [r, high, d], [r, high, d - deep], p, 0.5, 0.7)
  m.quad([l, high, d - deep], [r, high, d - deep], [r, high, d], [l, high, d], p, 0.5, 0.8)
  if (y0) m.quad([l, low, d], [r, low, d], [r, low, d - deep], [l, low, d - deep], p, 0.5, 0.9)
  for (let k = 0; k < 2; k += 1) pane(m, l + ((k + 0.5) * (r - l)) / 2, (r - l) / 2, { y0: low, y1: high }, d - deep, late(m, 3))
  closer(m, 1, () => {
    for (let k = 1; k < bars; k += 1) { const u = l + (k * (r - l)) / bars; m.box(u - 0.05, u + 0.05, low, high, d - deep, d - deep + 0.1, STEEL) }
    m.box(l, r, low + (high - low) * 0.68, low + (high - low) * 0.68 + 0.09, d - deep, d - deep + 0.12, STEEL)
  })
}

/** The boxes to the avenue: two rows with one line of posts, and the last one drawn back. */
function front(m: Mason): void {
  const third = WIDE / 3, l = f.stand(m, 'front', 0, WIDE, -DEEP, 0)
  lit(m, l, [0], [FLOORS[1]], 6.5, 9, 0.6)
  for (let j = 0; j < 2; j += 1) for (let i = 0; i < 3; i += 1) box(m, i * third, (i + 1) * third, FLOORS[j as 0 | 1], FLOORS[(j + 1) as 1 | 2], 0, (i + j) % 2 ? RED : GREEN, j ? 1.5 : 1.7, j ? 0.6 : 0, 5)
  for (const y of [FLOORS[1], FLOORS[2]]) m.box(0, l, y - 0.22, y + 0.22, 0, 0.3, WHITE)
  for (let i = 0; i <= 3; i += 1) m.box(Math.max(0, i * third - 0.2), Math.min(l, i * third + 0.2), 0, FLOORS[2] - 0.22, 0, 0.24, WHITE)
  const from = 1.4, wide = 34.6, n = f.stand(m, 'front', from, from + wide, -DEEP, -BACK)
  for (let i = 0; i < 3; i += 1) box(m, (i * n) / 3, ((i + 1) * n) / 3, FLOORS[2], TOP, 0, i % 2 ? RED : GREEN, 1.4, 0.7, 4)
  for (let i = 0; i <= 3; i += 1) m.box(Math.max(0, (i * n) / 3 - 0.2), Math.min(n, (i * n) / 3 + 0.2), FLOORS[2], TOP, 0, 0.24, WHITE)
  m.panel(n, WIDE - 0.6 - from, FLOORS[2], TOP, 0, GREEN)
  m.block(-0.3, n + 0.3, TOP, TOP + 0.4, -0.4, 0.3, WHITE)
  m.quad([-0.3, TOP, 0], [n + 0.3, TOP, 0], [n + 0.3, TOP, 0.3], [-0.3, TOP, 0.3], WHITE, 0.5, 0.7)
  m.weather = null
  ends(m, 0, 0, 0, FLOORS[1], GREEN)
  ends(m, 0, 0, FLOORS[1], FLOORS[2], RED)
  ends(m, from, -BACK, FLOORS[2], TOP, GREEN)
  deck(m, f, [0, WIDE, -BACK, 0], FLOORS[2] + 0.22, WHITE)
}

/** What the terraces see of those boxes: their end, and the back of what stands out beyond the glass. */
function ends(m: Mason, u: number, d: number, y0: number, y1: number, p: Paint): void {
  const l = f.stand(m, 'left', u, WIDE, d - 1.35, d)
  m.panel(0, l, y0, y1, 0, p)
  f.stand(m, 'front', u, INSIDE, -DEEP, d - 1.35)
  m.back(0, INSIDE - u, y0, y1, 0, WHITE)
}

/** Its side to the lane: the boxes turn the corner, and the rest is stone with a slit here and there. */
function lane(m: Mason): void {
  const l = f.stand(m, 'right', 0, WIDE, -DEEP, 0), turn = 4.6
  lit(m, l, [0], [FLOORS[2]], 7, 9, 0.8)
  for (const [j, p] of [RED, GREEN].entries()) {
    const y0 = FLOORS[j as 0 | 1], y1 = FLOORS[(j + 1) as 1 | 2]
    m.panel(0, turn, y0, y1, 0, p)
    pane(m, 2.3, 2.4, { y0: y0 + 1, y1: y1 - 1 }, 0.05, late(m, 3))
  }
  m.panel(turn, l, 0, FLOORS[2], 0, STONE)
  m.panel(BACK + 3, l, FLOORS[2], TOP, -0.6, STONE)
  m.panel(BACK, BACK + 3, FLOORS[2], TOP, -0.6, RED)
  for (const [y, till] of [[FLOORS[1], turn], [FLOORS[2], BACK]] as const) m.box(0, till, y - 0.22, y + 0.22, 0, 0.3, WHITE)
  m.box(BACK, l, FLOORS[2] - 0.2, FLOORS[2] + 0.2, -0.6, 0.06, STONE)
  m.block(BACK - 0.3, l, TOP, TOP + 0.4, -1, -0.5, WHITE)
  closer(m, 1, () => {
    for (let u = 12; u < l - 4; u += 8.5) for (const y of [1.2, 6, 10.6]) if (m.random() < 0.6) pane(m, u, 0.7, { y0: y, y1: y + 1.9 }, y > 10 ? -0.55 : 0.05, late(m, 4), GLASS)
  })
  m.weather = null
}

/** To the park: a floor of terrace before each floor of glass, and a wall like a blade at the far end. */
function terraces(m: Mason): void {
  const blade = 7, l = f.stand(m, 'left', INSIDE, WIDE, -DEEP, 0), bays = 11, long = l - blade
  m.panel(0, blade, 0, TOP, INSIDE, CREAM)
  for (let j = 0; j < 3; j += 1) {
    const y0 = FLOORS[j as 0 | 1 | 2] + (j ? 0.2 : 0), y1 = FLOORS[(j + 1) as 1 | 2 | 3] - 0.25
    const till = l - 1.35 - (j === 2 ? BACK : 0), wide = (till - blade) / bays
    m.panel(blade, till, y0, y1, 0, STEEL)
    for (let i = 0; i < bays; i += 1) pane(m, blade + (i + 0.5) * wide, wide - 0.5, { y0: y0 + 0.15, y1: y1 - 0.35 }, 0.06, late(m, 3))
  }
  m.quad([blade, 0, INSIDE], [blade, 0, 0], [blade, TOP, 0], [blade, TOP, INSIDE], CREAM, 0.5, 0.7)
  // The slabs reach the avenue, where the boxes cover their ends.
  for (const [y, till] of [[FLOORS[1], l - 1.35], [FLOORS[2], l - BACK]] as const) {
    m.block(blade, till, y - 0.25, y + 0.95, INSIDE - 0.35, INSIDE - 0.05, WHITE)
    m.quad([blade, y + 0.2, INSIDE - 0.3], [till, y + 0.2, INSIDE - 0.3], [till, y + 0.2, 0], [blade, y + 0.2, 0], GRAVEL)
    m.quad([blade, y - 0.25, 0], [till, y - 0.25, 0], [till, y - 0.25, INSIDE - 0.05], [blade, y - 0.25, INSIDE - 0.05], WHITE, 0.5, 0.8)
  }
  m.block(blade, l - BACK, FLOORS[3], TOP + 0.4, INSIDE - 0.35, INSIDE + 0.25, WHITE)
  m.block(0, blade, TOP, TOP + 0.4, INSIDE - 0.4, INSIDE + 0.1, WHITE)
  m.quad([blade, FLOORS[3], 0], [l - BACK, FLOORS[3], 0], [l - BACK, FLOORS[3], INSIDE + 0.25], [blade, FLOORS[3], INSIDE + 0.25], WHITE, 0.5, 0.8)
  for (let i = 0; i <= 10; i += 1) {
    const u = blade + 1.2 + (i * (long - 6)) / 10
    m.box(u - 0.25, u + 0.25, 0, FLOORS[3], INSIDE - 1.2, INSIDE - 0.7, WHITE)
  }
  closer(m, 1, () => {
    for (const y of [1, 5.8, 10.4]) for (const u of [2, 4.4]) pane(m, u, 0.5, { y0: y, y1: y + 2.6 }, INSIDE + 0.05, late(m, 4))
    for (let i = 0; i < bays * 3; i += 1) { const u = blade + (i * (long - 4.4)) / (bays * 3); m.box(u - 0.04, u + 0.04, 0, FLOORS[3] - 0.3, 0.06, 0.14, STEEL) }
  })
}

function end(m: Mason): void {
  const l = f.stand(m, 'back', 0, WIDE, -DEEP, 0)
  lit(m, l, [0], [FLOORS[2]], 7, 9, 1)
  m.panel(0, l, 0, TOP, 0, CREAM)
  m.block(0, l, TOP, TOP + 0.4, -0.4, 0.1, WHITE)
  closer(m, 1, () => { for (let i = 0; i < 6; i += 1) for (const y of [1.2, 6.1, 10.6]) pane(m, 3.6 + i * 6, 1.6, { y0: y, y1: y + 1.7 }, 0.05, late(m, 5)) })
  m.weather = null
}

/** Gravel, its skylights cut like wedges, the stairs, the machines along the lane and two beds of panels. */
function roof(m: Mason): void {
  m.flood = UNLIT
  const y = TOP
  deck(m, f, [0.2, WIDE - 0.7, -DEEP + 0.2, -BACK - 0.05], y, GRAVEL)
  hut(m, f, [19, 25.2, -33.7, -29], y, y + 2.8, CREAM, GRAVEL)
  hut(m, f, [21.4, 28.2, -69.5, -64.2], y, y + 2.6, WHITE, PALE)
  hut(m, f, [26, 29.2, -63.6, -60.4], y, y + 2.9, CREAM, GRAVEL)
  hut(m, f, [26, 32.5, -31, -21], y, y + 1.6, MACHINE, MACHINE)
  hut(m, f, [21.5, 25.5, -46.5, -42.5], y, y + 1.3, MACHINE, MACHINE)
  for (const d of [-45.9, -36.4]) f.slope(m, [[28.9, y + 0.4, d - 2.4], [28.9, y + 0.4, d + 2.4], [32.3, y + 1.4, d + 2.4], [32.3, y + 1.4, d - 2.4]], CELLS)
  closer(m, 1, () => {
    for (const [u, d] of LIGHTS) {
      const w = 1.3
      f.slope(m, [[u - w, y, d - w], [u + w, y, d - w], [u + w, y + 1.3, d + w], [u - w, y + 1.3, d + w]], PALE)
      m.at(f.at(u - w, d + w), f.at(u + w, d + w))
      m.panel(0, w * 2, y, y + 1.3, 0, WHITE)
      m.quad([w * 2, y, 0], [w * 2, y, -w * 2], [w * 2, y + 1.3, 0], [w * 2, y + 1.3, 0], WHITE)
      m.quad([0, y, -w * 2], [0, y, 0], [0, y + 1.3, 0], [0, y + 1.3, 0], WHITE)
    }
  })
}
const LIGHTS = [[17.2, -21.4], [7.2, -15.4], [10.3, -24.8], [14.5, -30.6], [22.8, -38.7], [14.3, -41.8], [17.4, -49.9], [10, -46.6], [19.4, -58.8], [9.6, -57.8], [24.2, -75.4], [16.1, -72.9], [9.5, -71.9], [7.2, -65.9], [4, -69.6], [4.5, -77.1]] as const
