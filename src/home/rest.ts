/**
 * When to give the city back. It takes a gigabyte, and a tab left behind another keeps every byte of it: on a computer with
 * eight, two or three of those and everything stutters, the page in front included. Whoever comes back finds the painted
 * city, and a few seconds later the other one.
 */

/** Milliseconds with nobody looking: less than that is somebody who went to answer a message. */
export const REST = 300_000

/** Calls `rest` once, when the page has been hidden for long enough. Returns how to stop waiting for it. */
export function watchRest(page: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>, rest: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const decide = (): void => {
    clearTimeout(timer)
    // A telephone stops the clocks of a hidden page, and lets them go on when it is seen again.
    if (page.hidden) timer = setTimeout(() => { if (page.hidden) { stop(); rest() } }, REST)
  }
  const stop = (): void => {
    clearTimeout(timer)
    page.removeEventListener('visibilitychange', decide)
  }
  page.addEventListener('visibilitychange', decide)
  decide()
  return stop
}
