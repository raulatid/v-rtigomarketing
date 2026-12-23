/**
 * Publishing takes away the pieces of the version before it. Whoever had the page open and goes into a building, or opens
 * an article, asks for one that is no longer there: the page is loaded again, once, and goes back to where they were.
 */
import { SECTIONS } from '../components/SiteNav'

const KEY = 'vertigo:reloaded'
/** The page is waiting for what it asked for: a building on the way in, the blog, or the city itself. */
const AWAITED = '.home-visit[data-away="true"], .app__scene[data-hidden="true"], .home-city[data-ready="false"]'
const FIELDS = 'input:not([type="checkbox"], [type="radio"], [type="hidden"]), textarea'

let leaving = false, written = false, missing: string | null = null, reload = (): void => location.reload()

/** Notes which version could not go on. False if this one had already been loaded again, or if it cannot be noted: better a piece missing than a page that never stops loading. */
function firstTime(version: string, what: string): boolean {
  try {
    if (sessionStorage.getItem(KEY)?.split('\n')[0] === version) return false
    sessionStorage.setItem(KEY, `${version}\n${what}`)
    return true
  } catch { return false }
}

/** So that the page opens again in the building they were going into. An article has its own address. */
function markPlace(): void {
  if (document.querySelector<HTMLElement>('.app__scene')?.dataset.hidden === 'true') return
  const shown = document.querySelector<HTMLElement>('.home-visit')?.dataset.show, section = SECTIONS.find(({ id }) => id === shown)
  if (section) history.replaceState(history.state, '', `#${section.href.split('#')[1] ?? section.id}`)
}

/** Loads the page again if a piece is missing and that can help. False if it stays as it is. */
export function startAgain(): boolean {
  if (leaving) return true
  // A letter half written is worth more than whatever was going to open, and without a network there is no page to come back to.
  if (missing === null || written || !navigator.onLine) return false
  // Its name changes with every version: Safari does not say which piece it was.
  const version = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? location.pathname
  if (!firstTime(version, missing)) return false
  leaving = true
  markPlace()
  reload()
  return true
}

export function followVersions(load = reload): () => void {
  reload = load
  const onInput = ({ target }: Event): void => {
    const form = target instanceof Element ? target.closest('form') : null
    if (form) written = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(FIELDS)].some(({ value }) => value.trim() !== '')
  }
  const onMissing = (event: Event): void => {
    missing = String((event as Event & { payload?: Error }).payload?.message)
    // The city also fetches on its own, for later. Nobody is waiting for that: the page does not start again under their hands.
    if (document.querySelector(AWAITED)) startAgain()
  }
  // Back out of the browser's own memory, the page is staying after all.
  const onShow = (): void => { leaving = false }
  document.addEventListener('input', onInput)
  window.addEventListener('vite:preloadError', onMissing)
  window.addEventListener('pageshow', onShow)
  return () => {
    document.removeEventListener('input', onInput)
    window.removeEventListener('vite:preloadError', onMissing)
    window.removeEventListener('pageshow', onShow)
    leaving = written = false
    missing = null
  }
}
