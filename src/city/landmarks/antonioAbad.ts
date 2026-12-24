/**
 * San Antonio Abad, the hermitage of San Antón: a white front between two blocks
 * of flats, with its door, its oval window and its cornice picked out in ochre
 * and a small gable for the bell on top.
 * The plan is the cadastre's, and the front was undone from the perspective of the
 * cadastre's photograph, that cuts it a little over the foot of the bell: from
 * there up only its shape has been seen. On the aerial photograph the roof lies in
 * the shadow of the flats, and tells no more than its ridge; its height is a guess.
 */
import { foot } from './barrioKit'
import { lit, pierced } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, curtain, Frame, strip } from './santoDomingoKit'

const WHITE = paint(0xcbc6ba, 'plaster'), OCHRE = paint(0xb8862f, 'plaster'), BRICK = paint(0x9a6b52, 'brick'), RENDER = paint(0xb4a892, 'plaster'), TILE = paint(0x9b5f45, 'tile'), FOOT = paint(0x6a5a49, 'plaster')
const WOOD = paint(0x5a3524, 'wood'), GREY = paint(0x8d8c80, 'plaster'), VOID = paint(0x100d0b, 'plaster'), BELL = paint(0x3a342a, 'plaster'), IRON = paint(0x23221f, 'plaster')

const F = new Frame([-931.2, -530.9], [-926.1, -525.3]), W = 7.57, MID = W / 2
/** The body goes back aslant: its own axes. */
const B = new Frame(F.at(0, 0), F.at(9.79, 2.03)), BODY = [-0.25, 6.62] as const, END = -23.8, EAVES = 10.3, RIDGE = 12.1
const LINTEL = 3.83, CORNICE = 12.14, TOP = 12.62, THICK = 0.55

function front(m: Mason): void {
  m.flood = { colour: [1, 0.8, 0.56], from: [0, 6], reach: 6 }
  const l = F.stand(m, 'front', 0, W, -THICK, 0)
  lit(m, l, [0], [6, CORNICE], 2.6, 5)
  pierced(m, 0, W, 0, TOP, 0, WHITE, [{ u: MID, w: 2.4 }], [{ y0: 0, y1: LINTEL }], 0.3, () => WOOD)
  for (const s of [-1, 1]) {
    // Pilasters on their plinths, and half of the curved hood that breaks over the saint.
    m.box(MID + s * 1.62 - 0.36, MID + s * 1.62 + 0.36, 0, 5.46, 0, 0.16, OCHRE)
    m.box(MID + s * 1.68 - 0.48, MID + s * 1.68 + 0.48, 0, 0.95, 0, 0.24, OCHRE)
    closer(m, 1, () => m.box(MID + s * 1.66 - 0.5, MID + s * 1.66 + 0.5, 5.15, 5.46, 0, 0.28, OCHRE))
    const arc = Array.from({ length: 5 }, (_, i): Point => { const t = i / 4; return [MID + s * (2.4 - t * 1.75), 5.95 + 0.95 * Math.sin(t * Math.PI * 0.5)] })
    strip(m, s < 0 ? arc : arc.reverse(), 0.28, 0, 0.3, OCHRE)
    foot(m, s < 0 ? 0 : MID + 2.16, s < 0 ? MID - 2.16 : W, BRICK, 0.95)
  }
  m.box(MID - 1.26, MID + 1.26, LINTEL, LINTEL + 0.14, 0, 0.12, OCHRE)
  m.mould(MID - 2.45, MID + 2.45, 5.46, [[0.1, 0], [0.16, 0.2], [0.4, 0.38], [0.4, 0.5], [0, 0.55]], OCHRE, 0, 2)
  closer(m, 1, () => {
    for (const k of [-1, 0, 1]) for (const [q, p] of [[0.38, OCHRE], [0.29, WHITE]] as const) m.panel(MID + k * 0.82 - q, MID + k * 0.82 + q, 4.55 - q * 1.15, 4.55 + q * 1.15, q > 0.3 ? 0.04 : 0.06, p)
    m.turned(MID, 0.12, 5.95, [[0.45, 0], [0.5, 0.5], [0.34, 1.05], [0.38, 1.3], [0, 1.6]], GREY, 6)
  })
  closer(m, 2, () => { for (const s of [-1, 1]) for (let j = 0; j < 5; j += 1) for (const k of [0, 1]) m.box(MID + s * (0.32 + k * 0.52) - 0.2, MID + s * (0.32 + k * 0.52) + 0.2, 0.25 + j * 0.72, 0.8 + j * 0.72, -0.3, -0.25, WOOD) })
  // The oval window and its four keys.
  m.ring(MID, 10.22, 0.55, 0.32, 0, 0.12, OCHRE)
  m.disc(MID, 10.22, 0.57, 0.03, VOID, 0.5, 10)
  closer(m, 1, () => { for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) m.box(MID + a * 0.78 - 0.16, MID + a * 0.78 + 0.16, 10.22 + b * 0.82 - 0.2, 10.22 + b * 0.82 + 0.2, 0, 0.17, OCHRE) })
  m.box(0.1, W, 11.22, 11.34, 0, 0.06, OCHRE)
  m.mould(-0.2, W + 0.2, CORNICE, [[0, 0], [0.14, 0.12], [0.36, 0.3], [0.4, 0.48], [-THICK, 0.5]], OCHRE, 0, 1)
  F.stand(m, 'back', 0, W, -THICK, 0)
  m.panel(0, W, EAVES - 1, TOP + 0.1, 0, RENDER)
  // Its ends: on the south the first metres of the side stay square to the street.
  for (const side of ['left', 'right'] as const) m.panel(0, F.stand(m, side, 0, W, -THICK, 0), side === 'left' ? 0 : EAVES, TOP + 0.1, 0, WHITE)
  m.panel(0, F.stand(m, 'right', 0, W, -3.9, 0), 0, EAVES, 0, RENDER)
  F.slope(m, [[W, EAVES, -3.9], [W, EAVES, -0.5], [6.4, EAVES + 0.3, -0.5], [6.4, EAVES + 0.3, -3.9]], TILE)
  crest(m)
}

/** Two halves of a curved hood climb to the gable of the bell. */
function crest(m: Mason): void {
  const foot = 14.25, head = 15.75, r = 0.36
  const rise = (s: 1 | -1): Point[] => ([[3.95, TOP + 0.02], [3.2, 13.15], [2.35, 13.75], [1.6, 14.05], [1.1, 14.2], [0.92, 14.6]] as const).map(([k, y]) => [MID + s * k, y])
  const outline = [...rise(-1), ...rise(1).reverse()].map(([u, y]): Point => [Math.max(0, Math.min(W, u)), Math.min(y, foot)])
  for (const side of ['front', 'back'] as const) {
    m.flood = { colour: [1, 0.84, 0.62], from: [TOP], reach: 5 }
    F.stand(m, side, 0, W, -THICK, -0.05)
    curtain(m, outline, TOP - 0.05, 0, WHITE)
    for (const s of [-1, 1]) m.panel(Math.min(MID + s * r, MID + s * 0.92), Math.max(MID + s * r, MID + s * 0.92), foot, head, 0, WHITE)
    // Its head, from the arch over the bell to the point.
    const arch = Array.from({ length: 7 }, (_, i): Point => { const a = Math.PI * (1 - i / 6); return [MID + Math.cos(a) * r, 15.3 + Math.sin(a) * r] })
    for (let i = 0; i < 6; i += 1) m.quad([arch[i]![0], arch[i]![1], 0], [arch[i + 1]![0], arch[i + 1]![1], 0], [arch[i + 1]![0], head, 0], [arch[i]![0], head, 0], WHITE)
    curtain(m, [[MID - 0.92, head + 0.12], [MID, 16.5], [MID + 0.92, head + 0.12]], head, 0, WHITE)
  }
  const at = (s: number, u: number): void => {
    // Its sides, out to the street of the roofs and in to the bell.
    const [a, b] = s > 0 ? [-0.05, -THICK] : [-THICK, -0.05]
    m.at(F.at(u, a), F.at(u, b))
  }
  for (const s of [-1, 1]) {
    at(s, MID + s * 0.92)
    m.panel(0, THICK - 0.05, foot, head + 0.1, 0, WHITE)
    at(-s, MID + s * r)
    m.panel(0, THICK - 0.05, foot, 15.35, 0, WHITE, 0.5, 0.7)
  }
  F.stand(m, 'front', 0, W, -THICK, -0.05)
  m.quad([MID - r, foot, 0], [MID + r, foot, 0], [MID + r, foot, 0.05 - THICK], [MID - r, foot, 0.05 - THICK], WHITE)
  for (const s of [-1, 1] as const) {
    const top = rise(s).slice(0, 5), line = s < 0 ? top : [...top].reverse()
    strip(m, line.map(([u, y]): Point => [Math.max(-0.1, Math.min(W + 0.1, u)), y - 0.16]), 0.34, 0.05 - THICK, 0.36, OCHRE)
    strip(m, s < 0 ? [[MID - 1.05, head + 0.05], [MID, 16.45]] : [[MID, 16.45], [MID + 1.05, head + 0.05]], 0.14, 0 - THICK, 0.1, OCHRE)
  }
  closer(m, 1, () => { m.box(MID - 0.95, MID + 0.95, 14.1, 14.22, 0, 0.1, WHITE); m.turned(MID, -0.22, 14.55, [[0.3, 0], [0.24, 0.15], [0.17, 0.5], [0, 0.6]], BELL, 7) })
  m.box(MID - 0.05, MID + 0.05, 16.5, 17.6, -0.3, -0.2, IRON)
  m.box(MID - 0.32, MID + 0.32, 17.1, 17.2, -0.3, -0.2, IRON)
}

function body(m: Mason): void {
  m.flood = { colour: [0.8, 0.62, 0.42], from: [0], reach: 5 }
  for (const side of ['left', 'right', 'back'] as const) {
    const l = B.stand(m, side, BODY[0], BODY[1], END, side === 'left' ? -0.3 : -1.85)
    lit(m, l, [0], [EAVES], 5, 5)
    if (side === 'back') curtain(m, [[0, EAVES], [l / 2, RIDGE], [l, EAVES]], 0, 0, RENDER)
    else m.panel(0, l, 0, EAVES, 0, RENDER)
    foot(m, 0, l, FOOT, 0.9)
  }
  m.weather = null
  B.gabledAcross(m, BODY[0], BODY[1], END - 0.2, -2, EAVES, RIDGE, TILE, 0.35)
  const mid = (BODY[0] + BODY[1]) / 2, drop = 0.18
  // Its front end is cut to meet the wall, that is not square to it.
  B.slope(m, [[BODY[0] - 0.35, EAVES - drop, -2], [BODY[0] - 0.35, EAVES - drop, -0.35], [mid, RIDGE, -1.1], [mid, RIDGE, -2]], TILE)
  B.slope(m, [[BODY[1] + 0.35, EAVES - drop, -2], [mid, RIDGE, -1.1], [mid, RIDGE, -2], [mid, RIDGE, -2]], TILE)
  closer(m, 1, () => B.comb(m, [mid, RIDGE, END - 0.2], [mid, RIDGE, -1.1], TILE))
}

export function antonioAbad(m: Mason): void {
  front(m)
  body(m)
  m.at([0, 0], [1, 0])
}
