/**
 * How many pixels the city is drawn with, so that it always flows: a sixtieth of a second per picture, or what the
 * screen needs if it is slower. One late picture in ten is already a stumble, and an average hides it: they are counted.
 */
const SIXTIETH = 1000 / 60
/** Pictures looked at before deciding, and how many of them may come late; with this many late, a few are enough. */
const WINDOW = 90, FORGIVEN = 2, FEW = 24, PLENTY = 5
/** Clean windows before trying more pixels: about six seconds. */
const PATIENCE = 4
/** After a change the graphics card needs a moment, and those pictures say nothing. */
const SETTLING = 8
/** Longer than this nobody was looking: another tab, a closed lid. */
const AWAY = 250
/** A single stop of this many turns is something else (a download, another program): fewer pixels would not have saved it. */
const HITCH = 4.5
/** Windows left in peace once it is clear that the pixels were not to blame: about half a minute. */
const PEACE = 20
/** Milliseconds a picture should take when the curtain goes up, with room for what is not drawn yet. */
const COMFORT = 11

export interface Quality {
  readonly pixels: number
  /** The time between two pictures, in milliseconds. True when the size has to change. */
  frame(gap: number): boolean
  /** What one picture costs with the pixels it has now, before anybody sees it. True when the size has to change. */
  measured(cost: number): boolean
}

export function createQuality(most: number, least: number): Quality {
  let pixels = most, ceiling = most, clean = 0, skip = SETTLING, wait = PATIENCE
  let gaps: number[] = [], peace = 0, tried: { share: number; from: number } | null = null
  const change = (to: number): boolean => {
    const next = Math.max(least, Math.min(most, to)), changed = Math.abs(next - pixels) > pixels * 0.03
    gaps = []
    clean = 0
    skip = SETTLING
    if (changed) pixels = next
    return changed
  }
  return {
    get pixels() { return pixels },
    measured: (cost) => cost > COMFORT && change(pixels * Math.max(0.35, (COMFORT / cost) ** 1.25)),
    frame(gap) {
      if (gap > AWAY) { gaps = []; skip = SETTLING; return false }
      if (skip > 0) { skip -= 1; return false }
      if (gap > SIXTIETH * HITCH) return false
      gaps.push(gap)
      if (gaps.length < WINDOW && (gaps.length < FEW || gap < SIXTIETH * 1.4)) return false
      const sorted = [...gaps].sort((a, b) => a - b), goal = Math.min(34, Math.max(SIXTIETH, sorted[gaps.length >> 2]!))
      const late = gaps.filter((one) => one > goal * 1.4).length, mean = gaps.reduce((sum, one) => sum + one, 0) / gaps.length
      if (gaps.length < WINDOW && late < PLENTY && goal < SIXTIETH * 1.8) return false
      const share = gaps.filter((one) => one > SIXTIETH * 1.4).length / gaps.length
      gaps = []
      // A screen that never goes faster than this is not a slow computer; one that always takes two of its turns is.
      const always = goal > SIXTIETH * 1.8
      if (tried && !always && late > FORGIVEN && share > tried.share * 0.65) {
        // It costs the same with fewer pixels: they are given back.
        const { from } = tried
        tried = null
        peace = PEACE
        return change(from)
      }
      tried = null
      peace -= 1
      if (always || (late > FORGIVEN && peace < 0)) {
        tried = { share, from: pixels }
        // What it could not do now it may do later, but it is not asked again soon.
        ceiling = pixels * 0.95
        wait = Math.min(PATIENCE * 8, wait * 2)
        return change(pixels * Math.max(0.55, Math.min(0.85, SIXTIETH / Math.max(mean, goal))))
      }
      clean = late ? 0 : clean + 1
      if (clean < wait || pixels >= most) return false
      if (pixels * 1.15 >= ceiling) ceiling = Math.min(most, ceiling * 1.15)
      return change(Math.min(ceiling, pixels * 1.2))
    },
  }
}
