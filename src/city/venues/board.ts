/** Words and pictures for the inside of the buildings: a canvas with the site's own type, as a texture. */
import * as THREE from 'three'

export interface Type { display: string; text: string }

/** The site's typefaces, loaded: a canvas does not wait for them by itself. */
export async function siteType(): Promise<Type> {
  const style = getComputedStyle(document.documentElement)
  const type = { display: style.getPropertyValue('--font-display').trim() || 'sans-serif', text: style.getPropertyValue('--font-text').trim() || 'serif' }
  await Promise.allSettled([document.fonts.load(`500 40px ${type.display}`), document.fonts.load(`400 40px ${type.text}`)])
  return type
}

export class Board {
  readonly canvas = document.createElement('canvas')
  readonly texture = new THREE.CanvasTexture(this.canvas)
  constructor(width: number, height: number, renderer: THREE.WebGLRenderer) {
    this.canvas.width = width
    this.canvas.height = height
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  }
  paint(draw: (pen: CanvasRenderingContext2D, width: number, height: number) => void): void {
    const pen = this.canvas.getContext('2d')!, { width, height } = this.canvas
    pen.save()
    pen.clearRect(0, 0, width, height)
    draw(pen, width, height)
    pen.restore()
    this.texture.needsUpdate = true
  }
}

/** Breaks a text into lines no wider than `width`, with the pen's current font. */
export function wrap(pen: CanvasRenderingContext2D, text: string, width: number): string[] {
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = []
    let line = ''
    for (const word of paragraph.split(' ')) {
      const longer = line ? `${line} ${word}` : word
      if (line && pen.measureText(longer).width > width) { lines.push(line); line = word } else line = longer
    }
    return [...lines, line]
  })
}

/** The largest size, up to `most`, at which `text` fits in `lines` lines of `width`. Leaves the pen with that font. */
export function fit(pen: CanvasRenderingContext2D, text: string, width: number, lines: number, most: number, font: (size: number) => string): number {
  for (let size = most; ; size -= Math.max(1, size * 0.05)) {
    pen.font = font(Math.round(size))
    const all = wrap(pen, text, width)
    if (size < 12 || (all.length <= lines && all.every((line) => pen.measureText(line).width <= width))) return Math.round(size)
  }
}

/**
 * Sanity shows its pictures to any page and lets none of them draw one on a texture: that needs a permission it only
 * gives origin by origin. Asked for through our own `/media/cover/` (vercel.json) they are the site's own.
 */
export const ownUrl = (url: string): string => url.replace(/^https:\/\/cdn\.sanity\.io\/images\/[\w-]+\/[\w-]+\//, '/media/cover/')

/** A picture of the site or of its content network; null when it cannot be had, so whoever asks draws something else. */
export async function picture(url: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!url) return null
  const image = new Image(), from = ownUrl(url)
  // Only for another site's: a picture asked for this way carries an Origin even to one's own, and the content network refuses it.
  if (/^https?:/.test(from)) image.crossOrigin = 'anonymous'
  image.src = from
  try { await image.decode(); return image } catch { return null }
}
