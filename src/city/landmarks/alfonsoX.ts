/**
 * The school of Alfonso X el Sabio, by the Avenida de Juan de Borbón: a long body under a green
 * roof and three wings across it to the west, a hall to the east and, to the north, the gymnasium
 * under white sheet with its strips of skylight. Plan and storeys are the cadastre's; the roofs
 * and the hall, that it does not keep yet, are off the aerial photograph, and the height of the
 * hall is by eye. From the streets to the south and the north have been seen its pink render with
 * white corners and trims, the blind ends of its wings and the brown grilles of the gymnasium.
 */
import { type Mason, paint, type Point } from './mason'
import { block, coolers, exit, flat, grille, level, lifts, mass, pane, pipes, storeys } from './publicKit'
import { closer, curtain, Frame } from './santoDomingoKit'

const SKIN = { wall: paint(0xc99a87, 'plaster'), coping: paint(0xe5e0d6, 'plaster'), roof: paint(0xa39b8c, 'plaster') }, CREAM = { ...SKIN, wall: paint(0xcfc5b1, 'plaster') }, RED = { ...SKIN, roof: paint(0x8c5a45, 'plaster') }, HALL = { wall: paint(0xa07866, 'plaster'), coping: paint(0xa2543f, 'plaster'), roof: paint(0xdcdcd6, 'plaster') }
const SILL = paint(0xe5e0d6, 'plaster'), BLIND = paint(0xd2ccbd, 'plaster'), BASE = paint(0x8f8676, 'plaster'), GREEN = paint(0x3f7565, 'tile'), PALE = paint(0x86a391, 'tile'), DARK = paint(0x2a3338, 'plaster'), DOOR = paint(0x3d4a46, 'plaster'), BROWN = paint(0x6b5648, 'plaster'), RUNG = paint(0x4a3b32, 'plaster')
/** `u` runs north along the east front; the wings go out behind. */
const f = new Frame([235.1, -1157.8], [206.3, -1232.9]), DEEP = -10.3, EAVES = level(3)
const WINDOWS = { pitch: 3.2, w: 2.3, sill: SILL, blind: BLIND, one: 9, low: 1, high: 2.6 }
/** The three wings: from, to and what they are roofed with, one of them left pale by the sun. */
const WINGS = [[-1.1, 14.2, GREEN], [28.3, 43.8, PALE], [58.6, 73.8, GREEN]] as const, END = -29.4
const RIDGE = 2.3, WING = 1.9

export function alfonsoX(m: Mason): void {
  m.flood = { colour: [0.46, 0.36, 0.22], from: [0], reach: 5 }
  const ring: Point[] = [[-7.3, 0], [80.3, 0], [80.3, DEEP]]
  for (const [u0, u1] of [...WINGS].reverse()) ring.push([u1, DEEP], [u1, END], [u0, END], [u0, DEEP])
  ring.push([-7.3, DEEP])
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1]))
    if (l < 1) return
    lifts(m, 0, l, 0, EAVES, SKIN.wall)
    m.panel(0, l, 0, 0.8, 0.04, BASE)
    m.box(0, l, EAVES - 0.3, EAVES, 0, 0.25, SILL)
    for (const u of [0, l - 0.45]) m.panel(u, u + 0.45, 0.8, EAVES - 0.3, 0.04, SILL)
    // The wings end blind to the west.
    if (i > 3 && i % 4 === 0) { closer(m, 1, () => { for (const k of [1, 2]) m.box(0, l, level(k) + 0.86, level(k) + 1, 0, 0.09, SILL) }); return }
    framed(m, l)
    if (i === 0) { m.panel(3, 8, 0, 3, 0.07, DOOR); m.box(2.4, 8.6, 3, 3.4, 0, 1.2, SILL); pipes(m, [0.4, 29, 58, l - 0.4], 0, EAVES) }
  })
  f.hipped(m, -7.3, 80.3, DEEP, 0, EAVES, EAVES + RIDGE, GREEN, 0.4)
  for (const [u0, u1, p] of WINGS) {
    // The ridge runs into the slope of the long body where this one is as high.
    const y = EAVES - 0.05, top = EAVES + WING, mid = (u0 + u1) / 2, into = DEEP + (WING / RIDGE) * 5.15, hip = END + 6.8, [l, r, e] = [u0 - 0.4, u1 + 0.4, END - 0.4]
    f.slope(m, [[l, y, e], [l, y, DEEP], [mid, top, into], [mid, top, hip]], p)
    f.slope(m, [[r, y, e], [r, y, DEEP], [mid, top, into], [mid, top, hip]], p)
    f.slope(m, [[l, y, e], [r, y, e], [mid, top, hip], [mid, top, hip]], p)
  }
  east(m)
  north(m)
}

/** Three rows of windows, each with its white trim round it. */
function framed(m: Mason, l: number): void {
  const n = Math.floor((l - 0.6) / WINDOWS.pitch), margin = (l - n * WINDOWS.pitch) / 2
  closer(m, 1, () => { for (let k = 0; k < 3; k += 1) for (let i = 0; i < n; i += 1) { const u = margin + (i + 0.5) * WINDOWS.pitch, y = level(k) + (k ? 0 : 0.5); m.panel(u - WINDOWS.w / 2 - 0.18, u + WINDOWS.w / 2 + 0.18, y + WINDOWS.low, y + WINDOWS.high + 0.2, 0.03, SILL) } })
  storeys(m, l, 0, 3, WINDOWS)
}

/** The hall by the avenue, flat and pale, behind the trees: a brow all along its front, on posts. */
function east(m: Mason): void {
  mass(m, f, block(23, 66.5, 4, 20.5), 0, level(2), CREAM, (l, i) => {
    if (i === 0) { m.box(0, l, level(2) - 0.35, level(2) + 0.2, 0, 1.5, SILL); m.box(0, l, level(1) - 0.15, level(1) + 0.25, 0, 0.5, SILL); closer(m, 1, () => { for (let u = 0.3; u < l; u += 3.88) m.block(u - 0.15, u + 0.15, 0, level(2) - 0.35, 1.1, 1.4, CREAM.wall) }) }
    storeys(m, l, i === 1 || i === 3 ? 1 : 0, 2, { ...WINDOWS, pitch: 3.6 })
    m.panel(0, l, 0, 0.8, 0.04, BASE)
    if (i === 1) exit(m, 3); else if (i === 3) { m.panel(6, 10.6, 0, 3, 0.05, DOOR); m.box(5.4, 11.2, 3, 3.35, 0, 1.4, SILL) }
  })
  coolers(m, f, [[33.5, 14.4, 2.6], [55, 9, 2]], level(2))
}

/** The gymnasium, the low wing between it and the school, and the house of the porter. */
function north(m: Mason): void {
  const HIGH = level(2) - 0.6
  mass(m, f, [[80.3, 24.3], [94.7, 24.4], [97.6, 21.1], [97.5, -0.5], [80.3, -0.5]], 0, HIGH, HALL, (l, i) => {
    // To the street of the north, four great windows behind brown grilles; to the avenue they are taken to be the same.
    if (i === 3) for (const u of [4, 12]) { grille(m, u - 1.4, u + 1.4, 4.2, 5.4) } else if (l > 12) { const n = i === 2 ? 4 : 3; for (let j = 0; j < n; j += 1) { const u = ((j + 0.5) * l) / n; m.panel(u - 1.45, u + 1.45, 1.7, 4.3, 0.05, BROWN); closer(m, 2, () => { for (let k = 0; k < 9; k += 1) m.panel(u - 1.4 + k * 0.33, u - 1.3 + k * 0.33, 1.7, 4.3, 0.09, RUNG); m.panel(u - 0.6, u + 0.6, 2, 2.7, 0.1, RUNG) }) } }
    if (i === 0) exit(m, l / 2)
  }, 0.5)
  for (let j = 0; j < 5; j += 1) { const u = 82.6 + j * 2.9; flat(m, f, [[u, 18 - j], [u + 0.9, 18 - j], [u + 0.9, 3], [u, 3]], HIGH + 0.12, DARK) }
  const low = level(1)
  for (const [u0, u1, face] of [[70.9, 80.3, 'front'], [70.9, 80.3, 'left']] as const) { const l = f.stand(m, face, u0, u1, 0, 16.1); curtain(m, [[0, low], [l, face === 'front' ? low + 1.6 : low]], 0, 0, SKIN.wall); for (let u = 2; u < l - 1; u += 3.2) pane(m, u, 2, { y0: 1.2, y1: 2.8 }, 0.05, m.random() * 0.6) }
  f.slope(m, [[70.8, low - 0.05, 0], [70.8, low - 0.05, 16.2], [80.3, low + 1.6, 16.2], [80.3, low + 1.6, 0]], GREEN)
  mass(m, f, block(87.1, 97.5, -9.7, -0.5), 0, level(2), RED, (l) => storeys(m, l, 0, 2, { ...WINDOWS, w: 1.4 }))
  mass(m, f, block(80.3, 87.1, -9.7, -0.5), (i) => (i === 2 ? 0 : level(1)), level(1), SKIN)
}
