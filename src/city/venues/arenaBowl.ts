/**
 * La Condomina inside its façade, from its photographs: two galleries of iron
 * columns under an olive roof, the open stands, half red seats and half white
 * stone, the alley, the red boards and the sand. The landmark is built with it,
 * and the show of the cases (`arena.ts`) stands on its measures.
 */
import { type Flood, type Mason, paint, type Paint, type Point } from '../landmarks/mason'
import { halfway } from '../landmarks/publicKit'

/** Metres. Angles run from east to south, like the plans. */
export const RING = { x: 527.9, z: -105.5, sand: 0.25, boards: 26, wall: 28.1, gallery: 41.9, back: 46.6, roof: 15.25 } as const
/** Which way the main door is: the gate of the visit is over it. */
export const DOOR = 2.0368

const SIDES = 64, HALF = Math.PI / SIDES, DOOR_SIDE = 20
const FIRST = DOOR - (DOOR_SIDE * 2 + 1) * HALF
const ROWS = 14, TREAD = 0.965, RISE = 0.4, ROW0 = 28.35, SEAT0 = 2
/** The stands, for whoever draws on them (`arenaLight.ts`): from aisle to aisle there are four sides, and one block in two has a mouth in its middle. */
export const STANDS = { half: HALF, row0: ROW0, tread: TREAD, aisle: 0.62, mouth: 1.46 } as const
const LOWER = SEAT0 + ROWS * RISE, UPPER = 11.05

type Local = readonly [number, number, number]
type Quad = readonly [Local, Local, Local, Local]
const lamp = (r: number, g: number, b: number, from: number): Flood => ({ colour: [r, g, b], from: [from], reach: 9 })

const STONE = paint(0xd8d0c0, 'plaster'), SEAT = paint(0x96383a, 'plaster'), STEP = paint(0xe6e0d4, 'plaster'), LIME = paint(0xe9e3d6, 'plaster')
const BOARDS = paint(0x742023, 'wood'), WHITE = paint(0xeeeae0, 'plaster'), YELLOW = paint(0xd9a521, 'plaster'), OCHRE = paint(0xb9935c, 'plaster')
const COLUMN = paint(0xc79a48, 'wood'), CAPITAL = paint(0xe9e2d0), OLIVE = paint(0x5c6438, 'wood'), PLANKS = paint(0x8a6238, 'wood'), BACK = paint(0x7d5a44, 'plaster')
const DARK = paint(0x1c1512, 'plaster'), IRON = paint(0x8a6a3a, 'rail'), PALE_IRON = paint(0xd9c9b4, 'rail'), BULB = paint(0xffc27a, 'glow')
const SAND = paint(0xc79a5c, 'plaster'), LINE = paint(0xf4eee0, 'plaster'), SNOW = paint(0xe8edf5, 'plaster'), VELVET = paint(0x86202a, 'plaster'), GOLD = paint(0xd9ae45, 'plaster')

/** How far from the middle the snow starts, all round; the show's own sand draws it the same. */
export const snowFrom = (a: number): number => 20.9 + 0.8 * Math.sin(3 * a + 0.7) + 0.5 * Math.sin(7 * a) + 0.4 * Math.sin(11 * a + 2)

/** A hole in the stands: from the row `k0` to the row `k1`, its floor at `floor`. */
interface Cut { u0: number; u1: number; k0: number; k1: number; floor: number }
const seat = (k: number): number => SEAT0 + k * RISE, row = (k: number): number => ROW0 + k * TREAD

/** Seen from both sides, under lamps that hang all round: its back takes their light as its face does. */
function solid(m: Mason, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint): void {
  m.box(u0, u1, y0, y1, d0, d1, p)
  m.panel(u0, u1, y0, y1, d0, p)
}

export function bowl(m: Mason): void {
  for (let i = 0; i < SIDES; i += 1) {
    const angle = FIRST + (i * 2 + 1) * HALF
    // Every side in its own terms: `u` along it, `d` towards the middle of the ring.
    const cos = Math.cos(angle), sin = Math.sin(angle), foot: Point = [RING.x + cos * 50, RING.z + sin * 50]
    m.at(foot, [foot[0] - sin, foot[1] + cos])
    side(m, i, angle)
  }
}

function side(m: Mason, i: number, angle: number): void {
  const edge = (r: number): number => r * Math.sin(HALF)
  /** The point at a radius, a height and so far along; past the edge, the edge itself, so neighbours share it. */
  const at = (r: number, y: number, u: number): Local => {
    const e = edge(r), v = Math.max(-e, Math.min(e, u))
    return [v, y, 50 - Math.sqrt(r * r - v * v)]
  }
  const L = -99, R = 99
  const strip = (r0: number, y0: number, r1: number, y1: number, p: Paint, u0 = L, u1 = R, shade: number | readonly [number, number, number, number] = 1, n?: Local): void => {
    const corners: Quad = [at(r0, y0, u0), at(r0, y0, u1), at(r1, y1, u1), at(r1, y1, u0)]
    m.quad(...corners, p, 0.5, shade, n && [n, n, n, n])
  }
  /** Straight across from edge to edge, as a beam or a board goes. */
  const flat = (r: number): number => 50 - r * Math.cos(HALF)
  const door = i === DOOR_SIDE, pens = i === DOOR_SIDE + SIDES / 2, shelter = i % 16 === 11
  const shady = Math.cos(angle - 2.8) > 0, aisle = i % 4 === 2, mouth = i % 8 === 4

  // --- Sand: of the highest tone, by which the shader knows it. Its normals lie almost flat along the rake's rings: snow does not settle, and the grain runs round -----
  m.flood = lamp(5.8, 4.5, 2.9, 0)
  const S = RING.sand, rakedAt = (a: number): Local => [0.955 * Math.cos(a), 0.297, 0.955 * Math.sin(a)]
  // From the outer edge inwards: begun at the centre, where a side has no width, the mason would take it for a trifle and drop it from afar.
  const raked: readonly [Local, Local, Local, Local] = [rakedAt(-HALF), rakedAt(HALF), rakedAt(HALF), rakedAt(-HALF)]
  for (const [from, to, p] of [[0, 6, SAND], [6, 15.9, SAND], [15.9, 16.12, LINE], [16.12, 18.9, SAND], [18.9, 19.12, LINE]] as const) m.quad(at(to, S, R), at(to, S, L), at(from, S, L), at(from, S, R), p, 1, 1, [raked[2], raked[3], raked[0], raked[1]])
  // The snow comes in from the boards in patches: the normal turns from the rake's to the sky's.
  const s0 = snowFrom(angle - HALF), s1 = snowFrom(angle + HALF), up: Local = [0, 0.93, 0.37]
  m.quad(at(19.12, S, L), at(19.12, S, R), at(s1, S, R), at(s0, S, L), SAND, 1, 1, raked)
  m.quad(at(s0, S, L), at(s1, S, R), at(24.2, S, R), at(24.2, S, L), SAND, 1, 1, [raked[0], raked[1], up, up])
  // What the wind has swept against the boards, never as far as the sand's own snow: it would lie in its plane.
  const drift = (a: number): number => Math.max(24.3, 24.7 + 0.42 * Math.sin(a * 7) + 0.3 * Math.sin(a * 17 + 1)), a0 = angle - HALF, a1 = angle + HALF
  const [d0, d1] = [drift(a0), drift(a1)]
  m.quad(at(24.2, S, L), at(24.2, S, R), at(d1, S, R), at(d0, S, L), SNOW, 0.5, 1, [up, up, up, up])
  m.quad(at(d0, S, L), at(d1, S, R), at(26, S + 0.22, R), at(26, S + 0.22, L), SNOW, 0.5, [1, 1, 0.7, 0.7], [up, up, up, up])

  // --- Boards, with their step on both faces, and the shelters before them --------------------------------------------
  m.flood = lamp(1.5, 1.1, 0.66, 0)
  const b = flat(RING.boards), e = edge(RING.boards), h = S + 1.38
  for (const [u0, u1] of shelter ? [[-e, -0.62], [0.62, e]] as const : [[-e, e]] as const) {
    solid(m, u0, u1, S, h, b - 0.05, b + 0.05, BOARDS)
    m.box(u0, u1, S + 0.36, S + 0.46, b + 0.05, b + 0.26, WHITE)
    solid(m, u0, u1, S + 0.36, S + 0.46, b - 0.26, b - 0.05, WHITE)
  }
  solid(m, -e - 0.08, -e + 0.08, S, h + 0.06, b - 0.1, b + 0.1, BOARDS)
  if (shelter) {
    // Where there are no boards, the snow heaped against them shows its edge.
    strip(26.05, S, 26, S + 0.22, SNOW)
    solid(m, -1.05, 1.05, S, h + 0.08, b + 0.82, b + 0.92, BOARDS)
    for (const u of [-1.05, 0.97]) m.box(u, u + 0.08, S, h + 0.12, b + 0.92, b + 0.95, WHITE)
  }
  if (door || pens) for (const u of [-1.3, 0, 1.3]) m.box(u - 0.07, u + 0.07, S, h + 0.24, b + 0.05, b + 0.11, WHITE)
  strip(26.05, S, RING.wall, S, OCHRE, L, R, 0.8, [0, 0.72, 0.694])

  // --- The wall of the stands and its rail in red and yellow -------------------------------------------------------------
  const cuts: Cut[] = []
  if (door || pens) cuts.push({ u0: -1.3, u1: 1.3, k0: 0, k1: 4, floor: S })
  if (mouth) cuts.push({ u0: -1.15, u1: 1.15, k0: 6, k1: 12, floor: seat(6) })
  m.flood = lamp(1.05, 0.8, 0.5, 0)
  // A gate and its jambs take their whole side.
  if (!door && !pens) {
    strip(RING.wall, S, RING.wall, SEAT0, OCHRE, L, R, [0.6, 0.6, 1, 1])
    halfway(m, () => strip(RING.wall, SEAT0, ROW0, SEAT0, STEP))
    for (const [y, tall, p] of [[2.34, 0.16, BOARDS], [2.5, 0.2, YELLOW], [2.7, 0.16, BOARDS]] as const) halfway(m, () => strip(RING.wall + 0.05, y, RING.wall + 0.05, y + tall, p))
  }
  solid(m, -edge(RING.wall) - 0.05, -edge(RING.wall) + 0.05, SEAT0, 2.98, flat(RING.wall) - 0.1, flat(RING.wall) + 0.02, BOARDS)

  // --- Stands -----------------------------------------------------------------------------------------------------------------
  // Swept by whoever clears them: a normal halfway up keeps the snow in patches.
  const swept: Local = [0, 0.69, 0.724]
  // From the other side of the river the rows are one slope: it lies under them, and they over it for whoever comes nearer.
  const gap = cuts[0]?.u1
  for (const [k0, k1] of [[1, ROWS / 2], [ROWS / 2, ROWS]] as const) {
    m.flood = lamp(0.95, 0.72, 0.45, seat((k0 + k1) / 2) - 0.7)
    for (const [u0, u1] of gap ? [[L, -gap - 0.3], [gap + 0.3, R]] as const : [[L, R]] as const) strip(row(k0) + 0.15, seat(k0 - 1), row(k1) + 0.15, seat(k1 - 1), shady ? SEAT : STONE, u0, u1, 0.8, swept)
  }
  const stands = (): void => {
    for (let k = 0; k <= ROWS; k += 1) {
      const y = seat(k), r = row(k), under = cuts.some((c) => k > c.k0 && k <= c.k1), over = cuts.some((c) => k >= c.k0 && k < c.k1)
      const half = cuts.find((c) => k >= c.k0 && k <= c.k1)?.u1 ?? 0
      m.flood = lamp(0.95, 0.72, 0.45, y - 0.7)
      const body = shady && k > 0 ? SEAT : STONE
      const split = (hole: boolean): (readonly [number, number])[] => {
        const inner = aisle ? 0.6 : hole ? half : 0
        return inner ? [[L, -inner], [inner, R]] : [[L, R]]
      }
      if (k > 0) for (const [u0, u1] of split(under)) strip(r, y - RISE, r, y, body, u0, u1, [0.55, 0.55, 1, 1])
      if (k === ROWS) { strip(r, y, RING.gallery + 0.22, y, STEP); if (aisle) strip(r, y - RISE / 2, r, y, STEP, -0.6, 0.6); break }
      for (const [u0, u1] of split(over)) {
        // The seat, and behind it where the feet of the next row go.
        strip(r, y, r + 0.46, y, shady ? SEAT : STONE, u0, u1, 1, swept)
        strip(r + 0.46, y, r + TREAD, y, STONE, u0, u1, [0.9, 0.9, 0.5, 0.5])
      }
      if (!aisle) continue
      if (k > 0) strip(r, y - RISE / 2, r, y, STEP, -0.6, 0.6, 0.8)
      strip(r, y, r + TREAD / 2, y, STEP, -0.6, 0.6, 0.9, swept)
      strip(r + TREAD / 2, y, r + TREAD / 2, y + RISE / 2, STEP, -0.6, 0.6, 0.8)
      strip(r + TREAD / 2, y + RISE / 2, r + TREAD, y + RISE / 2, STEP, -0.6, 0.6, 0.9, swept)
      for (const u of [-0.6, 0.6]) m.quad(at(r + TREAD / 2, y, u), at(r + TREAD, y, u), at(r + TREAD, y + RISE / 2, u), at(r + TREAD / 2, y + RISE / 2, u), STEP, 0.5, 0.6)
    }
    if (aisle) for (const u of [-0.62]) {
      for (let k = 1; k < ROWS; k += 3) { const [v, , d] = at(row(k), 0, u); solid(m, v - 0.025, v + 0.025, seat(k), seat(k) + 0.95, d - 0.025, d + 0.025, BOARDS) }
      m.quad(at(row(1), seat(1) + 0.9, u), at(row(13), seat(13) + 0.9, u), at(row(13), seat(13) + 0.97, u), at(row(1), seat(1) + 0.97, u), BOARDS)
    }
  }
  halfway(m, stands)
  for (const cut of cuts) hollow(m, at, cut, cut.k0 === 0)

  // --- The two galleries -----------------------------------------------------------------------------------------------------
  const g = RING.gallery, back = RING.back
  for (const [y, top] of [[LOWER, UPPER - 0.4], [UPPER, 14.2]] as const) {
    m.flood = lamp(0.8, 0.56, 0.32, y - 0.2)
    // Its benches, and the wall behind them with its doors.
    strip(g + 1.2, y, g + 4.1, y + 1.2, PLANKS, L, R, 0.6, [0, 0.4, 0.917])
    halfway(m, () => { for (let k = 0; k < 3; k += 1) {
      const r = g + 1.1 + k * 0.95, high = y + 0.42 * (k + 1)
      strip(r, high - 0.42, r, high, PLANKS, L, R, [0.4, 0.4, 0.9, 0.9])
      strip(r, high, r + 0.95, high, PLANKS, L, R, 0.7, [0, 0.4, 0.917])
    } })
    // Floor and ceiling begin where the beam ends, and the stands.
    strip(g + 0.22, y, g + 1.1, y, STEP, L, R, 0.7, [0, 0.4, 0.917])
    const w = edge(back)
    m.wall(-w, w, y + 1.26, top, flat(back), BACK, i % 2 ? [{ u: 0, y0: y + 1.26, y1: top - 0.4, w: 1.1, back: DARK, joinery: null, depth: 0.4 }] : [])
    halfway(m, () => strip(g + 0.22, top, back, top, PLANKS, L, R, 0.75, [0, -0.5, 0.866]))
    m.box(-0.13, 0.13, top - 0.14, top - 0.06, flat(g + 2.3) - 0.13, flat(g + 2.3) + 0.13, BULB)
  }
  // Columns at every joint, slim, with their white capitals and the bracket over them.
  m.flood = lamp(0.95, 0.7, 0.42, LOWER - 0.3)
  const [cu, , cd] = at(g + 0.12, 0, L)
  m.turned(cu, cd, LOWER, [[0.17, 0], [0.17, 0.14], [0.1, 0.24], [0.085, 2.35]], COLUMN, 7)
  m.turned(cu, cd, LOWER + 2.35, [[0.09, 0], [0.13, 0.05], [0.12, 0.2], [0.21, 0.36], [0, 0.36]], CAPITAL, 7)
  m.box(cu - 0.42, cu + 0.42, UPPER - 0.68, UPPER - 0.4, cd - 0.07, cd + 0.07, COLUMN)
  m.flood = lamp(0.95, 0.7, 0.42, UPPER - 0.3)
  m.turned(cu, cd, UPPER, [[0.15, 0], [0.15, 0.12], [0.085, 0.2], [0.07, 1.95]], COLUMN, 7)
  m.turned(cu, cd, UPPER + 1.95, [[0.08, 0], [0.12, 0.05], [0.1, 0.16], [0.18, 0.3], [0, 0.3]], CAPITAL, 7)
  const f = flat(g + 0.12), w = edge(g + 0.12), spring = UPPER + 2.27
  // The floor's beam, the rails and, over the upper one, iron arches with their open work.
  m.box(-w, w, UPPER - 0.4, UPPER, f - 0.1, f + 0.12, OCHRE)
  halfway(m, () => { m.panel(-w, w, UPPER, UPPER + 0.95, f + 0.08, PALE_IRON); m.panel(-w, w, LOWER, LOWER + 0.9, f + 0.1, PALE_IRON) })
  m.box(-w, w, UPPER + 0.95, UPPER + 1.01, f + 0.05, f + 0.11, COLUMN)
  m.box(-w, w, LOWER + 0.9, LOWER + 0.96, f + 0.07, f + 0.13, BOARDS)
  m.arch(0, spring, w - 0.1, 0.62, 0.1, f - 0.04, f + 0.05, COLUMN, 8)
  for (let k = 0; k < 8; k += 1) {
    const [p, q] = [k, k + 1].map((n) => { const a = Math.PI * (1 - n / 8); return [Math.cos(a) * (w - 0.02), spring + Math.sin(a) * 0.72] }) as [[number, number], [number, number]]
    halfway(m, () => m.quad([p[0], p[1], f], [q[0], q[1], f], [q[0], 14.2, f], [p[0], 14.2, f], IRON))
  }
  // --- The roof's olive edge, over which only the snow and the sky are seen ------------------------------------------------
  m.flood = lamp(0.62, 0.52, 0.32, 13.4)
  m.box(-w, w, 14.08, 14.24, f - 0.05, f + 0.16, COLUMN)
  strip(g, 14.2, g - 0.25, RING.roof, OLIVE)
  if (Math.abs(i - DOOR_SIDE) < 2) box(m, w, f, i === DOOR_SIDE)
  // The clock, a little to its right.
  if (i === DOOR_SIDE + 6) { m.box(-0.62, 0.62, UPPER + 0.98, UPPER + 2.2, f + 0.1, f + 0.22, BOARDS); m.disc(0, UPPER + 1.59, 0.52, f + 0.23, paint(0xfff0cc, 'glow')); m.box(-0.025, 0.025, UPPER + 1.59, UPPER + 1.98, f + 0.24, f + 0.25, DARK); m.box(0, 0.26, UPPER + 1.57, UPPER + 1.61, f + 0.24, f + 0.25, DARK) }
}

/** The president's box: velvet over the rail and gathered at the columns. */
function box(m: Mason, w: number, f: number, middle: boolean): void {
  m.flood = lamp(1.5, 1.1, 0.7, UPPER - 0.3)
  const folds = 14
  m.panel(-w, w, UPPER - 0.5, UPPER + 1, f + 0.14, VELVET)
  halfway(m, () => { for (let k = 0; k < folds; k += 1) {
    const a = -w + (k * 2 * w) / folds, b = a + (2 * w) / folds, da = f + 0.16 + 0.05 * (k % 2), db = f + 0.16 + 0.05 * ((k + 1) % 2)
    m.quad([a, UPPER - 0.55, da + 0.06], [b, UPPER - 0.55, db + 0.06], [b, UPPER + 1.04, db], [a, UPPER + 1.04, da], VELVET, 0.5, 1)
    m.quad([a, UPPER - 0.55, da + 0.07], [b, UPPER - 0.55, db + 0.07], [b, UPPER - 0.4, db + 0.065], [a, UPPER - 0.4, da + 0.065], GOLD, 0.5, 1)
  } })
  if (!middle) return
  for (const s of [-1, 1]) for (let k = 0; k < 4; k += 1) {
    const top = s * (w - 0.1 - k * 0.24), foot = s * (w - 0.1 - k * 0.1)
    m.quad([foot, UPPER + 1, f - 0.12], [foot - s * 0.12, UPPER + 1, f - 0.04], [top - s * 0.24, 14.1, f - 0.04], [top, 14.1, f - 0.12], VELVET, 0.5, 0.9)
  }
}

/** A mouth in the stands: whitewashed walls, a floor and, at its end, the dark or the doors of the yard. */
function hollow(m: Mason, at: (r: number, y: number, u: number) => Local, { u0, u1, k0, k1, floor }: Cut, gate: boolean): void {
  m.flood = lamp(1.1, 0.8, 0.48, floor - 0.2)
  const r0 = gate ? RING.wall : row(k0), r1 = row(k1), slope = RISE / TREAD, t = 0.16
  const over = (r: number): number => seat(0) + (r - ROW0) * slope + (gate ? 0.5 : 0.95), high = over(r1)
  const deep = r1 + 0.9, head = floor + (gate ? 2.75 : 2.05)
  m.quad(at(r0, floor, u0), at(r0, floor, u1), at(deep, floor, u1), at(deep, floor, u0), gate ? OCHRE : STEP, 0.5, [0.9, 0.9, 0.3, 0.3], [[0, 0.5, 0.866], [0, 0.5, 0.866], [0, 0.5, 0.866], [0, 0.5, 0.866]])
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) {
    m.quad(at(r0, floor, u), at(r1, floor, u), at(r1, over(r1), u), at(r0, over(r0), u), LIME, 0.5, 0.85)
    m.quad(at(r0, over(r0) - 1.6, u + s * t), at(r1, over(r1) - 1.6, u + s * t), at(r1, over(r1), u + s * t), at(r0, over(r0), u + s * t), LIME)
    m.quad(at(r0, over(r0), u), at(r1, over(r1), u), at(r1, over(r1), u + s * t), at(r0, over(r0), u + s * t), LIME)
    m.quad(at(r0, floor, u), at(r0, floor, u + s * t), at(r0, over(r0), u + s * t), at(r0, over(r0), u), LIME)
    m.quad(at(r1, floor, u), at(deep, floor, u), at(deep, head, u), at(r1, head, u), LIME, 0.5, 0.4)
  }
  // Lintel and parapet over the way in.
  const [, , front] = at(r1, 0, u0), [, , end] = at(deep, 0, u0)
  solid(m, u0 - t, u1 + t, head + 0.01, high, front - t, front, LIME)
  m.quad([u0, head, end], [u1, head, end], [u1, head, front], [u0, head, front], LIME, 0.5, 0.35)
  if (!gate) { m.panel(u0, u1, floor, head, end, DARK, 0.5, 0.5); m.box(-0.12, 0.12, head - 0.12, head - 0.05, end + 0.3, end + 0.5, BULB); return }
  // Two leaves of red planks with their straps.
  m.panel(u0, u1, floor, head, front - 0.35, BOARDS)
  m.box(-0.03, 0.03, floor, head, front - 0.35, front - 0.32, DARK)
  for (const y of [0.5, 1.4, 2.3]) for (const s of [-1, 1]) m.box(Math.min(s * 0.12, s * 1.2), Math.max(s * 0.12, s * 1.2), floor + y, floor + y + 0.09, front - 0.35, front - 0.32, DARK)
}
