/**
 * The convent of Santa Clara on what was the lesser palace of the emirs: four
 * wings of plaster and old tile round their long pool, that runs between
 * hedges from one gallery to the other. Its plan is of the aerial photograph; the
 * wing of the street and the corner, of the cadastre's two, that give their heights
 * within four parts in a hundred. The other wings go by their floors.
 */
import { arcade, cypress, HEDGE, hedge, LAMPLIT, lit, pierced, pond, side, shutter, spandrels } from './conventKit'
import { GLASS, type Mason, paint, type Point, RAIL } from './mason'
import { EAVE, OCHRE, STONE, TILE, VOID } from './santaClaraFront'
import { closer, curtain, Frame, strip } from './santoDomingoKit'

const EARTH = paint(0xb39b80, 'brick'), CREAM = paint(0xd9c2a4, 'plaster'), PALE = paint(0xe4d6bb, 'plaster'), SHUTTERS = paint(0x7d5134, 'wood'), YELLOW = paint(0xdfcaa2, 'plaster'), WHITE = paint(0xe9e5da, 'plaster'), RUBBLE = paint(0xa8957a), CLAY = paint(0xb0705a), PATH = paint(0xb58a70), FOOT = paint(0x7e725f, 'plaster'), OLD = paint(0x86624a, 'tile'), BRONZE = paint(0x3a2c1c, 'metal'), GRILLE = paint(0x3c3c40, 'metal')

/** From its south-west corner along the street of Santa Clara. `d` grows towards the street. */
const c = new Frame([-202, -382.0], [-149, -383.4])

export function cloister(m: Mason): void {
  m.flood = { colour: [0.92, 0.68, 0.42], from: [0, 7], reach: 4.6 }
  south(m)
  lane(m)
  north(m)
  east(m)
  garden(m)
}

/** The bars of a wide window: a dark net from afar, and nearer its iron frame. */
function bars(m: Mason, u: number, w: number, rows: readonly (readonly [number, number])[]): void {
  closer(m, 1, () => { for (const [y0, y1] of rows) { m.panel(u - w / 2, u + w / 2, y0, y1, 0.1, RAIL, 0.2); m.box(u - w / 2 - 0.04, u + w / 2 + 0.04, y1, y1 + 0.07, 0, 0.12, GRILLE); m.box(u - w / 2 - 0.04, u + w / 2 + 0.04, y0 - 0.07, y0, 0, 0.12, GRILLE) } })
}

/** Where the tall house of the entrance begins and ends along the street, and its eaves; those of the wings at its sides. */
const TALL = [9.6, 19.8] as const, HIGH = 9.35, WING = 7.35, LANE = 7.7, BARS = [[1, 2.93], [3.4, 5.67]] as const

/** The front of the street, all of brick: a tall house with the entrance between two low wings, and tents of tile on the longer one. */
function south(m: Mason): void {
  // What is left of the lane's wing, up to the tall house.
  let l = c.stand(m, 'front', 0, TALL[0], -8, 0)
  lit(m, l, [0], [LANE - 0.3], 4.3, 2.7, 1.2)
  pierced(m, 0, l, 0, LANE, 0, EARTH, [{ u: 5.8, w: 2.1 }], [{ y0: 1.84, y1: 3.9 }, { y0: 5.26, y1: 6.94 }], 0.3, () => VOID)
  bars(m, 5.8, 2.1, [[1.84, 3.9], [5.26, 6.94]])
  m.box(0, l, 0, 0.98, 0, 0.07, FOOT)
  tall(m)
  const [u0, u1, d0, d1] = [TALL[1], 43.2, -11, 0]
  l = c.stand(m, 'front', u0, u1, d0, d1)
  lit(m, l, [0], [WING - 0.3], 4.3, 2.7, 1.2)
  // Wide barred windows in two rows, one pair to every two tents, and under the eaves a row of small ones.
  const wide = [23.4, 32, 40.8].map((u) => u - u0), n = 15, step = l / n
  pierced(m, 0, l, 0, 6.2, 0, EARTH, wide.map((u) => ({ u, w: 2 })), BARS.map(([y0, y1]) => ({ y0, y1 })), 0.3, () => VOID)
  for (const u of wide) bars(m, u, 2, BARS)
  m.panel(0, l, 6.2, WING, 0, EARTH)
  for (let i = 0; i < n; i += 1) shutter(m, (i + 0.5) * step, 0.72, 6.45, 7.2, i % 5 === 3 ? LAMPLIT : VOID, EARTH)
  m.box(0, l, 0, 0.98, 0, 0.07, FOOT)
  m.mould(0, l, WING - 0.2, [[0, 0], [0.6, 0.06], [0.6, 0.22], [0, 0.24]], EAVE, 0, 2)
  // From the garden: the gallery with its roof, and over it the strip of wall that is left.
  const g = c.stand(m, 'back', u0, u1, d0 - 4.2, d1)
  lit(m, g, [0, 3.1], [5], 3.7, 5, 0.8)
  arcade(m, g, 5.2, WHITE, 3.75, 1.75, GLASS, GLASS)
  c.stand(m, 'back', u0, u1, d0, d1)
  side(m, g, WING, CREAM, EAVE, undefined, VOID, undefined, 5.6)
  m.weather = null
  c.slope(m, [[u0, 5.25, d0 - 4.75], [u1, 5.25, d0 - 4.75], [u1, 6.5, d0], [u0, 6.5, d0]], TILE)
  const comb = 9.4, rise = (comb - WING) / 6.05
  c.gabled(m, u0 - 0.1, u1 + 0.2, d0, d1, WING, comb, TILE, 0.55)
  closer(m, 1, () => c.comb(m, [u0, comb, (d0 + d1) / 2], [u1, comb, (d0 + d1) / 2], TILE))
  // The tents, in pairs: each ridge goes straight back until the roof swallows it.
  for (const u of [20.95, 25.5, 28.75, 33.4, 36.8, 41.4]) {
    const top = 8.55, front = -0.25, half = 1.05, on = (d: number): number => WING + (0.55 - d) * rise, back = 0.55 - (top - WING) / rise, foot = on(front)
    for (const s of [-1, 1]) c.slope(m, [[u, top, front], [u, top, back], [u + s * half, foot, front], [u + s * half, foot, front]], TILE)
    m.at(c.at(u - half, front), c.at(u + half, front))
    m.quad([0, foot, -0.05], [half * 2, foot, -0.05], [half, top - 0.05, -0.05], [half, top - 0.05, -0.05], CREAM)
    closer(m, 1, () => m.quad([half - 0.5, foot + 0.12, -0.03], [half + 0.5, foot + 0.12, -0.03], [half, top - 0.32, -0.03], [half, top - 0.32, -0.03], VOID))
  }
  for (const [u, d, y] of [[22.6, -6.4, 10.4], [30.3, -6.4, 10.4], [37.6, -6.4, 10.4], [23.2, -9.2, 9.6], [31.6, -9, 9.6]] as const) closer(m, 1, () => c.chimney(m, u, d, 7.8, y, CREAM, CLAY, 0.5))
}

/** The tall house: over the entrance and its dark net two arched windows, and beside them three narrow ones. */
function tall(m: Mason): void {
  const [u0, u1] = TALL, d0 = -12.4, top = HIGH + 0.05
  let l = c.stand(m, 'front', u0, u1, d0, 0)
  lit(m, l, [0], [HIGH - 0.2], 3.4, 2.7, 1.1)
  // The entrance is cut deep into the wall under a lintel of stone; the net over the doors is lit from behind.
  const door = 3.2, w = 2.9
  pierced(m, 0, l - 4.4, 0, 6.3, 0, EARTH, [{ u: door, w }], [{ y0: 0.1, y1: 2.8 }, { y0: 2.95, y1: 5.45 }], 0.75, (_, j) => (j ? VOID : LAMPLIT))
  pierced(m, l - 4.4, l, 0, 6.3, 0, EARTH, [{ u: 7.45, w: 2.4 }], BARS.map(([y0, y1]) => ({ y0, y1 })), 0.3, () => VOID)
  bars(m, 7.45, 2.4, BARS)
  m.box(door - w / 2 - 0.35, door + w / 2 + 0.35, 5.5, 6.1, 0, 0.08, STONE)
  m.box(0, door - w / 2, 0, 0.98, 0, 0.07, FOOT)
  m.box(door + w / 2, l, 0, 0.98, 0, 0.07, FOOT)
  const arched = [2.4, 4.4].map((u) => ({ u, w: 0.86 })), narrow = [6.5, 7.45, 8.4].map((u) => ({ u, w: 0.55 }))
  pierced(m, 0, 5.4, 6.3, HIGH, 0, EARTH, arched, [{ y0: 6.8, y1: 8.15 }], 0.25, (i) => (i ? VOID : LAMPLIT))
  pierced(m, 5.4, l, 6.3, HIGH, 0, EARTH, narrow, [{ y0: 6.77, y1: 8.08 }], 0.25, () => SHUTTERS)
  for (const { u, w: a } of arched) { spandrels(m, u, a, 8.15, 0.2, 0, 0.25, EARTH, 6); closer(m, 1, () => m.panel(u - a / 2 - 0.05, u + a / 2 + 0.05, 6.75, 7.2, 0.04, RAIL, 0.2)) }
  for (const { u, w: a } of narrow) closer(m, 1, () => m.panel(u - a / 2 - 0.05, u + a / 2 + 0.05, 6.72, 7.2, 0.04, RAIL, 0.2))
  for (const face of ['left', 'right', 'back'] as const) {
    l = c.stand(m, face, u0, u1, d0, 0)
    side(m, l, HIGH, face === 'left' ? CREAM : face === 'right' ? EARTH : CREAM, EAVE, face === 'back' ? { rows: [{ y0: 5, y1: 6.3 }], every: 3.3, w: 0.95 } : undefined, VOID, undefined, face === 'back' ? 0 : 5)
  }
  c.stand(m, 'front', u0, u1, d0, 0)
  m.mould(-0.3, u1 - u0 + 0.3, HIGH - 0.24, [[0, 0], [0.2, 0.1], [0.45, 0.16], [0.45, 0.28], [0, 0.28]], EAVE, 0, 2)
  m.weather = null
  c.hipped(m, u0, u1, d0, 0, top, 11.4, TILE, 0.45)
}

/** The wing of the lane, down to the street: its roof ends there in a hip. */
function lane(m: Mason): void {
  const [u0, u1, d0, d1] = [0, 8.9, -58, 0], ridge = 9.6
  side(m, c.stand(m, 'left', u0, u1, d0, d1), LANE, CREAM, EAVE, { rows: [{ y0: 1.6, y1: 3 }, { y0: 5, y1: 6.3 }], every: 5, w: 1 }, VOID, FOOT)
  side(m, c.stand(m, 'right', u0, u1, d0, -12.4), LANE, CREAM, EAVE, { rows: [{ y0: 1.6, y1: 3 }, { y0: 5, y1: 6.3 }], every: 5, w: 1 }, VOID, FOOT)
  m.weather = null
  c.hipped(m, u0, u1, d0, d1, LANE, ridge, OLD, 0.55)
  // The old wall of rubble between its yard and the garden.
  for (const face of ['left', 'right'] as const) {
    const l = c.stand(m, face, 13.6, 14.1, -47, -12.4)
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
  const [u0, u1, d0, d1] = [42.8, 53.2, -8.6, 5.6], mid = -3.2, low = 7.6, high = 10, top = 10.8
  let l = c.stand(m, 'right', u0, u1, d0, d1)
  lit(m, l, [0], [low], 4.4, 4.8, 1.1)
  m.panel(0, d1 - mid, 0, low, 0, PALE)
  m.panel(d1 - mid, l, 0, top, 0, PALE)
  m.quad([0, low, 0], [d1 - mid, low, 0], [d1 - mid, high, 0], [d1 - mid, high, 0], PALE)
  // Shutters of brown wood, a balcony door among them, two holes under the eaves and an old arch at the foot.
  for (const [u, w, y0, y1, back] of [[3.7, 1.3, 3.8, 5.5, SHUTTERS], [5.7, 0.85, 4.4, 5.4, SHUTTERS], [7.3, 1.25, 3.6, 5.5, SHUTTERS], [7.6, 0.75, 8.25, 9.1, VOID], [11.6, 1, 9.45, 10.4, VOID]] as const) shutter(m, u, w, y0, y1, back, PALE)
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
  c.hipped(m, u0, u1, d0, mid, top, 11.9, TILE, 0.45)
}

/** Between the garden and the church: arches, balconies over them, and a terrace of red clay; at its south end the yellow house and its bell. */
function east(m: Mason): void {
  const [u0, u1, d0, d1] = [43, 51.4, -49, -13.2], top = 7.3
  for (const face of ['left', 'right'] as const) {
    const l = c.stand(m, face, u0, u1, d0, d1)
    if (face === 'right') { m.panel(0, l, 0, top, 0, CREAM); continue }
    lit(m, l, [0, 4.2], [top - 0.2], 4.4, 4.5, 0.8)
    const n = 7, axes = Array.from({ length: n }, (_, i) => ((i + 0.5) * l) / n)
    pierced(m, 0, l, 0, 4.2, 0, WHITE, axes.map((u) => ({ u, w: 3.4 })), [{ y0: 0.1, y1: 3.6 }], 0.7, () => GLASS)
    pierced(m, 0, l, 4.2, top, 0, WHITE, axes.map((u) => ({ u, w: 1.6 })), [{ y0: 4.6, y1: 6.7 }], 0.35, () => GLASS)
    for (const u of axes) { spandrels(m, u, 3.4, 3.6, 1.2, 0, 0.7, WHITE); spandrels(m, u, 1.6, 6.7, 0.5, 0, 0.35, WHITE, 6); closer(m, 1, () => m.box(u - 0.05, u + 0.05, 4.6, 6.6, -0.32, -0.25, EAVE)) }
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
