/**
 * The lights that come down on Murcia: the river they arrive in, from the moon to the tower, and the place each one
 * has in the town, which is a real one, read off the plates.
 */
import { ENTRY, poseAt } from './flight'
import { SHAPES, type Shape } from './plates'

/**
 * The river, by its middle: metres from the tower, turns of the angle round it (0 is where the eye is, and it grows
 * towards the left of the picture), metres over the streets and how wide it is. It leaves the moon, comes down behind
 * the town, swings round by the right, passes in front of the tower, winds up it and
 * goes in by its lantern; an upright screen sees half as
 * much to the sides, and there it keeps close. The first height is the moon's own, and the next two follow from it.
 */
type Bend = readonly [away: number, turn: number, high: number, wide: number]
export const RIVERS: Record<Shape, readonly Bend[]> = {
  wide: [
    [3300, -2.93, 0, 9], [1600, -2.88, 0, 40], [820, -2.7, 0, 34], [460, -2.32, 158, 25], [310, -1.8, 112, 19], [245, -1.1, 82, 16], [212, -0.2, 62, 14],
    [178, 0.9, 50, 12.5], [143, 2.1, 47, 10.5], [108, 3.45, 49, 8.5], [78, 5.0, 57, 6.6], [48, 6.8, 71, 4.6], [5, 8.8, 86, 1.6],
  ],
  tall: [
    [3300, -2.93, 0, 9], [1500, -2.94, 0, 30], [760, -2.94, 0, 25], [410, -2.86, 142, 18], [240, -2.58, 106, 14], [156, -1.98, 80, 11.5], [118, -1.12, 62, 10],
    [102, -0.1, 50, 9], [92, 1.1, 47, 8], [79, 2.6, 49, 7], [63, 4.3, 57, 5.6], [40, 6.1, 71, 4.2], [5, 8.0, 86, 1.6],
  ],
}
export const BENDS = RIVERS.wide.length

/** The river as the shader takes it: the logarithm of how far, the angle in the world, the height, the width. */
export function riverKeys(shape: Shape): Float32Array {
  const { lookAt, fov, moon } = SHAPES[shape], { eye, up, back } = poseAt(ENTRY, lookAt), faces = Math.atan2(eye[2], eye[0]), out = Math.hypot(eye[0], eye[2])
  const over = (1 - moon * 2) * Math.tan((fov * Math.PI) / 360), climb = (up[1] * over - back[1]) / Math.hypot(up[0] * over - back[0], up[2] * over - back[2])
  const falls = [1, 0.72, 0.4]
  return new Float32Array(RIVERS[shape].flatMap(([away, turn, high, wide], i) => [Math.log(away), faces + turn, i < 3 ? eye[1] + climb * (away + out) * falls[i]! : high, wide]))
}

/** Numbers a light carries: where it lands (x, y, z), its step in the order, its colour and a chance of its own. */
export const FIELDS = 8

export interface Reading { lit: Uint8ClampedArray; dark: Uint8ClampedArray; /** Order above, distance below. */ map: Uint8ClampedArray; width: number; height: number }

/** Same lights every time: nothing on this screen is left to chance. */
export function chances(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Where each of `many` lights lands: more of them the more light there is of the town's own, so that they draw its streets. */
export function landings(shape: Shape, { lit, dark, map, width, height }: Reading, many: number): Float32Array {
  const { aspect, fov, lookAt } = SHAPES[shape], { eye, right, up, back } = poseAt(ENTRY, lookAt)
  const tall = Math.tan((fov * Math.PI) / 360), points = width * height
  const sum = new Float64Array(points)
  let total = 0
  for (let i = 0; i < points; i += 1) {
    // The sky has the moon already.
    const sky = map[(points + i) * 4]! > 250
    const own = sky ? 0 : lit[i * 4]! + lit[i * 4 + 1]! * 0.8 - dark[i * 4]! - dark[i * 4 + 1]! * 0.8 - 46
    total += own > 0 ? Math.min(own, 170) ** 0.9 : 0
    sum[i] = total
  }
  const out = new Float32Array(many * FIELDS), chance = chances(7)
  if (!total) return out
  for (let k = 0, i = 0; k < many; k += 1) {
    const goal = ((k + chance()) / many) * total
    while (i < points - 1 && sum[i]! < goal) i += 1
    const x = ((i % width) + chance()) / width, y = (Math.floor(i / width) + chance()) / height
    const v = map[(points + i) * 4]! / 255, far = 60 * 100 ** v
    const across = (x * 2 - 1) * tall * aspect, over = (1 - y * 2) * tall, long = Math.hypot(across, over, 1)
    // Dealt out, not in rows: a slow graphics card draws the first of them only.
    const at = ((k * 7919) % many) * FIELDS, r = lit[i * 4]!, g = lit[i * 4 + 1]!, b = lit[i * 4 + 2]!, most = Math.max(r, g, b, 1)
    for (let n = 0; n < 3; n += 1) out[at + n] = eye[n]! + ((right[n]! * across + up[n]! * over - back[n]!) / long) * far
    // Neighbours do not all set out at once.
    out[at + 3] = Math.min(1, Math.max(0, map[i * 4]! / 255 + (chance() - 0.5) * 0.08))
    // Its lamp's colour, and warm whatever it is.
    out[at + 4] = 0.55 + 0.45 * (r / most)
    out[at + 5] = 0.42 + 0.4 * (g / most)
    out[at + 6] = 0.2 + 0.4 * (b / most) ** 2
    out[at + 7] = chance()
  }
  return out
}
