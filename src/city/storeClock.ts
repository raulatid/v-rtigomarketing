/** The cuckoo clock itself: an alpine house as tall as the wall, its dial, the bird that comes out, and the wood and snow round it. */
import * as THREE from 'three'
import { box, type Paint, part, type Placed, seeded, tube } from './shape'
import { ball, CANVAS, DIAL, ENAMEL, facets, flat, FLOOR, GILT, lacquer, lathe, limb, LIT, metal, NEEDLES, OAK, type Parts, plaster, type Play, RIDGE, ring, rod, SLOPE, SNOW, TEAL, TIMBER, type V3, WHITE, wood } from './storeParts'
import type { Turns } from './turns'

const LEAF = lacquer(0.03, 0.13, 0.035), PITCH = Math.atan(SLOPE), BRONZE = metal(0.42, 0.19, 0.045), LEDGE = 17.2

/** An oak's leaf with its lobes, folded along the middle. */
function oak(size: number): THREE.BufferGeometry {
  const rim: V3[] = [[0, 0, 0]]
  for (let i = 0; i <= 15; i += 1) { const t = i / 15, w = 0.42 * Math.max(0, Math.sin(Math.PI * (0.08 + 0.86 * t) ** 1.25)) * (0.74 + 0.26 * Math.cos(t * 26)) + 0.03; rim.push([w * size, (0.12 + t * 0.95 + 0.05 * Math.sin(t * 26)) * size, (0.03 + w * 0.32) * size]) }
  const out: number[] = []
  for (let i = 0; i < 16; i += 1) { const a = rim[i]!, b = rim[i + 1]!; for (const s of [1, -1]) out.push(0, a[1], 0, s * a[0], a[1], a[2], s * b[0], b[1], b[2], 0, a[1], 0, s * b[0], b[1], b[2], 0, b[1], 0) }
  return facets(out)
}

export function* clockHouse(play: Play, half: number, high: number): Turns<void> {
  const random = seeded(16), parts: Parts = []
  const put = (geometry: THREE.BufferGeometry, paint: Paint, at: V3, placed: Placed = {}): void => { parts.push(part(geometry, paint, { ...placed, at })) }
  const beam = (x0: number, y0: number, x1: number, y1: number, w = 0.4, paint = TIMBER, z = 1.28, deep = 0.22): void => put(box(Math.hypot(x1 - x0, y1 - y0), w, deep), paint, [(x0 + x1) / 2, (y0 + y1) / 2, z], { turn: [0, 0, Math.atan2(y1 - y0, x1 - x0)] })
  const sprig = (x: number, y: number, z: number, size: number, turns: readonly number[]): void => {
    for (const turn of turns) put(oak(size), LEAF, [x, y, z + random() * 0.12], { turn: [0.25, 0, turn] })
    for (const s of [-1, 1]) put(ball(0.17 * size, 8, 6), wood(0.42, 0.2, 0.05), [x + s * 0.17 * size, y - 0.1 * size, z + 0.2], { scale: [1, 1.4, 1] })
  }
  put(new THREE.PlaneGeometry(half * 2, high), CANVAS, [0, high / 2, 0.42])

  // Walls, white between dark red timbers.
  const wall = new THREE.Shape([[-8.9, 0], [8.9, 0], [8.9, RIDGE - 8.9 * SLOPE], [0, RIDGE - 0.1], [-8.9, RIDGE - 8.9 * SLOPE]].map(([x, y]) => new THREE.Vector2(x, y)))
  put(new THREE.ExtrudeGeometry(wall, { depth: 0.8, bevelEnabled: false }), plaster(0.8, 0.77, 0.69), [0, 0, 0.4])
  for (const s of [-1, 1]) {
    beam(s * 8.6, 0, s * 8.6, 8.7, 0.75, TIMBER, 1.4, 0.5); beam(s * 4.35, 0, s * 4.35, 11.1)
    for (const y of [2.2, 4.75, 7.45]) beam(s * 4.35, y, s * 8.4, y)
    beam(s * 4.4, 9.6, s * 7.6, 7.5, 0.3); beam(s * 1.9, 10.9, s * 1.0, 13.3, 0.32); beam(s * 5.1, 2.3, s * 5.1, 4.7, 0.14); beam(s * 7.55, 2.3, s * 7.55, 7.4, 0.14)
    put(box(1.05, 0.22, 0.72), GILT, [s * 8.6, 7.7, 1.42]); put(box(1.05, 0.16, 0.72), GILT, [s * 8.6, 1.15, 1.42])
    for (const y of [2.5, 4.4, 6.3]) put(ring(0.22, 0.05, 5, 14), GILT, [s * 8.6, y, 1.66], { scale: [1, 2.6, 1] })
  }
  beam(-4.4, 11.05, 4.4, 11.05)
  const window = (x: number, y: number, w: number, h: number): void => {
    put(box(w + 0.24, h + 0.2, 0.1), WHITE, [x, y, 1.26]); put(box(w, h, 0.05), LIT, [x, y, 1.31]); put(new THREE.CircleGeometry(w / 2 + 0.1, 10, 0, Math.PI), WHITE, [x, y + h / 2 + 0.02, 1.33]); put(new THREE.CircleGeometry(w / 2, 10, 0, Math.PI), LIT, [x, y + h / 2, 1.35])
    put(box(0.06, h * 1.3, 0.05), WHITE, [x, y + h * 0.12, 1.37]); put(box(w, 0.06, 0.05), WHITE, [x, y + h * 0.12, 1.37])
    for (const s of [-1, 1]) {
      put(box(w * 0.5, h * 1.2, 0.09), TEAL, [x + s * w * 0.84, y + 0.04, 1.42], { turn: [0, s * 0.3, 0] })
      for (const k of [-0.28, 0.28]) put(box(w * 0.32, h * 0.44, 0.05), lacquer(0.035, 0.33, 0.27), [x + s * w * 0.84, y + 0.04 + k * h, 1.47], { turn: [0, s * 0.3, 0] })
    }
    put(box(w * 1.9, 0.12, 0.42), OAK, [x, y - h * 0.62, 1.45]); put(ball(w * 0.95, 12, 5), SNOW, [x, y - h * 0.6, 1.48], { scale: [1, 0.16, 0.24] })
  }
  yield
  for (const s of [-1, 1]) { window(s * 6.3, 3.4, 1.05, 1.15); window(s * 6.3, 5.95, 1.05, 1.15) }
  window(0, 12.0, 0.75, 0.75)

  yield
  // The roof, its boards edged in gold, the snow on it that hangs over the edge, and turned finials.
  for (const s of [-1, 1]) {
    const on = (x: number, up: number, z: number): V3 => [s * (x + Math.sin(PITCH) * up), RIDGE - SLOPE * x + Math.cos(PITCH) * up, z], turn = { turn: [0, 0, -s * PITCH] } as const, long = 11.8 / Math.cos(PITCH)
    put(box(long, 0.34, 2.3), OAK, on(5.9, 0, 1.45), turn); put(box(long, 0.66, 0.14), TIMBER, on(5.9, -0.1, 2.66), turn); put(box(long, 0.08, 0.08), GILT, on(5.9, -0.36, 2.76), turn); put(box(long + 0.2, 0.32, 2.45), SNOW, on(5.95, 0.32, 1.5), turn)
    for (let x = 0.3; x < 11.9; x += 0.62) { const r = 0.34 + 0.2 * random() + (x > 9.5 ? 0.14 : 0); put(ball(r, 9, 6), SNOW, on(x, 0.2 - r * 0.25, 2.62), { scale: [1.25, 1, 0.55] }) }
    for (let x = 9.2; x < 11.9; x += 0.34) put(rod(0.07, 0, 0.4 + 0.7 * random(), 5), SNOW, on(x, -0.75, 2.5))
    for (const x of [4.1, 8.3]) put(lathe([[0, 0], [0.27, 0], [0.27, 0.2], [0.1, 0.34], [0.23, 0.6], [0.23, 0.78], [0.09, 1.0], [0.15, 1.2], [0, 1.6]], 9), TIMBER, on(x, 0.42, 1.9))
    sprig(s * 11.2, 6.4, 2.75, 2.3, s > 0 ? [-0.5, -1.7, -2.6] : [0.5, 1.7, 2.6])
    // The weights that drive it: two fir cones on their chains.
    const x = s * 12.6, cone: (readonly [number, number])[] = [[0, 0]]
    for (let i = 0; i < 9; i += 1) { const r = 0.62 * Math.sin(Math.PI * (0.18 + (i / 9) * 0.78)); cone.push([r, 0.12 + i * 0.24], [r * 0.68, 0.24 + i * 0.24]) }
    cone.push([0, 2.35])
    play([part(lathe(cone, 11), wood(0.3, 0.19, 0.12), { at: [x, 4.1, 2.2] }), part(rod(0.045, 0.045, 3.2, 5), GILT, { at: [x, 7.9, 2.2] }), part(ball(0.42, 10, 5), SNOW, { at: [x, 6.4, 2.2], scale: [1, 0.35, 1] })], { pivot: [x, 9.4], swing: 0.035, phase: s })
  }
  put(lathe([[0, 0], [0.34, 0], [0.34, 0.3], [0.13, 0.44], [0.3, 0.8], [0.34, 1.1], [0.12, 1.5], [0.18, 1.75], [0, 2.4]], 10), TEAL, [0, RIDGE + 0.4, 1.9])

  yield
  yield* dial(play, put)
  yield
  yield* cuckoo(play, put)
  yield

  // The balcony, from side to side.
  put(box(LEDGE * 2, 0.24, 1.75), OAK, [0, FLOOR - 0.12, 1.7]); put(box(LEDGE * 2, 0.42, 0.1), TIMBER, [0, FLOOR - 0.24, 2.6]); put(box(LEDGE * 2, 0.07, 0.06), GILT, [0, FLOOR - 0.06, 2.67])
  for (let x = -LEDGE + 0.4; x < LEDGE; x += 0.8) {
    put(new THREE.CircleGeometry(0.38, 8, Math.PI, Math.PI), TIMBER, [x, FLOOR - 0.44, 2.64])
    if (Math.abs(x) > 1.35) put(lathe([[0.05, 0], [0.12, 0.18], [0.05, 0.42], [0.11, 0.7], [0.05, 0.9]], 6), WHITE, [x, FLOOR, 2.48])
  }
  for (const s of [-1, 1]) { put(box(LEDGE - 1.3, 0.13, 0.22), OAK, [s * (LEDGE / 2 + 0.65), FLOOR + 0.95, 2.48]); put(rod(0.15, 0.15, LEDGE - 1.3, 7), SNOW, [s * (LEDGE / 2 + 0.65), FLOOR + 1.03, 2.48], { turn: [0, 0, Math.PI / 2], scale: [0.62, 1, 0.9] }) }

  yield
  // The way in: an arch of carved wood that comes down over the canopy to the pavement, with its scrolls, leaves and snow.
  const arch = new THREE.Shape()
  arch.moveTo(-9.1, -5.55); arch.lineTo(-9.1, -1.4); arch.quadraticCurveTo(-9.3, 0.5, -7.2, 0.35); arch.quadraticCurveTo(-4.6, 0.1, -3.4, 0.6); arch.quadraticCurveTo(0, 1.5, 3.4, 0.6); arch.quadraticCurveTo(4.6, 0.1, 7.2, 0.35); arch.quadraticCurveTo(9.3, 0.5, 9.1, -1.4); arch.lineTo(9.1, -5.55)
  arch.lineTo(8.0, -5.55); arch.lineTo(8.0, -3.0); arch.quadraticCurveTo(7.4, -1.3, 5.2, -1.35); arch.quadraticCurveTo(2.6, -1.35, 0, -0.55); arch.quadraticCurveTo(-2.6, -1.35, -5.2, -1.35); arch.quadraticCurveTo(-7.4, -1.3, -8.0, -3.0); arch.lineTo(-8.0, -5.55)
  put(new THREE.ExtrudeGeometry(arch, { depth: 0.42, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 1, curveSegments: 9 }), OAK, [0, 0, 2.72])
  for (const s of [-1, 1]) {
    put(ring(0.72, 0.2, 7, 20, 5.2), OAK, [s * 8.25, -0.75, 3.25], { turn: [0, 0, s > 0 ? 0 : Math.PI - 5.2] }); put(ball(0.3, 9, 6), GILT, [s * 8.25, -0.75, 3.25])
    put(tube([[s * 7.4, -0.35, 3.25], [s * 5.6, -0.85, 3.3], [s * 3.8, -0.2, 3.3], [s * 2.2, 0.2, 3.3], [s * 1.1, -0.1, 3.3]], 0.13, 18, 6), OAK, [0, 0, 0])
    sprig(s * 5.6, -0.6, 3.35, 1.5, [s * -1.9, s * 1.3, s * 3.0]); sprig(s * 8.6, -2.0, 3.3, 1.2, [2.9, s * 1.9])
    // A lantern under each scroll.
    put(rod(0.03, 0.03, 0.7, 5), GILT, [s * 6.6, -1.7, 3.0]); put(rod(0.2, 0.26, 0.62, 6), lacquer(1, 0.62, 0.22, 1.1), [s * 6.6, -2.4, 3.0]); put(rod(0.04, 0.34, 0.3, 6), GILT, [s * 6.6, -1.96, 3.0])
  }
  sprig(0, 0.25, 3.35, 1.5, [-1.35, 1.35, Math.PI])
  for (let x = -8.6; x <= 8.7; x += 0.58) { const a = Math.abs(x), y = a > 7.4 ? 0.3 - (a - 7.4) * 0.5 : a > 3.4 ? 0.35 : 1.03 - a * a * 0.037; if (Math.abs(a - 5.2) > 0.5) put(ball(0.33 + 0.16 * random(), 8, 5), SNOW, [x, y, 2.95], { scale: [1.3, 0.62, 0.8] }) }

  // Firs, a castle on the cloth, and two balloons before it.
  for (const [x, z, h] of [[-16.4, 1.2, 5.6], [-14.2, 0.9, 7.2], [14.0, 1.0, 6.2], [16.5, 1.2, 4.8]] as const) {
    const skirt: (readonly [number, number])[] = [[0, h]], snow = part(lathe([[0, h * 1.02], [h * 0.06, h * 0.82], [0, h * 0.8]], 8), SNOW, { at: [x, FLOOR, z] })
    for (let i = 0; i < 6; i += 1) { const y = h * (0.84 - i * 0.145), r = h * (0.055 + i * 0.03); skirt.push([r, y], [r * 0.55, y + h * 0.02]) }
    parts.push(part(lathe(skirt, 13), NEEDLES, { at: [x, FLOOR, z], scale: [1, 1, 0.62] }), snow)
    for (let i = 0; i < 16; i += 1) { const k = Math.floor(random() * 6), a = random() * Math.PI, r = h * (0.055 + k * 0.03) * 0.9; put(ball(0.12 + 0.13 * random(), 6, 4), SNOW, [x + Math.cos(a) * r, FLOOR + h * (0.862 - k * 0.145), z + Math.sin(a) * r * 0.62], { scale: [1.5, 0.45, 1] }) }
  }
  const STONE = flat(0.2, 0.27, 0.52), SLATE = flat(0.055, 0.07, 0.24), GLOW = flat(1, 0.62, 0.2)
  for (const [x, y, w, h] of [[12.6, 5.6, 0.7, 2.4], [13.4, 5.2, 1.1, 1.6], [14.2, 5.8, 0.8, 3.4], [15.0, 5.0, 1.2, 2.0], [15.9, 5.4, 0.7, 2.7]] as const) {
    put(new THREE.PlaneGeometry(w, h), STONE, [x, y + h / 2, 0.46]); put(facets([-w * 0.66, 0, 0, w * 0.66, 0, 0, 0, w * 1.9, 0]), SLATE, [x, y + h, 0.47]); put(new THREE.PlaneGeometry(0.13, 0.26), GLOW, [x, y + h * 0.7, 0.48])
  }
  for (const [x, y, size] of [[-14.6, 10.6, 1.25], [13.4, 11.4, 1.05]] as const) {
    const balloon: Parts = [part(box(0.5, 0.42, 0.5), wood(0.36, 0.2, 0.08), { at: [0, -2.05, 0] })]
    for (let i = 0; i < 10; i += 1) { const gore = part(new THREE.LatheGeometry([[0, 1.0], [0.55, 0.86], [0.92, 0.42], [1, 0], [0.86, -0.5], [0.5, -1.05], [0.26, -1.4]].map(([a, b]) => new THREE.Vector2(a, b)), 2, (i / 10) * Math.PI * 2, Math.PI / 5), i % 2 ? WHITE : lacquer(0.6, 0.02, 0.03)); gore.userData = { sheet: true }; balloon.push(gore) }
    for (const a of [-1, 1]) for (const b of [-1, 1]) balloon.push(part(limb([a * 0.2, -1.85, b * 0.2], [a * 0.22, -1.38, b * 0.14], 0.015, 0.015, 3), OAK))
    play(balloon.map((one) => one.scale(size, size, size).translate(x, y, 1.75)), { pivot: [x, y + 9], swing: 0.035, phase: x })
  }
  play(parts)
}

type Put = (geometry: THREE.BufferGeometry, paint: Paint, at: V3, placed?: Placed) => void

function* dial(play: Play, put: Put): Turns<void> {
  put(rod(4.0, 4.05, 0.24, 80), WHITE, [0, DIAL, 1.42], { turn: [Math.PI / 2, 0, 0] }); put(ring(3.66, 0.2, 8, 80), GILT, [0, DIAL, 1.58]); put(ring(4.02, 0.07, 5, 80), GILT, [0, DIAL, 1.54])
  put(new THREE.CircleGeometry(3.55, 48), ENAMEL, [0, DIAL, 1.62])
  yield
  for (const [i, numeral] of ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].entries()) {
    const a = (i / 12) * Math.PI * 2, wide = (c: string): number => (c === 'I' ? 0.17 : 0.4)
    let x = -[...numeral].reduce((sum, c) => sum + wide(c), 0) / 2
    for (const c of numeral) {
      const middle = x + wide(c) / 2
      // Thick strokes and thin ones, as cut with a broad pen.
      for (const [slant, shift, w] of c === 'I' ? [[0, 0, 0.1]] : c === 'V' ? [[0.24, -0.08, 0.1], [-0.24, 0.08, 0.05]] : [[0.46, 0, 0.1], [-0.46, 0, 0.05]]) {
        const u = middle + shift!, r = 2.52
        put(box(w!, 0.66, 0.05), BRONZE, [Math.cos(a) * u + Math.sin(a) * r, DIAL + Math.cos(a) * r - Math.sin(a) * u, 1.66], { turn: [0, 0, slant! - a] })
      }
      x += wide(c)
    }
  }
  yield
  const hand = (l: number, w: number, z: number, spin: number): void => {
    const shape = new THREE.Shape([[-0.05, -0.5], [0.05, -0.5], [0.05, l * 0.55], [w, l * 0.7], [0.05, l * 0.84], [0, l], [-0.05, l * 0.84], [-w, l * 0.7], [-0.05, l * 0.55]].map(([x, y]) => new THREE.Vector2(x, y)))
    play([part(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), lacquer(0.02, 0.014, 0.012), { at: [0, DIAL, z] })], { pivot: [0, DIAL], spin })
  }
  hand(2.9, 0.2, 1.78, -0.42); hand(1.95, 0.3, 1.71, -0.035)
  put(ball(0.2, 10, 7), GILT, [0, DIAL, 1.82])
}

/** Our bird is a hoopoe, the one of the huerta: it comes out, spreads its crest and goes back in. */
function* cuckoo(play: Play, put: Put): Turns<void> {
  put(box(2.3, 2.1, 1.1), OAK, [0, 2.3, 1.85]); put(facets([-1.15, 0, 0, 1.15, 0, 0, 0, 1.05, 0]), OAK, [0, 3.34, 2.4]); put(box(1.16, 1.42, 0.06), WHITE, [0, 2.35, 2.41]); put(box(1.0, 1.26, 0.06), lacquer(0.5, 0.17, 0.03, 0.25), [0, 2.35, 2.43])
  for (const s of [-1, 1]) {
    put(box(2.05, 0.16, 1.5), TIMBER, [s * 0.72, 3.62, 1.98], { turn: [0, 0, -s * 0.74] }); put(box(2.1, 0.15, 1.56), SNOW, [s * 0.8, 3.72, 1.98], { turn: [0, 0, -s * 0.74] }); put(box(2.05, 0.06, 0.05), GILT, [s * 0.7, 3.53, 2.75], { turn: [0, 0, -s * 0.74] })
    for (let i = 0; i < 4; i += 1) put(ball(0.2, 8, 5), SNOW, [s * (0.3 + i * 0.38), 4.17 - i * 0.35, 2.72], { scale: [1.2, 1, 0.6] })
    put(rod(0.09, 0.09, 2.0, 8), GILT, [s * 1.12, 2.3, 2.44])
    play([part(box(0.5, 1.26, 0.07), TEAL, { at: [s * 0.25, 2.35, 2.5] }), part(box(0.3, 0.9, 0.04), lacquer(0.035, 0.33, 0.27), { at: [s * 0.25, 2.35, 2.55] })], { elbow: [s * 0.5, 2.5], bend: s, role: 2 })
  }
  yield
  put(box(2.5, 0.16, 1.3), OAK, [0, 1.3, 2.0])
  const RUST = lacquer(0.72, 0.28, 0.08), INK = lacquer(0.02, 0.018, 0.022), y = 2.3, z = 1.7, act = { role: 1, phase: 0 } as const
  play([
    part(ball(0.34, 12, 9), RUST, { at: [0, y, z], scale: [0.85, 1.05, 1.25], turn: [-0.5, 0, 0] }), part(ball(0.25, 12, 9), RUST, { at: [0, y + 0.46, z + 0.3] }), part(limb([0, y + 0.45, z + 0.5], [0, y + 0.34, z + 1.0], 0.05, 0.012, 6), INK), part(box(0.3, 0.06, 0.7), INK, { at: [0, y - 0.2, z - 0.55], turn: [0.3, 0, 0] }),
    ...[-2, -1, 0, 1, 2].map((i) => part(limb([0, y + 0.62, z + 0.2], [i * 0.17, y + 1.08 - Math.abs(i) * 0.06, z + 0.1], 0.03, 0.06, 5), RUST)), ...[-2, -1, 0, 1, 2].map((i) => part(ball(0.06, 6, 4), INK, { at: [i * 0.18, y + 1.12 - Math.abs(i) * 0.06, z + 0.1] })),
    ...[-1, 1].map((s) => part(ball(0.045, 6, 5), INK, { at: [s * 0.17, y + 0.52, z + 0.46] })), part(box(0.4, 0.08, 2.2), OAK, { at: [0, y - 0.46, z - 0.4] }),
  ], act)
  yield
  for (const s of [-1, 1]) play([part(ball(0.3, 9, 6), INK, { at: [s * 0.42, y + 0.02, z - 0.1], scale: [0.9, 0.55, 1.2], turn: [0, 0, s * 0.35] }), ...[0, 1, 2].map((i) => part(box(0.3, 0.03, 0.08), WHITE, { at: [s * 0.44, y + 0.13, z - 0.3 + i * 0.2], turn: [0, 0, s * 0.35] }))], { ...act, pivot: [s * 0.25, y + 0.1], swing: s * 0.6 })
}
