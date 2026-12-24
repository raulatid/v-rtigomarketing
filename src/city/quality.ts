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
/** But so many one after another are what this computer can do. */
const IN_A_ROW = 4
/** Windows left in peace once it is clear that the pixels were not to blame: about half a minute. */
const PEACE = 20
/**
 * Milliseconds of a picture when the curtain goes up. Over the first it would not flow and gets fewer pixels, under the second
 * there is room for more. In between nothing is touched: the card is still busy with what has just been sent, and always
 * says somewhat more than it will cost.
 */
const HEAVY = 14, ROOMY = 8
/**
 * And between a sixtieth and half of it there is no late picture to count: a browser that does not wait for the screen's turn (Safari)
 * hands them all over at the pace of the card, forty-five a second, as even as if the screen went so. Over the first times the
 * screen's own pace it drags, and gets fewer pixels; under the second there is time to spare, and may get more. If with fewer it goes
 * on at the third of what it took, or over, that was the screen: one of fifty is asked only once.
 */
const DRAGS = 1.1, EVEN = 1.03, SAME = 0.96
/** Pictures late with the least pixels before the city itself is made lighter, a step at a time. */
export const HEAVIEST = 2

export interface Quality {
  readonly pixels: number
  /** How much of the city has to be left out because with the least pixels it was still too much: from 0 to `HEAVIEST`. */
  readonly spared: number
  /** The time between two pictures, in milliseconds. True when the size has to change. */
  frame(gap: number): boolean
  /** What one picture costs with the pixels it has now, before anybody sees it. True when the size has to change. */
  measured(cost: number): boolean
}

/** `start`: with how many it begins, until it is known what they cost. */
export function createQuality(most: number, least: number, start = most): Quality {
  let pixels = start, spared = 0, ceiling = most, clean = 0, skip = SETTLING, wait = PATIENCE
  let gaps: number[] = [], peace = 0, tried: { share: number; usual: number; from: number } | null = null
  // Two turns of the screen for every picture: since when, with how many pixels, and whether they turned out to have nothing to do with it.
  let slow: { usual: number; from: number } | null = null, capped = false, stops = 0, returned = 0
  /** The pace of the screen, as far as it is known: fewer pixels did not make it any faster. */
  let beat = SIXTIETH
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
    get spared() { return spared },
    // More if there is room for them: whoever has a good card sees it from the first picture.
    measured: (cost) => change(pixels * Math.max(0.3, Math.min(2, cost > HEAVY ? HEAVY / cost : cost < ROOMY ? (ROOMY / Math.max(cost, 1)) ** 0.8 : 1))),
    frame(gap) {
      if (gap > AWAY) { gaps = []; skip = SETTLING; return false }
      if (skip > 0) { skip -= 1; return false }
      stops = gap > SIXTIETH * HITCH ? stops + 1 : 0
      if (stops && stops < IN_A_ROW) return false
      gaps.push(gap)
      if (gaps.length < WINDOW && (gaps.length < FEW || gap < SIXTIETH * 1.4)) return false
      const sorted = [...gaps].sort((a, b) => a - b), usual = Math.max(SIXTIETH, sorted[gaps.length >> 2]!), goal = Math.min(34, usual)
      const late = gaps.filter((one) => one > goal * 1.4).length, mean = gaps.reduce((sum, one) => sum + one, 0) / gaps.length
      if (gaps.length < WINDOW && late < PLENTY && goal < SIXTIETH * 1.8) return false
      beat = Math.min(beat, usual)
      const share = gaps.filter((one) => one > SIXTIETH * 1.4).length / gaps.length
      gaps = []
      // A screen that never goes faster than this is not a slow computer; one that always takes two of its turns is.
      const always = goal > SIXTIETH * 1.8, drags = !always && usual > beat * DRAGS
      if (!always) slow = null
      else if (capped) return false
      else {
        slow ??= { usual, from: pixels }
        if (pixels <= least * 1.03) {
          if (spared < HEAVIEST) { spared += 1; skip = SETTLING; return false }
          // With the least it goes just as slow: it is the screen, as a telephone that is saving its battery. They are given back for good.
          capped = usual > slow.usual * 0.85
          if (capped) spared = 0
          return capped && change(slow.from)
        }
      }
      if (tried && !always && (late > FORGIVEN ? share > tried.share * 0.65 && usual > tried.usual * 0.85 : drags && usual > tried.usual * SAME)) {
        // It costs the same with fewer pixels: they are given back.
        const { from } = tried
        tried = null
        if (late <= FORGIVEN) { beat = usual; return change(from) }
        // Once may be another program's doing. Twice, and it is the city itself that weighs.
        returned += 1
        if (returned > 1) { returned = 0; spared = Math.min(HEAVIEST, spared + 1) }
        peace = PEACE
        return change(from)
      }
      tried = null
      peace -= 1
      if (always || ((late > FORGIVEN || drags) && peace < 0)) {
        // Nothing left to take from the picture: it is taken from the city.
        if (pixels <= least * 1.03) { spared = Math.min(HEAVIEST, spared + 1); return false }
        tried = { share, usual, from: pixels }
        // What it could not do now it may do later, but it is not asked again soon.
        ceiling = pixels * 0.95
        wait = Math.min(PATIENCE * 8, wait * 2)
        return change(pixels * Math.max(0.55, Math.min(0.85, SIXTIETH / Math.max(mean, goal))))
      }
      clean = late || mean > beat * EVEN ? 0 : clean + 1
      if (clean < wait || pixels >= most) return false
      if (pixels * 1.15 >= ceiling) ceiling = Math.min(most, ceiling * 1.15)
      return change(Math.min(ceiling, pixels * 1.2))
    },
  }
}
