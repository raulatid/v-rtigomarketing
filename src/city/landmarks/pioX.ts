/**
 * San Pío X: a wide low gable the colour of clay with a picture of tiles in it,
 * and at its north corner a square tower with a long grille, a clock and an open
 * look-out on top.
 * The plan is the cadastre's. The front was undone from the perspective of the
 * cadastre's photograph, taken from its very foot; the ridge, and the tower, that
 * the photograph cuts, from their shadows on the aerial photograph of the IGN. The
 * seven windows of the south side have been counted: those of the north, that
 * no street sees, are taken to be the same, and so are the parts of the tower's height.
 */
import { flat, foot } from './barrioKit'
import { LAMPLIT, lit, pierced } from './conventKit'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, curtain, Frame, strip } from './santoDomingoKit'

const CLAY = paint(0xb27f66, 'plaster'), OCHRE = paint(0xb8986a, 'plaster'), SLABS = paint(0xa99b86, 'ashlar'), WHITE = paint(0xcac4b8, 'plaster'), CREAM = paint(0xc8b98a, 'plaster'), PALE = paint(0xc3b8a6, 'plaster'), FOOT = paint(0x6f5c4c, 'plaster')
const ROOF = paint(0xb08a70, 'tile'), RED = paint(0x86463a, 'plaster'), STONE = paint(0xb9ae9c, 'ashlar'), WOOD = paint(0x4a2f22, 'wood'), VOID = paint(0x0f0d0c, 'plaster'), IRON = paint(0x23221f, 'plaster')
const STAINED = paint(0x6a4f26, 'glow'), GLAZE = paint(0xaebccb, 'plaster'), COBALT = paint(0x2f4a86, 'plaster'), GOLD = paint(0xb58a35, 'plaster'), ROBE = paint(0x9b4238, 'plaster'), FACE = paint(0xb9b6aa, 'plaster')

const F = new Frame([-602.4, 1340.6], [-600.2, 1354.9]), W = 14.47, MID = W / 2
const EAVES = 12.3, APEX = 14.9, BAND = [5, 5.7] as const, AISLE = 6.4, REAR = 7.2, DEEP = -28
/** The grid of windows in the front, under the picture: half its width, its sill, and where one ends and the other begins. */
const HALF = 2.92, SILL = 6.24, SPLIT = 11.87
const SIDE = 4, CLAD = 6.1, LOOKOUT = [20.4, 22.6] as const, TOP = 23.2
/** The apse, from the south side to the north one. */
const APSE: readonly Point[] = [[12, -28], [11.6, -29.2], [10.6, -30.4], [9, -31.3], [MID, -31.6], [5.5, -31.3], [3.9, -30.4], [2.9, -29.2], [2.5, -28]]

const roof = (u: number): number => EAVES + (APEX - EAVES) * (1 - Math.abs(u - MID) / MID)

function front(m: Mason): void {
  const l = F.stand(m, 'front', 0, W, -0.45, 0)
  m.flood = { colour: [1, 0.76, 0.54], from: [0, BAND[1]], reach: 6 }
  lit(m, l, [0], [BAND[0]], 3, 5)
  m.panel(0, MID - 2.75, 0, BAND[0], 0, OCHRE)
  m.panel(MID + 2.75, W, 0, BAND[0], 0, OCHRE)
  pierced(m, MID - 2.75, MID + 2.75, 0, BAND[0], 0.05, STONE, [{ u: MID, w: 3.1 }], [{ y0: 0.15, y1: 3.6 }], 0.55, () => WOOD)
  closer(m, 1, () => { for (let k = -2; k <= 2; k += 1) m.box(MID + k * 0.62 - 0.05, MID + k * 0.62 + 0.05, 0.15, 3.6, -0.5, -0.44, WOOD) })
  for (const [a, b] of [[0, MID - 2.75], [MID + 2.75, W]] as const) foot(m, a, b, FOOT, 0.7)
  m.box(0, W, BAND[0], BAND[1], 0, 0.24, WHITE)
  lit(m, l, [BAND[1]], [APEX], 3, 5)
  curtain(m, [[0, EAVES], [MID, APEX], [W, EAVES]], BAND[1] - 0.05, 0, CLAY)
  strip(m, [[-0.1, EAVES - 0.04], [MID, APEX - 0.04], [W + 0.1, EAVES - 0.04]], 0.2, -0.5, 0.2, WHITE)
  // The windows: five lights in two rows, in a frame of concrete.
  m.panel(MID - HALF, MID + HALF, SILL, SPLIT, 0.03, STAINED)
  const bars = [-1, -0.66, -0.28, 0.28, 0.66, 1].map((k) => MID + k * (HALF - 0.1))
  for (const u of bars) m.box(u - 0.11, u + 0.11, SILL, SPLIT, 0.03, 0.17, CREAM)
  for (const y of [SILL, (SILL + SPLIT) / 2 - 0.1, SPLIT - 0.14]) m.box(MID - HALF, MID + HALF, y, y + 0.2, 0.03, 0.17, CREAM)
  closer(m, 2, () => { for (let i = 0; i + 1 < bars.length; i += 1) { const a = bars[i]!, w = bars[i + 1]! - a; for (const t of [0.3, 0.5, 0.7]) for (const y of [SILL + 0.35, (SILL + SPLIT) / 2 + 0.3]) m.panel(a + w * t - 0.05, a + w * t + 0.05, y, y + 1.2 + 0.7 * ((i * 3 + t * 10) % 3) * 0.4, 0.05, VOID) } })
  picture(m)
  // Its back, over the roof, and its ends.
  F.stand(m, 'back', 0, W, -0.45, 0)
  curtain(m, [[0, EAVES], [MID, APEX], [W, EAVES]], EAVES - 0.8, 0, CLAY)
  m.panel(0, F.stand(m, 'right', 0, W, -0.45, 0), 0, EAVES, 0, CLAY)
  F.stand(m, 'front', 0, W, -0.45, -0.25)
  m.box(MID - 0.05, MID + 0.05, APEX, 17.6, -0.05, 0.05, IRON)
  m.box(MID - 0.95, MID + 0.95, 16.55, 16.66, -0.05, 0.05, IRON)
}

/** The picture of tiles that fills the point of the gable: a border of cobalt and gold, and the pope in his oval, with no lettering. */
function picture(m: Mason): void {
  const line = (k: number, drop: number): Point[] => [-1, 0, 1].map((t): Point => [MID + t * HALF * k, roof(MID + t * HALF * k) - drop])
  curtain(m, line(1, 0.28), SPLIT + 0.02, 0.04, COBALT)
  curtain(m, line(0.94, 0.42), SPLIT + 0.16, 0.06, GLAZE)
  const y = 13.05
  m.disc(MID, y, 0.92, 0.08, GOLD, 0.5, 12)
  m.disc(MID, y, 0.76, 0.1, COBALT, 0.5, 12)
  closer(m, 1, () => {
    m.panel(MID - 0.42, MID + 0.42, y - 0.6, y + 0.1, 0.12, ROBE)
    m.disc(MID, y + 0.28, 0.22, 0.13, FACE, 0.5, 8)
    for (const s of [-1, 1]) { m.disc(MID + s * 1.75, 12.7, 0.34, 0.08, GOLD, 0.5, 8); m.panel(MID + s * 1.75 - 0.7, MID + s * 1.75 + 0.7, 12.08, 12.2, 0.08, COBALT) }
  })
}

function tower(m: Mason): void {
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = F.stand(m, side, -SIDE, 0, -4.3, 0.14), c = l / 2, inner = side === 'right', street = side === 'front' || side === 'left', y0 = street ? 0 : side === 'back' ? AISLE - 0.4 : 0
    m.flood = { colour: [1, 0.76, 0.54], from: [0, CLAD, LOOKOUT[0]], reach: 7 }
    if (street) {
      lit(m, l, [0], [CLAD], 2.6, 5)
      m.panel(0, l, 0, CLAD, 0.05, SLABS)
      m.quad([0, CLAD, 0.05], [l, CLAD, 0.05], [l, CLAD, 0], [0, CLAD, 0], SLABS)
      foot(m, 0, l, FOOT, 0.6, 0.05)
      closer(m, 1, () => { for (const y of [1.55, 3.1, 4.6]) m.panel(0, l, y, y + 0.05, 0.065, FOOT); for (let u = l / 4; u < l - 0.1; u += l / 4) m.panel(u - 0.02, u + 0.02, 0, CLAD, 0.065, FOOT) })
    }
    lit(m, l, [CLAD], [LOOKOUT[0]], 2.6, 5)
    m.panel(0, l, street ? CLAD : y0, LOOKOUT[0], 0, inner ? PALE : CLAY)
    if (!inner) grille(m, c, side === 'back' ? 8.6 : 6.85, 17.8)
    if (!inner) { m.disc(c, 19.05, 0.62, 0.05, WHITE, 0.5, 12); closer(m, 1, () => { m.ring(c, 19.05, 0.56, 0.08, 0.04, 0.09, COBALT); m.box(c - 0.03, c + 0.03, 19.05, 19.48, 0.05, 0.08, IRON); m.box(c - 0.3, c, 19.02, 19.08, 0.05, 0.08, IRON) }) }
    // The look-out is open from side to side: corner posts, a parapet of bars and its lintel.
    for (const [a, b] of [[0, 0.5], [l - 0.5, l]] as const) m.panel(a, b, LOOKOUT[0], LOOKOUT[1], 0, CLAY)
    m.panel(0, l, LOOKOUT[1], TOP, 0, CLAY)
    m.panel(0.5, l - 0.5, LOOKOUT[0], LOOKOUT[1], -0.9, LAMPLIT, 0.4)
    m.quad([0.5, LOOKOUT[0], 0], [l - 0.5, LOOKOUT[0], 0], [l - 0.5, LOOKOUT[0], -0.9], [0.5, LOOKOUT[0], -0.9], RED)
    m.quad([0.5, LOOKOUT[1], -0.9], [l - 0.5, LOOKOUT[1], -0.9], [l - 0.5, LOOKOUT[1], 0], [0.5, LOOKOUT[1], 0], CLAY, 0.5, 0.7)
    closer(m, 1, () => { for (const y of [0.55, 0.95]) m.box(0.5, l - 0.5, LOOKOUT[0] + y, LOOKOUT[0] + y + 0.06, -0.12, -0.06, IRON) })
    closer(m, 2, () => { for (let u = 0.65; u < l - 0.5; u += 0.18) m.box(u - 0.012, u + 0.012, LOOKOUT[0], LOOKOUT[0] + 0.95, -0.1, -0.07, IRON) })
    m.quad([0, TOP, 0], [l, TOP, 0], [l - 0.3, TOP, -0.3], [0.3, TOP, -0.3], WHITE)
    m.quad([l - 0.3, TOP - 0.35, -0.3], [0.3, TOP - 0.35, -0.3], [0.3, TOP, -0.3], [l - 0.3, TOP, -0.3], CLAY, 0.5, 0.7)
  }
  F.stand(m, 'front', -SIDE, 0, -4.3, 0.14)
  m.quad([0, TOP - 0.35, 0], [SIDE, TOP - 0.35, 0], [SIDE, TOP - 0.35, -4.44], [0, TOP - 0.35, -4.44], PALE)
}

/** The long grille of cast blocks: from far away one tone, nearer its bars. */
function grille(m: Mason, c: number, y0: number, y1: number): void {
  const w = 0.6
  m.panel(c - w, c + w, y0, y1, 0.03, CREAM, 0.4, 0.62)
  closer(m, 1, () => {
    for (let k = 0; k < 4; k += 1) m.panel(c - w + 0.1 + k * 0.28, c - w + 0.26 + k * 0.28, y0 + 0.1, y1 - 0.1, 0.045, VOID)
    const n = Math.round((y1 - y0) / 0.75)
    for (let i = 1; i < n; i += 1) { const y = y0 + (i * (y1 - y0)) / n; m.panel(c - w, c + w, y - 0.07, y + 0.07, 0.06, CREAM) }
  })
}

function nave(m: Mason): void {
  const at = ([u, d]: Point): Point => F.at(u, d)
  for (const side of ['left', 'right'] as const) {
    m.flood = { colour: [0.9, 0.7, 0.5], from: [AISLE], reach: 5 }
    const l = F.stand(m, side, 0, W, DEEP, -0.4), b = l / 7
    lit(m, l, [AISLE], [EAVES - 0.3], 4.5, 5)
    m.panel(0, l, AISLE - 0.5, 7.9, 0, side === 'left' ? CLAY : PALE)
    pierced(m, 0, l, 7.9, EAVES - 0.2, 0, side === 'left' ? CLAY : PALE, Array.from({ length: 7 }, (_, i) => ({ u: (i + 0.5) * b, w: 0.75 })), [{ y0: 7.9, y1: 10.9 }], 0.25, (i) => (i % 3 === 1 ? LAMPLIT : VOID))
    m.box(0, l, EAVES - 0.42, EAVES - 0.2, 0, 0.32, RED)
  }
  // The wall behind, and the apse that comes out of it.
  m.flood = { colour: [0.8, 0.62, 0.44], from: [REAR], reach: 5 }
  const l = F.stand(m, 'back', 0, W, DEEP, 0)
  curtain(m, [[0, EAVES], [MID, APEX - 0.35], [l, EAVES]], AISLE - 0.5, 0, CLAY)
  m.weather = null
  F.gabledAcross(m, 0, W, DEEP - 0.1, -0.4, EAVES - 0.1, APEX - 0.3, ROOF, 0.35)
  for (let i = 0; i + 1 < APSE.length; i += 1) {
    const [a, b] = [APSE[i]!, APSE[i + 1]!], n = m.at(at(a), at(b)), y = roof(2.5) - 0.3
    m.panel(0, n, REAR - 0.8, y, 0, CLAY)
    m.box(0, n, y - 0.2, y + 0.02, 0, 0.25, WHITE)
    F.slope(m, [[a[0], y, a[1]], [b[0], y, b[1]], [MID, APEX - 0.32, DEEP], [MID, APEX - 0.32, DEEP]], ROOF)
  }
}

/** The aisles, and behind them the house that goes round the apse, all under the same flat red roofs. */
function around(m: Mason): void {
  const ring = (u0: number, u1: number, d0: number, d1: number): readonly Point[] => [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => F.at(u!, d!))
  m.flood = { colour: [1, 0.78, 0.56], from: [0], reach: 5 }
  const plain = (y: number, p: Paint) => (n: number): boolean => {
    if (n < 5 && y === AISLE) return false
    lit(m, n, [0], [y], 4.5, 5)
    m.panel(0, n, 0, y, 0, p)
    foot(m, 0, n, FOOT, 0.9)
    return true
  }
  // South: its short front is of the same slabs as the tower, under a band of clay; its first stretch is clay, the rest pale.
  flat(m, ring(W, 18.6, DEEP, 0), 0, AISLE, PALE, RED, 0.3, plain(AISLE, PALE))
  F.stand(m, 'right', W, 18.6, DEEP, 0)
  m.panel(0, 7.6, 0, AISLE - 0.02, 0.03, CLAY)
  foot(m, 0, 7.6, FOOT, 0.9, 0.03)
  F.stand(m, 'front', W, 18.6, DEEP, 0)
  m.panel(0, 4.13, 0, BAND[1], 0.04, SLABS)
  foot(m, 0, 4.13, FOOT, 0.6, 0.04)
  m.panel(0, 4.13, BAND[1], AISLE, 0.04, CLAY)
  flat(m, ring(-3.6, 0, DEEP, -4.3), 0, AISLE, CLAY, RED, 0.3, plain(AISLE, CLAY))
  flat(m, ring(-3.4, 18.95, -38.8, DEEP), 0, REAR, CLAY, RED, 0.3, plain(REAR, CLAY))
  // The four windows over its door for cars, on the lane.
  const n = F.stand(m, 'left', -3.4, 18.95, -38.8, DEEP)
  for (let i = 0; i < 4; i += 1) { const u = ((i + 0.5) * n) / 4; m.panel(u - 0.6, u + 0.6, 4.6, 5.9, 0.04, i === 2 ? LAMPLIT : VOID); closer(m, 1, () => m.box(u - 0.72, u + 0.72, 4.46, 4.6, 0, 0.12, WHITE)) }
  m.panel(1.1, 3.9, 0, 2.7, 0.04, WHITE)
  m.panel(5.6, 6.5, 0, 2.2, 0.04, WOOD)
}

export function pioX(m: Mason): void {
  front(m)
  tower(m)
  nave(m)
  around(m)
  m.at([0, 0], [1, 0])
}
