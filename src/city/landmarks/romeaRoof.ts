/**
 * What the Teatro de Romea has over its walls, drawn on the aerial photograph
 * of the IGN: a range over the square, the many-sided roof of the house, a new
 * one of orange tile behind it, the stage under two slopes, and all round the
 * two lower sides a skirt of green sheet. The cadastre gives the bodies and
 * their floors, and no heights. The stage's comes out of its shadow there, that
 * covers the terrace beside it and stops at the kerb beyond: 5 metres at the
 * least and some 8 at the most over that terrace. The others are by eye.
 */
import { type Mason, paint, type Paint, type Point } from './mason'

const OLD = paint(0x8c7d6c, 'tile'), ORANGE = paint(0xb8683a, 'tile'), GREEN = paint(0x7d9883, 'metal'), STUCCO = paint(0xe0a27c, 'plaster'), DECK = paint(0x67616a, 'plaster'), COPING = paint(0xcbc5b8, 'plaster'), DARK = paint(0x33302e, 'plaster')
type Corner = readonly [number, number, number]
/** Outside edge of the skirt and its inside one, from the corner by the square round the back to the other. */
const OUTER: readonly Point[] = [[-209.4, -301], [-208.1, -358.3], [-171.2, -357.3], [-172.3, -300.3]], INNER: readonly Point[] = [[-206.4, -301], [-205.2, -355.2], [-174.1, -354.4], [-175.2, -300.4]]
/** The two bodies that stand over the terraces, clockwise from the north-west. */
const HOUSE: readonly Point[] = [[-203, -331], [-177.3, -330.7], [-177.8, -306], [-203.4, -306]], STAGE: readonly Point[] = [[-200.1, -352], [-177, -351.5], [-177.3, -330.7], [-200.4, -331]]
/** Over the cornice of the sides; the terraces lie under it. */
const TERRACE = -0.5, SKIRT = 2.1, HOUSE_EAVES = 2.7, OLD_EAVES = 3.7, OLD_RIM = 5, STAGE_EAVES = 5.5

/** `side` is the top of the cornice of the two sides and the back; `front`, that of the range over the square. */
export function theatreRoof(m: Mason, side: number, front: number): void {
  const deck = side + TERRACE
  m.flood = { colour: [0, 0, 0], from: [0], reach: 9 }
  m.at([0, 0], [1, 0])
  for (let i = 0; i < 3; i += 1) {
    const [a, b, c, d] = [OUTER[i]!, OUTER[i + 1]!, INNER[i + 1]!, INNER[i]!]
    // Sheet: the snow slides off it, so it is lit as if it were steeper.
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Corner = [(b[1] - a[1]) / l * 0.74, 0.67, (a[0] - b[0]) / l * 0.74]
    m.quad([b[0], side + 0.1, b[1]], [a[0], side + 0.1, a[1]], [d[0], side + SKIRT, d[1]], [c[0], side + SKIRT, c[1]], GREEN, 0.5, 1, [n, n, n, n])
    m.box(0, m.at(d, c), deck, side + SKIRT + 0.05, -0.2, 0, COPING)
    m.at([0, 0], [1, 0])
  }
  m.slab([INNER[1]!, INNER[2]!, INNER[3]!, INNER[0]!], deck, DECK, 0.8)
  walls(m, HOUSE, deck, side + HOUSE_EAVES)
  walls(m, STAGE, deck, side + STAGE_EAVES)
  house(m, side + HOUSE_EAVES, side + OLD_EAVES, side + OLD_RIM)
  stage(m, side + STAGE_EAVES)
  range(m, front, side)
}

/** A slope from the edge ab, at `low`, to the edge dc, at `high`; from a to b the outside is on the left. */
function slope(m: Mason, a: Point, b: Point, c: Point, d: Point, low: number, high: number, p: Paint): void {
  m.quad([b[0], low, b[1]], [a[0], low, a[1]], [d[0], high, d[1]], [c[0], high, c[1]], p)
}
function walls(m: Mason, ring: readonly Point[], y0: number, y1: number): void {
  ring.forEach((p, i) => {
    const l = m.at(ring[(i + 1) % ring.length]!, p)
    m.panel(0, l, y0, y1, 0, STUCCO)
    m.box(-0.2, l + 0.2, y1 - 0.3, y1, 0, 0.3, COPING)
  })
  m.at([0, 0], [1, 0])
}
/** Behind, four slopes of orange tile; before them, the old roof with as many sides as the gallery under it. */
function house(m: Mason, y: number, low: number, high: number): void {
  const [nw, ne] = [HOUSE[0]!, HOUSE[1]!], west: Point = [-203.2, -314], east: Point = [-177.6, -314], a: Point = [-193.6, -322.6], b: Point = [-188.2, -322.6], top = y + 2.8
  for (const [p, q, r, s] of [[ne, nw, a, b], [west, east, b, a], [nw, west, a, a], [east, ne, b, b]] as const) slope(m, q, p, s, r, y, top, ORANGE)
  m.at([-194, -322.2], [-191, -322.2])
  m.box(0, 3, top - 0.5, top + 0.35, -0.8, 0, DARK)
  m.at([0, 0], [1, 0])
  // Its rim is high behind and low towards the square, and the shadow it throws on the tiles says by how much.
  const rim: readonly (readonly [number, number, number])[] = [[-203.4, low, -312.6], [-197, high, -317.6], [-194, high, -314.8], [-186.4, high, -314.6], [-183.3, high, -317.2], [-177.7, low, -312.6], [-182.6, low, -306.2], [-199, low, -306.2]], [A, B, C, D, E, F, G, H] = rim as [Corner, Corner, Corner, Corner, Corner, Corner, Corner, Corner], left: Corner = [-194.5, low, -306.2], right: Corner = [-186, low, -306.2]
  for (const [p, q, r, s] of [[D, C, left, right], [B, A, left, C], [A, H, left, left], [E, D, right, F], [F, right, G, G]] as const) m.quad(p, q, r, s, OLD)
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length]!, l = m.at([q[0], q[2]], [p[0], p[2]])
    m.quad([0, y - 0.05, 0], [l, y - 0.05, 0], [l, p[1], 0], [0, q[1], 0], COPING)
  })
  m.at([0, 0], [1, 0])
  // The corners the old roof leaves out.
  m.slab([west, east, HOUSE[2]!, HOUSE[3]!], y, COPING, 0.8)
}
/** Two slopes, and the two walls that end them. */
function stage(m: Mason, y: number): void {
  const [nw, ne, se, sw] = STAGE as readonly [Point, Point, Point, Point], n: Point = [(nw[0] + ne[0]) / 2, nw[1]], s: Point = [(sw[0] + se[0]) / 2, sw[1]], top = y + 2.8
  slope(m, sw, nw, n, s, y, top, OLD)
  slope(m, ne, se, s, n, y, top, OLD)
  m.quad([ne[0], y, ne[1]], [nw[0], y, nw[1]], [n[0], top, n[1]], [n[0], top, n[1]], STUCCO)
  m.quad([sw[0], y, sw[1]], [se[0], y, se[1]], [s[0], top, s[1]], [s[0], top, s[1]], STUCCO)
}
/** Behind the crests: a slope that climbs from the square, and one that comes down to the house. */
function range(m: Mason, y: number, side: number): void {
  const a: Point = [-209.39, -294.44], b: Point = [-172.42, -293.47], c: Point = [-172.5, -299.6], d: Point = [-209.3, -300.4], e: Point = [-172.4, -301], f: Point = [-209.2, -301.8], top = y + 1.7
  slope(m, b, a, d, c, y, top, OLD)
  slope(m, f, e, c, d, y + 1, top, OLD)
  m.panel(0, m.at(e, f), side, y + 1, 0, STUCCO)
  for (const [p, q, r] of [[f, a, d], [b, e, c]] as const) { m.at([0, 0], [1, 0]); m.quad([p[0], y - 0.1, p[1]], [q[0], y - 0.1, q[1]], [r[0], top, r[1]], [r[0], top, r[1]], STUCCO) }
  // Between it and the house, over the staircases.
  m.slab([[-203.4, -306], [-177.8, -306], [-177.8, -301], [-203.4, -301.6]], side + 2.6, OLD, 0.8)
  for (const [p, q] of [[[-177.8, -301], [-177.8, -306]], [[-203.4, -306], [-203.4, -301.6]]] as const) m.panel(0, m.at(p, q), side, side + 2.6, 0, STUCCO)
  m.at([0, 0], [1, 0])
}
