/**
 * The hermitage of the Pasos de Santiago, of the thirteenth century: rubble
 * between courses of brick, one wide roof of old tile, and a bell in its gable.
 * Plan, the cadastre's; the front, measured on photographs by its width.
 */
import { foot } from './barrioKit'
import { LATTICE } from './conventKit'
import { type Mason, paint } from './mason'
import { closer, Frame } from './santoDomingoKit'
import { limb } from './sculpt'

const RUBBLE = paint(0x867a68, 'plaster'), COURSE = paint(0x9c826a, 'brick'), FOOT = paint(0x5f5142, 'plaster'), TILE = paint(0x7a5d48, 'tile'), WOOD = paint(0x3a2519, 'wood'), RELIEF = paint(0x8a7258, 'plaster'), GREY = paint(0x7b7f84, 'plaster'), BRONZE = paint(0x3f3a2c, 'metal'), IRON = paint(0x24211f, 'iron')
const FRONT = new Frame([-626.3, -481.8], [-611, -484.4]), W = FRONT.length, DEEP = 26.9
const EAVES = 5.9, RIDGE = 9.7

export function pasosSantiago(m: Mason): void {
  m.flood = { colour: [0.62, 0.5, 0.34], from: [0], reach: 6 }
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = FRONT.stand(m, side, 0, W, -DEEP, 0), gable = side === 'front' || side === 'back'
    if (side === 'front') m.wall(0, l, 0, EAVES, 0, RUBBLE, [{ u: l / 2, w: 2.1, y0: 0, y1: 3.1, arch: 1.05, depth: 0.45, back: WOOD }])
    else m.panel(0, l, 0, EAVES, 0, RUBBLE)
    if (gable) { m.quad([0, EAVES, 0], [l / 2, EAVES, 0], [l / 2, RIDGE, 0], [l / 2, RIDGE, 0], RUBBLE); m.quad([l / 2, EAVES, 0], [l, EAVES, 0], [l / 2, RIDGE, 0], [l / 2, RIDGE, 0], RUBBLE) }
    // Brick at the corners, and a course of it every metre.
    for (const u of [0, l - 0.7]) m.panel(u, u + 0.7, 0, EAVES, 0.015, COURSE)
    if (side === 'front') { foot(m, 0, l / 2 - 1.05, FOOT, 1); foot(m, l / 2 + 1.05, l, FOOT, 1) } else foot(m, 0, l, FOOT, 1)
    closer(m, 1, () => {
      for (let y = 1.75; y < (gable ? RIDGE - 0.6 : EAVES); y += 0.98) {
        const cut = y > EAVES ? ((y + 0.16 - EAVES) / (RIDGE - EAVES)) * (l / 2) : 0
        if (side === 'front' && y < 3.2) { m.panel(cut, l / 2 - 1.4, y, y + 0.16, 0.012, COURSE); m.panel(l / 2 + 1.4, l - cut, y, y + 0.16, 0.012, COURSE) }
        else m.panel(cut, l - cut, y, y + 0.16, 0.012, COURSE)
      }
    })
  }
  front(m)
  FRONT.gabledAcross(m, 0, W, -DEEP - 0.1, 0.3, EAVES, RIDGE, TILE, 0.45)
  closer(m, 1, () => FRONT.comb(m, [W / 2, RIDGE, -DEEP], [W / 2, RIDGE, -0.5], TILE))
  bellGable(m)
  m.at([0, 0], [1, 0])
}

function front(m: Mason): void {
  const l = FRONT.stand(m, 'front', 0, W, -DEEP, 0), c = l / 2
  closer(m, 1, () => m.surround({ u: c, w: 2.1, y0: 0, y1: 3.1, arch: 1.05 }, 0.38, 0, 0.05, COURSE, false))
  m.box(c - 0.8, c + 0.8, 3.95, 5.5, 0, 0.08, COURSE)
  m.panel(c - 0.62, c + 0.62, 4.1, 5.35, 0.1, RELIEF)
  for (const s of [-1, 1]) {
    const u = c + s * 1.38
    m.panel(u - 0.46, u + 0.46, 6, 7.35, 0.03, LATTICE)
    closer(m, 2, () => { for (let x = u - 0.46; x <= u + 0.47; x += 0.18) m.box(x - 0.02, x + 0.02, 5.95, 7.42, 0.08, 0.13, IRON) })
  }
  // The stone cross that stands before it.
  closer(m, 1, () => {
    m.block(c + 3.1, c + 4.1, 0, 0.75, 4.2, 5.2, RELIEF)
    m.block(c + 3.44, c + 3.76, 0.75, 5, 4.54, 4.86, GREY)
    m.block(c + 2.6, c + 4.6, 3.95, 4.27, 4.54, 4.86, GREY)
  })
}

/** One arch over the ridge, with its bell, two balls and an iron cross. */
function bellGable(m: Mason): void {
  FRONT.stand(m, 'front', 0, W, -DEEP, 0)
  const c = W / 2, y = RIDGE - 0.55, foot = y + 0.9, spring = foot + 1.15, d0 = -0.75, d1 = -0.05
  m.flood = { colour: [0.6, 0.46, 0.28], from: [y], reach: 4 }
  m.block(c - 1.05, c + 1.05, y, foot, d0, d1, COURSE)
  for (const s of [-1, 1]) m.block(c + s * 0.68 - 0.27, c + s * 0.68 + 0.27, foot, spring, d0, d1, COURSE)
  m.arch(c, spring, 0.41, 0.41, 0.46, d0, d1, COURSE, 8)
  FRONT.stand(m, 'back', 0, W, -DEEP, 0)
  m.arch(W - c, spring, 0.41, 0.41, 0.46, -DEEP - d1, -DEEP - d0, COURSE, 8)
  FRONT.stand(m, 'front', 0, W, -DEEP, 0)
  closer(m, 1, () => {
    limb(m, [c, foot + 0.25, -0.4], [c, foot + 0.85, -0.4], 0.27, 0.12, BRONZE, 8)
    for (const s of [-1, 1]) limb(m, [c + s * 0.78, spring + 0.35, -0.4], [c + s * 0.78, spring + 0.75, -0.4], 0.17, 0.12, COURSE, 6)
  })
  m.block(c - 0.03, c + 0.03, spring + 0.85, spring + 1.75, -0.43, -0.37, IRON)
  m.block(c - 0.26, c + 0.26, spring + 1.35, spring + 1.42, -0.43, -0.37, IRON)
}
