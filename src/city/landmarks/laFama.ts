/**
 * The brick towers of La Fama, fourteen alike: an H on a map, two slabs with the stairs between them. Their ends are blind
 * from the ground up, and what they are known by is the pale lattice of concrete that airs the stairs and the drying
 * rooms on either side. The packed houses stay underneath, windows and all; this hangs a hand in front of their walls.
 * Plans and floors, the cadastre's; how wide each lattice is and how far from the corner, by eye from its photographs.
 */
import { heightOf, PARAPET } from '../format'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer } from './santoDomingoKit'
import { pushed } from './tiles'

const BRICK = paint(0xb3796b, 'brick'), LATTICE = paint(0xc2baa6, 'plaster'), MEAN = paint(0xafa690, 'plaster'), HOLE = paint(0x4c463c, 'plaster'), CREAM = paint(0xdccba0, 'plaster')
/**
 * Half a slab along, where it starts from the middle of the H, how far off the walls the lattices hang and the blind
 * ends. So far, because the depth of the picture goes in steps of 7 cm at 600 m and of 30 at 1200, where the city opens:
 * with less, the wall behind could flicker through.
 */
const HALF = 11.4, NEAR = 3.2, OFF = 0.4, ENDS = 0.6
/** The slabs lie four degrees off the parallel: along them, and across towards the south. */
const [ux, uz] = [Math.cos(-0.0698), Math.sin(-0.0698)]

/** The middle; floors of the north slab and the south; how far across it reaches; the wall of the stairs over the door and the one behind, along the H. */
type Tower = readonly [x: number, z: number, north: number, south: number, across: number, door: number, back: number]
const TOWERS: readonly Tower[] = [
  [645.1, -408.2, 12, 12, 10.8, -1.2, 1.5], [623.3, -392.9, 12, 13, 10.7, -0.6, 3.2],
  [482, -463.3, 12, 12, 10.6, -0.3, -3.1], [460.5, -448, 12, 12, 10.7, -0.1, -3.3],
  [454.9, -530.1, 12, 12, 12, 0.8, -3.4], [478.5, -516.2, 8, 8, 12.1, -0.1, -3.4],
  [516.6, -559.8, 12, 12, 10.6, -0.7, 3.3], [571.2, -563.4, 12, 8, 10.6, 2, -3.4],
  [635.7, -542.8, 12, 12, 10.7, -1.2, 2.8], [614.1, -527.3, 12, 12, 10.6, -1.3, 2.6],
  [640.3, -476.2, 12, 12, 10.7, -1.4, 1.3], [618.7, -460.8, 12, 12, 10.6, -1.2, 1.3],
  [552.3, -512.5, 12, 12, 10.5, -1.8, 1.2], [575.7, -500.2, 12, 12, 10.6, 0.3, 3.3],
]

/** A skin before the wall; from near, its edges and its top too. */
function skin(m: Mason, u0: number, u1: number, y0: number, y1: number, off: number, p: Paint): void {
  m.panel(u0, u1, y0, y1, off, p)
  closer(m, 1, () => {
    m.quad([u0, y0, 0], [u0, y0, off], [u0, y1, off], [u0, y1, 0], p)
    m.quad([u1, y0, off], [u1, y0, 0], [u1, y1, 0], [u1, y1, off], p)
    m.quad([u0, y1, off], [u1, y1, off], [u1, y1, 0], [u0, y1, 0], p)
  })
}

/** Pierced blocks: from afar one strip, of the tone that all of it adds up to; near, its files of holes and the slab of every floor. */
function lattice(m: Mason, u0: number, u1: number, low: number, floors: number): void {
  const top = heightOf(floors), files = Math.max(1, Math.round((u1 - u0) / 0.6)), wide = (u1 - u0) / files
  skin(m, u0, u1, low, top, OFF, MEAN)
  closer(m, 2, () => {
    m.panel(u0, u1, low, top, OFF + 0.02, HOLE)
    for (let k = 0; k < files; k += 1) m.panel(u0 + wide * (k + 1 / 6), u0 + wide * (k + 5 / 6), low, top, OFF + 0.05, LATTICE)
    for (let floor = 1; floor <= floors; floor += 1) if (heightOf(floor) > low) m.panel(u0, u1, heightOf(floor) - 0.2, heightOf(floor) + 0.2, OFF + 0.08, CREAM)
  })
}

/** The flats by the Ronda de Levante wear their last floor outside the wall, clad in orange sheet: each block's outline, clockwise on a map. */
const ORANGE = paint(0x7d5024, 'metal'), GRAVEL = paint(0xcfc4b2, 'plaster'), PANE = paint(0x39424c, 'glass')
const ATTICS: readonly (readonly Point[])[] = [
  [[682.3, -673.8], [683, -679.8], [692.7, -680.3], [693.5, -661.3], [683.9, -660.8], [682.7, -666.7]],
  [[702.5, -671.3], [702.3, -681], [711.8, -681.3], [713.2, -671.9]],
  [[703.4, -658.6], [703.2, -665.2], [713, -665.5], [713.2, -659.1]],
  [[704.2, -642.8], [702.6, -652.7], [708.6, -653.8], [715, -653.8], [713.9, -643.4]],
  [[723.6, -643.9], [722.6, -663.1], [732.1, -663.6], [733.3, -657.4], [733.7, -650.4], [732.9, -644.2]],
]
function attics(m: Mason): void {
  const low = heightOf(9) - 0.3, high = heightOf(10) + PARAPET + 0.1
  for (const line of ATTICS) {
    const ring = pushed(line, -0.6, false)
    ring.forEach((a, i) => {
      const l = m.at(ring[(i + 1) % ring.length]!, a)
      m.panel(0, l, low, high, 0, ORANGE, 1) // corrugated: without that tone, metal this warm is polished brass
      closer(m, 1, () => { for (let u = 1.7; u < l - 1.7; u += 3.4) m.panel(u - 0.6, u + 0.6, low + 1.2, low + 2.4, 0.03, PANE) })
    })
    m.at([0, 0], [1, 0])
    m.slab(ring, high, GRAVEL)
  }
}

export function laFama(m: Mason): void {
  m.flood = { colour: [0, 0, 0], from: [0], reach: 9 }
  attics(m)
  for (const [x, z, north, south, across, door, back] of TOWERS) {
    const at = (p: number, q: number): Point => [x + p * ux - q * uz, z + p * uz + q * ux]
    /** Before a wall that crosses the H at `p`, between `q0` and `q1`, looking west or east. */
    const cross = (p: number, q0: number, q1: number, west: boolean): number => west ? m.at(at(p, q0), at(p, q1)) : m.at(at(p, q1), at(p, q0))
    const stairs = north === 8 ? 9 : 13
    for (const [floors, a, b] of [[north, -across, -NEAR], [south, NEAR, across]] as const) {
      const top = heightOf(floors) + PARAPET
      for (const west of [true, false]) {
        const l = cross(west ? -HALF : HALF, a, b, west)
        skin(m, 0, l, 0, top, ENDS, BRICK)
      }
      // The drying rooms, in the corners: of the wall that looks into the H, the metres next to the stairs.
      for (const side of [-1, 1]) {
        const corner = side < 0 ? Math.min(door, back) : Math.max(door, back), p0 = corner + side * 1, p1 = corner + side * 3.6, q = a < 0 ? -NEAR : NEAR
        const l = (a < 0) === (p0 < p1) ? m.at(at(p0, q), at(p1, q)) : m.at(at(p1, q), at(p0, q))
        lattice(m, 0, l, 1, floors)
      }
    }
    lattice(m, ...middle(cross(door, -NEAR, NEAR, door < back), 2.1), heightOf(1) + PARAPET, stairs)
    const l = cross(back, -NEAR, NEAR, back < door)
    closer(m, 1, () => { for (let floor = 1; floor < stairs; floor += 1) m.panel(0, l, heightOf(floor) - 0.15, heightOf(floor) + 0.15, 0.12, CREAM) })
  }
  m.at([0, 0], [1, 0])
}
const middle = (length: number, wide: number): [number, number] => [(length - wide) / 2, (length + wide) / 2]
