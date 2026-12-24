/**
 * The swimming hall by the old artillery barracks: one long roof of sea green that
 * rises and falls in waves over a white wall, with the ends of its wooden beams
 * under the eaves, and a terrace of parasols to the west. Its outline, where the
 * crests are (by how the sun lights them) and its height (by its shadow) are off
 * the aerial photograph; the east and the door from the street. How deep the waves
 * are, the height of the terrace and the walls to the west and the north are a guess.
 */
import { type Mason, paint, type Point, sides } from './mason'
import { late, pane, UNLIT } from './publicKit'
import { closer, Frame, type Local } from './santoDomingoKit'

const SEA = paint(0x7fae9f, 'plaster'), EDGE = paint(0x2f7d6c, 'plaster'), WALL = paint(0xd5cfc2, 'plaster'), BEAM = paint(0x7c3322, 'wood'), PAVE = paint(0x9b9185, 'plaster'), BRICKISH = paint(0xa5452d, 'plaster'), CANVAS = paint(0xe6e2d8, 'plaster')

/** Along the straight edge of the west, from the north to the south; `d` goes out to the terrace, and the hall is below nought. */
const f = new Frame([-678.6, 676.9], [-635.7, 756.4])
const LONG = 90.3, IN = 1.3, DECK = 4
/** The crests and the troughs of the wave: where, and how high. */
const WAVE: readonly Point[] = [[-12.5, 7.2], [7, 9], [30, 7.35], [42.5, 8.35], [58.5, 6.9], [70, 8.05], [76, 7.3], [86, 8.85], [LONG + 0.1, 8.35]]
/** Its edge to the east. */
const EAST: readonly Point[] = [[-12.5, 48.4], [2.2, 41.9], [15.6, 37.9], [31.3, 35.1], [48.8, 33.9], [68.8, 34.7], [LONG + 0.1, 36.2]]
const TERRACE: readonly Point[] = [[-684.1, 681.7], [-683.3, 686.3], [-679.7, 699.3], [-673.9, 712.3], [-666, 728.2], [-655.9, 744.1], [-645.1, 760.7], [-635.7, 756.4], [-678.6, 676.9]]
const PARASOLS: readonly Point[] = [[-666.3, 718.4], [-662.7, 715.9], [-660.9, 728.5], [-657.3, 726.8], [-654.2, 725], [-654.4, 736.2], [-651.6, 741.2], [-649.5, 733.3], [-647.2, 737.6]]

/** The value at `s` of a list of points, on straight lines or, `soft`, level at each of them. */
function along(list: readonly Point[], s: number, soft = false): number {
  const i = Math.min(Math.max(list.findIndex(([at]) => at > s), 1), list.length - 1), [a, y] = list[i - 1]!, [b, z] = list[i]!, t = Math.min(Math.max((s - a) / (b - a), 0), 1)
  return y + (z - y) * (soft ? (1 - Math.cos(Math.PI * t)) / 2 : t)
}
const height = (s: number): number => along(WAVE, s, true)
/** Where the roof starts and ends at `s`: the north cuts it aslant. */
const west = (s: number): number => (s < 0 ? s * 3.71 : 0), east = (s: number): number => -along(EAST, s)
const STEPS = Array.from({ length: 35 }, (_, i) => (i < 5 ? -12 + i * 3 : ((i - 4) * LONG) / 30))

/** The walls stand in from the two ends of the roof. */
const NORTH = -11.4, SOUTH = LONG - 2.4
const inside = (s: number): number => Math.min(Math.max(s, NORTH), SOUTH)

export function inacua(m: Mason): void {
  m.flood = UNLIT
  roof(m)
  for (let i = 0; i + 1 < STEPS.length; i += 1) toEast(m, inside(STEPS[i]!), inside(STEPS[i + 1]!), i)
  // The other three: white to the north, glass over the terrace, and the door.
  const cut: readonly Point[] = [[-12, -44.5 + IN], [0, -IN]], tip = m.at(f.at(NORTH, east(NORTH) + IN), f.at(NORTH, along(cut, -12)))
  m.panel(0, tip, 0, height(NORTH) - 0.3, 0, WALL)
  for (let i = 0; i < 4; i += 1) {
    const s0 = -12 + i * 3, s1 = s0 + 3, on = (s: number): Point => [s + 0.6, along(cut, s)], l = m.at(f.at(...on(s0)), f.at(...on(s1)))
    m.quad([0, 0, 0], [l, 0, 0], [l, height(s1) - 0.3, 0], [0, height(s0) - 0.3, 0], WALL)
  }
  for (let i = 4; i + 1 < STEPS.length; i += 1) {
    const s0 = Math.max(STEPS[i]!, NORTH + 12), s1 = inside(STEPS[i + 1]!), l = m.at(f.at(s0, -IN), f.at(s1, -IN))
    m.quad([0, 0, 0], [l, 0, 0], [l, height(s1) - 0.3, 0], [0, height(s0) - 0.3, 0], WALL)
    pane(m, l / 2, l - 0.4, { y0: DECK + 0.2, y1: 6.2 }, 0.05, late(m, 3))
  }
  door(m)
  terrace(m)
}

/** One piece from edge to edge for every three metres, that takes the light as a curve, and its green border. */
function roof(m: Mason): void {
  const spot = (s: number, d: number, down = 0): Local => { const [x, z] = f.at(s, d); return [x, height(s) - down, z] }
  const way = f.at(1, 0), zero = f.at(0, 0), ax = way[0] - zero[0], az = way[1] - zero[1]
  const normal = (s: number): Local => { const g = (height(s + 0.4) - height(s - 0.4)) / 0.8, l = Math.hypot(g, 1); return [(-g * ax) / l, 1 / l, (-g * az) / l] }
  m.at([0, 0], [1, 0])
  for (let i = 0; i + 1 < STEPS.length; i += 1) {
    const s0 = STEPS[i]!, s1 = STEPS[i + 1]!, n0 = normal(s0), n1 = normal(s1)
    m.quad(spot(s0, west(s0)), spot(s1, west(s1)), spot(s1, east(s1)), spot(s0, east(s0)), SEA, 0.5, 1, [n0, n1, n1, n0])
    const rim = (a: Local, b: Local): void => m.quad([a[0], a[1] - 0.35, a[2]], [b[0], b[1] - 0.35, b[2]], b, a, EDGE)
    rim(spot(s1, east(s1)), spot(s0, east(s0)))
    rim(spot(s0, west(s0)), spot(s1, west(s1)))
    // The underside of the eaves, for who comes low.
    closer(m, 2, () => {
      m.quad(spot(s1, east(s1), 0.35), spot(s1, east(s1) + IN, 0.35), spot(s0, east(s0) + IN, 0.35), spot(s0, east(s0), 0.35), WALL, 0.5, 0.6)
    })
  }
  const end = LONG, far = STEPS[0]!
  m.quad(spot(end, west(end), 0.35), spot(end, east(end), 0.35), spot(end, east(end)), spot(end, west(end)), EDGE)
  m.quad(spot(far, east(far), 0.35), spot(far, west(far), 0.35), spot(far, west(far)), spot(far, east(far)), EDGE)
}

/** The wall that everybody sees: a line of windows behind the plants, and the beams that come out of it under the roof. */
function toEast(m: Mason, s0: number, s1: number, i: number): void {
  const l = m.at(f.at(s1, east(s1) + IN), f.at(s0, east(s0) + IN))
  m.quad([0, 0, 0], [l, 0, 0], [l, height(s0) - 0.3, 0], [0, height(s1) - 0.3, 0], WALL)
  pane(m, l / 2, i % 2 ? l : l - 0.5, { y0: 1.5, y1: 3.4 }, 0.05, late(m, 2))
  if (i % 2) closer(m, 1, () => m.box(-0.12, 0.12, height(s1) - 1.15, height(s1) - 0.35, 0, IN - 0.15, BEAM))
}

/** To the south, under a deeper eave: glass, and the red panel of its sign, without a word on it. */
function door(m: Mason): void {
  const back = SOUTH, l = m.at(f.at(back, -IN), f.at(back, east(back) + IN)), y = height(back) - 0.3
  m.panel(0, l, 0, y, 0, WALL)
  pane(m, l * 0.62, l * 0.6, { y0: 4.4, y1: 6.6 }, 0.05, late(m, 2))
  pane(m, l * 0.62, 7, { y0: 0.1, y1: 3 }, 0.05, 0.9)
  m.panel(1, l * 0.26, 4.2, 7, 0.08, BRICKISH)
  closer(m, 1, () => { for (let k = 0; k < 9; k += 1) m.panel(l * (0.32 + k * 0.075) - 0.08, l * (0.32 + k * 0.075) + 0.08, 4.4, 6.6, 0.1, BEAM) })
}

function terrace(m: Mason): void {
  for (const [a, b] of sides(TERRACE)) {
    const l = m.at(a, b)
    if (l < 80) { m.panel(0, l, 0, DECK, 0, WALL); m.block(0, l, DECK, DECK + 1.1, -0.25, 0, WALL) }
  }
  m.slab(TERRACE, DECK, PAVE)
  closer(m, 1, () => {
    m.at([0, 0], [1, 0])
    for (const [x, z] of PARASOLS) m.turned(x, z, DECK + 2.1, [[1.75, 0], [0, 0.6]], CANVAS, 8)
    closer(m, 2, () => { for (const [x, z] of PARASOLS) m.turned(x, z, DECK, [[0.05, 0], [0.05, 2.5]], EDGE, 4) })
  })
}
