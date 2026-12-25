/** Seconds that a flight goes on at the pace it had, while the next one gathers its own: nobody is stopped short between the two. */
const COAST = 1.1
/** Metres gone by then, for `pace` metres a second: it lets go of them little by little. */
export const coast = (pace: number, clock: number): number => { const t = Math.max(0, Math.min(1, clock / COAST)); return pace * COAST * (t - t ** 3 + t ** 4 / 2) }
