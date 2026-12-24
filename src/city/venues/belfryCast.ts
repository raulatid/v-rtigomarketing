/** The bells, each with its yoke, its irons and its clapper: hung still, in their places. What moves them is the shader (`belfryShader.ts`). */
import type { Turns } from '../turns'
import { FRONTS, type Hung, HUNG } from './belfryBells'
import { BODY, type Clay, TONGUE, type Vec3 } from './belfryClay'

/** Out of its lip, up its waist and over its shoulders: shares of its half width and of its height. */
const OUTSIDE = [[0.955, -0.012], [0.985, 0], [1, 0.022], [0.985, 0.06], [0.945, 0.105], [0.89, 0.165], [0.825, 0.235], [0.765, 0.31], [0.71, 0.4], [0.668, 0.5], [0.64, 0.61], [0.62, 0.72], [0.605, 0.81], [0.588, 0.87], [0.555, 0.925], [0.485, 0.968], [0.36, 0.995], [0, 1.02]] as const
/** And back down inside. */
const INSIDE = [[0, 0.93], [0.36, 0.92], [0.5, 0.87], [0.555, 0.77], [0.585, 0.62], [0.625, 0.46], [0.69, 0.32], [0.775, 0.19], [0.835, 0.095], [0.865, 0.04], [0.9, 0.008], [0.955, -0.012]] as const
const SHOULDER = 0.97
export const profile = { OUTSIDE, INSIDE }

/** The outline of a yoke, half of it, from its beam to its crest: shares of its half width and of its height. As those of the tower: a wide foot, a waist, a round head and a cap. */
const YOKE = [[1, 0], [1, 0.2], [0.93, 0.222], [0.8, 0.262], [0.68, 0.32], [0.58, 0.385], [0.5, 0.425], [0.5, 0.452], [0.415, 0.47], [0.36, 0.52], [0.352, 0.575], [0.39, 0.63], [0.47, 0.68], [0.545, 0.735], [0.575, 0.79], [0.56, 0.845], [0.5, 0.89], [0.41, 0.922], [0.35, 0.935], [0.35, 1], [0, 1]] as const
/** The share of each outline that a small one needs. */
const every = <T>(list: readonly T[], step: number): T[] => list.filter((_, i) => i % step === 0 || i === list.length - 1)

/** What a yoke measures: half its width, its height, half its thickness. */
export const yokeOf = ({ bell, shoulder }: Hung): { half: number; tall: number; thick: number; foot: number } => {
  const wide = bell.level === 'great' ? Math.min(1.36, bell.wide * 0.62) : bell.level === 'low' ? Math.min(0.69, bell.wide * 0.6) : Math.min(0.4, bell.wide * 0.56)
  return { half: wide, tall: bell.tall * (bell.level === 'high' ? 0.86 : 1.08), thick: Math.max(0.045, bell.wide * 0.085), foot: -shoulder * 0.2 }
}

/** `metal`: another mesh, for the bronze, that takes the light in its own way. */
export function* castBells(clay: Clay, metal: Clay, fine: 1 | 2): Turns<void> {
  for (const [who, hung] of HUNG.entries()) {
    const { bell, pivot } = hung, { out, right } = FRONTS[bell.front], frame = [[right[0], 0, right[1]], [0, 1, 0], [-out[0], 0, -out[1]]] as const
    metal.who = who
    metal.within(pivot, ...frame, () => shell(metal, hung, fine))
    yield
    clay.within(pivot, ...frame, () => {
      bearings(clay, hung)
      clay.who = who
      clay.what = BODY
      yoke(clay, hung, fine)
      clay.what = TONGUE
      tongue(clay, hung, fine)
      clay.who = 255
      clay.what = BODY
      clay.tone = [1, 1, 1]
      clay.open = 1
    })
    yield
  }
}

function shell(clay: Clay, { bell, mouth, shoulder }: Hung, fine: 1 | 2): void {
  const r = bell.wide / 2, great = bell.level === 'great', sides = great ? (fine > 1 ? 52 : 36) : (bell.level === 'low' ? 13 : 9) * fine, step = great ? (fine > 1 ? 1 : 2) : bell.level === 'high' || fine < 2 ? 3 : 2
  clay.matter = 'bronze'
  const turn = (shape: readonly (readonly [number, number])[], inside: boolean): void => clay.net(sides, shape.length - 1, (i, j) => {
    // Its seam to the side, where neither who looks from inside nor who looks from the square has it in front.
    const a = (i / sides) * Math.PI * 2 + Math.PI / 2, [far, up] = shape[j]!
    return { p: [Math.sin(a) * far * r, -mouth + (up / SHOULDER) * bell.tall, Math.cos(a) * far * r], u: i / sides, v: up + (inside ? 10 : 0), open: inside ? 0.3 + 0.6 * (1 - up) : 1 }
  })
  turn(every(OUTSIDE, step), false)
  // Dark in there: half as much will do.
  turn(every(INSIDE, great ? step : step * 2), true)
  // Its crown: the handles it was cast with, and it hangs from.
  const top = -shoulder + bell.tall * 0.03, high = shoulder * 0.62, bars = great ? 6 : 4, sidesOf = great && fine > 1 ? 5 : 4, bends = great ? 6 : 3
  for (let k = 0; k < bars; k += 1) {
    const a = ((k + 0.5) / bars) * Math.PI * 2, thick = bell.wide * 0.023
    clay.net(sidesOf, bends, (i, j) => {
      const t = j / bends, b = (i / sidesOf) * Math.PI * 2, far = r * (0.31 - 0.23 * t * t) + Math.cos(b) * thick, y = top + high * Math.sin(t * Math.PI * 0.5) + Math.cos(b) * thick * 0.7
      return { p: [Math.sin(a) * far + Math.cos(a) * Math.sin(b) * thick, y, Math.cos(a) * far - Math.sin(a) * Math.sin(b) * thick], u: 0.5, v: 1.2 + t * 0.1 }
    })
  }
}

function yoke(clay: Clay, hung: Hung, fine: 1 | 2): void {
  const { bell } = hung, { half, tall, thick, foot } = yokeOf(hung), shape = every(YOKE, bell.level !== 'great' || fine < 2 ? 2 : 1), n = shape.length
  clay.matter = 'wood'
  clay.tone = [0.92, 0.92, 0.92]
  // Both faces, and the edge all along its outline.
  for (const side of [1, -1] as const) clay.net(2, n - 1, (i, j) => { const [x, y] = shape[j]!; return { p: [(i - 1) * x * half * side, foot + y * tall, thick * side], u: (i - 1) * x * half + bell.year, v: y * tall } })
  for (const side of [1, -1] as const) for (let j = 0; j + 1 < n; j += 1) {
    const [x0, y0] = shape[j]!, [x1, y1] = shape[j + 1]!, a: Vec3 = [side * x0 * half, foot + y0 * tall, side * thick], b: Vec3 = [side * x0 * half, foot + y0 * tall, -side * thick], c: Vec3 = [side * x1 * half, foot + y1 * tall, -side * thick], d: Vec3 = [side * x1 * half, foot + y1 * tall, side * thick]
    clay.quad(a, b, c, d, [bell.year + 3, y0 * tall])
  }
  clay.quad([-half, foot, -thick], [half, foot, -thick], [half, foot, thick], [-half, foot, thick], [bell.year + 5, 0])
  // Its cap, a little proud.
  const cap = half * 0.4
  clay.box(-cap, cap, foot + tall * 0.94, foot + tall * 1.01, -thick * 1.22, thick * 1.22)
  clay.tone = [1, 1, 1]
  // The irons that hold bronze and wood together: up through the cap, each with its nuts; and the bow let into its foot.
  clay.matter = 'iron'
  const bar = Math.max(0.009, bell.wide * 0.0095), pairs = bell.level === 'high' ? [0.14] : [0.1, 0.24]
  for (const face of [1, -1]) {
    for (const at of pairs) for (const side of [1, -1]) {
      const x = side * at * half, z = face * (thick + bar * 0.6)
      clay.box(x - bar, x + bar, foot - bell.wide * 0.05, foot + tall * 0.945, z - bar * 0.8, z + bar * 0.8, face > 0 ? 'z' : 'Z')
      if (fine > 1 || bell.level !== 'high') clay.rod([x, foot + tall * 0.94, face * thick * 0.75], [x, foot + tall * 1.055, face * thick * 0.75], bar * 0.8, 4)
      if (fine > 1 && bell.level === 'great') clay.rod([x, foot + tall * 1.01, face * thick * 0.75], [x, foot + tall * 1.03, face * thick * 0.75], bar * 1.9, 6)
    }
    if (bell.level !== 'high' && fine > 1) {
      const bow = half * 0.5, steps = 12
      clay.net(steps, 1, (i, j) => { const a = Math.PI - (i / steps) * Math.PI, r = bow + (j ? 0.5 : -0.5) * bar * 3.2; return { p: [Math.cos(a) * r, foot + Math.sin(a) * r * 0.72, face * (thick + bar * 0.35)], u: a, v: j * 0.02 } }, face < 0)
    }
  }
  // The plates its pins come out of.
  for (const side of [1, -1]) {
    clay.box(side > 0 ? half * 0.86 : -half - 0.012, side > 0 ? half + 0.012 : -half * 0.86, foot - bar, foot + tall * 0.05, -thick * 1.1, thick * 1.1)
    clay.rod([side * half * 0.8, 0, 0], [side * (half + (bell.level === 'high' ? 0.05 : 0.14)), 0, 0], Math.max(0.014, bell.wide * 0.018), 5)
  }
  // An arm for the rope, on those a rope turns.
  if (bell.swings) { const { x, z } = armOf(hung); clay.rod([x, 0.02, 0], [x, 0.02, z], 0.013, 5); clay.rod([x - 0.03, 0.02, z], [x + 0.03, 0.02, z], 0.017, 4) }
}
/** Where a rope is tied: on an arm of the yoke that comes into the room. */
export const armOf = (hung: Hung): { x: number; z: number } => ({ x: yokeOf(hung).half * 0.72, z: 0.2 + hung.bell.wide * 0.32 })

/** The blocks its pins turn on, let into the stone of both sides. They do not move. */
function bearings(clay: Clay, hung: Hung): void {
  const { bell } = hung, { half } = yokeOf(hung), edge = { great: 1.5, low: 0.75, high: 0.42 }[bell.level], thick = Math.max(0.07, bell.wide * 0.09), before = bell.level === 'high' && bell.wide > 0.78
  clay.matter = 'wood'
  clay.tone = [1.05, 0.62, 0.55]
  for (const side of [1, -1]) {
    const [a, b] = [side * Math.min(half + 0.05, edge - 0.05), side * (edge + (before ? 0.18 : 0.02))]
    clay.box(Math.min(a, b), Math.max(a, b), -0.03 - thick * 1.5, -0.03, before ? -0.6 : -thick, thick)
    clay.matter = 'iron'
    clay.tone = [1, 1, 1]
    clay.box(Math.min(a, b), Math.max(a, b) - 0.02, -0.032, 0.035, -0.045, 0.045)
    clay.matter = 'wood'
    clay.tone = [1.05, 0.62, 0.55]
  }
  clay.tone = [1, 1, 1]
}

function tongue(clay: Clay, { bell, hinge, clapper }: Hung, fine: 1 | 2): void {
  const r = bell.wide, sides = bell.level === 'great' ? 7 * fine : fine > 1 ? 6 : 4, shape = [[0, 1.17], [0.017, 1.16], [0.02, 1.1], [0.0125, 1.075], [0.02, 1.05], [0.05, 1.02], [0.066, 0.975], [0.063, 0.93], [0.044, 0.86], [0.027, 0.76], [0.021, 0.55], [0.018, 0.2], [0.02, 0.04], [0, 0.03]] as const
  clay.matter = 'iron'
  clay.tone = [1.25, 1.15, 1.1]
  clay.lathe(every(shape, bell.level === 'great' ? 1 : 2).map(([far, down]) => [far * r, -hinge - down * clapper] as const), sides, 0.4)
  // The strap it hangs by.
  clay.tone = [0.7, 0.62, 0.55]
  clay.box(-r * 0.02, r * 0.02, -hinge - clapper * 0.09, -hinge + clapper * 0.05, -r * 0.045, r * 0.045)
  clay.tone = [1, 1, 1]
}
/** The eye at the end of a clapper, from its pin, along it. */
export const eyeOf = ({ clapper }: Hung): number => clapper * 1.13
