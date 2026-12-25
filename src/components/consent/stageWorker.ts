/** Draws the banner's paper and its sweet away from the page's thread, on the canvas it is handed. */
import { crease } from './creases'
import { DAY, DUSK, newPainter, type Painter, type Picture, type Prints } from './painter'
import { burst, FLAT, LASTS, LEGIBLE, READ, RESTING, ROLLED, shot, type Act, type Corner, type Shot } from './play'
import { newSheet, type Sheet, type Size } from './sheet'

export type Order =
  | { type: 'open'; canvas?: OffscreenCanvas; size: Size; width: number; height: number; corner: Omit<Corner, 'middle'>; day: boolean; fine: number; lace: ImageBitmap; seal: ImageBitmap; words: ImageBitmap; pictures: string[]; arrive: boolean; light: boolean }
  | { type: 'act'; act: Act }
  /** Whatever it is doing, it is done. */
  | { type: 'skip' }
/** `ready`, there is something on the canvas; `read`, the words may be on the page; `gone`, only the keepsake is left. */
export type Word = 'ready' | 'read' | 'gone' | 'failed'

/** Pixels to a CSS pixel: when there is something to read on it, and while it flies or rolls, where nobody can tell. */
const SHARP = 2, MOVING = [1.5, 1.25]
/** What a frame may take on average, in milliseconds, out of the 16 there are; and a sharp one, that comes when all but over. */
const BUDGET = 13, SHARP_BUDGET = 30
const say = (word: Word): void => (self as unknown as Worker).postMessage(word)

let canvas: OffscreenCanvas | null = null, pen: OffscreenCanvasRenderingContext2D | null = null
let size: Size, corner: Corner, sheet: Sheet, sharp: Painter, moving: Painter | undefined, paint: (ratio: number) => Painter, step = 0
let act: Act | null = null, time = 0, before = 0, told = false, looping = false, late = false, pieces: ReturnType<typeof burst> = []
const costs: number[] = []

const show = (painter: Painter, { sheet: pose, sweet, crumbs, look }: Shot): void => {
  if (!canvas || !pen) return
  const other = canvas.width !== painter.width || canvas.height !== painter.height
  if (other) { canvas.width = painter.width; canvas.height = painter.height }
  if (pose && !look.still) sheet.bend(pose)
  const [x0, y0, x1, y1] = painter.frame(pose ? sheet : null, sweet, crumbs, look)
  const picture = new ImageData(painter.pixels, painter.width, painter.height)
  // A canvas of another size is an empty one.
  if (other) pen.putImageData(picture, 0, 0)
  else if (x1 > x0 && y1 > y0) pen.putImageData(picture, 0, 0, x0, y0, x1 - x0, y1 - y0)
}
/** Lying open; with its `words` printed until the page's own have come in. */
const rest = (words: number): void => { sheet.bend(RESTING.sheet!); show(sharp, { ...RESTING, look: { words, still: true } }) }
const HANDOVER_MS = 480

const next = self.requestAnimationFrame ? (f: (t: number) => void): unknown => self.requestAnimationFrame(f) : (f: (t: number) => void): unknown => setTimeout(() => f(performance.now()), 16)
const loop = (now: number): void => {
  looping = false
  if (!act) return
  // A frame that came late slows it down; it never jumps.
  time += Math.min(0.05, before ? (now - before) / 1000 : 0)
  before = now
  if (time >= LASTS[act]) return finish()
  // Words are never drawn coarse, however slow this is: it goes without the last of the shaking instead.
  const read = act === 'arrive' ? time >= LEGIBLE : act !== 'touch' && time < ROLLED
  if (act === 'arrive' && late && time >= FLAT) return finish()
  const start = performance.now(), picture = shot(act, size, time, corner, pieces), fine = read || picture.look.still
  show(fine ? sharp : moving!, picture)
  const cost = performance.now() - start
  if (read) late ||= cost > SHARP_BUDGET
  else if (!fine && costs.push(cost) === 8) {
    if (costs.reduce((a, b) => a + b) > BUDGET * 8 && step < MOVING.length - 1) moving = paint(MOVING[++step])
    costs.length = 0
  }
  if (act === 'arrive' && !told && time >= READ) { told = true; say('read') }
  run()
}
const run = (): void => { if (!looping) { looping = true; next(loop) } }
const finish = (): void => {
  const done = act
  act = null
  if (done === 'refuse' || done === 'accept') return say('gone')
  if (told) return rest(0)
  rest(1)
  told = true
  say('read')
  setTimeout(() => { if (!act) rest(0) }, HANDOVER_MS)
}

const load = async (url: string): Promise<Picture> => {
  const image = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none' }), c = new OffscreenCanvas(image.width, image.height), x = c.getContext('2d')!
  x.drawImage(image, 0, 0)
  return { size: image.width, wide: 2.23, data: x.getImageData(0, 0, image.width, image.height).data }
}
let pictures: Picture[] | null = null

async function open(order: Extract<Order, { type: 'open' }>): Promise<void> {
  if (order.canvas) { canvas = order.canvas; pen = canvas.getContext('2d') }
  pictures ??= await Promise.all(order.pictures.map(load))
  const shapes = pictures
  size = order.size; pieces = burst(size)
  sheet = newSheet(size)
  corner = { ...order.corner, middle: sheet.middle }
  const { width, height } = order.words, side = new OffscreenCanvas(width, height), x = side.getContext('2d', { willReadFrequently: true })!
  const print = (draw: () => void): Uint8Array => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, width, height); draw()
    const { data } = x.getImageData(0, 0, width, height), ink = new Uint8Array(width * height)
    for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4 + 3]
    return ink
  }
  const prints: Prints = {
    width, height, fine: order.fine, inner: print(() => x.drawImage(order.words, 0, 0)),
    // Printed on the other side: from this one it runs backwards.
    outer: print(() => { x.drawImage(order.lace, 0, 0); x.translate(sheet.crown * order.fine, height / 2); x.scale(-1, 1); x.drawImage(order.seal, -order.seal.width / 2, -order.seal.height / 2) }),
  }
  const creases = crease(size, 2), tone = order.day ? DAY : DUSK
  paint = (ratio) => newPainter(size, order.width, order.height, ratio, tone, creases, prints, shapes)
  if (order.canvas && order.light) step = 1
  sharp = paint(SHARP); moving = paint(MOVING[step])
  act = null; told = !order.canvas; late = false; costs.length = 0
  if (order.arrive) start('arrive')
  // It comes open: the page's own words lie on it from the first moment.
  else if (order.canvas) { told = true; rest(0); say('read') }
  else finish()
  say('ready')
}
const start = (what: Act): void => { act = what; time = 0; before = 0; if (what !== 'touch') told = what !== 'arrive'; run() }

self.onmessage = ({ data }: MessageEvent<Order>) => {
  if (data.type === 'open') open(data).catch((error: unknown) => { console.warn('[consent] the paper is not drawn', error); say('failed') })
  // A tap on the sweet waits its turn; an answer does not.
  else if (data.type === 'act') {
    // Answered before there was any paper: there is nothing to throw away.
    if (!moving) { if (data.act !== 'touch') say('gone') }
    else if (data.act !== 'touch' || !act) start(data.act)
  }
  else if (act) finish()
}
