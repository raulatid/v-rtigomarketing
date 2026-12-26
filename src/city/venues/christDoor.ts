/**
 * The Christ of Monteagudo seen from the city, as something to press (`horizonDoor.ts`): under the hand his floodlights open, and four beams go up past
 * him into the snow. His castle and the rock answer too. What there is to see is in `christ.ts`.
 */
import type { Door, Extra, ExtraHost } from '../extra'
import { SCALE } from '../monteagudo'
import { PLACE } from '../monteagudoModel'
import { buildFarDoor, type Far, farGate, passes, type Point } from './horizonDoor'

/** Metres over the vega as the city has him, larger than he is: his feet, his arms, the crown of his head; and half of what they are across. */
export const HIM = { feet: 123.8 * SCALE, arms: 134.6 * SCALE, crown: 137.7 * SCALE, wide: 5.6 * SCALE } as const
/** The castle and the rock under him: their middle, and half of what there is of them that way. */
const HILL = { middle: 84 * SCALE, wide: 62 * SCALE, tall: 42 * SCALE } as const

/** Whether a line of sight is on him or on his hill. `least`: metres out there that a finger takes up. */
export function onHim(eye: Point, to: Point, least: number): boolean {
  const way = passes(PLACE, eye, to)
  if (!way) return false
  const { aside, y } = way
  if (Math.hypot(aside, Math.max(0, HIM.feet - 20 - y, y - HIM.crown)) < Math.max(HIM.wide, least)) return true
  return (aside / Math.max(HILL.wide, least)) ** 2 + ((y - HILL.middle) / Math.max(HILL.tall, least)) ** 2 < 1
}

const f = (n: number): string => n.toFixed(1)
const CHRIST: Far = {
  id: 'christ', place: PLACE, look: HIM.arms, radius: HILL.wide, height: HIM.crown, under: onHim, calls: 10.5, since: 2,
  sheet: [62, HIM.feet - 34, HIM.crown + 100],
  lit: /* glsl */ `
vec3 lit(vec2 at, float hot) {
  // Round him, close: from his feet to his head, and along his arms.
  float body = length(vec2(at.x, at.y - clamp(at.y, ${f(HIM.feet)}, ${f(HIM.crown - 3)}))), arms = length(vec2(at.x - clamp(at.x, ${f(-HIM.wide)}, ${f(HIM.wide)}), at.y - ${f(HIM.arms)}));
  float near = min(body, arms), light = 0.55 * exp(-near * near / 26.0) + 0.16 * exp(-near / 9.0);
  light += 0.42 * (beam(at, vec2(-7.5, ${f(HIM.feet)}), -0.16, 2.0) + beam(at, vec2(7.5, ${f(HIM.feet)}), 0.16, 2.0) + 0.7 * beam(at, vec2(-4.0, ${f(HIM.feet)}), -0.05, 1.7) + 0.7 * beam(at, vec2(4.0, ${f(HIM.feet)}), 0.05, 1.7));
  return vec3(1.0, 0.90, 0.70) * light;
}`,
}
export const christGate = (eye: Point): ReturnType<Door['gate']> => farGate(CHRIST, eye)
export const buildChristDoor = (host: Pick<ExtraHost, 'data' | 'still'>): Extra & { door: Door } => buildFarDoor(CHRIST, host)
