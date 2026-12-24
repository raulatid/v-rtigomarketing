/**
 * Nuestra Señora de Fátima: a front with a curved crest between two brick towers
 * that end in an eight-sided lantern, and behind it a nave over its aisles.
 * The plan is the cadastre's. The front was undone from the perspective of the
 * cadastre's photograph and two of Commons, all three at once with the plan for
 * scale: two hands off at the top of the towers. Of the nave only its shape has been
 * seen, not its height: its cornices are taken to run on from those of the front.
 */
import { foot } from './barrioKit'
import { house, LAMPLIT, lit, pierced, spandrels } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, curtain, Frame, type Local, strip } from './santoDomingoKit'

const CREAM = paint(0xd3bc94, 'plaster'), PALE = paint(0xd9cfb0, 'plaster'), GREY = paint(0x9b9c98, 'plaster'), TRIM = paint(0xc9bb9c, 'plaster'), BRICK = paint(0xa07060, 'brick')
const TILE = paint(0xa45a40, 'tile'), STONE = paint(0xab9679, 'ashlar'), FIGURE = paint(0xbfae90, 'plaster'), GREEN = paint(0x2c6b3a, 'wood'), METAL = paint(0x23272c, 'metal')
const VOID = paint(0x0e0b0a, 'plaster'), FACE = paint(0x8a897c, 'glow'), FOOT = paint(0x6d6557, 'plaster')

const W = 21.1, MID = W / 2, TOWER = 4.9, DEEP = -5.75, SET = -0.35
/** The two cornices that cross the front, the ledge the towers' bells stand on, and what is over it. */
const LOW = 8.35, HIGH = 13.9, LEDGE = 15.6, HEAD = 18.9, BELFRY = 20.55, DRUM = 22.7, CAP = 26.7
const AISLE = 8.2, LEAN = 9.8, EAVES = 13.2, RIDGE = 15.2, NAVE = [5.2, 15.7] as const, END = -36.1, APSE = -40.7
const CUT = 0.85

function ledge(m: Mason, u0: number, u1: number, y: number, h: number, out: number, d = 0): void {
  m.mould(u0 - out, u1 + out, y - h, [[0, 0], [out * 0.35, h * 0.2], [out * 0.45, h * 0.55], [out, h * 0.7], [out, h], [0, h + 0.05]], TRIM, d, 2)
}

/** An evangelist on the corner of his tower: robe, shoulders, head and the book he holds. */
function evangelist(m: Mason, f: Frame, u: number, d: number): void {
  m.at(f.at(u, d), f.at(u + 1, d))
  m.turned(0, 0, LEDGE - 0.05, [[0.5, 0], [0.42, 0.25], [0.44, 0.5], [0.36, 1.3], [0.42, 1.75], [0.12, 2.02], [0.19, 2.2], [0.15, 2.42], [0, 2.5]], FIGURE, 6)
  closer(m, 1, () => { m.box(-0.34, 0.1, LEDGE + 1.05, LEDGE + 1.45, 0.3, 0.46, FIGURE); m.box(-0.5, 0.5, LEDGE - 0.35, LEDGE - 0.02, -0.4, 0.5, TRIM) })
}

function tower(m: Mason, f: Frame, right: boolean): void {
  const u0 = right ? W - TOWER : 0, u1 = u0 + TOWER, outer = right ? 'right' : 'left'
  m.flood = { colour: [1, 0.77, 0.52], from: [0, LOW, LEDGE], reach: 6 }
  for (const side of ['front', outer] as const) {
    const l = f.stand(m, side, u0, u1, DEEP, SET), p = side === 'front' ? (right ? [0.4, 3.9] as const : [1, 4.5] as const) : [0.95, l - 0.95] as const
    lit(m, l, [0, LOW], [LOW, HIGH], 3, 5)
    m.panel(0, l, 0, HIGH, 0, CREAM)
    // The panels of brick, each in its sunk frame between two strips of grey.
    for (const [y0, y1] of [[2.15, 6.7], [9.95, 12.95]] as const) m.panel(p[0], p[1], y0, y1, 0.04, BRICK)
    for (const [a, b] of [[0, p[0] - 0.35], [p[1] + 0.35, l]] as const) { m.panel(a, b, 0.9, LOW - 0.5, 0.05, GREY); m.panel(a, b, LOW, HIGH - 0.5, 0.05, GREY) }
    foot(m, 0, l, FOOT, 0.9)
    ledge(m, 0, l, LOW, 0.5, 0.35)
    ledge(m, 0, l, HIGH, 0.5, 0.4)
  }
  // The side that looks at the other tower, over the roof of the nave.
  const inner = f.stand(m, right ? 'left' : 'right', u0, u1, DEEP, SET)
  m.panel(0, inner, EAVES, LEDGE, 0, CREAM)
  f.stand(m, 'back', u0, u1, DEEP, SET)
  m.panel(0, TOWER, AISLE, HIGH, 0, CREAM)
  ledge(m, 0, TOWER, HIGH, 0.5, 0.4)
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, u0, u1, DEEP + 0.2, SET - 0.1)
    lit(m, l, [HIGH, LEDGE], [LEDGE, HEAD, BELFRY], 2.6, 5)
    m.panel(0, l, HIGH, LEDGE - 0.3, 0, CREAM)
    m.panel(0.9, l - 0.9, HIGH + 0.45, LEDGE - 0.45, 0.03, BRICK)
    ledge(m, 0, l, LEDGE, 0.35, 0.25)
    // Up to the heads of the niches the corners are hollow; over them it is square again.
    pierced(m, CUT, l - CUT, LEDGE, HEAD, 0, CREAM, [{ u: l / 2, w: 1.15 }], [{ y0: LEDGE + 0.05, y1: 18.35 }], 0.7, () => (side === 'back' ? VOID : LAMPLIT))
    m.panel(0, l, HEAD, BELFRY, 0, CREAM)
    m.panel(CUT + 0.35, l / 2 - 0.85, LEDGE + 0.05, HEAD, 0.03, BRICK)
    m.panel(l / 2 + 0.85, l - CUT - 0.35, LEDGE + 0.05, HEAD, 0.03, BRICK)
    m.panel(CUT + 0.35, l - CUT - 0.35, HEAD, 19.75, 0.03, BRICK)
    spandrels(m, l / 2, 1.15, 18.35, 0.57, 0, 0.7, BRICK, 6)
    closer(m, 1, () => {
      for (const s of [-1, 1]) m.box(l / 2 + s * 0.7 - 0.13, l / 2 + s * 0.7 + 0.13, LEDGE, 17.8, 0, 0.09, PALE)
      m.arch(l / 2, 17.78, 0.57, 0.57, 0.26, 0, 0.09, PALE, 6)
    })
    closer(m, 2, () => {
      m.box(l / 2 - 1.2, l / 2 + 1.2, LEDGE + 0.95, LEDGE + 1, 0.4, 0.45, METAL)
      for (let k = -8; k <= 8; k += 1) m.box(l / 2 + k * 0.15 - 0.012, l / 2 + k * 0.15 + 0.012, LEDGE, LEDGE + 0.95, 0.41, 0.435, METAL)
    })
    ledge(m, 0, l, BELFRY, 0.5, 0.35)
    // The hollow corner on its right, and the lintel that closes it.
    m.quad([l - CUT, LEDGE, 0], [l, LEDGE, -CUT], [l, HEAD, -CUT], [l - CUT, HEAD, 0], PALE, 0.5, [0.75, 0.75, 0.45, 0.45])
    m.quad([l - CUT, HEAD, 0], [l, HEAD, -CUT], [l, HEAD, 0], [l, HEAD, 0], CREAM, 0.5, 0.5)
  }
  for (const u of [u0 + 0.35, u1 - 0.35]) evangelist(m, f, u, SET - 0.35)
  lantern(m, f, [(u0 + u1) / 2, (DEEP + SET) / 2])
}

/** The eight sides over the bells, a round eye in every other one, and their cap of tiles, that swells. */
function lantern(m: Mason, f: Frame, at: Point): void {
  const corner = (r: number, k: number): Point => { const t = ((k + 0.5) * Math.PI) / 4, q = r / Math.cos(Math.PI / 8); return [at[0] + Math.sin(t) * q, at[1] + Math.cos(t) * q] }
  m.flood = { colour: [1, 0.79, 0.55], from: [BELFRY], reach: 5 }
  for (let k = 0; k < 8; k += 1) {
    const l = m.at(f.at(...corner(2.45, k - 1)), f.at(...corner(2.45, k))), u = l / 2
    lit(m, l, [BELFRY], [DRUM], 2, 5)
    m.panel(0, l, BELFRY, DRUM + 0.1, 0, CREAM)
    if (k % 2) closer(m, 1, () => m.panel(0.4, l - 0.4, BELFRY + 0.35, DRUM - 0.35, 0.03, PALE, 0.4, 0.8))
    else {
      m.panel(0.3, l - 0.3, BELFRY + 0.15, DRUM - 0.2, 0.03, BRICK)
      m.disc(u, 21.6, 0.62, 0.05, PALE, 0.5, 8)
      m.disc(u, 21.6, 0.4, 0.08, VOID, 0.5, 8)
    }
    ledge(m, 0, l, DRUM + 0.5, 0.5, 0.35)
  }
  m.weather = null
  m.flood = { colour: [0.9, 0.68, 0.45], from: [DRUM], reach: 4 }
  const levels = [[3.1, 23.15], [2.35, 24.5], [1.2, 26.05], [0.02, CAP]] as const
  for (let k = 0; k < 8; k += 1) for (let j = 0; j + 1 < levels.length; j += 1) {
    const [[r0, y0], [r1, y1]] = [levels[j]!, levels[j + 1]!], on = (r: number, y: number, i: number): Local => { const p = corner(r, i); return [p[0], y, p[1]] }
    f.slope(m, [on(r0, y0, k - 1), on(r0, y0, k), on(r1, y1, k), on(r1, y1, k - 1)], TILE)
    if (j < 2) closer(m, 1, () => f.comb(m, on(r0, y0, k), on(r1, y1, k), TILE))
  }
  m.at(f.at(...at), f.at(at[0] + 1, at[1]))
  m.turned(0, 0, CAP - 0.1, [[0.18, 0], [0.12, 0.5], [0.05, 0.6], [0.05, 2.4]], METAL, 4)
  closer(m, 1, () => { m.box(-0.75, 0.75, CAP + 1.25, CAP + 1.32, -0.03, 0.03, METAL); m.box(0.35, 0.8, CAP + 1.12, CAP + 1.45, -0.02, 0.02, METAL); m.ring(0, CAP + 1.95, 0.32, 0.07, -0.02, 0.03, METAL) })
}

/** The front between the towers: door, clock, and the crest with its relief and its cross. */
function front(m: Mason, f: Frame): void {
  const at = f.stand(m, 'front', 0, W, DEEP, 0), a = TOWER, b = W - TOWER, low = LOW + 0.35, high = HIGH + 0.45
  m.flood = { colour: [1, 0.78, 0.53], from: [0, low], reach: 7 }
  lit(m, at, [0, low], [low, high], 3, 5)
  const door = { u: MID, w: 2.86 }
  pierced(m, a, b, 0, high, 0, CREAM, [door], [{ y0: 0.45, y1: 4.8 }], 0.5, () => GREEN)
  for (const s of [-1, 1]) {
    const u = MID + s * (MID - a - 0.75)
    m.box(u - 0.75, u + 0.75, 0, high - 0.4, SET, 0.16, GREY)
    m.box(u - 0.9, u + 0.9, 0, 1.75, SET, 0.28, GREY)
    // Its jambs, that go up to a broken bow over the door.
    m.box(MID + s * 2.35 - 0.42, MID + s * 2.35 + 0.42, 0.45, 5.6, 0, 0.36, STONE)
    foot(m, s < 0 ? a + 1.5 : MID + 2.9, s < 0 ? MID - 2.9 : b - 1.5, FOOT, 1.1)
    strip(m, Array.from({ length: 5 }, (_, i): Point => { const t = 1 - (i / 4) * 0.62; return [MID + s * 3.1 * t, 6.6 + 1.45 * (1 - t * t)] }).sort((p, q) => p[0] - q[0]), 0.3, 0, 0.62, STONE)
    closer(m, 1, () => {
      m.box(MID + s * 1.62 - 0.18, MID + s * 1.62 + 0.18, 0.45, 4.8, 0, 0.12, STONE)
      m.box(MID + s * 2.35 - 0.52, MID + s * 2.35 + 0.52, 5.25, 5.6, 0, 0.46, STONE)
      for (const [y0, y1] of [[10.35, 11.6], [11.85, 13.2]] as const) m.panel(Math.min(MID + s * 2.6, MID + s * 4), Math.max(MID + s * 2.6, MID + s * 4), y0, y1, 0.04, GREY)
    })
  }
  m.box(MID - 2.8, MID + 2.8, 5.6, 6.2, 0, 0.36, STONE)
  m.mould(MID - 3.15, MID + 3.15, 6.2, [[0.36, 0], [0.5, 0.16], [0.8, 0.28], [0.8, 0.44], [0, 0.5]], STONE, 0, 2)
  m.box(MID - 1.8, MID + 1.8, 4.8, 5.15, 0, 0.12, STONE)
  closer(m, 1, () => m.box(MID - 0.32, MID + 0.32, 7, 7.85, 0, 0.3, STONE))
  closer(m, 2, () => { for (let k = -4; k <= 4; k += 1) m.box(MID + k * 0.31 - 0.03, MID + k * 0.31 + 0.03, 2.6, 4.75, -0.5, -0.44, METAL); m.box(MID - 1.43, MID + 1.43, 2.5, 2.62, -0.5, -0.42, GREEN) })
  for (let i = 0; i < 3; i += 1) m.box(MID - 4.1 + i * 0.4, MID + 4.1 - i * 0.4, i * 0.15, (i + 1) * 0.15, 0, 1.9 - i * 0.4, STONE)
  ledge(m, a, b, low, 0.5, 0.35)
  // A grey band whose top hangs under the clock like a cloth.
  const sag: Point[] = [[a + 1.5, 10], ...Array.from({ length: 9 }, (_, i): Point => { const t = i / 4 - 1; return [MID + t * 2.5, 9.2 + 0.8 * t * t] }), [b - 1.5, 10]]
  curtain(m, sag, low, 0.05, GREY)
  strip(m, sag, 0.14, 0, 0.14, TRIM)
  m.box(MID - 0.95, MID + 0.95, 10.92, 12.8, 0, 0.1, PALE)
  m.disc(MID, 11.86, 0.76, 0.13, FACE, 0.5, 12)
  closer(m, 1, () => { m.ring(MID, 11.86, 0.76, 0.07, 0.1, 0.18, METAL); m.box(MID - 0.03, MID + 0.03, 11.86, 12.45, 0.14, 0.17, METAL); m.box(MID - 0.42, MID, 11.83, 11.89, 0.14, 0.17, METAL) })
  // The upper cornice bows over it.
  const bow = Array.from({ length: 9 }, (_, i): Point => { const t = (i / 8) * 2 - 1; return [MID + t * 3, high - 0.45 + 0.85 * Math.sqrt(1 - t * t * 0.98) - 0.12] })
  for (const [u0, u1] of [[a, MID - 3], [MID + 3, b]] as const) m.box(u0, u1, high - 0.45, high, SET, 0.36, TRIM)
  strip(m, bow, 0.45, 0, 0.36, TRIM)
  curtain(m, bow.map(([u, h]): Point => [u, h + 0.1]), high - 0.45, 0.04, CREAM)
  crest(m, f, high)
}

/** White, cut in curves, with a row of tiles along its top. It is seen from behind too. */
function crest(m: Mason, f: Frame, y: number): void {
  const arc = (u: number): number => 16.75 + 1.35 * (1 - ((u - MID) / 3.85) ** 2), n = 10
  const top = Array.from({ length: n + 1 }, (_, i): Point => { const u = MID - 3.85 + (i * 7.7) / n; return [u, arc(u)] })
  const line: Point[] = [[TOWER, 15.35], [6.35, 15.35], [7, 15.6], [7.25, 16.1], ...top.slice(1, -1), [W - 7.25, 16.1], [W - 7, 15.6], [W - 6.35, 15.35], [W - TOWER, 15.35]]
  const mirror = line.map(([u, h]): Point => [W - u, h]).reverse()
  m.flood = { colour: [1, 0.86, 0.66], from: [y], reach: 6 }
  for (const [side, points] of [['front', line], ['back', mirror]] as const) {
    const l = f.stand(m, side, 0, W, -0.55, 0)
    lit(m, l, [y], [arc(MID)], 3, 5)
    curtain(m, points, side === 'front' ? y : EAVES - 0.4, 0, PALE)
    strip(m, side === 'front' ? top : top.map(([u, h]): Point => [W - u, h]).reverse(), 0.3, 0, 0.26, TRIM)
  }
  m.weather = null
  for (let i = 0; i < n; i += 1) {
    const [[ua, ya], [ub, yb]] = [top[i]!, top[i + 1]!]
    for (const [d, s] of [[0.32, 1], [-0.87, -1]] as const) f.slope(m, [[ua, ya + 0.28, d], [ub, yb + 0.28, d], [ub, yb + 0.5, d - s * 0.6], [ua, ya + 0.5, d - s * 0.6]], TILE)
  }
  f.stand(m, 'front', 0, W, DEEP, 0)
  for (const [u0, u1] of [[TOWER, 6.4], [W - 6.4, W - TOWER]] as const) m.box(u0, u1, 15.3, 15.45, -0.6, 0.12, TRIM)
  // Our Lady of the relief between two angels, no more than their bulk.
  m.turned(MID, 0.1, 15.75, [[0.35, 0], [0.42, 0.4], [0.3, 1.2], [0.16, 1.55], [0.17, 1.8], [0, 1.95]], FIGURE, 6)
  for (const s of [-1, 1]) {
    const low: Local = [MID + s * 1.45, 15.55, 0.14], foot: Local = [MID + s * 0.25, 15.7, 0.2], head: Local = [MID + s * 0.3, 16.75, 0.2], wing: Local = [MID + s * 1.25, 16.35, 0.14]
    if (s < 0) m.quad(low, foot, head, wing, FIGURE)
    else m.quad(foot, low, wing, head, FIGURE)
    closer(m, 1, () => { m.turned(MID + s * 0.75, 0.12, 15.65, [[0.36, 0], [0.3, 0.6], [0.13, 0.85], [0.14, 1.02], [0, 1.12]], FIGURE, 5) })
  }
  const c = arc(MID) + 0.45
  m.box(MID - 0.3, MID + 0.3, c - 0.2, c + 0.35, -0.55, 0, STONE)
  m.block(MID - 0.12, MID + 0.12, c + 0.35, c + 1.7, -0.38, -0.16, STONE)
  m.block(MID - 0.48, MID + 0.48, c + 0.98, c + 1.22, -0.38, -0.16, STONE)
}

/** Nave, aisles and chancel. */
function nave(m: Mason, f: Frame): void {
  const [n0, n1] = NAVE, bays = 6
  m.flood = { colour: [0.95, 0.72, 0.47], from: [0, LEAN], reach: 5.5 }
  for (const [side, u0, u1, end] of [['left', 1.9, n0, -25], ['right', n1, 19.4, END]] as const) {
    const out = side === 'left' ? u0 : u1, wall = side === 'left' ? u1 : u0
    let l = f.stand(m, side, u0, u1, end, DEEP)
    const k = Math.max(1, Math.round(l / 5.05)), w = l / k
    lit(m, l, [0], [AISLE], 5, 5, 1.1)
    m.panel(0, l, 0, AISLE, 0, CREAM)
    for (let i = 0; i < k; i += 1) m.panel(i * w + 0.55, (i + 1) * w - 0.55, 1.9, 7, 0.03, BRICK)
    closer(m, 1, () => { for (let i = 0; i <= k; i += 1) m.box(Math.max(0, i * w - 0.4), Math.min(l, i * w + 0.4), 0, 7.6, 0, 0.12, CREAM); m.box(0, l, 0.9, 1.05, 0, 0.1, TRIM) })
    foot(m, 0, l, FOOT, 0.9)
    ledge(m, 0, l, AISLE, 0.45, 0.35)
    l = f.stand(m, 'back', u0, u1, end, DEEP)
    m.panel(0, l, 0, AISLE, 0, CREAM)
    const inner = side === 'left' ? 0 : l
    m.quad([0, AISLE, 0], [l, AISLE, 0], [inner, LEAN, 0], [inner, LEAN, 0], CREAM)
    // The windows over the aisles, one to a bay under a flat bow, between panels of brick.
    l = f.stand(m, side, n0, n1, END, DEEP)
    const b = l / bays
    lit(m, l, [LEAN], [EAVES], 5, 5)
    pierced(m, 0, l, side === 'left' ? AISLE : LEAN - 0.1, EAVES, 0, CREAM, Array.from({ length: bays }, (_, i) => ({ u: (i + 0.5) * b, w: 2.5 })), [{ y0: LEAN + 0.35, y1: 12.2 }], 0.35, (i) => (i % 3 ? VOID : LAMPLIT))
    for (let i = 0; i < bays; i += 1) {
      const c = (i + 0.5) * b, h = b / 2 - 0.45
      for (const [p, q] of [[c - h, c - 1.3], [c + 1.3, c + h]] as const) m.panel(p, q, LEAN + 0.2, 12.7, 0.03, BRICK)
      m.panel(c - 1.3, c + 1.3, 12.2, 12.7, 0.03, BRICK)
      spandrels(m, c, 2.5, 12.2, 0.7, 0, 0.35, BRICK, 6)
    }
    ledge(m, 0, l, EAVES, 0.4, 0.35)
    m.weather = null
    const s = side === 'left' ? -1 : 1
    f.slope(m, [[out + s * 0.45, AISLE + 0.02, DEEP], [out + s * 0.45, AISLE + 0.02, end - 0.35], [wall, LEAN, end - 0.35], [wall, LEAN, DEEP]], TILE)
  }
  let l = f.stand(m, 'back', n0, n1, END, DEEP)
  m.panel(0, l, 0, EAVES, 0, CREAM)
  m.quad([0, EAVES, 0], [l, EAVES, 0], [l / 2, RIDGE, 0], [l / 2, RIDGE, 0], CREAM)
  m.weather = null
  f.gabledAcross(m, n0, n1, END - 0.4, -0.5, EAVES, RIDGE, TILE, 0.5)
  closer(m, 1, () => f.comb(m, [(n0 + n1) / 2, RIDGE, END - 0.4], [(n0 + n1) / 2, RIDGE, -0.55], TILE))
  // The chancel, with a row of small arched windows under its eaves: five behind and three on each side.
  for (const [side, k] of [['back', 5], ['left', 3], ['right', 3]] as const) {
    l = f.stand(m, side, 5.9, 14.9, APSE, END)
    lit(m, l, [0, AISLE], [AISLE, EAVES - 0.2], 4.5, 5)
    const y0 = side === 'left' ? 6 : 0, every = side === 'back' ? 1.45 : 1.2, row = Array.from({ length: k }, (_, i) => ({ u: l / 2 + (i - (k - 1) / 2) * every, w: 0.8 }))
    pierced(m, 0, l, y0, EAVES - 0.2, 0, CREAM, row, [{ y0: 10.9, y1: 12.2 }], 0.35, () => VOID)
    for (const { u } of row) spandrels(m, u, 0.8, 12.2, 0.4, 0, 0.35, CREAM, 6)
    ledge(m, 0, l, AISLE, 0.4, 0.3)
    ledge(m, 0, l, EAVES - 0.2, 0.4, 0.35)
    if (!y0) foot(m, 0, l, FOOT, 1.2)
  }
  m.weather = null
  f.hipped(m, 5.9, 14.9, APSE, END + 1.6, EAVES - 0.15, 14.7, TILE, 0.5)
}

export function fatima(m: Mason): void {
  const f = new Frame([925.6, 13.1], [945.9, 7.3])
  front(m, f)
  tower(m, f, false)
  tower(m, f, true)
  nave(m, f)
  // The parish house, whose eaves run on from the ledge of the chancel.
  m.flood = { colour: [0.95, 0.72, 0.47], from: [0], reach: 5 }
  const rows = [{ y0: 1.6, y1: 3.2 }, { y0: 5.1, y1: 6.8 }]
  house(m, f, [-5.35, 5.9, APSE, -24.7], AISLE, 10.4, CREAM, TILE, TRIM, { left: { rows, every: 4, w: 1.1 }, back: { rows, every: 3.4, w: 1.2 }, front: { rows, every: 3.4, w: 1.1 } }, VOID, FOOT)
  for (const side of ['left', 'back', 'front'] as const) foot(m, 0, f.stand(m, side, -5.35, side === 'front' ? 1.9 : 5.9, APSE, -24.7), FOOT, 1.2)
  m.weather = null
}
