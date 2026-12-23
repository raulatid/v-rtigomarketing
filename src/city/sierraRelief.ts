/**
 * The lie of the land south of Murcia: the ridges of the Cresta del Gallo, El Relojero, Miravete and Carrascoy where the
 * contour lines have them, and between them the ravines that run down to the vega. Metres east and south of the
 * cathedral's tower, and over its square.
 */
import { cell, mix, smooth } from './monteagudoModel'

/** East, south, height. */
type Point = readonly [number, number, number]
const RIDGES: readonly (readonly Point[])[] = [
  // The Cresta del Gallo, from Los Garres up to the aerials of El Relojero.
  [[5085, 3080, 148], [4780, 3360, 278], [4250, 3835, 373], [3950, 4210, 481], [3675, 4525, 470], [3340, 4760, 438], [2960, 5075, 428], [2580, 5390, 408], [2205, 5785, 398], [1780, 6255, 398], [1530, 6800, 438], [1310, 7340, 498], [980, 7855, 562]],
  // From there to Columbares, over the pass of El Garruchal.
  [[980, 7855, 562], [1630, 7920, 518], [2240, 7710, 498], [3010, 7460, 458], [3780, 7320, 428], [4710, 7305, 388], [5790, 7220, 358], [6670, 7230, 361], [6995, 7330, 208], [7335, 7185, 288], [7790, 6775, 438], [8400, 6550, 538], [9480, 6405, 605], [10710, 6145, 518]],
  // And west, over the pass of La Cadena, to the Pico del Aguila.
  [[980, 7855, 562], [395, 8130, 518], [-215, 8450, 458], [-825, 8845, 378], [-1210, 9085, 303], [-1515, 9170, 398], [-1810, 9220, 486], [-2360, 9495, 438], [-3130, 9740, 388], [-3895, 10065, 408], [-4660, 10540, 438], [-5415, 11325, 498], [-6020, 12105, 558], [-6350, 12545, 595]],
  // The spurs that come down to the villages.
  [[980, 7855, 562], [1075, 7190, 478], [905, 6580, 358], [465, 6125, 300], [75, 5920, 208], [-190, 5800, 128]],
  [[-215, 8450, 458], [-845, 7845, 358], [-1320, 7240, 288], [-1645, 6630, 208], [-1885, 6095, 108]],
  [[395, 8130, 518], [-160, 7370, 358], [-635, 6765, 258], [-875, 6385, 158]],
  [[3675, 4525, 470], [3255, 4300, 338], [2865, 4080, 208], [2550, 3930, 108]],
  [[2960, 5075, 428], [2495, 4930, 308], [2030, 4835, 198], [1640, 4750, 108]],
  [[2205, 5785, 398], [1580, 5565, 288], [1290, 5455, 190]],
  // The one the sanctuary stands on, and the one of the old seminary next to it.
  [[1051, 5040, 78], [1030, 5165, 85], [1119, 5300, 112], [1098, 5414, 148], [1039, 5579, 183], [800, 5880, 240], [465, 6125, 300]],
  [[770, 5190, 80], [763, 5296, 101], [774, 5382, 108], [836, 5583, 148], [800, 5880, 240]],
  // East: Miravete, El Puntarrón, Los Mamellones.
  [[5915, 2170, 108], [6525, 1695, 258], [7205, 1065, 385], [7965, 435, 288], [8265, -35, 158]],
  [[5465, 2795, 138], [6120, 3120, 303], [6370, 3930, 337], [6790, 3380, 258]],
  [[4955, 4420, 311], [5860, 4680, 290], [6585, 4770, 258]],
  [[8320, 2580, 258], [8960, 3675, 386], [9050, 4210, 407], [9300, 5175, 388], [9480, 6405, 605]],
  // West: the hills of Sangonera, and Carrascoy.
  [[-4660, 10540, 438], [-4520, 9765, 338], [-4690, 8845, 258], [-4400, 8070, 178]],
  [[-6350, 12545, 595], [-6650, 11655, 438], [-7130, 10740, 338], [-7000, 9505, 208], [-7790, 8600, 128]],
  [[-1810, 9220, 486], [-2220, 8645, 338], [-2545, 8035, 208], [-2630, 7575, 128]],
  [[-17570, 16095, 458], [-16020, 16220, 708], [-14470, 16345, 858], [-12305, 16335, 1023], [-10770, 15660, 908], [-9240, 14860, 808], [-7715, 13755, 738], [-6400, 12775, 595]],
  [[-12305, 16335, 1023], [-12810, 14315, 578], [-13460, 12630, 288]],
  [[-10770, 15660, 908], [-10810, 13660, 518], [-11155, 11815, 288]],
  [[-7715, 13755, 738], [-8060, 11760, 388], [-8555, 10230, 208]],
  [[-14470, 16345, 858], [-15130, 14355, 478], [-15625, 12515, 238]],
]
/** Where the plain ends, and how high it has got by then. */
const FOOT: readonly Point[] = [
  [8415, -190, 34], [7650, 130, 34], [5910, 2015, 38], [5080, 2880, 40], [3395, 3575, 44], [2170, 4245, 48], [1640, 4595, 50], [800, 5165, 54], [35, 5675, 58], [-1815, 5790, 60], [-2260, 6645, 70], [-2860, 7580, 80], [-4260, 7300, 80],
  [-5495, 7320, 84], [-8125, 8375, 100], [-11500, 9670, 120], [-15170, 11890, 140], [-17920, 13790, 150], [-19110, 16585, 160],
]
/** The terrace of the sanctuary: its middle, how high it is and how far it goes. */
export const TERRACE = { x: 1029.7, y: 85, z: 5164.9, reach: 60 }

/** A smooth random number for every point of a plane. */
function rough(x: number, z: number, seed: number): number {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, w = z - k, s = u * u * (3 - 2 * u), t = w * w * (3 - 2 * w)
  return mix(mix(cell(i, seed, k), cell(i + 1, seed, k), s), mix(cell(i, seed, k + 1), cell(i + 1, seed, k + 1), s), t)
}
/** 0 at the bottom of a ravine, 1 on the spur between two. */
const fold = (at: number): number => Math.abs((at - Math.floor(at)) * 2 - 1)

interface Leg { ax: number; az: number; dx: number; dz: number; long2: number; from: number; to: number; before: number; long: number }
interface Ridge { legs: Leg[]; seed: number; x0: number; x1: number; z0: number; z1: number }
/** How far the skirt of a crest reaches, for how high it stands. */
const skirt = (high: number): number => high * 2.7 + 70
const legs = (points: readonly Point[]): Leg[] => {
  let before = 0
  return points.slice(1).map(([bx, bz, to], k) => {
    const [ax, az, from] = points[k]!, dx = bx - ax, dz = bz - az, long = Math.hypot(dx, dz), leg = { ax, az, dx, dz, long2: long * long, from, to, before, long }
    before += long
    return leg
  })
}
const CRESTS: readonly Ridge[] = RIDGES.map((points, seed) => {
  const far = skirt(Math.max(...points.map((p) => p[2]))), xs = points.map((p) => p[0]), zs = points.map((p) => p[1])
  return { legs: legs(points), seed, x0: Math.min(...xs) - far, x1: Math.max(...xs) + far, z0: Math.min(...zs) - far, z1: Math.max(...zs) + far }
})
const SHORE = legs(FOOT)

/** The ground without any mountain on it: the vega, which starts to rise before the sierra does. */
function plain(x: number, z: number): number {
  let near = Infinity, high = 0, weights = 0, aside = 0
  for (const { ax, az, dx, dz, long2, from, to } of SHORE) {
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / long2)), ox = x - ax - dx * t, oz = z - az - dz * t, far = ox * ox + oz * oz
    const weight = 1 / (far * far + 1e6)
    high += mix(from, to, t) * weight
    weights += weight
    // Past a corner both sides are as near: the one that sees the point more square tells which side of the line it is on.
    const cross = (dx * oz - dz * ox) / Math.sqrt(long2)
    if (far < near - 1e-3 || (far < near + 1e-3 && Math.abs(cross) > Math.abs(aside))) { near = far; aside = cross }
  }
  high /= weights
  const far = Math.sqrt(near)
  return aside < 0 ? high + Math.min(38, far * 0.05) : high * Math.exp(-far / (520 + Math.abs(x) * 0.12)) * smooth(3300, 4100, Math.hypot(x, z))
}

/** Height of the ground at a point. */
export function groundAt(x: number, z: number): number {
  const base = plain(x, z)
  let sum = 0, best = 0, along = 0, away = 1, seed = 0
  for (const ridge of CRESTS) {
    if (x < ridge.x0 || x > ridge.x1 || z < ridge.z0 || z > ridge.z1) continue
    let top = 0
    for (const { ax, az, dx, dz, long2, from, to, before, long } of ridge.legs) {
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / long2)), high = mix(from, to, t) - base
      if (high <= 0) continue
      const off = Math.hypot(x - ax - dx * t, z - az - dz * t) / skirt(high)
      if (off >= 1) continue
      const rise = high * (1 - off) ** 1.42
      if (rise > top) {
        top = rise
        if (rise > best) { best = rise; along = before + t * long; away = off; seed = ridge.seed }
      }
    }
    sum += top ** 5
  }
  let y = base
  if (sum > 0) {
    // Where two crests meet they do not pile up. Ravines, square to the crest: from nothing at the top to deepest halfway
    // down; the small ones come slanting from both sides into the big ones.
    const rise = best * (1.1 - 0.1 * Math.exp(1 - sum / best ** 5)), at = along / 430 + (rough(x / 520, z / 520, 31) - 0.5) * 0.9 + seed * 0.37, big = fold(at)
    const lean = at - Math.floor(at) < 0.5 ? 1 : -1, small = fold(at * 2.9 + lean * away * 2.6 + (rough(x / 190, z / 190, 5) - 0.5) * 0.7)
    const cut = Math.min(96, rise * 0.4) * smooth(0, 0.3, away) * smooth(1, 0.45, away) * (0.55 + 0.9 * cell(Math.floor(at + 0.5), seed, 4))
    y += rise + (big ** 0.75 - 0.6) * cut + (small ** 0.8 - 0.5) * cut * 0.42 * smooth(0.1, 0.45, big)
    y += (rough(x / 130, z / 130, 7) - 0.5) * Math.min(38, rise * 0.2) + (rough(x / 52, z / 52, 9) - 0.5) * Math.min(15, rise * 0.08)
    // The comb it is named after: bare crags along the top.
    const comb = smooth(1500, 500, Math.hypot(x - 3900, z - 4250)) * smooth(0.16, 0.02, away)
    if (comb > 0) y += comb * 66 * Math.max(0, rough(x / 74, z / 74, 3) - 0.42)
  }
  const far = Math.hypot(x - TERRACE.x, z - TERRACE.z), { reach } = TERRACE
  if (far > reach * 2.6) return Math.max(0, y)
  // A shelf held by a wall, and under the wall the slope as it was.
  return far < reach ? TERRACE.y : mix(TERRACE.y - 8, y, smooth(reach, reach * 2.6, far))
}
