/**
 * What the card meets on the way to a building. `evenly`, on a computer: a few shaders are written and those are met, one new thing at a
 * time and never in two pictures running, and in the last metres nothing. Not on a telephone: with all of them written one behind another,
 * and met when the flight lets them, whoever goes in is in the house sooner, and its pictures do not come any later for it.
 */
interface Road {
  evenly: boolean
  /** Until nothing is being written. */
  clear(): Promise<void>
  /** Until something may be drawn for the first time, and how many pieces of it. `evenly`: none in the last metres. */
  covered(evenly: boolean): Promise<number>
  /** How many shaders to ask for at once. */
  together(): number
  /** Until the next picture. */
  frame(): Promise<void>
}

export function createPace({ evenly, clear, covered, together, frame }: Road) {
  /** The last picture drew something new, and there was somebody in the air to feel it: the next one does not. */
  let jolted = false
  /** Until something new may be drawn. `now`: only if there is some of the flight left for it, or false. Without it, the gate is waited for. */
  const turn = async (now = false): Promise<boolean> => {
    for (;;) {
      if (jolted) { jolted = false; await frame() }
      if (evenly) await clear()
      const many = await covered(evenly)
      if (many) { jolted = evenly && many === 1; return true }
      if (now) return false
      await frame()
    }
  }
  return {
    evenly,
    turn,
    /** The same for a painted sheet, which otherwise goes to the card as soon as it is there. */
    sheet: async (now = false): Promise<boolean> => !evenly || turn(now),
    /** How many are written before they are met. */
    few: (): number => (evenly ? together() : Infinity),
    /** It was nothing new to the card after all: nobody felt it. */
    known(): void { jolted = false },
  }
}
