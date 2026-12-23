/**
 * The stalls of the Christmas markets, and who stops before them. No two alike:
 * chalets of boards, stands under a striped awning, white marquees, the long
 * counter of whoever fries and the drum where chestnuts roast. Nothing is
 * written on any of them.
 */
import * as THREE from 'three'
import { ball, box, type Colour, type Paint, part, rod, seeded, weld } from './shape'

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
const INSIDE: Paint = { colour: [1, 0.62, 0.28], burn: 0.55 }, LEDS: Paint = { colour: [1, 0.76, 0.45], burn: 0.95 }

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
const shade = ([r, g, b]: Colour, by: number): Colour => [r * by, g * by, b * by]

const BRIGHT: readonly Colour[] = [[0.5, 0.03, 0.03], [0.03, 0.12, 0.42], [0.62, 0.42, 0.04], [0.04, 0.26, 0.1], [0.5, 0.12, 0.3], [0.05, 0.3, 0.38]]
/** One piece on the counter, `n` being which: somewhere between a hand and a forearm across. */
function piece(m: Model, trade: Trade, n: number, [x, y, z]: At): void {
  const turn = m.random() * 6.28, hue = BRIGHT[Math.floor(m.random() * BRIGHT.length)]!, big = 0.85 + 0.35 * m.random()
  if (trade === 'toys') {
    if (n % 4 === 0) { // a bear
      const fur: Colour = n % 8 ? [0.3, 0.16, 0.07] : [0.5, 0.42, 0.32]
      m.ware(ball(0.13 * big, 6, 5), fur, [x, y + 0.13, z]); m.ware(ball(0.095 * big, 6, 5), fur, [x, y + 0.32 * big, z])
      for (const s of [-1, 1]) { m.ware(ball(0.036, 4, 3), fur, [x + s * 0.07, y + 0.41 * big, z]); m.ware(ball(0.05, 4, 3), fur, [x + s * 0.12, y + 0.05, z + 0.1]) }
    } else if (n % 4 === 1) m.ware(ball(0.13 * big, 8, 6), hue, [x, y + 0.13 * big, z])
    else if (n % 4 === 2) { for (const [k, w] of [[0, 0.2], [1, 0.16], [2, 0.12]] as const) m.ware(box(w, w, w), BRIGHT[(n + k) % 6]!, [x, y + [0.1, 0.28, 0.42][k]!, z], [0, turn + k, 0]) }
    else { m.ware(box(0.34, 0.1, 0.15), hue, [x, y + 0.11, z], [0, turn, 0]); m.ware(box(0.16, 0.1, 0.13), shade(hue, 0.6), [x, y + 0.21, z], [0, turn, 0]) }
  } else if (trade === 'clay') { // figures of the crib, and pots
    const robe = ([[0.32, 0.08, 0.05], [0.09, 0.12, 0.24], [0.4, 0.3, 0.16], [0.2, 0.17, 0.12]] as const)[n % 4]!
    if (n % 5 === 4) { m.ware(rod(0.1, 0.07, 0.2, 7), [0.36, 0.14, 0.06], [x, y + 0.1, z]); m.ware(rod(0.05, 0.1, 0.07, 7), [0.3, 0.11, 0.05], [x, y + 0.23, z]) }
    else { m.ware(cone(0.075, 0.27, 6), robe, [x, y + 0.135, z]); m.ware(ball(0.04, 5, 4), [0.42, 0.25, 0.16], [x, y + 0.27, z]) }
  } else if (trade === 'baubles') m.ware(ball(0.085 * big, 7, 5), n % 3 === 0 ? { colour: [0.9, 0.6, 0.2], burn: 0.2 } : hue, [x, y + 0.085, z])
  else if (trade === 'sweets') {
    if (n % 3) { m.ware(rod(0.085, 0.085, 0.2, 7), hue, [x, y + 0.1, z]); m.ware(rod(0.07, 0.095, 0.05, 7), CREAM, [x, y + 0.225, z]) }
    else { m.ware(box(0.42, 0.05, 0.3), [0.3, 0.17, 0.08], [x, y + 0.03, z]); for (let k = 0; k < 6; k += 1) m.ware(ball(0.055, 5, 3), n % 2 ? [0.42, 0.24, 0.09] : [0.55, 0.47, 0.36], [x - 0.13 + (k % 3) * 0.13, y + 0.09, z - 0.07 + Math.floor(k / 3) * 0.14]) }
  } else if (trade === 'wool') m.ware(box(0.3, 0.07 * (1 + (n % 3)), 0.24), n % 2 ? hue : CREAM, [x, y + 0.035 * (1 + (n % 3)), z], [0, 0.2 * (m.random() - 0.5), 0])
  else if (trade === 'candles') { const h = 0.12 + 0.2 * m.random(); m.ware(rod(0.045, 0.05, h, 6), n % 2 ? CREAM : hue, [x, y + h / 2, z]); m.ware(cone(0.022, 0.08, 4), { colour: [1, 0.6, 0.2], burn: 2 }, [x, y + h + 0.05, z]) }
  else if (trade === 'flowers') { m.ware(rod(0.09, 0.07, 0.16, 6), [0.3, 0.12, 0.06], [x, y + 0.08, z]); m.ware(cone(0.21, 0.2, 7), PINE, [x, y + 0.2, z], [Math.PI, turn, 0]); m.ware(cone(0.19, 0.08, 7), n % 4 ? [0.55, 0.015, 0.02] : [0.6, 0.53, 0.44], [x, y + 0.31, z], [0, turn, 0]) }
  else { m.ware(rod(0.19, 0.13, 0.2 * big, 8), [0.36, 0.23, 0.1], [x, y + 0.1 * big, z]); m.ware(new THREE.TorusGeometry(0.15, 0.014, 3, 8, Math.PI), [0.28, 0.17, 0.07], [x, y + 0.2 * big, z], [0, turn, 0]) }
}
/** The counter and the trestle before it, from which one buys, full. */
function goods(m: Model, trade: Trade, wide: number, front: number, from = 0): void {
  const n = Math.round(wide / 0.34)
  for (let i = 0; i < n; i += 1) for (const [row, y] of [[0, 1.03], [1, 1.03]] as const) if (m.random() > 0.12) piece(m, trade, from + i + row * 3, [((i + 0.5) / n - 0.5) * wide + 0.05 * (m.random() - 0.5), y, front - 0.16 - 0.27 * row])
  // Crates at its foot, for what does not fit.
  const crates = trade === 'flowers' || trade === 'wicker' ? 5 : 3
  for (let i = 0; i < crates; i += 1) {
    const x = ((i + 0.5) / crates - 0.5) * (wide - 0.3), y = 0.42
    m.ware(box(0.62, 0.3, 0.42), WOODS[1]!, [x, 0.17 + (y - 0.32), front + 0.36], [0.22, 0, 0])
    for (const s of [-0.16, 0.16]) piece(m, trade, i * 2 + (s > 0 ? 1 : 0), [x + s, y, front + 0.36])
  }
}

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
  goods(m, trade, 2.8, 1.42)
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
    goods(m, trade, 2.9, 1.42)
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
    goods(m, trade, 2.8, 1.42)
  } else if (shape === 'fryer') {
    const steel: Colour = [0.4, 0.4, 0.41]
    m.put(box(5.2, 1.05, 2.1), CREAM, [0, 0.72, 0]); m.put(box(5.24, 0.22, 2.14), cloth, [0, 0.86, 0])
    m.put(box(5.2, 1.3, 0.08), CREAM, [0, 1.9, -1.01]); for (const s of [-1, 1]) m.put(box(0.08, 1.3, 2.1), CREAM, [s * 2.56, 1.9, 0])
    m.roof(new THREE.CylinderGeometry(1.2, 1.2, 5.4, 12, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.42, 0.98), cloth, [0, 2.52, 0])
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

/** Where each stands, its own parts and, apart, what only shows from close by. */
export function raiseStalls(all: readonly Stall[], seed: number): { shell: THREE.BufferGeometry; wares: THREE.BufferGeometry } {
  const shell: THREE.BufferGeometry[] = [], wares: THREE.BufferGeometry[] = []
  all.forEach((stall, i) => {
    const m = new Model(seeded(seed + i * 71)), matrix = new THREE.Matrix4().makeRotationY(stall.turn).setPosition(stall.x, stall.y ?? 0, stall.z)
    build(stall, m, i)
    shell.push(weld(m.shell).applyMatrix4(matrix))
    wares.push(weld(m.wares).applyMatrix4(matrix))
  })
  return { shell: weld(shell), wares: weld(wares) }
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
/** Some sixty triangles each: `people.ts` has the ones that are seen from the street. */
export function raiseCrowd(all: readonly Stander[], seed: number): THREE.BufferGeometry {
  const random = seeded(seed), pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
  return weld(all.map(([x, z, turn, y = 0]) => {
    const coat = pick(COATS), child = random() < 0.16, tall = child ? 0.62 + 0.16 * random() : 0.93 + 0.13 * random(), long = random() < 0.4 ? 0.95 : 0.72, step = random() < 0.4 ? 0.12 : 0.03, parts: THREE.BufferGeometry[] = []
    const add = (solid: THREE.BufferGeometry, paint: Colour | Paint, at: At, lean: At = [0, 0, 0], scale: At = [1, 1, 1]): void => { parts.push(thaw(part(solid, paint, { at, turn: lean, scale }), 0.5)) }
    for (const s of [-1, 1]) add(rod(0.075, 0.06, 0.85, 4), pick(LEGS), [s * 0.09, 0.43, s * step])
    add(rod(0.17, 0.23, long, 6), coat, [0, 1.45 - long / 2, 0], [0, 0, 0], [1.12, 1, 0.72])
    for (const s of [-1, 1]) add(rod(0.06, 0.055, 0.6, 4), shade(coat, 0.85), [s * 0.25, 1.14, 0.05], [random() < 0.3 ? -1.1 : -0.15, 0, s * 0.12])
    add(ball(0.115, 6, 5), [0.42, 0.24, 0.16], [0, 1.6, 0.02])
    add(random() < 0.35 ? rod(0.07, 0.13, 0.14, 6) : ball(0.125, 6, 4), random() < 0.35 ? pick(BRIGHT) : pick(HAIR), [0, 1.67, -0.025])
    if (random() < 0.35) add(rod(0.11, 0.13, 0.1, 6), pick(BRIGHT), [0, 1.48, 0])
    return weld(parts).applyMatrix4(new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(tall, tall, tall)).setPosition(x, y, z))
  }))
}
