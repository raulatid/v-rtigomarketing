/**
 * The cars, vans and buses of the town, none of any make. Each body is a table
 * of cross-sections, nose to tail, run into one smooth shell; its glass, lamps
 * and panel gaps are painted once on a sheet, in metres, over the same table.
 * Four grades of each by distance, all of them instanced.
 */
import * as THREE from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { raised } from './grounds'
import type { Materials } from './materials'
import { Places } from './nearField'
import { handOverPicture } from './shape'
import type { Turns } from './turns'
import { POOL_FRAGMENT, POOL_VERTEX } from './vehicleShader'

type Rgb = readonly [number, number, number]
type P2 = readonly [number, number]
type P3 = readonly [number, number, number]
/** z, middle of the roof or bonnet, top of the side, half width, sill: tail to nose, wheels on y = 0. */
type Row = readonly [number, number, number, number, number]

interface Model {
  rows: readonly Row[]
  /** Front and rear axle, and the radius of the wheels. */
  axles: P2
  wheel: number
  /** How much the side glass leans in, per metre of height, and how much the roof arches. */
  tumble: number
  crown: number
  /** Share of the side's height that the wheel arches do not reach. */
  keep: number
  /** Pixels per metre on the sheet. */
  scale: number
  /** Windscreen and rear window: z at the foot and at the roof. */
  screen: P2
  rear: P2 | null
  /** Gaps between doors, front to rear, and panes: z of each corner, foot then head, front then rear. */
  doors: readonly number[]
  panes: readonly (readonly [number, number, number, number])[]
  /** Front seats, the ceiling over them, and where the cabin ends. */
  seat: number
  ceiling: number
  back: number
  /** Black plastic round the arches and along the sill. */
  clad: number
  rim: number
}

const CITY: Model = {
  rows: [
    [-2.02, 0.56, 0.54, 0.62, 0.42], [-2.0, 0.74, 0.7, 0.71, 0.33], [-1.96, 0.92, 0.86, 0.77, 0.27], [-1.84, 1.16, 1.0, 0.815, 0.22], [-1.7, 1.345, 1.02, 0.84, 0.2],
    [-1.4, 1.405, 1.005, 0.862, 0.19], [-0.9, 1.445, 0.985, 0.875, 0.18], [-0.3, 1.46, 0.965, 0.875, 0.17], [0.1, 1.44, 0.95, 0.875, 0.17], [0.32, 1.385, 0.945, 0.875, 0.17],
    [0.7, 1.19, 0.935, 0.872, 0.17], [1.08, 0.975, 0.925, 0.868, 0.17], [1.2, 0.945, 0.91, 0.865, 0.17], [1.55, 0.875, 0.84, 0.845, 0.17], [1.8, 0.785, 0.745, 0.795, 0.18],
    [1.92, 0.7, 0.665, 0.735, 0.2], [1.985, 0.61, 0.58, 0.64, 0.26], [2.02, 0.52, 0.5, 0.5, 0.36],
  ],
  axles: [1.24, -1.3], wheel: 0.305, tumble: 0.46, crown: 0.065, keep: 0.72, scale: 200, screen: [1.06, 0.33], rear: [-1.93, -1.72],
  doors: [0.88, -0.14, -0.97], panes: [[1.1, 1.1, -0.1, -0.12], [-0.17, -0.19, -1.0, -0.94], [-1.05, -0.99, -1.42, -1.26]], seat: 0.02, ceiling: 1.4, back: -1.75, clad: 0, rim: 0,
}
const COMPACT: Model = {
  rows: [
    [-2.16, 0.58, 0.56, 0.64, 0.42], [-2.14, 0.76, 0.72, 0.73, 0.33], [-2.1, 0.95, 0.89, 0.79, 0.27], [-1.98, 1.17, 1.0, 0.835, 0.22], [-1.8, 1.335, 1.02, 0.86, 0.2],
    [-1.45, 1.4, 1.0, 0.885, 0.18], [-0.9, 1.44, 0.975, 0.898, 0.17], [-0.25, 1.455, 0.955, 0.9, 0.16], [0.15, 1.435, 0.945, 0.9, 0.16], [0.4, 1.37, 0.94, 0.9, 0.16],
    [0.78, 1.175, 0.93, 0.897, 0.16], [1.16, 0.965, 0.92, 0.892, 0.16], [1.3, 0.935, 0.9, 0.89, 0.16], [1.68, 0.865, 0.83, 0.868, 0.165], [1.96, 0.77, 0.73, 0.815, 0.175],
    [2.08, 0.69, 0.655, 0.75, 0.2], [2.145, 0.6, 0.57, 0.65, 0.26], [2.18, 0.51, 0.49, 0.5, 0.36],
  ],
  axles: [1.34, -1.3], wheel: 0.318, tumble: 0.47, crown: 0.062, keep: 0.74, scale: 200, screen: [1.14, 0.41], rear: [-2.07, -1.82],
  doors: [0.95, -0.12, -1.0], panes: [[1.2, 1.2, -0.08, -0.1], [-0.15, -0.17, -1.04, -0.98], [-1.1, -1.04, -1.56, -1.36]], seat: 0.05, ceiling: 1.4, back: -1.8, clad: 0, rim: 1,
}
const SALOON: Model = {
  rows: [
    [-2.34, 0.6, 0.58, 0.66, 0.42], [-2.325, 0.8, 0.77, 0.755, 0.33], [-2.28, 0.97, 0.935, 0.81, 0.27], [-2.1, 1.035, 0.985, 0.855, 0.22], [-1.8, 1.085, 1.005, 0.885, 0.19],
    [-1.6, 1.15, 1.005, 0.897, 0.18], [-1.15, 1.345, 0.985, 0.91, 0.17], [-0.8, 1.42, 0.97, 0.915, 0.16], [-0.25, 1.45, 0.955, 0.915, 0.16], [0.2, 1.43, 0.945, 0.915, 0.16],
    [0.46, 1.365, 0.94, 0.915, 0.16], [0.86, 1.165, 0.93, 0.912, 0.16], [1.26, 0.965, 0.92, 0.907, 0.16], [1.42, 0.93, 0.9, 0.9, 0.16], [1.8, 0.865, 0.83, 0.88, 0.165],
    [2.1, 0.775, 0.735, 0.825, 0.175], [2.24, 0.69, 0.655, 0.76, 0.2], [2.31, 0.6, 0.57, 0.66, 0.26], [2.35, 0.51, 0.49, 0.5, 0.36],
  ],
  axles: [1.43, -1.37], wheel: 0.322, tumble: 0.47, crown: 0.06, keep: 0.75, scale: 190, screen: [1.24, 0.47], rear: [-1.62, -1.14],
  doors: [1.05, -0.05, -0.98], panes: [[1.3, 1.3, -0.01, -0.03], [-0.08, -0.1, -1.0, -0.94], [-1.05, -1.0, -1.5, -1.32]], seat: 0.1, ceiling: 1.4, back: -1.35, clad: 0, rim: 1,
}
const CROSSOVER: Model = {
  rows: [
    [-2.2, 0.66, 0.64, 0.66, 0.46], [-2.185, 0.9, 0.86, 0.76, 0.36], [-2.14, 1.08, 1.0, 0.815, 0.3], [-2.02, 1.31, 1.1, 0.855, 0.27], [-1.85, 1.5, 1.125, 0.875, 0.25],
    [-1.45, 1.585, 1.11, 0.9, 0.24], [-0.9, 1.63, 1.085, 0.915, 0.235], [-0.3, 1.64, 1.065, 0.92, 0.23], [0.12, 1.62, 1.055, 0.92, 0.23], [0.38, 1.55, 1.05, 0.92, 0.23],
    [0.76, 1.32, 1.045, 0.918, 0.23], [1.1, 1.1, 1.035, 0.912, 0.23], [1.25, 1.06, 1.02, 0.91, 0.23], [1.65, 1.0, 0.955, 0.89, 0.235], [1.95, 0.92, 0.875, 0.845, 0.25],
    [2.1, 0.82, 0.78, 0.785, 0.27], [2.18, 0.69, 0.66, 0.69, 0.32], [2.22, 0.58, 0.56, 0.54, 0.42],
  ],
  axles: [1.37, -1.3], wheel: 0.348, tumble: 0.4, crown: 0.07, keep: 0.7, scale: 190, screen: [1.09, 0.39], rear: [-2.1, -1.87],
  doors: [0.98, -0.1, -1.0], panes: [[1.16, 1.16, -0.06, -0.08], [-0.13, -0.15, -1.03, -0.97], [-1.09, -1.03, -1.6, -1.42]], seat: 0.06, ceiling: 1.57, back: -1.9, clad: 0.075, rim: 2,
}
const VAN: Model = {
  rows: [
    [-2.71, 2.25, 1.22, 0.93, 0.45], [-2.69, 2.42, 1.23, 0.985, 0.36], [-2.6, 2.5, 1.24, 1.01, 0.32], [-1.8, 2.53, 1.24, 1.02, 0.28], [0, 2.53, 1.24, 1.025, 0.27],
    [0.75, 2.5, 1.24, 1.025, 0.27], [1.02, 2.36, 1.24, 1.025, 0.27], [1.45, 1.95, 1.235, 1.02, 0.27], [1.9, 1.47, 1.22, 1.005, 0.27], [2.02, 1.36, 1.2, 0.995, 0.27],
    [2.25, 1.22, 1.12, 0.97, 0.28], [2.48, 1.02, 0.95, 0.91, 0.3], [2.6, 0.85, 0.8, 0.83, 0.32], [2.67, 0.7, 0.67, 0.73, 0.38], [2.7, 0.6, 0.58, 0.6, 0.46],
  ],
  axles: [1.8, -1.68], wheel: 0.345, tumble: 0.1, crown: 0.1, keep: 0.66, scale: 140, screen: [1.92, 1.06], rear: null,
  doors: [1.72, 0.62], panes: [[2.1, 2.1, 0.72, 0.72]], seat: 0.72, ceiling: 1.88, back: 0.4, clad: 0.05, rim: 3,
}
const BUS: Model = {
  rows: [
    [-6, 2.8, 1.12, 1.16, 0.5], [-5.98, 2.93, 1.12, 1.22, 0.4], [-5.9, 3, 1.12, 1.26, 0.34], [-5.5, 3.05, 1.12, 1.275, 0.32], [0, 3.05, 1.12, 1.275, 0.3], [5.3, 3.05, 1.12, 1.275, 0.3],
    [5.7, 3.02, 1.12, 1.25, 0.31], [5.88, 2.95, 1.1, 1.19, 0.33], [5.97, 2.8, 1.06, 1.08, 0.38], [6, 2.5, 1, 0.95, 0.5],
  ],
  axles: [3.28, -2.62], wheel: 0.48, tumble: 0.035, crown: 0.14, keep: 0.93, scale: 84, screen: [6, 5.9], rear: null,
  doors: [], panes: [], seat: 4.9, ceiling: 2.95, back: -5.7, clad: 0, rim: 3,
}
const MODELS = [CITY, COMPACT, SALOON, CROSSOVER, VAN, BUS]
export const TAXI = 2, DELIVERY = 4, OMNIBUS = 5
export const halfLength = (model: number): number => MODELS[model]!.rows[MODELS[model]!.rows.length - 1]![0]
export const halfWidth = (model: number): number => Math.max(...MODELS[model]!.rows.map((row) => row[3]))

// --- Which ones there are --------------------------------------------------------------------

export interface Vehicle { model: number; paint: Rgb; metal: boolean; taxi: boolean; seed: number }
/** What Spaniards drive: a third white, a good fifth grey, black, silver, and some red and blue. */
const COATS: readonly (readonly [number, Rgb, boolean])[] = [
  [0.32, [0.62, 0.63, 0.63], false], [0.13, [0.10, 0.106, 0.114], true], [0.10, [0.20, 0.21, 0.22], true], [0.16, [0.012, 0.013, 0.015], true], [0.12, [0.40, 0.41, 0.42], true],
  [0.07, [0.30, 0.014, 0.014], false], [0.06, [0.018, 0.045, 0.14], true], [0.04, [0.10, 0.012, 0.018], true],
]
const WHITE = COATS[0]![1], RED: Rgb = [0.42, 0.022, 0.016]

export function anyVehicle(random: () => number, moving: boolean): Vehicle {
  let r = random(), coat = COATS[0]!
  for (const one of COATS) { coat = one; if ((r -= one[0]) < 0) break }
  const kind = random(), seed = random()
  if (moving && kind < 0.11) return { model: TAXI, paint: WHITE, metal: false, taxi: true, seed: seed * 0.7 }
  if (kind < (moving ? 0.19 : 0.05)) return { model: DELIVERY, paint: random() < 0.8 ? WHITE : coat[1], metal: false, taxi: false, seed }
  const k = random()
  return { model: k < 0.34 ? 0 : k < 0.62 ? 1 : k < 0.75 ? 2 : 3, paint: coat[1], metal: coat[2], taxi: false, seed }
}
export const aBus = (random: () => number): Vehicle => ({ model: OMNIBUS, paint: RED, metal: false, taxi: false, seed: random() * 0.7 })

// --- The shell -------------------------------------------------------------------------------

/** Kinds the shader knows apart: what the sheet says, black plastic, tyre, rim, mirror, and a taxi's sign and its green light. */
const SKIN = 0, BLACK = 1, TYRE = 2, RIM = 3, MIRROR = 4, SIGN = 5, FREE = 6
type Side = 'left' | 'right' | 'nose' | 'tail' | 'top'

/** Monotone cubic through the table: no bulge between one row and the next. */
function rowAt({ rows }: Model, z: number): Row {
  let i = 0
  while (i < rows.length - 2 && rows[i + 1]![0] < z) i += 1
  const a = rows[i]!, b = rows[i + 1]!, before = rows[i - 1], after = rows[i + 2]
  const h = b[0] - a[0], t = Math.min(1, Math.max(0, (z - a[0]) / h))
  const value = (k: 1 | 2 | 3 | 4): number => {
    const d = (b[k] - a[k]) / h
    const slope = (d0: number, d1: number): number => (d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1))
    const m0 = before ? slope((a[k] - before[k]) / (a[0] - before[0]), d) : d, m1 = after ? slope(d, (after[k] - b[k]) / (after[0] - b[0])) : d
    return a[k] * (1 + 2 * t) * (1 - t) ** 2 + b[k] * t * t * (3 - 2 * t) + h * (m0 * t * (1 - t) ** 2 + m1 * t * t * (t - 1))
  }
  return [z, value(1), value(2), value(3), value(4)]
}
const archRadius = (model: Model): number => model.wheel * 1.17

/** Half a cross-section, from the sill to the middle of the roof, with more or fewer points. */
function section(model: Model, z: number, grade: number): P2[] {
  const [, top, belt, wide, low] = rowAt(model, z), { wheel, keep, tumble } = model
  let foot = low, flare = 0
  for (const axle of model.axles) {
    const d = Math.abs(z - axle), r = archRadius(model)
    if (d < r && grade < 2) foot = Math.max(foot, wheel + Math.sqrt(r * r - d * d))
    flare = Math.max(flare, Math.exp(-((d / (r * 1.25)) ** 4)))
  }
  const side = (y: number): P2 => {
    const h = (y - low) / (belt - low)
    return [wide - 0.052 * Math.max(0, 1 - h / 0.32) ** 2 - 0.03 * Math.max(0, (h - 0.72) / 0.28) ** 2 - 0.012 * Math.exp(-(((h - 0.46) / 0.15) ** 2)) * (1 - flare) + 0.008 * flare * (h < 0.7 ? 1 : 0), y]
  }
  const waist = low + (belt - low) * keep, lower = grade === 0 ? [0, 0.36, 0.7, 1] : grade === 1 ? [0, 0.5, 1] : [0, 1]
  const points = lower.map((f) => side(foot + (waist - foot) * f))
  if (grade === 0) points.push(side((waist + belt) / 2))
  points.push(side(belt))
  const h = top - belt, crown = Math.min(h * 0.9, model.crown), glass = h - crown, foot_ = side(belt)[0]
  const lean = (g: number): P2 => [foot_ - 0.004 - glass * g * tumble * (0.82 + 0.18 * g), belt + glass * g]
  if (grade === 0) points.push(lean(0.5))
  const [rail] = lean(1), soft = Math.min(1, crown / 0.05)
  points.push(lean(1))
  if (grade < 2) points.push([rail - 0.05 * soft, belt + glass + crown * 0.52])
  if (grade === 0) points.push([rail * 0.58, belt + glass + crown * 0.9])
  points.push([0, top])
  return points
}
/** The roof's or the screen's surface: its height at `x`, on the section at `z`. */
function roofAt(model: Model, z: number, x: number): number {
  const points = section(model, z, 0).slice(-4)
  for (let i = 0; i < 3; i += 1) {
    const [x0, y0] = points[i]!, [x1, y1] = points[i + 1]!
    if (x >= x1) return y0 + ((y1 - y0) * (x0 - x)) / Math.max(1e-4, x0 - x1)
  }
  return points[3]![1]
}
const railAt = (model: Model, z: number): P2 => section(model, z, 0).at(-4)!

class Shell {
  private readonly position: number[] = []
  private readonly part: number[] = []
  private readonly hub: number[] = []
  constructor(private readonly place: (side: Side, a: number, b: number) => P2) {}

  /** Anticlockwise as seen from outside. The sheet's view is the one the triangle faces most. */
  triangle(a: P3, b: P3, c: P3, kind: number, uv?: readonly [P2, P2, P2], hub: P2 = [0, 0]): void {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], l = Math.hypot(nx, ny, nz)
    if (l < 1e-9) return
    const steep = Math.abs(ny / l) < 0.6 ? 0.6 : 0.36
    const side: Side = nz / l > steep ? 'nose' : nz / l < -steep ? 'tail' : ny / l > 0.72 ? 'top' : nx > 0 ? 'left' : 'right'
    for (const [i, p] of [a, b, c].entries()) {
      this.position.push(...p)
      const at = uv ? uv[i]! : kind !== SKIN ? [0, 0] as const : side === 'top' ? this.place(side, p[2], Math.abs(p[0])) : side === 'nose' || side === 'tail' ? this.place(side, Math.abs(p[0]), p[1]) : this.place(side, p[2], p[1])
      this.part.push(at[0], at[1], kind, 0)
      this.hub.push(...hub)
    }
  }
  quad(a: P3, b: P3, c: P3, d: P3, kind: number): void {
    this.triangle(a, b, c, kind)
    this.triangle(a, c, d, kind)
  }
  /** Any solid, all of one kind, with its place on the sheet if it has paint of its own. */
  solid(source: THREE.BufferGeometry, kind: number, at: P3, turn: P3 = [0, 0, 0], scale: P3 = [1, 1, 1], uv?: P2): void {
    const geometry = source.index ? source.toNonIndexed() : source
    geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale)))
    const p = geometry.getAttribute('position'), read = (i: number): P3 => [p.getX(i), p.getY(i), p.getZ(i)]
    for (let i = 0; i < p.count; i += 3) this.triangle(read(i), read(i + 1), read(i + 2), kind, uv && [uv, uv, uv])
    geometry.dispose()
    source.dispose()
  }
  done(): THREE.BufferGeometry {
    const loose = new THREE.BufferGeometry()
    loose.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    loose.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 4))
    loose.setAttribute('aHub', new THREE.Float32BufferAttribute(this.hub, 2))
    return mergeVertices(toCreasedNormals(loose, 0.72))
  }
}

/** `grade` 0 is for arm's length, 1 for across the street, 2 for the end of it, 3 from the air: some twenty pixels. */
function buildShell(model: Model, sheet: Sheet, index: number, grade: number): THREE.BufferGeometry {
  const shell = new Shell((side, a, b) => sheet.place(index, side, a, b))
  const { rows, axles, wheel } = model, bus = model === BUS, arch = archRadius(model)

  // Where to cut: the table's own rows, fewer from afar, and round the wheel arches.
  const slack = [0.0015, 0.016, 0.05, 0.16][grade]!, cuts: number[] = []
  const keep = (from: number, to: number): void => {
    let worst = 0, at = -1
    for (let i = from + 1; i < to; i += 1) {
      const t = (rows[i]![0] - rows[from]![0]) / (rows[to]![0] - rows[from]![0])
      for (const k of [1, 2, 3] as const) {
        const miss = Math.abs(rows[from]![k] + (rows[to]![k] - rows[from]![k]) * t - rows[i]![k])
        if (miss > worst) { worst = miss; at = i }
      }
    }
    if (worst > slack) { keep(from, at); cuts.push(rows[at]![0]); keep(at, to) }
  }
  cuts.push(rows[0]![0])
  keep(0, rows.length - 1)
  cuts.push(rows.at(-1)![0])
  const rim = grade === 0 ? [1.004, 0.985, 0.88, 0.62, 0.3] : [1.004, 0.95, 0.55]
  const arches = grade < 2 ? axles.flatMap((axle) => [...rim.flatMap((r) => [axle - arch * r, axle + arch * r]), axle]) : []
  const apart = grade === 0 ? 0.035 : 0.07
  const stations = [...cuts.filter((z) => !arches.some((other) => Math.abs(other - z) < apart)), ...arches].sort((a, b) => a - b)
  const ribs = stations.map((z) => section(model, z, grade).map(([x, y]): P3 => [x, y, z]))
  const mirror = ([x, y, z]: P3): P3 => [-x, y, z]
  const both = (a: P3, b: P3, c: P3, d: P3, kind: number): void => {
    shell.quad(a, b, c, d, kind)
    shell.quad(mirror(d), mirror(c), mirror(b), mirror(a), kind)
  }
  for (let i = 0; i + 1 < ribs.length; i += 1) {
    const here = ribs[i]!, next = ribs[i + 1]!
    for (let j = 0; j + 1 < here.length; j += 1) both(here[j]!, here[j + 1]!, next[j + 1]!, next[j]!, SKIN)
    // The floor, which over each axle is the inside of its arches.
    if (grade < 2) both([0, here[0]![1], here[0]![2]], here[0]!, next[0]!, [0, next[0]![1], next[0]![2]], BLACK)
  }
  for (const [rib, out] of [[ribs[0]!, -1], [ribs.at(-1)!, 1]] as const) {
    const middle: P3 = [0, (rib[0]![1] + rib.at(-1)![1]) / 2, rib[0]![2]], ring = [[0, rib[0]![1], rib[0]![2]] as const, ...rib]
    for (let j = 0; j + 1 < ring.length; j += 1) {
      const [a, b] = out > 0 ? [ring[j]!, ring[j + 1]!] : [ring[j + 1]!, ring[j]!]
      shell.triangle(middle, a, b, SKIN)
      shell.triangle(middle, mirror(b), mirror(a), SKIN)
    }
  }

  // --- Wheels ---------------------------------------------------------------------------------
  const sides = [18, 9, 7, 0][grade]!, hold = wheel * (bus ? 0.6 : 0.68)
  if (grade === 3) for (const axle of axles) for (const s of [1, -1] as const) {
    const x = s * (rowAt(model, axle)[3] + 0.02), at = (k: number): P3 => { const a = (s * k * Math.PI * 2) / 5; return [x, wheel + Math.cos(a) * wheel, axle + Math.sin(a) * wheel] }
    for (const k of [1, 2, 3]) shell.triangle(at(0), at(k), at(k + 1), BLACK)
  }
  else for (const axle of axles) {
    const out = rowAt(model, axle)[3] - (bus ? 0.03 : 0.022), wide = bus ? 0.3 : 0.2
    const tread: P2[] = grade === 0 ? [[hold, out - 0.012], [wheel * 0.93, out], [wheel, out - 0.03], [wheel, out - wide]] : grade === 1 ? [[hold, out], [wheel, out - 0.01], [wheel, out - wide]] : [[hold, out + 0.03], [wheel, out + 0.03]]
    for (const s of [1, -1] as const) {
      const at = (r: number, x: number, i: number): P3 => { const a = (i / sides) * Math.PI * 2; return [s * x, wheel + Math.cos(a) * r, axle + Math.sin(a) * r] }
      const face = (i: number, r: number): P2 => { const a = (i / sides) * Math.PI * 2; return sheet.rim(model.rim, Math.sin(a) * r, Math.cos(a) * r) }
      for (let i = 0; i < sides; i += 1) {
        for (let j = 0; j + 1 < tread.length; j += 1) {
          const [r0, x0] = tread[j]!, [r1, x1] = tread[j + 1]!, a = at(r0, x0, i), b = at(r1, x1, i), c = at(r1, x1, i + 1), d = at(r0, x0, i + 1)
          for (const [p, q, r] of s > 0 ? [[a, b, c], [a, c, d]] as const : [[c, b, a], [d, c, a]] as const) shell.triangle(p, q, r, TYRE, undefined, [wheel, axle])
        }
        // The rim: a shallow dish.
        const [, lip] = tread[0]!, hub: P3 = [s * (lip - (grade === 0 ? (bus ? 0.09 : 0.035) : 0)), wheel, axle], a = at(hold, lip, i), b = at(hold, lip, i + 1)
        if (s > 0) shell.triangle(hub, a, b, RIM, [face(0, 0), face(i, 1), face(i + 1, 1)], [wheel, axle])
        else shell.triangle(hub, b, a, RIM, [face(0, 0), face(i + 1, 1), face(i, 1)], [wheel, axle])
      }
      if (grade === 0) {
        // Behind it, dark: the far side of the street is not seen through the arch.
        const inner = out - wide - 0.02
        for (let i = -4; i < 4; i += 1) {
          const p = (k: number): P3 => [s * inner, wheel + Math.cos((k / 4) * 1.75) * arch, axle + Math.sin((k / 4) * 1.75) * arch], c: P3 = [s * inner, wheel, axle]
          if (s > 0) shell.triangle(c, p(i), p(i + 1), BLACK)
          else shell.triangle(c, p(i + 1), p(i), BLACK)
        }
      }
    }
  }

  // --- What stands out of the shell -------------------------------------------------------------
  const plain = sheet.blank, box = (w: number, h: number, d: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d)
  if (grade < 2 && !bus) {
    const z = model.screen[0] - (model === VAN ? 0.38 : 0.3), [, , belt, wide] = rowAt(model, z), tall = model === VAN ? 2 : 1
    for (const s of [1, -1] as const) {
      const x = s * (wide + 0.075), y = belt + 0.055 * tall
      if (grade === 0) shell.solid(new THREE.SphereGeometry(0.5, 7, 5), model.clad && model === VAN ? BLACK : SKIN, [x, y + 0.02, z], [0, s * 0.12, 0], [0.21, 0.155 * tall, 0.15], plain)
      else shell.solid(box(0.18, 0.13 * tall, 0.1), SKIN, [x, y + 0.02, z], [0, s * 0.12, 0], [1, 1, 1], plain)
      if (grade === 0) {
        shell.solid(new THREE.PlaneGeometry(0.15, 0.105 * tall), MIRROR, [x, y + 0.02, z - 0.077], [0, Math.PI + s * 0.12, 0])
        shell.solid(box(0.1, 0.03, 0.07), BLACK, [s * (wide - 0.02), belt + 0.005, z + 0.01])
      }
    }
  }
  if (model === CROSSOVER && grade < 2) {
    for (const s of [1, -1] as const) {
      const [x, y] = railAt(model, -0.6)
      shell.solid(box(0.03, 0.045, 1.5), BLACK, [s * (x - 0.045), y + 0.045, -0.68], [0.012, 0, 0])
    }
  }
  if (grade === 0 && !bus && model !== VAN) shell.solid(new THREE.ConeGeometry(0.035, 0.075, 4), BLACK, [0, rowAt(model, model.back + 0.45)[1] + 0.025, model.back + 0.45], [-0.5, 0, 0], [0.5, 1, 2])
  if (model === SALOON) {
    shell.solid(box(0.36, 0.1, 0.13), SIGN, [0, rowAt(model, -0.1)[1] + 0.07, -0.1])
    shell.solid(box(0.05, 0.05, 0.05), FREE, [0.24, rowAt(model, -0.1)[1] + 0.045, -0.1])
  }
  if (bus) {
    // The gas bottles on its back, and mirrors held out in front of the doors.
    if (grade < 2) {
      shell.solid(new THREE.CylinderGeometry(1.02, 1.12, 0.3, 4, 1), SKIN, [0, 3.13, 0.4], [0, Math.PI / 4, 0], [1, 1, 1], plain)
      const hump = new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2)
      shell.solid(hump, SKIN, [0, 2.98, 0.6], [0, 0, 0], [1.12, 0.36, 2.9], plain)
      for (const s of [1, -1] as const) {
        shell.solid(box(0.24, 0.46, 0.13), BLACK, [s * 1.36, 2.3, 6.12])
        shell.solid(box(0.34, 0.05, 0.05), BLACK, [s * 1.2, 2.62, 6.05], [0, s * -0.5, 0])
        if (grade === 0) shell.solid(new THREE.PlaneGeometry(0.2, 0.4), MIRROR, [s * 1.36, 2.3, 6.05], [0, Math.PI, 0])
      }
    }
  }
  return shell.done()
}

// --- The sheet ------------------------------------------------------------------------------------

interface Frame { x: number; y: number; w: number; h: number; s: number; from: number }
const INK = '#f00', GLASS = '#0f0', LAMP = '#00f', CLEAR = '#0ff', LENS = '#f0f', PAINT = '#000', WHITE_INK = '#fff'
const RIMS = 4

/** Five views of each body, drawn in metres: red is black plastic and gaps, green glass, blue a lamp, magenta the dark of its lens, cyan its clear part, white white. */
class Sheet {
  readonly texture: THREE.CanvasTexture
  readonly blank: P2
  private readonly frames = new Map<string, Frame>()
  private readonly rimSize: number
  private half = false
  private readonly g: CanvasRenderingContext2D
  constructor(private readonly size: number) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    this.g = canvas.getContext('2d')!
    this.g.fillStyle = PAINT
    this.g.fillRect(0, 0, size, size)
    const share = size / 2048
    this.rimSize = 128 * share

    // Packed in shelves, the tallest first.
    const wanted = MODELS.flatMap((model, i) => {
      const s = model.scale * share, length = -model.rows[0]![0] + model.rows.at(-1)![0], wide = Math.max(...model.rows.map((r) => r[3])), tall = Math.max(...model.rows.map((r) => r[1]))
      const views: [Side, number, number, number, number][] = [['left', length, tall, s, model.rows[0]![0]], ['nose', wide, tall, s, 0], ['tail', wide, tall, s, 0], ['top', length, wide, s * 0.6, model.rows[0]![0]]]
      if (model === BUS) views.push(['right', length, tall, s, model.rows[0]![0]])
      return views.map(([side, w, h, scale, from]) => ({ key: `${i}${side}`, w: Math.ceil(w * scale) + 6, h: Math.ceil(h * scale) + 6, s: scale, from }))
    }).sort((a, b) => b.h - a.h || b.w - a.w)
    let y = Math.ceil(this.rimSize) + 4
    const shelves: { x: number; y: number; h: number }[] = []
    for (const { key, w, h, s, from } of wanted) {
      let shelf = shelves.find((one) => one.x + w <= size && one.h >= h)
      if (!shelf) {
        shelf = { x: 0, y, h }
        shelves.push(shelf)
        y += h
        if (y > size) throw new Error('[city] the vehicles do not fit on their sheet')
      }
      this.frames.set(key, { x: shelf.x + 3, y: shelf.y + 3, w: w - 6, h: h - 6, s, from })
      shelf.x += w
    }
    this.blank = [(this.rimSize * RIMS + 40 * share) / size, (20 * share) / size]
    this.drawRims()
    this.g.save()
    for (const [i, model] of MODELS.entries()) (model === BUS ? this.drawBus(i) : this.drawCar(i, model))
    this.g.restore()
    this.texture = new THREE.CanvasTexture(canvas)
    this.texture.flipY = false
    this.texture.anisotropy = 4
  }

  place(model: number, side: Side, a: number, b: number): P2 {
    const f = (this.frames.get(`${model}${side}`) ?? this.frames.get(`${model}left`))!
    return [(f.x + (a - f.from) * f.s) / this.size, (f.y + f.h - b * f.s) / this.size]
  }
  rim(kind: number, x: number, y: number): P2 {
    return [(this.rimSize * (kind + 0.5 + x * 0.47)) / this.size, (this.rimSize * (0.5 - y * 0.47)) / this.size]
  }

  // Brushes, all in the metres of the view being painted.
  private on(model: number, side: Side): void {
    const f = this.frames.get(`${model}${side}`)!
    this.half = side === 'nose' || side === 'tail'
    // Nothing of one view on the next.
    this.g.restore()
    this.g.save()
    this.g.setTransform(1, 0, 0, 1, 0, 0)
    this.g.beginPath()
    this.g.rect(f.x - 2, f.y - 2, f.w + 4, f.h + 4)
    this.g.clip()
    this.g.setTransform(f.s, 0, 0, -f.s, f.x - f.from * f.s, f.y + f.h)
  }
  /** The halves meet on x = 0: whatever reaches it goes a little past, or the seam would show. */
  private readonly past = (points: readonly P2[]): readonly P2[] => this.half ? points.map(([x, y]) => [x < 0.001 ? x - 0.02 : x, y] as const) : points
  private outline(shape: readonly P2[], r: number): void {
    const { g } = this, points = this.past(shape), n = points.length
    g.beginPath()
    if (r <= 0) {
      points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    } else {
      const [ax, ay] = points[n - 1]!, [bx, by] = points[0]!
      g.moveTo((ax + bx) / 2, (ay + by) / 2)
      for (let i = 0; i < n; i += 1) { const [x, y] = points[i]!, [nx, ny] = points[(i + 1) % n]!; g.arcTo(x, y, (x + nx) / 2, (y + ny) / 2, r) }
    }
    g.closePath()
  }
  private fill(colour: string, points: readonly P2[], r = 0): void {
    this.outline(points, r)
    this.g.fillStyle = colour
    this.g.fill()
  }
  private line(points: readonly P2[], width = 0.009, colour = INK): void {
    const { g } = this
    g.beginPath()
    this.past(points).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.strokeStyle = colour
    g.lineWidth = width
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.stroke()
  }
  private dot(x: number, y: number, r: number, colour: string): void {
    this.g.beginPath()
    this.g.arc(x, y, r, 0, 7)
    this.g.fillStyle = colour
    this.g.fill()
  }
  private readonly rect = (a0: number, a1: number, b0: number, b1: number): P2[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]

  private drawCar(index: number, model: Model): void {
    const { g } = this, van = model === VAN, tall = model === CROSSOVER, arch = archRadius(model), nose = model.rows.at(-1)![0], tail = model.rows[0]![0]
    const low = (z: number): number => rowAt(model, z)[4], belt = (z: number): number => rowAt(model, z)[2]
    const steps = (from: number, to: number, n = 40): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

    // --- From the side ---
    this.on(index, 'left')
    const mid = (model.axles[0] + model.axles[1]) / 2
    if (model.clad) {
      this.fill(INK, [...steps(tail, nose).map((z): P2 => [z, 0]), ...steps(nose, tail).map((z): P2 => [z, low(z) + (Math.abs(z - mid) < model.axles[0] ? model.clad * 1.5 : model.clad * (van ? 3.4 : 2.4))])])
    } else {
      this.fill(INK, [...steps(tail, nose).map((z): P2 => [z, 0]), ...steps(nose, tail).map((z): P2 => [z, low(z) + 0.028])])
    }
    for (const axle of model.axles) {
      this.dot(axle, model.wheel, arch + 0.012 + model.clad * (van ? 0.6 : 1), INK)
    }
    // Glass, in its black surround, just under the rail of the roof.
    const band = (inset: number): P2[] => {
      const zs = steps(model.panes[0]![0], model.panes.at(-1)![2], 60).filter((z) => railAt(model, z)[1] - belt(z) > inset * 2 + 0.012)
      return [...zs.map((z): P2 => [z, belt(z) + inset]), ...zs.reverse().map((z): P2 => [z, railAt(model, z)[1] - inset])]
    }
    const pane = (colour: string, inset: number, [f0, f1, r0, r1]: readonly [number, number, number, number]): void => {
      const y0 = belt(r0), y1 = Math.max(railAt(model, Math.min(0.2, f1))[1], railAt(model, r1)[1])
      g.save()
      this.outline([[f0, y0], [r0, y0], [r1, y1], [f1, y1]], 0.02)
      g.clip()
      this.fill(colour, band(inset), 0.012)
      g.restore()
    }
    pane(INK, 0.006, [model.panes[0]![0] + 0.1, model.panes[0]![1] + 0.1, model.panes.at(-1)![2], model.panes.at(-1)![3]])
    for (const one of model.panes) pane(GLASS, 0.03, one)
    // Gaps between doors, their handles, the flap for petrol.
    const [first, middle, last] = model.doors as [number, number, number | undefined], sill = (z: number): number => low(z) + (model.clad ? model.clad * 1.5 + 0.01 : 0.075)
    this.line([[first + 0.02, belt(first) + 0.02], [first + 0.03, 0.62], [first - 0.02, sill(first)]])
    this.line([[middle, belt(middle)], [middle - 0.015, 0.6], [middle + 0.01, sill(middle)]])
    const handle = (z: number, y: number): void => { this.fill(INK, this.rect(z - 0.115, z + 0.115, y - 0.026, y + 0.026), 0.02); this.fill(PAINT, this.rect(z - 0.105, z + 0.105, y - 0.006, y + 0.018), 0.01) }
    if (last !== undefined) {
      const a = model.axles[1]
      this.line([[last - 0.02, belt(last)], [last - 0.03, 0.8], ...[0.55, 0.85, 1.15].map((t): P2 => [a + Math.sin(t) * (arch + 0.07), model.wheel + Math.cos(t) * (arch + 0.07)]), [a + arch + 0.12, sill(-0.5)]])
      this.line([[first - 0.02, sill(first)], [a + arch + 0.12, sill(-0.5)]])
      handle(middle + 0.17, belt(middle) - 0.13)
      handle(last + 0.17, belt(last) - 0.13)
      this.outline(this.rect(a - 0.32, a - 0.14, belt(a) - 0.27, belt(a) - 0.1), 0.035)
      g.strokeStyle = INK
      g.lineWidth = 0.009
      g.stroke()
    } else {
      // A van: its sliding door and rail, and the strip that takes the knocks.
      this.line([[first - 0.02, sill(0)], [-2.6, sill(0)]])
      for (const z of [-0.65, -2.52]) this.line([[z, sill(0)], [z, 2.38]])
      this.line([[middle, belt(middle)], [middle, 2.38], [-2.52, 2.38]])
      this.line([[-0.65, 1.42], [-2.4, 1.42]], 0.022)
      this.line([[-2.68, 0.66], [1.3, 0.66]], 0.09)
      handle(middle + 0.2, 1.08)
      handle(middle - 0.2, 1.08)
    }
    // Lamps, as they turn the corner, and the seams of both bumpers.
    const lampY = belt(nose - 0.32)
    if (van) {
      this.fill(LENS, [[2.72, 0.78], [2.52, 1.0], [2.2, 1.12], [2.26, 0.95], [2.45, 0.8]], 0.03)
      this.line([[2.6, 0.9], [2.34, 1.02]], 0.05, LAMP)
      this.fill(INK, [[2.72, 0.3], [2.72, 0.74], [2.3, 0.72], [2.24, 0.3]])
      this.fill(LENS, this.rect(-2.72, -2.6, 0.82, 1.42), 0.02)
      this.fill(LAMP, this.rect(-2.72, -2.62, 1.16, 1.38), 0.02)
    } else {
      this.fill(INK, [[nose - 0.02, lampY - 0.155], [nose - 0.09, lampY - 0.03], [nose - 0.5, lampY + 0.045], [nose - 0.44, lampY - 0.035], [nose - 0.2, lampY - 0.14]], 0.02)
      this.fill(LENS, [[nose - 0.02, lampY - 0.14], [nose - 0.1, lampY - 0.045], [nose - 0.46, lampY + 0.025], [nose - 0.41, lampY - 0.035], [nose - 0.2, lampY - 0.125]], 0.02)
      this.line([[nose, lampY - 0.066], [nose - 0.12, lampY - 0.056], [nose - 0.4, lampY + 0.004]], 0.022, LAMP)
      this.line([[nose - 0.36, lampY - 0.07], [model.axles[0] + arch * 0.93, 0.52]])
      const top = belt(tail + 0.3), deep = model === SALOON ? 0.15 : tall ? 0.2 : 0.23
      this.fill(INK, [[tail, top - deep - 0.02], [tail, top - 0.005], [tail + 0.4, top - 0.03], [tail + 0.24, top - deep - 0.02]], 0.03)
      this.fill(LENS, [[tail, top - deep], [tail, top - 0.02], [tail + 0.36, top - 0.045], [tail + 0.22, top - deep]], 0.03)
      this.line([[tail, top - 0.05], [tail + 0.26, top - 0.068], [tail + 0.19, top - deep + 0.035], [tail, top - deep + 0.035]], 0.03, LAMP)
      this.line([[tail + 0.2, top - deep - 0.02], [model.axles[1] - arch * 0.95, 0.56]])
    }

    // --- From the front ---
    const across = (x0: number, x1: number, y: (x: number) => number, n = 14): P2[] => steps(x0, x1, n).map((x): P2 => [x, y(x)])
    const screen = (colour: string, [foot, head]: P2, inset: number): void => {
      const lift = Math.sign(head - foot) * inset * 1.1, z0 = foot + lift, z1 = head - lift, right = steps(z0, z1, 12).map((z): P2 => { const x = railAt(model, z)[0] - 0.03 - inset; return [x, roofAt(model, z, x)] })
      this.fill(colour, [...across(0, right[0]![0], (x) => roofAt(model, z0, x)), ...right, ...across(right.at(-1)![0], 0, (x) => roofAt(model, z1, x))])
    }
    this.on(index, 'nose')
    screen(INK, model.screen, 0)
    screen(GLASS, model.screen, 0.035)
    const foot = roofAt(model, model.screen[0] - 0.05, 0.3)
    this.line([[0.06, foot + 0.01], [0.6, foot + 0.05]], 0.016)
    if (van) {
      this.fill(INK, [[0, 0.3], [0.9, 0.3], [0.9, 0.74], [0.62, 0.76], [0, 0.76]], 0.04)
      this.fill(INK, [[0, 0.82], [0.52, 0.84], [0.56, 0.98], [0, 1.0]], 0.03)
      this.fill(LENS, [[0.6, 0.8], [0.87, 0.8], [0.95, 1.02], [0.93, 1.1], [0.66, 0.98]], 0.04)
      this.dot(0.72, 0.88, 0.05, LAMP)
      this.dot(0.83, 0.94, 0.045, LAMP)
      this.line([[0, 1.05], [0.7, 1.04], [0.92, 1.14]])
      for (const y of [0.87, 0.93]) this.line([[0, y], [0.5, y]], 0.014, PAINT)
    } else {
      const h = lampY, wide = rowAt(model, nose - 0.1)[3], style = index % 3
      this.fill(INK, [[wide * 0.6, h - 0.175], [wide + 0.08, h - 0.155], [wide + 0.09, h - 0.02], [wide * 0.9, h - 0.03], [wide * 0.56, h - 0.12]], 0.025)
      this.fill(LENS, [[wide * 0.64, h - 0.16], [wide + 0.08, h - 0.14], [wide + 0.09, h - 0.035], [wide * 0.9, h - 0.05], [wide * 0.61, h - 0.125]], 0.02)
      this.line([[wide * 0.68, h - 0.128], [wide * 0.92, h - 0.07], [wide + 0.12, h - 0.06]], 0.022, LAMP)
      this.dot(wide * 0.86, h - 0.115, 0.03, LAMP)
      this.dot(wide * 0.99, h - 0.1, 0.027, LAMP)
      // Three faces: a thin mouth over a wide one, one tall, one with bars.
      if (style === 1) this.fill(INK, [[0, h - 0.16], [wide * 0.55, h - 0.155], [wide * 0.5, h - 0.09], [0, h - 0.085]], 0.02)
      else {
        this.fill(INK, [[0, h - 0.27], [wide * 0.4, h - 0.26], [wide * 0.53, h - 0.11], [0, h - 0.1]], 0.03)
        for (const y of style === 2 ? [0.14, 0.18, 0.22] : [0.17, 0.2]) this.line([[0, h - y], [wide * 0.42, h - y]], 0.007, PAINT)
      }
      const base = low(nose - 0.15)
      this.fill(INK, [[0, base - 0.1], [wide * 0.8, base - 0.1], [wide * 0.74, base + 0.08 + model.clad], [wide * 0.6, base + 0.16 + model.clad], [0, base + 0.16 + model.clad]], 0.03)
      this.fill(INK, [[wide * 0.7, base + 0.1], [wide * 0.92, base + 0.13], [wide * 0.9, base + 0.23], [wide * 0.76, base + 0.2]], 0.02)
      this.fill(CLEAR, this.rect(wide * 0.78, wide * 0.87, base + 0.145, base + 0.185), 0.018)
      this.line([[wide * 0.56, h - 0.09], [wide * 0.5, h - 0.02], [0, h + 0.012]])
    }
    this.plate(van ? 0.52 : lampY - 0.33)

    // --- From behind ---
    this.on(index, 'tail')
    if (van) {
      this.line([[0, 0.5], [0, 2.36]])
      this.line([[0, 2.36], [0.86, 2.34], [0.89, 0.5]])
      for (const y of [0.9, 1.9]) this.fill(INK, this.rect(0.83, 0.93, y, y + 0.07), 0.01)
      this.fill(LENS, this.rect(0.9, 1.0, 0.82, 1.42), 0.03)
      this.fill(LAMP, this.rect(0.915, 1.0, 1.16, 1.38), 0.02)
      this.fill(LAMP, this.rect(0.915, 1.0, 0.85, 0.98), 0.02)
      this.fill(CLEAR, this.rect(0.9, 1.0, 1.02, 1.12))
      this.fill(INK, [[0, 0.3], [1.05, 0.3], [1.05, 0.58], [0, 0.58]])
      this.fill(INK, this.rect(0.05, 0.13, 1.05, 1.2), 0.015)
      this.fill(LAMP, this.rect(0, 0.16, 2.38, 2.42), 0.01)
      this.plate(0.78)
    } else {
      const saloon = model === SALOON, top = belt(tail + 0.3), deep = saloon ? 0.15 : tall ? 0.2 : 0.23, wide = rowAt(model, tail + 0.1)[3]
      screen(INK, model.rear!, 0)
      screen(GLASS, model.rear!, 0.04)
      const inner = saloon ? 0.42 : 0.6
      this.fill(INK, [[wide * (inner - 0.02), top - deep - 0.02], [wide + 0.06, top - deep - 0.02], [wide + 0.06, top - 0.005], [wide * inner, top - 0.035]], 0.03)
      this.fill(LENS, [[wide * inner, top - deep], [wide + 0.06, top - deep], [wide + 0.06, top - 0.02], [wide * (inner + 0.02), top - 0.05]], 0.03)
      this.line([[wide + 0.09, top - 0.05], [wide * (inner + 0.07), top - 0.075], [wide * (inner + 0.05), top - deep + 0.035], [wide + 0.09, top - deep + 0.035]], 0.03, LAMP)
      this.fill(CLEAR, this.rect(wide * (inner + 0.12), wide * (inner + 0.3), top - deep * 0.5 - 0.034, top - deep * 0.5 + 0.004), 0.008)
      const hatch = model.rear![0]
      if (saloon) this.line([[wide * 0.86, belt(hatch) - 0.02], [wide * 0.84, 0.72], [wide * 0.8, 0.62], [0, 0.62]])
      else this.line([[railAt(model, hatch)[0] + 0.05, belt(hatch) - 0.03], [wide * 0.88, top - 0.12], [wide * 0.86, 0.66], [wide * 0.8, 0.58], [0, 0.58]])
      const roof = rowAt(model, model.rear![1])[1]
      this.fill(LAMP, this.rect(0, 0.17, saloon ? roof - 0.085 : roof - 0.012, saloon ? roof - 0.065 : roof + 0.012))
      const base = low(tail + 0.1)
      this.fill(INK, [[0, base - 0.12], [wide, base - 0.12], [wide * 0.9, base + 0.07 + model.clad], [0, base + 0.09 + model.clad]], 0.03)
      this.fill(LAMP, this.rect(wide * 0.68, wide * 0.86, base + 0.13 + model.clad, base + 0.16 + model.clad), 0.01)
      this.plate(saloon ? 0.76 : 0.74 + (tall ? 0.1 : 0))
    }

    // --- From above ---
    this.on(index, 'top')
    if (!van) {
      const edge = rowAt(model, model.screen[0] + 0.3)[3]
      this.fill(INK, [...steps(0, edge * 0.86, 10).map((x): P2 => [model.screen[0] + 0.05 - x * x * 0.1, x]), ...steps(edge * 0.86, 0, 10).map((x): P2 => [model.screen[0] - 0.08 - x * x * 0.1, x])])
      this.line([[model.screen[0] + 0.06, edge * 0.9], [nose - 0.4, edge * 0.83], [nose - 0.18, edge * 0.7]], 0.014)
      if (index % 2) this.fill(GLASS, this.rect(-0.85, 0.12, -0.1, 0.42), 0.05)
    }
  }
  private plate(y: number): void {
    this.fill(INK, this.rect(-0.27, 0.27, y - 0.065, y + 0.065), 0.012)
    this.fill(WHITE_INK, this.rect(-0.255, 0.255, y - 0.05, y + 0.05), 0.008)
  }

  private drawBus(index: number): void {
    const foot = 1.02, head = 2.68
    for (const side of ['left', 'right'] as const) {
      this.on(index, side)
      this.fill(INK, [[-6.1, 0], [6.1, 0], [6.1, 0.36], [-6.1, 0.36]])
      for (const axle of BUS.axles) {
        this.dot(axle, BUS.wheel, archRadius(BUS) + 0.03, INK)
      }
      // White slashes behind the rear wheels, as the town's own wear them.
      for (const z of [-3.9, -4.5]) this.fill(WHITE_INK, [[z, 0.4], [z + 0.3, 0.4], [z - 0.32, foot - 0.03], [z - 0.62, foot - 0.03]])
      this.fill(INK, [[-5.82, foot], [6.1, foot], [6.1, head + 0.05], [-5.82, head + 0.05]], 0.08)
      const doors = side === 'right' ? [5.05, 0.5, -3.9] : [], wide = 0.66
      const cuts = [-5.72, -4.35, -2.95, -1.5, -0.1, 1.35, 2.8, 4.25, 5.62]
      for (let i = 0; i + 1 < cuts.length; i += 1) {
        this.fill(GLASS, this.rect(cuts[i]! + 0.035, cuts[i + 1]! - 0.035, foot + 0.06, head - 0.02), 0.06)
        if (i % 2) this.line([[cuts[i]! + 0.05, 2.28], [cuts[i + 1]! - 0.05, 2.28]], 0.03)
      }
      this.fill(GLASS, [[5.7, foot + 0.1], [5.93, foot + 0.1], [5.93, head - 0.1], [5.7, head - 0.02]], 0.05)
      for (const z of doors) {
        this.fill(INK, this.rect(z - wide - 0.05, z + wide + 0.05, 0.3, head + 0.05), 0.03)
        for (const s of [-1, 1]) this.fill(GLASS, this.rect(z + (s < 0 ? -wide : 0.03), z + (s < 0 ? -0.03 : wide), 0.42, head - 0.05), 0.05)
      }
      this.fill(LAMP, this.rect(-6.05, -5.9, 0.75, 1.0), 0.02)
      this.fill(LAMP, this.rect(5.78, 6.05, 0.6, 0.78), 0.03)
      for (const z of [-5, -3.4, -1.2, 1.9, 4.2]) this.line([[z, 0.4], [z, foot - 0.02]], 0.014)
    }
    this.on(index, 'nose')
    this.fill(INK, [[0, 0.98], [1.3, 1.04], [1.3, 2.86], [0, 2.9]], 0.05)
    this.fill(GLASS, [[0, 1.06], [1.12, 1.1], [1.2, 1.2], [1.18, 2.42], [0, 2.44]], 0.04)
    this.line([[0.08, 1.12], [0.95, 1.22]], 0.03)
    this.fill(INK, [[0, 0.28], [1.2, 0.28], [1.2, 0.44], [0, 0.44]])
    this.fill(INK, [[0.62, 0.56], [1.2, 0.6], [1.24, 0.82], [0.7, 0.8]], 0.04)
    this.fill(LENS, this.rect(0.67, 1.16, 0.6, 0.78), 0.06)
    this.dot(0.78, 0.69, 0.065, LAMP)
    this.dot(0.98, 0.7, 0.065, LAMP)
    this.line([[0.7, 0.785], [1.2, 0.8]], 0.018, LAMP)
    this.plate(0.52)
    this.on(index, 'tail')
    this.fill(INK, [[0, 1.72], [1.02, 1.72], [1.02, 2.62], [0, 2.62]], 0.08)
    this.fill(GLASS, [[0, 1.78], [0.96, 1.78], [0.96, 2.56], [0, 2.56]], 0.06)
    this.line([[0, 1.6], [0.9, 1.6], [0.92, 0.62], [0, 0.62]], 0.016)
    for (let i = 0; i < 6; i += 1) this.line([[0.08, 0.78 + i * 0.07], [0.55, 0.78 + i * 0.07]], 0.024)
    this.fill(INK, [[0, 0.3], [1.3, 0.3], [1.3, 0.5], [0, 0.5]])
    this.fill(LENS, this.rect(0.98, 1.2, 0.72, 1.12), 0.05)
    this.dot(1.08, 0.79, 0.055, LAMP)
    this.dot(1.08, 1.03, 0.06, LAMP)
    this.fill(CLEAR, this.rect(0.98, 1.2, 0.86, 0.94))
    this.fill(LAMP, this.rect(0, 0.2, 2.72, 2.77), 0.01)
    this.plate(1.42)
  }

  /** Ink is where one sees through the wheel. */
  private drawRims(): void {
    const { g, rimSize: size } = this
    for (let kind = 0; kind < RIMS; kind += 1) {
      g.setTransform(size * 0.47, 0, 0, size * 0.47, size * (kind + 0.5), size * 0.5)
      const disc = (r: number, colour: string, x = 0, y = 0): void => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = colour; g.fill() }
      disc(1, INK)
      disc(0.96, PAINT)
      if (kind < 3) {
        disc(0.88, INK)
        const spokes = [5, 5, 10][kind]!
        for (let i = 0; i < spokes; i += 1) {
          const a = (i / spokes) * Math.PI * 2, at = (r: number, off: number): P2 => [Math.cos(a) * r - Math.sin(a) * off, Math.sin(a) * r + Math.cos(a) * off]
          if (kind === 1) for (const s of [-1, 1]) this.fill(PAINT, [at(0.1, s * 0.02), at(0.92, s * 0.13), at(0.92, s * 0.26), at(0.1, s * 0.15)])
          else this.fill(PAINT, [at(0.08, -0.14), at(0.92, kind === 0 ? -0.2 : -0.06), at(0.92, kind === 0 ? 0.2 : 0.06), at(0.08, 0.14)])
        }
        disc(0.24, PAINT)
        for (let i = 0; i < 5; i += 1) disc(0.032, INK, Math.cos(i * 1.257 + 0.6) * 0.16, Math.sin(i * 1.257 + 0.6) * 0.16)
      } else {
        // Pressed steel: a ring of holes and its bolts.
        for (let i = 0; i < 10; i += 1) disc(0.095, INK, Math.cos(i * 0.6283) * 0.68, Math.sin(i * 0.6283) * 0.68)
        disc(0.4, INK)
        disc(0.37, PAINT)
        for (let i = 0; i < 8; i += 1) disc(0.045, INK, Math.cos(i * 0.785) * 0.28, Math.sin(i * 0.785) * 0.28)
      }
    }
  }
}

// --- The fleet ---------------------------------------------------------------------------------------

/** How one stands or goes, this frame. */
export interface Stance { x: number; z: number; yaw: number; lit: boolean; brake: number; spin: number; steer: number; snow: number; speed: number; lamps: Float32Array }

const FIELDS = { aState: 4, aLooks: 4, aCabin: 4, aLampA: 3, aLampB: 3 } as const
const ROAD = -0.13

/** One grade of one model. The parked come first and stay; the rest are written again each frame. */
class Batch {
  readonly mesh: THREE.InstancedMesh
  private readonly extra: THREE.InstancedBufferAttribute[]
  private used = 0
  private fixed = 0
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, private readonly capacity: number, fields: Record<string, number>, coloured: boolean) {
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    if (coloured) this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
    this.extra = Object.entries(fields).map(([name, size]) => {
      const attribute = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size)
      attribute.setUsage(THREE.DynamicDrawUsage)
      geometry.setAttribute(name, attribute)
      return attribute
    })
  }
  get full(): boolean { return this.used >= this.capacity }
  start(all: boolean): void { if (all) this.fixed = 0; this.used = this.fixed }
  settle(): void { this.fixed = this.used }
  add(x: number, y: number, z: number, yaw: number, colour: Rgb | null, ...values: ArrayLike<number>[]): void {
    const i = this.used, c = Math.cos(yaw), s = Math.sin(yaw)
    ;(this.mesh.instanceMatrix.array as Float32Array).set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1], i * 16)
    if (colour) (this.mesh.instanceColor!.array as Float32Array).set(colour, i * 3)
    this.extra.forEach((attribute, k) => (attribute.array as Float32Array).set(values[k]!, i * attribute.itemSize))
    this.used += 1
  }
  finish(all: boolean): void {
    this.mesh.count = this.used
    this.mesh.visible = this.used > 0
    const from = all ? 0 : this.fixed, many = this.used - from
    if (many === 0) return
    for (const attribute of [this.mesh.instanceMatrix, this.mesh.instanceColor, ...this.extra]) {
      if (!attribute) continue
      // The renderer forgets each stretch once it has sent it.
      attribute.addUpdateRange(from * attribute.itemSize, many * attribute.itemSize)
      attribute.needsUpdate = true
    }
  }
}

/** Up to where each grade is used, in metres. */
const NEAR = 30, MIDDLE = 90, FAR = 190

export class Fleet {
  readonly group = new THREE.Group()
  private readonly pools: Batch
  private readonly glare: THREE.Points
  private readonly lampPlaces: Places | null
  private glares = 0
  private all = true

  /** `lamps`: x, z, which way their arm goes, and 0 for a mast or 1 for a lantern. */
  static* of(materials: Materials, small: boolean, lamps?: Float32Array): Turns<Fleet> {
    const sheet = new Sheet(small ? 1024 : 2048), batches: Batch[][] = []
    for (const [i, model] of MODELS.entries()) {
      const grades: Batch[] = []
      for (const [grade, capacity] of [40, 120, 420, 420].entries()) {
        yield
        grades.push(new Batch(buildShell(model, sheet, i, grade), materials.car, model === BUS ? 12 : capacity, FIELDS, true))
      }
      batches.push(grades)
    }
    yield
    return new Fleet(materials, sheet, batches, lamps)
  }

  private constructor(materials: Materials, sheet: Sheet, private readonly batches: Batch[][], private readonly lamps?: Float32Array) {
    materials.car.uniforms.uSheet!.value = handOverPicture(sheet.texture)
    materials.car.addEventListener('dispose', () => sheet.texture.dispose())

    const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
    this.pools = new Batch(flat, new THREE.ShaderMaterial({
      uniforms: materials.car.uniforms, vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }), 420, { aShape: 4 }, false)
    this.pools.mesh.renderOrder = 3

    const points = new THREE.BufferGeometry(), many = 320
    for (const [name, size] of [['position', 3], ['aBulb', 4], ['aBlink', 2]] as const) points.setAttribute(name, new THREE.BufferAttribute(new Float32Array(many * size), size).setUsage(THREE.DynamicDrawUsage))
    this.glare = new THREE.Points(points, materials.bulb)
    this.glare.frustumCulled = false
    this.glare.matrixAutoUpdate = false
    this.glare.renderOrder = 4
    this.group.add(...this.batches.flat().map((batch) => batch.mesh), this.pools.mesh, this.glare)
    this.lampPlaces = lamps ? new Places(lamps, 5) : null
  }

  /** The heads of the two street lamps nearest to a point, for their glints. */
  lampsAt(x: number, z: number, out: Float32Array): Float32Array {
    out.set([x + 3, 9, z + 4, x - 4, 9, z - 3])
    const { lamps } = this
    if (!lamps) return out
    let first = 28, second = 28
    this.lampPlaces!.around(x, z, 0, 28, (o) => {
      const mast = lamps[o + 4] === 0, lx = lamps[o]! + (mast ? lamps[o + 2]! * 1.6 : 0), lz = lamps[o + 1]! + (mast ? lamps[o + 3]! * 1.6 : 0), d = Math.hypot(lx - x, lz - z)
      if (d < first) {
        second = first
        out.copyWithin(3, 0, 3)
        first = d
        out.set([lx, mast ? 8.55 : 3.4, lz])
      } else if (d < second) {
        second = d
        out.set([lx, mast ? 8.55 : 3.4, lz], 3)
      }
    })
    return out
  }

  /** `all` when the parked ones are to be dealt out again too. */
  start(all: boolean): void {
    this.all = all
    for (const batch of [...this.batches.flat(), this.pools]) batch.start(all)
    this.glares = 0
  }
  /** Whatever has been added so far stays where it is until the next `start(true)`. */
  settle(): void { for (const batch of [...this.batches.flat(), this.pools]) batch.settle() }

  add({ model: kind, paint, metal, taxi, seed }: Vehicle, at: Stance, eye: THREE.Vector3): void {
    const model = MODELS[kind]!, { x, z, yaw, lit, brake, lamps } = at, half = model.rows.at(-1)![0], wide = halfWidth(kind)
    const far = Math.hypot(x - eye.x, eye.y - 1, z - eye.z) - (model === BUS ? 5 : 0)
    let grade = far < NEAR ? 0 : far < MIDDLE ? 1 : far < FAR ? 2 : 3
    while (grade < 3 && this.batches[kind]![grade]!.full) grade += 1
    const batch = this.batches[kind]![grade]!
    if (batch.full) return
    const y = ROAD + raised(x, z)
    batch.add(x, y, z, yaw, paint,
      [lit ? 1 : 0, brake, at.spin / model.wheel, at.snow], [at.steer, (metal ? 1 : 0) + (taxi ? 2 : 0), Math.min(1, at.speed / 5), seed],
      [wide - 0.03, model.ceiling, model.seat, model.back], lamps.subarray(0, 3), lamps.subarray(3, 6))
    if (far < (lit ? 190 : 80) && !this.pools.full) this.pools.add(x, y + 0.012, z, yaw, null, [wide, half, lit ? 1 : 0, brake])
    if (lit) this.shineOf(model, wide, at, eye)
  }

  /** The glare of its four lamps, for whoever they point at. */
  private shineOf(model: Model, wide: number, { x, z, yaw, brake }: Stance, eye: THREE.Vector3): void {
    const geometry = this.glare.geometry, position = geometry.getAttribute('position').array as Float32Array, bulbs = geometry.getAttribute('aBulb').array as Float32Array
    const hx = Math.sin(yaw), hz = Math.cos(yaw), ex = eye.x - x, ez = eye.z - z, far = Math.hypot(ex, ez) || 1, facing = (ex * hx + ez * hz) / far, front = facing > 0
    const half = front ? model.rows.at(-1)![0] : -model.rows[0]![0], y = ROAD + raised(x, z) + (front ? rowAt(model, half - 0.3)[2] - 0.09 : rowAt(model, 0.3 - half)[2] - 0.12)
    const power = front ? 1.5 * facing ** 3 : 0.42 * facing * facing * (0.55 + 1.6 * brake)
    if (power < 0.02) return
    for (const s of [-1, 1]) {
      if ((this.glares + 1) * 3 > position.length) return
      const along = (front ? 1 : -1) * (half + 0.03), off = s * wide * 0.8
      position.set([x + hx * along + hz * off, y, z + hz * along - hx * off], this.glares * 3)
      bulbs.set(front ? [power, power * 0.9, power * 0.74, 1.5] : [power, power * 0.05, power * 0.025, 0.95], this.glares * 4)
      this.glares += 1
    }
  }

  finish(): void {
    for (const batch of [...this.batches.flat(), this.pools]) batch.finish(this.all)
    const { geometry } = this.glare
    geometry.setDrawRange(0, this.glares)
    this.glare.visible = this.glares > 0
    for (const name of ['position', 'aBulb']) geometry.getAttribute(name).needsUpdate = true
  }
}
