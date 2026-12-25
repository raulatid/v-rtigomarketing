/** The drawn half of the cookie notice: a paper-wrapped sweet over the page. The words, the buttons and the choice are the component's. */
import { FINE, lace, seal, words } from './prints'
import type { Order, Word } from './stageWorker'
import type { Act } from './play'

export interface Stage { play(act: Act): void; skip(): void; close(): void }
export interface Hooks { onWord(word: Word): void }

const PICTURES = ['/textures/consent/sweet.webp', '/textures/consent/sweet-bitten.webp']
/** CSS pixels of air over and beside the paper, for the fall and the jump. */
const OVER = 170, BESIDE = 170
/** How long the keepsake is, tip to tip: the pictures of it in the stylesheet are drawn at this size. */
const KEEPSAKE = 42

/** `host` starts at the bottom left corner of the window; `corner` marks the middle of the keepsake. `light`: it is drawn coarser from the first while it moves. */
export async function openStage(host: HTMLElement, corner: HTMLElement, plate: HTMLElement, arrive: boolean, light: boolean, { onWord }: Hooks): Promise<Stage> {
  // Late letters would be printed in another hand.
  await Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 1500))])
  const canvas = document.createElement('canvas'), day = host.closest('.blog-surface') !== null && !document.querySelector('.blog-root.not-found')
  host.append(canvas)
  const worker = new Worker(new URL('./stageWorker.ts', import.meta.url), { type: 'module' })
  worker.onerror = () => onWord('failed')
  worker.onmessage = ({ data }: MessageEvent<Word>) => onWord(data)

  let last = ''
  const order = async (first: OffscreenCanvas | null): Promise<void> => {
    const paper = plate.getBoundingClientRect(), from = host.getBoundingClientRect(), spot = corner.getBoundingClientRect(), style = getComputedStyle(plate)
    const width = Math.min(innerWidth, Math.ceil(paper.right - from.left + BESIDE)), height = Math.min(innerHeight, Math.ceil(from.bottom - paper.top + OVER)), top = from.bottom - height
    const column = parseFloat(style.paddingLeft), h = paper.height, r = Math.min(column * 0.345, h * 0.215)
    // A phone's address bar comes and goes: only what moves the paper counts.
    const now = [paper.width, h, paper.left - from.left, from.bottom - paper.top].map(Math.round).join()
    if (now === last) return
    last = now
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    const [net, stamp, text] = await Promise.all([lace({ w: paper.width, h }, parseFloat(style.paddingTop) * 0.8), seal(r * 0.76, style.getPropertyValue('--font-display') || 'sans-serif'), words(plate)])
    const message: Order = {
      type: 'open', ...(first && { canvas: first }), width, height, day, fine: FINE, lace: net, seal: stamp, words: text, pictures: PICTURES, arrive: arrive && first !== null, light,
      size: { w: paper.width, h, x: paper.left - from.left, y: paper.top - top + h / 2, at: column / 2, r, tall: r * 0.82 },
      corner: { x: spot.left - from.left, y: spot.top - top, long: KEEPSAKE },
    }
    worker.postMessage(message, [net, stamp, text, ...(first ? [first] : [])])
  }
  let late = 0, busy = false
  const again = (): void => { clearTimeout(late); late = window.setTimeout(() => { if (!busy) void order(null) }, 160) }
  await order(canvas.transferControlToOffscreen())
  const watch = new ResizeObserver(again)
  watch.observe(plate)
  addEventListener('resize', again)

  const tell = (message: Order): void => worker.postMessage(message)
  return {
    play(act) { busy ||= act !== 'touch'; tell({ type: 'act', act }) },
    skip: () => tell({ type: 'skip' }),
    close() {
      clearTimeout(late)
      watch.disconnect()
      removeEventListener('resize', again)
      worker.terminate()
      canvas.remove()
    },
  }
}
