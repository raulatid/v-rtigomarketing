/**
 * How much of the city has loaded, as the number says it and the lights follow it. It is the real thing, never goes
 * back, and never quite stops: while the page is building the city nothing is heard for a while, and it keeps
 * creeping. The last of it is kept until the city is there.
 */
const HELD = 0.9, CREEP = 0.09, PATIENCE = 5, PACE = 2.8, FASTEST = 0.75

export interface Rise {
  shown: number
  /** The furthest the load has got, 0 to 1. */
  real: number
  /** Seconds since it last got further. */
  since: number
}

export const newRise = (): Rise => ({ shown: 0, real: 0, since: 0 })

export function report(rise: Rise, share: number): void {
  if (!(share > rise.real)) return
  rise.real = Math.min(1, share)
  rise.since = 0
}

export function advance(rise: Rise, seconds: number): number {
  rise.since += seconds
  const goal = rise.real * HELD + CREEP * (1 - Math.exp(-rise.since / PATIENCE))
  const step = Math.min((goal - rise.shown) * (1 - Math.exp(-seconds * PACE)), FASTEST * seconds)
  return (rise.shown += Math.max(0, step))
}
