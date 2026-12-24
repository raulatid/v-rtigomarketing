/**
 * Santiago el Mayor, in the neighbourhood of its name: a front with a broken gable, a tall splayed
 * arch over its door and a square tower of bells on the north corner, under a
 * pyramid of tiles.
 * The plan is the cadastre's. The front and the tower were undone from the
 * perspective of one photograph of Commons with that plan for scale, two or three
 * hands off at the top of the tower. The ridge of the nave is where the aerial
 * photograph of the IGN shows it; how high it is, the north side and the back,
 * that no picture shows, are guesses, and the relief in the arch could not be made
 * out: an apostle stands for it.
 */
import { foot, tent } from './barrioKit'
import { LAMPLIT, lit, pierced, spandrels } from './conventKit'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, curtain, Frame, strip, WORLD } from './santoDomingoKit'

const CREAM = paint(0xc9b585, 'plaster'), WHITE = paint(0xcdc6b6, 'plaster'), OCHRE = paint(0xb48a55, 'plaster'), FOOT = paint(0x6e5c46, 'plaster'), BRICK = paint(0x99664a, 'brick'), TILE = paint(0xa05d42, 'tile')
const SUNK = paint(0xa08c62, 'plaster')
const BRONZE = paint(0x3c5a4a, 'plaster'), VOID = paint(0x0f0c0a, 'plaster'), BLUE = paint(0x33528c, 'plaster'), IRON = paint(0x23221f, 'plaster'), BELL = paint(0x4a4334, 'plaster')

/** The front, from the corner of the tower to the south one. */
const F = new Frame([550.6, 1299], [556, 1310.7]), W = 14.35
const TOWER = 3.5, BACK = -3.5, OUT = 0.15
/** The middle of the front beside the tower, and how far from it the gable begins. */
const MID = (TOWER + W) / 2, HALF = 3.42
const LEVEL = 11.2, APEX = 12.7, THICK = 0.72
const IMPOST = 16.7, HEAD = 20.5, BRIM = 20.9, TIP = 25.6

/** The nave is not square to its front: its own axes, from the north wall to the south one. */
const B = new Frame(F.at(0.9, -0.7), F.at(0.9 + 9.991, -0.7 + 0.425)), WIDE = 13.6, END = -27.6
const NAVE = [1.65, 11.95] as const, AISLE = 5.7, LEAN = 6.4, EAVES = 9.75, RIDGE = 11.3

function ledge(m: Mason, u0: number, u1: number, y: number, h: number, out: number, p: Paint, d = 0): void {
  m.mould(u0, u1, y - h, [[0, 0], [out * 0.4, h * 0.3], [out, h * 0.7], [out, h], [0, h + 0.05]], p, d, 2)
}

function front(m: Mason): void {
  m.flood = { colour: [1, 0.78, 0.52], from: [0, 5.8], reach: 6 }
  const l = F.stand(m, 'front', 0, W, -THICK, 0), a = TOWER - 0.05
  lit(m, l, [0], [5.7, LEVEL], 3, 5)
  pierced(m, a, W, 0, 5.4, 0, CREAM, [{ u: MID, w: 3.14 }], [{ y0: 0, y1: 4.83 }], 0.4, () => BRONZE)
  spandrels(m, MID, 3.14, 4.83, 1.25, 0, 0.4, CREAM)
  // Over the door the tall arch, sunk in two steps round its white relief.
  pierced(m, a, W, 5.4, LEVEL, 0, CREAM, [{ u: MID, w: 4.86 }], [{ y0: 5.8, y1: 10.79 }], 0.4, () => SUNK)
  spandrels(m, MID, 4.86, 10.79, 2.43, 0, 0.4, CREAM, 10)
  m.panel(MID - 1.21, MID + 1.21, 5.8, 8.27, -0.36, WHITE)
  m.disc(MID, 8.27, 1.21, -0.36, WHITE, 0.5, 12)
  closer(m, 1, () => {
    m.arch(MID, 8.27, 1.21, 1.21, 0.3, -0.4, -0.22, WHITE, 8)
    for (const s of [-1, 1]) m.box(MID + s * 1.36 - 0.15, MID + s * 1.36 + 0.15, 5.8, 8.27, -0.4, -0.22, WHITE)
    m.statue(MID, 5.95, -0.2, 2.9, WHITE)
    m.arch(MID, 3.58, 1.57, 1.25, 0.32, 0, 0.12, WHITE, 8)
  })
  closer(m, 2, () => { for (const s of [-1, 1]) for (const y of [0.4, 1.5, 2.6]) m.box(MID + s * 0.75 - 0.5, MID + s * 0.75 + 0.5, y, y + 0.85, -0.4, -0.33, BRONZE) })
  for (const s of [-1, 1]) {
    const u = MID + s * (HALF - 0.25), side = s < 0 ? (TOWER + MID - HALF) / 2 : (W + MID + HALF) / 2
    m.box(u - 0.3, u + 0.3, 0, 10.2, 0, 0.13, WHITE)
    m.disc(side, 9.45, 0.46, 0.05, WHITE, 0.5, 10)
    closer(m, 1, () => { m.box(side - 0.05, side + 0.05, 9.15, 9.75, 0.05, 0.09, BRICK); m.box(side - 0.3, side + 0.3, 9.42, 9.5, 0.05, 0.09, BRICK) })
    foot(m, s < 0 ? a : MID + 1.95, s < 0 ? MID - 1.95 : W, FOOT, 0.8)
  }
  ledge(m, MID - HALF, MID + HALF, 5.85, 0.4, 0.28, WHITE)
  const line = [[TOWER, LEVEL], [MID - HALF, LEVEL], [MID, APEX], [MID + HALF, LEVEL], [W, LEVEL]] as const
  curtain(m, line.slice(1, 4), LEVEL - 0.1, 0, CREAM)
  // Its two cornices of toothed brick follow the gable.
  strip(m, [[MID - HALF, 10.12], [MID, 12.05], [MID + HALF, 10.12]], 0.24, 0, 0.2, WHITE)
  strip(m, line.map(([u, y]): Point => [u, y - 0.02]), 0.2, -THICK - 0.08, 0.14, WHITE)
  // The end of the wall, and what rises of it over the roofs.
  m.panel(0, F.stand(m, 'right', 0, W, -THICK, 0), 0, LEVEL, 0, CREAM)
  F.stand(m, 'back', 0, W, -THICK, 0)
  curtain(m, line.map(([u, y]): Point => [W - u, y]).reverse(), AISLE, 0, CREAM)
  F.block(m, MID - 0.36, MID + 0.36, -THICK, 0, 12.4, 13.45, WHITE)
  F.stand(m, 'front', 0, W, -THICK, -0.36)
  m.block(MID - 0.42, MID + 0.42, 13.42, 13.52, -0.4, 0.4, WHITE)
  m.box(MID - 0.06, MID + 0.06, 13.5, 14.8, -0.06, 0.06, IRON)
  m.box(MID - 0.42, MID + 0.42, 14.2, 14.32, -0.06, 0.06, IRON)
}

function tower(m: Mason): void {
  m.flood = { colour: [1, 0.79, 0.54], from: [0, IMPOST], reach: 6.5 }
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    // Of the inner sides only what clears the nave is seen.
    const l = F.stand(m, side, 0, TOWER, BACK, OUT), y0 = side === 'right' ? LEVEL - 2 : side === 'back' ? AISLE - 0.1 : 0, u = l / 2
    lit(m, l, [y0], [IMPOST], 2.6, 5)
    m.panel(0, l, y0, IMPOST, 0, WHITE)
    m.panel(0.42, l - 0.42, Math.max(1, y0 + 0.4), IMPOST - 0.6, 0.03, CREAM)
    if (!y0) foot(m, 0, l, FOOT, 0.9)
    ledge(m, 0, l, IMPOST, 0.3, 0.22, WHITE)
    lit(m, l, [IMPOST], [HEAD], 2.6, 5)
    pierced(m, 0, l, IMPOST, HEAD, 0, WHITE, [{ u, w: 1.2 }], [{ y0: 17.35, y1: 20 }], 0.45, () => LAMPLIT)
    spandrels(m, u, 1.2, 20, 0.6, 0, 0.45, WHITE, 6)
    closer(m, 1, () => { m.box(u - 0.85, u + 0.85, 17.2, 17.35, 0, 0.35, WHITE); m.turned(u, -0.28, 18.3, [[0.36, 0], [0.28, 0.2], [0.2, 0.55], [0, 0.65]], BELL, 6) })
    closer(m, 2, () => { m.box(u - 0.8, u + 0.8, 18.12, 18.17, 0.28, 0.32, IRON); for (let k = -5; k <= 5; k += 1) m.box(u + k * 0.15 - 0.012, u + k * 0.15 + 0.012, 17.35, 18.12, 0.29, 0.31, IRON) })
    m.mould(0, l, HEAD - 0.35, [[0, 0], [0.16, 0.12], [0.16, 0.3], [0.5, 0.5], [0.5, BRIM - HEAD + 0.35]], BRICK, 0, 2)
  }
  F.stand(m, 'front', 0, TOWER, BACK, OUT)
  for (const y of [2.05, 8.2, 11.3]) closer(m, 1, () => { m.panel(1.42, 1.94, y, y + 0.85, 0.05, VOID); m.box(1.3, 2.06, y - 0.12, y, 0.03, 0.12, WHITE) })
  m.disc(TOWER / 2, 15.2, 0.62, 0.06, WHITE, 0.5, 12)
  m.disc(TOWER / 2, 15.2, 0.5, 0.08, BLUE, 0.5, 12)
  closer(m, 1, () => { m.box(TOWER / 2 - 0.02, TOWER / 2 + 0.03, 15.2, 15.6, 0.08, 0.1, WHITE); m.box(TOWER / 2 - 0.3, TOWER / 2, 15.18, 15.23, 0.08, 0.1, WHITE) })
  // The pyramid, and a finial on each corner of its brim.
  m.weather = null
  m.flood = { colour: [0.95, 0.7, 0.45], from: [BRIM], reach: 4 }
  const u = TOWER / 2, d = (BACK + OUT) / 2, [x, z] = F.at(u, d), h = TOWER / 2
  const ring = [[u - h, d - h], [u + h, d - h], [u + h, d + h], [u - h, d + h]].map(([p, q]) => F.at(p!, q!))
  for (const [from, to] of tent(m, ring, 21.75, [x, TIP, z], 0.55, 2, TILE)) closer(m, 1, () => WORLD.comb(m, from, to, TILE))
  m.at([x, z], F.at(u + 1, d))
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.turned(s * (h + 0.22), t * (h + 0.22), BRIM, [[0.26, 0], [0.26, 0.25], [0.14, 0.38], [0.24, 0.65], [0.06, 1.05], [0, 1.25]], WHITE, 5)
  m.turned(0, 0, TIP - 0.15, [[0.16, 0], [0.16, 0.25], [0.04, 0.4], [0.04, 1.7]], IRON, 4)
  closer(m, 1, () => { m.box(-0.4, 0.4, TIP + 0.85, TIP + 0.91, -0.02, 0.02, IRON); m.box(0.1, 0.42, TIP + 0.92, TIP + 1.2, -0.01, 0.01, IRON) })
}

/** The nave over two low aisles; the south one is the ochre wall of the lane of the Santísimo. */
function nave(m: Mason): void {
  m.flood = { colour: [0.95, 0.72, 0.47], from: [0], reach: 5 }
  const aisle = (side: 'left' | 'right', u: number, d0: number, d1: number, end: boolean): void => {
    const s = side === 'left' ? -1 : 1, inner = side === 'left' ? NAVE[0] : NAVE[1]
    let l = B.stand(m, side, side === 'left' ? u : inner, side === 'left' ? inner : u, d0, d1)
    lit(m, l, [0], [AISLE], 5, 5, 1.1)
    m.panel(0, l, 0, AISLE, 0, OCHRE)
    m.panel(0, l, 4.75, 5.3, 0.04, WHITE)
    foot(m, 0, l, FOOT, 1)
    m.mould(0, l, 5.35, [[0, 0], [0.12, 0.1], [0.12, 0.2], [0.38, 0.32], [0.38, 0.4]], BRICK, 0, 2)
    if (end) {
      l = B.stand(m, 'back', Math.min(u, inner), Math.max(u, inner), d0, d1)
      m.panel(0, l, 0, AISLE, 0, OCHRE)
      m.quad([0, AISLE, 0], [l, AISLE, 0], [s < 0 ? 0 : l, LEAN, 0], [s < 0 ? 0 : l, LEAN, 0], OCHRE)
    }
    m.weather = null
    B.slope(m, [[u + s * 0.45, AISLE + 0.02, d0 - 0.25], [u + s * 0.45, AISLE + 0.02, d1], [inner, LEAN, d1], [inner, LEAN, d0 - 0.25]], TILE)
  }
  aisle('right', WIDE, END, -0.05, true)
  aisle('left', 0, -13, -2.6, false)
  aisle('left', 0.95, END, -13, true)
  m.flood = { colour: [0.85, 0.65, 0.42], from: [LEAN], reach: 4 }
  for (const side of ['left', 'right'] as const) {
    const l = B.stand(m, side, NAVE[0], NAVE[1], END, 0)
    lit(m, l, [LEAN], [EAVES], 5, 5)
    m.panel(0, l, AISLE, EAVES, 0, CREAM)
    for (let i = 0; i < 6; i += 1) m.box(((i + 0.5) * l) / 6 - 0.22, ((i + 0.5) * l) / 6 + 0.22, LEAN - 0.4, EAVES - 0.3, 0, 0.12, WHITE)
    ledge(m, 0, l, EAVES - 0.05, 0.3, 0.3, BRICK)
  }
  m.flood = { colour: [0.95, 0.72, 0.47], from: [0], reach: 5 }
  const l = B.stand(m, 'back', NAVE[0], NAVE[1], END, 0)
  lit(m, l, [0], [EAVES], 5, 5)
  curtain(m, [[0, EAVES], [l / 2, RIDGE], [l, EAVES]], 0, 0, CREAM)
  foot(m, 0, l, FOOT, 1)
  m.weather = null
  B.gabledAcross(m, NAVE[0], NAVE[1], END - 0.3, -0.1, EAVES, RIDGE, TILE, 0.5)
  closer(m, 1, () => B.comb(m, [(NAVE[0] + NAVE[1]) / 2, RIDGE, END - 0.3], [(NAVE[0] + NAVE[1]) / 2, RIDGE, -0.6], TILE))
}

export function santiagoMayor(m: Mason): void {
  front(m)
  tower(m)
  nave(m)
  m.at([0, 0], [1, 0])
}
