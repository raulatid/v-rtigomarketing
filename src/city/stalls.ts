/**
 * The stalls of the Christmas markets, and who stops before them. No two alike:
 * chalets of boards, stands under a striped awning, white marquees, the long
 * counter of whoever fries and the drum where chestnuts roast. Nothing is
 * written on any of them.
 */
import * as THREE from 'three'
import { ball, box, type Colour, own, type Paint, part, rod, seeded, weld } from './shape'

type At = readonly [number, number, number]
export type Trade = 'toys' | 'clay' | 'baubles' | 'sweets' | 'wool' | 'candles' | 'flowers' | 'wicker'
export type Shape = 'chalet' | 'cross' | 'awning' | 'marquee' | 'fryer' | 'chestnuts'
/** `turn`: its counter looks along (sin, cos) of it. */
export interface Stall { x: number; z: number; turn: number; shape: Shape; trade: Trade; cloth?: Colour; y?: number }

const IRON: Colour = [0.02, 0.02, 0.022], CREAM: Colour = [0.62, 0.56, 0.46], RED: Colour = [0.42, 0.02, 0.025], PINE: Colour = [0.03, 0.13, 0.05], NAVY: Colour = [0.03, 0.06, 0.2], OCHRE: Colour = [0.55, 0.3, 0.05]
export const CLOTHS = { red: RED, pine: PINE, navy: NAVY, ochre: OCHRE } as const
const WOODS: readonly Colour[] = [[0.2, 0.105, 0.05], [0.27, 0.155, 0.08], [0.14, 0.066, 0.03]]
const ROOFS: readonly Colour[] = [[0.26, 0.035, 0.03], [0.12, 0.065, 0.035], [0.04, 0.1, 0.055], [0.07, 0.08, 0.1]]
/** Behind the counter, and the strip of leds under the eaves. */
const INSIDE: Paint = { colour: [1, 0.62, 0.28], burn: 0.8 }, LEDS: Paint = { colour: [1, 0.76, 0.45], burn: 0.95 }

/** What lies on a stall is warm from below: the snow melts off it, all but some. */
function thaw(geometry: THREE.BufferGeometry, up: number): THREE.BufferGeometry {
  const n = geometry.getAttribute('normal')
  for (let i = 0; i < n.count; i += 1) if (n.getY(i) > up) {
    const x = n.getX(i), z = n.getZ(i), l = Math.hypot(x, z), side = Math.sqrt(1 - up * up)
    n.setXYZ(i, l > 0.05 ? (x / l) * side : 0, up, l > 0.05 ? (z / l) * side : side)
  }
  return geometry
}

class Model {
  readonly shell: THREE.BufferGeometry[] = []
  readonly wares: THREE.BufferGeometry[] = []
  constructor(readonly random: () => number) {}
  put(solid: THREE.BufferGeometry, paint: Colour | Paint, at: At, turn: At = [0, 0, 0], scale: At = [1, 1, 1]): void { this.shell.push(thaw(part(solid, paint, { at, turn, scale }), 0.5)) }
  /** Some of the snow stays on it. */
  roof(solid: THREE.BufferGeometry, paint: Colour | Paint, at: At, turn: At = [0, 0, 0]): void { this.shell.push(thaw(part(solid, paint, { at, turn }), 0.62 + 0.08 * this.random())) }
  ware(solid: THREE.BufferGeometry, paint: Colour | Paint, at: At, turn: At = [0, 0, 0], scale: At = [1, 1, 1]): void { this.wares.push(thaw(part(solid, paint, { at, turn, scale }), 0.5)) }
}
const cone = (r: number, h: number, sides = 6): THREE.BufferGeometry => new THREE.ConeGeometry(r, h, sides, 1, true)
const pipe = (r0: number, r1: number, h: number, sides: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r0, r1, h, sides, 1, true)
const shade = ([r, g, b]: Colour, by: number): Colour => [r * by, g * by, b * by]

const BRIGHT: readonly Colour[] = [[0.5, 0.03, 0.03], [0.03, 0.12, 0.42], [0.62, 0.42, 0.04], [0.04, 0.26, 0.1], [0.5, 0.12, 0.3], [0.05, 0.3, 0.38]]
const GOLD: Colour = [0.62, 0.4, 0.1], CLAY: Colour = [0.36, 0.15, 0.11], STRAW: Colour = [0.4, 0.28, 0.15]
/** Painted face by face: `of` sees the middle of each, in the solid's own measures; `tone`, every corner, for what shades off. */
function dyed(m: Model, solid: THREE.BufferGeometry, at: At, turn: At, of: (x: number, y: number, z: number) => Colour, tone: (y: number) => number = () => 1): void {
  const flat = solid.index ? solid.toNonIndexed() : solid, p = flat.getAttribute('position'), whole = part(flat, CREAM, { at, turn }), c = whole.getAttribute('aColor')
  for (let i = 0; i < p.count; i += 3) {
    const mid = (k: 'getX' | 'getY' | 'getZ'): number => (p[k](i) + p[k](i + 1) + p[k](i + 2)) / 3, [r, g, b] = of(mid('getX'), mid('getY'), mid('getZ'))
    for (let k = 0; k < 3; k += 1) { const t = tone(p.getY(i + k)); c.setXYZW(i + k, r * t, g * t, b * t, 0) }
  }
  m.wares.push(thaw(whole, 0.5))
}
/** Blown glass: it holds the sky above, the snow below and a dark line between them, and the lamps of the stall in one long glint. */
function bauble(m: Model, r: number, hue: Colour, [x, y, z]: At, look: number, fine: boolean): void {
  const second = look % 5 === 4 ? CREAM : GOLD
  dyed(m, ball(r, fine ? 16 : 9, fine ? 12 : 6), [x, y + r, z], [0.25 * (m.random() - 0.5), m.random() * 6.28, 0], (a, b, c) => {
    const h = b / r, turn = Math.atan2(c, a) / Math.PI, on = look % 5 === 1 ? Math.abs(h) < 0.2 : look % 5 === 2 ? Math.abs(Math.abs(h) - 0.42) < 0.12 : look % 5 === 4 ? Math.floor((turn + 1) * 4) % 2 === 0 : false
    return on ? second : hue
  }, (b) => (b > 0 ? 0.6 + 0.85 * (b / r) ** 1.5 : 0.6 - 0.45 * (b / r)))
  const spark: Paint = { colour: [1, 0.85, 0.62], burn: 1.1 }
  m.ware(new THREE.SphereGeometry(r * 1.02, fine ? 4 : 2, 1, 0.95, 0.75, 0.72, 0.2), spark, [x, y + r, z])
  if (fine) m.ware(new THREE.SphereGeometry(r * 1.02, 1, 1, 2.05, 0.22, 1.15, 0.2), { colour: [0.6, 0.72, 1], burn: 0.35 }, [x, y + r, z])
  m.ware(pipe(r * 0.2, r * 0.24, r * 0.24, 7), GOLD, [x, y + r * 2.06, z])
}
/** Leaves of a poinsettia, two rounds of them, each a lozenge that droops at its point. */
function star(m: Model, r: number, paint: Colour, [x, y, z]: At, from: number): void {
  const n = 7, at: number[] = []
  for (let k = 0; k < n; k += 1) {
    const a = from + (k / n) * 6.283, c = Math.cos(a), s = Math.sin(a), w = r * 0.24
    const tip = [c * r, -r * 0.25, s * r], left = [c * r * 0.5 - s * w, r * 0.05, s * r * 0.5 + c * w], right = [c * r * 0.5 + s * w, r * 0.05, s * r * 0.5 - c * w]
    at.push(0, 0, 0, ...left, ...tip, 0, 0, 0, ...tip, ...right)
  }
  const leaves = new THREE.BufferGeometry()
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  leaves.computeVertexNormals()
  m.ware(leaves, paint, [x, y, z])
}
const pot = (r: number, h: number): THREE.BufferGeometry => new THREE.LatheGeometry([[0.62, 0], [0.9, 0.82], [1.06, 0.82], [1.06, 1], [0.86, 1], [0.8, 0.86]].map(([a, b]) => new THREE.Vector2(a! * r, b! * h)), 11)

/** One piece on the counter, `n` being which: from a thumb to a forearm across. No brown of theirs is that of boards (`PROP_FRAGMENT`). */
function piece(m: Model, trade: Trade, n: number, [x, y, z]: At, fine = false): void {
  const { random } = m, turn = random() * 6.28, hue = BRIGHT[Math.floor(random() * BRIGHT.length)]!, big = 0.72 + 0.6 * random(), around = fine ? 12 : 7
  if (trade === 'toys') {
    const what = n % 6
    if (what === 0) { // a bear, that looks at whoever passes
      const fur: Colour = n % 4 ? [0.29, 0.19, 0.105] : [0.5, 0.42, 0.32], pale = shade(fur, 1.45), face = 0.5 * (random() - 0.5), k = 0.8 + 0.4 * random(), c = Math.cos(face), s = Math.sin(face)
      const put = (solid: THREE.BufferGeometry, paint: Colour, [a, b, d]: At, scale: At = [1, 1, 1]): void => m.ware(solid.scale(k, k, k), paint, [x + (a * c + d * s) * k, y + b * k, z + (d * c - a * s) * k], [0, face, 0], scale)
      put(ball(0.12, around, fine ? 9 : 5), fur, [0, 0.12, 0], [1, 1.08, 0.88]); put(ball(0.092, around, fine ? 8 : 5), fur, [0, 0.31, 0.01])
      for (const e of [-1, 1]) { put(ball(0.034, fine ? 7 : 4, fine ? 5 : 3), fur, [e * 0.068, 0.385, 0]); put(ball(0.045, fine ? 7 : 4, fine ? 5 : 3), pale, [e * 0.09, 0.045, 0.1]); if (fine) { put(ball(0.038, 7, 5), fur, [e * 0.115, 0.17, 0.05], [0.9, 1.6, 0.9]); put(ball(0.01, 4, 3), IRON, [e * 0.032, 0.335, 0.094]) } }
      if (fine) { put(ball(0.038, 8, 5), pale, [0, 0.29, 0.085]); put(ball(0.013, 5, 4), IRON, [0, 0.3, 0.122]); put(pipe(0.075, 0.09, 0.045, 10), hue, [0, 0.225, 0]) }
    } else if (what === 1) { const r = 0.09 + 0.06 * random(); dyed(m, ball(r, fine ? 18 : 12, fine ? 10 : 6), [x, y + r, z], [0.5, turn, 0.3], (a, _b, c) => (Math.floor((Math.atan2(c, a) / Math.PI + 1) * 3) % 2 ? hue : [0.6, 0.55, 0.45])) }
    else if (what === 2) { for (const [k, w] of [[0, 0.17], [1, 0.13], [2, 0.095]] as const) m.ware(box(w, w, w), BRIGHT[(n + k * 2) % 6]!, [x + 0.02 * k * (random() - 0.5), y + [0.085, 0.235, 0.3475][k]!, z], [0, turn + k * 0.7, 0]) }
    else if (what === 3) { // an engine of painted wood
      const c = Math.cos(turn), s = Math.sin(turn), put = (solid: THREE.BufferGeometry, paint: Colour, [a, b, d]: At, lean: At = [0, turn, 0]): void => m.ware(solid, paint, [x + a * c + d * s, y + b, z + d * c - a * s], lean)
      put(box(0.34, 0.05, 0.13), shade(hue, 0.7), [0, 0.07, 0]); put(box(0.13, 0.15, 0.12), hue, [-0.1, 0.17, 0]); put(box(0.16, 0.025, 0.15), GOLD, [-0.1, 0.255, 0]); put(box(0.19, 0.09, 0.09), shade(hue, 0.85), [0.065, 0.14, 0]); put(pipe(0.028, 0.018, 0.08, 7), GOLD, [0.11, 0.22, 0])
      for (const a of [-0.11, 0.02, 0.12]) for (const d of [-0.07, 0.07]) put(new THREE.CylinderGeometry(0.038, 0.038, 0.018, fine ? 10 : 6).rotateX(Math.PI / 2), IRON, [a, 0.04, d])
    } else if (what === 4) { // a drum
      const r = 0.1 * big, h = 0.14 * big
      dyed(m, new THREE.CylinderGeometry(r, r, h, around, 3, true), [x, y + h / 2, z], [0, turn, 0], (_a, b) => (Math.abs(b) > h * 0.17 ? GOLD : hue)); m.ware(new THREE.CircleGeometry(r, around).rotateX(-Math.PI / 2), CREAM, [x, y + h, z])
    } else { // tops, one spinning
      const r = 0.07 * big
      dyed(m, new THREE.LatheGeometry([[0.004, 0], [0.25, 0.35], [1, 1], [0.95, 1.2], [0.3, 1.5], [0.14, 1.6], [0.12, 2.3], [0, 2.32]].map(([a, b]) => new THREE.Vector2(a! * r, b! * r)), around), [x, y, z], [0.18, turn, 0.1], (_a, b) => (Math.floor(b / r * 2.2) % 2 ? hue : [0.6, 0.45, 0.2]))
    }
  } else if (trade === 'clay') { // figures of the crib, and pots
    const robe = ([[0.32, 0.08, 0.07], [0.09, 0.12, 0.24], [0.4, 0.31, 0.2], [0.17, 0.17, 0.14], [0.12, 0.2, 0.12]] as const)[n % 5]!
    if (n % 4 === 3) {
      const h = 0.13 + 0.17 * random()
      dyed(m, new THREE.LatheGeometry([[0.3, 0], [0.62, 0.2], [0.66, 0.42], [0.44, 0.72], [0.26, 0.82], [0.36, 1], [0.24, 0.98]].map(([a, b]) => new THREE.Vector2(a! * h * 0.62, b! * h)), around), [x, y, z], [0, turn, 0], (_a, b) => (b > h * 0.32 && b < h * 0.55 ? hue : CLAY))
    } else {
      const h = 0.16 + 0.17 * random(), skin: Colour = [0.4, 0.27, 0.19], face = 0.7 * (random() - 0.5)
      m.ware(new THREE.LatheGeometry([[0.27, 0], [0.24, 0.12], [0.18, 0.45], [0.2, 0.68], [0.12, 0.78], [0.05, 0.82]].map(([a, b]) => new THREE.Vector2(a! * h, b! * h)), around), robe, [x, y, z], [0, face, 0], [1, 1, 0.8])
      m.ware(ball(h * 0.1, fine ? 9 : 5, fine ? 7 : 4), skin, [x, y + h * 0.88, z + h * 0.02]); m.ware(new THREE.SphereGeometry(h * 0.12, fine ? 9 : 5, 4, 0, 6.28, 0, 1.5), n % 3 ? shade(robe, 0.55) : CREAM, [x, y + h * 0.89, z - h * 0.01], [-0.4, 0, 0])
      if (fine) { for (const e of [-1, 1]) m.ware(pipe(h * 0.045, h * 0.06, h * 0.3, 6), robe, [x + e * h * 0.16, y + h * 0.56, z + h * 0.1], [-0.9, 0, e * 0.25]); if (n % 3 === 1) m.ware(pipe(0.005, 0.005, h * 1.05, 4), [0.2, 0.14, 0.08], [x + h * 0.24, y + h * 0.52, z + h * 0.18]) }
    }
  } else if (trade === 'baubles') {
    const paint = n % 4 === 0 ? GOLD : n % 7 === 3 ? ([0.5, 0.52, 0.56] as const) : hue
    bauble(m, 0.055 + 0.065 * random() ** 1.5, paint, [x, y, z], n, fine)
    // Small ones lie between the big.
    if (fine) for (let k = 0; k < 2; k += 1) bauble(m, 0.028 + 0.014 * random(), BRIGHT[(n + k * 3) % 6]!, [x + 0.12 + 0.04 * random(), y, z + (k - 0.5) * 0.15], 0, false)
  } else if (trade === 'sweets') {
    if (n % 4 === 0) { // a tray of buns under their sugar
      m.ware(box(0.42, 0.03, 0.3), [0.45, 0.44, 0.42], [x, y + 0.02, z])
      for (let k = 0; k < 8; k += 1) dyed(m, ball(0.05 + 0.008 * random(), fine ? 9 : 6, fine ? 6 : 4).scale(1, 0.72, 1), [x - 0.15 + (k % 4) * 0.1, y + 0.065, z - 0.07 + Math.floor(k / 4) * 0.14], [0, k, 0], (_a, b) => (b > 0.014 ? [0.62, 0.56, 0.46] : [0.42, 0.28, 0.13]))
    } else if (n % 4 === 1) { // boxes with a ribbon
      let up = y
      for (let k = 0; k < 3; k += 1) { const h = 0.05 + 0.03 * random(), w = 0.26 - k * 0.03; m.ware(box(w, h, w * 0.72), BRIGHT[(n + k * 2) % 6]!, [x, up + h / 2, z], [0, k * 0.2, 0]); m.ware(box(0.022, h + 0.004, w * 0.72 + 0.006), GOLD, [x, up + h / 2, z], [0, k * 0.2, 0]); up += h }
    } else { // a jar, full
      const r = 0.06 + 0.03 * random(), h = 0.16 + 0.1 * random(), other = BRIGHT[(n + 2) % 6]!
      dyed(m, new THREE.CylinderGeometry(r, r, h, around, fine ? 8 : 2, true), [x, y + h / 2, z], [0, turn, 0], (a, b, c) => { const q = Math.abs(Math.sin(Math.floor((Math.atan2(c, a) / Math.PI + 1) * around * 0.5) * 12.98 + Math.floor((b / h + 0.5) * 8) * 78.2 + n) * 437.5) % 1; return b > h * 0.36 ? [0.36, 0.4, 0.44] : shade(q < 0.4 ? hue : q < 0.75 ? other : CREAM, 0.75 + 0.5 * ((q * 7) % 1)) })
      m.ware(rod(r * 0.8, r * 0.86, 0.045, around), n % 3 ? GOLD : [0.5, 0.5, 0.5], [x, y + h + 0.022, z])
      m.ware(new THREE.CylinderGeometry(r * 1.02, r * 1.02, h * 0.62, 1, 1, true, -0.75, 0.2), { colour: [1, 0.86, 0.66], burn: 0.6 }, [x, y + h * 0.5, z])
    }
  } else if (trade === 'wool') {
    if (n % 4 === 3) { // a hat, with its ball
      const r = 0.1 * big
      dyed(m, new THREE.SphereGeometry(r, around, fine ? 7 : 4, 0, 6.28, 0, 1.6).scale(1, 1.15, 1), [x, y + 0.03, z], [0, turn, 0], (_a, b) => (Math.floor((b / r) * 5) % 2 ? hue : shade(hue, 0.6))); m.ware(pipe(r * 1.04, r * 1.04, 0.05, around), CREAM, [x, y + 0.03, z]); m.ware(ball(r * 0.32, fine ? 8 : 5, 5), CREAM, [x, y + 0.03 + r * 1.32, z])
    } else for (let k = 0, up = y; k <= n % 4; k += 1) { const h = 0.045 + 0.03 * random(), paint = (n + k) % 3 ? BRIGHT[(n * 5 + k * 3) % 6]! : CREAM; dyed(m, new THREE.BoxGeometry(0.27, h, 0.21, fine ? 7 : 3, 1, 1), [x, up + h / 2, z], [0, 0.35 * (random() - 0.5), 0], (a) => ((n + k) % 2 && Math.floor((a + 0.135) / 0.039) % 3 === 0 ? CREAM : paint)); up += h }
  } else if (trade === 'candles') {
    const h = 0.05 + 0.24 * random() ** 1.4, r = 0.055 - 0.09 * h + 0.012 * random(), wax = n % 3 === 0 ? hue : n % 3 === 1 ? CREAM : ([0.55, 0.38, 0.2] as const)
    // The flame shines through the top of it.
    dyed(m, new THREE.CylinderGeometry(r, r * 1.05, h, around, 3), [x, y + h / 2, z], [0, turn, 0], (_a, b) => shade(wax, b > h * 0.16 ? 1.5 : 0.95)); m.ware(new THREE.ConeGeometry(0.014, 0.06, fine ? 7 : 4), { colour: [1, 0.62, 0.22], burn: 2.2 }, [x, y + h + 0.04, z])
    if (fine && n % 2) { const g = 0.028, k = 0.035 + 0.03 * random(); m.ware(new THREE.CylinderGeometry(g, g * 0.9, k, 9), hue, [x + 0.12, y + k / 2, z + 0.05]); m.ware(new THREE.ConeGeometry(0.01, 0.045, 5), { colour: [1, 0.62, 0.22], burn: 2.2 }, [x + 0.12, y + k + 0.026, z + 0.05]) }
  } else if (trade === 'flowers') {
    const r = 0.075 * big, h = 0.13 * big, bloom: Colour = n % 5 === 4 ? [0.6, 0.53, 0.44] : n % 5 === 2 ? [0.52, 0.14, 0.2] : [0.5, 0.012, 0.02]
    m.ware(pot(r, h), n % 3 ? CLAY : GOLD, [x, y, z])
    star(m, 0.2 * big, PINE, [x, y + h * 1.3, z], turn); star(m, 0.19 * big, bloom, [x, y + h * 1.62, z], turn + 0.4)
    if (fine) { star(m, 0.12 * big, shade(bloom, 1.3), [x, y + h * 1.8, z], turn); m.ware(ball(0.018, 5, 3), GOLD, [x, y + h * 1.85, z]) }
  } else {
    const r = (0.11 + 0.08 * random()) * 1.05, h = r * (0.7 + 0.5 * random()), rows = fine ? 5 : 3
    dyed(m, new THREE.CylinderGeometry(r, r * 0.72, h, fine ? 18 : 9, rows, true), [x, y + h / 2, z], [0, turn, 0], (a, b, c) => shade(STRAW, (Math.floor((Math.atan2(c, a) / Math.PI + 1) * 9) + Math.floor((b / h + 0.5) * rows)) % 2 ? 1.2 : 0.7))
    m.ware(new THREE.TorusGeometry(r, 0.012, 4, around).rotateX(Math.PI / 2), shade(STRAW, 0.85), [x, y + h, z]); m.ware(new THREE.CircleGeometry(r * 0.95, around).rotateX(-Math.PI / 2), shade(STRAW, 0.25), [x, y + h * 0.75, z])
    if (n % 3) m.ware(new THREE.TorusGeometry(r * 0.94, 0.011, 4, fine ? 12 : 7, Math.PI), STRAW, [x, y + h, z], [0, turn, 0])
  }
}
/** Every counter is as wide as the next, and as far out. */
const WIDE = 2.8, FRONT = 1.42
/** What is for sale, to be seen from arm's length: the counter and the crates before it, full. */
export function raiseWares(trade: Trade): THREE.BufferGeometry {
  const m = new Model(seeded(trade.length * 97 + trade.charCodeAt(1))), few = trade === 'flowers' || trade === 'wicker', n = Math.round(WIDE / (trade === 'baubles' || trade === 'candles' ? 0.25 : few ? 0.4 : 0.32)), crates = few ? 4 : 3
  for (let i = 0; i < n; i += 1) for (const row of [0, 1]) if (m.random() > 0.1) piece(m, trade, i + row * 3, [((i + 0.5) / n - 0.5) * WIDE + 0.08 * (m.random() - 0.5), 1.03, FRONT - 0.15 - 0.27 * row + 0.05 * (m.random() - 0.5)], row === 0)
  for (let i = 0; i < crates; i += 1) {
    const x = ((i + 0.5) / crates - 0.5) * (WIDE - 0.3)
    m.ware(box(0.62, 0.3, 0.42), WOODS[1]!, [x, 0.27, FRONT + 0.36], [0.22, 0, 0])
    for (const s of [-0.17, 0.17]) piece(m, trade, i * 2 + (s > 0 ? 1 : 0), [x + s, 0.43, FRONT + 0.36], true)
  }
  return weld(m.wares)
}
/** The same counter from across the river: lumps, some of the colour of what is sold there. */
export function raiseHeap(): THREE.BufferGeometry {
  const m = new Model(seeded(5))
  for (let i = 0; i < 18; i += 1) {
    const w = 0.13 + 0.12 * m.random(), h = 0.12 + 0.14 * m.random(), at: At = [((i % 9) + 0.5) * (WIDE / 9) - WIDE / 2, 1.03 + h / 2, FRONT - 0.15 - (i > 8 ? 0.28 : 0)], paint = i % 3 === 2 ? BRIGHT[i % 6]! : own(0.7 + 0.6 * m.random())
    m.ware(i % 2 ? box(w, h, w) : pipe(w * 0.35, w * 0.6, h, 6), paint, at, [0, i, 0])
  }
  for (const x of [-0.85, 0, 0.85]) { m.ware(box(0.62, 0.3, 0.42), WOODS[1]!, [x, 0.27, FRONT + 0.36], [0.22, 0, 0]); for (const s of [-0.16, 0.16]) m.ware(box(0.2, 0.16, 0.24), own(s > 0 ? 1 : 0.75), [x + s, 0.48, FRONT + 0.36], [0, x + s, 0]) }
  return weld(m.wares)
}
/** What each trade looks like from there. */
export const TINT: Readonly<Record<Trade, Colour>> = { toys: [0.45, 0.2, 0.12], clay: CLAY, baubles: [0.5, 0.12, 0.1], sweets: [0.5, 0.36, 0.22], wool: [0.45, 0.38, 0.36], candles: [0.58, 0.45, 0.28], flowers: [0.48, 0.03, 0.03], wicker: STRAW }

/** Boards on every side, a hatch propped up over the counter, and a door behind with its little lit pane. */
function hut(m: Model, wood: Colour, trade: Trade): void {
  m.put(box(3, 2.35, 0.07), wood, [0, 1.18, -1.04])
  for (const s of [-1, 1]) { m.put(box(0.07, 2.35, 2.1), wood, [s * 1.46, 1.18, 0]); m.put(box(0.13, 2.4, 0.13), shade(wood, 0.7), [s * 1.45, 1.2, 1.03]) }
  m.put(box(2.86, 0.95, 0.07), shade(wood, 1.15), [0, 0.48, 1.0])
  m.put(new THREE.PlaneGeometry(2.8, 1.3), INSIDE, [0, 1.62, -0.98])
  m.put(box(2.5, 0.05, 0.3), wood, [0, 1.62, -0.8])
  m.put(box(3.1, 0.07, 0.62), shade(wood, 1.3), [0, 0.99, 1.14])
  m.put(box(2.5, 0.06, 0.06), LEDS, [0, 2.22, 0.94])
  m.put(box(2.84, 0.05, 0.98), wood, [0, 2.36, 1.5], [0.32, 0, 0])
  m.put(new THREE.PlaneGeometry(0.85, 1.9), shade(wood, 0.6), [0.7, 0.98, -1.09], [0, Math.PI, 0])
  m.put(new THREE.PlaneGeometry(0.55, 0.42), INSIDE, [-0.65, 1.6, -1.09], [0, Math.PI, 0])
  for (let i = 0; i < 5; i += 1) piece(m, trade, i, [(i - 2) * 0.52, 1.66, -0.78])
}
/** Two slopes as thick as a hand, their edges board: `along` says which way the ridge runs. */
function pitched(m: Model, tile: Colour, along: 'x' | 'z', rise = 0.56): void {
  const half = along === 'x' ? 1.34 : 1.76, long = along === 'x' ? 3.5 : 2.75, l = Math.hypot(half, half * rise), angle = Math.atan(rise), y = 2.36 + (half * rise) / 2
  for (const s of [-1, 1]) {
    if (along === 'x') m.roof(box(long, 0.1, l + 0.04), tile, [0, y, (s * half) / 2], [s * angle, 0, 0])
    else m.roof(box(l + 0.04, 0.1, long), tile, [(s * half) / 2, y, 0], [0, 0, -s * angle])
  }
  const gable = new THREE.Shape([[-half + 0.3, 0], [half - 0.3, 0], [0, (half - 0.3) * rise]].map(([x, h]) => new THREE.Vector2(x, h)))
  for (const s of [-1, 1]) m.put(new THREE.ShapeGeometry(gable), WOODS[1]!, along === 'x' ? [s * 1.46, 2.34, 0] : [0, 2.34, s * 1.03], [0, along === 'x' ? Math.PI / 2 : 0, 0])
}
/** Cloth with the lamp under it: it lets some of the light through. */
const lit = (colour: Colour, burn = 0.2): Paint => ({ colour, burn })
function striped(m: Model, colour: Colour, wide: number, z0: number, y0: number, z1: number, y1: number): void {
  const n = Math.round(wide / 0.42), w = wide / n, l = Math.hypot(z1 - z0, y1 - y0), angle = Math.atan2(y0 - y1, z1 - z0)
  for (let i = 0; i < n; i += 1) {
    const paint = lit(i % 2 ? CREAM : shade(colour, 1.25), 0.22), x = (i + 0.5) * w - wide / 2
    m.roof(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), paint, [x, (y0 + y1) / 2, (z0 + z1) / 2], [angle, 0, 0])
    m.put(new THREE.CircleGeometry(w / 2, 5, Math.PI, Math.PI), paint, [x, y1 - 0.1, z1])
    m.put(new THREE.PlaneGeometry(w, 0.12), paint, [x, y1 - 0.05, z1])
  }
}

function build(stall: Stall, m: Model, i: number): void {
  const { shape, trade } = stall, wood = WOODS[i % 3]!, cloth = stall.cloth ?? RED
  if (shape === 'chalet' || shape === 'cross') {
    hut(m, wood, trade)
    pitched(m, ROOFS[i % 4]!, shape === 'cross' ? 'x' : 'z')
  } else if (shape === 'awning') {
    for (const s of [-1, 1]) { m.put(box(0.07, 2.9, 0.07), IRON, [s * 1.5, 1.45, -0.95]); m.put(box(0.07, 2.2, 0.07), IRON, [s * 1.5, 1.1, 1.3]) }
    m.put(box(3, 2.7, 0.05), shade(cloth, 0.8), [0, 1.35, -0.97])
    m.put(new THREE.PlaneGeometry(2.9, 1.2), lit([1, 0.7, 0.38], 0.5), [0, 1.75, -0.92])
    m.put(box(3, 0.9, 0.05), shade(cloth, 0.9), [0, 0.5, 0.95])
    m.put(box(3.1, 0.07, 0.75), WOODS[1]!, [0, 0.99, 1.06])
    for (const y of [1.45, 1.95]) { m.put(box(2.8, 0.04, 0.3), WOODS[1]!, [0, y, -0.76]); for (let k = 0; k < 7; k += 1) piece(m, trade, k + (y > 1.5 ? 3 : 0), [(k - 3) * 0.4, y + 0.02, -0.74]) }
    m.put(box(2.8, 0.05, 0.05), LEDS, [0, 2.32, 0.9])
    striped(m, cloth, 3.36, -1.05, 2.98, 1.62, 2.24)
  } else if (shape === 'marquee') {
    for (const x of [-1.5, 1.5]) for (const z of [-1.15, 1.15]) m.put(rod(0.045, 0.045, 2.3, 5), [0.5, 0.5, 0.5], [x, 1.15, z])
    // Four slopes that sag to a point, and a skirt all round.
    const rows: readonly (readonly [number, number])[] = [[1, 2.25], [0.52, 2.72], [0.2, 3.25], [0, 3.75]]
    for (let k = 0; k + 1 < rows.length; k += 1) {
      const [r0, y0] = rows[k]!, [r1, y1] = rows[k + 1]!
      m.roof(new THREE.CylinderGeometry(r1 * Math.SQRT2, r0 * Math.SQRT2, y1 - y0, 4, 1, true).rotateY(Math.PI / 4).scale(1.66, 1, 1.3), lit([0.62, 0.58, 0.5], 0.2), [0, (y0 + y1) / 2, 0])
    }
    m.put(new THREE.CylinderGeometry(Math.SQRT2, Math.SQRT2, 0.26, 4, 1, true).rotateY(Math.PI / 4).scale(1.67, 1, 1.31), lit(cloth, 0.25), [0, 2.16, 0])
    m.put(box(3.1, 2.1, 0.03), lit([0.6, 0.56, 0.48], 0.18), [0, 1.08, -1.17])
    for (const s of [-1, 1]) m.put(box(0.03, 1.1, 2.3), lit([0.6, 0.56, 0.48], 0.12), [s * 1.52, 0.58, 0])
    m.put(box(2.9, 0.92, 0.04), shade(cloth, 0.95), [0, 0.5, 1.0])
    m.put(box(3, 0.06, 0.7), CREAM, [0, 0.98, 1.08])
    m.put(ball(0.13, 6, 5), { colour: [1, 0.8, 0.5], burn: 1.6 }, [0, 2.05, 0.2])
    for (let k = 0; k < 6; k += 1) piece(m, trade, k, [(k - 2.5) * 0.48, 1.0, 0.1])
  } else if (shape === 'fryer') {
    const steel: Colour = [0.4, 0.4, 0.41]
    m.put(box(5.2, 1.05, 2.1), CREAM, [0, 0.72, 0]); m.put(box(5.24, 0.22, 2.14), cloth, [0, 0.86, 0])
    m.put(box(5.2, 1.3, 0.08), CREAM, [0, 1.9, -1.01]); for (const s of [-1, 1]) m.put(box(0.08, 1.3, 2.1), CREAM, [s * 2.56, 1.9, 0])
    m.roof(new THREE.CylinderGeometry(1.2, 1.2, 5.4, 12, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(1, 0.42, 0.98), cloth, [0, 2.52, 0])
    m.put(new THREE.PlaneGeometry(5, 1.25), lit([1, 0.8, 0.52], 0.75), [0, 1.9, -0.95])
    m.put(box(5, 0.05, 0.5), steel, [0, 1.28, 1.2]); m.put(box(1.5, 0.35, 0.7), steel, [-1.4, 1.42, 0.1]); m.put(rod(0.42, 0.42, 0.3, 12), steel, [0.7, 1.4, 0.1])
    m.put(new THREE.TorusGeometry(0.24, 0.05, 4, 12), [0.45, 0.22, 0.06], [0.7, 1.57, 0.1], [Math.PI / 2, 0, 0]); m.put(new THREE.TorusGeometry(0.12, 0.05, 4, 10), [0.45, 0.22, 0.06], [0.7, 1.57, 0.1], [Math.PI / 2, 0, 0])
    m.put(rod(0.13, 0.13, 1.1, 8), steel, [-1.8, 3.3, -0.4]); m.put(cone(0.24, 0.18, 8), steel, [-1.8, 3.9, -0.4])
    m.put(box(4.9, 0.05, 0.05), LEDS, [0, 2.5, 1.0])
    striped(m, cloth, 5.2, 1.02, 2.62, 2.1, 2.3)
    for (let k = 0; k < 9; k += 1) if (k % 3) m.ware(cone(0.07, 0.24, 5), CREAM, [(k - 4) * 0.5, 1.42, 1.24], [Math.PI, 0, 0]); else for (let j = 0; j < 3; j += 1) m.ware(rod(0.025, 0.025, 0.34, 5), [0.42, 0.2, 0.06], [(k - 4) * 0.5 + j * 0.07 - 0.07, 1.33 + 0.03 * (j % 2), 1.2], [Math.PI / 2, 0, 0.2 * j])
  } else {
    // A drum on legs with the embers showing, the roof over it on one post, and the sacks.
    m.put(rod(0.42, 0.42, 0.75, 12), IRON, [0, 0.78, 0]); m.put(rod(0.46, 0.46, 0.05, 12), IRON, [0, 1.17, 0])
    m.put(rod(0.4, 0.4, 0.02, 12), { colour: [1, 0.24, 0.03], burn: 1.1 }, [0, 1.2, 0]); m.put(box(0.24, 0.16, 0.05), { colour: [1, 0.3, 0.05], burn: 1.6 }, [0, 0.62, 0.42])
    for (let k = 0; k < 22; k += 1) { const a = m.random() * 6.28, r = 0.36 * Math.sqrt(m.random()); m.ware(ball(0.045, 5, 3), [0.12, 0.05, 0.025], [Math.cos(a) * r, 1.23, Math.sin(a) * r], [0, a, 0], [1, 0.75, 1]) }
    m.put(rod(0.03, 0.03, 2.5, 5), IRON, [-0.7, 1.25, -0.5]); m.put(ball(0.09, 6, 5), { colour: [1, 0.7, 0.35], burn: 1.8 }, [-0.35, 2.05, -0.2])
    for (let k = 0; k < 8; k += 1) m.roof(new THREE.ConeGeometry(1.35, 0.55, 1, 1, true, (k / 8) * Math.PI * 2, Math.PI / 4), lit(k % 2 ? CREAM : shade(cloth, 1.2), 0.16), [-0.3, 2.62, -0.2])
    for (const [x, z, s] of [[1.1, -0.3, 1], [1.5, 0.15, 0.8], [0.95, 0.4, 0.7]] as const) m.put(rod(0.2 * s, 0.27 * s, 0.6 * s, 8), [0.33, 0.24, 0.13], [x, 0.3 * s, z])
  }
}

/** Where each stands: its own parts or, apart, what is on its shelves. */
export function raiseStalls(all: readonly Stall[], seed: number, what: 'shell' | 'wares'): THREE.BufferGeometry {
  return weld(all.flatMap((stall, i) => {
    const m = new Model(seeded(seed + i * 71))
    build(stall, m, i)
    return m[what].length ? [weld(m[what]).applyMatrix4(new THREE.Matrix4().makeRotationY(stall.turn).setPosition(stall.x, stall.y ?? 0, stall.z))] : []
  }))
}
/**
 * Puts last the triangles that no side of the screen could tell apart, those narrower than each of `under` metres, from the
 * broadest. Answers how many corners there are before each of them: from afar one draws only those.
 */
export function thinLast(geometry: THREE.BufferGeometry, under: readonly number[]): number[] {
  const { array } = geometry.getAttribute('position'), many = array.length / 9, order: number[][] = Array.from({ length: under.length + 1 }, () => [])
  const at = (t: number, c: number, k: number): number => array[t * 9 + c * 3 + k]!, side = (t: number, a: number, b: number): number => Math.hypot(at(t, a, 0) - at(t, b, 0), at(t, a, 1) - at(t, b, 1), at(t, a, 2) - at(t, b, 2))
  for (let t = 0; t < many; t += 1) {
    const a = side(t, 0, 1), b = side(t, 1, 2), c = side(t, 2, 0), half = (a + b + c) / 2, broad = (2 * Math.sqrt(Math.max(0, half * (half - a) * (half - b) * (half - c)))) / Math.max(a, b, c, 1e-6)
    order[under.filter((least) => broad < least).length]!.push(t)
  }
  for (const attribute of Object.values(geometry.attributes) as THREE.BufferAttribute[]) {
    const each = attribute.itemSize * 3, before = attribute.array.slice()
    order.flat().forEach((t, to) => { attribute.array.set(before.subarray(t * each, (t + 1) * each), to * each) })
  }
  let corners = 0
  return order.slice(0, -1).map((some) => (corners += some.length * 3)).reverse()
}
/** Its eaves, for a line of leds: in the stall's own metres. */
export const eavesOf = ({ shape }: Stall): readonly (readonly At[])[] =>
  shape === 'chalet' ? [1.38, -1.38].map((z) => [[-1.76, 2.34, z], [0, 3.34, z], [1.76, 2.34, z]] as const)
    : shape === 'cross' ? [1.36, -1.36].map((z) => [[-1.75, 2.36, z], [1.75, 2.36, z]] as const)
      : shape === 'awning' ? [[[-1.68, 2.2, 1.64], [1.68, 2.2, 1.64]], [[-1.68, 3.0, -1.06], [1.68, 3.0, -1.06]]]
        : shape === 'marquee' ? [[[-1.66, 2.26, 1.3], [1.66, 2.26, 1.3], [1.66, 2.26, -1.3], [-1.66, 2.26, -1.3], [-1.66, 2.26, 1.3]]]
          : shape === 'fryer' ? [[[-2.6, 2.3, 2.12], [2.6, 2.3, 2.12]], [[-2.7, 2.9, 0], [2.7, 2.9, 0]]] : []

// --- Who is there, seen from the air --------------------------------------------------------------
const COATS: readonly Colour[] = [[0.02, 0.022, 0.03], [0.03, 0.045, 0.1], [0.24, 0.14, 0.065], [0.13, 0.13, 0.14], [0.32, 0.03, 0.035], [0.05, 0.1, 0.06], [0.38, 0.33, 0.26], [0.02, 0.022, 0.03], [0.3, 0.17, 0.03], [0.1, 0.03, 0.06]]
const LEGS: readonly Colour[] = [[0.02, 0.028, 0.05], [0.015, 0.015, 0.018], [0.07, 0.06, 0.05]], HAIR: readonly Colour[] = [[0.02, 0.012, 0.008], [0.06, 0.03, 0.015], [0.2, 0.12, 0.05], [0.3, 0.28, 0.26]]
export type Stander = readonly [x: number, z: number, turn: number, y?: number]
/** Some sixty triangles each: `people.ts` has the ones that are seen from the street. `plain`, a third of them: legs, coat and head. */
export function raiseCrowd(all: readonly Stander[], seed: number, plain = false): THREE.BufferGeometry {
  const random = seeded(seed), pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
  return weld(all.map(([x, z, turn, y = 0]) => {
    const coat = pick(COATS), child = random() < 0.16, tall = child ? 0.62 + 0.16 * random() : 0.93 + 0.13 * random(), long = random() < 0.4 ? 0.95 : 0.72, step = random() < 0.4 ? 0.12 : 0.03, parts: THREE.BufferGeometry[] = []
    // Barely alight: it tells the shader that this brown is cloth and skin, and not wood.
    const add = (solid: THREE.BufferGeometry, colour: Colour, at: At, lean: At = [0, 0, 0], scale: At = [1, 1, 1]): void => { parts.push(thaw(part(solid, { colour, burn: 0.01 }, { at, turn: lean, scale }), 0.5)) }
    if (plain) {
      add(pipe(0.13, 0.1, 0.85, 3), LEGS[0]!, [0, 0.43, 0])
      add(pipe(0.21, 0.25, long, 4), coat, [0, 1.45 - long / 2, 0], [0, 0, 0], [1.12, 1, 0.72])
      add(ball(0.14, 4, 2), pick(HAIR), [0, 1.63, 0])
      return weld(parts).applyMatrix4(new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(tall, tall, tall)).setPosition(x, y, z))
    }
    for (const s of [-1, 1]) add(pipe(0.075, 0.06, 0.85, 4), pick(LEGS), [s * 0.09, 0.43, s * step])
    add(pipe(0.15, 0.23, long, 6), coat, [0, 1.45 - long / 2, 0], [0, 0, 0], [1.12, 1, 0.72])
    for (const s of [-1, 1]) add(pipe(0.06, 0.055, 0.6, 4), shade(coat, 0.85), [s * 0.25, 1.14, 0.05], [random() < 0.3 ? -1.1 : -0.15, 0, s * 0.12])
    add(ball(0.115, 5, 4), [0.42, 0.24, 0.16], [0, 1.6, 0.02])
    add(random() < 0.35 ? rod(0.07, 0.13, 0.14, 5) : ball(0.13, 5, 3), random() < 0.35 ? pick(BRIGHT) : pick(HAIR), [0, 1.67, -0.025])
    if (random() < 0.35) add(pipe(0.11, 0.13, 0.1, 5), pick(BRIGHT), [0, 1.48, 0])
    return weld(parts).applyMatrix4(new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(tall, tall, tall)).setPosition(x, y, z))
  }))
}
