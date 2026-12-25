/** Where the city's fountains throw their water: read here by the stone they stand in and by `jets.ts`, that draws it. */
import { glorietaAt } from './grounds'
import { GREAT_TREE } from './season'

type Line = readonly (readonly [number, number])[]
/** From its nozzle up to `h`, and `dx`, `dz` farther on where it falls; none for one that goes straight up. */
export interface Spout { x: number; y: number; z: number; h: number; dx: number; dz: number; wide: number }

/** Its middle, how far its corners and its sides are from it, and which way it is long. */
export function basinOf(ring: Line): { cx: number; cz: number; far: number; near: number; angle: number } {
  const cx = ring.reduce((n, p) => n + p[0], 0) / ring.length, cz = ring.reduce((n, p) => n + p[1], 0) / ring.length
  let far = 0, angle = 0
  for (const [x, z] of ring) { const d = Math.hypot(x - cx, z - cz); if (d > far) { far = d; angle = Math.atan2(z - cz, x - cx) } }
  const near = Math.min(...ring.map((a, i) => { const b = ring[(i + 1) % ring.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l ? Math.abs((cx - a[0]) * (b[1] - a[1]) - (cz - a[1]) * (b[0] - a[0])) / l : Infinity }))
  return { cx, cz, far, near, angle }
}
/** The basins of the Glorieta are carved with its beds (`landmarks/glorieta.ts`). */
export const inGlorieta = (x: number, z: number): boolean => x > -190 && x < -110 && z > 125 && z < 140
/** The one at the gates of the Malecón has a cross of white stone where others have a cup. */
export const byTheCross = (x: number, z: number): boolean => Math.hypot(x + 437, z - 200) < 5
/** Round basin and long pools of the Glorieta, in its own metres: along it and towards the river. */
export const FOUNTAIN = [1.5, 2.5] as const
export const POOLS = [{ from: -36, to: -10, pool: [0.6, 3.1] }, { from: 12.5, to: 37, pool: [2.1, 4.6] }] as const

export function spouts(basins: readonly Line[]): Spout[] {
  const out: Spout[] = []
  const up = (x: number, z: number, y: number, h: number, wide: number): void => { out.push({ x, y, z, h, dx: 0, dz: 0, wide }) }
  for (const ring of basins) {
    const { cx, cz, far, near, angle } = basinOf(ring), c = Math.cos(angle), s = Math.sin(angle)
    if (inGlorieta(cx, cz) || byTheCross(cx, cz) || Math.hypot(cx - GREAT_TREE.x, cz - GREAT_TREE.z) < 14) continue
    if (far > near * 1.7) { for (let u = -far * 0.72; u <= far * 0.72; u += 2.1) up(cx + c * u, cz + s * u, 0.42, 1.5, 0.34); continue }
    up(cx, cz, 1.6, 1.5, 0.5)
    for (let k = 0; k < 8; k += 1) { const a = angle + (k / 8) * Math.PI * 2; up(cx + Math.cos(a) * near * 0.7, cz + Math.sin(a) * near * 0.7, 0.42, 1.1, 0.3) }
  }
  const round = (n: number, r: number, h: number, wide: number): void => {
    for (let k = 0; k < n; k += 1) { const a = (k / n) * Math.PI * 2, [x, z] = glorietaAt(FOUNTAIN[0] + Math.cos(a) * r, FOUNTAIN[1] + Math.sin(a) * r); up(x, z, 0.6, h * (0.92 + 0.16 * ((k * 0.618) % 1)), wide) }
  }
  // In the pond of the Salitre (`landmarks/salitre.ts`).
  up(-738.2, -621.6, 0.14, 3, 0.9)
  up(-747.3, -633.6, 0.14, 1.6, 0.5)
  round(14, 1.85, 1.5, 0.42)
  round(7, 1, 2.5, 0.6)
  round(1, 0, 3.4, 0.8)
  for (const { from, to, pool } of POOLS) for (let u = from + 2.4; u < to - 1.8; u += 1.5) for (const side of [-1, 1]) {
    const middle = (pool[0] + pool[1]) / 2, [x, z] = glorietaAt(u, middle + side * 1.1), [tx, tz] = glorietaAt(u, middle - side * 0.25)
    out.push({ x, y: 0.5, z, h: 0.85, dx: tx - x, dz: tz - z, wide: 0.05 })
  }
  return out
}
