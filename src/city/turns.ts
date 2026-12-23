/**
 * Work that stops for breath. A piece of the city that takes a fifth of a second to build is a fifth of a second with the
 * picture still: it is written as a generator that yields wherever it can be left, and gets a few milliseconds of each picture.
 */
export type Turns<T> = Generator<undefined, T>
export type Made<Build extends (...given: never[]) => unknown> = ReturnType<Build> extends Generator<unknown, infer T> ? T : ReturnType<Build>

/** Milliseconds of each picture: with what the picture itself takes, it still comes in time. */
const TURN = 4

const goesByTurns = <T>(one: T | Turns<T>): one is Turns<T> => typeof (one as Turns<T> | null)?.next === 'function'

/** `rest`: until the next picture. What is not built by turns is given back as it is. */
export async function byTurns<T>(work: T | Turns<T>, rest: () => Promise<unknown>): Promise<T> {
  if (!goesByTurns(work)) return work
  for (;;) {
    const since = performance.now()
    do {
      const step = work.next()
      if (step.done) return step.value
    } while (performance.now() - since < TURN)
    await rest()
  }
}
