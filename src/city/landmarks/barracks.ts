/**
 * The barracks of Artillery: six pavilions of three storeys, four of them round the
 * parade ground, and the two lodges of its gate. Every outline is the cadastre's; the
 * roofs are off the aerial photograph and the height of the walls off the shadows
 * there, some sixteen metres with their merlons. The windows are counted from the
 * parade ground: eight columns to each side of the doorway, three on the ends, and
 * eleven on the long pavilion. The backs, which no picture shows, are taken to be as
 * the fronts; so is the pavilion by the river, but for its doorway. How far the tower
 * of glass stands out is a guess.
 */
import { GLASS, type Mason, paint, type Paint, type Point } from './mason'
import { deck, field, hut, light } from './publicKit'
import { closer, Frame, strip } from './santoDomingoKit'

const BRICK = paint(0xc68a62, 'plaster'), OCHRE = paint(0xcf8840, 'plaster'), WHITE = paint(0xe9e4da, 'plaster'), TOOTH = paint(0x9c4a30, 'plaster'), BLUE = paint(0x2f479e, 'plaster')
const RED = paint(0xb5643f, 'tile'), TAN = paint(0xa98a66, 'tile'), SHEET = paint(0xc3cacd, 'plaster'), FELT = paint(0x7d807f, 'plaster'), DARK = paint(0x1c1e21, 'plaster'), WOOD = paint(0x3d2a20, 'wood'), ROSE = paint(0xb08a7c, 'plaster')
const HOLLOW = paint(0xb9ac97, 'plaster'), STEEL = paint(0x5c6166, 'plaster'), LOBBY = paint(0x5a4c36, 'glow')
const FOOT = 4.6, BAND = 9.1, EAVES = 13.3, CROWN = 14.3, TOP = 15.5

type Side = 'front' | 'right' | 'back' | 'left'
interface Pavilion { from: Point; to: Point; deep: number; wall: Paint; roof(m: Mason, f: Frame, l: number, w: number): void; doors?: readonly Side[]; blue?: boolean }

const PAVILIONS: readonly Pavilion[] = [
  { from: [-508.8, 608.4], to: [-471.3, 649.8], deep: 13.7, wall: BRICK, roof: (m, f, l, w) => f.hipped(m, 0.7, l - 0.7, 0.7 - w, -0.7, CROWN, 17.2, RED, 0), doors: ['front'] },
  { from: [-531.8, 705], to: [-569.5, 663.7], deep: 13.7, wall: BRICK, roof: skylights, doors: ['front'] },
  { from: [-558.9, 729.5], to: [-596.3, 687.8], deep: 14.1, wall: BRICK, roof: (m, f, l, w) => f.hipped(m, 0.7, l - 0.7, 0.7 - w, -0.7, CROWN, 17.2, TAN, 0) },
  { from: [-564.5, 649.8], to: [-522.5, 612], deep: 14, wall: BRICK, roof: barrel, doors: ['front'] },
  { from: [-434.1, 616.1], to: [-471.8, 574.8], deep: 13.9, wall: BRICK, roof: screened },
  { from: [-465.8, 656.4], to: [-526.2, 711.2], deep: 11.9, wall: OCHRE, roof: terrace, doors: ['front'], blue: true },
]

export function barracks(m: Mason): void {
  m.flood = { colour: [0.5, 0.38, 0.24], from: [0], reach: 6 }
  for (const p of PAVILIONS) pavilion(m, p)
  lodge(m, new Frame([-594.1, 664.3], [-603.4, 672.6]), 4.6)
  lodge(m, new Frame([-495.7, 576.9], [-504.6, 584.9]), 4)
  tower(m)
  // The paths of rose pavers that cross the parade ground from doorway to doorway.
  const f = new Frame([-490.6, 628.6], [-550, 683.8]), l = f.length
  // Told that they are steep: everybody walks there, and the snow does not last.
  for (const [a, b, c, d] of [[0, l, -1.8, 1.8], [l * 0.52 - 1.8, l * 0.52 + 1.8, -35.4, -1.8], [l * 0.52 - 1.8, l * 0.52 + 1.8, 1.8, 35.4]] as const) f.slope(m, [[a, 0.03, c], [b, 0.03, c], [b, 0.03, d], [a, 0.03, d]], ROSE, 0.5, 0.7)
}

function pavilion(m: Mason, { from, to, deep, wall, roof, doors = [], blue = false }: Pavilion): void {
  const f = new Frame(from, to), long = f.length
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, 0, long, -deep, 0), end = side === 'right' || side === 'left', middle = end ? 0 : blue ? 11.6 : 4.8, each = end ? 0 : blue ? 11 : 8
    m.panel(0, l, 0, FOOT, 0, WHITE)
    m.panel(0, l, FOOT, CROWN, 0, wall)
    const pitch = end ? l / 3 : (l - middle) / 2 / each, columns = end ? [0.5, 1.5, 2.5].map((i) => i * pitch) : Array.from({ length: each }, (_, i) => (i + 0.5) * pitch).flatMap((u) => [u, l - u])
    for (const u of columns) column(m, u, blue, !end && (Math.min(u, l - u) / pitch) % 3 > 2)
    closer(m, 1, () => {
      m.box(0, l, BAND - 0.14, BAND + 0.12, 0, 0.12, WHITE)
      m.box(0, l, FOOT - 0.1, FOOT + 0.12, 0, 0.1, WHITE)
      m.box(0, l, 0, 0.7, 0, 0.08, HOLLOW)
      if (!end) for (let i = 1; i < each; i += i % 3 === 1 ? 2 : 3) for (const u of [i * pitch, l - i * pitch]) m.panel(u - 0.07, u + 0.07, 0.4, EAVES, 0.14, DARK)
    })
    crest(m, l, blue, pitch)
    if (middle && !blue) doors.includes(side) ? doorway(m, l / 2) : column(m, l / 2, blue, true)
    if (middle && blue) centre(m, l / 2, middle, wall, doors.includes(side))
  }
  // A gutter behind the merlons, for the roof to stand in.
  deck(m, f, [0, long, -deep, 0], CROWN - 0.05, FELT)
  roof(m, f, long, deep)
}

/** The three windows of a column: each with its hood of plaster over it and its apron under it. The tall ones come down to the floor. */
function column(m: Mason, u: number, blue: boolean, tall: boolean): void {
  const w = 1.25, l = u - w / 2, r = u + w / 2
  light(m, u, 1.1, tall ? 0.7 : 1.5, 3.2, 6)
  for (const y of [FOOT, BAND]) {
    light(m, u, w, y + (tall ? 0.3 : 1.05), y + 3.3, 5)
    m.slim = true
    if (!tall) m.panel(l - 0.05, r + 0.05, y + 0.12, y + 1.05, 0.05, WHITE)
    m.panel(l - (blue ? 0.1 : 0.4), r + (blue ? 0.1 : 0.4), y + 3.3, y + 3.68, 0.07, blue ? BLUE : WHITE)
    m.slim = false
    closer(m, 1, () => {
      if (!blue) for (const s of [-1, 1]) m.panel(u + s * 0.8 - 0.2, u + s * 0.8 + 0.2, y + 2.7, y + 3.3, 0.07, WHITE)
      if (!tall) m.box(l - 0.12, r + 0.12, y + 0.98, y + 1.1, 0, 0.16, WHITE)
    })
    closer(m, 2, () => {
      if (!blue) for (const s of [-1, 0, 1]) m.panel(u + s * 0.42 - 0.12, u + s * 0.42 + 0.12, y + 3.3, y + 3.5, 0.09, TOOTH)
      m.panel(u - 0.05, u + 0.05, y + (tall ? 0.3 : 1.05), y + 3.3, 0.1, WOOD)
      m.panel(l, r, y + 2.55, y + 2.63, 0.1, WOOD)
      if (tall) m.railing(l, r, y + 0.3, 1, 0.08, 0.16)
    })
  }
  closer(m, 1, () => {
    m.panel(u - 0.75, u + 0.75, 3.2, 3.5, 0.07, blue ? BLUE : TOOTH)
    m.railing(u - 0.55, u + 0.55, tall ? 0.7 : 1.5, tall ? 2.5 : 1.7, 0.06, 0.12)
  })
}

/** The cornice on its corbels, and over it the merlons; on the blue one, balusters between piers. */
function crest(m: Mason, l: number, blue: boolean, pitch: number): void {
  m.mould(-0.3, l + 0.3, EAVES, [[0.08, 0], [0.12, 0.42], [0.42, 0.52], [0.42, 1], [0, 1]], WHITE, 0, 1)
  closer(m, 2, () => { for (let u = 0.4, n = Math.round(l / 0.85), s = l / n; u < l; u += s) m.panel(u, u + 0.42, EAVES + 0.08, EAVES + 0.42, 0.13, DARK, 0.5, 0.7) })
  if (blue) {
    m.panel(0, l, CROWN, CROWN + 0.16, 0.2, WHITE)
    closer(m, 1, () => m.balustrade(0.3, l - 0.3, CROWN, 1, 0.24, WHITE, pitch))
    closer(m, 1, () => { for (let i = 0, n = Math.round(l / pitch); i < n; i += 1) if (i % 3 === 1) m.block((i + 0.15) * pitch, (i + 0.85) * pitch, CROWN + 0.16, CROWN + 0.82, -0.1, 0.14, BLUE) })
    return
  }
  m.block(-0.3, l + 0.3, CROWN, CROWN + 0.45, 0.08, 0.38, WHITE)
  closer(m, 1, () => { for (let i = 0, n = Math.round(l / 1.35), s = (l + 0.6) / n; i < n; i += 1) m.block((i + 0.18) * s - 0.3, (i + 0.82) * s - 0.3, CROWN + 0.45, TOP, 0.08, 0.38, WHITE) })
}

/** An arch that closes under its middle: a round of glass or shade over a narrower strip, with its ring. */
function horseshoe(m: Mason, u: number, y: number, r: number, foot: number, d: number, back: Paint, ring: Paint, width = 0.26): void {
  m.panel(u - r * 0.82, u + r * 0.82, foot, y, d, back, 0.3)
  m.disc(u, y, r, d + 0.005, back, 0.3, 14)
  closer(m, 1, () => {
    m.arch(u, y, r, r, width, d - 0.02, d + 0.1, ring, 10)
    for (const s of [-1, 1]) m.quad([u + s * r * (s < 0 ? 1 : 0.82) - (s < 0 ? width : 0), y - r * 0.6, d + 0.1], [u + s * r * (s < 0 ? 0.82 : 1) + (s < 0 ? 0 : width), y - r * 0.6, d + 0.1], [u + s * r + (s < 0 ? 0 : width), y, d + 0.1], [u + s * r - (s < 0 ? width : 0), y, d + 0.1], ring)
  })
}

/** The doorway: a strip of white from the ground to over the merlons, an arch in every storey and a shell between two turrets. */
function doorway(m: Mason, u: number): void {
  const d = 0.35, back = GLASS
  m.box(u - 2.35, u + 2.35, 0, TOP - 0.3, 0, d, WHITE)
  m.back(u - 2.35, u + 2.35, CROWN, TOP - 0.3, 0, WHITE)
  horseshoe(m, u, 2.7, 1.15, 0.1, d + 0.03, WOOD, TOOTH, 0.4)
  horseshoe(m, u, 11.5, 1.2, 10, d + 0.03, back, HOLLOW)
  for (const s of [-0.5, 0.5]) light(m, u + s, 0.8, 5.9, 8.1, 3, undefined, d)
  m.block(u - 0.95, u + 0.95, TOP - 0.3, TOP + 0.6, -0.3, d, WHITE)
  for (const s of [-1, 1]) m.block(u + s * 1.95 - 0.4, u + s * 1.95 + 0.4, TOP - 0.3, TOP + 0.9, -0.3, d + 0.12, WHITE)
  m.turned(u, 0, TOP + 0.6, [[0.5, 0], [0.42, 0.25], [0.82, 0.8], [0.7, 1.4], [0.3, 1.75], [0, 1.9]], WHITE, 8)
  closer(m, 1, () => {
    for (const s of [-1, 1]) {
      m.box(u + s * 2.05 - 0.22, u + s * 2.05 + 0.22, 0, TOP - 0.3, d, d + 0.16, WHITE)
      m.panel(u + s * 1.95 - 0.2, u + s * 1.95 + 0.2, TOP + 0.1, TOP + 0.55, d + 0.14, BLUE)
    }
    for (const y of [4.6, 9.2]) m.box(u - 2.4, u + 2.4, y - 0.15, y + 0.15, d, d + 0.3, WHITE)
    m.panel(u - 1.5, u + 1.5, 4.0, 4.4, d + 0.05, BLUE)
    m.arch(u, 8.1, 1.05, 0.7, 0.22, d, d + 0.12, HOLLOW, 8)
    for (const s of [-0.4, 0.4]) m.box(u + s - 0.06, u + s + 0.06, 10, 12.5, d + 0.03, d + 0.1, WHITE)
  })
}

/** The middle of the long one, a little higher: a white strip between two pairs of round windows, over three arches. */
function centre(m: Mason, u: number, w: number, wall: Paint, door: boolean): void {
  const l = u - w / 2, r = u + w / 2, y = CROWN + 1.6, d = 0.25
  m.box(l, r, FOOT, y, 0, d, wall)
  m.box(l, r, 0, FOOT, 0, d, WHITE)
  m.back(l, r, CROWN, y, 0, wall)
  m.panel(u - 1.7, u + 1.7, FOOT, y, d + 0.03, WHITE)
  m.box(l - 0.1, r + 0.1, y, y + 0.5, -0.1, d + 0.3, WHITE)
  m.back(l - 0.1, r + 0.1, y, y + 0.5, -0.1, WHITE)
  for (const f of [FOOT, BAND]) {
    light(m, u, 1.2, f + 0.5, f + 3.1, 4, undefined, d + 0.03)
    for (const s of [-1, 1]) {
      closer(m, 1, () => { m.disc(u + s * 3.8, f + 2.3, 1.25, d + 0.02, WHITE, 0.5, 14); m.panel(u + s * 3.8 - 1, u + s * 3.8 + 1, f + 0.3, f + 2.1, d + 0.02, WHITE) })
      horseshoe(m, u + s * 3.8, f + 2.3, 0.72, f + 0.9, d + 0.05, GLASS, BLUE, 0.12)
    }
  }
  for (const s of [-1, 0, 1]) horseshoe(m, u + s * 3.8, 2.3, 1.1, 0.1, d + 0.03, door || s ? WOOD : GLASS, BLUE, 0.34)
  closer(m, 1, () => { for (let i = 0; i < 9; i += 1) m.block(l + 0.1 + i * 1.3, l + 0.95 + i * 1.3, y + 0.5, y + 1.3, -0.05, 0.3, WHITE) })
}

/** Eight raised lights on each slope, level with the ridge. */
function skylights(m: Mason, f: Frame, l: number, w: number): void {
  f.hipped(m, 0.7, l - 0.7, 0.7 - w, -0.7, CROWN, 17.2, TAN, 0)
  const mid = -w / 2, half = w / 2 - 0.7, y = (out: number): number => 17.2 - (2.95 * out) / half
  closer(m, 1, () => {
    for (const s of [-1, 1]) for (let i = 0; i < 8; i += 1) {
      const a = 9 + i * ((l - 19.6) / 7), b = a + 1.6, near = 0.6, far = 3.9, high = y(near) + 0.02, low = y(far) + 0.95
      f.slope(m, [[a, high, mid + s * near], [b, high, mid + s * near], [b, low, mid + s * far], [a, low, mid + s * far]], WHITE)
      m.at(f.at(s > 0 ? a : b, mid + s * far), f.at(s > 0 ? b : a, mid + s * far))
      m.panel(0, b - a, y(far) - 0.05, low, 0, GLASS, 0.4)
      for (const u of [a, b]) {
        // Its two cheeks, each a triangle from the ridge to the light.
        const right = u === b, ends: readonly (readonly [Point, number, number])[] = [[f.at(u, mid + s * near), y(near), high], [f.at(u, mid + s * far), y(far), low]], [p, q] = right === s > 0 ? [ends[1]!, ends[0]!] : [ends[0]!, ends[1]!], c = m.at(p[0], q[0])
        m.quad([0, p[1], 0], [c, q[1], 0], [c, q[2], 0], [0, p[2], 0], WHITE)
      }
    }
  })
}

/** The barrel of pale sheet that was put over the Centro Párraga, a storey high. */
function barrel(m: Mason, f: Frame, l: number, w: number): void {
  const n = 10, a = w / 2 - 0.75, rise = 4.5, y0 = CROWN - 0.05, at = (i: number, up = 0): Point => { const t = Math.PI * (i / n); return [-w / 2 - Math.cos(t) * (a + up), y0 + Math.sin(t) * (rise + up)] }
  const u0 = 0.8, u1 = l - 0.8
  for (let i = 0; i < n; i += 1) { const [d0, ya] = at(i), [d1, yb] = at(i + 1); f.slope(m, [[u0, ya, d0], [u1, ya, d0], [u1, yb, d1], [u0, yb, d1]], SHEET) }
  for (const right of [false, true]) {
    const u = right ? u1 : u0, span = m.at(f.at(u, right ? -w / 2 + a : -w / 2 - a), f.at(u, right ? -w / 2 - a : -w / 2 + a))
    const line = Array.from({ length: n + 1 }, (_, i): Point => { const [d, y] = at(i); return [d + w / 2 + a, y] })
    for (let i = 0; i < n; i += 1) { const [ua, ya] = line[i]!, [ub, yb] = line[i + 1]!; m.quad([ua, y0, 0], [ub, y0, 0], [ub, yb, 0], [ua, ya, 0], SHEET, 0.5, 1, [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]]) }
    closer(m, 1, () => m.panel(span / 2 - 2.2, span / 2 + 2.2, y0 + 0.5, y0 + 2.6, 0.04, GLASS, 0.3))
  }
  // Its seams.
  closer(m, 2, () => { for (let u = u0 + 2; u < u1 - 1; u += 2.5) for (let i = 0; i < n; i += 1) { const [d0, ya] = at(i, 0.05), [d1, yb] = at(i + 1, 0.05); f.slope(m, [[u, ya, d0], [u + 0.12, ya, d0], [u + 0.12, yb, d1], [u, yb, d1]], STEEL, 0.5, 0.33) } })
}

/** The one by the river, done up: a screen of pale sheet round its roof, half of it covered and half full of solar panels, and an iron stair on its end. */
function screened(m: Mason, f: Frame, l: number, w: number): void {
  const y = 17.7, d0 = 0.6 - w, d1 = -0.6, cut = 34.7
  f.block(m, 0.6, l - 0.6, d0, d1, CROWN - 0.05, y, SHEET)
  deck(m, f, [cut, l - 0.6, d0, d1], y, WHITE)
  // Its inner faces, a hand in from the outer ones, and the lip between them.
  const t = 0.8, e0 = d0 + 0.2, e1 = d1 - 0.2
  for (const [ua, da, ub, db] of [[cut, e1, t, e1], [t, e0, cut, e0], [t, e1, t, e0], [cut, e0, cut, e1]] as const) m.panel(0, m.at(f.at(ua, da), f.at(ub, db)), CROWN, y, 0, SHEET, 0.5, 0.7)
  for (const area of [[0.6, cut, e1, d1], [0.6, cut, d0, e0], [0.6, t, e0, e1]] as const) deck(m, f, area, y, SHEET)
  const [ux, uz] = [(f.at(1, 0)[0] - f.at(0, 0)[0]), (f.at(1, 0)[1] - f.at(0, 0)[1])]
  for (const d of [d0 + 1, d0 + 7]) field(m, f.at(2, d), [ux, uz], 24, 4.8, 6, 1, CROWN)
  closer(m, 1, () => {
    hut(m, f, [28.5, 32.5, d0 + 1.2, d0 + 4.6], CROWN, CROWN + 2, WHITE, FELT)
    hut(m, f, [28.5, 32.5, d1 - 5, d1 - 1.4], CROWN, CROWN + 1.6, STEEL, FELT)
    // The stair: a flight to each storey and back, on the end that looks to the south.
    const span = f.stand(m, 'left', 0, l, -w, 0), a = span / 2 - 3.6, b = span / 2 + 3.6
    for (let k = 0; k < 3; k += 1) {
      const y0 = k * 4.55 + 0.1, y1 = y0 + 4.55, turn = k % 2 === 1, line: Point[] = turn ? [[a, y1], [b, y0]] : [[a, y0], [b, y1]], out = turn ? 1.5 : 3
      strip(m, line, 0.32, out - 1.3, out, STEEL)
      strip(m, line.map(([u, v]): Point => [u, v + 1.2]), 0.09, out - 0.06, out, STEEL)
      const e = turn ? a : b
      m.block(e - (turn ? 1.5 : 0), e + (turn ? 0 : 1.5), y1, y1 + 0.16, 0, 3, STEEL)
    }
    for (const u of [a - 1.4, b + 1.4]) m.block(u - 0.1, u + 0.1, 0, 13.9, 2.8, 3, STEEL)
  })
}

/** Flat, with its lift house and its machines. */
function terrace(m: Mason, f: Frame, l: number, w: number): void {
  closer(m, 1, () => {
    hut(m, f, [14.6, 21.4, -8.2, -5.4], CROWN, CROWN + 2.4, WHITE, FELT)
    hut(m, f, [51, 56.5, -3.6, -1.4], CROWN, CROWN + 1.4, STEEL, FELT)
    hut(m, f, [l / 2 - 5.7, l / 2 + 5.7, -2.4, -0.1], CROWN, CROWN + 1.5, OCHRE, FELT)
    hut(m, f, [l / 2 - 5.7, l / 2 + 5.7, 0.1 - w, 2.4 - w], CROWN, CROWN + 1.5, OCHRE, FELT)
  })
}

/** The lifts of the long one: a tower of black glass at its corner. */
function tower(m: Mason): void {
  const f = new Frame([-465.8, 656.4], [-526.2, 711.2]), [u0, u1, d0, d1] = [f.length, f.length + 5.4, -6.6, -0.6], high = 14
  for (const side of ['front', 'right', 'back'] as const) {
    const l = f.stand(m, side, u0, u1, d0, d1)
    m.panel(0, l, 0, high, 0, DARK)
    for (let j = 0; j < 3; j += 1) {
      m.panel(l * 0.55, l - 0.3, 0.3 + j * 4.6, 2.6 + j * 4.6, 0.04, LOBBY)
      closer(m, 1, () => { for (let i = 0; i <= 4; i += 1) m.panel((i * (l - 0.12)) / 4, (i * (l - 0.12)) / 4 + 0.12, j * 4.6, 4.4 + j * 4.6, 0.07, STEEL); m.panel(0, l, 4.4 + j * 4.6, 4.6 + j * 4.6, 0.08, STEEL) })
    }
  }
  deck(m, f, [u0, u1, d0, d1], high, FELT)
}

/** A lodge of the gate: one low storey, blind arches on slender columns to the street, and blue tiles between them and over them. */
function lodge(m: Mason, f: Frame, deep: number): void {
  const l = f.length, high = 4.5
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const w = f.stand(m, side, 0, l, -deep, 0)
    m.panel(0, w, 0, high, 0, WHITE)
    m.mould(-0.2, w + 0.2, high - 0.3, [[0, 0], [0.3, 0.2], [0.3, 0.4], [0, 0.4]], WHITE, 0, 1)
    m.block(-0.2, w + 0.2, high + 0.1, high + 0.5, 0, 0.25, WHITE)
    if (side === 'right') closer(m, 1, () => m.panel(w / 2 - 0.7, w / 2 + 0.7, 0.1, 2.6, 0.04, WOOD))
    if (side !== 'front') continue
    closer(m, 1, () => {
      m.panel(0.3, w - 0.3, 3.45, 3.95, 0.05, BLUE)
      m.box(0, w, 0, 1.1, 0, 0.12, HOLLOW)
      const n = 9, s = (w - 0.8) / n
      for (let i = 0; i <= n; i += 1) {
        const u = 0.4 + i * s
        m.panel(u - 0.11, u + 0.11, 2.6, 3.35, 0.06, BLUE)
        m.box(u - 0.07, u + 0.07, 1.1, 2.5, 0, 0.14, WHITE)
        if (i < n) horseshoe(m, u + s / 2, 2.55, 0.44, 1.3, 0.03, HOLLOW, WHITE, 0.12)
      }
      for (let i = 0; i < 16; i += 1) m.disc(0.7 + (i * (w - 1.4)) / 15, 3.7, 0.17, 0.07, WHITE, 0.5, 8)
    })
  }
  deck(m, f, [0, l, -deep, 0], high + 0.1, FELT)
}
