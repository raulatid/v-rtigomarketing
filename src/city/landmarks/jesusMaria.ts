/**
 * The school of Jesús-María on Alfonso X: two long wings under tile and a third
 * between them, round a yard and a low hall, with a flat front to the avenue. The
 * plan is the cadastre's and the roofs are off the aerial photograph, where the
 * front throws a shadow of fifteen metres and the ridges stand five above its
 * terrace. Counted from the street: three columns of windows to each side of the
 * porch and about a dozen along the north. The south, the east end and the yard,
 * that no picture shows, are taken to be as the north; so is how deep the porch is.
 */
import { type Mason, paint } from './mason'
import { deck, exit, grille, lifts, light, pipes } from './publicKit'
import { closer, Frame, type Four } from './santoDomingoKit'

const WALL = paint(0xcaa87e, 'plaster'), QUOIN = paint(0xd8bb90, 'plaster'), CREAM = paint(0xe8d6b4, 'plaster'), WHITE = paint(0xeae6dc, 'plaster'), BLIND = paint(0x6d5747, 'plaster'), TILE = paint(0xb0694a, 'tile')
const FELT = paint(0xc9b792, 'plaster'), GREY = paint(0x8c8b88, 'plaster'), DARK = paint(0x2a2421, 'plaster'), MESH = paint(0x2b4a3c, 'plaster')
/** The plinth, the floors over it, the top of the front, and the eaves and the ridge of the wings. */
const PLINTH = 1.6, FLOORS = [2.5, 5.9, 9.3, 12.6] as const, TOP = 15.2, TERRACE = 14.4, EAVES = 17.6, RIDGE = 19.7
const MID = 19.3
/** What the lamps of the avenue leave on its walls. */
const STREET = { colour: [0.46, 0.33, 0.19], from: [0], reach: 4.5 } as const

export function jesusMaria(m: Mason): void {
  m.flood = STREET
  const f = new Frame([-110.2, -535.1], [-104.2, -497.9]), l = f.length
  front(m, f, l)
  // The ends of the front, then the wings, that go up one floor more.
  for (const side of ['left', 'right'] as const) { const w = f.stand(m, side, 0, l, -7.6, 0); lifts(m, 0, w, 0, TOP, WALL); m.back(0, w, TERRACE, TOP, -0.3, WALL); m.quad([0, TOP, 0], [w, TOP, 0], [w, TOP, -0.3], [0, TOP, -0.3], CREAM); plinth(m, w); rows(m, w, 2) }
  deck(m, f, [0, l, -7.6, 0], TERRACE, FELT, 0.8)
  for (const [u0, u1, out, inn] of [[-0.4, 8.3, 'left', 'right'], [28.5, l - 0.3, 'right', 'left']] as const) {
    let w = f.stand(m, out, u0, u1, -55.6, -7.6)
    lifts(m, 0, w, 0, EAVES, WALL); plinth(m, w); rows(m, w, 11); attic(m, w, 11); long(m, w)
    w = f.stand(m, inn, u0, u1, -55.6, -7.6)
    lifts(m, 0, w, 0, EAVES, WALL); rows(m, w, 10, 9); attic(m, w, 10)
    w = f.stand(m, 'back', u0, u1, -55.6, -7.6)
    lifts(m, 0, w, 0, EAVES, WALL); plinth(m, w); rows(m, w, 2); attic(m, w, 2)
    w = f.stand(m, 'front', u0, u1, -55.6, -7.6)
    m.panel(0, w, TERRACE - 1, EAVES, 0, WALL)
    f.hipped(m, u0, u1, -55.6, -7.6, EAVES, RIDGE, TILE, 0.5)
  }
  // The wing between the two, and the little one that ends in a turret behind the terrace.
  for (const side of ['front', 'back'] as const) { const w = f.stand(m, side, 8.3, 28.5, -23.4, -17.6); m.panel(0, w, 0, EAVES, 0, WALL); rows(m, w, 4, 9); attic(m, w, 4) }
  f.gabled(m, 5, 31.8, -23.4, -17.6, EAVES, 19.3, TILE)
  let w = f.stand(m, 'back', 8.3, 28.5, -7.6, 0)
  m.panel(0, w, 0, TERRACE, 0, WALL); rows(m, w, 4, 9)
  f.block(m, 15.6, 21.4, -12.1, -7.8, 0, 21, WALL)
  w = f.stand(m, 'front', 15.6, 21.4, -12.1, -7.8)
  for (const u of [1.5, 4.3]) light(m, u, 1, 18.2, 19.8, 9, BLIND)
  f.hipped(m, 15.6, 21.4, -12.1, -7.8, 21, 22.2, TILE, 0.4)
  deck(m, f, [8.3, 28.5, -17.6, -7.6], 3.4, GREY)
  // The hall between the wings, in its two strips of low roof.
  deck(m, f, [8.3, 28.5, -55.4, -23.4], 3.6, GREY)
  f.block(m, 11.7, 25.2, -52.4, -23.4, 3.6, 8, WALL)
  for (const side of ['left', 'right'] as const) { const h = f.stand(m, side, 11.7, 25.2, -52.4, -23.4); for (let i = 0; i < 7; i += 1) light(m, ((i + 0.5) * h) / 7, 1.6, 5.2, 7, 6) }
  f.gabled(m, 11.7, 25.2, -52.4, -23.4, 8, 9.6, TILE)
  w = f.stand(m, 'back', 11.7, 25.2, -52.4, 0)
  m.quad([0, 8, 0], [w, 8, 0], [w / 2, 9.6, 0], [w / 2, 9.6, 0], WALL)
  w = f.stand(m, 'back', 8.3, 28.5, -55.4, 0)
  m.panel(0, w, 0, 3.6, 0, WALL)
  // The solar panels on the slope of the north wing that looks south.
  closer(m, 1, () => {
    for (let i = 0; i < 24; i += 1) {
      const d = -48.4 + i * 1.62
      if (d > -24.6 && d < -16.4) continue
      f.slope(m, panel(5.1, 7.9, d, d + 1.5), CELLS)
    }
  })
  fence(m, f)
}
const CELLS = paint(0x101a2c, 'glow')
/** A piece of the slope between two distances from the north wall, a hand over its tiles. */
function panel(u0: number, u1: number, d0: number, d1: number): Four {
  const y = (u: number): number => RIDGE - ((u - 3.95) / 4.85) * (RIDGE - EAVES) + 0.16
  return [[u1, y(u1), d0], [u1, y(u1), d1], [u0, y(u0), d1], [u0, y(u0), d0]]
}

function plinth(m: Mason, l: number): void { m.panel(0, l, 0, PLINTH, 0.05, QUOIN); closer(m, 1, () => m.panel(0, l, 5.2, 5.38, 0.06, CREAM)) }
/** What breaks the length of a wing: courses at its corners, a band under the top floor, pipes between the windows, and the doors to the yard. */
function long(m: Mason, l: number): void {
  for (const u of [0, l - 1.3]) {
    m.box(u, u + 1.3, 0, EAVES - 0.3, 0, 0.12, QUOIN)
    closer(m, 2, () => { for (let y = 0.55; y < EAVES - 0.6; y += 0.55) m.panel(u, u + 1.3, y, y + 0.05, 0.14, BLIND) })
  }
  closer(m, 1, () => { m.box(0, l, 15.1, 15.4, 0, 0.16, CREAM); m.box(0, l, EAVES - 0.35, EAVES - 0.05, 0, 0.3, CREAM) })
  const step = l / 11
  pipes(m, [2, 5, 9].map((i) => i * step), 0, EAVES - 0.4)
  exit(m, 3 * step); exit(m, 8 * step)
  for (const i of [1, 6, 10]) grille(m, i * step - 0.6, i * step + 0.6, 0.5, 1.2)
  // Boxes of the air conditioning, where somebody has had one put.
  closer(m, 2, () => { for (const [i, y] of [[1, 5.6], [4, 9], [6, 5.6], [7, 12.3], [9, 9]] as const) m.box(i * step - 0.45, i * step + 0.45, y, y + 0.65, 0, 0.35, WHITE) })
}
function rows(m: Mason, l: number, columns: number, one = 5): void {
  for (const y of FLOORS) for (let i = 0; i < columns; i += 1) {
    const u = ((i + 0.5) * l) / columns
    closer(m, 1, () => { m.panel(u - 0.95, u + 0.95, y - 0.05, y + 2.1, 0.04, CREAM); m.box(u - 1.05, u + 1.05, y - 0.22, y - 0.05, 0, 0.16, CREAM) })
    light(m, u, 1.5, y, y + 1.9, one, BLIND, 0.03)
  }
}
function attic(m: Mason, l: number, columns: number): void { for (let i = 0; i < columns; i += 1) light(m, ((i + 0.5) * l) / columns, 1.3, 16, 17, 12, BLIND) }

function front(m: Mason, f: Frame, l: number): void {
  f.stand(m, 'front', 0, l, -7.6, 0)
  lifts(m, 0, l, 0, TOP, WALL); plinth(m, l)
  // Pilasters of courses at its corners and to both sides of the porch.
  for (const [u0, u1] of [[0, 1.5], [l - 1.5, l], [MID - 6.2, MID - 4.8], [MID + 4.8, MID + 6.2]] as const) {
    m.box(u0, u1, 0, TOP - 0.7, 0, 0.14, QUOIN)
    closer(m, 2, () => { for (let y = 0.55; y < TOP - 1; y += 0.55) m.panel(u0, u1, y, y + 0.05, 0.16, BLIND) })
  }
  m.cornice(0, l, TOP - 0.75, 0.5, 0.5, CREAM, 0, true)
  m.back(0, l, TERRACE, TOP, -0.3, WALL)
  m.quad([0, TOP, 0.02], [l, TOP, 0.02], [l, TOP, -0.3], [0, TOP, -0.3], CREAM)
  // Two floors in one white frame, and a small window over it.
  const tall = (u: number, w: number): void => {
    m.panel(u - w / 2 - 0.3, u + w / 2 + 0.3, 5.5, 11.6, 0.04, WHITE)
    for (const y of [5.9, 9.3]) light(m, u, w, y, y + 1.9, 4, BLIND, 0.03)
    m.panel(u - w / 2 - 0.2, u + w / 2 + 0.2, 12.4, 14, 0.04, WHITE)
    light(m, u, w - 0.2, 12.6, 13.8, 5, BLIND, 0.03)
  }
  for (const [from, to] of [[1.5, MID - 6.2], [MID + 6.2, l - 1.5]] as const) for (let i = 0; i < 3; i += 1) {
    const u = from + ((i + 0.5) * (to - from)) / 3
    tall(u, 1.5)
    m.panel(u - 1.1, u + 1.1, 2.1, 4.5, 0.06, WHITE)
    light(m, u, 1.8, 2.3, 4.3, 5, BLIND, 0.05)
    closer(m, 1, () => m.balustrade(u - 1.05, u + 1.05, 5.45, 0.8, 0.22, WHITE, 9))
  }
  // Between the pilasters it is white, three windows wide, and five narrow ones over them, every other one blind.
  m.panel(MID - 4.4, MID + 4.4, 5.5, 11.7, 0.05, WHITE)
  for (const k of [-1, 0, 1]) for (const y of [5.9, 9.2]) light(m, MID + k * 2.8, 1.9, y, y + 2, 3, BLIND, 0.04)
  m.panel(MID - 4.4, MID + 4.4, 12.4, 14.2, 0.05, WHITE)
  for (const k of [-2, 0, 2]) light(m, MID + k * 1.7, 1.4, 12.6, 14, 4, BLIND, 0.04)
  closer(m, 1, () => { for (const k of [-1, 1]) m.panel(MID + k * 1.7 - 0.5, MID + k * 1.7 + 0.5, 12.7, 13.9, 0.07, CREAM) })
  porch(m, f)
}

function porch(m: Mason, f: Frame): void {
  const a = MID - 5, b = MID + 5, out = 4.6
  // The doors behind, under a lamp.
  m.flood = { colour: [0.62, 0.46, 0.28], from: [PLINTH], reach: 4 }
  f.stand(m, 'front', a, b, -1, 0.03)
  m.panel(0, b - a, PLINTH, 5, 0, CREAM)
  for (const u of [2, 5, 8]) m.panel(u - 0.85, u + 0.85, PLINTH, 4.4, 0.05, DARK)
  m.flood = STREET
  f.block(m, a, b, 0, out, 0, PLINTH, QUOIN, ['front', 'left', 'right'])
  deck(m, f, [a, b, 0, out], PLINTH, GREY, 0.8)
  f.block(m, a - 0.2, b + 0.2, 0, out + 0.2, 4.9, 5.5, CREAM, ['front', 'left', 'right'])
  deck(m, f, [a - 0.2, b + 0.2, 0, out + 0.2], 5.5, GREY)
  f.stand(m, 'front', a, b, 0, out)
  m.quad([0, 4.9, -out], [b - a, 4.9, -out], [b - a, 4.9, 0], [0, 4.9, 0], CREAM, 0.5, 0.6)
  for (const u of [0.35, 2.5, b - a - 2.5, b - a - 0.35]) m.block(u - 0.3, u + 0.3, PLINTH, 4.9, -0.6, 0, QUOIN)
  m.balustrade(-0.1, b - a + 0.1, 5.5, 1, 0.1, CREAM, 4)
  closer(m, 1, () => {
    m.balustrade(2.9, b - a - 2.9, PLINTH, 0.95, -0.2, WHITE, 6)
    for (const side of ['left', 'right'] as const) { const w = f.stand(m, side, a - 0.1, b + 0.1, 0, out); m.balustrade(0, w, 5.5, 1, 0, CREAM, 4) }
  })
  // One flight of steps to each side of the middle.
  const n = 8
  for (const u of [a, b - 2.7]) {
    for (let k = 0; k < n; k += 1) {
      const y = PLINTH - ((k + 1) * PLINTH) / n, d = out + k * 0.42
      closer(m, 1, () => { f.stand(m, 'front', u, u + 2.7, d - 0.4, d); m.panel(0, 2.7, y, y + PLINTH / n, 0, CREAM) })
      deck(m, f, [u, u + 2.7, d, d + 0.42], Math.max(y, 0.04), GREY, 0.7)
    }
    for (const side of [u - 0.15, u + 2.7]) for (const face of ['left', 'right'] as const) {
      const w = f.stand(m, face, side, side + 0.15, out, out + 3.4), down = face === 'left'
      m.quad([0, 0, 0], [w, 0, 0], [w, down ? 0.9 : PLINTH + 0.9, 0], [0, down ? PLINTH + 0.9 : 0.9, 0], WHITE)
    }
  }
}

/** The wall to the avenue: pillars with their caps, and a green mesh between them. */
function fence(m: Mason, f: Frame): void {
  f.stand(m, 'front', -10, 47, 0, 10.4)
  const step = 57 / 14
  for (let i = 0; i <= 14; i += 1) {
    const u = i * step
    m.block(u - 0.35, u + 0.35, 0, 2.6, -0.7, 0, QUOIN)
    closer(m, 1, () => m.block(u - 0.45, u + 0.45, 2.6, 2.85, -0.8, 0.1, CREAM))
    // The two gates stand before the steps.
    if (i === 14 || i === 6 || i === 8) continue
    m.block(u + 0.35, u + step - 0.35, 0, 0.8, -0.5, -0.2, GREY)
    m.block(u + 0.35, u + step - 0.35, 0.8, 2.3, -0.37, -0.33, MESH)
  }
}
