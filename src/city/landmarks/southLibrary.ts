/**
 * The public library of Santiago el Mayor: a box of milky glass banded in white, that on the south is of white
 * panels, with its stair in a taller shaft between two slots. Plan of the cadastre, height by its shadow on the
 * aerial photograph, slots and skylights from it; seen from the street on all sides but the north. The way in is a guess.
 */
import { type Mason, paint } from './mason'
import { block, hut, joints, mass, pane, UNLIT } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const MILK = paint(0x9db3a8, 'plaster'), WHITE = paint(0xc6c4c0, 'plaster'), JOINT = paint(0x84908c, 'plaster'), DARK = paint(0x2d3230, 'plaster'), DEEP = paint(0x3f4d47, 'plaster'), GRAVEL = paint(0x9a988c, 'plaster')
/** The south front, to the calle del Renacimiento, from its corner on the west. */
const f = new Frame([281, 1369.4], [303.3, 1365.3]), TOP = 9

export function southLibrary(m: Mason): void {
  m.flood = { colour: [0.31, 0.32, 0.31], from: [0], reach: 12 }
  const skin = { wall: MILK, coping: WHITE, roof: GRAVEL }, floors = [2.6, 5.1, 7.6]
  mass(m, f, [[0, 0], [4.4, 0], [4.4, -6], [11.4, -6], [11.4, 0], [22.7, 0], [22.7, -17.8], [0, -17.8]], 0, TOP, skin, (l, i) => {
    if (i === 0 || i === 4) { m.panel(0, l, 0, TOP + 0.7, 0.06, WHITE); joints(m, 0, l, 0, TOP + 0.7, 1.9, [1.2, 2.4, 3.6, 4.8, 6, 7.2, 8.4], JOINT, 0.06); return }
    if (i < 4) m.panel(0, l, 0, TOP + 0.7, 0.04, DEEP)
    // Each storey shows in the glass as a pale line right round it.
    for (const y of floors) m.panel(0, l, y - 0.14, y + 0.14, 0.07, WHITE)
    joints(m, 0, l, 0, TOP, 1.3, [], JOINT, 0.05)
    if (i === 3) pane(m, 1.5, 2.2, { y0: 0.05, y1: 2.4 }, 0.1, 0.85)
  }, 0.7)
  mass(m, f, block(5.9, 9.9, -14.5, 0.6), (i) => (i === 2 ? TOP : 0), 10.7, { ...skin, wall: WHITE }, (l, i) => { if (!i) joints(m, 0, l, 0, 11, 2, [1.2, 2.4, 3.6, 4.8, 6, 7.2, 8.4, 9.6], JOINT) }, 0.4)
  m.flood = UNLIT
  closer(m, 1, () => { for (const [u, d] of [[2.7, -9.5], [2.9, -4.2], [13.7, -4], [18.2, -4.2], [13.4, -9], [18.3, -9], [13.4, -13.6], [18, -14]] as const) hut(m, f, [u, u + 1.2, d - 0.6, d + 0.6], TOP, TOP + 0.6, WHITE, DARK) })
}
