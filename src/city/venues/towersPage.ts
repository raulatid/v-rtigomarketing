/** What a stretch of glass shows: the article's picture above and its words below, painted in metres of façade. */
import type { ImageMedia } from '../../content/types'
import { sanityImageSrc } from '../../blog/sanityImage'
import { fit, type Type, wrap } from './board'
import type { Post } from './venue'

/** Height of a row of panes in both towers, in metres. */
export const ROW = 1.75
/** Panes across a front: the western one is a couple of them wider. */
export const panesOf = (wide: number): number => Math.round(wide / 1.29)

export interface Page {
  /** Metres across, and rows of panes for the picture and for the words. */
  wide: number
  cover: number
  words: number
  /** Metres of an em of running text: what comes out at 17 pixels on this screen. */
  text: number
}

/** The building's own colours: its glass, its neon and the sign's red. */
const INK = { night: '#070d2e', deep: '#16268f', neon: '#3a55ff', ice: '#bcd2ff', white: '#f3f6ff', red: '#ff3f22' } as const

export const coverSrc = (cover: ImageMedia | null): string | null => (cover ? sanityImageSrc(cover, 1280, 'featured') : null)

const DAY = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' })
export function dayOf(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : DAY.format(date)
}

const hash = (text: string): number => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

/**
 * For an article without a picture, its title in lit windows: a window per letter, going round the tower line
 * after line, dark where the words part. Its longest word burns in the sign's red.
 */
export function weave(title: string, rows: number, across: number): (string | null)[] {
  const words = title.split(/\s+/).filter(Boolean), longest = words.reduce((a, b) => (b.length > a.length ? b : a), '')
  const seed = hash(title), calm = [INK.neon, INK.ice, INK.deep, INK.white, INK.deep]
  const line = words.flatMap((word, i): (string | null)[] => {
    const colour = word === longest ? INK.red : calm[(seed + i * 2) % calm.length]!
    return [...Array.from(word, () => colour), null]
  })
  // A line whose length is a neighbour of the row's makes the words climb in steps instead of piling up in columns.
  while (line.length % across < 2 || line.length % across > across - 2) line.push(null)
  return Array.from({ length: rows * across }, (_, i) => line[i % line.length]!)
}

/** The first `most` lines; when some are left out, the last one ends in dots after a whole word. */
export function shorten(lines: readonly string[], most: number, fits: (text: string) => boolean): string[] {
  if (lines.length <= most) return [...lines]
  const kept = lines.slice(0, most)
  if (!most) return kept
  let end = kept[most - 1]!
  for (;;) {
    end = end.replace(/[\s.,;:]+$/, '')
    if (fits(`${end}…`) || !end.includes(' ')) break
    end = end.slice(0, end.lastIndexOf(' '))
  }
  kept[most - 1] = `${end}…`
  return kept
}

export function paintPage(pen: CanvasRenderingContext2D, width: number, height: number, post: Post, cover: HTMLImageElement | null, page: Page, type: Type): void {
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, width, height)
  // Every sheet has the same pixels, and one tower is narrower: its letters are drawn in proportion and pressed to fit.
  const m = height / ((page.cover + page.words) * ROW), wide = page.wide * m, across = panesOf(page.wide), pane = wide / across, coverTall = page.cover * ROW * m
  pen.scale(width / wide, 1)
  if (cover) {
    const share = Math.max(wide / cover.naturalWidth, coverTall / cover.naturalHeight), w = cover.naturalWidth * share, h = cover.naturalHeight * share
    pen.save()
    pen.beginPath()
    pen.rect(0, 0, wide, coverTall)
    pen.clip()
    pen.drawImage(cover, (wide - w) / 2, (coverTall - h) / 2, w, h)
    pen.restore()
  } else {
    pen.fillStyle = INK.night
    pen.fillRect(0, 0, wide, coverTall)
    weave(post.title, page.cover, across).forEach((colour, i) => {
      if (!colour) return
      pen.fillStyle = colour
      pen.fillRect((i % across) * pane, Math.floor(i / across) * ROW * m, pane + 0.5, ROW * m + 0.5)
    })
  }

  // The words keep a pane clear on either side and stand on the picture's own edge.
  const left = pane, room = wide - pane * 2, body = page.text * m, foot = height - 0.5 * m
  const display = (size: number): string => `500 ${size}px ${type.display}`
  pen.textBaseline = 'alphabetic'
  pen.font = `400 ${body}px ${type.text}`
  const said = wrap(pen, post.excerpt, room), day = dayOf(post.publishedAt), lead = body * 1.36
  const top = coverTall + 0.75 * m, below = said.length * lead + (day ? lead * 1.5 : 0) + 0.7 * m
  let lines = 3, size = fit(pen, post.title, room, lines, 2.5 * m, display)
  // A long title takes a fourth line before it takes a small letter; and whatever happens, it all fits.
  if (size < 1.7 * m) { lines = 4; size = fit(pen, post.title, room, lines, 1.9 * m, display) }
  while (size > body * 1.3 && top + wrap(pen, post.title, room).length * size * 1.08 + below > foot) { size *= 0.96; pen.font = display(size) }
  pen.fillStyle = '#fff'
  let y = top + size * 0.86
  for (const line of wrap(pen, post.title, room)) { pen.fillText(line, left, y); y += size * 1.08 }
  y += 0.7 * m - size * 1.08 + size * 0.2 + body
  pen.font = `400 ${body}px ${type.text}`
  pen.fillStyle = '#dfe7ff'
  // On a low screen not everything is said: the last line that fits ends by saying so, and the day keeps its place.
  const kept = Math.max(0, Math.floor((foot - (day ? lead * 1.5 : 0) - y) / lead) + 1)
  for (const line of shorten(said, kept, (text) => pen.measureText(text).width <= room)) { pen.fillText(line, left, y); y += lead }
  pen.fillStyle = '#9fb4ff'
  if (day) pen.fillText(day, left, y + lead * 0.5)
}
