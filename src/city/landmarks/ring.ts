/** Rings of corners: a plan of the cadastre put in order. Apart from `mason.ts`, so that whoever only wants its sides does not come with the whole workshop. */
export type Point = readonly [number, number]

/** Without the corners that make no corner, the flattest first: taken all at once, a rounded corner loses every one of its points and the wall cuts it short. */
export function tidy(ring: readonly Point[]): Point[] {
  const kept = [...ring]
  const off = (i: number): number => {
    const p = kept[i]!, a = kept[(i + kept.length - 1) % kept.length]!, b = kept[(i + 1) % kept.length]!
    return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  while (kept.length > 3) {
    const flattest = kept.reduce((best, _, i) => (off(i) < off(best) ? i : best), 0)
    if (off(flattest) > 0.5) break
    kept.splice(flattest, 1)
  }
  return kept
}

/** The polygon's sides, each with its left end first as seen from the street. */
export function sides(ring: readonly Point[]): (readonly [Point, Point])[] {
  let area = 0
  for (let i = 0; i < ring.length; i += 1) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; area += a[0] * b[1] - b[0] * a[1] }
  const round = area > 0 ? [...ring].reverse() : ring
  return round.map((a, i) => [a, round[(i + 1) % round.length]!] as const)
}
