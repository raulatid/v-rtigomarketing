/**
 * Work that stops for breath. A piece of the city that takes a fifth of a second to build is a fifth of a second with the
 * picture still: it is written as a generator that yields wherever it can be left, and gets a few milliseconds of each picture.
 */
export type Turns<T> = Generator<undefined, T>
export type Made<Build extends (...given: never[]) => unknown> = ReturnType<Build> extends Generator<unknown, infer T> ? T : ReturnType<Build>

/** Milliseconds of each picture: with what the picture itself takes, it still comes in time. */
const TURN = 4
/** And while the city loads: there is no picture yet, for the lights have a thread of their own. Shorter ones put it off for those who come back. */
export const LOADING = 12

/** All of it at once, for whoever has nobody waiting. */
export function atOnce<T>(work: Turns<T>): T {
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}

const goesByTurns = <T>(one: T | Turns<T>): one is Turns<T> => typeof (one as Turns<T> | null)?.next === 'function'

/** `rest`: until the next picture. What is not built by turns is given back as it is. */
export async function byTurns<T>(work: T | Turns<T>, rest: () => Promise<unknown>, turn = TURN): Promise<T> {
  if (!goesByTurns(work)) return work
  for (;;) {
    const since = performance.now()
    do {
      const step = work.next()
      if (step.done) return step.value
    } while (performance.now() - since < turn)
    await rest()
  }
}
