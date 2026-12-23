/**
 * What the home shows until the city is there: Murcia without power under the snow, and its lights coming on as the
 * city loads (`lightsWorker.ts`). It ends on the city's own first frame, already moving like it. Lives outside React:
 * the load reports to it many times a second and nothing on the page has to know.
 */
import { prefersReducedMotion } from '../../platform/motionPreference'
import type { Order, Word } from './lightsWorker'
import { plate, SHAPES } from './plates'

export interface Curtain {
  progress(share: number): void
  /** Every light on, in under a second; then the city may be shown over it. With `stay`, there will be no city: it rests on the lit picture. */
  lift(stay?: boolean): Promise<void>
  dispose(): void
}

/** The plates have no more to show than this. */
const PIXELS = { large: 2_400_000, small: 1_200_000 } as const
/** Milliseconds: the longest the page waits for the last light, and how long the city takes to cover the picture. */
const AT_MOST = 860, COVERED = 700

/** `host` holds the lit picture, over it the dark one (`home-city__dusk`), and how much has loaded (`home-wait`). */
export function openCurtain(host: HTMLElement): Curtain {
  const wait = host.querySelector<HTMLElement>('.home-wait'), number = wait?.querySelector('b'), said = host.parentElement?.querySelector('[role=progressbar]')
  const count = (hundredths: number): void => {
    if (number) number.textContent = String(hundredths)
    // Read aloud by tens: one by one it would talk over everything else.
    if (hundredths % 10 === 0) said?.setAttribute('aria-valuenow', String(hundredths))
  }
  delete wait?.dataset.done
  count(0)
  const light = (): void => { host.dataset.lit = '' }
  let worker: Worker | null = null, canvas: HTMLCanvasElement | null = null, bulbs: HTMLCanvasElement | null = null, observer: ResizeObserver | null = null
  let settle: (() => void) | null = null, waiting: Promise<void> | null = null
  const tell = (order: Order, transfer: Transferable[] = []): void => worker?.postMessage(order, transfer)
  const point = ({ clientX, clientY }: PointerEvent): void => {
    const box = host.getBoundingClientRect()
    tell({ type: 'hand', x: (clientX - box.left) / box.width, y: (clientY - box.top) / box.height })
  }

  const dispose = (): void => {
    removeEventListener('pointermove', point)
    observer?.disconnect()
    tell({ type: 'close' })
    worker = observer = null
    canvas?.remove()
    bulbs?.remove()
    canvas = bulbs = null
    settle?.()
  }
  /** Without the drawing, the lit picture comes up through the dark one (`home.css`). */
  const plain = (): void => { light(); dispose() }

  // The town is not put out twice: a page that lost its city and tries again has the lit picture already.
  if (prefersReducedMotion() || 'lit' in host.dataset) light()
  else if (typeof OffscreenCanvas === 'undefined' || !('transferControlToOffscreen' in HTMLCanvasElement.prototype)) {
    // Not before there is a lit picture to show.
    const lit = new Image()
    lit.src = plate('poster', matchMedia(SHAPES.wide.media).matches ? 'wide' : 'tall')
    lit.decode().then(light, light)
  } else {
    const small = Math.min(screen.width, screen.height) < 700
    canvas = document.createElement('canvas')
    host.append(canvas)
    bulbs = document.createElement('canvas')
    wait?.querySelector('div')?.append(bulbs)
    worker = new Worker(new URL('./lightsWorker.ts', import.meta.url), { type: 'module' })
    worker.onerror = plain
    worker.onmessage = ({ data }: MessageEvent<Word>) => { if (typeof data === 'number') count(data); else if (data === 'failed') plain(); else settle?.() }
    const offscreen = canvas.transferControlToOffscreen(), garland = bulbs.transferControlToOffscreen(), string = bulbs
    const measure = (): void => {
      const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight)
      const ratio = Math.min(devicePixelRatio, Math.sqrt(PIXELS[small ? 'small' : 'large'] / (width * height)))
      tell({ type: 'size', width: Math.round(width * ratio), height: Math.round(height * ratio), hung: { width: string.clientWidth, height: string.clientHeight, ratio: Math.min(3, devicePixelRatio) } })
    }
    measure()
    tell({ type: 'open', canvas: offscreen, garland, shape: matchMedia(SHAPES.wide.media).matches ? 'wide' : 'tall', clock: performance.timeOrigin, small }, [offscreen, garland])
    observer = new ResizeObserver(measure)
    observer.observe(host)
    addEventListener('pointermove', point, { passive: true })
  }

  return {
    // Without the worker the number goes by itself, and keeps the last of it until the city is there.
    progress: (share) => { if (worker) tell({ type: 'share', share }); else count(Math.floor(share * 96)) },
    lift(stay = false) {
      return (waiting ??= new Promise<void>((resolve) => {
        const late = setTimeout(() => settle?.(), worker ? AT_MOST : 0)
        settle = () => {
          settle = null
          clearTimeout(late)
          light()
          if (!stay) count(100)
          if (wait) wait.dataset.done = ''
          if (stay && canvas) canvas.style.opacity = '0'
          setTimeout(dispose, COVERED)
          resolve()
        }
        tell({ type: 'lift', stay })
      }))
    },
    dispose,
  }
}
