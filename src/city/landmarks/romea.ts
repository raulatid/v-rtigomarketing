/**
 * The Teatro de Romea, measured on its photographs: two pavilions, two wings
 * and a centre of three bays under three crests of zinc. A drawn-out ground
 * floor in grey, ochre over it, and all its ornament in the same grey. Behind
 * the range over the square, the sides and the back have two floors and not
 * three: that is in the cadastre, and how high they are is by eye.
 */
import { dress, facade, heightOf, type Skin, type Storey } from './facade'
import { type Mason, type Opening, paint, type Paint, type Point, sides } from './mason'
import { canopy, FLOOD, forecourt, porch } from '../venues/theatreDoors'
import { theatreRoof } from './romeaRoof'
import { weathered } from './weather'

const OCHRE = paint(0xe0a878, 'plaster'), PALE = paint(0xecc596, 'plaster'), GREY = paint(0xaba59a, 'plaster'), COURSED = paint(0xb0a99c, 'ashlar'), CREAM = paint(0xcfc4b0), ZINC = paint(0xc3cad0, 'metal'), WHITE = paint(0xe9e5da, 'lacquer'), WOOD = paint(0x3b2414, 'wood')
const BRICKRED = paint(0x9c4a30, 'plaster')
/** Half the centre, from the middle of the façade; the pilaster where each pavilion starts, and the axes of a wing and of a pavilion. */
const HALF = 6, CORNER = 12.35, WING = 9.05, PAVILION = 15.4
/** Where the ground floor ends, where the first does, and the foot of the crown. */
const FIRST = 6.4, ATTIC = 13, TOP = 16

const SKIN: Skin = {
  wall: OCHRE, trim: GREY, joinery: WHITE, bay: 4.4, frame: 0.3, bands: true,
  storeys: [
    { y: 0, h: 6, sill: 1.35, head: 4.6, w: 1.5, arch: 0.75, wall: COURSED }, { y: 6, h: 6.8, sill: 1.1, head: 4.4, w: 1.5, arch: 0.75, hood: 'gable' },
    { y: 12.8, h: 3.2, sill: 0.8, head: 2.5, w: 0.9, arch: 0.45 },
  ],
  cornice: { h: 0.9, out: 0.8, dentils: true }, base: { h: 1.0, paint: CREAM }, flood: FLOOD,
}

/** Where the range over the square ends, and the top of what is behind it. */
const RANGE = -301, SIDE = 13
const LOW: Skin = {
  ...SKIN, quoins: true, cornice: { h: 0.8, out: 0.55 },
  storeys: [{ y: 0, h: FIRST, sill: 1.5, head: 4.6, w: 1.5, arch: 0.75 }, { y: FIRST, h: SIDE - FIRST, sill: 1.45, head: 4.7, w: 1.5, arch: 0.75 }],
}

export function romea(m: Mason, plan: readonly Point[]): void {
  for (const [a, b] of sides(plan)) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), first = a[1] > RANGE, last = b[1] > RANGE
    if (first && last) { front(m, a, b, length); continue }
    if (!first && !last) { back(m, a, b, length); continue }
    const t = (RANGE - a[1]) / (b[1] - a[1]), cut: Point = [a[0] + (b[0] - a[0]) * t, RANGE]
    end(m, first ? a : cut, first ? cut : b)
    low(m, first ? cut : a, first ? b : cut)
  }
  theatreRoof(m, SIDE, heightOf(SKIN) + 0.3)
}
/** The short side of the range, as high as the front. */
function end(m: Mason, a: Point, b: Point): void {
  const length = facade(m, a, b, SKIN)
  for (const u of [0.6, length - 0.6]) { m.pilaster(u, 1.1, 0, TOP, 0, 0.2, GREY, 0.8); urn(m, u, 0.2, heightOf(SKIN) + 0.8) }
}
function low(m: Mason, a: Point, b: Point, gap?: readonly [number, number]): void {
  const length = facade(m, a, b, LOW, gap)
  m.box(0, length, FIRST + 1.14, FIRST + 1.34, 0, 0.08, GREY)
}
/** The gate for the scenery, white in a grey frame, with a window over it. */
function back(m: Mason, a: Point, b: Point, length: number): void {
  const u = length / 2, l = u - 2.2, r = u + 2.2, [ground, upper] = LOW.storeys as readonly [Storey, Storey]
  low(m, a, b, [l, r])
  const gate: Opening = { u, y0: 0, y1: 4.7, w: 2.7, depth: 0.25, back: WHITE }, over: Opening = { u, y0: FIRST + upper.sill, y1: FIRST + upper.head, w: upper.w, arch: upper.arch, joinery: WHITE }
  m.wall(l, r, 0, ground.h, 0, OCHRE, [gate])
  m.surround(gate, 0.38, 0, 0.1, GREY, false)
  for (const [p, q] of [[l, u - 1.73], [u + 1.73, r]] as const) m.box(p, q, 0, SKIN.base!.h, 0, 0.09, SKIN.base!.paint)
  m.wall(l, r, FIRST, SIDE, 0, OCHRE, [over])
  dress(m, over, upper, LOW)
  m.mould(l, r, FIRST - 0.16, [[0, 0], [0.09, 0.04], [0.13, 0.2], [0.13, 0.3], [0, 0.34]], GREY)
  m.cornice(l, r, SIDE - 0.16, 0.8, 0.55, GREY)
}

const urn = (m: Mason, u: number, d: number, y: number): void => m.turned(u, d, y, [[0.4, 0], [0.4, 0.5], [0.2, 0.6], [0.3, 1], [0, 1.5]], ZINC, 8)

function front(m: Mason, a: Point, b: Point, length: number): void {
  const c = length / 2
  m.at(a, b)
  m.flood = FLOOD
  const at = (o: number): number => c + o, bays = [-3.9, 0, 3.9].map(at)
  // Lamps at the foot of every pilaster, and what drips from every ledge.
  m.weather = { cell: 0.8, at: weathered({ lamps: [-18, -CORNER, -7.4, 7.4, CORNER, 18].map(at), levels: [0, FIRST], ledges: [5.5, ATTIC - 0.1, TOP], dirt: 0.75 }) }
  for (const s of [-1, 1] as const) wing(m, c, s, length)
  upper(m, c, bays)
  m.weather = null
  canopy(m, c)
  porch(m, c)
  forecourt(m, c, length)
}

/** A window with its rings, its keystone, and the strips of the wall at its sides. */
function framed(m: Mason, o: Opening, d: number, trim: Paint, width: number): void {
  const spring = o.y1 - o.arch!, half = o.w / 2
  m.surround(o, width, d, 0.07, trim)
  m.arch(o.u, spring, half + width, o.arch! + width, width * 0.45, d, d + 0.13, trim)
  m.box(o.u - 0.13, o.u + 0.13, o.y1 - 0.02, o.y1 + width * 1.7, d, d + 0.2, trim)
  for (const s of [-1, 1]) m.mould(o.u + s * (half + width * 0.7) - width * 0.85, o.u + s * (half + width * 0.7) + width * 0.85, spring - 0.09, [[0.07, 0], [0.13, 0.05], [0.13, 0.13], [0, 0.17]], trim, d)
}

function wing(m: Mason, c: number, s: -1 | 1, length: number): void {
  const [from, to] = s < 0 ? [0, c - HALF] : [c + HALF, length], u = (o: number): number => c + s * o, end = length / 2
  // --- The ground floor, over a plinth of cream stone in two courses ---
  const low = [WING, PAVILION].map((o): Opening => ({ u: u(o), y0: 1.4, y1: 4.55, w: 1.5, arch: 0.75, depth: 0.42, joinery: WHITE }))
  m.wall(from, to, 0, 5.55, 0, COURSED, low)
  for (const o of low) framed(m, o, 0, GREY, 0.2)
  m.box(from, to, 0, 0.5, 0, 0.2, CREAM)
  m.box(from, to, 0.5, 0.98, 0, 0.13, CREAM)
  m.mould(from, to, 0.98, [[0.13, 0], [0.16, 0.03], [0.1, 0.1], [0, 0.13]], CREAM)
  poster(m, u(7.35), 0)
  // The band between floors, with its panels.
  m.wall(from, to, 5.55, FIRST, 0, GREY)
  m.mould(from, to, 5.45, [[0, 0], [0.1, 0.05], [0.2, 0.16], [0.24, 0.24], [0, 0.3]], GREY)
  m.mould(from, to, FIRST - 0.14, [[0, 0], [0.12, 0.05], [0.16, 0.18], [0, 0.24]], GREY)
  for (const o of [7.35, WING, 10.75, 14, PAVILION, 16.8]) frame(m, u(o), 0.62, 5.82, 6.16, 0.05, GREY)
  // --- The first floor ---
  const high = [WING, PAVILION].map((o): Opening => ({ u: u(o), y0: 7.35, y1: 10.35, w: 1.5, arch: 0.75, joinery: WHITE }))
  m.wall(from, to, FIRST, ATTIC, 0, OCHRE, high)
  for (const o of high) {
    framed(m, o, 0, PALE, 0.22)
    m.mould(o.u - 1.15, o.u + 1.15, 7.02, [[0, 0], [0.14, 0.08], [0.2, 0.2], [0, 0.26]], PALE)
    for (const e of [-1, 1]) {
      const x = o.u + e * 1.5
      m.box(x - 0.2, x + 0.2, FIRST + 0.1, 10.9, 0, 0.08, PALE)
      for (let y = 7.3; y < 10.6; y += 0.46) m.box(x - 0.205, x + 0.205, y, y + 0.03, 0.07, 0.085, GREY, 0.5)
      m.mould(x - 0.26, x + 0.26, 10.9, [[0.08, 0], [0.16, 0.08], [0.2, 0.24], [0, 0.3]], PALE)
      m.relief(x, 11.45, 0.36, 0.5, 0.02, PALE, 6)
    }
    // Aprons under the sill.
    m.box(o.u - 0.62, o.u + 0.62, 6.52, 6.94, 0, 0.05, PALE)
  }
  // Over the wing's, a great gable that breaks into the attic, with a bust in its niche; over the pavilion's, a coat of arms.
  const gable = u(WING), coat = u(PAVILION)
  m.quad([gable - 2.15, 12.7, 0.06], [gable + 2.15, 12.7, 0.06], [gable, 14.35, 0.06], [gable, 14.35, 0.06], OCHRE)
  m.pediment(gable - 2.15, gable + 2.15, 12.62, 1.62, 0, 0.36, GREY, GREY)
  for (const e of [-1, 1]) { m.mould(gable + e * 2 - 0.5, gable + e * 2 + 0.5, 12.42, [[0, 0], [0.16, 0.08], [0.36, 0.16], [0.36, 0.3], [0, 0.36]], GREY); m.box(gable + e * 1.75 - 0.16, gable + e * 1.75 + 0.16, 11.5, 12.42, 0, 0.16, GREY); m.relief(gable + e * 1.75, 11.35, 0.34, 0.5, 0.03, GREY, 6) }
  m.disc(gable, 11.95, 0.48, 0.03, paint(0x8a7a66, 'plaster'))
  m.ring(gable, 11.95, 0.46, 0.14, 0.02, 0.16, PALE)
  bust(m, gable, 11.62, 0.06, 0.62, CREAM)
  m.palmette(gable, 12.68, 0.55, 0.12, GREY, 9)
  m.arch(coat, 11.55, 1.5, 0.85, 0.2, 0, 0.26, PALE, 14)
  m.arms(coat, 10.95, 0.72, 1.25, 0.02, PALE)
  // --- The attic: windows in threes and in pairs ---
  const small = [6.95, 7.95, 10.15, 11.15, 14.35, PAVILION, 16.45].map((o): Opening => ({ u: u(o), y0: 13.85, y1: 15.5, w: 0.8, arch: 0.4, depth: 0.28, joinery: WHITE }))
  m.wall(from, to, ATTIC, TOP, 0, OCHRE, small)
  for (const o of small) { m.surround(o, 0.11, 0, 0.06, PALE); m.box(o.u - 0.07, o.u + 0.07, 15.48, 15.75, 0, 0.12, PALE) }
  for (const [p, q] of [[HALF, WING - 2.2], [WING + 2.2, end]] as const) m.mould(Math.min(u(p), u(q)), Math.max(u(p), u(q)), ATTIC - 0.2, [[0, 0], [0.12, 0.05], [0.22, 0.2], [0.26, 0.34], [0, 0.42]], GREY)
  // --- What holds it all: pilasters with a console under the cornice ---
  for (const [o, w] of [[CORNER, 0.95], [end - 0.55, 1.0], [HALF + 0.42, 0.6]] as const) {
    const x = u(o)
    m.box(x - w / 2, x + w / 2, 0.98, 5.45, 0, 0.14, COURSED)
    m.pilaster(x, w, FIRST + 0.1, ATTIC - 0.25, 0, 0.2, GREY, 0.7)
    m.box(x - w * 0.42, x + w * 0.42, ATTIC + 0.2, TOP - 0.1, 0, 0.18, GREY)
    m.mould(x - w * 0.4, x + w * 0.4, 14.5, [[0.18, 0], [0.34, 0.18], [0.4, 0.5], [0.3, 0.8], [0.52, 1.1], [0.56, 1.4], [0, 1.5]], GREY)
  }
  m.cornice(from - (from === 0 ? 0.8 : 0), to + (to === length ? 0.8 : 0), TOP - 0.18, 0.9, 0.8, GREY, 0, true)
  // A low wall over it with a row of zinc leaves, and a shell at each corner.
  m.box(from, to, TOP + 0.72, TOP + 1.05, -0.4, 0.3, GREY)
  for (let o = 7; o < end - 0.8; o += 1.62) m.palmette(u(o), TOP + 1.05, 0.34, 0.16, ZINC, 5)
  for (const o of [CORNER, end - 0.55]) { m.box(u(o) - 0.5, u(o) + 0.5, TOP + 0.7, TOP + 1.35, -0.5, 0.45, GREY); m.palmette(u(o), TOP + 1.35, 0.95, 0.3, ZINC, 9); m.ring(u(o), TOP + 1.52, 0.2, 0.08, 0.36, 0.46, ZINC) }
}

/** A frame standing out of a flat piece of wall. */
function frame(m: Mason, u: number, half: number, y0: number, y1: number, t: number, p: Paint): void {
  m.box(u - half, u + half, y0, y0 + t, 0, 0.05, p)
  m.box(u - half, u + half, y1 - t, y1, 0, 0.05, p)
  for (const s of [-1, 1]) m.box(u + s * (half - t / 2) - t / 2, u + s * (half - t / 2) + t / 2, y0, y1, 0, 0.05, p)
}

function bust(m: Mason, u: number, y: number, d: number, h: number, p: Paint): void {
  m.turned(u, d, y, [[h * 0.16, 0], [h * 0.13, h * 0.1], [h * 0.42, h * 0.16], [h * 0.38, h * 0.36], [h * 0.12, h * 0.5]], p, 10, 0, 0.62)
  m.turned(u, d + 0.05, y + h * 0.48, [[0, 0], [h * 0.15, h * 0.08], [h * 0.2, h * 0.24], [h * 0.18, h * 0.38], [0, h * 0.5]], p, 10)
}

/** A case of dark wood with what is on. */
function poster(m: Mason, u: number, d: number): void {
  const GROUND = paint(0x5c0f1a, 'plaster'), GOLD = paint(0xd6a645, 'plaster'), IVORY = paint(0xf0e6cc, 'plaster'), NIGHT = paint(0x14203e, 'plaster')
  m.least = 1
  m.box(u - 0.62, u + 0.62, 1.2, 3.55, d, d + 0.16, WOOD)
  m.mould(u - 0.7, u + 0.7, 3.55, [[0.16, 0], [0.24, 0.07], [0.24, 0.13], [0, 0.18]], WOOD)
  m.panel(u - 0.5, u + 0.5, 1.34, 3.42, d + 0.165, GROUND)
  // A window of night between two drapes, a moon, snow on the roofs, and three lines nobody reads from here.
  m.panel(u - 0.36, u + 0.36, 2.05, 3.0, d + 0.168, NIGHT)
  m.arch(u, 3.0, 0.36, 0.28, 0.03, d + 0.166, d + 0.172, GOLD, 10)
  for (let i = 0; i < 6; i += 1) { const a = Math.PI * (i / 6), b = Math.PI * ((i + 1) / 6); m.quad([u, 3, d + 0.168], [u + Math.cos(a) * 0.36, 3 + Math.sin(a) * 0.28, d + 0.168], [u + Math.cos(b) * 0.36, 3 + Math.sin(b) * 0.28, d + 0.168], [u + Math.cos(b) * 0.36, 3 + Math.sin(b) * 0.28, d + 0.168], NIGHT) }
  m.disc(u + 0.14, 2.86, 0.1, d + 0.172, IVORY)
  for (const [x, w, h] of [[-0.24, 0.1, 0.42], [-0.06, 0.12, 0.62], [0.17, 0.13, 0.34]] as const) { m.panel(u + x - w, u + x + w, 2.05, 2.05 + h, d + 0.171, paint(0x4a2b1c, 'plaster')); m.quad([u + x - w - 0.02, 2.05 + h, d + 0.172], [u + x + w + 0.02, 2.05 + h, d + 0.172], [u + x, 2.05 + h + 0.12, d + 0.172], [u + x, 2.05 + h + 0.12, d + 0.172], IVORY) }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) m.panel(u + s * (0.47 - i * 0.045) - 0.02, u + s * (0.47 - i * 0.045) + 0.02, 1.98, 3.3, d + 0.17 + (i % 2) * 0.006, paint(i % 2 ? 0x7d1522 : 0x4a0a13, 'plaster'))
  for (const [y, w, h, p] of [[1.8, 0.36, 0.1, GOLD], [1.64, 0.27, 0.05, IVORY], [1.5, 0.32, 0.04, IVORY]] as const) for (let x = -w; x < w - 0.03; x += h * 1.05) m.panel(u + x, u + x + h * (0.45 + 0.35 * m.random()), y, y + h, d + 0.17, p)
  m.box(u - 0.5, u + 0.5, 3.3, 3.42, d + 0.16, d + 0.24, paint(0xffd9a0, 'glow'))
  m.least = 0
}

/** The strokes of each letter of the name, in a box of one by one. */
const LETTERS: Record<string, readonly (readonly Point[])[]> = {
  T: [[[0, 1], [1, 1]], [[0.5, 0], [0.5, 1]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [0.9, 1]], [[0, 0.5], [0.72, 0.5]], [[0, 0], [0.9, 0]]],
  A: [[[0, 0], [0.5, 1]], [[0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]],
  R: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1], [0.92, 0.88], [0.92, 0.62], [0.6, 0.5], [0, 0.5]], [[0.5, 0.5], [1, 0]]],
  O: [Array.from({ length: 13 }, (_, i): Point => [0.5 + 0.5 * Math.cos((i / 6) * Math.PI), 0.5 + 0.5 * Math.sin((i / 6) * Math.PI)])],
  D: [[[0, 0], [0, 1]], [[0, 1], [0.5, 1], [0.88, 0.8], [1, 0.5], [0.88, 0.2], [0.5, 0], [0, 0]]],
  M: [[[0, 0], [0, 1]], [[0, 1], [0.5, 0.3]], [[0.5, 0.3], [1, 1]], [[1, 1], [1, 0]]],
  P: [[[0, 0], [0, 1]], [[0, 1], [0.65, 1], [0.95, 0.86], [0.95, 0.62], [0.65, 0.48], [0, 0.48]]],
  L: [[[0, 1], [0, 0]], [[0, 0], [0.9, 0]]],
  B: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1], [0.86, 0.9], [0.86, 0.64], [0.6, 0.53], [0, 0.53]], [[0.6, 0.53], [0.95, 0.4], [0.95, 0.12], [0.62, 0], [0, 0]]],
  Z: [[[0, 1], [1, 1]], [[1, 1], [0, 0]], [[0, 0], [1, 0]]],
  S: [[[0.95, 0.86], [0.7, 1], [0.3, 1], [0.05, 0.84], [0.05, 0.66], [0.3, 0.53], [0.7, 0.47], [0.95, 0.34], [0.95, 0.16], [0.7, 0], [0.3, 0], [0.05, 0.14]]],
  C: [[[1, 0.82], [0.78, 0.97], [0.5, 1], [0.15, 0.85], [0, 0.5], [0.15, 0.15], [0.5, 0], [0.78, 0.03], [1, 0.18]]],
  I: [[[0.5, 0], [0.5, 1]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  N: [[[0, 0], [0, 1]], [[0, 1], [1, 0]], [[1, 0], [1, 1]]],
  F: [[[0, 0], [0, 1]], [[0, 1], [0.9, 1]], [[0, 0.5], [0.72, 0.5]]],
  G: [[[1, 0.82], [0.78, 0.97], [0.5, 1], [0.15, 0.85], [0, 0.5], [0.15, 0.15], [0.5, 0], [0.78, 0.03], [1, 0.18], [1, 0.46], [0.56, 0.46]]],
  J: [[[0.8, 1], [0.8, 0.25], [0.6, 0.02], [0.3, 0.02], [0.1, 0.25]]],
  U: [[[0, 1], [0, 0.28], [0.22, 0.02], [0.78, 0.02], [1, 0.28], [1, 1]]],
  1: [[[0.2, 0.8], [0.5, 1]], [[0.5, 1], [0.5, 0]]],
  7: [[[0, 1], [1, 1]], [[1, 1], [0.4, 0]]],
  8: [[[0.5, 0.53], [0.12, 0.7], [0.12, 0.88], [0.5, 1], [0.88, 0.88], [0.88, 0.7], [0.5, 0.53], [0.05, 0.36], [0.05, 0.14], [0.5, 0], [0.95, 0.14], [0.95, 0.36], [0.5, 0.53]]],
}
// The same with its accent.
LETTERS['Ó'] = [...LETTERS.O!, [[0.42, 1.14], [0.7, 1.34]]]
/** Letters of iron on a wall, `squeeze` times as wide as they usually are; `flat`, thicker and without their edges, for those that nobody comes near. */
export function lettering(m: Mason, text: string, c: number, y: number, h: number, d: number, p: Paint, squeeze = 1, flat = false): void {
  const wide = h * 0.66 * squeeze, step = h * 0.96 * squeeze, t = h * (flat ? 0.1 : 0.075), start = c - ((text.length - 1) * step + wide) / 2, { least } = m
  if (least < 1) m.least = 1
  Array.from(text).forEach((one, i) => {
    for (const line of LETTERS[one] ?? []) for (let k = 0; k + 1 < line.length; k += 1) {
      const [a, b] = [line[k]!, line[k + 1]!].map(([x, v]): Point => [start + i * step + x * wide, y + v * h]) as [Point, Point], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = ((b[0] - a[0]) / l) * t, ey = ((b[1] - a[1]) / l) * t
      const q = (s: Point, e: -1 | 1, on: -1 | 1, z: number): readonly [number, number, number] => [s[0] + ex * on - ey * e, s[1] + ey * on + ex * e, z]
      m.quad(q(a, -1, -1, d), q(b, -1, 1, d), q(b, 1, 1, d), q(a, 1, -1, d), p)
      if (!flat) for (const e of [-1, 1] as const) m.quad(q(e < 0 ? a : b, e, e < 0 ? -1 : 1, d - 0.05), q(e < 0 ? b : a, e, e < 0 ? 1 : -1, d - 0.05), q(e < 0 ? b : a, e, e < 0 ? 1 : -1, d), q(e < 0 ? a : b, e, e < 0 ? -1 : 1, d), p, 0.5, 0.7)
    }
  })
  m.least = least
}

/** The centre over the canopy: three windows, the name and the attic, between four pilasters and under the crests. */
function upper(m: Mason, c: number, bays: readonly number[]): void {
  const d = 0.4, left = c - HALF, right = c + HALF
  for (const s of [-1, 1]) m.box(Math.min(c + s * HALF, c + s * (HALF - 0.1)), Math.max(c + s * HALF, c + s * (HALF - 0.1)), 6, TOP + 0.4, 0, d, OCHRE)
  const tall = bays.map((u): Opening => ({ u, y0: 7.2, y1: 10.35, w: 1.7, arch: 0.85, depth: 0.42, joinery: WHITE }))
  m.wall(left, right, 6, 11.4, d, OCHRE, tall)
  for (const o of tall) {
    framed(m, o, d, GREY, 0.24)
    m.palmette(o.u, 10.75, 0.55, d + 0.05, GREY, 9)
    m.box(o.u - 1.1, o.u + 1.1, 6.6, 7.02, d, d + 0.05, PALE)
    for (const s of [-1, 1]) m.relief(o.u + s * 1.18, 10.7, 0.34, 0.62, d + 0.02, PALE, 6)
  }
  // The name of the house, raised on its panel.
  m.wall(left, right, 11.4, ATTIC, d, GREY)
  m.mould(left, right, 11.3, [[0, 0], [0.1, 0.05], [0.18, 0.15], [0, 0.22]], GREY, d)
  m.panel(c - 4.95, c + 4.95, 11.72, 12.72, d + 0.03, PALE)
  for (const [a, b, y0, y1] of [[c - 5.05, c + 5.05, 11.64, 11.74], [c - 5.05, c + 5.05, 12.7, 12.8], [c - 5.05, c - 4.95, 11.64, 12.8], [c + 4.95, c + 5.05, 11.64, 12.8]] as const) m.box(a, b, y0, y1, d, d + 0.1, GREY)
  lettering(m, 'TEATRO DE ROMEA', c, 11.94, 0.56, d + 0.09, BRICKRED)
  m.mould(left, right, ATTIC - 0.2, [[0, 0], [0.12, 0.05], [0.22, 0.2], [0.26, 0.34], [0, 0.42]], GREY, d)
  const small = bays.map((u): Opening => ({ u, y0: 13.75, y1: 15.65, w: 1.2, arch: 0.6, joinery: WHITE }))
  m.wall(left, right, ATTIC, TOP + 0.3, d, OCHRE, small)
  for (const o of small) { framed(m, o, d, PALE, 0.13); for (const s of [-1, 1]) m.box(o.u + s * 1.02 - 0.13, o.u + s * 1.02 + 0.13, 13.4, 15.6, d, d + 0.06, PALE) }
  for (const o of [-5.62, -1.95, 1.95, 5.62]) {
    m.pilaster(c + o, 0.66, 6.2, 11.3, d, 0.22, GREY, 0.7)
    m.box(c + o - 0.3, c + o + 0.3, ATTIC + 0.2, TOP - 0.3, d, d + 0.2, GREY)
    m.mould(c + o - 0.3, c + o + 0.3, 14.7, [[0.2, 0], [0.36, 0.2], [0.42, 0.5], [0.32, 0.8], [0.5, 1.05], [0, 1.2]], GREY, d)
  }
  // The crests, each a hood of zinc that swells over a bust in a shell, with a ray at every rib.
  m.box(left, right, TOP - 0.1, TOP + 0.4, 0, 0.95, ZINC)
  for (const u of bays) {
    const y = TOP + 0.35
    m.arch(u, y - 0.2, 1.62, 1.85, 0.34, 0.1, 1.02, ZINC, 18)
    m.arch(u, y - 0.2, 1.3, 1.5, 0.12, 0.5, 0.86, GREY, 18)
    m.disc(u, y + 0.55, 1.28, 0.44, GREY)
    m.palmette(u, y - 0.12, 1.4, 0.46, ZINC, 13)
    m.disc(u, y + 0.62, 0.5, 0.6, paint(0x7f868c, 'metal'))
    m.ring(u, y + 0.62, 0.48, 0.13, 0.45, 0.76, ZINC)
    bust(m, u, y + 0.24, 0.7, 0.68, CREAM)
    for (let k = 1; k < 10; k += 1) { const a = (k / 10) * Math.PI; m.turned(u + Math.cos(a) * 2, 0.6, y - 0.2 + Math.sin(a) * 2.22, [[0.05, 0], [0.13, 0.13], [0.11, 0.26], [0.03, 0.36], [0, 0.56]], ZINC, 6) }
  }
  for (const o of [-1.95, 1.95]) m.palmette(c + o, TOP + 0.4, 0.8, 0.8, ZINC, 7)
}
