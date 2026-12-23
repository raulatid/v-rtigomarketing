/** What a stroke of the hand is worth inside a building. */

/** A quick stroke across, in milliseconds and shares of the height of the picture. */
const QUICK = 650, FAR = 0.045

/** Which way a quick stroke across goes: 1 to the next, -1 to the one before, 0 if it was not one. */
export const aside = (across: number, down: number, took: number): -1 | 0 | 1 =>
  took > QUICK || Math.abs(across) < FAR || Math.abs(across) < Math.abs(down) * 1.4 ? 0 : across < 0 ? 1 : -1

/**
 * The place a ring stops at when it is let go at `at`, turning `flung` places a second, having been at `held`: the nearest
 * to where the throw would carry it. A flick is worth one however short it was; and where one fills the picture, no more.
 */
export function thrown(held: number, at: number, flung: number, one: boolean): number {
  const free = Math.round(at + Math.max(-3, Math.min(3, flung * 0.22)))
  const to = free === held && Math.abs(flung) > 0.4 && (at - held) * flung > 0 ? held + Math.sign(flung) : free
  return one ? Math.max(held - 1, Math.min(held + 1, to)) : to
}
