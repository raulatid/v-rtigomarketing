/**
 * The roof of the Hotel Victoria: four slopes of tile round a yard, on top of a
 * ring of flat roof, with a window of its own over each bay. The big house at
 * its side has the same over its three streets. Both read on the aerial
 * photograph; how steep they are is a guess.
 */
import { heightOf, PARAPET } from '../format'
import { type Mason, paint, type Point } from './mason'
import { closer } from './santoDomingoKit'
import { CLAY, pushed, tiles } from './tiles'

const TILE = paint(0x8a5638, 'tile'), FLAT = paint(0xa39d92, 'plaster'), YARD = paint(0xb9ab95, 'plaster'), GLASS = paint(0x23262a, 'glass'), DARK = paint(0x4c4742, 'plaster')
const EAVES = 17.7, OUT = 0.8, DEEP = 5.6, PITCH = 0.42
/** Clockwise on a map. */
const COURT: readonly Point[] = [[-306.2, 111.9], [-301.4, 112.7], [-303.5, 125.4], [-308.3, 124.6]]

/** Small windows standing in a slope: along the line of a wall, `back` metres in from it and `h` high. */
function dormers(m: Mason, line: readonly Point[], floor: number, pitch: number, back: number, every: number, h: number): void {
  for (let i = 0; i + 1 < line.length; i += 1) {
    // Seen from the street, the wall runs the other way.
    const l = m.at(line[i + 1]!, line[i]!), n = Math.floor((l - 6) / every), y = floor + back * pitch, r = 0.65
    for (let k = 0; k <= n; k += 1) {
      const u = l / 2 + (k - n / 2) * every, end = -back - (h + 0.5) / pitch
      m.panel(u - r, u + r, y, y + h, -back, YARD)
      m.quad([u - r - 0.15, y + h - 0.05, -back + 0.2], [u, y + h + 0.5, -back + 0.2], [u, y + h + 0.5, end], [u - r - 0.15, y + h - 0.05, end + 0.55 / pitch], TILE)
      m.quad([u, y + h + 0.5, -back + 0.2], [u + r + 0.15, y + h - 0.05, -back + 0.2], [u + r + 0.15, y + h - 0.05, end + 0.55 / pitch], [u, y + h + 0.5, end], TILE)
      closer(m, 1, () => {
        m.panel(u - r + 0.2, u + r - 0.2, y + 0.3, y + h - 0.15, -back + 0.07, GLASS, 0.3)
        for (const s of [-1, 1]) m.quad([u + s * r, y, -back], [u + s * r, y + h, -back - h / pitch], [u + s * r, y + h, -back], [u + s * r, y + h, -back], YARD)
      })
    }
  }
}

export function victoriaRoof(m: Mason, plan: readonly Point[]): void {
  const ring = [...plan].reverse(), ridge = EAVES + (OUT + DEEP) * PITCH, low = ridge - 0.9
  const rings: readonly (readonly [readonly Point[], number])[] = [[pushed(ring, -OUT, false), EAVES], [pushed(ring, DEEP, false), ridge], [pushed(ring, DEEP + 1.6, false), low]]
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4
    m.at([0, 0], [1, 0])
    for (let k = 0; k < 2; k += 1) {
      const [a, y] = rings[k]!, [b, h] = rings[k + 1]!
      m.quad([a[j]![0], y, a[j]![1]], [a[i]![0], y, a[i]![1]], [b[i]![0], h, b[i]![1]], [b[j]![0], h, b[j]![1]], TILE)
    }
  }
  // The flat ring, corner by corner: which corner of the yard answers to each of the house.
  const inner = rings[2]![0], c = inner.map(([x, z]) => COURT.reduce((best, q) => Math.hypot(q[0] - x, q[1] - z) < Math.hypot(best[0] - x, best[1] - z) ? q : best))
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4
    m.at([0, 0], [1, 0])
    m.quad([inner[j]![0], low, inner[j]![1]], [inner[i]![0], low, inner[i]![1]], [c[i]![0], low, c[i]![1]], [c[j]![0], low, c[j]![1]], FLAT)
    m.panel(0, m.at(c[i]!, c[j]!), 5.2, low, 0, YARD)
    closer(m, 1, () => { const l = m.at(c[i]!, c[j]!); for (let f = 0; f < 3; f += 1) for (let u = 1.6; u < l - 1; u += 3.1) m.panel(u - 0.5, u + 0.5, 6.4 + f * 4, 8.6 + f * 4, 0.07, GLASS, f === 1 ? 0.7 : 0.2) })
  }
  m.slab(COURT, 5.2, DARK, 1)
  dormers(m, [...ring, ring[0]!], EAVES + OUT * PITCH, PITCH, 1.3, 3.35, 1.3)
}

/** The house beside it, over whose flat roof the packed city knows nothing. */
export function besideVictoria(m: Mason): void {
  const line: readonly Point[] = [[-328.2, 92.7], [-316, 95.6], [-323.6, 136.2], [-357.8, 130.4], [-371.8, 123.7]]
  tiles(m, [{ floors: 6, deep: 8, tile: CLAY, pitch: 0.3, street: true, line }])
  dormers(m, line, heightOf(6) + PARAPET + 0.08, 0.3, 2.2, 3.4, 1.15)
}
