/**
 * What the Christ of Monteagudo stands on, made again for whoever stands beside him: the pedestal course by course, the walls of the castle with
 * nine centuries on them, the village seen from over it, and the orchards of the vega as far as the lamps of the horizon. The crag is the one the
 * city sees (`../monteagudo.ts`): the card has it already.
 *
 * Counted in photographs: brick at the four corners and concrete between them, twice as much of the one as of the other; on the front the Virgin with
 * her child (she comes with him, `christ.ts`) and under her a niche with its arch, its toothed stones and its shelf; a plain cornice as tall as a man's
 * chest; a slab and the ball he stands on; three cables on iron posts round it all; and at the foot four blocks of brick with a window to each side.
 */
import * as THREE from 'three'
import { castle, FACING, floods, square } from '../monteagudo'
import { BRICK, CONCRETE, EARTH, IRON, LAMP, mix, Model, noise, PLACE, smooth, type Block, type Cloth, type Flood, type Vec } from '../monteagudoModel'
import { streetLamps, village } from '../monteagudoVillage'
import type { Shared } from '../materials'
import type { Turns } from '../turns'
import { CHRIST_GROUND_FRAGMENT, CHRIST_GROUND_VERTEX, ORCHARD_FRAGMENT, ORCHARD_VERTEX, ORCHARDS, POOLS, WIRE_FRAGMENT, WIRE_VERTEX } from './christGroundShader'
import { HEIGHTS } from './christPlan'

/** Half of what the pedestal is across at its foot and under its cornice, and where each is. */
const SHAFT = { foot: 109, head: 122.65, low: 3.72, high: 3.02 } as const
/** Of each half, what is concrete. */
const PANEL = 0.62
/** Of its cornice, and of the slab under the ball: half across. */
const CORNICE = 3.2, SLAB = 1.95
/** Across it and from where to where, up to where its arch begins. */
const NICHE = { half: 0.65, sill: 110.95, spring: 113.3, deep: 0.62, frame: 0.62 } as const
/** How far in the concrete is from the brick, and the three bands it goes in by under the cornice: how far under it each ends, and how far in it is. */
const SUNK = 0.42, BANDS = [[0.1, 0.08], [0.32, 0.18], [0.55, 0.3]] as const

/** The city's, but finer: as many times as it is told. */
class Fine extends Model {
  finer = 1
  override cloth(cols: number, rows: number, point: (i: number, j: number) => Vec, how: Cloth): void {
    const k = this.finer, { share, open } = how
    super.cloth(cols * k, rows * k, (i, j) => point(i / k, j / k), k === 1 ? how : { ...how, share: share && ((i, j, p) => share(i / k, j / k, p)), open: open && ((i, j) => open(i / k, j / k)) })
  }

  /** A wall of rammed earth, in one skin from the middle of its top to its foot: nothing in it is straight any more, and its corners least of all. */
  earth({ x, z, wide, deep, turn = 0, from, to, batter = 0, ragged = 0, share = 1 }: Block): void {
    const c = Math.cos(turn), s = Math.sin(turn), across = Math.max(3, Math.round(wide / 0.95)), along = Math.max(3, Math.round(deep / 0.95)), round: [number, number][] = []
    for (let i = 0; i < across; i += 1) round.push([(i / across) * 2 - 1, 1])
    for (let i = 0; i < along; i += 1) round.push([1, 1 - (i / along) * 2])
    for (let i = 0; i < across; i += 1) round.push([1 - (i / across) * 2, -1])
    for (let i = 0; i < along; i += 1) round.push([-1, (i / along) * 2 - 1])
    // From the middle of the top to its edge, over it, and down. All but from the middle: a row that met in a point there would look down the hollow.
    const lid = [0.004, 0.45, 0.82, 0.975], drop = to - from, rows = Math.max(4, Math.round(drop / 1.15))
    this.cloth(round.length, lid.length + rows - 1, (i, j) => {
      const [u, v] = round[i]!, inner = j < lid.length ? lid[j]! : 1, t = j < lid.length ? 1 : 1 - (j - lid.length + 1) / rows
      // Corners go first.
      const worn = 1 - 0.055 * Math.max(0, Math.abs(u) + Math.abs(v) - 1.4) * (1 + 1.5 * t), a = u * inner * worn * (wide / 2 - batter * t), b = v * inner * worn * (deep / 2 - batter * t)
      const px = x + a * c - b * s, pz = z + a * s + b * c
      const top = to + ((noise(px * 0.42, to, pz * 0.42) - 0.5) * 2.2 + (noise(px * 1.4, to + 9, pz * 1.4) - 0.5) * 1.1) * ragged - (inner < 0.95 ? 0.7 * ragged ** 0.5 : 0), y = mix(from, top, t)
      // What has fallen off it: hollows as large as a man, and smaller ones along each course.
      const big = noise(px * 0.5, y * 0.42, pz * 0.5) - 0.5, small = noise(px * 1.7 + 9, y * 1.5, pz * 1.7) - 0.5, off = (0.55 * big + 0.24 * small - 0.16) * Math.min(1, ragged + 0.35) * (0.5 + 0.7 * t) * inner
      const l = Math.hypot(a, b) || 1, ox = (a * c - b * s) / l, oz = (a * s + b * c) / l
      return [px + ox * off, y + (inner < 1 ? small * 0.5 : 0), pz + oz * off]
    }, { kind: EARTH, flip: true, wrap: true, share: (_i, j, p) => share * mix(0.66, 1.2, noise(p[0] * 0.3, p[1] * 0.22, p[2] * 0.3)) * (j < lid.length ? 0.5 : 1) })
  }
}

/** Takes note of the blocks instead of making them: the castle is told once. */
class Notes extends Model {
  readonly blocks: Block[] = []
  readonly faces: Vec[][] = []
  constructor() { super({ castle: [], christ: [], street: [] }, 1, 0) }
  override block(one: Block): void { this.blocks.push(one) }
  override face4(corners: readonly Vec[]): void { this.faces.push([...corners]) }
}

const on = (x: number, y: number, z: number): Vec => { const [a, b] = square(x, z); return [a, y, b] }
/** On one of the four sides, `u` across it from its middle in shares of its half, at a height, and so far in. */
const onSide = (side: number, u: number, y: number, sunk: number): Vec => {
  const a = (side * Math.PI) / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), half = mix(SHAFT.low, SHAFT.high, (y - SHAFT.foot) / (SHAFT.head - SHAFT.foot)), x = u * half, z = half - sunk
  return on(x * c + z * s, y, -x * s + z * c)
}
/** How far in the concrete is, so far from the brick and so far under the cornice. */
const sunkAt = (edge: number, under: number): number => edge < 0.01 ? 0 : BANDS.find(([to]) => under < to - 0.005)?.[1] ?? SUNK

function* pedestal(m: Fine): Turns<void> {
  const turned = (x: number, z: number, wide: number, from: number, to: number, kind: number, finer: number, batter = 0, share = 1): void => {
    const [a, b] = square(x, z)
    m.finer = finer
    m.block({ x: a, z: b, wide, deep: wide, turn: FACING - Math.PI, from, to, kind, batter, share })
    m.finer = 1
  }
  turned(0, 0, 11, 102, 106.4, BRICK, 5, 0.5)
  turned(0, 0, 7.9, 104, SHAFT.foot + 0.2, CONCRETE, 4)
  yield
  for (const sx of [-4.2, 4.2]) for (const sz of [-4.2, 4.2]) {
    // Rough below; over it, standing out, a course, a window to each side, and another course.
    turned(sx, sz, 3.3, 104, 110.9, BRICK, 4)
    turned(sx, sz, 3.76, 110.9, 111.75, BRICK, 4)
    turned(sx, sz, 2.7, 111.75, 112.55, BRICK, 3, 0, 0.1)
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) turned(sx + dx * 1.36, sz + dz * 1.36, 1.02, 111.75, 112.55, BRICK, 2)
    turned(sx, sz, 3.76, 112.55, 113.45, BRICK, 4)
    yield
  }
  const { foot, head } = SHAFT, all = head - foot
  for (let side = 0; side < 4; side += 1) {
    // Brick at both ends, with its edge a little worn.
    for (const s of [-1, 1]) {
      const from = s < 0 ? -1 : PANEL, to = s < 0 ? -PANEL : 1
      m.cloth(6, 40, (i, j) => {
        const y = head - (j / 40) * all, u = mix(from, to, i / 6), p = onSide(side, u, y, 0), rough = 0.05 * (noise(p[0] * 2.3, y * 2.6, p[2] * 2.3) - 0.5)
        return onSide(side, u - s * rough * 0.12, y, rough)
      }, { kind: BRICK, flip: true })
    }
    yield
    // The concrete between them, in pieces round the niche.
    const half = (y: number): number => PANEL * mix(SHAFT.low, SHAFT.high, (y - foot) / all), sill = foot + 0.02, lintel = head - 0.005
    /** `as`: metres from the middle, from edge to edge, at a height. */
    const panel = (as: (y: number) => number[], ys: readonly number[]): void => {
      m.cloth(as(ys[0]!).length - 1, ys.length - 1, (i, j) => {
        const y = ys[j]!, a = as(y)[i]!
        return onSide(side, a / mix(SHAFT.low, SHAFT.high, (y - foot) / all), y, sunkAt(half(y) - Math.abs(a), lintel - y))
      }, { kind: CONCRETE, flip: true, thin: 0.9, share: (i, j) => mix(0.55, 1, smooth(foot, foot + 5, ys[j]!)) * (i ? 1 : 0.8) })
    }
    const inner = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, k) => mix(from, to, k / n)), down = (from: number, to: number): number[] => inner(from, to, Math.max(1, Math.round((from - to) / 0.45)))
    const whole = (y: number): number[] => { const w = half(y); return [-w, -w + 0.02, ...inner(0.2 - w, w - 0.2, 8), w - 0.02, w] }
    const top = [lintel, ...BANDS.flatMap(([to]) => [lintel - to + 0.02, lintel - to - 0.01])], arch = NICHE.spring + NICHE.half + 0.1
    if (side) { panel(whole, [...top, ...down(lintel - 0.8, sill)]); yield; continue }
    panel(whole, [...top, ...down(lintel - 0.8, arch)])
    panel(whole, down(NICHE.sill, sill))
    // To each side of the niche; what is left between its arch and the square it is in goes with it.
    panel((y) => { const w = half(y); return [-w, -w + 0.02, ...inner(0.2 - w, -NICHE.half - 0.1, 3)] }, down(arch, NICHE.sill))
    panel((y) => { const w = half(y); return [...inner(NICHE.half + 0.1, w - 0.2, 3), w - 0.02, w] }, down(arch, NICHE.sill))
    yield
    niche(m)
  }
  yield
  // The cornice, as it was poured, with its lower edge gone here and there.
  m.finer = 6
  m.block({ x: 0, z: 0, wide: CORNICE * 2, deep: CORNICE * 2, turn: FACING - Math.PI, from: head, to: HEIGHTS.top, kind: CONCRETE })
  yield
  m.block({ x: 0, z: 0, wide: SLAB * 2, deep: SLAB * 2, turn: FACING - Math.PI, from: HEIGHTS.top - 0.1, to: HEIGHTS.top + 0.45, kind: CONCRETE })
  m.finer = 1
}

/** Its arch, the stones round it, and the dark in it. Always on the front. */
function niche(m: Model): void {
  const { half, sill, spring, deep, frame } = NICHE, width = (y: number): number => mix(SHAFT.low, SHAFT.high, (y - SHAFT.foot) / (SHAFT.head - SHAFT.foot)), plane = SUNK, front = plane - 0.12
  const at = (a: number, y: number, sunk: number): Vec => onSide(0, a / width(y), y, sunk)
  // Round its opening, from the left of its sill over the arch to the right of it.
  const n = 14, round: [number, number][] = [[-half, sill], [-half, mix(sill, spring, 0.33)], [-half, mix(sill, spring, 0.66)], ...Array.from({ length: n + 1 }, (_, k): [number, number] => { const b = Math.PI * (1 - k / n); return [Math.cos(b) * half, spring + Math.sin(b) * half] }), [half, mix(sill, spring, 0.66)], [half, mix(sill, spring, 0.33)], [half, sill]]
  const last = round.length - 1
  /** Out from that line, square to it. */
  const off = (k: number, by: number): [number, number] => { const [a, y] = round[k]!; return y <= spring ? [a + Math.sign(a) * by, y] : [a * (1 + by / half), spring + (y - spring) * (1 + by / half)] }
  m.cloth(last, 4, (i, j) => { const [a, y] = round[i]!; return at(a, y, front + (j / 4) * deep) }, { kind: CONCRETE, flip: true, share: (_i, j) => 0.8 - 0.17 * j, open: (_i, j) => 0.9 - 0.18 * j })
  // The wall behind, whitewashed once.
  m.cloth(last, 1, (i, j) => { const [a, y] = round[i]!; return at(a * (1 - j), j ? sill : y, front + deep) }, { kind: CONCRETE, flip: true, share: () => 0.4, open: () => 0.35 })
  // Its stones: round the arch all alike, and down each side one long and one short.
  for (let k = 0; k < last; k += 1) {
    const [a0, y0] = round[k]!, [a1, y1] = round[k + 1]!
    if (Math.max(y0, y1) <= spring + 1e-6) continue
    const [b0, z0] = off(k, frame), [b1, z1] = off(k + 1, frame)
    m.face4([at(a0, y0, front), at(a1, y1, front), at(b1, z1, front), at(b0, z0, front)], CONCRETE)
    m.face4([at(b0, z0, front), at(b1, z1, front), at(b1, z1, plane + 0.02), at(b0, z0, plane + 0.02)], CONCRETE, 0.7)
  }
  const teeth = 9
  for (const s of [-1, 1]) for (let k = 0; k < teeth; k += 1) {
    const y0 = mix(sill - 0.5, spring, k / teeth), y1 = mix(sill - 0.5, spring, (k + 1) / teeth), out = half + (k % 2 ? frame * 0.62 : frame + 0.2), [a, b] = s < 0 ? [-out, -half] : [half, out]
    m.face4([at(a, y0, front), at(b, y0, front), at(b, y1, front), at(a, y1, front)], CONCRETE)
    const edge = s < 0 ? a : b, side = [at(edge, y0, front), at(edge, y0, plane + 0.02), at(edge, y1, plane + 0.02), at(edge, y1, front)]
    m.face4(s < 0 ? side.reverse() : side, CONCRETE, 0.6)
    m.face4([at(a, y1, front), at(b, y1, front), at(b, y1, plane + 0.02), at(a, y1, plane + 0.02)], CONCRETE, 0.4)
    m.face4([at(a, y0, plane + 0.02), at(b, y0, plane + 0.02), at(b, y0, front), at(a, y0, front)], CONCRETE, 1.1)
  }
  // Between them and the square that was left open for it.
  const lid = spring + half + 0.1
  for (let k = 0; k < last; k += 1) {
    const edge = (i: number): [number, number] => { const [a, y] = round[i]!; return y <= spring ? [Math.sign(a) * (half + 0.1), y] : [Math.max(-half - 0.1, Math.min(half + 0.1, a * 1.6)), Math.abs(a * 1.6) >= half + 0.1 ? mix(spring, lid, smooth(0, half, y - spring)) : lid] }
    const [a0, y0] = round[k]!, [a1, y1] = round[k + 1]!, [b0, z0] = edge(k), [b1, z1] = edge(k + 1)
    m.face4([at(a0, y0, plane), at(a1, y1, plane), at(b1, z1, plane), at(b0, z0, plane)], CONCRETE)
  }
  // The shelf before it, on its two brackets.
  for (const [x, wide, y0, y1, out] of [[0, 2.5, sill - 0.42, sill - 0.12, 0.5], [0, 1.5, sill - 0.12, sill, 0.42], [-0.85, 0.42, sill - 0.95, sill - 0.42, 0.4], [0.85, 0.42, sill - 0.95, sill - 0.42, 0.4]] as const) {
    const [a, b] = square(x, width(y0) - plane + out / 2 - 0.1)
    m.block({ x: a, z: b, wide, deep: out + 0.2, turn: FACING - Math.PI, from: y0, to: y1, kind: CONCRETE })
  }
}

/** The floodlights he has round him, each on its arm out of the cornice: where they are, and which way they look. */
export const HIS_LAMPS = [[-3.0, 124.25, 4.35], [3.0, 124.25, 4.35], [-3.6, 124.25, -3.6], [3.6, 124.25, -3.6]] as const
/** And three that nobody will find: there is no wall of the castle where they could stand. They are what a photographer would bring, for the shape of him to be told: most of it from his left, less from the other side, and one behind. How strong each is, beside one of his four. */
export const FAR_LAMPS = [[25, 113, 20, 430], [-23, 112, 21, 83], [-19, 113, -25, 197]] as const

/** Posts, cables that hang from one to the next, and what holds each floodlight. */
function wires(): THREE.BufferGeometry {
  const position: number[] = [], thick: number[] = [], index: number[] = [], SIDES = 5
  const bar = (points: readonly Vec[], half: number): void => {
    points.forEach((p, k) => {
      const a = points[Math.max(0, k - 1)]!, b = points[Math.min(points.length - 1, k + 1)]!, d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      const one = new THREE.Vector3(d.y, -d.x, 0.0001).cross(d).normalize(), two = new THREE.Vector3().crossVectors(d, one), from = position.length / 3
      for (let i = 0; i < SIDES; i += 1) { const t = (i / SIDES) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); position.push(...p); thick.push(one.x * c + two.x * s, one.y * c + two.y * s, one.z * c + two.z * s, half) }
      if (k) for (let i = 0; i < SIDES; i += 1) { const j = (i + 1) % SIDES; index.push(from + i, from + j, from + i - SIDES, from + j, from + j - SIDES, from + i - SIDES) }
    })
  }
  const edge = CORNICE - 0.14, y = HEIGHTS.top, corners = [[-edge, edge], [edge, edge], [edge, -edge], [-edge, -edge]] as const
  corners.forEach(([ax, az], k) => {
    const [bx, bz] = corners[(k + 1) % 4]!
    for (let i = 0; i < 3; i += 1) {
      const t = i / 3, u = (i + 1) / 3, x = mix(ax, bx, t), z = mix(az, bz, t), x1 = mix(ax, bx, u), z1 = mix(az, bz, u)
      bar([on(x, y - 0.25, z), on(x, y + (i ? 1.12 : 1.5), z)], i ? 0.026 : 0.034)
      for (const [high, sag] of [[1.05, 0.05], [0.7, 0.08], [0.35, 0.04]] as const) bar([0, 1, 2, 3, 4].map((s) => on(mix(x, x1, s / 4), y + high - sag * (1 - (s / 2 - 1) ** 2), mix(z, z1, s / 4))), 0.0075)
    }
  })
  for (const [x, h, z] of HIS_LAMPS) {
    const root: Vec = on(Math.sign(x) * Math.min(Math.abs(x), CORNICE), y - 0.3, Math.sign(z) * CORNICE)
    bar([root, on(x, h - 0.32, z), on(x, h - 0.1, z)], 0.024)
  }
  // The lightning rod's cable, down his back and down the pedestal.
  bar([on(-0.4, y + 0.4, -SLAB), on(-1.2, y, -CORNICE - 0.03), on(-1.25, SHAFT.head, -CORNICE - 0.03), on(-1.3, SHAFT.foot, -SHAFT.low - 0.03)], 0.012)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aThick', new THREE.Float32BufferAttribute(thick, 4))
  geometry.setIndex(index)
  return geometry
}

/** Their boxes, with the glass that looks up at him. */
function fixtures(m: Model): void {
  for (const [x, y, z] of HIS_LAMPS) {
    const flat = Math.hypot(x, z), ix = -x / flat, iz = -z / flat, lean = 0.62
    // Across it, up its back, and out of its glass.
    const a = [-iz, 0, ix], g = [ix * lean, Math.sqrt(1 - lean * lean), iz * lean], b = [a[1]! * g[2]! - a[2]! * g[1]!, a[2]! * g[0]! - a[0]! * g[2]!, a[0]! * g[1]! - a[1]! * g[0]!]
    const at = (u: number, v: number, w: number): Vec => on(x + a[0]! * u + b[0]! * v + g[0]! * w, y + a[1]! * u + b[1]! * v + g[1]! * w, z + a[2]! * u + b[2]! * v + g[2]! * w), U = 0.26, V = 0.19, W = 0.07
    const box = [[-U, -V], [U, -V], [U, V], [-U, V]] as const
    box.forEach(([u0, v0], k) => { const [u1, v1] = box[(k + 1) % 4]!; for (const way of [1, -1]) { const four = [at(u0, v0, -W), at(u1, v1, -W), at(u1, v1, W), at(u0, v0, W)]; m.face4(way > 0 ? four : four.reverse(), IRON, 0.2) } })
    m.face4(box.map(([u, v]) => at(u, v, -W)), IRON, 0.1)
    m.face4(box.map(([u, v]) => at(u, v, -W)).reverse(), IRON, 0.1)
    // Its glass burns by itself.
    const first = m.count, n = [g[0]!, g[1]!, g[2]!] as const, [nx, nz] = square(n[0], n[2])
    for (const [u, v] of box) m.vertex(at(u * 0.92, v * 0.9, W + 0.004), nx, n[1], nz, LAMP, 1, 1, [2.6, 2.35, 1.95])
    m.index.push(first, first + 1, first + 2, first, first + 2, first + 3, first, first + 2, first + 1, first, first + 3, first + 2)
  }
}

/** The light that the lamps of the vega leave on the ground, over so many metres (`POOLS`), him in the middle. */
export function* pools(lamps: ArrayLike<number>, streets: readonly Flood[], size = 512): Turns<Uint8Array> {
  const map = new Float32Array(size * size), cell = POOLS / size, spill = 17
  const add = (x: number, z: number, power: number): void => {
    const u = (x / POOLS + 0.5) * size, v = (z / POOLS + 0.5) * size, r = Math.ceil((spill * 2) / cell)
    if (u < r || v < r || u > size - r || v > size - r) return
    for (let j = Math.floor(v) - r; j <= v + r; j += 1) for (let i = Math.floor(u) - r; i <= u + r; i += 1) {
      const d = (((i + 0.5 - u) * cell) ** 2 + ((j + 0.5 - v) * cell) ** 2) / (spill * spill)
      if (d < 4) map[j * size + i]! += power * (1 - d / 4) ** 2 / (1 + d * 3)
    }
  }
  for (let k = 0; k < lamps.length; k += 3) { add(lamps[k]! - PLACE.x, lamps[k + 2]! - PLACE.z, 0.62); if (k % 120 === 0) yield }
  for (const { at, power } of streets) add(at[0], at[2], Math.min(1, 0.3 + power * 0.15))
  yield
  const out = new Uint8Array(size * size)
  for (let at = 0; at < out.length; at += 1) { out[at] = Math.min(255, Math.sqrt(Math.min(1, map[at]!)) * 255); if (at % 65536 === 65535) yield }
  return out
}

/** All that is in it, for the card. */
function* sheet({ count, at, face, lit, index }: Model): Turns<THREE.BufferGeometry> {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(at.slice(0, count * 3), 3))
  yield
  geometry.setAttribute('aFace', new THREE.BufferAttribute(face.slice(0, count * 4), 4, true))
  geometry.setAttribute('aLit', new THREE.BufferAttribute(lit.slice(0, count * 4), 4, true))
  yield
  geometry.setIndex(index)
  return geometry
}

export interface ChristGround { object: THREE.Group; dispose(): void }
/** `far`: the horizon the city has, whose crag and whose lamps serve here too. */
export function* buildChristGround(shared: Shared, far: THREE.Object3D | undefined): Turns<ChristGround> {
  const street = streetLamps(), notes = new Notes()
  castle(notes)
  const m = new Fine({ ...floods(), street }, 40000, 0)
  for (const block of notes.blocks) { m.earth(block); yield }
  // The door that leads nowhere: a hole, a little larger for what has fallen from it.
  for (const face of notes.faces) m.face4(face, IRON, 0)
  yield* pedestal(m)
  fixtures(m)
  yield
  village(m, street, true)
  yield
  const group = Object.assign(new THREE.Group(), { name: 'monteagudo-near' }), made = yield* sheet(m)
  const material = new THREE.ShaderMaterial({ uniforms: { ...shared }, vertexShader: CHRIST_GROUND_VERTEX, fragmentShader: CHRIST_GROUND_FRAGMENT })
  const add = (one: THREE.Mesh, order = 0): void => { one.position.set(PLACE.x, 0, PLACE.z); one.updateMatrix(); one.matrixAutoUpdate = false; one.renderOrder = order; group.add(one) }
  add(new THREE.Mesh(made, material))
  yield
  const rock = (far?.getObjectByName('monteagudo')?.children[0] as THREE.Mesh | undefined)?.geometry
  // Only its last part (`addGroup`): the rest is what was made here. It is the city's, and goes on being so.
  if (rock) add(Object.assign(new THREE.Mesh(rock, [material]), { frustumCulled: false }))
  const lamps = (far?.getObjectByName('lamps') as THREE.Points | undefined)?.geometry.getAttribute('position')
  const light = new THREE.DataTexture(yield* pools(lamps?.array ?? [], street), 512, 512, THREE.RedFormat)
  light.minFilter = light.magFilter = THREE.LinearFilter
  light.needsUpdate = true
  yield
  const disc = new THREE.RingGeometry(40, ORCHARDS, 72, 3).rotateX(-Math.PI / 2)
  // After the plain of the horizon and before its hills and its lamps: it goes away over it, and hides behind the rock.
  add(new THREE.Mesh(disc, new THREE.ShaderMaterial({ uniforms: { ...shared, uPools: { value: light } }, vertexShader: ORCHARD_VERTEX, fragmentShader: ORCHARD_FRAGMENT, transparent: true, depthWrite: false })), 6.2)
  add(new THREE.Mesh(wires(), new THREE.ShaderMaterial({ uniforms: { uSkyLight: shared.uSkyLight, uHeight: shared.uHeight }, vertexShader: WIRE_VERTEX, fragmentShader: WIRE_FRAGMENT, transparent: true, depthWrite: false })), 12)
  return {
    object: group,
    dispose() {
      light.dispose()
      for (const { geometry, material: own } of group.children as THREE.Mesh[]) { if (geometry !== rock) geometry.dispose(); for (const one of [own].flat()) one.dispose() }
    },
  }
}

/** Where the light of the floodlights comes from, for the snow round him. */
export const FLARES = HIS_LAMPS.map(([x, y, z]) => { const [a, b] = square(x, z); return [PLACE.x + a, y, PLACE.z + b, 3.4] as const })
