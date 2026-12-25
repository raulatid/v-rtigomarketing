/**
 * Neon: a line on paper turned into a glass tube with light in it, and the glow it leaves in the air, worked out once and
 * kept as a picture. Everything in heights of a capital.
 */
import * as THREE from 'three'
import type { Spot } from './signLetters'

/** How glass goes round a corner: it cannot be folded. */
const BEND = 0.055
/** Sides of the tube. */
const SIDES = 6
/** The glow: air round a word, points of the picture per capital, and how far each of its two halves spreads, in points. */
export const AIR = 0.95
const FINE = 20, NEAR = 3, WIDE = 13
/** What a point of the picture can hold: two tubes that cross are brighter than one. */
const MOST = 2

/** The same line with its corners taken round. */
export function bent(line: readonly Spot[], by = BEND): Spot[] {
  const out: Spot[] = [line[0]!]
  for (let i = 1; i + 1 < line.length; i += 1) {
    const [a, b, c] = [line[i - 1]!, line[i]!, line[i + 1]!], before = Math.hypot(a[0] - b[0], a[1] - b[1]), after = Math.hypot(c[0] - b[0], c[1] - b[1])
    const [ax, ay, cx, cy] = [(a[0] - b[0]) / before, (a[1] - b[1]) / before, (c[0] - b[0]) / after, (c[1] - b[1]) / after]
    // Nearly straight on: it is part of a curve already.
    if (ax * cx + ay * cy < -0.9) { out.push(b); continue }
    const r = Math.min(by, before / 2, after / 2)
    for (const t of [0, 0.25, 0.5, 0.75, 1]) { const u = (1 - t) ** 2 * r, v = t * t * r; out.push([b[0] + ax * u + cx * v, b[1] + ay * u + cy * v]) }
  }
  out.push(line[line.length - 1]!)
  return out
}

/** Tubes still without a thickness: where the middle of the glass is, and which way its skin lies from there. */
export interface Glass { middle: number[]; skin: number[]; index: number[] }
export function blow(glass: Glass, line: readonly Spot[], x: number): void {
  const { middle, skin, index } = glass, n = line.length, first = middle.length / 3
  const way = (i: number): Spot => { const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  line.forEach(([px, py], i) => {
    const [dx, dy] = way(i)
    for (let k = 0; k < SIDES; k += 1) {
      const a = (k / SIDES) * Math.PI * 2
      middle.push(px + x, py, 0)
      skin.push(-dy * Math.cos(a), dx * Math.cos(a), Math.sin(a))
    }
    if (!i) return
    // Not the three behind: a word always faces whoever reads it.
    for (let k = 0; k < SIDES / 2; k += 1) { const j = (k + 1) % SIDES, a = first + (i - 1) * SIDES; index.push(a + k, a + SIDES + j, a + SIDES + k, a + k, a + j, a + SIDES + j) }
  })
  // Both ends closed, with a tip.
  for (const [i, s] of [[0, -1], [n - 1, 1]] as const) {
    const [dx, dy] = way(i), tip = middle.length / 3, ring = first + i * SIDES
    middle.push(line[i]![0] + x, line[i]![1], 0)
    skin.push(dx * s, dy * s, 0)
    for (let k = 0; k < SIDES; k += 1) { const j = (k + 1) % SIDES; if (s > 0) index.push(ring + j, tip, ring + k); else index.push(ring + k, tip, ring + j) }
  }
}

/** Three goes with a box are as good as a bell. */
function blur(from: Float32Array, w: number, h: number, size: number): Float32Array {
  const half = size >> 1
  let a = from, b: Float32Array = new Float32Array(from.length)
  const pass = (step: number, length: number, lines: number, next: number): void => {
    for (let l = 0; l < lines; l += 1) {
      let sum = 0
      const o = l * next
      for (let i = -half; i < length; i += 1) {
        if (i + half < length) sum += a[o + (i + half) * step]!
        if (i - half - 1 >= 0) sum -= a[o + (i - half - 1) * step]!
        if (i >= 0) b[o + i * step] = sum / size
      }
    }
    ;[a, b] = [b, a === from ? new Float32Array(from.length) : a]
  }
  for (let turn = 0; turn < 3; turn += 1) { pass(1, w, h, w); pass(w, h, w, 1) }
  return a
}

/**
 * The glow of several words, one over another: in red what stays by the glass, in green what fills the air. A word lies
 * from (0, 0), with `AIR` round it; each takes `tall` heights of a capital.
 */
export function glow(words: readonly { lines: readonly (readonly Spot[])[]; wide: number }[], tall: number): { texture: THREE.DataTexture; wide: number; tall: number } {
  const w = Math.ceil((Math.max(...words.map(({ wide }) => wide)) + AIR * 2) * FINE), row = Math.ceil((tall + AIR * 2) * FINE), h = row * words.length
  const data = new Uint8Array(w * h * 4)
  words.forEach(({ lines }, k) => {
    const ink = new Float32Array(w * row)
    for (const line of lines) for (let i = 1; i < line.length; i += 1) {
      const [a, b] = [line[i - 1]!, line[i]!], long = Math.hypot(b[0] - a[0], b[1] - a[1]) * FINE, n = Math.max(1, Math.ceil(long * 2))
      for (let s = 0; s < n; s += 1) {
        const t = (s + 0.5) / n, x = (a[0] + (b[0] - a[0]) * t + AIR) * FINE - 0.5, y = (a[1] + (b[1] - a[1]) * t + AIR) * FINE - 0.5, i0 = Math.floor(x), j0 = Math.floor(y), u = x - i0, v = y - j0
        for (const [i1, j1, share] of [[i0, j0, (1 - u) * (1 - v)], [i0 + 1, j0, u * (1 - v)], [i0, j0 + 1, (1 - u) * v], [i0 + 1, j0 + 1, u * v]] as const) ink[j1 * w + i1]! += (share * long) / n
      }
    }
    ;[NEAR, WIDE].forEach((size, c) => {
      // A long straight tube comes to 1 in its middle.
      const spread = blur(ink, w, row, size), whole = Math.sqrt((2 * Math.PI * (size * size - 1)) / 4)
      for (let i = 0; i < spread.length; i += 1) data[(k * row * w + i) * 4 + c] = Math.min(255, (spread[i]! * whole * 255) / MOST)
    })
  })
  const texture = new THREE.DataTexture(data, w, h)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return { texture, wide: w / FINE, tall: row / FINE }
}
export const GLOW_MOST = MOST
