import { useEffect, useRef, type RefObject } from 'react'
import type { Letter, Submission } from './letter'

const load = () => import('./letter')
/** jsdom draws nothing, and nothing of this is worth a polyfill. */
const draws = () => 'animate' in Element.prototype

/** The room and what happens to the letter, on the first sign that somebody wants to write one. */
export function preloadLetter(): void {
  if (!draws()) return
  load().then((letter) => letter.fetchPictures(), () => { /* The sheet is plain paper without it, and works the same. */ })
}

/**
 * The spectacle around a form: the window and the desk, the pen, and the
 * envelope a sent letter leaves in. All of it is drawn over what React keeps
 * (letter.ts); the form and its answer never wait for it, and it only ever
 * seals what the server has confirmed.
 */
export function useLetter(root: RefObject<HTMLElement | null>, sheet: RefObject<HTMLElement | null>, up: boolean, submission: Submission): void {
  const letter = useRef<Letter | null>(null)
  useEffect(() => {
    if (!up || !draws()) return
    let gone = false
    load().then(({ openLetter }) => {
      if (!gone && root.current && sheet.current) letter.current = openLetter(root.current, sheet.current)
    }, () => {})
    return () => { gone = true; letter.current?.close(); letter.current = null }
  }, [up, root, sheet])
  useEffect(() => { letter.current?.tell(submission) }, [submission])
}
