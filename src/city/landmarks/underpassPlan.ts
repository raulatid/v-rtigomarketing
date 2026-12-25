/** The underpass of Atalayas, that takes the avenue under three roundabouts: where it goes and how deep, for its walls (`underpass.ts`), its asphalt (`../roads.ts`), the cars that take it (`../grounds.ts`) and whoever must not fall in (`footings.ts`). */
type Point = readonly [number, number]

/** The middle of its two cuttings off the aerial photograph, from where the ramp starts to its mouth. */
export const CUTTINGS: readonly (readonly Point[])[] = [
  [[585.5, -740.35], [713.45, -704.5]],
  [[1128, -397.5], [1123, -423.8], [1113.8, -456], [1106, -475], [1097, -495], [1081.6, -520.7]],
]
/** From the middle to each wall; how far down the mouth is, by the shadow of those walls; how far in one can see, and how far the cars go before they are taken away: the roundabout starts over their heads. */
export const HALF = 7.6, DEEP = 6.4, INSIDE = 22
const GONE = 12
/** The holes that let daylight in, in the middle of the roundabouts: clockwise from above, the first two closed by a straight wall. */
export const WELLS: readonly (readonly Point[])[] = [
  [[771.8, -680], [772, -683.5], [773.5, -688], [777, -691.8], [780.5, -692.8], [785, -692], [788, -690.5], [791, -687], [792.2, -683], [791.5, -679], [789.2, -675.5]],
  [[977, -629.7], [974.5, -624.7], [966, -625], [961.5, -627.5], [958.5, -631], [957.5, -635], [958.5, -638]],
  Array.from({ length: 12 }, (_, i): Point => [1067.2 + 4.1 * Math.cos(i * 0.5236), -545.8 + 4.1 * Math.sin(i * 0.5236)]),
]

/** That line, so many metres to its right, mitred at the bends. */
export const beside = (line: readonly Point[], off: number): Point[] => line.map(([x, z], i) => {
  const [ax, az] = line[Math.max(0, i - 1)]!, [bx, bz] = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(bx - ax, bz - az)
  return [x - ((bz - az) / l) * off, z + ((bx - ax) / l) * off]
})
export const lengths = (line: readonly Point[]): number[] => {
  let sum = 0
  return line.map(([x, z], i) => (sum += i ? Math.hypot(x - line[i - 1]![0], z - line[i - 1]![1]) : 0))
}
/** What each opens in the street, `room` metres wider. */
export const outline = (line: readonly Point[], room = 0): Point[] => [...beside(line, -HALF - room), ...beside(line, HALF + room).reverse()]

/** How far below the street its asphalt is there: 0 away from it. */
export function sunk(x: number, z: number, room = 0): number {
  if (z > -390 || z < -765 || x < 570 || x > 1145) return 0
  for (const line of CUTTINGS) {
    const at = lengths(line), long = at.at(-1)!
    for (let i = 1; i < line.length; i += 1) {
      const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = at[i]! - at[i - 1]!, ux = (bx - ax) / l, uz = (bz - az) / l
      const t = (x - ax) * ux + (z - az) * uz, last = i === line.length - 1
      if (t < 0 || t > l + (last ? GONE : 1.2) || Math.abs((z - az) * ux - (x - ax) * uz) > HALF + room) continue
      return -DEEP * Math.min(1, (at[i - 1]! + t) / long)
    }
  }
  return 0
}
