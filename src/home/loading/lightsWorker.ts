/**
 * The loading screen, off the page's thread: while the city is being built that thread stops for seconds, and this
 * goes on. What happens when is in `timeline.ts`, and how it looks in `show.ts`.
 */
import { plate, type Shape } from './plates'
import { report } from './rise'
import { type Figure, openShow, type Show } from './show'
import { lift, newTimeline, SETTLED, tick } from './timeline'

export type Order =
  /** `shown`: what the page's number says already. */
  | { type: 'open'; canvas: OffscreenCanvas; shape: Shape; clock: number; small: boolean; shown: number }
  /** Pixels of the drawing, and how many of them there are to one of the page. */
  | { type: 'size'; width: number; height: number; ratio: number }
  | { type: 'figure'; figure: Figure }
  | { type: 'share'; share: number }
  /** The city is ready, or will not be: everything on. */
  | { type: 'lift' }
  | { type: 'close' }
/** A number is how much has loaded, in hundredths. `drawn`: it is in the picture now. `last` is the end, with the last picture, and nothing of this is left behind it. */
export type Word = { type: 'drawn' } | { type: 'last'; picture: ImageBitmap | null } | { type: 'failed' } | number

/** Seconds a frame may take before the picture is drawn smaller and with fewer lights, and how small it may get. */
const HEAVY = 0.036, LEAST = 0.5

const say = (word: Word, transfer: Transferable[] = []): void => (self as unknown as Worker).postMessage(word, transfer)
const fail = (error: unknown): void => { console.warn('[home] the lights are not drawn', error); say({ type: 'failed' }) }

const line = newTimeline()
let show: Show | null = null, size: { width: number; height: number; ratio: number } | null = null, figure: Figure | null = null
let asked = false, over = false

/** Nothing is kept: two of these at once are too many for a phone, and the other one is the city's. */
function close(): void {
  over = true
  show?.context.getExtension('WEBGL_lose_context')?.loseContext()
  self.close()
}

self.onmessage = ({ data }: MessageEvent<Order>) => {
  if (data.type === 'open') { line.rise.shown = data.shown; open(data).catch(fail) }
  else if (data.type === 'size') size = data
  else if (data.type === 'figure') figure = data.figure
  else if (data.type === 'share') report(line.rise, data.share)
  else if (data.type === 'lift') asked = true
  else close()
}

const picture = async (url: string): Promise<ImageBitmap> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
}
const soon = (then: () => void): void => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(then); else setTimeout(then, 16) }

async function open({ canvas, shape, clock, small }: Extract<Order, { type: 'open' }>): Promise<void> {
  const lit = picture(plate('poster', shape))
  // Looked at further down; until then nobody is there to hear it fail.
  lit.catch(() => undefined)
  const [dusk, map] = await Promise.all([picture(plate('dusk', shape)), picture(plate('dusk-map', shape))])
  if (over) return
  const drawing = (show = openShow(canvas, shape, small, dusk, map))
  canvas.addEventListener('webglcontextlost', () => { if (!over) { over = true; say({ type: 'failed' }) } })
  lit.then((image) => { if (!over) drawing.town(image) }).catch(fail)

  let before = 0, usual = 0.016, scale = 1, frames = 0, told = -1, counted = false
  const frame = (): void => {
    if (over) return
    // The page's own clock: its snow falls by it.
    const seconds = (performance.timeOrigin - clock + performance.now()) / 1000, late = before ? seconds - before : 0.016
    before = seconds
    usual += (Math.min(0.1, late) - usual) * 0.1
    frames += 1
    if (frames > 14 && usual > HEAVY && scale > LEAST) { scale *= 0.75; frames = 0 }
    if (figure) { drawing.figure(figure); figure = null }
    if (size) {
      const width = Math.round(size.width * scale), height = Math.round(size.height * scale)
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
      if (asked && drawing.ready) lift(line)
      // A pause is not made up for, except at the end: the city is waiting.
      tick(line, Math.min(line.lifted < 0 ? 0.1 : 0.4, late), drawing.ready)
      drawing.draw(line, seconds, late, size.ratio * scale, scale)
      const hundredths = Math.floor(line.rise.shown * 100 + 1e-6)
      if (!counted && drawing.counts) { counted = true; say({ type: 'drawn' }) }
      if (hundredths !== told) say((told = hundredths))
      if (line.lifted >= SETTLED) { over = true; void last(canvas); return }
    }
    soon(frame)
  }
  soon(frame)
}

/** The last picture stays, flat, for the city to come up over it; what drew it is gone before the city draws its first. */
async function last(canvas: OffscreenCanvas): Promise<void> {
  const kept = await createImageBitmap(canvas).catch(() => null)
  say({ type: 'last', picture: kept }, kept ? [kept] : [])
  close()
}
