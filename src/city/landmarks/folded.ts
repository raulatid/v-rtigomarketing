/**
 * Roofs that are the whole building: two parish churches of the seventies and the shed over the market of Saavedra Fajardo.
 * Where each fold runs is measured on the aerial photograph and the outlines are the cadastre's; the heights are by eye,
 * from the street.
 */
import { heightOf, PARAPET } from '../format'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, type Local } from './santoDomingoKit'
import { pushed } from './tiles'

const SHEET = paint(0xb7b8b4, 'metal'), LANTERN = paint(0xd9dbd8, 'plaster'), NAVY = paint(0x2b3850, 'metal'), WINE = paint(0x7e4a48, 'metal'), SLOT = paint(0x3f4a58, 'glass')
const NEW = paint(0xdedfda, 'metal'), WORN = paint(0xaaa69a, 'metal'), RENDER = paint(0xcfc6b2, 'plaster')
/** The tone that asks for corrugated sheet. Plain metal shines, and warm paint on it is taken for polished brass. */
const RIBBED = 1
const at = ([x, z]: Point, y: number): Local => [x, y, z]

/** San Juan de Avila: a tent of grey sheet. Its edge, clockwise on a map: how high each corner stands over the wall. */
const TENT: readonly (readonly [number, number, number])[] = [
  [476.8, -707.4, 0], [481, -715.5, 0.7], [487, -717.4, 1.2], [491.7, -718.8, 0.7], [498.5, -718.6, 0], [505.3, -715.8, 0.9], [511.1, -714.8, 1.2], [511.5, -705.3, 0.7],
  [507.3, -698.8, 0], [501.6, -691, 0.7], [492.5, -687.6, 1.2], [483.3, -690.3, 0.7], [477.2, -697.8, 0],
]
function tent(m: Mason): void {
  const low = heightOf(1) + PARAPET + 0.1, top: Local = [491.2, 11.4, -704.6], ring = pushed(TENT.map(([x, z]) => [x, z] as const), -0.7, false)
  ring.forEach((a, i) => {
    const j = (i + 1) % ring.length, b = ring[j]!, ya = low + TENT[i]![2], yb = low + TENT[j]![2]
    m.quad(at(b, yb), at(a, ya), top, top, SHEET, RIBBED)
    m.quad(at(b, yb - 0.7), at(a, ya - 0.7), at(a, ya), at(b, yb), NAVY)
  })
  // The skylight over the altar.
  const foot: Point[] = [[487.6, -704.8], [489.6, -709.6], [494.4, -705.2], [490.8, -699.4]]
  foot.forEach((a, i) => { m.quad(at(foot[(i + 1) % 4]!, 9.6), at(a, 9.6), [491, 14, -704.8], [491, 14, -704.8], LANTERN) })
}

/** San Pablo: planes of wine red sheet that climb to one point, the southern one higher, with a tall wedge in the gap. */
function wedge(m: Mason): void {
  const e = heightOf(1) + PARAPET + 0.1, sw: Local = [86.2, e, -674.9], w: Local = [75, e, -701.6], n: Local = [89.6, e, -711.3], ne: Local = [116.1, e, -722.6], east: Local = [117.6, e, -694.5], inner: Local = [113, e, -694], se: Local = [114.8, e, -676.6]
  const a: Local = [93.4, 7, -686.5], b: Local = [101.3, 7.6, -707.5], c: Local = [106.3, 7.8, -708], top: Local = [107.5, 11, -703]
  m.quad(w, sw, a, b, WINE, RIBBED)
  // Its north side goes on over the yard of the cadastre to the house next door, and is walled there.
  m.panel(0, m.at([n[0], n[2]], [w[0], w[2]]), 0, e, 0, RENDER)
  m.at([0, 0], [1, 0])
  m.quad(n, w, b, b, WINE, RIBBED)
  m.quad(ne, n, b, c, WINE, RIBBED)
  // Glazed in the photographs; laid back like this and with nothing behind it, glass is one flat grey triangle in the snow.
  m.quad(b, a, top, top, WINE, RIBBED)
  m.quad(c, b, top, top, WINE, RIBBED)
  m.quad(ne, c, top, top, WINE, RIBBED)
  m.quad(east, ne, top, top, WINE, RIBBED)
  m.quad(inner, east, top, top, WINE, RIBBED)
  m.quad(se, inner, top, top, WINE, RIBBED)
  m.quad(sw, se, top, a, WINE, RIBBED)
}

/** The market: a shed on its terrace, half of it sheeted anew. */
function shed(m: Mason): void {
  const floor = heightOf(4) + PARAPET, low = floor + 1.8, high = floor + 3.2
  const west: readonly Point[] = [[115.1, -295.8], [118, -275], [121, -241.7]], ridge: readonly Point[] = [[125.6, -296.6], [127.8, -275.9], [131.1, -242.5]], east: readonly Point[] = [[134.1, -297.4], [137.4, -276.8], [140.4, -243]]
  for (const [i, p] of [[0, NEW], [1, WORN]] as const satisfies readonly (readonly [number, Paint])[]) {
    m.quad(at(west[i]!, low), at(west[i + 1]!, low), at(ridge[i + 1]!, high), at(ridge[i]!, high), p, RIBBED)
    m.quad(at(east[i + 1]!, low), at(east[i]!, low), at(ridge[i]!, high), at(ridge[i + 1]!, high), p, RIBBED)
    m.quad(at(west[i]!, floor - 1), at(west[i + 1]!, floor - 1), at(west[i + 1]!, low), at(west[i]!, low), RENDER)
    m.quad(at(east[i + 1]!, floor - 1), at(east[i]!, floor - 1), at(east[i]!, low), at(east[i + 1]!, low), RENDER)
  }
  for (const [k, p, q] of [[0, east, west], [2, west, east]] as const) {
    m.quad(at(p[k]!, floor - 1), at(q[k]!, floor - 1), at(q[k]!, low), at(p[k]!, low), RENDER)
    m.quad(at(p[k]!, low), at(q[k]!, low), at(ridge[k]!, high), at(ridge[k]!, high), RENDER)
  }
  // The strip of glass along the new half.
  closer(m, 1, () => { m.quad([123.6, high - 0.22, -291], [125.2, high - 0.22, -281.5], [126.5, high + 0.02, -281.6], [124.9, high + 0.02, -291.1], SLOT) })
}

export function folded(m: Mason): void {
  m.flood = { colour: [0, 0, 0], from: [0], reach: 9 }
  m.at([0, 0], [1, 0])
  tent(m)
  wedge(m)
  shed(m)
}
