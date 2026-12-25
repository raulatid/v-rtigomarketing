/**
 * What the page and the stage of the Romea tell each other during a show: the
 * words are the page's (they are HTML, read and pressed like any other) and
 * everything else is the stage's. No three.js here: the page loads this at once.
 */
import type { Service } from '../../content/types'

export interface Win {
  name: string
  /** As it is chosen by, when the whole of it is too long for a telephone. */
  short?: string
  /** What stands on the boards in letters a metre and a half high. `STARS` is five of them. */
  figure: string
  /** What the figure counts. Empty when the line already says it. */
  label: string
  line: string
  logo: { src: string; width: number; height: number } | null
  /** The line is somebody's own words. */
  said?: boolean
}
export type SetName = 'answer' | 'results' | 'page' | 'plain'
/** A service with its part written: which set it plays on, what it says and who it worked for. */
export interface Act extends Service {
  set: SetName
  /** What is offered, in the largest letters: its name and nothing else. */
  headline: string
  /** Why anybody would want it, in one sentence. */
  claim: string | null
  lead: string
  /** What goes with the object on the stage, and is read next to it. */
  proof: string | null
  wins: readonly Win[]
}
export const STARS = '★★★★★'

/** Seconds from one act to the next: the light goes, the set changes, the light comes back. */
export const CHANGE = 1.1

export interface Cue {
  /** Whoever came in is in their place and the act is lit: the words may be read. */
  on: boolean
  /** Which of the act's wins stands on the boards. */
  win: number
  /** Whoever watches has turned round to look at the hall. */
  aside: boolean
}
let now: Cue = { on: false, win: 0, aside: false }
const ears = new Set<() => void>()
export const readCue = (): Cue => now
export function cue(change: Partial<Cue>): void {
  const next = { ...now, ...change }
  if (next.on === now.on && next.win === now.win && next.aside === now.aside) return
  now = next
  for (const ear of ears) ear()
}
export function onCue(ear: () => void): () => void {
  ears.add(ear)
  return () => { ears.delete(ear) }
}
