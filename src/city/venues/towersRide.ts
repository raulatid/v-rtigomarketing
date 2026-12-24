/** Where everything is while riding the towers: the articles on the glass, and the eye before them. */
import * as THREE from 'three'
import { fronts } from '../landmarks/towersPlan'
import { ROW } from './towersPage'
import type { Strip } from './towersGlass'

/** An eye: where it is, what it looks at and how wide. */
export interface Pose { p: THREE.Vector3; at: THREE.Vector3; fov: number }
export const pose = (): Pose => ({ p: new THREE.Vector3(), at: new THREE.Vector3(), fov: 46 })
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t
export const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value))
export const ramp = (from: number, to: number, value: number): number => { const t = clamp((value - from) / (to - from)); return t * t * (3 - 2 * t) }

export interface Frame {
  tall: boolean
  /** Rows of panes of the picture and of the words. */
  cover: number
  words: number
  /** Metres of façade from top to bottom of the screen, metres of a screen pixel, and the lens that sees them. */
  sees: number
  pixel: number
  fov: number
  /** Rows from one article to the next, which is on the other tower; and rows the eye goes down for each. */
  step: number
  fall: number
  /** Pixels the way out below takes more than the header above. */
  sill: number
}
/** Row on which the first article hangs: the last whole one under the roof. */
const HEAD = 42
/** Lowest row an article may reach: under it stand the neighbours. */
const FOOT = 7
/** Metres from the eye to the glass. */
const AWAY = 50
/** What the page lays over the picture: the header, and the way out below; on a phone with an arrow at each side of it, and on its side with all three at the ends. */
const LID = { any: 80, low: 64 }, SILL = { any: 94, phone: 126, low: 18 }
/** Metres of a pixel from which a phone needs more floors for the same words. */
const COARSE = 0.08

export function frameFor(width: number, height: number, count: number, wide: number): Frame {
  const aspect = width / height, tall = aspect < 1, low = !tall && height < 520
  const lid = low ? LID.low : LID.any, sill = low ? SILL.low : width <= 720 ? SILL.phone : SILL.any
  const free = clamp(1 - (lid + sill) / height, 0.6, 1), whole = (wide + (tall ? 3.2 : 8)) / aspect
  const cover = low ? 4 : tall ? 8 : 7
  let words = tall ? 12 : low ? 9 : 8
  if (tall && whole / height > COARSE) words += clamp(Math.floor((whole * free) / ROW) - cover - words, 0, 5)
  const rows = cover + words
  // The front whole across on an upright screen; on a wide one, its article whole from header to way out.
  const sees = Math.max((rows * ROW) / free, whole)
  // The next one of the same tower stays under the picture.
  const step = Math.ceil(Math.max(rows + 2, (sees * (1 - lid / height)) / ROW) / 2)
  return {
    tall, cover, words, sees, pixel: sees / height, fov: (Math.atan(sees / 2 / AWAY) * 360) / Math.PI,
    step, fall: count > 1 ? Math.min(step, (HEAD - FOOT - rows) / (count - 1)) : 0,
    sill: sill - lid,
  }
}

/** Row of the head of article `i` when it is the one in front. */
export const headOf = (frame: Frame, i: number): number => HEAD - Math.round(i * frame.fall)
/** The same half way between two of them. */
function headAt(frame: Frame, s: number): number {
  const i = Math.floor(s)
  return mix(headOf(frame, i), headOf(frame, i + 1), s - i)
}
/**
 * Foot and head of article `j`, in metres, with the ride at `s`. With few articles each keeps its floors and only
 * the eye moves; with many the glass runs too, and each still comes to rest on whole rows of panes.
 */
export function bandOf(frame: Frame, s: number, j: number): [number, number] {
  const head = (headAt(frame, s) + (s - j) * frame.step) * ROW
  return [head - (frame.cover + frame.words) * ROW, head]
}

/** The ground plan of the ride: the axis both towers mirror each other in, and each front's middle. */
export function siteOf(strips: readonly [Strip, Strip]) {
  const [west, south] = fronts() as [ReturnType<typeof fronts>[number], ReturnType<typeof fronts>[number]]
  const a = west.curve(0), b = south.curve(0), c = west.curve(1), d = south.curve(1)
  const x = a[0] + b[0] - c[0] - d[0], z = a[1] + b[1] - c[1] - d[1], l = Math.hypot(x, z), axis = [x / l, z / l] as const
  const aside = [-axis[1], axis[0]] as const, way = Math.sign(aside[0] * west.out[0] + aside[1] * west.out[1])
  const foot = [(a[0] + b[0]) / 2 + axis[0] * 3.8, (a[1] + b[1]) / 2 + axis[1] * 3.8] as const
  const middles = strips.map((strip) => strip.at(0.5))
  return {
    axis, turn: Math.atan2(axis[1], axis[0]), way, middles,
    /** Before the pylons: `out` metres towards whoever looks, `west` towards the western tower. */
    spot: (target: THREE.Vector3, out: number, up: number, west: number): THREE.Vector3 =>
      target.set(foot[0] + axis[0] * out + aside[0] * way * west, up, foot[1] + axis[1] * out + aside[1] * way * west),
  }
}
export type Site = ReturnType<typeof siteOf>

/** How far each article is looked at from, turned from the axis towards its front. */
const TURN = 0.39

/** Where the eye rests, with the ride at `s` and `side` of the way from the western tower to the southern one. */
export function eyeAt(target: Pose, site: Site, frame: Frame, s: number, side: number, lean: number, lift: number): Pose {
  const [west, south] = site.middles as [Site['middles'][number], Site['middles'][number]], between = 4 * side * (1 - side)
  const angle = site.turn + site.way * mix(TURN, -TURN, side) + lean, reach = AWAY + between * 13
  const x = mix(west.x, south.x, side) + site.axis[0] * between * 5, z = mix(west.z, south.z, side) + site.axis[1] * between * 5
  const middle = (headAt(frame, s) - (frame.cover + frame.words) / 2) * ROW + (frame.sill / 2) * -frame.pixel
  // From a little below: the towers keep their height.
  target.p.set(x + Math.cos(angle) * reach, middle - 5 + lift, z + Math.sin(angle) * reach)
  target.at.set(x, middle, z)
  target.fov = frame.fov
  return target
}
/** The tower the ride is before: 0 the western, 1 the southern. */
export const sideOf = (s: number): number => 0.5 - 0.5 * Math.cos(Math.PI * s)

/** A smooth way through poses that are due at their times. */
export function along(target: Pose, keys: readonly { t: number; pose: Pose }[], t: number): Pose {
  const last = keys.length - 1
  let i = 0
  while (i < last - 1 && t > keys[i + 1]!.t) i += 1
  const a = keys[i]!, b = keys[i + 1]!, span = b.t - a.t, u = clamp((t - a.t) / span), before = keys[i - 1], after = keys[i + 2]
  const curve = (get: (p: Pose) => number): number => {
    const p0 = get(a.pose), p1 = get(b.pose)
    const m0 = before ? ((p1 - get(before.pose)) / (b.t - before.t)) * span : 0, m1 = after ? ((get(after.pose) - p0) / (after.t - a.t)) * span : 0
    const u2 = u * u, u3 = u2 * u
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * m1
  }
  target.p.set(curve((p) => p.p.x), curve((p) => p.p.y), curve((p) => p.p.z))
  target.at.set(curve((p) => p.at.x), curve((p) => p.at.y), curve((p) => p.at.z))
  target.fov = curve((p) => p.fov)
  return target
}
