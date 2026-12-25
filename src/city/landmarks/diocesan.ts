/**
 * The diocesan seminary by the Ronda de Garay: three storeys of golden brick under brown tile, a long
 * body to the street, crossed by a gable, and two wings behind it, and to the south the hall under a
 * red roof that closes its yard. Plan and storeys are the cadastre's; the hall, the ridges and the
 * piers of the fence are off the aerial photograph and the slopes are by eye. The street front and the
 * west end have been seen from the pavement; the yards are taken to have the same windows.
 */
import { HEDGE } from './conventKit'
import { GLASS, type Mason, paint, type Point, RAIL } from './mason'
import { arched, block, grille, late, level, lifts, mass, pane, pipes } from './publicKit'
import { closer, curtain, Frame } from './santoDomingoKit'

const WALL = paint(0xb39c7e, 'brick'), TILE = paint(0x84604a, 'tile'), RED = paint(0x9c3f2c, 'tile'), ORANGE = paint(0xa85f3c, 'tile'), SILL = paint(0xc9b999, 'plaster'), BASE = paint(0x96836a, 'plaster'), DOOR = paint(0x4b3524, 'wood'), PINK = paint(0xc08f78, 'plaster')
const SKIN = { wall: WALL, coping: SILL, roof: paint(0x8f8577, 'plaster') }
/** The front that looks south, to the yards; the street is at its back. */
const f = new Frame([604, 24.2], [692, -9.3]), EAVES = level(3)
/** How much the tiles climb for each metre, and how far apart the windows are. */
const PITCH = 0.36, PACE = 3.5
/** Where the wing in the middle crosses the long body and shows its gable to the street. */
const [WEST, EAST] = [43.5, 56.4]

export function diocesan(m: Mason): void {
  m.flood = { colour: [0.47, 0.37, 0.24], from: [0], reach: 5 }
  const ring: readonly Point[] = [[0, 37.4], [13.1, 37.4], [13.1, 14.4], [WEST, 14.4], [WEST, 37.7], [EAST, 37.7], [EAST, 14.4], [59.9, 14.4], [59.9, 9.15], [94.2, 9.15], [94.2, 0], [0, 0]]
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1]))
    lifts(m, 0, l, 0, EAVES, WALL)
    m.panel(0, l, 0, 0.8, 0.04, BASE)
    windows(m, l, i === 10)
    for (const y of [level(1) - 0.1, EAVES - 0.35]) m.box(0, l, y, y + 0.32, 0, 0.18, SILL)
    if (i === 10) for (const u of [18.9, l - (WEST + EAST) / 2]) { m.panel(u - 1.3, u + 1.3, 0, 3.1, 0.09, DOOR); m.box(u - 1.7, u + 1.7, 3.1, 3.45, 0, 0.3, SILL) }
    if (i === 11) pipes(m, [l * 0.3, l * 0.64], 0, EAVES)
  })
  // The long body, lower where it narrows, and the wings, whose ridges run into its slope; the one in the middle goes on to the street.
  const main = 7.2 * PITCH, narrow = 4.575 * PITCH, end = 6.55 * PITCH, wing = 6.45 * PITCH
  f.gabled(m, 0, 59.9, 0, 14.4, EAVES, EAVES + main, TILE)
  f.gabled(m, 59.9, 94.2, 0, 9.15, EAVES, EAVES + narrow, TILE)
  f.gabledAcross(m, 0, 13.1, 7.8, 37.4, EAVES, EAVES + end, TILE)
  f.gabledAcross(m, WEST, EAST, -0.4, 37.7, EAVES, EAVES + wing, TILE)
  for (const [a, b, rise] of [[[0, 0], [0, 14.4], main], [[59.9, 14.4], [59.9, 0], main], [[94.2, 9.15], [94.2, 0], narrow], [[0, 37.4], [13.1, 37.4], end], [[WEST, 37.7], [EAST, 37.7], wing], [[EAST, 0], [WEST, 0], wing]] as const) {
    const l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1]))
    m.quad([0, EAVES, 0], [l, EAVES, 0], [l / 2, EAVES + rise, 0], [l / 2, EAVES + rise, 0], WALL)
    if (rise === wing) eye(m, l / 2, EAVES + 0.95, 0.36)
  }
  // The two low bodies, to the west and to the street.
  mass(m, f, block(-9.5, -2.5, 26.1, 45.1), 0, level(1), SKIN, (l) => { for (let u = 2; u < l - 1; u += 3.6) pane(m, u, 1.3, { y0: 1.2, y1: 2.7 }, 0.05, 0.3) })
  mass(m, f, block(55, 65.4, -10, -3.4), 0, level(1), SKIN, (l, i) => { if (i === 2) m.panel(l / 2 - 1.6, l / 2 + 1.6, 0, 3, 0.05, DOOR); else grille(m, l / 2 - 1.2, l / 2 + 1.2, 1.6, 2.6) })
  hall(m)
  fence(m)
}

/** Round heads in every storey, the tallest at the foot; on the street, over the six bays to the west, the middle ones are round eyes. */
function windows(m: Mason, l: number, street: boolean): void {
  const n = Math.floor((l - 0.6) / PACE), margin = (l - n * PACE) / 2
  for (let i = 0; i < n; i += 1) {
    const u = margin + (i + 0.5) * PACE
    if (i % 2 === 0) arched(m, u, 1.25, 0.95, 3.25, 7, SILL)
    if (street && i >= n - 6) eye(m, u, level(1) + 1.75, 0.52)
    else arched(m, u, 1.05, level(1) + 0.95, level(1) + 2.5, 7, SILL)
    arched(m, u, 1.05, level(2) + 0.75, level(2) + 2.4, 7, SILL)
  }
}
/** A round window, in three pieces: a band and what is left of the round over and under it. */
function eye(m: Mason, u: number, y: number, r: number): void {
  const tone = late(m, 7), h = 0.42
  const cut = (s: number, d: number, p = GLASS): void => { for (const [y0, w0, y1, w1] of [[-1, h, -h, 1], [-h, 1, h, 1], [h, 1, 1, h]] as const) m.quad([u - w0 * s, y + y0 * s, d], [u + w0 * s, y + y0 * s, d], [u + w1 * s, y + y1 * s, d], [u - w1 * s, y + y1 * s, d], p, p === GLASS ? tone : 0.5) }
  closer(m, 1, () => { cut(r + 0.17, 0.03, SILL); m.glaze({ u, y0: y - r, y1: y + r, w: 2 * r }, () => cut(r, 0.06)) })
}

/** Along the street, piers of brick on a pink kerb with railings between them, and a hedge behind the half before the gable. */
function fence(m: Mason): void {
  const at = (i: number): Point => [608 + 4.09 * i, 18.1 - 1.99 * i]
  for (let i = -2; i < 9; i += 1) {
    const l = m.at(at(i), at(i + 1))
    if (i !== 4) {
      m.block(0.3, l - 0.3, 0, 0.75, -0.14, 0.14, PINK)
      closer(m, 1, () => m.panel(0.3, l - 0.3, 0.75, 2.2, 0, RAIL))
    }
    if (i > 4) m.block(0.3, l - 0.3, 0.2, 2.05, -0.95, -0.35, HEDGE[i % 3]!)
    closer(m, 1, () => { m.block(-0.3, 0.3, 0, 2.45, -0.3, 0.3, WALL); m.block(-0.38, 0.38, 2.45, 2.6, -0.38, 0.38, SILL) })
  }
}

/** The hall under one red slope, and the piece of orange tile that turns to the south from its end. */
function hall(m: Mason): void {
  const n = new Frame([663.8, 47.4], [706.1, 36.2])
  // Each corner with the height of its eaves: the second falls away from the house it leans on.
  for (const [ring, p] of [[[[-1.5, 4.8, 6.4], [42.7, 4.3, 11.4], [43.6, 5.4, 0], [0, 5.4, 0]], RED], [[[35.6, 4.9, 25.5], [40.7, 3.8, 25.8], [42.7, 3.8, 11.4], [31, 4.9, 10.1]], ORANGE]] as const) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 4]!
      if (p === ORANGE && i === 2) return
      const l = m.at(n.at(a[0], a[2]), n.at(b[0], b[2]))
      curtain(m, [[0, a[1]], [l, b[1]]], 0, 0, WALL)
      if (l > 12) for (let u = 2.4; u < l - 1.6; u += 4.2) pane(m, u, 1.9, { y0: 1.5, y1: 2.6 }, 0.05, m.random() * 0.75)
    })
    n.slope(m, ring, p)
  }
}
