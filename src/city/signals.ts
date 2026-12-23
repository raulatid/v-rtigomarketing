/** The traffic lights: one clock for the lamps that are drawn and for the cars that obey them. */
import type { Path } from './paths'

/** Seconds from green to green. */
export const CYCLE = 46
/** Streets wide enough for traffic lights at their crossings; the rest have the blue sign and no lights. */
export const isAvenue = (path: Path): boolean => path.kind <= 5 && path.width > 6.8
/** Seconds by which a crossing runs ahead of the clock, so that not all of them change at once. */
export const phaseAt = (x: number, z: number): number => Math.floor(((Math.abs(x * 0.013 + z * 0.021) * 7) % 1) * 8) * (CYCLE / 8)
/** What cars see at that moment of the cycle: 0 red, 1 amber, 2 green. */
export const lampAt = (clock: number): 0 | 1 | 2 => (clock < 27 ? 2 : clock < 30 ? 1 : 0)
/**
 * The light for cars at a crossing of `data.crossings`, by its own x and z: 0 red,
 * 1 amber, 2 green. `seconds` has to be `performance.now() / 1000`, the clock the
 * lamps are painted by. Only means something where the street `isAvenue`.
 */
export const signalAt = (x: number, z: number, seconds: number): 0 | 1 | 2 => lampAt((seconds + phaseAt(x, z)) % CYCLE)
