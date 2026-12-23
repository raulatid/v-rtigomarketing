/**
 * Christmas in Santo Domingo, as it has been these years: a ball of golden wire
 * that one walks into, before the chapel; a cone of light with its star; and
 * strings of lamps along the pergola of the great fig.
 */
import { spill } from '../spill'
import type { At, Rgb, Trace } from '../trace'
import { onGrove, PERGOLA } from './santoDomingoPlan'

const GOLD: Rgb = [0.95, 0.5, 0.15], WARM: Rgb = [0.9, 0.62, 0.32], WHITE: Rgb = [1.0, 0.86, 0.62], RED: Rgb = [1.6, 0.14, 0.08]
const dim = (c: Rgb, by: number): Rgb => [c[0] * by, c[1] * by, c[2] * by]
const TAU = Math.PI * 2
/** Middle, height of its own middle, and radius; for whoever has to go round them, the feet of both. */
export const BALL = { x: -91.4, z: -304, y: 3, r: 3.15 } as const, CONE = { x: -55.5, z: -306.4, r: 2.5, h: 9 } as const

export function squareAtChristmas(trace: Trace, light: Uint8Array, block: (x: number, z: number) => void): void {
  ball(trace)
  cone(trace)
  strings(trace)
  spill(light, [BALL.x, BALL.z], 15, [1.15, 0.72, 0.3])
  spill(light, [CONE.x, CONE.z], 13, [0.95, 0.72, 0.38])
  for (const a of [2.7, 3.2, 3.7]) spill(light, onGrove(a, PERGOLA.r + 1.5), 9, [0.62, 0.42, 0.2])
  // The cone is solid; of the ball, all but its two doors.
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * TAU, c = Math.cos(a), s = Math.sin(a)
    for (let d = 0; d <= CONE.r; d += 0.8) block(CONE.x + c * d, CONE.z + s * d)
    if (Math.abs(s) > 0.45) for (const d of [1.4, 2.1]) block(BALL.x + c * d, BALL.z + s * d)
  }
}

function ball(trace: Trace): void {
  const { x, y, z, r } = BALL, low = -Math.asin((y - 0.12) / r), on = (a: number, e: number, q = r): At => [x + Math.cos(a) * Math.cos(e) * q, y + Math.sin(e) * q, z + Math.sin(a) * Math.cos(e) * q]
  /** Its doors look at the square and at the chapel. */
  const door = (a: number, e: number): boolean => Math.abs(Math.sin(a)) < 0.36 && y + Math.sin(e) * r < 2.75
  const ribs = 30, steps = 12
  for (let k = 0; k < ribs; k += 1) for (let i = 0; i < steps; i += 1) {
    const a = (k / ribs) * TAU, e0 = low + ((Math.PI / 2 - low) * i) / steps, e1 = low + ((Math.PI / 2 - low) * (i + 1)) / steps
    if (door(a, (e0 + e1) / 2)) continue
    trace.line(on(a, e0), on(a, e1), k % 3 ? dim(GOLD, 0.5) : dim(GOLD, 0.8), k % 3 ? 0.1 : 0.14)
  }
  // Rings, and the wreath of lozenges round its waist.
  for (const [e, w] of [[low + 0.02, 0.16], [-0.32, 0.13], [0.32, 0.13], [0.78, 0.12], [1.16, 0.12]] as const) for (let k = 0; k < 40; k += 1) {
    const a = (k / 40) * TAU, b = ((k + 1) / 40) * TAU
    if (!door((a + b) / 2, e)) trace.line(on(a, e), on(b, e), dim(WARM, 0.75), w)
  }
  for (let k = 0; k < 40; k += 1) {
    const a = (k / 40) * TAU, b = ((k + 1) / 40) * TAU
    if (door(a, 0) || door(b, 0)) continue
    trace.line(on(a, k % 2 ? -0.32 : 0.32), on(b, k % 2 ? 0.32 : -0.32), dim(GOLD, 0.7), 0.11)
    if (k % 2) trace.dot(on(a, -0.32), WHITE, 0.5, { to: dim(WHITE, 0.25), pace: 2.2, phase: k * 0.7, edge: 0.3 })
  }
  // The frame of each door.
  for (const side of [0, Math.PI]) {
    const post = (s: number, h: number): At => { const e = Math.asin((h - y) / r), a = side + s * 0.37; return on(a, e) }
    for (const s of [-1, 1]) trace.path([0.15, 0.8, 1.5, 2.2, 2.7].map((h) => post(s, h)), dim(WHITE, 0.7), 0.15)
    trace.path([-1, -0.5, 0, 0.5, 1].map((s) => post(s, 2.72)), dim(WHITE, 0.7), 0.15)
  }
  trace.dot([x, y + r + 0.12, z], WHITE, 1.5)
}

function cone(trace: Trace): void {
  const { x, z, r, h } = CONE, on = (a: number, t: number): At => [x + Math.cos(a) * r * (1 - t), 0.3 + t * (h - 0.3), z + Math.sin(a) * r * (1 - t)]
  // Strings from the top to the ground, the lamps running down them, and two garlands that wind round.
  for (let k = 0; k < 22; k += 1) for (let i = 0; i < 6; i += 1) trace.line(on((k / 22) * TAU, i / 6), on((k / 22) * TAU, (i + 1) / 6), dim(k % 2 ? GOLD : WARM, 0.62), 0.11, { to: dim(k % 2 ? GOLD : WARM, 0.25), pace: 1.6, phase: i * 0.9 + k * 0.3, edge: 0.5 })
  for (const start of [0, Math.PI]) for (let i = 0; i < 60; i += 1) trace.line(on(start + i * 0.42, i / 62), on(start + (i + 1) * 0.42, (i + 1) / 62), dim(WHITE, 0.55), 0.12)
  for (let i = 0; i < 46; i += 1) { const t = 1 - Math.sqrt(1 - (i + 0.5) / 48); trace.dot(on(i * 2.4, t), i % 3 ? dim(RED, 0.7) : dim(WHITE, 0.6), 0.36) }
  for (let k = 0; k < 22; k += 1) trace.line(on((k / 22) * TAU, 0), on(((k + 1) / 22) * TAU, 0), dim(WHITE, 0.6), 0.12)
  // The star, that looks both ways.
  for (const [cx, cz] of [[1, 0], [0, 1]] as const) {
    const tip = (i: number): At => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 0.32 : 0.85; return [x + Math.cos(a) * q * cx, h + 0.75 + Math.sin(a) * q, z + Math.cos(a) * q * cz] }
    trace.path(Array.from({ length: 11 }, (_, i) => tip(i)), WHITE, 0.22)
  }
  trace.dot([x, h + 0.75, z], WARM, 1.9)
}

function strings(trace: Trace): void {
  const { r, deep, from, to } = PERGOLA, n = 52, wave = (a: number): number => 3.3 + 0.42 * Math.sin((a - from) * 13.6)
  for (const [out, colour] of [[0.45, WARM], [-deep - 0.3, dim(GOLD, 0.8)]] as const) trace.path(Array.from({ length: n + 1 }, (_, i): At => { const a = from + ((to - from) * i) / n, [x, z] = onGrove(a, r + out); return [x, wave(a), z] }), colour, 0.18)
  for (let i = 0; i <= n; i += 1) {
    const a = from + ((to - from) * i) / n, [x, z] = onGrove(a, r + 0.45), y = wave(a), long = 0.35 + 0.55 * ((i * 0.618) % 1)
    trace.line([x, y, z], [x, y - long, z], dim(WARM, 0.6), 0.12)
    trace.dot([x, y - long, z], WHITE, 0.42, { to: dim(WHITE, 0.3), pace: 1.8, phase: i * 1.7, edge: 0.4 })
  }
}
