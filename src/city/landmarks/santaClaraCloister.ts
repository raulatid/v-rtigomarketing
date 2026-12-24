/**
 * The convent of Santa Clara on what was the lesser palace of the emirs: four
 * wings of plaster and old tile round their long pool, that runs between
 * hedges from one gallery to the other. Its plan is of the aerial photograph.
 */
import { arcade, cypress, HEDGE, hedge, house, LAMPLIT, lit, pierced, pond, side, shutter, spandrels } from './conventKit'
import { GLASS, type Mason, paint, type Point, RAIL } from './mason'
import { EAVE, OCHRE, STONE, TILE, VOID } from './santaClaraFront'
import { closer, curtain, Frame, strip } from './santoDomingoKit'

const CREAM = paint(0xd9c2a4, 'plaster'), PALE = paint(0xe4d6bb, 'plaster'), SHUTTERS = paint(0x7d5134, 'wood'), YELLOW = paint(0xdfcaa2, 'plaster'), WHITE = paint(0xe9e5da, 'plaster'), RUBBLE = paint(0xa8957a), CLAY = paint(0xb0705a), PATH = paint(0xb58a70), FOOT = paint(0x7e725f, 'plaster'), OLD = paint(0x86624a, 'tile'), BRONZE = paint(0x3a2c1c, 'metal'), GRILLE = paint(0x3c3c40, 'metal')

/** From its south-west corner along the street of Santa Clara. `d` grows towards the street. */
const c = new Frame([-202, -382.0], [-149, -383.4])

export function cloister(m: Mason): void {
  m.flood = { colour: [0.92, 0.68, 0.42], from: [0, 7], reach: 4.6 }
  south(m)
  // The taller house of the corner, the long low wing of the lane and what closes the north-east.
  house(m, c, [0, 13.4, -14.6, -0.6], 10.9, 13.2, CREAM, OLD, EAVE, { front: { rows: [{ y0: 1.4, y1: 3.2 }, { y0: 4.8, y1: 6.4 }, { y0: 8.6, y1: 9.7 }], every: 3.4, w: 1 }, left: { rows: [{ y0: 4.8, y1: 6.2 }, { y0: 8.6, y1: 9.7 }], every: 3.6, w: 0.95 }, back: { rows: [{ y0: 8.5, y1: 9.6 }], every: 3, w: 0.95 }, right: { rows: [{ y0: 8.7, y1: 9.7 }], every: 3.4, w: 0.95 } }, VOID, FOOT)
  lane(m)
  north(m)
  east(m)
  garden(m)
}

/** The wing of the street, its bars and its chimneys, and the gallery it gives to the garden. */
function south(m: Mason): void {
  const [u0, u1, d0, d1] = [13.4, 43.2, -11, 0], eaves = 9.6, l = c.stand(m, 'front', u0, u1, d0, d1)
  lit(m, l, [0], [eaves - 0.3], 4.3, 2.7, 1.2)
  // Two rows of wide barred windows, and under the eaves a row of small ones, one every other step.
  const wide = [10.1, 18.6, 27.4], n = 15, step = l / n
  pierced(m, 0, l, 0, 7.5, 0, CREAM, wide.map((u) => ({ u, w: 2.3 })), [{ y0: 1.2, y1: 3.6 }, { y0: 4.1, y1: 6.7 }], 0.3, () => VOID)
  m.panel(0, l, 7.5, eaves, 0, CREAM)
  for (let i = 0; i < n; i += 1) shutter(m, (i + 0.5) * step, 0.9, 7.85, 8.9, i % 5 === 3 ? LAMPLIT : VOID, CREAM)
  m.box(0, l, 0, 0.8, 0, 0.07, FOOT)
  closer(m, 1, () => { for (const u of wide) for (const [y0, y1] of [[1.1, 3.7], [4, 6.8]] as const) { m.panel(u - 1.25, u + 1.25, y0, y1, 0.16, RAIL, 0.2); m.box(u - 1.28, u + 1.28, y1, y1 + 0.07, 0, 0.18, GRILLE); m.box(u - 1.28, u + 1.28, y0 - 0.07, y0, 0, 0.18, GRILLE) } })
  m.mould(0, l, eaves - 0.32, [[0, 0], [0.14, 0.06], [0.2, 0.16], [0.45, 0.26], [0.45, 0.34], [0, 0.34]], EAVE, 0, 3)
  // From the garden: the gallery with its roof, and over it the upper floor.
  const g = c.stand(m, 'back', u0, u1, d0 - 4.2, d1)
  lit(m, g, [0, 3.6], [5.7], 3.7, 5, 0.8)
  arcade(m, g, 5.9, WHITE, 3.75, 1.75, GLASS, GLASS)
  c.stand(m, 'back', u0, u1, d0, d1)
  side(m, g, eaves, CREAM, EAVE, { rows: [{ y0: 7.9, y1: 8.9 }], every: 4.2, w: 1 }, VOID, undefined, 6.5)
  m.weather = null
  c.slope(m, [[u0, 5.95, d0 - 4.75], [u1, 5.95, d0 - 4.75], [u1, 7.25, d0], [u0, 7.25, d0]], TILE)
  c.gabled(m, u0 - 0.2, u1 + 0.2, d0, d1, eaves, 12.2, TILE, 0.55)
  closer(m, 1, () => c.comb(m, [u0, 12.2, (d0 + d1) / 2], [u1, 12.2, (d0 + d1) / 2], TILE))
  // Three wide dormers on the eaves, and the chimneys behind them.
  for (const u of [23.4, 31.2, 39.4]) {
    for (const [side, a, b] of [['right', 10.6, 11.35], ['left', 11.35, 10.6]] as const) { const w = c.stand(m, side, u - 2.2, u + 2.2, -3.8, -0.5), foot = side === 'right' ? [9.8, 11.35] : [11.35, 9.8]; m.quad([0, foot[0]!, 0], [w, foot[1]!, 0], [w, b, 0], [0, a, 0], CREAM) }
    c.stand(m, 'front', u - 2.2, u + 2.2, -3.8, -0.5)
    m.panel(0, 4.4, 9.7, 10.6, 0, CREAM)
    m.weather = null
    closer(m, 1, () => { for (const k of [1.1, 2.2, 3.3]) m.panel(k - 0.32, k + 0.32, 9.98, 10.45, 0.02, VOID, 0.3, 0.8) })
    c.slope(m, [[u - 2.45, 10.58, -0.2], [u + 2.45, 10.58, -0.2], [u + 2.45, 11.42, -3.9], [u - 2.45, 11.42, -3.9]], TILE)
  }
  for (const [u, d, y] of [[22.5, -6, 13.2], [30, -6, 13.2], [37.2, -6, 13.2], [23.5, -9.4, 12.2], [31.8, -9.2, 12.4]] as const) closer(m, 1, () => c.chimney(m, u, d, 10.2, y, CREAM, CLAY, 0.5))
}

function lane(m: Mason): void {
  const [u0, u1, d0, d1] = [0, 8.6, -62, -14.6], eaves = 7.5
  for (const face of ['left', 'right'] as const) side(m, c.stand(m, face, u0, u1, d0, d1), eaves, CREAM, EAVE, { rows: [{ y0: 1.6, y1: 3 }, { y0: 5, y1: 6.3 }], every: 5, w: 1 }, VOID, FOOT)
  m.weather = null
  c.gabledAcross(m, u0, u1, d0, d1, eaves, 9.7, OLD, 0.55)
  closer(m, 1, () => c.comb(m, [(u0 + u1) / 2, 9.7, d0], [(u0 + u1) / 2, 9.7, d1], OLD))
  // The old wall of rubble between its yard and the garden.
  for (const face of ['left', 'right'] as const) {
    const l = c.stand(m, face, 13.6, 14.1, -47, -15.2)
    lit(m, l, [0], [6.4], 5, 4.5, 1.4)
    m.panel(0, l, 0, 6.4, 0, RUBBLE, 1)
    closer(m, 1, () => { for (const y of [1.5, 3, 4.5]) m.box(0, l, y, y + 0.16, 0, 0.02, CLAY) })
    m.box(0, l, 6.4, 6.55, -0.3, 0.1, CLAY)
  }
  m.weather = null
}

/** The hall of the palace, behind its own gallery: one roof goes over the two of them. */
function north(m: Mason): void {
  const [u0, u1, d0, d1] = [0, 50, -62.4, -47], eaves = 7.4, ridge = 12.2, comb = -57.2
  const l = c.stand(m, 'front', 14.1, 43, d0, d1)
  lit(m, l, [0, 4.6], [eaves - 0.2], 3.7, 5, 0.8)
  arcade(m, l, eaves, WHITE, 4.1, 1.8, GLASS, GLASS)
  c.stand(m, 'front', u0, 14.1, d0, d1)
  m.weather = null
  m.panel(8.6, 14.1, 0, eaves, 0, CREAM)
  side(m, c.stand(m, 'back', u0, u1, d0, d1), 9.9, CREAM, EAVE, { rows: [{ y0: 1.6, y1: 3.2 }, { y0: 5, y1: 6.5 }, { y0: 8, y1: 9.1 }], every: 4.9, w: 1.05 }, VOID, FOOT)
  for (const face of ['left', 'right'] as const) {
    const w = c.stand(m, face, u0, u1, d0, d1), at = (d: number): number => (face === 'left' ? d - d0 : d1 - d)
    lit(m, w, [0], [9], 5, 5)
    m.panel(0, w, 0, eaves, 0, CREAM)
    const low = face === 'left', a = at(low ? d0 : d1), b = at(low ? d1 : d0), top = at(comb)
    if (low) m.quad([a, eaves, 0], [b, eaves, 0], [top, ridge - 0.05, 0], [a, 9.9, 0], CREAM)
    else m.quad([a, eaves, 0], [b, eaves, 0], [top, ridge - 0.05, 0], [top, ridge - 0.05, 0], CREAM)
    if (!low) m.quad([b, eaves, 0], [b, 9.9, 0], [top, ridge - 0.05, 0], [top, ridge - 0.05, 0], CREAM)
  }
  m.weather = null
  c.slope(m, [[u0 - 0.4, eaves + 0.02, d1 + 0.6], [u1 + 0.4, eaves + 0.02, d1 + 0.6], [u1 + 0.4, ridge, comb], [u0 - 0.4, ridge, comb]], TILE)
  c.slope(m, [[u0 - 0.4, 9.7, d0 - 0.6], [u1 + 0.4, 9.7, d0 - 0.6], [u1 + 0.4, ridge, comb], [u0 - 0.4, ridge, comb]], OLD)
  closer(m, 1, () => c.comb(m, [u0, ridge, comb], [u1, ridge, comb], TILE))
  for (const u of [11, 24, 38]) closer(m, 1, () => c.chimney(m, u, -59.4, 10.4, 13.2, CREAM, CLAY, 0.5))
}

/** The house on the corner: a lean-to of tile that comes down to the street, and across its back a taller body. Its side to the yard is the cadastre's photograph; that to the street, plain. */
function corner(m: Mason): void {
  const [u0, u1, d0, d1] = [42.8, 53.2, -8.6, 5.6], mid = -3.2, low = 7.1, high = 9.9, top = 10.6
  let l = c.stand(m, 'right', u0, u1, d0, d1)
  lit(m, l, [0], [low], 4.4, 4.8, 1.1)
  m.panel(0, d1 - mid, 0, low, 0, PALE)
  m.panel(d1 - mid, l, 0, top, 0, PALE)
  m.quad([0, low, 0], [d1 - mid, low, 0], [d1 - mid, high, 0], [d1 - mid, high, 0], PALE)
  // Shutters of brown wood, a balcony door among them, two holes under the eaves and an old arch at the foot.
  for (const [u, w, y0, y1, back] of [[3.7, 1.3, 3.8, 5.5, SHUTTERS], [5.7, 0.85, 4.4, 5.4, SHUTTERS], [7.3, 1.25, 3.6, 5.5, SHUTTERS], [8.8, 0.75, 7.9, 8.7, VOID], [12.5, 1, 8.9, 10, VOID]] as const) shutter(m, u, w, y0, y1, back, PALE)
  closer(m, 1, () => { m.disc(6.9, 1.5, 0.95, 0.07, VOID, 0.4, 12); m.panel(5.95, 7.85, 0, 1.5, 0.04, VOID, 0.4) })
  l = c.stand(m, 'front', u0, u1, d0, d1)
  lit(m, l, [0], [low], 4.4, 4.8, 1.1)
  m.panel(0, l, 0, low, 0, PALE)
  for (let i = 0; i < 3; i += 1) for (const [y0, y1] of [[1.4, 3], [4.5, 5.9]] as const) shutter(m, 1.8 + i * 3.4, 1.05, y0, y1, SHUTTERS, PALE)
  l = c.stand(m, 'left', u0, u1, d0, d1)
  lit(m, l, [0], [low], 4.4, 4.8, 1.1)
  m.panel(0, l, 0, low, 0, PALE)
  m.quad([mid - d0, low, 0], [l, low, 0], [mid - d0, high, 0], [mid - d0, high, 0], PALE)
  m.panel(0, mid - d0, low, top, 0, PALE)
  c.stand(m, 'back', u0, u1, d0, d1)
  m.panel(0, u1 - u0, 5, top, 0, PALE)
  c.stand(m, 'front', u0, u1, d0, mid)
  m.panel(0, u1 - u0, high - 0.3, top, 0, PALE)
  m.weather = null
  c.slope(m, [[u0 - 0.3, low - 0.08, d1 + 0.55], [u1 + 0.3, low - 0.08, d1 + 0.55], [u1 + 0.3, high + 0.06, mid], [u0 - 0.3, high + 0.06, mid]], TILE)
  c.hipped(m, u0, u1, d0, mid, top, 11.7, TILE, 0.45)
}

/** Between the garden and the church: arches, balconies over them, and a terrace of red clay; at its south end the yellow house and its bell. */
function east(m: Mason): void {
  const [u0, u1, d0, d1] = [43, 51.4, -49, -13.2], top = 7.9
  for (const face of ['left', 'right'] as const) {
    const l = c.stand(m, face, u0, u1, d0, d1)
    if (face === 'right') { m.panel(0, l, 0, top, 0, CREAM); continue }
    lit(m, l, [0, 4.2], [top - 0.2], 4.4, 4.5, 0.8)
    const n = 7, axes = Array.from({ length: n }, (_, i) => ((i + 0.5) * l) / n)
    pierced(m, 0, l, 0, 4.2, 0, WHITE, axes.map((u) => ({ u, w: 3.4 })), [{ y0: 0.1, y1: 3.6 }], 0.7, () => GLASS)
    pierced(m, 0, l, 4.2, top, 0, WHITE, axes.map((u) => ({ u, w: 1.6 })), [{ y0: 4.6, y1: 7.1 }], 0.35, () => GLASS)
    for (const u of axes) { spandrels(m, u, 3.4, 3.6, 1.2, 0, 0.7, WHITE); spandrels(m, u, 1.6, 7.1, 0.5, 0, 0.35, WHITE, 6); closer(m, 1, () => m.box(u - 0.05, u + 0.05, 4.6, 7, -0.32, -0.25, EAVE)) }
    for (const u of axes) m.balcony(u, 2.2, 4.6, 0.5, 0, STONE)
    m.cornice(0, l, top - 0.35, 0.35, 0.3, WHITE)
    m.panel(0, l, top, top + 1, 0.05, RAIL, 0.2)
  }
  m.weather = null
  m.slab([c.at(u0, d0), c.at(u1, d0), c.at(u1, d1), c.at(u0, d1)], top - 0.02, CLAY, 0.72)
  corner(m)
  c.block(m, 45.6, 51.4, -13.6, -8.6, 0, 10.9, YELLOW)
  c.slope(m, [[45.3, 10.95, -13.9], [51.4, 10.95, -13.9], [51.4, 11.3, -8.6], [45.3, 11.3, -8.6]], TILE)
  // The bell gable, that is seen from the avenue by the shoulder of the front.
  for (const side of ['front', 'back'] as const) {
    c.stand(m, side, 47.2, 49.4, -11.4, -10.9)
    m.flood = { colour: [1, 0.76, 0.48], from: [10.9], reach: 4 }
    const head: Point[] = [[0, 13.1], [0.45, 13.35], [0.8, 13.95], [1.1, 14.1], [1.4, 13.95], [1.75, 13.35], [2.2, 13.1]]
    m.wall(0, 2.2, 10.8, 13.1, 0, YELLOW, [{ u: 1.1, y0: 11.7, y1: 12.95, w: 0.85, arch: 0.42, depth: 0.2, back: VOID, joinery: null }])
    curtain(m, head, 13.08, 0, YELLOW)
    if (side === 'front') { strip(m, head, 0.12, -0.6, 0.12, OCHRE); m.turned(1.1, 0, 11.95, [[0.27, 0], [0.24, 0.1], [0.16, 0.4], [0.1, 0.52], [0, 0.56]], BRONZE, 8) }
  }
}

/** The pool, its paths of brick, the hedges that go with it and what grows behind them. */
function garden(m: Mason): void {
  m.flood = { colour: [0.42, 0.36, 0.26], from: [0], reach: 4 }
  const [u0, u1, d0, d1] = [14.1, 43, -47, -15.2], ground = (a: number, b: number, e: number, g: number, y: number, p: typeof PATH): void => m.slab([c.at(a, e), c.at(b, e), c.at(b, g), c.at(a, g)], y, p, 0.72)
  ground(u0, u1, d0, d1, 0.03, PATH)
  for (const [a, b] of [[u0 + 2.6, 24.6], [37.4, u1 - 0.8]] as const) for (const [e, g] of [[d0 + 1.6, -31.8], [-30.4, d1 - 2]] as const) {
    ground(a, b, e, g, 0.06, HEDGE[1]!)
    const inner = a < 20 ? b : a
    closer(m, 1, () => { hedge(m, c, inner - 0.55, inner + 0.55, e, g, 1); hedge(m, c, a + 0.6, b - 0.6, g - 0.9, g, 0.8) })
  }
  pond(m, c, 26.6, 35.4, -45.4, -19, 0.12, 0.5)
  for (const [u, d, h, r] of [[39.6, -18.4, 13, 1.05], [16.6, -44, 9.5, 0.9]] as const) cypress(m, c, u, d, h, r)
}
