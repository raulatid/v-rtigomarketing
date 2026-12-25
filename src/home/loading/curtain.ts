/**
 * What the home shows until the city is there: a river of light comes down from the moon and Murcia comes out of the
 * dark in it, as far as the city has loaded (`lightsWorker.ts`). It ends on the city's own first frame. Lives outside
 * React: the load reports to it many times a second and nothing on the page has to know.
 */
import { prefersReducedMotion } from '../../platform/motionPreference'
import { drawFigure, FACE, WEIGHT } from './figure'
import type { Order, Word } from './lightsWorker'
import { plate, SHAPES } from './plates'
import { advance, newRise, report } from './rise'

export interface Curtain {
  progress(share: number): void
  /** Every light on, in under a second; then the city may be shown over it. With `stay`, there will be no city: it rests on the lit picture. */
  lift(stay?: boolean): Promise<void>
  dispose(): void
}

/** The plates have no more to show than this. */
const PIXELS = { large: 1_900_000, small: 1_200_000 } as const
/** Milliseconds: the longest the page waits for the last light, when the words go, and how long the city takes to cover the picture. */
const AT_MOST = 1150, WORDS = 520, COVERED = 500

/** `host` holds the lit picture, over it the dark one (`home-city__dusk`), and how much has loaded (`home-wait`), which says `shown` already, in hundredths. */
export function openCurtain(host: HTMLElement, shown = 0): Curtain {
  const wait = host.querySelector<HTMLElement>('.home-wait'), words = wait?.querySelector('p'), number = words?.querySelector('b')
  const said = host.parentElement?.querySelector('[role=progressbar]'), dark = host.querySelector<HTMLElement>('.home-city__dusk')
  let told = -1
  const count = (hundredths: number): void => {
    if (hundredths <= told) return
    if (number) number.textContent = String(hundredths)
    // Read aloud by tens: one by one it would talk over everything else.
    if (Math.floor(hundredths / 10) > Math.floor(told / 10)) said?.setAttribute('aria-valuenow', String(Math.floor(hundredths / 10) * 10))
    told = hundredths
  }
  if (wait) { delete wait.dataset.done; delete wait.dataset.drawn }
  count(shown)
  const light = (): void => { host.dataset.lit = ''; if (dark) dark.style.opacity = '' }
  let worker: Worker | null = null, canvas: HTMLCanvasElement | null = null, kept: HTMLCanvasElement | null = null, observer: ResizeObserver | null = null
  let settle: (() => void) | null = null, waiting: Promise<void> | null = null, over = false, staying = false, counting = 0
  const tell = (order: Order, transfer: Transferable[] = []): void => worker?.postMessage(order, transfer)

  // --- By itself, without the drawing ----------------------------------------------------------
  const rise = newRise()
  let real = 0, plainly = false
  /** The number counts on the page, and the lit picture comes up through the dark one as much as it says. */
  const plain = (fades: boolean): void => {
    plainly = true
    rise.shown = Math.max(0, told) / 100
    report(rise, real)
    let before = performance.now()
    const step = (now: number): void => {
      if (over) return
      count(Math.floor(advance(rise, Math.min(0.1, (now - before) / 1000)) * 100 + 1e-6))
      before = now
      if (fades && dark && !('lit' in host.dataset)) dark.style.opacity = String(1 - rise.shown * 0.85)
      counting = requestAnimationFrame(step)
    }
    counting = requestAnimationFrame(step)
  }
  const letGo = (): void => {
    observer?.disconnect()
    tell({ type: 'close' })
    canvas?.remove()
    worker = observer = canvas = null
    if (wait) delete wait.dataset.drawn
  }
  const failed = (): void => { if (over || !worker) return; letGo(); if (settle) settle(); else plain(true) }
  const dispose = (): void => {
    // Once only: by the second time the words may be somebody else's.
    if (over) return
    over = true
    cancelAnimationFrame(counting)
    letGo()
    kept?.remove()
    // Removed is not let go of: whoever holds the curtain would hold a whole window of pixels.
    if (kept) kept.width = kept.height = 0
    settle?.()
  }

  // --- Drawn ------------------------------------------------------------------------------------
  const answer = (word: Word): void => {
    if (typeof word === 'number') { if (!staying) count(word) }
    else if (word.type === 'failed') failed()
    // The drawing has the number now: one of the two is enough, a frame later so that none is not.
    else if (word.type === 'drawn') requestAnimationFrame(() => requestAnimationFrame(() => { if (wait && worker) wait.dataset.drawn = '' }))
    else {
      if (word.picture) {
        kept = document.createElement('canvas')
        kept.getContext('bitmaprenderer')?.transferFromImageBitmap(word.picture)
        canvas?.after(kept)
      }
      observer?.disconnect()
      canvas?.remove()
      worker = observer = canvas = null
      settle?.()
    }
  }
  const drawn = (): void => {
    const small = Math.min(screen.width, screen.height) < 700, shape = matchMedia(SHAPES.wide.media).matches ? 'wide' : 'tall'
    canvas = document.createElement('canvas')
    host.append(canvas)
    worker = new Worker(new URL('./lightsWorker.ts', import.meta.url), { type: 'module' })
    worker.onerror = failed
    worker.onmessage = ({ data }: MessageEvent<Word>) => answer(data)
    const offscreen = canvas.transferControlToOffscreen()
    let measured = ''
    const measure = async (): Promise<void> => {
      const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight)
      if (!words || measured === `${width} ${height}`) return
      measured = `${width} ${height}`
      const ratio = Math.min(devicePixelRatio, Math.sqrt(PIXELS[small ? 'small' : 'large'] / (width * height)))
      tell({ type: 'size', width: Math.round(width * ratio), height: Math.round(height * ratio), ratio })
      const box = words.getBoundingClientRect(), own = host.getBoundingClientRect(), size = parseFloat(getComputedStyle(words).fontSize)
      await document.fonts?.load(`${WEIGHT} ${size}px ${FACE}`, '0123456789 %').catch(() => undefined)
      const figure = await drawFigure({ x: box.left - own.left + box.width / 2, middle: box.top - own.top + box.height / 2, size }, ratio)
      tell({ type: 'figure', figure }, [figure.sheet])
    }
    tell({ type: 'open', canvas: offscreen, shape, clock: performance.timeOrigin, small, shown: shown / 100 }, [offscreen])
    // Not left to the observer: it says nothing until the page is painted.
    measure().catch(failed)
    observer = new ResizeObserver(() => { measure().catch(failed) })
    observer.observe(host)
  }

  // The town is not put out twice: a page that lost its city and tries again has the lit picture already.
  if (prefersReducedMotion() || 'lit' in host.dataset) { light(); plain(false) }
  else if (typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype) drawn()
  else {
    // Not before there is a lit picture to show.
    const lit = new Image()
    lit.src = plate('poster', matchMedia(SHAPES.wide.media).matches ? 'wide' : 'tall')
    lit.decode().catch(() => undefined).then(() => { if (!over) plain(true) }, () => undefined)
  }

  return {
    progress(share) {
      real = Math.max(real, share)
      if (plainly) report(rise, share)
      else tell({ type: 'share', share })
    },
    lift(stay = false) {
      return (waiting ??= new Promise<void>((resolve) => {
        // Nothing has loaded in full if there is to be no city.
        staying = stay
        const late = setTimeout(() => settle?.(), worker ? AT_MOST : 0), quiet = setTimeout(() => { if (wait) wait.dataset.done = '' }, worker ? WORDS : 0)
        settle = () => {
          settle = null
          clearTimeout(late)
          clearTimeout(quiet)
          cancelAnimationFrame(counting)
          light()
          if (!stay) count(100)
          if (wait) wait.dataset.done = ''
          if (stay) for (const one of [canvas, kept]) if (one) one.style.opacity = '0'
          setTimeout(dispose, stay ? COVERED + 200 : COVERED)
          resolve()
        }
        // The last lights are for a city that comes: they would count up to a hundred.
        if (stay) settle()
        else tell({ type: 'lift' })
      }))
    },
    dispose,
  }
}
