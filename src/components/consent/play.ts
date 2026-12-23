import { dice, REST, smooth, type Pose, type Size } from './sheet'
import type { Crumb, Look, SweetPose } from './painter'

/** What the banner does, as pictures at a time: nothing here knows of clocks, canvases or pages. */
export interface Shot { sheet: Pose | null; sweet: SweetPose | null; crumbs: Crumb[]; look: Look }
export type Act = 'arrive' | 'refuse' | 'accept' | 'touch'
/** Where the keepsake stays afterwards, on the stage, how long it is, and where the roll it comes from has its middle (`Sheet.middle`). */
export interface Corner { x: number; y: number; long: number; middle: number }

/** Seconds. The buttons answer from `READ`; the page's words take over from the print a little later, once the paper has stopped shaking. Both answers last the same. */
export const LASTS: Record<Act, number> = { arrive: 2.8, refuse: 1.6, accept: 1.6, touch: 0.95 }
export const READ = 2.05
/** Two turns and a bit at each end, and how each of the two is left lying in its corner. */
const TURNS = 7.4, LEAN = -0.2
export const KEPT = { yaw: 0.72, turn: -0.35 } as const

const FALL = 0.4, UNTIE = 0.86, UNROLL = 1.18, SPREAD = 0.72
/** Also seconds: from the first on there are words to be read on the paper, and from the second it lies flat and only shakes. After an answer they are gone from `ROLLED`. */
export const LEGIBLE = UNROLL + 0.06, FLAT = UNROLL + SPREAD, ROLLED = 0.3
const still: SweetPose = { x: 0, y: 0, z: 0, turn: 0, tilt: 0, size: 1, bitten: 0 }
const ease = (t: number): number => smooth(0, 1, t)
const clamp = (t: number): number => Math.max(0, Math.min(1, t))
/** Back to rest like something light and stiff. */
const spring = (t: number, quick: number, dies: number): number => (t <= 0 ? 1 : Math.cos(t * quick) * Math.exp(-t * dies))

function arrive(t: number): Shot {
  const pose: Pose = { ...REST, wound: 1, neck: 1, twist: TURNS, relief: 0, yaw: LEAN }
  if (t < FALL) {
    const k = 1 - t / FALL
    pose.z = 440 * (1 - (t / FALL) ** 1.8)
    pose.yaw = LEAN - k * 1.5; pose.tip = k * 0.8; pose.x = -k * 120; pose.y = -k * 90
  } else {
    // It weighs: one low hop, a lower one, and the ends keep swinging a moment.
    const a = t - FALL
    pose.z = a < 0.2 ? 24 * 4 * (a / 0.2) * (1 - a / 0.2) : a < 0.31 ? 5 * 4 * ((a - 0.2) / 0.11) * (1 - (a - 0.2) / 0.11) : 0
    pose.yaw = LEAN + 0.13 * spring(a, 17, 7) * Math.min(1, a * 12)
    pose.tip = 0.1 * Math.sin(a * 24) * Math.exp(-a * 8)
    const u = clamp((t - UNTIE) / 0.42)
    pose.twist = TURNS * (1 - ease(u)) * (1 + 0.05 * Math.sin(u * 9))
    pose.neck = 1 - smooth(0.42, 1, u)
    pose.yaw += (0 - LEAN) * smooth(0.35, 1, u)
  }
  const r = clamp((t - UNROLL) / SPREAD)
  if (r > 0) {
    // Gathers speed, and the last lap goes over by its own weight.
    pose.wound = 1 - (r < 0.12 ? r * r * 1.6 : smooth(-0.16, 1, r) * 0.985 + 0.015 * r)
    pose.neck = 0; pose.twist = 0
    if (r >= 1) pose.wound = 0
  }
  const left = t - UNROLL - 0.2, open = t - UNROLL - 0.7
  pose.relief = smooth(0, 0.3, t - UNROLL) * (1 + 0.35 * spring(open, 19, 7) * (open > 0 ? 1 : 0))
  pose.curl = REST.curl + 0.75 * spring(left, 13, 4.2)
  pose.flap = REST.flap + (1 - REST.flap) * spring(open + 0.06, 15, 6)
  const tip = open > -0.05 ? spring(open + 0.05, 26, 11) * 0.07 : 0
  return { sheet: pose, sweet: pose.wound < 0.17 ? { ...still, tilt: -tip, size: 1 - 0.1 * smooth(0, 0.08, pose.wound) } : null, crumbs: [], look: { words: 1 - smooth(READ + 0.42, READ + 0.6, t), air: pose.z } }
}

function refuse(size: Size, t: number, corner: Corner): Shot {
  const pose: Pose = { ...REST }, r = clamp(t / 0.66), tie = clamp((t - 0.6) / 0.42), go = clamp((t - 1.04) / 0.5)
  pose.wound = r < 0.06 ? 0 : smooth(0, 1, (r - 0.06) / 0.94) * (0.94 + 0.06 * r)
  pose.flap = REST.flap + (1 - REST.flap) * smooth(0, 0.18, t)
  pose.curl = REST.curl + 0.55 * smooth(0, 0.25, t)
  pose.relief = 1 - smooth(0.2, 0.62, t)
  pose.neck = smooth(0, 0.62, tie)
  pose.twist = TURNS * smooth(0.12, 1, tie)
  pose.yaw = LEAN * 0.5 * smooth(0.2, 1, tie)
  if (go > 0) home(pose, size, corner, go, corner.middle, KEPT.yaw, corner.long / (size.h * 0.93))
  return { sheet: pose, sweet: t < 0.2 ? still : null, crumbs: [], look: { words: 1, air: pose.z } }
}

/** One jump to the corner, shrinking on the way. `from` is where along the sheet it starts. */
function home(pose: { x: number; y: number; z: number; size: number; yaw?: number; turn?: number }, size: Size, corner: Corner, go: number, from: number, lean: number, small: number): void {
  const k = go * go * (3 - 2 * go)
  pose.x += (corner.x - size.x - from) * k
  pose.y += (corner.y - size.y) * (go * go * 0.7 + k * 0.3)
  pose.z += 150 * 4 * go * (1 - go) * (1 - go * 0.5)
  pose.size = 1 + (small - 1) * smooth(0, 1, go)
  if (pose.yaw !== undefined) pose.yaw += (lean - pose.yaw) * k
  if (pose.turn !== undefined) pose.turn += (lean - pose.turn) * k
}

const BITE = 0.13, PULL = 0.62, HOP = 0.98
interface Piece { x: number; y: number; vx: number; vy: number; vz: number; r: number; seed: number; sugar: boolean }
/** What a bite throws out: big pieces near, dust far. */
export function burst(size: Size, much = 1): Piece[] {
  const chance = dice(5)
  return Array.from({ length: Math.round(58 * much) }, (_, i) => {
    const sugar = i % 3 === 0, way = -0.79 + (chance() - 0.5) * (sugar ? 3.4 : 2.3), fast = (sugar ? 60 : 45) + chance() * (sugar ? 190 : 210), s = size.r / 50
    return { x: size.x + size.at + (0.62 * size.r + (chance() - 0.5) * 20 * s), y: size.y - (0.62 * size.r + (chance() - 0.5) * 20 * s), vx: Math.cos(way) * fast * s, vy: Math.sin(way) * fast * s, vz: 120 + chance() * 270, r: (sugar ? 0.5 + chance() * 0.6 : 1 + chance() ** 2.2 * 4.4) * s, seed: chance(), sugar }
  })
}
/** Where a piece is after a while: it flies, bounces twice and stays. */
export function fly(p: Piece, t: number, floor = 26): Crumb {
  const g = 1500
  let left = t, vz = p.vz, z = floor, x = p.x, y = p.y, vx = p.vx, vy = p.vy
  for (let n = 0; n < 4 && left > 0; n++) {
    const lands = (vz + Math.sqrt(vz * vz + 2 * g * z)) / g, d = Math.min(left, lands)
    x += vx * d; y += vy * d; z = Math.max(0, z + vz * d - 0.5 * g * d * d)
    left -= d
    if (left > 0) { vz = (g * lands - vz) * 0.33; vx *= 0.42; vy *= 0.42; z = 0 }
  }
  return { x, y, z: z + 2.5, r: p.r, seed: p.seed, sugar: p.sugar }
}

function accept(size: Size, t: number, corner: Corner, pieces: readonly Piece[]): Shot {
  const pose: Pose = { ...REST }, sweet: SweetPose = { ...still, bitten: t < BITE ? 0 : 1 }, a = t - BITE, go = clamp((t - HOP) / 0.56), pull = clamp((t - PULL) / 0.42)
  // It gives under the teeth, and comes back.
  const give = t < BITE ? ease(t / BITE) : spring(a, 24, 9)
  sweet.x = -give * 6 * (size.r / 50); sweet.y = give * 5 * (size.r / 50); sweet.turn = -give * 0.07
  // The tablecloth trick: the paper goes, the sweet stays.
  pose.pull = pull ** 1.5
  if (pull > 0 && pull < 1) { sweet.x -= Math.sin(pull * Math.PI) * 9; sweet.turn += Math.sin(pull * 21) * 0.05 * (1 - pull); sweet.z = 3 * Math.sin(pull * Math.PI) }
  if (go > 0) home(sweet, size, corner, go, size.at, KEPT.turn, (corner.long * 0.72) / (size.r * 2))
  const crumbs = a < 0 ? [] : pieces.map((p) => fly(p, a)).map((c) => {
    if (pull <= 0) return c
    // Those lying on the paper go with it, jumping.
    const on = pose.pull * (size.w + 260) * (0.55 + c.seed * 0.5)
    return { ...c, x: c.x - on, z: c.z + Math.abs(Math.sin(pull * 7 + c.seed * 9)) * 26 * pull }
  })
  return { sheet: pull >= 1 ? null : pose, sweet, crumbs: pull >= 1 ? [] : crumbs, look: { words: 1, air: sweet.z * go, still: pull <= 0 } }
}

/** Somebody tapped the sweet: it hops where it lies and loses some sugar. It answers nothing. */
function touch(t: number, pieces: readonly Piece[]): Shot {
  const hop = t < 0.24 ? 4 * (t / 0.24) * (1 - t / 0.24) : 0
  return { sheet: REST, sweet: { ...still, z: hop * 15, turn: 0.13 * Math.sin(t * 17) * Math.exp(-t * 5), tilt: 0.1 * Math.sin(t * 21) * Math.exp(-t * 6), size: 1 + hop * 0.012 }, crumbs: pieces.filter((p) => p.sugar && p.seed < 0.9).map((p) => fly(p, t)).filter((c) => c.seed > t - 0.1), look: { words: 0, still: true } }
}

export function shot(act: Act, size: Size, t: number, corner: Corner, pieces: readonly Piece[]): Shot {
  return act === 'arrive' ? arrive(t) : act === 'touch' ? touch(t, pieces) : act === 'refuse' ? refuse(size, t, corner) : accept(size, t, corner, pieces)
}
export const RESTING: Shot = { sheet: REST, sweet: still, crumbs: [], look: { words: 0, still: true } }
