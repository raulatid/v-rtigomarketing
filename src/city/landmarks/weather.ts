/** What the years and the floodlights leave on a wall, spot by spot. */
import type { Wear } from './mason'

const hash = (i: number, j: number): number => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) }
/** Smooth noise from 0 to 1, a new value every unit. */
export function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), s = (t: number): number => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j)
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}

/** `lamps` stand at the foot of the wall and on its `levels`; what drips and shades hangs from its `ledges`. */
export interface Weathering { lamps: readonly number[]; levels: readonly number[]; ledges: readonly number[]; dirt?: number }

export function weathered({ lamps, levels, ledges, dirt = 1 }: Weathering): (u: number, y: number, d: number) => Wear {
  return (u, y) => {
    let level = levels[0]!
    for (const l of levels) if (l <= y + 0.05) level = l
    const h = y - level + 0.25, wide = 0.7 + 0.42 * h
    let hot = 0
    for (const lamp of lamps) hot += Math.exp(-(((u - lamp) / wide) ** 2))
    let shade = 1 - 0.32 * dirt * Math.max(0, 1 - y / (0.7 + 0.8 * noise(u * 0.9, 3)))
    for (const ledge of ledges) if (y < ledge) {
      const under = ledge - y, drip = noise(u * 2.3 + ledge, 7) * noise(u * 0.7, ledge)
      shade *= (1 - 0.42 * Math.exp(-under / 0.3)) * (1 - 0.5 * dirt * drip * Math.exp(-under / 1.5))
    }
    shade *= 1 + dirt * (0.26 * (noise(u * 0.42 + 5, y * 0.36) - 0.5) + 0.16 * (noise(u * 1.3, y * 1.1 + 9) - 0.5))
    return { light: 0.42 + (1.25 * Math.min(1.5, hot)) / (1 + (h / 3) ** 1.6), shade, faded: 0.2 * dirt * (noise(u * 0.3 + 31, y * 0.27) - 0.55) }
  }
}
