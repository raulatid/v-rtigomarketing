/**
 * How many pixels a telephone draws the city with. The other count (quality.ts) keeps what it takes away on trial and asks
 * for it back every few seconds, for ever: on a screen held in the hand each of those is every light, window and monument
 * changing at once, and a telephone that only just manages never leaves off. So here it only goes one way. What is taken is
 * not given back in the whole visit, and nothing is taken for less than several seconds of late pictures.
 */
import { HEAVIEST, type Quality } from './quality'

const SIXTIETH = 1000 / 60
/** Milliseconds of pictures looked at together, and those left out at first: what has just arrived is still settling. */
const LOOK = 5000, GRACE = 3000
/** Pictures after a change, or after a while away, that say nothing. And the gap from which nobody was looking. */
const SETTLING = 8, AWAY = 250
/** A single stop of this many turns is something else; so many in a row are what this telephone can do. */
const HITCH = 4.5, IN_A_ROW = 4
/** Share of late pictures that is felt, twice running; and the one that needs no second look. */
const FELT = 0.08, PLAIN = 0.3
/** A browser that does not wait for the screen's turn has no late pictures: it drags, over this many times its pace. */
const DRAGS = 1.1
/** Two turns of the screen for every picture. */
const HALVED = SIXTIETH * 1.8
/** What one step leaves of the pixels: a seventh less each way. */
const STEP = 0.72
/** The mean picture, of what it was, that says a step was of some use; and the one that says things have got worse since. */
const USE = 0.97, WORSE = 1.2
/** Milliseconds a picture from which going at jolts is worse than looking soft. An even thirty a second is not that. */
const JOLTS = 36
/** What a picture costs behind the curtain: with room for more, clearly too much, and what still fits in two turns with some to spare. */
const ROOMY = 8, HEAVY = 20, FITS = 22

/** The same arguments as `createQuality`. */
export function createSteady(most: number, least: number, start = most, soft = least, things = HEAVIEST): Quality {
  let pixels = start, spared = 0, skip = SETTLING, grace = GRACE, stops = 0, gaps: number[] = [], time = 0
  /** Heavy looks in a row, steps in a row that were of no use, and the pace at which it was left there. */
  let felt = 0, vain = 0, left = 0
  /** The pace before the last step, the best quarter of any look, and what a million pixels cost behind the curtain. */
  let took = 0, beat = Infinity, each = 0
  const down = (floor: number): boolean => { pixels = Math.max(floor, pixels * STEP); return true }
  const lighten = (mean: number): boolean => {
    if (pixels > start * 1.03) return down(start)
    if (pixels > soft * 1.03) return down(soft)
    if (spared < things) { spared += 1; return false }
    return mean > JOLTS && pixels > least * 1.1 && down(least)
  }
  return {
    get pixels() { return pixels },
    get spared() { return spared },
    // Nobody sees this one, so it may go either way; but the card is still busy, and only what is clear counts.
    measured(cost) {
      const before = pixels
      if (cost < ROOMY) pixels = Math.min(most, pixels * Math.min(2, (ROOMY / Math.max(cost, 1)) ** 0.8))
      else if (cost > HEAVY) pixels = Math.min(pixels, soft)
      each = cost / before
      return Math.abs(pixels - before) > before * 0.03
    },
    frame(gap) {
      if (gap > AWAY) { skip = SETTLING; return false }
      if (grace > 0) { grace -= gap; return false }
      if (skip > 0) { skip -= 1; return false }
      stops = gap > SIXTIETH * HITCH ? stops + 1 : 0
      if (stops && stops < IN_A_ROW) return false
      gaps.push(gap)
      time += gap
      if (time < LOOK) return false
      const many = gaps.length, mean = time / many, share = gaps.filter((one) => one > SIXTIETH * 1.4).length / many
      const usual = gaps.sort((a, b) => a - b)[many >> 2]!
      gaps = []
      time = 0
      beat = Math.min(beat, usual)
      // It has never gone faster and its pictures would fit: it is the screen, as a telephone that is saving its battery.
      if (beat > HALVED && each && each * pixels < FITS) return false
      felt = share > FELT || usual > SIXTIETH * DRAGS ? felt + 1 : 0
      if (!felt || (felt < 2 && share < PLAIN)) return false
      if (took) vain = mean > took * USE ? vain + 1 : 0
      // Twice for nothing: what is late is not what is being taken away. Unless it gets much worse.
      if (vain > 1) { left ||= mean; if (mean < left * WORSE) return false; left = vain = 0 }
      const before = spared, changed = lighten(mean)
      if (!changed && spared === before) return false
      took = mean
      felt = 0
      skip = SETTLING
      return changed
    },
  }
}
