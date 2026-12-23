/**
 * Vértigo's office on the avenida de la Libertad, over the shops of a house of two floors, with the walls of render at its
 * sides. The cadastre gives the plan and a photograph of the front the rest. Whatever shines on it comes later (`office.ts`):
 * by itself this is dark sheet metal. Nobody else's name is on any of it.
 */
import { type Flood, GLASS, IRON, type Mason, paint, type Paint, sides } from './mason'
import { CORNERS, FOOT, HUNG, INSIDE, type Rect, RODS, SCREEN, SHEETS, SHOPS, STEP, SUNK, TOP, WINDOW } from './officePlan'
import { closer } from './santoDomingoKit'

const SHEET = paint(0x3b3d41, 'iron'), BLACK = paint(0x111215, 'iron'), RENDER = paint(0xc9b69c, 'plaster'), WHITE = paint(0xe6e6e2, 'lacquer')
const SLATS = paint(0x63676c, 'lacquer'), ALUMINIUM = paint(0x8f9296, 'iron'), GREY = paint(0x74767a, 'lacquer'), TUBE = paint(0x7d8085, 'iron'), ROOF = paint(0x8d8578)
const LAMPS: Flood = { colour: [0.13, 0.1, 0.065], from: [0], reach: 6 }, BLUE: Flood = { colour: [0.008, 0.04, 0.24], from: [0, 3.4], reach: 3 }
const DARK = paint(0x2c332f, 'plaster'), CLOTH = paint(0x26282e, 'plaster')
/** Where the terrace is walked on, and how thick the wall round it. */
const DECK = 7.25, THICK = 0.25
/** The neighbour on the left has one floor on paper and two in the street: the second is all drawn here. */
const ANNEXE = [[-518.1, -638.5], [-512.8, -644.8], [-509, -641.8], [-514.5, -635.6]] as const

export function libertad(m: Mason): void {
  m.flood = LAMPS
  // Walls of a street, not of a palace: nothing hangs at the foot of an upper floor to leave it in the dark.
  m.ledge = 0.8
  office(m)
  left(m)
  right(m)
}

/** A sheet with a hole in it, and its edges back to `d0`. */
function sheet(m: Mason, [u0, u1, y0, y1]: Rect, [a, b, low, high]: Rect, d0: number, d1: number, p: Paint): void {
  m.panel(u0, u1, high, y1, d1, p)
  m.panel(u0, u1, y0, low, d1, p)
  m.panel(u0, a, low, high, d1, p)
  m.panel(b, u1, low, high, d1, p)
  m.quad([u0, y0, d0], [u0, y0, d1], [u0, y1, d1], [u0, y1, d0], p, 0.5, 0.7)
  m.quad([u1, y0, d1], [u1, y0, d0], [u1, y1, d0], [u1, y1, d1], p, 0.5, 0.7)
  m.quad([u0, y1, d1], [u1, y1, d1], [u1, y1, d0], [u0, y1, d0], p)
  m.quad([u0, y0, d0], [u1, y0, d0], [u1, y0, d1], [u0, y0, d1], p, 0.5, 0.6)
}

function office(m: Mason): void {
  const l = m.at(CORNERS[1], CORNERS[2]), [, second, third] = SHEETS, [a, b, low, high] = WINDOW, deep = STEP * 3 - SUNK
  // From behind the edge of the next, each of them: the light runs in that corner.
  sheet(m, [0, l, FOOT, TOP], [second[0], second[1], second[2], second[3]], 0, STEP, SHEET)
  // Between the foot of the last sheet and the first one the wall itself shows.
  m.panel(second[0], second[1], second[2], third[2] + 0.02, 0.02, RENDER, 0.5, 0.6)
  sheet(m, second, [third[0], third[1], second[2], third[3]], STEP, STEP * 2, SHEET)
  sheet(m, third, WINDOW, STEP * 2, STEP * 3, SHEET)
  // The reveal, the pane and its bars.
  m.quad([a, low, STEP * 3], [a, low, deep], [a, high, deep], [a, high, STEP * 3], BLACK, 0.5, 0.6)
  m.quad([b, low, deep], [b, low, STEP * 3], [b, high, STEP * 3], [b, high, deep], BLACK, 0.5, 0.6)
  m.quad([a, high, deep], [b, high, deep], [b, high, STEP * 3], [a, high, STEP * 3], BLACK, 0.5, 0.6)
  m.quad([a, low, STEP * 3], [b, low, STEP * 3], [b, low, deep], [a, low, deep], BLACK, 0.5, 0.8)
  m.glaze({ u: (a + b) / 2, w: b - a, y0: low, y1: high }, () => m.panel(a, b, low, high, deep, GLASS, 0.3))
  closer(m, 1, () => { for (const u of RODS) m.box(u - 0.03, u + 0.03, low, high, deep, deep + 0.05, IRON) })
  // The screen's box, and what it hangs from.
  const [s0, s1, foot, head] = SCREEN
  m.box(s0 - 0.03, s1 + 0.03, foot - 0.03, head + 0.03, HUNG - 0.09, HUNG, BLACK)
  closer(m, 2, () => { for (const u of RODS) { m.box(u - 0.018, u + 0.018, head, high, HUNG - 0.07, HUNG - 0.035, IRON); m.box(u - 0.05, u + 0.05, head + 0.02, head + 0.09, HUNG - 0.08, HUNG - 0.01, IRON) } })
  crown(m, l, STEP, SHEET)

  // --- The shops: a pane, a door in its own recess and a longer pane under louvres ---------------------------------------
  m.panel(0, 0.16, 0, FOOT, 0, RENDER)
  m.panel(l - 0.16, l, 0, FOOT, 0, RENDER)
  m.quad([0.16, FOOT, INSIDE], [l - 0.16, FOOT, INSIDE], [l - 0.16, FOOT, STEP], [0.16, FOOT, STEP], BLACK, 0.5, 0.5)
  m.quad([0.16, 0, 0], [0.16, 0, INSIDE], [0.16, FOOT, INSIDE], [0.16, FOOT, 0], RENDER, 0.5, 0.6)
  m.quad([l - 0.16, 0, INSIDE], [l - 0.16, 0, 0], [l - 0.16, FOOT, 0], [l - 0.16, FOOT, INSIDE], RENDER, 0.5, 0.6)
  m.panel(0.16, l - 0.16, 3.4, FOOT, INSIDE, BLACK, 0.5, 0.7)
  // Behind the jambs, that from afar are not drawn.
  m.panel(0.16, l - 0.16, 0, 3.4, INSIDE, ALUMINIUM, 0.5, 0.8)
  for (const [i, [u0, u1, y0, y1]] of SHOPS.entries()) {
    m.glaze({ u: (u0 + u1) / 2, w: u1 - u0, y0, y1 }, () => m.panel(u0, u1, y0, y1, INSIDE + 0.03, GLASS, 0.72))
    if (i !== 1) m.panel(u0 - 0.06, u1 + 0.06, 0, y0, INSIDE + 0.05, i ? BLACK : GREY)
    m.box(u0 - 0.07, u0, 0, y1, INSIDE, INSIDE + 0.08, ALUMINIUM)
    m.box(u1, u1 + 0.07, 0, y1, INSIDE, INSIDE + 0.08, ALUMINIUM)
    m.box(u0 - 0.07, u1 + 0.07, y1, y1 + 0.07, INSIDE, INSIDE + 0.08, ALUMINIUM)
  }
  // The door: its lintel with the eye that opens it, its two leaves and their handles.
  m.box(2.36, 3.74, 3.6, 3.92, INSIDE, INSIDE + 0.1, GREY)
  closer(m, 1, () => { m.box(2.98, 3.12, 0.05, 3.6, INSIDE, INSIDE + 0.05, ALUMINIUM) })
  closer(m, 2, () => {
    m.box(2.9, 3.2, 3.68, 3.76, INSIDE + 0.1, INSIDE + 0.17, BLACK)
    for (const u of [2.94, 3.16]) m.box(u - 0.012, u + 0.012, 0.95, 1.4, INSIDE + 0.05, INSIDE + 0.1, ALUMINIUM)
    // The middle of the long pane, and the louvres over it.
    m.box(5.83, 5.87, SHOPS[2]![2], SHOPS[2]![3], INSIDE, INSIDE + 0.06, ALUMINIUM)
    for (const [u0, u1] of [[4.31, 6.22], [6.9, 7.86]] as const) for (let y = 3.5; y < 3.86; y += 0.062) m.quad([u0, y, INSIDE + 0.075], [u1, y, INSIDE + 0.075], [u1, y + 0.05, INSIDE + 0.015], [u0, y + 0.05, INSIDE + 0.015], SLATS, 0.5, 0.3)
  })
  // Two awnings, rolled up in their cloth, under the lowest of the blue lines.
  m.flood = BLUE
  for (const [u0, u1] of [[0.1, 3.94], [4.02, l - 0.1]] as const) roll(m, u0, u1, 4.06, 0.16, 0.115, CLOTH)
  m.flood = LAMPS
}

/** A cylinder along the wall: the side of it that is seen. */
function roll(m: Mason, u0: number, u1: number, y: number, d: number, r: number, p: Paint): void {
  const at = (k: number): readonly [number, number] => [y - Math.cos((k * Math.PI) / 5) * r, d + Math.sin((k * Math.PI) / 5) * r]
  for (let k = 0; k < 5; k += 1) {
    const [ya, da] = at(k), [yb, db] = at(k + 1)
    m.quad([u0, ya, da], [u1, ya, da], [u1, yb, db], [u0, yb, db], p)
  }
}

/** The top of the wall round the terrace, its back, and the rail of tube that goes from house to house. */
function crown(m: Mason, l: number, out: number, p: Paint): void {
  m.quad([0, TOP, out], [l, TOP, out], [l, TOP, -THICK], [0, TOP, -THICK], p)
  m.quad([l, DECK, -THICK], [0, DECK, -THICK], [0, TOP, -THICK], [l, TOP, -THICK], RENDER, 0.5, 0.6)
  closer(m, 1, () => {
    for (const y of [0.13, 0.56, 0.78]) { m.box(0, l, TOP + y, TOP + y + 0.045, -0.1, -0.055, TUBE) }
    const posts = Math.round(l / 1.16)
    for (let i = 0; i < posts; i += 1) { const u = ((i + 0.5) * l) / posts; m.box(u - 0.025, u + 0.025, TOP, TOP + 0.8, -0.11, -0.06, TUBE) }
  })
}

function left(m: Mason): void {
  const l = m.at(CORNERS[0], CORNERS[1])
  // White sliding windows, and a shop with its shutter down and nothing written over it.
  m.wall(0, l, FOOT, TOP, 0, RENDER, [{ u: l - 1.42, w: 2.3, y0: 5.84, y1: 7.17, depth: 0.12, back: GLASS, joinery: WHITE }])
  closer(m, 2, () => m.box(l - 2.62, l - 0.22, 5.76, 5.84, 0, 0.07, WHITE))
  m.wall(0, l, 0, FOOT, 0, RENDER, [{ u: l / 2, w: l - 0.7, y0: 0.02, y1: 3.4, depth: 0.2, back: SLATS }])
  closer(m, 1, () => { for (let y = 0.02; y < 3.3; y += 0.125) m.quad([0.35, y, -0.165], [l - 0.35, y, -0.165], [l - 0.35, y + 0.125, -0.19], [0.35, y + 0.125, -0.19], SLATS, 0.5, [1, 1, 0.5, 0.5]) })
  m.box(0.3, l - 0.3, 3.5, 4.12, 0, 0.12, GREY)
  crown(m, l, 0, RENDER)
  m.slab(ANNEXE, DECK, ROOF)
  // The two sides that look at the yard.
  for (const [a, b] of sides(ANNEXE)) if (a[1] > -644 && b[1] > -644 && !(a[0] === CORNERS[0][0] && b[0] === CORNERS[1][0])) {
    const long = m.at(a, b)
    m.panel(0, long, FOOT, TOP - 0.5, 0.03, RENDER)
    m.quad([0, TOP - 0.5, 0.03], [long, TOP - 0.5, 0.03], [long, TOP - 0.5, -THICK], [0, TOP - 0.5, -THICK], RENDER)
    m.quad([long, DECK, -THICK], [0, DECK, -THICK], [0, TOP - 0.5, -THICK], [long, TOP - 0.5, -THICK], RENDER, 0.5, 0.6)
  }
}

function right(m: Mason): void {
  const l = m.at(CORNERS[2], CORNERS[3]), course = 5.15
  m.wall(0, l, course, TOP, 0, RENDER, [{ u: 5.2, w: 3.4, y0: 5.95, y1: 7.6, depth: 0.16, back: GLASS, joinery: GREY }])
  // Grey boards laid across down to the pavement, each over the head of the next.
  m.panel(0, l, 0, course, 0, SLATS, 0.5, 0.8)
  closer(m, 1, () => {
    m.box(0, l, course - 0.05, course + 0.03, 0, 0.09, SLATS)
    for (let y = 0.05; y < course - 0.1; y += 0.17) {
      m.quad([0, y, 0.055], [l, y, 0.055], [l, y + 0.17, 0.02], [0, y + 0.17, 0.02], SLATS, 0.5, [1, 1, 0.42, 0.42])
      m.quad([0, y, 0.015], [l, y, 0.015], [l, y, 0.055], [0, y, 0.055], SLATS, 0.5, 0.2)
    }
  })
  m.box(4.1, 6.3, 0, 2.4, 0, 0.09, GREY)
  closer(m, 2, () => {
    // A lamp on its arm, and a round sign that says nothing.
    m.box(0.83, 1.05, 5.66, 5.74, 0, 0.1, IRON)
    m.box(0.72, 1.16, 5.72, 5.84, 0.1, 0.34, IRON)
    m.box(0.34, 0.4, 3.5, 3.56, 0, 0.12, IRON)
  })
  closer(m, 1, () => {
    const at = (k: number, u: number): readonly [number, number, number] => [u, 3.53 + Math.cos((k * Math.PI) / 6) * 0.36, 0.48 + Math.sin((k * Math.PI) / 6) * 0.36]
    for (let k = 0; k < 12; k += 1) {
      m.quad(at(k + 1, 0.31), at(k, 0.31), at(k, 0.43), at(k + 1, 0.43), ALUMINIUM)
      if (k % 2) continue
      for (const u of [0.31, 0.43]) m.quad([u, 3.53, 0.48], at(k, u), at(k + 1, u), at(k + 2, u), DARK)
    }
  })
  crown(m, l, 0, RENDER)
}
