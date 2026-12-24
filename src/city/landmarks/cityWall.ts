/**
 * The wall of the Muslim city in the plaza de las Verónicas: a tower of rammed earth, the stretch of wall that comes out
 * of it and falls into ruin, and before it the low one of the barbican. The real floor is a storey under the street;
 * here it is all told from the ground up. Lines, from the aerial photograph; heights, by proportion in the photographs.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, facing } from './sculpt'

const EARTH = paint(0xa68b72, 'plaster'), OLD = paint(0x9c866c, 'ashlar'), PINK = paint(0xb89c88, 'plaster'), RUBBLE = paint(0x8f7a62), TILE = paint(0x8c5544, 'brick'), HOLE = paint(0x2b211a, 'plaster'), DECK = paint(0x7c6a55, 'wood'), RAIL = paint(0x8c9093, 'rail')

/** The south face of the wall, from the tower, and the way it goes. */
const START: Point = [-470.6, 62.2], END: Point = [-455.2, 69.5]
const THICK = 1.7

export function cityWall(m: Mason): void {
  m.flood = { colour: [0.6, 0.46, 0.3], from: [0], reach: 6 }
  const l = m.at(START, END)
  floor(m, l)
  // It keeps its height as far as the middle, and then goes down in steps.
  const steps: readonly Point[] = [[9.6, 5.3], [11.4, 4.5], [13, 3.8], [14.6, 3], [l, 2.2]]
  let from = 0
  for (const [to, h] of steps) {
    m.block(from, to, 0, 1.9, -THICK, 0, OLD)
    m.block(from, to, 1.9, h, -THICK, 0, from ? RUBBLE : PINK)
    from = to
  }
  // Where the beams of the formwork went through.
  closer(m, 2, () => { for (let y = 2.2; y < 5.2; y += 0.72) for (let u = 0.6; u < 9.4; u += 0.62) m.panel(u - 0.045, u + 0.045, y - 0.05, y + 0.05, 0.012, HOLE) })
  tower(m)
  // The rubble that closes it to the east, with the wooden deck on it.
  m.at(START, END)
  m.block(l, l + 2.6, 0, 2.5, -0.6, 5.2, RUBBLE)
  m.block(l + 0.2, l + 2.8, 2.5, 2.62, -0.4, 5, DECK)
  m.panel(l + 0.2, l + 2.8, 2.62, 3.6, 5, RAIL, 0.2)
  // The barbican.
  const b = m.at([-470.2, 69.9], [-450.6, 79.2])
  for (let k = 0; k < 6; k += 1) m.block((b * k) / 6, (b * (k + 1)) / 6, 0, 0.95 + 0.3 * m.random(), -1.25, 0.05 * (k % 2), RUBBLE)
}

/** Old tile at its foot, between both walls. */
function floor(m: Mason, l: number): void { m.block(0, l, 0, 0.07, 0, 6.8, TILE) }

function tower(m: Mason): void {
  const middle: Point = [-473.3, 59.7], heading = Math.atan2(-(END[1] - START[1]), -(END[0] - START[0])) + Math.PI, w = 2.6, h = 7.7
  for (let k = 0; k < 4; k += 1) {
    facing(m, middle, heading + (k * Math.PI) / 2)
    side(m, w, h, EARTH)
  }
  facing(m, middle, heading)
  m.quad([-w, h - 0.5, w], [w, h - 0.5, w], [w, h - 0.5, -w], [-w, h - 0.5, -w], EARTH, 0.5, 0.8)
}
function side(m: Mason, w: number, h: number, p: Paint): void {
  m.panel(-w, w, 0, h, w, p)
  m.quad([w - 0.35, h - 0.5, w - 0.35], [-w + 0.35, h - 0.5, w - 0.35], [-w + 0.35, h, w - 0.35], [w - 0.35, h, w - 0.35], p, 0.5, 0.7)
  m.quad([-w, h, w], [w, h, w], [w - 0.35, h, w - 0.35], [-w + 0.35, h, w - 0.35], p)
  closer(m, 1, () => { m.panel(-0.12, 0.12, h - 2.1, h - 1.4, w + 0.015, HOLE); m.panel(w - 1.15, w - 0.35, h - 2.4, h - 1, w + 0.015, HOLE) })
}
