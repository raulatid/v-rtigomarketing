/**
 * What the island of the Plaza Circular has all year round, read off the aerial
 * photograph and the street ones of October 2026: the planted belt on its north
 * and east, the clipped balls of its lawns, the masts of the tram, the stone
 * wall with the city's name and the cycads round the fountain. In metres from
 * the middle of the fountain; headings start in the south and turn east.
 */
import * as THREE from 'three'
import type { Bush } from './circularHedge'
import { box, type Colour, lathe, type Paint, part, seeded } from './shape'
import { WIRE } from './tramWay'

export type At = readonly [number, number, number]
const UP = new THREE.Vector3(0, 1, 0), DEG = Math.PI / 180
export const IRON: Colour = [0.05, 0.055, 0.06], STONE: Colour = [0.33, 0.31, 0.28]
const COPING: Colour = [0.55, 0.52, 0.47], RED: Paint = { colour: [0.6, 0.012, 0.02], burn: 0.05 }
export const around = (r: number, a: number, y: number): At => [Math.sin(a) * r, y, Math.cos(a) * r]

/** A bar from one point to another: square, or a round one of so many sides. */
export function bar(a: At, b: At, thick: number, paint: Colour | Paint, sides = 0): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), length = way.length()
  const solid = sides ? new THREE.CylinderGeometry(thick / 2, thick / 2, length, sides, 1, true) : box(thick, length, thick)
  solid.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, way.normalize()))
  return part(solid, paint, { at: from.addScaledVector(way, length / 2).toArray() })
}
/** A wall that follows a circle: its face to the middle, its back and its top. */
function curved(r: number, thick: number, from: number, to: number, y0: number, y1: number, paint: Colour): THREE.BufferGeometry[] {
  const steps = Math.max(2, Math.round(((to - from) * r) / 1.6)), top = new THREE.RingGeometry(r - thick / 2, r + thick / 2, steps, 1, from - Math.PI / 2, to - from)
  const side = (at: number): THREE.BufferGeometry => part(new THREE.CylinderGeometry(at, at, y1 - y0, steps, 1, true, from, to - from), paint, { at: [0, (y0 + y1) / 2, 0] })
  const inner = side(r - thick / 2), normal = inner.getAttribute('normal')
  for (let i = 0; i < normal.count; i += 1) normal.setXYZ(i, -normal.getX(i), 0, -normal.getZ(i))
  return [inner, side(r + thick / 2), part(top.rotateX(-Math.PI / 2), paint, { at: [0, y1, 0] })]
}

/** Ways across the island, that nothing blocks: headings from and to. */
const WAYS = [[2.4, 14], [80, 92], [181, 193], [279, 290.5]] as const
/** Headings from and to, and where the bed starts: `circularGround.ts` paints what grows between them. */
export const FLOWERS = [[100, 172, 28.9], [-60, -6, 28.9], [22, 69, 30]] as const
const open = (a: number): boolean => WAYS.some(([from, to]) => a > from && a < to)

/** The bushes: `circularHedge.ts` draws them. */
export function bushes(): Bush[] {
  const found: Bush[] = [], random = seeded(66), add = (r: number, a: number, wide: number, tall: number, tone: Colour): void => { if (!open(a)) { const [x, , z] = around(r, a * DEG, 0); found.push({ x, z, wide, tall, tone }) } }
  // Balls of cypress along the lawns, five metres apart.
  for (let i = 0; i < 66; i += 1) if (Math.abs((i / 66) * 360 - 219.5) > 10) add(55.7 + Math.sin(i * 2.1) * 0.4, (i / 66) * 360, 0.95 + random() * 0.1, 2.05 + random() * 0.25, [0.03, 0.085, 0.028])
  // The belt between the path and the kerb, from the east round the north to the west: three rows, none of them straight.
  for (const [r, a, kind] of belt()) if (kind < 0.6) add(r, a, 0.7 + random() * 0.5, kind < 0.4 ? 0.95 + random() * 0.6 : 1.35 + random() * 0.9, kind < 0.4 ? [0.13, 0.17, 0.09] : [0.045, 0.13, 0.03])
  // The flowers of the round square, along the rim of its lawns: poinsettias, thick enough to be one red band from the air.
  for (const [from, to, r] of FLOWERS) for (let row = 0; row < 2; row += 1) for (let a = from + row; a < to; a += 1.5) add(r + 0.45 + row * 0.72 + random() * 0.2, a + random() * 0.4, 0.40 + random() * 0.1, 0.46 + random() * 0.14, random() < 0.86 ? [0.46, 0.02, 0.03] : [0.06, 0.13, 0.04])
  return found
}
function belt(): (readonly [r: number, a: number, kind: number])[] {
  const random = seeded(1885), found: (readonly [number, number, number])[] = []
  for (let row = 0; row < 3; row += 1) for (let a = 82 + row; a < 258; a += 2.45) found.push([58.9 + row * 1.75 + random() * 0.8, a + random() * 1.3, random()])
  return found
}
/** And between them, tall grass that opens like a fountain, a triangle a blade. */
function grass(): THREE.BufferGeometry {
  const random = seeded(7), position: number[] = [], normal: number[] = [], colour: number[] = []
  for (const [r, deg, kind] of belt()) {
    if (kind < 0.6 || open(deg)) continue
    const [x, , z] = around(r, deg * DEG, 0), tall = 1 + random() * 0.8, tone: Colour = random() < 0.6 ? [0.12, 0.17, 0.05] : [0.3, 0.24, 0.11]
    for (let i = 0; i < 13; i += 1) {
      const a = i * 2.39996, out = tall * (0.25 + 0.45 * random()), high = tall * (0.7 + 0.45 * random()), nx = Math.sin(a), nz = Math.cos(a), shade = 0.7 + 0.8 * random()
      position.push(x + nz * 0.07, 0, z - nx * 0.07, x - nz * 0.07, 0, z + nx * 0.07, x + nx * out, high, z + nz * out)
      for (let k = 0; k < 3; k += 1) { normal.push(nx * 0.9, 0.35, nz * 0.9); colour.push(tone[0] * shade, tone[1] * shade, tone[2] * shade, 0) }
    }
  }
  const geometry = new THREE.BufferGeometry()
  for (const [name, values, size] of [['position', position, 3], ['normal', normal, 3], ['aColor', colour, 4]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size))
  return geometry
}
/** Benches along the rim, of slats on two iron feet, looking at the fountain. */
function benches(): THREE.BufferGeometry[] {
  const wood: Colour = [0.24, 0.085, 0.04]
  return [102, 114, 126, 138, 150, 162, -12, -24, -36, -48].flatMap((deg) => {
    const one = [part(box(1.9, 0.07, 0.46), wood, { at: [0, 0.45, 0] }), part(box(1.9, 0.4, 0.06), wood, { at: [0, 0.76, 0.24], turn: [0.2, 0, 0] })]
    for (const s of [-0.75, 0.75]) one.push(part(box(0.07, 0.45, 0.5), IRON, { at: [s, 0.22, 0.02] }))
    const [x, , z] = around(27.3, deg * DEG, 0)
    return one.map((piece) => piece.rotateY(deg * DEG).translate(x, 0, z))
  })
}
/** The playground of the east: a tower with its roof and slide, a swing and two animals on a spring. */
function playground(): THREE.BufferGeometry[] {
  const red: Colour = [0.5, 0.03, 0.025], yellow: Colour = [0.62, 0.36, 0.02], blue: Colour = [0.03, 0.14, 0.42], parts: THREE.BufferGeometry[] = []
  for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]] as const) parts.push(part(box(0.11, 2.9, 0.11), yellow, { at: [38 + x, 1.45, 4.4 + z] }))
  parts.push(part(box(1.5, 0.1, 1.5), blue, { at: [38, 1.3, 4.4] }), part(new THREE.ConeGeometry(1.35, 1.0, 4, 1, true).rotateY(Math.PI / 4), red, { at: [38, 3.35, 4.4] }))
  parts.push(part(box(1.4, 0.7, 0.05), blue, { at: [38, 1.7, 5.1] }), part(box(0.05, 0.7, 1.4), yellow, { at: [38.7, 1.7, 4.4] }))
  // The slide down to the west, and the ladder behind.
  parts.push(bar([37.3, 1.32, 4.4], [34.9, 0.3, 4.4], 0.08, red), ...[-0.3, 0, 0.3].map((s) => bar([37.3, 1.36 + Math.abs(s) * 0.4, 4.4 + s], [34.8, 0.32 + Math.abs(s) * 0.4, 4.4 + s], 0.28, red)))
  for (let i = 1; i < 5; i += 1) parts.push(part(box(0.7, 0.05, 0.08), IRON, { at: [38, i * 0.26, 3.66 - (4 - i) * 0.12] }))
  for (const z of [3.4, 7]) parts.push(bar([32, 2.2, z], [31.3, 0, z], 0.09, yellow), bar([32, 2.2, z], [32.7, 0, z], 0.09, yellow))
  parts.push(bar([32, 2.2, 3.4], [32, 2.2, 7], 0.1, yellow))
  for (const z of [4.5, 5.9]) parts.push(part(box(0.24, 0.05, 0.5), IRON, { at: [32, 0.5, z] }), bar([32, 0.5, z - 0.22], [32, 2.2, z - 0.22], 0.02, IRON, 3), bar([32, 0.5, z + 0.22], [32, 2.2, z + 0.22], 0.02, IRON, 3))
  for (const [x, z, tone] of [[51, 4.6, red], [53.4, 6.4, blue]] as const) parts.push(part(box(0.9, 0.42, 0.2), tone, { at: [x, 0.62, z] }), part(box(0.3, 0.46, 0.18), tone, { at: [x + 0.42, 0.95, z] }), bar([x, 0.08, z], [x, 0.45, z], 0.16, IRON, 5))
  return parts
}
export const garden = (): THREE.BufferGeometry[] => [grass(), ...cycads(), ...benches(), ...playground()]

/** The masts of the tram round the island: square, dark, nine metres tall. Where the platform runs, from the west by the south to the east, each has an arm to both tracks. */
export function masts(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [], many = 26, r = 63.2, wire: Paint = { colour: [0.02, 0.022, 0.026] }
  const tracks = (a: number): boolean => a < 84 || a > 262
  for (let i = 0; i < many; i += 1) {
    const deg = (i / many) * 360 + 3, a = deg * DEG, next = a + (Math.PI * 2) / many, [x, , z] = around(r, a, 0)
    parts.push(part(box(0.34, 9, 0.34), IRON, { at: [x, 4.5, z], turn: [0, a, 0] }), part(box(0.62, 0.12, 0.62), IRON, { at: [x, 0.06, z], turn: [0, a, 0] }), part(box(0.42, 0.1, 0.42), [0.11, 0.12, 0.13], { at: [x, 9.02, z], turn: [0, a, 0] }))
    parts.push(bar(around(r, a, 8.7), around(r, next, 8.7), 0.03, wire, 3))
    if (!tracks(deg)) continue
    for (const s of [-1, 1]) {
      // The same wire as the rest of the line's (`tramWay.ts`), over the middle of each track.
      const end = r + s * 1.9
      parts.push(bar(around(r, a, 7.0), around(end, a, 6.3), 0.09, IRON, 4), bar(around(r, a, 8.1), around(end - s * 0.3, a, 6.45), 0.06, IRON, 4), bar(around(end, a, 6.3), around(end, a, WIRE), 0.05, IRON, 4))
      if (tracks(deg + 360 / many)) parts.push(bar(around(end, a, WIRE), around(end, next, WIRE), 0.026, wire, 3), bar(around(end, a, WIRE + 1.1), around(end, next, WIRE + 1.1), 0.026, wire, 3))
    }
  }
  return parts
}

/** Letters are frames, open in front and behind: their outline in shares of the capital's height, and the holes and dots apart. */
const GLYPHS: readonly (readonly [wide: number, ...outlines: readonly (readonly number[])[]])[] = [
  [0.84, [0, 0, 0, 1, 0.2, 1, 0.42, 0.6, 0.64, 1, 0.84, 1, 0.84, 0, 0.62, 0, 0.62, 0.5, 0.42, 0.2, 0.22, 0.5, 0.22, 0]],
  [0.56, [0, 0.12, 0, 0.74, 0.2, 0.74, 0.2, 0.2, 0.36, 0.2, 0.36, 0.74, 0.56, 0.74, 0.56, 0, 0.1, 0]],
  [0.42, [0, 0, 0, 0.74, 0.42, 0.74, 0.42, 0.54, 0.2, 0.54, 0.2, 0]],
  [0.48, [0.12, 0, 0, 0.12, 0, 0.62, 0.12, 0.74, 0.48, 0.74, 0.48, 0.55, 0.2, 0.55, 0.2, 0.19, 0.48, 0.19, 0.48, 0]],
  [0.2, [0, 0, 0, 0.74, 0.2, 0.74, 0.2, 0], [0, 0.82, 0, 1, 0.2, 1, 0.2, 0.82]],
  [0.54, [0.1, 0, 0, 0.1, 0, 0.36, 0.1, 0.46, 0.34, 0.46, 0.34, 0.57, 0.05, 0.57, 0.05, 0.74, 0.44, 0.74, 0.54, 0.64, 0.54, 0], [0.2, 0.15, 0.2, 0.31, 0.34, 0.31, 0.34, 0.15]],
]
/** The city's name in red on its stone wall, south-east of the fountain and read from it: from the street one sees it from behind. */
export function letters(): THREE.BufferGeometry[] {
  const r = 29.1, high = 2.5, gap = 0.13, middle = 47 * DEG, parts = [...curved(r, 0.6, 17 * DEG, 78 * DEG, 0, 0.72, STONE), ...curved(r, 0.74, 17 * DEG, 78 * DEG, 0.72, 0.84, COPING)]
  let u = (-(GLYPHS.reduce((n, [w]) => n + w + gap, -gap)) * high) / 2
  for (const [wide, ...outlines] of GLYPHS) {
    const a = middle - (u + (wide * high) / 2) / r, turn = a + Math.PI, letter: THREE.BufferGeometry[] = []
    for (const line of outlines) for (let i = 0; i < line.length; i += 2) {
      const at = (k: number): [number, number] => [(line[k % line.length]! - wide / 2) * high, line[(k + 1) % line.length]! * high + 1.02], [x0, y0] = at(i), [x1, y1] = at(i + 2), l = Math.hypot(x1 - x0, y1 - y0)
      letter.push(part(box(l + 0.09, 0.09, 0.42), RED, { at: [(x0 + x1) / 2, (y0 + y1) / 2, 0], turn: [0, 0, Math.atan2(y1 - y0, x1 - x0)] }))
    }
    for (const s of wide < 0.3 ? [0] : [-0.3, 0.3]) letter.push(part(box(0.1, 0.24, 0.2), RED, { at: [s * wide * high, 0.92, 0] }))
    for (const one of letter) parts.push(one.rotateY(turn).translate(Math.sin(a) * r, 0, Math.cos(a) * r))
    u += (wide + gap) * high
  }
  return parts
}

/** The six cycads round the basin, three stout trunks in each square bed. */
function cycads(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [], edge: Colour = [0.03, 0.05, 0.025]
  for (const [i, [x, z]] of ([[0.5, -16.8], [-15.5, -10.3], [-18.2, 6.4], [-4, 18.2], [11.6, 13.4], [15.8, -5.6]] as const).entries()) {
    parts.push(part(box(2.9, 0.3, 2.9), edge, { at: [x, 0.15, z], turn: [0, i * 0.5, 0] }), part(box(2.4, 0.06, 2.4), [0.07, 0.045, 0.03], { at: [x, 0.32, z], turn: [0, i * 0.5, 0] }))
    for (const [k, [dx, dz, h]] of ([[-0.62, 0.1, 1.95], [0.6, 0.35, 1.7], [0.1, -0.6, 1.45]] as const).entries()) {
      // The stout trunk keeps the stumps of its old leaves, ring over ring.
      const lean = new THREE.Vector3(dx * 0.65, h - 0.25, dz * 0.65), rings: (readonly [number, number])[] = []
      for (let i = 0; i < 5; i += 1) rings.push([0.2 + 0.05 * (i % 2), (lean.length() * i) / 5], [0.26 - 0.05 * (i % 2), (lean.length() * (i + 0.8)) / 5])
      parts.push(part(lathe(rings, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, lean.normalize())), [0.085, 0.052, 0.03], { at: [x + dx * 0.35, 0.25, z + dz * 0.35] }))
      // Its fronds rise, bend and hang, with their stiff leaflets on either side of the rib.
      const leaves: number[] = [], rib = (f: number, t: number): At => { const out = 1.4 - (f % 3) * 0.26, a = f * 2.39996 + k; return [Math.sin(a) * t * out, 0.62 * Math.sin(t * 2.5) + (f % 3) * 0.32 * t, Math.cos(a) * t * out] }
      for (let f = 0; f < 12; f += 1) for (let i = 1; i < 7; i += 1) for (const s of [-1, 1]) {
        const a = f * 2.39996 + k, p = rib(f, i / 7), q = rib(f, (i + 1.1) / 7), w = 0.3 * Math.sin(Math.PI * (0.2 + 0.72 * (i / 7))) * s
        leaves.push(...p, ...q, q[0] + Math.cos(a) * w + Math.sin(a) * 0.1, q[1] + 0.05, q[2] - Math.sin(a) * w + Math.cos(a) * 0.1)
      }
      const crown = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(leaves, 3))
      crown.computeVertexNormals()
      parts.push(part(crown, k % 2 ? [0.035, 0.1, 0.028] : [0.05, 0.125, 0.035], { at: [x + dx, h, z + dz] }))
    }
  }
  return parts
}
