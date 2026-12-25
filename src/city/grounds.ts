import { sunk } from './landmarks/underpassPlan'

/** The squares set out by hand: what the map scattered over them is taken away, and they get lamps of their own. */
type Point = readonly [number, number]

/** The Paseo del Malecón is a dyke: this high over the street, and its middle line from the country to the gates of the city. */
export const DYKE = 1.35
export const DYKE_LINE: readonly Point[] = [[-890, 307.6], [-749.2, 288.6], [-738.6, 286.9], [-727.4, 283.9], [-663.5, 262.2], [-519, 203.8], [-463.5, 185.4]]
/** Metres from that line to its wall over the garden, and to the one over the street. */
export const DYKE_NORTH = -5.4, DYKE_SOUTH = 5
/** The Glorieta runs with the front of the town hall, five degrees off the map. */
export const GLORIETA = { x: -150, z: 130, along: [0.99656, 0.08286] } as const

/** Metres along the line and aside of it, to the right of who walks towards the city; the segment nearest. */
export function byDyke(x: number, z: number): { along: number; aside: number } {
  let best = Infinity, along = 0, aside = Infinity, before = 0
  DYKE_LINE.forEach((b, i) => {
    const a = DYKE_LINE[i - 1]
    if (!a) return
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
    const t = Math.min(l, Math.max(0, (x - a[0]) * ux + (z - a[1]) * uz)), d = Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t)
    if (d < best) { best = d; along = before + t; aside = d * Math.sign((z - a[1]) * ux - (x - a[0]) * uz) }
    before += l
  })
  return { along, aside }
}
/** Metres along the front of the town hall and out from it. */
export const glorietaAt = (u: number, d: number): Point => { const { x, z, along: [c, s] } = GLORIETA; return [x + u * c - d * s, z + u * s + d * c] }
const inGlorieta = (x: number, z: number, u0: number, u1: number, d0: number, d1: number): boolean => {
  const { along: [c, s] } = GLORIETA, dx = x - GLORIETA.x, dz = z - GLORIETA.z, u = dx * c + dz * s, d = dz * c - dx * s
  return u > u0 && u < u1 && d > d0 && d < d1
}
/** The dyke with its steps and gates. */
export const onDyke = (x: number, z: number, room = 0): boolean => {
  if (x > -462) return Math.hypot(x + 450, z - 180.6) < 11.5 + room && x < -437.5 + room
  const { along, aside } = byDyke(x, z)
  return aside > DYKE_NORTH - room && aside < DYKE_SOUTH + room && along > 0
}
/** Corner to corner, where `landmarks/` has built and the map or the photograph had a tree or a lamp: the end of the roundabout by the Malecón, the pool of Santa Clara and three of its walls, and the chimney of La Flota. */
const CLEARED: readonly (readonly [number, number, number, number])[] = [[-424, 128.5, -421.5, 130], [-177, -430, -164.5, -400], [-193, -446, -189, -438], [-139, -442, -136, -438], [-136.5, -400, -135, -397], [495, -869, 495.6, -868]]
const cleared = (x: number, z: number): boolean => CLEARED.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)
export const setByHand = (x: number, z: number): boolean => inGlorieta(x, z, -58, 63, -9.4, 18.5) || onDyke(x, z, 0.7) || cleared(x, z)

/**
 * The roadway of the Puente Viejo, that the packed ground leaves paved from side
 * to side like the rest of its deck: its middle line from north to south and
 * half its width, off the aerial photograph.
 */
export const OLD_BRIDGE = { from: [-270.7, 158], to: [-255.9, 210.8], half: 3.3 } as const
/** Asphalt that goes over a pavement stands this high (`roads.ts`), and comes down to the street in so many metres. */
export const LAID = 0.03, SLOPE = 1.6
/** How far above the street the wheels go there, and below it in the underpass. */
export function raised(x: number, z: number): number {
  const { from: [x0, z0], to: [x1, z1], half } = OLD_BRIDGE
  if (z < z0 || z > z1 || x < x0 - half - 1 || x > x1 + half + 1) return sunk(x, z)
  const l = Math.hypot(x1 - x0, z1 - z0), s = ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / l, aside = Math.abs((x - x0) * (z1 - z0) - (z - z0) * (x1 - x0)) / l
  return aside > half + 0.5 ? 0 : (LAID + 0.13) * Math.min(1, Math.max(0, Math.min(s, l - s) / SLOPE))
}

/** x z, which way it leans and its kind, five numbers a lamp: 0 the tall mast with its arm, 1 the iron lantern, 2 the post of two lanterns on the dyke. */
export function ownLamps(): number[] {
  const out: number[] = []
  for (const [u, d] of [[-37, 7.3], [-23, 7.3], [-9.6, 7.3], [12, 8.6], [24.5, 8.6], [37.6, 8.6], [-42.2, -4], [-9.2, 2.6], [7.4, -3], [12, -2.2], [37.6, -2.2], [-44, 12.6], [-30, 13], [-16, 13], [14, 14], [28, 14], [48, -2.5], [48, 11.5]] as const) out.push(...glorietaAt(u, d), 0, 1, 1)
  let carry = 11
  DYKE_LINE.forEach((b, i) => {
    const a = DYKE_LINE[i - 1]
    if (!a) return
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
    let t = carry
    for (; t < l - 6; t += 19) out.push(a[0] + ux * t - uz * (DYKE_SOUTH - 1), a[1] + uz * t + ux * (DYKE_SOUTH - 1), ux, uz, 2)
    carry = t - l
  })
  // Two arms on one mast, over the islet of the roundabout (`landmarks/plano.ts`).
  out.push(-418.4, 130.5, 0.12, -0.99, 0, -418.4, 130.5, -0.12, 0.99, 0)
  // Those that flank the gates, on the first landing.
  out.push(-460.6, 189.4, 0.33, 0.94, 2, -463.8, 179.2, 0.33, 0.94, 2)
  return out
}
