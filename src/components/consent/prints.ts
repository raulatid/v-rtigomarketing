import type { Size } from './sheet'

/** Points of print to a CSS pixel. */
export const FINE = 2
const MARK = [
  'M33.7 13.6 7.7 39.4l4.7 3.4c92.3 67.2 193 82.8 292.7 45.5 30.2-11.3 63.8-30.1 85-47.4L354.1.2l-3.4 2.3c-37.9 26-78.1 42.2-118.4 47.7-19.1 2.6-39.4 2.9-58.5.7-26.4-3-52.3-10.2-77.5-21.7C79.3 21.5 62.2 11.4 49.9 1.8L47.5 0Z',
  'M34.5 99.7 168.6 399.5h62.5L365 99.7l-6 2.9c-20.4 10.2-45.7 20.3-65.4 26l-2.5.9-45.5 101.1-45.4 101.2-45.6-101.1L109.1 129.3l-1.7-.3c-13.6-2.4-43.2-14.2-69.4-27.7Z',
]
type Pen = CanvasRenderingContext2D
type Plate = ImageBitmap

function plate(width: number, height: number, draw: (pen: Pen) => void): Promise<Plate> {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * FINE) + 1
  canvas.height = Math.ceil(height * FINE) + 1
  const pen = canvas.getContext('2d')!
  pen.scale(FINE, FINE)
  draw(pen)
  return createImageBitmap(canvas)
}

/** The lace along both ends, as confectioners print it: a net between two lines, and a row of loops with their dot. */
export function lace({ w, h }: Pick<Size, 'w' | 'h'>, tall: number): Promise<Plate> {
  return plate(w, h, (pen) => {
    const k = tall / 25, step = 8 * k
    pen.lineWidth = 0.95
    for (const way of [1, -1]) {
      pen.save()
      if (way < 0) { pen.translate(0, h); pen.scale(1, -1) }
      pen.beginPath()
      for (const y of [6, 19.5]) { pen.moveTo(0, y * k); pen.lineTo(w, y * k) }
      for (let x = -step * 2; x < w + step; x += step) { pen.moveTo(x, 6 * k); pen.lineTo(x + 13.5 * k, 19.5 * k); pen.moveTo(x + 13.5 * k, 6 * k); pen.lineTo(x, 19.5 * k) }
      for (let x = step / 2; x < w + step; x += step) { pen.moveTo(x + step / 2, 19.5 * k); pen.arc(x, 19.5 * k, step / 2, 0, Math.PI) }
      pen.stroke()
      for (let x = step / 2; x < w; x += step) { pen.beginPath(); pen.arc(x, 21.3 * k, 0.8, 0, 7); pen.fill() }
      pen.restore()
    }
  })
}

/** The seal that ends up on top of the wrapped sweet. */
export function seal(r: number, family: string): Promise<Plate> {
  return plate(r * 2, r * 2, (pen) => {
    pen.translate(r, r)
    pen.scale(r / 40, r / 40)
    pen.lineWidth = 1.15
    pen.beginPath()
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, x = Math.cos(a) * 35.4, y = Math.sin(a) * 35.4; pen.moveTo(x + Math.cos(a - 1.5) * 3.8, y + Math.sin(a - 1.5) * 3.8); pen.arc(x, y, 3.8, a - 1.5, a + 1.5) }
    for (const R of [35, 33, 20.5]) { pen.moveTo(R, 0); pen.arc(0, 0, R, 0, 7) }
    pen.stroke()
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.font = `600 9.4px ${family}`
    const round = (word: string, side: 1 | -1): void => {
      const spread = 0.355
      for (let i = 0; i < word.length; i++) {
        pen.save()
        pen.rotate(side * (i - (word.length - 1) / 2) * spread)
        pen.translate(0, -side * 26.8)
        pen.fillText(word[i], 0, 0.4)
        pen.restore()
      }
    }
    round('VÉRTIGO', 1)
    round('MURCIA', -1)
    for (const side of [-1, 1]) { pen.beginPath(); pen.arc(side * 26.8, 0, 1.3, 0, 7); pen.fill() }
    pen.scale(0.062, 0.062)
    pen.translate(-198, -186)
    for (const d of MARK) pen.fill(new Path2D(d))
  })
}

/** The notice as it stands on the page, word by word, so that what is printed on the paper and what is read are the same. */
export function words(root: HTMLElement): Promise<Plate> {
  const box = root.getBoundingClientRect()
  return plate(box.width, box.height, (pen) => {
    pen.translate(-box.left, -box.top)
    for (const solid of root.querySelectorAll<HTMLElement>('button')) {
      const { left, top, width, height } = solid.getBoundingClientRect(), style = getComputedStyle(solid)
      if (style.backgroundColor === 'rgba(0, 0, 0, 0)') continue
      pen.beginPath()
      pen.roundRect(left, top, width, height, parseFloat(style.borderRadius) || 0)
      pen.fill()
      pen.globalCompositeOperation = 'destination-out'
      pen.beginPath()
      pen.roundRect(left + 3.5, top + 3.5, width - 7, height - 7, 1)
      pen.lineWidth = 1
      pen.stroke()
      pen.globalCompositeOperation = 'source-over'
    }
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), range = document.createRange()
    pen.textBaseline = 'alphabetic'
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const style = getComputedStyle(node.parentElement!), text = node.nodeValue ?? '', button = node.parentElement!.closest('button')
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      // Cut out of a solid button, printed anywhere else.
      pen.globalCompositeOperation = button && getComputedStyle(button).backgroundColor !== 'rgba(0, 0, 0, 0)' ? 'destination-out' : 'source-over'
      for (const { 0: word, index } of text.matchAll(/\S+/g)) {
        range.setStart(node, index)
        range.setEnd(node, index + word.length)
        const at = range.getClientRects()[0]
        if (!at) continue
        const base = at.top + pen.measureText(word).fontBoundingBoxAscent
        pen.fillText(word, at.left, base)
        if (style.textDecorationLine.includes('underline')) pen.fillRect(at.left, base + 2.5, at.width + (index + word.length < text.length ? pen.measureText(' ').width + 0.5 : 0), 1)
      }
    }
  })
}
