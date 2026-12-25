/**
 * The way through a door on a telephone. A shader is finished by the card the first time something is drawn with it, and the city
 * stands still meanwhile: so the flight there draws nothing new, and at its end the night of the doorway comes up to one's face,
 * goes on snowing for as long as it takes, and opens on the place. All of it is the page's own (`.home-crossing`, in `home.css`), and
 * only `transform` and `opacity`: Safari goes on moving those by itself with the thread and the card busy.
 */

/** Seconds for the doorway to fill the picture, and to be gone. As in `home.css`. */
export const SHUTS = 0.34, OPENS = 0.36
/** And for the picture that went on by itself to be again where it was. */
export const LETS_GO = 2.6
/** Pictures drawn of the new place before it is seen: the first carries its textures and the new size of the canvas. */
const AFTER = 2

export interface Crossing {
  /** Nothing of the city is seen any more: whatever stops it now, stops for nobody. */
  readonly shut: boolean
  /** It begins to close, going on the way one was going. */
  close(): void
  /** Once a picture. `ready`: there is somewhere to be. True from the moment it opens. */
  step(ready: boolean): boolean
  /** Away with it, wherever it was. */
  clear(): void
  /** For what has no doors and is only flown to: the picture goes on by itself, as slowly as one was going, while something may stop the city. */
  near(): void
  /** And lets go of it, little by little, once the flight goes on. */
  settle(): void
  dispose(): void
}

/**
 * `canvas[data-nearing]` comes closer by itself, slowly; `canvas[data-settling]` goes back to where it was from wherever it is, without
 * a jump; and with neither it is where it was at once, for when nobody sees it.
 */
export function createCrossing(canvas: HTMLElement, now: () => number = () => performance.now()): Crossing {
  const door = document.createElement('div')
  door.className = 'home-crossing'
  door.setAttribute('aria-hidden', 'true')
  // The doorway, and three flurries that come one after another.
  for (let i = 0; i < 4; i += 1) door.append(document.createElement('i'))
  canvas.after(door)
  let since = 0, drawn = 0, state: 'away' | 'closing' | 'opening' = 'away', timer = 0, settling = 0
  const still = (): void => { clearTimeout(settling); canvas.removeAttribute('data-nearing'); canvas.removeAttribute('data-settling') }
  const show = (next: typeof state): void => {
    state = next
    clearTimeout(timer)
    if (next === 'away') delete door.dataset.door
    else door.dataset.door = next
  }
  return {
    get shut() { return state === 'closing' && now() - since >= SHUTS * 1000 },
    close(): void {
      if (state === 'closing') return
      since = now()
      drawn = 0
      still()
      canvas.setAttribute('data-nearing', '')
      show('closing')
    },
    step(ready): boolean {
      if (state !== 'closing') return ready
      if (!ready || now() - since < SHUTS * 1000) return false
      drawn += 1
      if (drawn <= AFTER) return false
      still()
      show('opening')
      timer = window.setTimeout(() => show('away'), OPENS * 1000 + 80)
      return true
    },
    clear(): void {
      if (canvas.dataset.nearing !== 'far') still()
      if (state === 'closing') { show('opening'); timer = window.setTimeout(() => show('away'), OPENS * 1000 + 80) }
    },
    near(): void {
      if (canvas.dataset.nearing === 'far') return
      still()
      canvas.dataset.nearing = 'far'
    },
    settle(): void {
      if (canvas.dataset.nearing !== 'far') return
      still()
      canvas.dataset.settling = 'far'
      settling = window.setTimeout(still, LETS_GO * 1000 + 80)
    },
    dispose(): void { clearTimeout(timer); still(); door.remove() },
  }
}
