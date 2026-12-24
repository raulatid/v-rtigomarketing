/**
 * What is written on the belfry, painted here once: on the stone, what three centuries of ringers scratched and daubed, none of which
 * can be read, and two hands of now that can (`belfryHand.ts`); on the bronze, the legends the bells do carry and what they wear on their waist. Red is cut, green is daubed, blue stands out, and over the bronze is
 * what the two hands wrote.
 */
import * as THREE from 'three'
import { seeded } from '../shape'
import type { Turns } from '../turns'
import { write } from './belfryHand'

/** Prayers of the bells of the tower, as they were cast; the last serves for all the others. */
const LEGENDS = [
  '✠ PER · SIGNVM · CRVCIS · DE · INIMICIS · NOSTRIS · LIBERA · NOS · DEVS · NOSTER ·',
  '✠ ECCE · CRVCEM · DOMINI · FVGITE · PARTES · ADVERSAE · VICIT · LEO · DE · TRIBV · IVDA ·',
  '✠ BEATA · CVIVS · BRACHIIS · PRETIVM · PEPENDIT · SAECVLI ·',
  '✠ SANCTA · MARIA · ORA · PRO · NOBIS · ANNO · DOMINI ·',
] as const
const W = 2048, H = 1024

export function* paintMarks(small: boolean): Turns<THREE.DataTexture> {
  const scale = small ? 0.5 : 1, canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = H * scale
  const g = canvas.getContext('2d', { willReadFrequently: true })!, random = seeded(1714), any = (a: number, b: number): number => a + random() * (b - a)
  g.scale(scale, scale)
  g.fillStyle = '#000'
  g.fillRect(0, 0, W, H)
  // Each hand in its own channel, and what crosses adds up.
  g.globalCompositeOperation = 'lighter'
  g.lineCap = g.lineJoin = 'round'
  yield* scratch(g, any, random)
  write(g)
  yield
  g.save()
  g.beginPath()
  g.rect(0, 512, W, 512)
  g.clip()
  yield* legends(g)
  badges(g)
  g.restore()
  yield
  const { data } = g.getImageData(0, 0, canvas.width, canvas.height)
  const texture = new THREE.DataTexture(new Uint8Array(data.buffer), canvas.width, canvas.height)
  canvas.width = canvas.height = 0
  texture.wrapS = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  // The card has it: the page need not keep it too.
  texture.onUpdate = () => { (texture.image as { data: unknown }).data = null }
  return texture
}

function* scratch(g: CanvasRenderingContext2D, any: (a: number, b: number) => number, random: () => number): Turns<void> {
  const cut = (deep: number): string => `rgb(${Math.round(deep * 255)} 0 0)`, daub = (thick: number): string => `rgb(0 ${Math.round(thick * 255)} 0)`
  /** A stroke by a hand that shakes. */
  const line = (points: readonly (readonly [number, number])[]): void => {
    g.beginPath()
    points.forEach(([x, y], i) => { const [a, b] = [x + any(-1.2, 1.2), y + any(-1.2, 1.2)]; if (i) g.lineTo(a, b); else g.moveTo(a, b) })
    g.stroke()
  }
  /** Looks like a signature and is not one: loops, tails and a flourish. */
  const scrawl = (size: number): void => {
    g.beginPath()
    g.moveTo(0, 0)
    let x = 0
    for (let i = 0; i < 4 + random() * 7; i += 1) { const up = random() > 0.7 ? 1.5 : 0.7, w = size * any(0.4, 0.8); g.bezierCurveTo(x + w * 0.2, -size * up, x + w * 0.9, -size * up * 0.8, x + w * 0.5, any(-0.1, 0.2) * size); g.quadraticCurveTo(x + w * 0.6, size * 0.25, (x += w), any(-0.3, 0) * size) }
    if (random() > 0.4) g.bezierCurveTo(x + size, size * 0.6, x - size * 3, size * 0.9, x * 0.2, size * 0.7)
    g.stroke()
  }
  /** Letters of no alphabet: uprights, bars and hooks, as in an inscription that has lost half of itself. */
  const glyphs = (size: number, count: number): void => {
    for (let i = 0; i < count; i += 1) {
      const x = i * size * 0.62, s = Math.floor(random() * 6)
      if (random() < 0.16) continue
      line([[x, 0], [x + any(-2, 2), -size]])
      if (s === 0) line([[x, -size * 0.5], [x + size * 0.36, -size * 0.52]])
      if (s === 1) line([[x, -size], [x + size * 0.34, -size * 0.7], [x, -size * 0.45]])
      if (s === 2) line([[x, 0], [x + size * 0.38, -size]])
      if (s === 3) line([[x - size * 0.16, -size], [x + size * 0.2, -size]])
      if (s === 4) { g.beginPath(); g.arc(x + size * 0.2, -size * 0.5, size * 0.26, 0.6, 5.6); g.stroke() }
    }
  }
  const things: ((s: number) => void)[] = [
    scrawl, (s) => glyphs(s * 0.8, 3 + Math.floor(random() * 5)), (s) => glyphs(s * 0.6, 4 + Math.floor(random() * 6)),
    // A cross on its mound.
    (s) => { line([[0, 0], [0, -s * 2]]); line([[-s * 0.55, -s * 1.4], [s * 0.55, -s * 1.4]]); line([[-s * 0.7, 0], [-s * 0.4, -s * 0.3], [s * 0.4, -s * 0.3], [s * 0.7, 0]]) },
    // Days counted, or bells.
    (s) => { for (let k = 0; k < 2 + random() * 3; k += 1) { for (let i = 0; i < 4; i += 1) line([[k * s * 1.2 + i * s * 0.2, 0], [k * s * 1.2 + i * s * 0.2, -s * 0.8]]); line([[k * s * 1.2 - s * 0.12, -s * 0.15], [k * s * 1.2 + s * 0.75, -s * 0.65]]) } },
    // A heart with its arrow.
    (s) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-s * 1.2, -s * 0.8, -s * 0.5, -s * 1.6, 0, -s); g.bezierCurveTo(s * 0.5, -s * 1.6, s * 1.2, -s * 0.8, 0, 0); g.stroke(); line([[-s * 1.1, -s * 0.2], [s * 1.1, -s * 1.1]]) },
    // A bell.
    (s) => { line([[-s * 0.7, 0], [-s * 0.45, -s * 0.5], [-s * 0.36, -s * 1.1], [0, -s * 1.3], [s * 0.36, -s * 1.1], [s * 0.45, -s * 0.5], [s * 0.7, 0], [-s * 0.7, 0]]); line([[0, 0], [0, s * 0.25]]) },
    // A boat with two sails.
    (s) => { line([[-s, -s * 0.3], [-s * 0.7, 0], [s * 0.7, 0], [s, -s * 0.35], [-s, -s * 0.3]]); for (const k of [-0.35, 0.3]) { line([[k * s, -s * 0.3], [k * s, -s * 1.5]]); line([[k * s, -s * 1.4], [k * s + s * 0.5, -s * 0.55], [k * s, -s * 0.5]]) } },
    // A star made without lifting the hand; a wheel.
    (s) => { line([0, 1, 2, 3, 4, 5].map((i) => { const a = (i * 4 * Math.PI) / 5; return [Math.sin(a) * s * 0.6, -s * 0.6 - Math.cos(a) * s * 0.6] as const })) },
    (s) => { g.beginPath(); g.arc(0, -s * 0.6, s * 0.55, 0, 7); g.stroke(); for (let i = 0; i < 6; i += 1) line([[0, -s * 0.6], [Math.cos(i * 1.047) * s * 0.55, -s * 0.6 + Math.sin(i * 1.047) * s * 0.55]]) },
  ]
  const put = (x: number, y: number, lean: number, draw: () => void): void => {
    // Round the seam as well.
    for (const over of [0, -W, W]) { if (x + over < -260 || x + over > W + 260) continue; g.save(); g.beginPath(); g.rect(0, 0, W, 512); g.clip(); g.translate(x + over, y); g.rotate(lean); draw(); g.restore() }
  }
  for (let i = 0; i < 150; i += 1) {
    if (i % 12 === 11) yield
    const x = any(0, W), y = 470 - 400 * random() ** 0.8, size = any(10, 30) * (random() > 0.9 ? 1.7 : 1), thing = things[Math.floor(random() ** 1.6 * things.length)]!, painted = random() > 0.8, before = random
    g.lineWidth = painted ? any(4, 7) : any(1.6, 3.6)
    g.strokeStyle = painted ? daub(any(0.35, 0.8)) : cut(any(0.45, 1))
    // The same on both sides of the seam only if it does not cross it.
    if (x > 250 && x < W - 250) put(x, y, any(-0.16, 0.16), () => thing(size))
    else if (before() > 0.5) put(x < 250 ? 260 + x : x - 260, y, any(-0.1, 0.1), () => thing(size))
  }
  // Two years that are really there, cut deep.
  g.font = 'italic 34px Georgia, serif'
  g.fillStyle = cut(0.95)
  put(610, 250, -0.05, () => g.fillText('1714', 0, 0))
  put(1500, 300, 0.04, () => g.fillText('1629', 0, 0))
  // Scratches of ladders, ropes and irons.
  for (let i = 0; i < 90; i += 1) { g.lineWidth = any(0.8, 2); g.strokeStyle = cut(any(0.2, 0.55)); const x = any(20, W - 20), y = any(20, 490), a = any(0, 3.1), l = any(20, 130); g.save(); g.beginPath(); g.rect(0, 0, W, 512); g.clip(); line([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.6]]); g.restore() }
}

function* legends(g: CanvasRenderingContext2D): Turns<void> {
  g.textBaseline = 'middle'
  g.fillStyle = 'rgb(0 0 255)'
  for (const [row, legend] of LEGENDS.entries()) {
    // Every letter from a mould of its own: none is quite as high as the next.
    const y = 512 + 96 * row + 48, random = seeded(row + 5), letters = [...legend]
    g.font = '600 74px Georgia, "Times New Roman", serif'
    const wide = letters.map((one) => g.measureText(one).width), share = W / wide.reduce((sum, one) => sum + one, 0)
    let x = 0
    letters.forEach((one, i) => {
      g.save()
      g.translate(x * share, y + (random() - 0.5) * 5)
      g.rotate((random() - 0.5) * 0.05)
      g.scale(share * (0.97 + random() * 0.05), 1 + random() * 0.05)
      g.fillText(one, 0, 2)
      g.restore()
      x += wide[i]!
    })
    yield
  }
}

/** Eight squares of 256 by 128: six for a waist, tassels in the last two. They are drawn twice as wide as they are seen. */
function badges(g: CanvasRenderingContext2D): void {
  const draw: ((g: CanvasRenderingContext2D) => void)[] = [
    // A cross on three steps, with pearls at its ends.
    (c) => { c.fillRect(-5, -50, 10, 78); c.fillRect(-28, -30, 56, 9); for (let i = 0; i < 3; i += 1) c.fillRect(-14 - i * 12, 28 + i * 9, 28 + i * 24, 7); for (const [x, y] of [[0, -55], [-33, -25], [33, -25]] as const) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill() } },
    // A vase of lilies.
    (c) => { c.beginPath(); c.moveTo(-14, 10); c.quadraticCurveTo(-26, 34, -8, 48); c.lineTo(8, 48); c.quadraticCurveTo(26, 34, 14, 10); c.fill(); c.lineWidth = 4; for (const [x, y] of [[-24, -34], [0, -48], [24, -34]] as const) { c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(x * 0.2, -14, x, y); c.stroke(); c.beginPath(); c.ellipse(x, y - 4, 9, 11, 0, 0, 7); c.fill() } },
    // The letters of Mary, one over another, under a crown.
    (c) => { c.font = '600 58px Georgia, serif'; c.textAlign = 'center'; c.fillText('M', 0, 14); c.fillText('A', 0, 14); c.fillRect(-26, -36, 52, 6); for (const x of [-22, 0, 22]) { c.beginPath(); c.moveTo(x - 9, -36); c.lineTo(x, -56); c.lineTo(x + 9, -36); c.fill() } },
    // A cross of stars.
    (c) => { for (const [x, y] of [[0, -48], [0, -28], [-20, -28], [20, -28], [-38, -28], [38, -28], [0, -8], [0, 12], [0, 32], [0, 50]] as const) { c.beginPath(); for (let i = 0; i < 10; i += 1) { const a = (i * Math.PI) / 5, r = i % 2 ? 4 : 10; c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r) } c.fill() } },
    // A sun with a face of light.
    (c) => { c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); c.lineWidth = 5; for (let i = 0; i < 16; i += 1) { const a = (i * Math.PI) / 8, r = i % 2 ? 40 : 52; c.beginPath(); c.moveTo(Math.cos(a) * 27, Math.sin(a) * 27); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke() } },
    // A cross with crutches in its frame.
    (c) => { c.fillRect(-4, -36, 8, 72); c.fillRect(-32, -4, 64, 8); for (const [x, y, w, h] of [[-14, -40, 28, 7], [-14, 33, 28, 7], [-36, -14, 7, 28], [29, -14, 7, 28]] as const) c.fillRect(x, y, w, h); c.lineWidth = 3; c.strokeRect(-46, -54, 92, 108) },
  ]
  g.fillStyle = g.strokeStyle = 'rgb(0 0 255)'
  draw.forEach((one, i) => { g.save(); g.translate(i * 256 + 128, 960); g.scale(2, 1); one(g); g.restore() })
  // Tassels and leaves that hang from a cord, eight to the repeat.
  g.save()
  g.translate(1536, 896)
  for (let i = 0; i < 8; i += 1) {
    const x = i * 64 + 32, long = i % 2 ? 66 : 112
    g.beginPath()
    g.moveTo(x - 26, 4)
    g.quadraticCurveTo(x, 34, x + 26, 4)
    g.lineWidth = 6
    g.stroke()
    g.beginPath()
    g.ellipse(x, long * 0.5, i % 2 ? 9 : 13, long * 0.42, 0, 0, 7)
    g.fill()
  }
  g.restore()
}
