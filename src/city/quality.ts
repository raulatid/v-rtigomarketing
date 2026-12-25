/**
 * How many pixels the city is drawn with, so that it always flows: a sixtieth of a second per picture, or what the
 * screen needs if it is slower. One late picture in ten is already a stumble, and an average hides it: they are counted.
 *
 * What it takes away is always on trial: if it was no use it is given back, and when the bad moment is over it all returns.
 * And it takes in this order: pixels, as long as nobody sees it; then things, some snow, some people; and only the computer that
 * still goes at jolts ends up with a picture that is seen to be soft.
 */
const SIXTIETH = 1000 / 60
/** Pictures looked at before deciding: a second and a half. With this many late, a few are enough. */
const WINDOW = 90, FEW = 24, PLENTY = 5
/** Late pictures in a row of windows, each counting half of the next, that are not chance any more. */
const STRAIN = 6
/**
 * Quiet windows before asking for more: six seconds at first, and twice as many each time that it was too much. Whoever is well under
 * what they have already had is only going through a bad moment, and is asked again every quarter of a minute; the rest, every half.
 */
const PATIENCE = 4, LONGEST = 20, SOON = 10
/** Windows that a change is on trial for: one good moment proves nothing. And how many more of the pictures may come late with more. */
const PROOF = { more: 3, less: 2 } as const, WORSE = 0.05
/** Of the best it has had, what is well under. And how that is forgotten, a little each time that it was too much. */
const UNDER = 0.85, FADES = 0.97
/** After a change the graphics card needs a moment, and those pictures say nothing. */
const SETTLING = 8
/** Longer than this nobody was looking: another tab, a closed lid. */
const AWAY = 250
/** A single stop of this many turns is something else (a download, another program): fewer pixels would not have saved it. */
const HITCH = 4.5
/** But so many one after another are what this computer can do. */
const IN_A_ROW = 4
/** Windows left in peace once it is clear that what was taken was not to blame: about half a minute, and twice as long each time, up to four. */
const PEACE = 20, LONG_PEACE = 160
/**
 * Milliseconds of a picture when the curtain goes up. Over the first it would not flow and gets fewer pixels, under the second
 * there is room for more. In between nothing is touched: the card is still busy with what has just been sent, and always
 * says somewhat more than it will cost.
 */
const HEAVY = 14, ROOMY = 8
/** And only over this it begins with a picture that is seen to be soft. */
const HOPELESS = 32
/**
 * And between a sixtieth and half of it there is no late picture to count: a browser that does not wait for the screen's turn (Safari)
 * hands them all over at the pace of the card, forty-five a second, as even as if the screen went so. Over this many times the
 * screen's own pace it drags, and only under the second of them is there room for more. If with less it goes on at the third of what it
 * took, or over, that was the screen: one of fifty is asked only once.
 */
const DRAGS = 1.1, EVEN = 1.03, SAME = 0.96
/** What is late with less, of what was late before, for it to have been of any use. */
const USEFUL = 0.55
/** Pace, in milliseconds, from which going at jolts is worse than looking soft: forty-two a second. */
const JOLTS = 24
/** Pictures late with the least pixels before the city itself is made lighter, a step at a time. */
export const HEAVIEST = 2

export interface Quality {
  readonly pixels: number
  /** How much of the city has to be left out because with fewer pixels it would be seen: from 0 to `HEAVIEST`. */
  readonly spared: number
  /** The time between two pictures, in milliseconds. True when the size has to change. */
  frame(gap: number): boolean
  /** What one picture costs with the pixels it has now, before anybody sees it. True when the size has to change. */
  measured(cost: number): boolean
}

/** `start`: with how many it begins, until it is known what they cost. `soft`: under these it is seen, and other things are left out first, in as many steps as `things`. */
export function createQuality(most: number, least: number, start = most, soft = least, things = HEAVIEST): Quality {
  let pixels = start, spared = 0, skip = SETTLING, gaps: number[] = [], stops = 0
  let strain = 0, looked = 0, quiet = 0, wait = PATIENCE, peace = 0, vain = 0, ceiling = most, best = 0
  /** The last change, until it is known whether it was for the better, and what there was before it. */
  let trial: { more: boolean; pixels: number; spared: number; share: number; usual: number; seen: number; late: number } | null = null
  // Two turns of the screen for every picture: since when, with how many pixels, and whether they turned out to have nothing to do with it.
  let slow: { usual: number; from: number } | null = null, capped = false
  /** The pace of the screen, as far as it is known: fewer pixels did not make it any faster. */
  let beat = SIXTIETH
  const change = (to: number): boolean => {
    const next = Math.max(least, Math.min(most, to)), changed = Math.abs(next - pixels) > pixels * 0.03
    gaps = []
    quiet = strain = looked = 0
    skip = SETTLING
    if (changed) pixels = next
    return changed
  }
  const leave = (steps: number): false => { spared = steps; change(pixels); return false }
  const undo = (): boolean => {
    const { pixels: before, spared: left } = trial!
    trial = null
    spared = left
    return change(before)
  }
  /** `usual`: what a picture takes. */
  const lighten = (usual: number, mean: number): boolean => {
    const share = Math.max(0.55, Math.min(0.85, SIXTIETH / Math.max(mean, usual)))
    if (pixels > soft * 1.03) return change(Math.max(soft, pixels * share))
    if (spared < things) return leave(spared + 1)
    return usual > JOLTS && pixels > least * 1.03 && change(pixels * share)
  }
  const enrich = (): boolean => {
    if (pixels < ceiling * 0.97) return change(Math.min(ceiling, pixels * (wait > PATIENCE ? 1.12 : 1.25)))
    if (spared) return leave(spared - 1)
    // What it could not do then it may do now.
    ceiling = most
    return change(pixels * 1.12)
  }
  return {
    get pixels() { return pixels },
    get spared() { return spared },
    // More if there is room for them: whoever has a good card sees it from the first picture.
    measured: (cost) => change(Math.max(cost > HOPELESS ? least : soft, pixels * Math.max(0.3, Math.min(2, cost > HEAVY ? HEAVY / cost : cost < ROOMY ? (ROOMY / Math.max(cost, 1)) ** 0.8 : 1)))),
    frame(gap) {
      if (gap > AWAY) { gaps = []; skip = SETTLING; return false }
      if (skip > 0) { skip -= 1; return false }
      stops = gap > SIXTIETH * HITCH ? stops + 1 : 0
      if (stops && stops < IN_A_ROW) return false
      gaps.push(gap)
      if (gaps.length < WINDOW && (gaps.length < FEW || gap < SIXTIETH * 1.4)) return false
      const many = gaps.length, sorted = [...gaps].sort((a, b) => a - b), usual = Math.max(SIXTIETH, sorted[many >> 2]!), goal = Math.min(34, usual)
      const late = gaps.filter((one) => one > goal * 1.4).length, mean = gaps.reduce((sum, one) => sum + one, 0) / many
      if (many < WINDOW && late < PLENTY && goal < SIXTIETH * 1.8) return false
      const share = gaps.filter((one) => one > SIXTIETH * 1.4).length / many
      beat = Math.min(beat, usual)
      gaps = []
      // A screen that never goes faster than this is not a slow computer; one that always takes two of its turns is.
      const always = goal > SIXTIETH * 1.8, drags = !always && usual > beat * DRAGS
      strain = strain / 2 + (late * WINDOW) / many
      looked = looked / 2 + 1
      const usually = share > 0.3 ? share : strain / looked / WINDOW, heavy = always || drags || strain > STRAIN
      if (!always) slow = null
      else if (capped) return false
      else {
        slow ??= { usual, from: pixels }
        if (pixels <= least * 1.03 && spared === things) {
          // With the least it goes just as slow: it is the screen, as a telephone that is saving its battery. They are given back for good.
          capped = usual > slow.usual * 0.85
          if (capped) spared = 0
          trial = null
          return capped && change(slow.from)
        }
      }
      if (trial) {
        const { more, share: before, usual: took } = trial, windows = (trial.seen += 1), now = (trial.late += share) / windows
        if (more) {
          if (always || usual > beat * EVEN || now > before + WORSE) {
            // Too much. It is asked again, but later.
            if (pixels > trial.pixels) ceiling = Math.sqrt(pixels * trial.pixels)
            best *= FADES
            wait = Math.min(LONGEST, wait * 2)
            return undo()
          }
          if (windows < PROOF.more) return false
          if (pixels < best * UNDER) wait = PATIENCE
          best = Math.max(best, pixels)
        } else if (drags) {
          // It costs the same with fewer pixels: they are given back. What goes about may be worth very little, and it all adds up.
          if (pixels < trial.pixels && usual > took * SAME) { beat = usual; return undo() }
        } else if (!always && usual > took * 0.85) {
          if (windows < PROOF.less) return false
          if (now > before * USEFUL) { vain += 1; peace = Math.min(LONG_PEACE, PEACE * 2 ** (vain - 1)); return undo() }
          vain = 0
        }
      }
      trial = null
      peace -= 1
      // Late for reasons of its own, that is no reason not to have what one had.
      if (heavy && (always || drags || peace < 0)) {
        quiet = 0
        const before = { more: false, pixels, spared, share: usually, usual, seen: 0, late: 0 }
        // What it cannot do now it may do later.
        ceiling = most
        wait = Math.min(LONGEST, wait * 2)
        // Nothing gained with the pixels, more than once: it may be the city itself that weighs.
        const changed = vain % 3 === 2 && spared < things ? leave(spared + 1) : lighten(usual, mean)
        trial = pixels !== before.pixels || spared !== before.spared ? before : null
        return changed
      }
      if (usual > beat * EVEN) return false
      quiet += 1
      if (quiet === PATIENCE) best = Math.max(best, pixels)
      if (quiet < (pixels < best * UNDER || spared ? Math.min(SOON, wait) : wait) || (pixels >= most && !spared)) return false
      const before = { more: true, pixels, spared, share: usually, usual, seen: 0, late: 0 }, changed = enrich()
      trial = pixels !== before.pixels || spared !== before.spared ? before : null
      return changed
    },
  }
}
