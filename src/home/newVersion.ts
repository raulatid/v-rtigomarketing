/**
 * Publishing takes away the pieces of the version before it. Whoever had the page open and goes into a building, or opens
 * an article, asks for one that is no longer there: the page is loaded again, once, and goes back to where they were.
 */
import { SECTIONS } from '../components/SiteNav'

const KEY = 'vertigo:reloaded'
const FIELDS = 'input:not([type="checkbox"], [type="radio"], [type="hidden"]), textarea'

let leaving = false
/** The page is on its way out: whatever fails meanwhile needs no answer. */
export const isLeaving = (): boolean => leaving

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

export function followVersions(reload = (): void => location.reload()): () => void {
  let written = false
  const onInput = ({ target }: Event): void => {
    const form = target instanceof Element ? target.closest('form') : null
    if (form) written = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(FIELDS)].some(({ value }) => value.trim() !== '')
  }
  const onMissing = (event: Event): void => {
    // A letter half written is worth more than whatever was going to open.
    if (leaving || written) return
    // Its name changes with every version: Safari does not say which piece it was.
    const version = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? location.pathname
    if (!firstTime(version, String((event as Event & { payload?: Error }).payload?.message))) return
    leaving = true
    markPlace()
    reload()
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
    leaving = false
  }
}
