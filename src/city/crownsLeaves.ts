/**
 * The boughs that every crown of the city is made of, painted once: a sheet per kind, with a ragged edge and holes in it,
 * because what tells a tree from a stone at a hundred metres is its outline.
 */
import * as THREE from 'three'
import { handOverPicture, seeded, wipe } from './shape'
import type { Turns } from './turns'

/** Which layer of the pile holds which bough. */
export const SHEET = { orange: 0, orange2: 1, plane: 2, plane2: 3, fig: 4, fig2: 5, laurel: 6, cypress: 7, frond: 8, dates: 9, jacaranda: 10, pine: 11 } as const
const SHEETS = 12

type Hue = readonly [h: number, s: number, l: number]
type Brush = CanvasRenderingContext2D

/** Every painter works on a square of 512 units with its middle at nought. */
function painters(g: Brush): readonly (() => void)[] {
  const random = seeded(99)
  const hsl = (h: number, s: number, l: number): string => `hsl(${h} ${s}% ${l}%)`
  /** A blade folded along its rib: one half takes the light, the other gives it up. */
  const leaf = (x: number, y: number, length: number, width: number, angle: number, [h, s, l]: Hue, rib = true): void => {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    for (const side of [-1, 1]) {
      g.fillStyle = hsl(h, s, side < 0 ? l * 1.22 : l * 0.8)
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(length * 0.25, side * width * 1.1, length * 0.7, side * width * 0.95, length, 0)
      g.lineTo(0, 0)
      g.fill()
    }
    if (rib) {
      g.strokeStyle = hsl(h - 14, s, Math.min(80, l * 1.6))
      g.lineWidth = 1.1
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(length * 0.9, 0)
      g.stroke()
    }
    g.restore()
  }
  const twig = (x0: number, y0: number, x1: number, y1: number, width: number, colour: string, bend = 32): void => {
    g.strokeStyle = colour
    g.lineWidth = width
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x0, y0)
    g.quadraticCurveTo((x0 + x1) / 2 + (random() - 0.5) * bend, (y0 + y1) / 2 + (random() - 0.5) * bend, x1, y1)
    g.stroke()
  }
  /**
   * A bough seen from its end: twigs that go out from the middle, each as far as it cares to, in three coats, dark behind
   * and light in front. `dress` puts the leaves on a twig.
   */
  const bough = (arms: readonly [number, number, number], reach: number, bark: string, dress: (x: number, y: number, way: number, share: number, light: number) => void, steps: number): void => {
    const coats = [[reach, 0.52], [reach * 0.86, 0.78], [reach * 0.62, 1.08]] as const
    coats.forEach(([far, light], coat) => {
      const n = arms[coat]!, turn = random() * 6.283
      for (let i = 0; i < n; i += 1) {
        const a = turn + ((i + (random() - 0.5) * 0.7) / n) * 6.283, long = far * (0.60 + 0.40 * random()), curl = (random() - 0.5) * 0.7
        const at = (t: number): readonly [number, number, number] => { const b = a + curl * t; return [Math.cos(b) * long * t, Math.sin(b) * long * t, b + curl * 0.8] }
        const [ex, ey] = at(1)
        twig(0, 0, ex, ey, coat ? 2.4 : 3.2, bark, 14)
        for (let k = 0; k <= steps; k += 1) { const t = 0.16 + 0.84 * (k / steps), [x, y, way] = at(t); dress(x, y, way, t, light * (0.88 + 0.24 * random())) }
      }
    })
  }
  /** Leaves on both sides of the twig and one at its end. */
  const pairs = (length: number, width: number, hue: () => Hue, open = 0.85) => (x: number, y: number, way: number, share: number, light: number): void => {
    for (const side of share > 0.97 ? [-1, 0, 1] : [-1, 1]) {
      const [h, s, l] = hue()
      leaf(x, y, length * (0.72 + random() * 0.45), width * (0.8 + random() * 0.4), way + side * open * (0.7 + 0.6 * random()), [h, s, l * light])
    }
  }
  /** The five points of a plane's leaf, curled by the winter. */
  const palmate = (x: number, y: number, r: number, angle: number, [h, s, l]: Hue): void => {
    for (let k = -2; k <= 2; k += 1) leaf(x, y, r * (1 - Math.abs(k) * 0.16), r * 0.26, angle + k * 0.62, [h, s, l * (0.9 + 0.2 * random())], false)
  }
  const orange = (): void => {
    g.save()
    bough([15, 13, 9], 236, 'hsl(60 18% 18%)', pairs(64, 20, () => [88 + random() * 24, 38, 23 + random() * 12]), 6)
    g.restore()
  }
  const plane = (n: number) => (): void => {
    const bark = 'hsl(34 14% 30%)'
    for (let i = 0; i < 11; i += 1) {
      const a = (i / 11) * 6.283 + random() * 0.5, r = 150 + random() * 92, x = Math.cos(a) * r, y = Math.sin(a) * r
      twig(0, 0, x, y, 5, bark)
      for (let k = 0; k < 5; k += 1) { const t = 0.3 + 0.16 * k, b = a + (k % 2 ? 0.7 : -0.7), l = 50 + 30 * random(); twig(x * t, y * t, x * t + Math.cos(b) * l, y * t + Math.sin(b) * l, 2.4, bark) }
    }
    for (let i = 0; i < 46 + n * 14; i += 1) {
      const a = random() * 6.283, r = 30 + Math.sqrt(random()) * 190, dry = random()
      palmate(Math.cos(a) * r, Math.sin(a) * r, 28 + random() * 17, random() * 6.283, [dry < 0.6 ? 26 + random() * 14 : 46 + random() * 30, 44, 22 + random() * 18])
    }
  }
  /** Rosettes of broad leaves at the end of each twig; their backs are rust. */
  const fig = (): void => {
    const hue = (): Hue => (random() < 0.06 ? [30, 34, 24 + random() * 7] : [92 + random() * 24, 32, 21 + random() * 12])
    const along = pairs(50, 17, hue, 1.0)
    bough([14, 12, 8], 232, 'hsl(40 10% 24%)', (x, y, way, share, light) => {
      if (share < 0.8) { along(x, y, way, share, light); return }
      for (let k = 0; k < 6; k += 1) { const [h, s, l] = hue(); leaf(x, y, 54 * (0.7 + 0.4 * random()), 18, way + (k - 2.5) * 0.62 + (random() - 0.5) * 0.4, [h, s, l * light * (0.85 + 0.3 * random())]) }
    }, 6)
  }
  const laurel = (): void => bough([19, 16, 12], 236, 'hsl(50 12% 18%)', pairs(36, 12, () => [104 + random() * 24, 30, 19 + random() * 12], 0.95), 10)
  const cypress = (): void => {
    for (let i = 0; i < 760; i += 1) {
      const front = i / 760, y = 236 - random() * 470, half = 172 * Math.sin(Math.PI * Math.min(1, Math.max(0.03, (246 - y) / 490))) ** 0.7, x = (random() - 0.5) * 2 * half
      leaf(x, y, 36 + random() * 26, 5.2, -Math.PI / 2 + x * 0.003 + (random() - 0.5) * 0.8, [112 + random() * 24, 26, (17 + random() * 15) * (0.5 + 0.7 * front)], false)
    }
  }
  const frond = (): void => {
    for (let y = 244; y > -252; y -= 5.4) {
      const t = (244 - y) / 496, long = 244 * Math.sin(Math.PI * Math.min(0.97, 0.16 + t * 0.8)) ** 0.5
      for (const side of [-1, 1]) leaf(0, y, long * (0.88 + random() * 0.14), 5.8, side < 0 ? Math.PI + 0.42 + t * 0.4 : -0.42 - t * 0.4, [82 + random() * 24, 33, 22 + random() * 17], false)
    }
    twig(0, 254, 0, -236, 6.8, 'hsl(66 34% 42%)')
  }
  /** Half a sheet: strings of dates hanging from one point. */
  const dates = (): void => {
    for (let i = 0; i < 44; i += 1) {
      const x = -128 + (random() - 0.5) * 184, end = 236 - Math.abs(x + 128) * 1.1 - random() * 80
      twig(-128, -244, x, end, 2.4, 'hsl(40 66% 46%)')
      for (let y = -80 + random() * 40; y < end; y += 18) {
        const t = (y + 244) / (end + 244)
        g.fillStyle = hsl(24 + random() * 14, 74, 30 + random() * 24)
        g.beginPath()
        g.ellipse(-128 + (x + 128) * t + (random() - 0.5) * 14, y, 7.2, 10.8, 0, 0, 7)
        g.fill()
      }
    }
  }
  /** Ferns: every leaf is a feather of feathers. In December some have gone yellow, and the pods hang dry among them. */
  const jacaranda = (): void => {
    const feather = (x: number, y: number, way: number, long: number, [h, s, l]: Hue): void => {
      const c = Math.cos(way), v = Math.sin(way)
      g.strokeStyle = hsl(h - 16, s, l * 0.8)
      g.lineWidth = 1.6
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + c * long, y + v * long)
      g.stroke()
      for (let t = 0.12; t < 1; t += 0.075) for (const side of [-1, 1]) {
        const w = way + side * 1.05, span = long * 0.34 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.78)), px = x + c * long * t, py = y + v * long * t
        g.strokeStyle = hsl(h + (random() - 0.5) * 12, s, l * (side < 0 ? 1.12 : 0.84) * (0.85 + 0.3 * random()))
        g.lineWidth = 4.4
        g.setLineDash([3.4, 1.7])
        g.beginPath()
        g.moveTo(px, py)
        g.lineTo(px + Math.cos(w) * span, py + Math.sin(w) * span)
        g.stroke()
        g.setLineDash([])
      }
    }
    for (const [n, reach, light] of [[13, 90, 0.6], [11, 60, 0.85], [8, 20, 1.12]] as const) for (let i = 0; i < n; i += 1) {
      const a = ((i + random() * 0.6) / n) * 6.283, r = reach * (0.5 + 0.7 * random())
      twig(0, 0, Math.cos(a) * r, Math.sin(a) * r, 3.6, 'hsl(32 14% 26%)')
      feather(Math.cos(a) * r, Math.sin(a) * r, a + (random() - 0.5) * 0.7, 112 + random() * 36, [random() < 0.25 ? 54 + random() * 8 : 74 + random() * 20, 40, (27 + random() * 10) * light])
    }
    for (let i = 0; i < 7; i += 1) {
      g.fillStyle = hsl(26, 32, 13 + random() * 9)
      g.beginPath()
      g.ellipse((random() - 0.5) * 300, (random() - 0.5) * 300, 11, 13, random() * 3, 0, 7)
      g.fill()
    }
  }
  /** Brushes of needles at the end of every twig, and the light through them. */
  const pine = (): void => bough([13, 11, 8], 205, 'hsl(24 18% 20%)', (x, y, way, share, light) => {
    if (share < 0.45) return
    for (let k = 0; k < 24; k += 1) {
      const a = way + (random() - 0.5) * 2.7, long = 44 * (0.65 + 0.5 * random())
      g.strokeStyle = hsl(84 + random() * 26, 25, (24 + random() * 15) * light)
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long)
      g.stroke()
    }
  }, 4)
  return [orange, orange, plane(0), plane(1), fig, fig, laurel, cypress, frond, dates, jacaranda, pine]
}

/** The pile, for the crowns, and the old flat sheet of four columns by two rows that `furniture.ts` and `scenery.ts` cut their loose cards from. */
export function* paintBoughs(side: number, cell: number): Turns<{ boughs: THREE.DataArrayTexture; flat: THREE.DataTexture }> {
  const canvas = document.createElement('canvas'), sheet = document.createElement('canvas')
  canvas.width = canvas.height = side
  sheet.width = cell * 4
  sheet.height = cell * 2
  const g = canvas.getContext('2d', { willReadFrequently: true })!, flat = sheet.getContext('2d', { willReadFrequently: true })!
  const pile = new Uint8Array(side * side * 4 * SHEETS), paint = painters(g)
  const cells: Partial<Record<number, readonly [number, number]>> = { [SHEET.orange]: [0, 0], [SHEET.orange2]: [0, 1], [SHEET.plane]: [1, 0], [SHEET.plane2]: [1, 1], [SHEET.fig]: [2, 0], [SHEET.cypress]: [2, 1], [SHEET.frond]: [3, 0], [SHEET.dates]: [3, 1] }
  for (const [i, draw] of paint.entries()) {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, side, side)
    g.setTransform(side / 512, 0, 0, side / 512, side / 2, side / 2)
    draw()
    const { data } = g.getImageData(0, 0, side, side)
    fill(data)
    pile.set(data, i * data.length)
    const at = cells[i]
    if (at) flat.drawImage(canvas, at[0] * cell, at[1] * cell, cell, cell)
    yield
  }
  const boughs = new THREE.DataArrayTexture(pile, side, side, SHEETS), loose = flat.getImageData(0, 0, sheet.width, sheet.height).data
  // The hearts of the crowns are papered with them, one next to another.
  boughs.wrapS = boughs.wrapT = THREE.RepeatWrapping
  for (let row = 0; row < 2; row += 1) for (let column = 0; column < 4; column += 1) fill(loose, sheet.width, column * cell, row * cell, cell)
  const old = new THREE.DataTexture(loose, sheet.width, sheet.height)
  wipe(canvas, sheet)
  for (const texture of [boughs, old]) {
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = 4
    texture.needsUpdate = true
  }
  return { boughs: handOverPicture(boughs), flat: old }
}

/** The gaps take the leaves' own average colour: black ones would darken every leaf far away. */
function fill(data: Uint8ClampedArray, width = Math.sqrt(data.length / 4), x0 = 0, y0 = 0, side = width): void {
  let r = 0, g = 0, b = 0, n = 1
  const each = (visit: (at: number) => void): void => { for (let y = y0; y < y0 + side; y += 1) for (let x = x0; x < x0 + side; x += 1) visit((y * width + x) * 4) }
  each((at) => { if (data[at + 3]! > 127) { r += data[at]!; g += data[at + 1]!; b += data[at + 2]!; n += 1 } })
  each((at) => { if (data[at + 3]! < 12) { data[at] = r / n; data[at + 1] = g / n; data[at + 2] = b / n } })
}
