/**
 * Words with body. The site's typeface is drawn letter by letter on a canvas
 * and its outline followed to a fraction of a pixel: what a workshop would cut
 * the letters of a front from.
 */
import type { Type } from './board'
import { area, inside, type Point, type Ring } from './theatreForm'
import { STARS } from './theatreCue'

/** Pixels per em: enough for a curve to stay a curve at a metre and a half. */
const EM = 200

/** The edges of what is painted, where the ink is half: closed, ink on the left. */
function outlines(ink: Uint8ClampedArray, w: number, h: number): Ring[] {
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : ink[(y * w + x) * 4 + 3]!)
  // From the point where each piece of edge begins to where it ends. A point is on one side of a cell: twice its number, and one more if upright.
  const next = new Map<number, number>()
  const W = w + 2, across = (x: number, y: number): number => ((y + 1) * W + x + 1) * 2, upright = (x: number, y: number): number => ((y + 1) * W + x + 1) * 2 + 1
  // Which corners of each cell are inked. Nearly all are blank, so the next cell takes two of its corners from the last.
  const inked = new Uint8Array((w + 2) * (h + 2))
  for (let y = 0; y < h; y += 1) for (let x = 0, k = (y + 1) * W + 1, i = y * w * 4 + 3; x < w; x += 1, k += 1, i += 4) if (ink[i]! > 127) inked[k] = 1
  for (let y = -1; y < h; y += 1) for (let x = -1, k = (y + 1) * W, l = inked[k]! * 8 + inked[k + W]!, kind = 0; x < w; x += 1, k += 1) {
    const b = inked[k + 1]!, c = inked[k + W + 1]!
    kind = l + b * 4 + c * 2
    l = b * 8 + c
    if (kind === 0 || kind === 15) continue
    const top = across(x, y), bottom = across(x, y + 1), left = upright(x, y), right = upright(x + 1, y)
    const go = (from: number, to: number): void => { next.set(from, to) }
    switch (kind) {
      case 1: go(left, bottom); break
      case 2: go(bottom, right); break
      case 3: go(left, right); break
      case 4: go(right, top); break
      case 5: go(left, top); go(right, bottom); break
      case 6: go(bottom, top); break
      case 7: go(left, top); break
      case 8: go(top, left); break
      case 9: go(top, bottom); break
      case 10: go(top, right); go(bottom, left); break
      case 11: go(top, right); break
      case 12: go(right, left); break
      case 13: go(right, bottom); break
      case 14: go(bottom, left); break
    }
  }
  const point = (id: number): [number, number] => {
    const k = id >> 1, x = (k % W) - 1, y = Math.floor(k / W) - 1, p = at(x, y), q = id & 1 ? at(x, y + 1) : at(x + 1, y), t = (127.5 - p) / (q - p)
    return id & 1 ? [x + 0.5, y + 0.5 + t] : [x + 0.5 + t, y + 0.5]
  }
  const rings: Ring[] = []
  for (const start of next.keys()) {
    const ring: Ring = []
    let id: number | undefined = start
    while (id !== undefined && next.has(id)) { ring.push(point(id)); const to: number = next.get(id)!; next.delete(id); id = to }
    if (ring.length > 7) rings.push(ring)
  }
  return rings
}

/** Drops the points a straight line would pass by anyway. */
function plain(ring: Ring, slack: number): Ring {
  const keep = new Uint8Array(ring.length), work: [number, number][] = []
  let far = 0, most = 0
  ring.forEach(([x, y], i) => { const d = Math.hypot(x - ring[0]![0], y - ring[0]![1]); if (d > most) { most = d; far = i } })
  keep[0] = keep[far] = 1
  work.push([0, far], [far, ring.length])
  while (work.length) {
    const [a, b] = work.pop()!, [ax, ay] = ring[a]!, [bx, by] = ring[b % ring.length]!, l = Math.hypot(bx - ax, by - ay) || 1
    let at = -1, worst = slack
    for (let i = a + 1; i < b; i += 1) { const d = Math.abs((ring[i]![0] - ax) * (by - ay) - (ring[i]![1] - ay) * (bx - ax)) / l; if (d > worst) { worst = d; at = i } }
    if (at > 0) { keep[at] = 1; work.push([a, at], [at, b]) }
  }
  return ring.filter((_, i) => keep[i])
}

/** A corner comes off the canvas blunt by a pixel or two. This gives it its edge back, and leaves curves as they are. */
function sharpen(ring: Ring): Ring {
  const n = ring.length, long = (i: number): boolean => { const [ax, ay] = ring[i % n]!, [bx, by] = ring[(i + 1) % n]!; return Math.hypot(bx - ax, by - ay) > 5 }
  const first = ring.findIndex((_, i) => long(i))
  if (first < 0) return ring
  const out: Ring = []
  for (let k = 0; k < n;) {
    const i = first + k
    out.push(ring[i % n]!)
    let j = i + 1
    while (j < i + n && !long(j)) j += 1
    // Between two straight edges, only crumbs: where the edges would have met is the corner.
    if (j - i > 1 && j - i < 6) {
      const [ax, ay] = ring[i % n]!, [bx, by] = ring[(i + 1) % n]!, [cx, cy] = ring[j % n]!, [dx, dy] = ring[(j + 1) % n]!, cross = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx)
      const sine = cross / (Math.hypot(bx - ax, by - ay) * Math.hypot(dx - cx, dy - cy)), t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / cross, x = ax + (bx - ax) * t, y = ay + (by - ay) * t
      if (Math.abs(sine) > 0.4 && Math.hypot(x - bx, y - by) < 3.4 && Math.hypot(x - cx, y - cy) < 3.4) { out.push([x, y]); k += j - i; continue }
    }
    for (let m = i + 1; m < j; m += 1) out.push(ring[m % n]!)
    k += j - i
  }
  return out
}

/** One letter: its outline and its holes, standing on 0, and where it starts. */
export interface Glyph { shapes: Ring[][]; x: number; width: number; /** How far off the ground it hangs. */ off: number }
export interface Word { glyphs: Glyph[]; width: number; /** Of a figure of it, from its foot to its brow. */ high: number; /** The work itself, in bites. */ steps: (() => void)[] }

/** Outlines sorted into solids, each with the holes that are its own. */
function shapes(rings: readonly Ring[]): Ring[][] {
  const holes = rings.filter((ring) => area(ring) <= 0)
  return rings.filter((ring) => area(ring) > 0).map((ring) => [ring, ...holes.filter((hole) => inside(hole[0]!, ring))])
}
const star = (r: number): Ring => Array.from({ length: 10 }, (_, i): Point => { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, d = i % 2 ? r * 0.46 : r; return [r + Math.cos(a) * d, r * 0.81 + Math.sin(a) * d] })

/** A word in ems, letter by letter. Whatever would dip under the ground is lifted onto it. */
export function word(type: Type, text: string, weight = 600): Word {
  const made: Word = { glyphs: [], width: 0, high: 0.7, steps: [] }
  if (text === STARS) {
    const r = 0.4
    for (let i = 0; i < 5; i += 1) made.glyphs.push({ shapes: [[star(r)]], x: i * r * 2.12, width: r * 2, off: 0 })
    return Object.assign(made, { width: r * 2.12 * 4 + r * 2, high: r * 1.81 })
  }
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true })!, font = `${weight} ${EM}px ${type.display}`, chars = [...text]
  pen.font = font
  made.width = pen.measureText(text).width / EM
  const foot = Math.round(EM * 0.95), h = Math.ceil(EM * 1.3)
  made.steps = chars.map((char, i) => () => {
    pen.font = font
    const x = pen.measureText(chars.slice(0, i + 1).join('')).width - pen.measureText(char).width, width = pen.measureText(char).width, w = Math.ceil(width) + 24
    canvas.width = w
    canvas.height = h
    pen.font = font
    pen.fillText(char, 12, foot)
    const rings = outlines(pen.getImageData(0, 0, w, h).data, w, h).map((ring) => sharpen(plain(ring, 0.14)).map(([px, py]): Point => [(px - 12) / EM, (foot - py) / EM]).reverse())
    const low = Math.min(...rings.flat().map(([, y]) => y)), lift = low < 0.03 ? low : 0
    if (rings.length === 0) return
    made.glyphs.push({ shapes: shapes(rings.map((ring) => ring.map(([px, py]): Point => [px, py - lift]))), x: x / EM, width: width / EM, off: low - lift })
    if (/\d/.test(char)) made.high = Math.max(0, ...rings.flat().map(([, y]) => y)) - lift
  })
  return made
}
/** Any drawing, given body: `size` pixels across, its foot on 0 and its middle on 0, one unit wide. */
export function traced(path: string, box: readonly [number, number], size = 420): Ring[][] {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true })!, k = size / box[0], w = size + 8, h = Math.ceil(box[1] * k) + 8
  canvas.width = w
  canvas.height = h
  pen.setTransform(k, 0, 0, k, 4, 4)
  pen.fill(new Path2D(path))
  return shapes(outlines(pen.getImageData(0, 0, w, h).data, w, h).map((ring) => sharpen(plain(ring, 0.14)).map(([x, y]): Point => [(x - w / 2) / size, (h - 4 - y) / size]).reverse()))
}
