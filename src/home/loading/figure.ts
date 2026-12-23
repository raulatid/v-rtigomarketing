/**
 * The number, as the drawing needs it: its digits in the site's own typeface, one beside the other on a sheet. The page
 * makes it, because it has the font; the worker puts it in the air (`show.ts`), so that it goes on counting while the
 * page is busy and the lights can pass in front of it.
 */
import type { Figure } from './show'

export const FACE = '"Vertigo Display", system-ui, sans-serif', WEIGHT = 500
/** Of the size of the letter: how high a cell is, how far down it the line is, and how much closer the digits stand (`plates.ts`). */
const CELL = 1.16, LINE = 0.92, TIGHT = -0.03

/** `x` and `middle`: the centre of the line it has in the page; `size`, its letter. In pixels of the page; `ratio`, of the sheet to each. */
export async function drawFigure({ x, middle, size }: { x: number; middle: number; size: number }, ratio: number): Promise<Figure> {
  const sheet = document.createElement('canvas'), pen = sheet.getContext('2d')!, font = `${WEIGHT} ${size}px ${FACE}`
  pen.font = font
  const widest = Math.max(...Array.from({ length: 10 }, (_, i) => pen.measureText(String(i)).width)), sign = pen.measureText('%').width, space = pen.measureText(' ').width
  const { fontBoundingBoxAscent: rises, fontBoundingBoxDescent: hangs } = pen.measureText('0')
  const cell = Math.ceil(Math.max(widest, sign) * 1.12), high = Math.ceil(size * CELL)
  sheet.width = Math.ceil(cell * ratio) * 11
  sheet.height = Math.ceil(high * ratio)
  pen.setTransform(sheet.width / 11 / cell, 0, 0, sheet.height / high, 0, 0)
  pen.font = font
  pen.textAlign = 'center'
  pen.fillStyle = '#fff'
  Array.from('0123456789%').forEach((glyph, i) => pen.fillText(glyph, (i + 0.5) * cell, size * LINE))
  const tight = size * TIGHT
  // The page leaves as much over the letters as under them.
  return { sheet: await createImageBitmap(sheet), cell, high, digit: widest + tight, sign, space: space + tight, x, y: middle + (rises - hangs) / 2 - size * LINE }
}
