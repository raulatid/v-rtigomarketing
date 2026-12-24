/**
 * The Capuchinos of the plaza Circular: between two blocks of flats, the porch
 * with its cross over the street, and behind it the church, eight sides under a
 * roof of many slopes with its lantern off the middle. Plan, the cadastre's; the
 * roof, from the aerial photograph; the front as it is seen from the
 * street and as high as its two floors. How high the church goes is a guess,
 * and so is the cross.
 */
import { flat, MILK, tent, walls } from './barrioKit'
import { LAMPLIT } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer } from './santoDomingoKit'
import { beam } from './sculpt'

const WHITE = paint(0xcfcac0, 'plaster'), BRICK = paint(0xa98a74, 'brick'), STONE = paint(0x8f9094, 'plaster'), PANEL = paint(0xb7b1a2, 'plaster'), VOID = paint(0x14161a, 'glass'), BARS = paint(0x7c6a3e, 'iron')
const ZINC = paint(0x7d7d7c, 'metal'), SEAM = paint(0x5f6062, 'metal'), GRAVEL = paint(0x8b8c86, 'plaster'), STEEL = paint(0x9a9da0, 'metal')

const CHURCH: readonly Point[] = [[-168.8, -1012.3], [-168.3, -995], [-169.6, -992.8], [-173.3, -991.2], [-185.3, -991.2], [-194.2, -999.2], [-193.9, -1013.8], [-190.8, -1016.4], [-173.7, -1016.8], [-170.7, -1015]]
const PORCH: readonly Point[] = [[-190.2, -988.7], [-190.2, -974.9], [-174.5, -973.3], [-171.7, -987.2]]
const EAVES = 8.4, TOP = 11.6

export function capuchinos(m: Mason): void {
  porch(m)
  m.flood = { colour: [0.3, 0.26, 0.2], from: [0], reach: 7 }
  walls(m, CHURCH, 0, EAVES, BRICK, (l) => {
    m.panel(0, l, 0, EAVES - 0.7, 0, BRICK)
    m.box(-0.05, l + 0.05, EAVES - 0.7, EAVES, 0, 0.12, WHITE)
    // A strip of light under the eaves, between piers.
    closer(m, 1, () => { for (let k = 0; k < Math.floor(l / 2.4); k += 1) { const u = l / 2 + (k - (Math.floor(l / 2.4) - 1) / 2) * 2.4; m.panel(u - 0.8, u + 0.8, EAVES - 1.9, EAVES - 0.9, 0.02, k % 3 ? MILK : VOID) } })
    return true
  })
  const ribs = tent(m, CHURCH, EAVES, [-179.6, TOP, -1006.6], 0.5, 3.2, ZINC)
  ribs.forEach(([a, b]) => beam(m, [a[0], a[1] + 0.06, a[2]], [b[0], b[1] + 0.06, b[2]], 0.22, 0.16, SEAM))
  lantern(m)
  m.at([0, 0], [1, 0])
}

/** Glass to the four winds, and a lid. */
function lantern(m: Mason): void {
  const ring: readonly Point[] = [[-179.4, -1012.2], [-173.6, -1012.2], [-173.6, -1006.4], [-179.4, -1006.4]]
  walls(m, ring, 9.4, 12.5, MILK, (l) => {
    m.panel(0, l, 9.4, 12.5, 0, MILK)
    closer(m, 1, () => { for (let u = 0; u <= l + 0.01; u += l / 5) m.box(u - 0.06, u + 0.06, 9.4, 12.5, 0, 0.08, WHITE) })
    m.box(-0.25, l + 0.25, 12.4, 12.8, -0.1, 0.25, WHITE)
    return true
  })
  m.slab([[-179.6, -1012.4], [-173.4, -1012.4], [-173.4, -1006.2], [-179.6, -1006.2]], 12.8, WHITE)
}

/** Grey stone and glass doors, a storey of brick between two white bands, and the tall cross. */
function porch(m: Mason): void {
  m.flood = { colour: [0.62, 0.52, 0.38], from: [0], reach: 6 }
  flat(m, PORCH, 0, 8.2, WHITE, GRAVEL, 0.9, (l, i) => {
    if (l < 15 || l > 16 || i > 3) return false
    m.panel(0, l, 0, 3.2, 0, STONE)
    for (const [a, b] of [[1, 5.4], [6.2, 9.4], [11, 14.2]] as const) { m.panel(a, b, 0.05, 2.7, 0.03, LAMPLIT); closer(m, 1, () => { for (let u = a; u <= b + 0.01; u += (b - a) / 4) m.box(u - 0.05, u + 0.05, 0, 2.7, 0.03, 0.12, SEAM) }) }
    m.block(-0.02, l + 0.02, 3.2, 4.85, 0, 0.3, PANEL)
    m.panel(0, l, 4.85, 6.85, 0, BRICK)
    m.block(-0.02, l + 0.02, 6.85, 8.2, 0, 0.18, WHITE)
    for (const [k, u] of [1.7, 4.3, 6.9, 9.5, 12.1, 14.3].entries()) {
      m.panel(u - 0.75, u + 0.75, 4.9, 6.8, 0.02, k === 1 ? LAMPLIT : VOID)
      closer(m, 2, () => { for (let x = u - 0.7; x < u + 0.75; x += 0.2) m.box(x - 0.02, x + 0.02, 4.9, 6.8, 0.1, 0.14, BARS) })
    }
    m.across = true
    m.block(5.0, 5.24, 4.75, 10.7, 0.32, 0.56, STEEL)
    m.block(4.05, 6.19, 9.5, 9.72, 0.34, 0.54, STEEL)
    m.across = false
    return true
  })
}
