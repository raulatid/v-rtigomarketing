/**
 * When to build the city again. A graphics card lets go of it when it runs short of memory, which on a telephone is any
 * day: the painted city shows meanwhile, everything in the header still works, and after a while the page tries again.
 */

/** Milliseconds before each go: a card that lets go comes back at once, or when the browser forgives the page, which takes it two minutes. */
const WAITS = [1500, 20_000, 130_000] as const
/** A city that has stood for this long was not too much for the card: whatever took it down, it has all its goes again. */
const STOOD = 30_000

export interface Again {
  /** The city is up. */
  stands(): void
  /** It has come down, or it did not get up: `build` is called when it is time, if there are goes left. */
  fell(build: () => void): void
  /** Nobody waits for it any more. */
  stop(): void
}

export function createAgain(page: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>, clock = (): number => performance.now()): Again {
  let goes = 0, since: number | null = null, timer: ReturnType<typeof setTimeout> | undefined, seen: (() => void) | null = null
  const stop = (): void => {
    clearTimeout(timer)
    if (seen) page.removeEventListener('visibilitychange', seen)
    seen = null
  }
  return {
    stop,
    stands() { since = clock() },
    fell(build) {
      stop()
      if (since !== null && clock() - since > STOOD) goes = 0
      since = null
      const wait = WAITS[goes]
      if (wait === undefined) return
      goes += 1
      timer = setTimeout(() => {
        // A telephone takes the card from whoever is not in front, and would take this one too.
        if (!page.hidden) { build(); return }
        seen = () => { if (!page.hidden) { stop(); build() } }
        page.addEventListener('visibilitychange', seen)
      }, wait)
    },
  }
}
