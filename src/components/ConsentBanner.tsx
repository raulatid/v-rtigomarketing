import { prefersReducedMotion } from '../platform/motionPreference'
import { useCallback, useEffect, useRef, useState } from 'react'
import { readConsent, subscribeConsent, writeConsent, type ConsentRecord } from '../app/consent'
import type { LegalDocId } from '../content/site'
import { COOKIE_COPY as copy } from '../content/site'
import type { Stage } from './consent/stage'
import './consentBanner.css'

/**
 * The cookie notice, asked once: a mantecado in its tissue, printed inside with the question.
 *
 * ── What it asks, and what it does not ──
 *
 * Accept / reject applies to optional experience preferences and analytics.
 * Configure opens independent category switches and the collapsed legal policy.
 * Analytics is gated on loading and withdrawal by `src/app/consent.ts`. The two
 * buttons are the same button twice, and each answer has its own ending of the
 * same length: rejecting has to be as easy, and as good, as accepting.
 *
 * ── Two halves ──
 *
 * Here are the words, the buttons and the choice: a plain region that works
 * with nothing else. The paper and the sweet are drawn under it on a canvas
 * (`consent/`), fetched only once there is something to ask and the page is
 * there to be seen. Without them (no worker, a failed download) the region
 * stands on a paper of its own from the stylesheet.
 *
 * ── Two copies, one signal ──
 *
 * One inside `.app__scene` and another inside `.blog-root`, each under its own
 * LegalPanel. Both subscribe to the same module-level record, so a choice made
 * in either unmounts both. The CSS is imported HERE because the blog never
 * loads styles.css.
 *
 * ── Non-modal ──
 *
 * A region, not a dialog: no scrim, no focus trap, and it never takes focus on
 * arrival. Around the paper the page is as it was: it can be dragged and pressed.
 *
 * ── After the choice ──
 *
 * The region goes at once and the drawing finishes by itself, on its way to the
 * corner. What it leaves there reopens preferences and the policy: it is the
 * only way to them once a visitor has answered.
 */

interface Props {
  onOpenLegal: (doc: LegalDocId) => void
  /** Prefix for the title id; the blog's copy passes its own. */
  idPrefix?: string
}

/** `waiting` for the page, `opening` the paper, `open` to be read (or `plain`, without the drawing), `going` to the corner, `kept` there. */
type Scene = 'waiting' | 'opening' | 'open' | 'plain' | 'going' | 'kept'

const LEAVE_MS = 360
const REDUCED_MS = 60
/** How often it looks whether the page is there, and how long it lets it be seen first. */
const LOOK_MS = 200, BREATH_MS = 700
/** With a finger, and so most likely on a telephone, the page is let settle for longer. */
const FINGER_BREATH_MS = 1500
/** Past this the notice does not wait for its drawing, and past this its corner does not either. */
const PATIENCE_MS = 4000, LOST_MS = 3000

/** Visible, and with its city, if it has one, already showing (or given up on). */
function pageIsThere(here: HTMLElement): boolean {
  if (document.hidden || getComputedStyle(here).visibility === 'hidden') return false
  const city = here.closest('.app__scene')?.querySelector<HTMLElement>('.home-city')
  return !city || city.dataset.ready === 'true' || !city.querySelector('[role="progressbar"]')
}

/**
 * Whether the paper comes open: drawn once and moved by the browser, instead of being unwrapped before one's eyes. A telephone draws
 * each picture of that point by point with the same hands it needs for the city, that has just opened.
 */
const comesOpen = (): boolean => window.matchMedia('(pointer: coarse)').matches
const canDraw = (): boolean => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype

export function ConsentBanner({ onOpenLegal, idPrefix = 'consent' }: Props) {
  const [record, setRecord] = useState<ConsentRecord | null>(readConsent)
  const [state, setState] = useState<'open' | 'leaving'>('open')
  const [done, setDone] = useState(false)
  const [scene, setScene] = useState<Scene>(() => (readConsent() ? 'kept' : 'waiting'))
  const [whole] = useState(comesOpen)
  const timerRef = useRef<number | undefined>(undefined)
  const rootRef = useRef<HTMLDivElement>(null)
  const bannerRef = useRef<HTMLElement>(null)
  const plateRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLButtonElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const cornerRef = useRef<HTMLElement>(null)
  const stageRef = useRef<Stage | null>(null)
  /** The choice was made from the keyboard's place in the banner. */
  const focusInfoRef = useRef(false)
  const choosingRef = useRef(false)

  useEffect(() => subscribeConsent((next) => {
    setRecord(next)
    if (next === null) { choosingRef.current = false; setState('open'); setDone(false); setScene('waiting') }
    // Answered somewhere else: nothing to act out here.
    else if (!choosingRef.current) setScene('kept')
  }), [])
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const asking = record === null
  useEffect(() => {
    const root = rootRef.current, host = hostRef.current, corner = cornerRef.current, plate = plateRef.current
    if (!asking || !root || !host || !corner || !plate) return
    let gone = false, breath = 0, patience = 0
    const drop = (): void => { stageRef.current?.close(); stageRef.current = null }
    const plain = (): void => { drop(); if (!gone) setScene((now) => (now === 'going' ? 'kept' : now === 'kept' ? now : 'plain')) }
    const begin = async (): Promise<void> => {
      if (!canDraw()) return plain()
      setScene('opening')
      patience = window.setTimeout(plain, PATIENCE_MS)
      try {
        const { openStage } = await import('./consent/stage')
        const stage = await openStage(host, corner, plate, !whole && !prefersReducedMotion(), whole, {
          onWord: (word) => {
            if (word === 'failed') plain()
            else if (word === 'ready') window.clearTimeout(patience)
            else if (word === 'read') setScene((now) => (now === 'opening' ? 'open' : now))
            else if (word === 'gone') { drop(); setScene('kept') }
          },
        })
        if (gone && !choosingRef.current) stage.close()
        else stageRef.current = stage
      } catch (error) {
        console.warn('[consent] the paper did not load', error)
        plain()
      }
    }
    const look = window.setInterval(() => {
      if (!pageIsThere(root)) return
      window.clearInterval(look)
      breath = window.setTimeout(() => void begin(), whole ? FINGER_BREATH_MS : BREATH_MS)
    }, LOOK_MS)
    return () => {
      gone = true
      window.clearInterval(look)
      window.clearTimeout(breath)
      window.clearTimeout(patience)
      // Its own choice is still being acted out; whoever ends it is the drawing itself.
      if (!choosingRef.current) drop()
    }
  }, [asking, whole])
  useEffect(() => () => { stageRef.current?.close(); stageRef.current = null }, [])

  // The button that made the choice unmounts with the banner, and the focus
  // used to drop to <body> (F13 of the 2026-11-18 accessibility audit). It goes
  // to the button that takes the banner's place, the way the cookie panel hands
  // it back on closing (LegalPanel), unless it has gone somewhere else meanwhile.
  useEffect(() => {
    if (!done || !focusInfoRef.current) return
    focusInfoRef.current = false
    const active = document.activeElement
    if (active && active !== document.body) return
    infoRef.current?.focus()
  }, [done])

  const choose = useCallback((analytics: boolean) => {
    const reduced = prefersReducedMotion(), stage = stageRef.current
    focusInfoRef.current = bannerRef.current?.contains(document.activeElement) === true
    choosingRef.current = true
    writeConsent({ analytics, preferences: analytics })
    setState('leaving')
    if (stage && !reduced) { setScene('going'); stage.play(analytics ? 'accept' : 'refuse') }
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      setDone(true)
      const settle = (): void => { stageRef.current?.close(); stageRef.current = null; setScene('kept') }
      if (reduced || !stage) settle()
      else timerRef.current = window.setTimeout(settle, LOST_MS)
    }, reduced ? REDUCED_MS : LEAVE_MS)
  }, [])

  const titleId = `${idPrefix}-title`
  // A stored choice — from before this visit, or made just now by the other
  // copy — means there is nothing to ask, only the policy to keep in reach.
  // This copy's own choice goes through 'leaving' first so the exit plays.
  const answered = record !== null && (done || state === 'open')

  return (
    <div ref={rootRef} className="consent" data-scene={scene} data-whole={whole || undefined}>
      <div ref={hostRef} className="consent-stage" aria-hidden="true"><i ref={cornerRef} /></div>
      {answered ? (
        <button
          ref={infoRef}
          type="button"
          className="consent-info"
          data-kept={record.analytics || record.preferences ? 'bitten' : 'wrapped'}
          aria-label={copy.title}
          onClick={() => onOpenLegal('cookies')}
        />
      ) : (
        <section
          ref={bannerRef}
          className="consent-banner"
          role="region"
          aria-labelledby={titleId}
          data-state={state}
          onFocus={() => { if (scene === 'opening') stageRef.current?.skip() }}
        >
          <div ref={plateRef} className="consent-banner__plate">
            <div className="consent-banner__sweet" aria-hidden="true" onPointerDown={() => stageRef.current?.play('touch')} />
            <p className="consent-banner__label" id={titleId}>
              {copy.bannerTitle}
            </p>
            <p className="consent-banner__caption">
              {copy.bannerBody}
            </p>
            <div className="consent-banner__actions">
              <button type="button" className="consent-banner__button" onClick={() => choose(false)}>
                {copy.rejectAll}
              </button>
              <button type="button" className="consent-banner__button" onClick={() => choose(true)}>
                {copy.acceptAll}
              </button>
              <button type="button" className="consent-banner__link" onClick={() => onOpenLegal('cookies')}>
                {copy.configure}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
