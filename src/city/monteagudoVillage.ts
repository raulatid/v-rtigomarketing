/**
 * The village at the foot of Monteagudo, along the streets it really has: low houses wall against wall that climb the skirt
 * of the rock from the south and the east, their lamps, and the ochre hermitage of San Cayetano with its dome.
 */
import { BRICK, CONCRETE, HOUSE, LAMP, TREE, groundAt, mix, reach, type Flood, type Model, type Vec } from './monteagudoModel'
import { seeded } from './shape'

/** Metres east and south of the Christ. */
const STREETS: readonly (readonly (readonly [number, number])[])[] = [
  [[-124, 140], [-60, 143], [-11, 145], [45, 131], [130, 98], [205, 46]],
  [[-171, 8], [-143, 46], [-105, 74], [-68, 112]],
  [[-42, 95], [-2, 99], [14, 131]],
  [[26, 112], [83, 65], [116, 27]],
  [[-214, 34], [-200, 55], [-129, 140]],
  [[156, -80], [149, -1]],
  [[206, -76], [215, -48], [210, 46]],
  [[-115, 164], [-11, 178], [73, 159], [158, 103]],
  [[-226, 124], [-200, 159], [-158, 212]],
]
const CHURCH = { x: -10.6, z: 121 }

/** Goes along a street and stops where it is told, with what lies ahead. */
function walk(street: readonly (readonly [number, number])[], visit: (x: number, z: number, east: number, south: number) => number): void {
  let left = visit(...street[0]!, 1, 0)
  for (let k = 1; k < street.length; k += 1) {
    const [ax, az] = street[k - 1]!, [bx, bz] = street[k]!, long = Math.hypot(bx - ax, bz - az), east = (bx - ax) / long, south = (bz - az) / long
    let at = left
    while (at < long) at += visit(ax + east * at, az + south * at, east, south)
    left = at - long
  }
}

/** One every so often, now on one side and now on the other; some burn more than others, and some do not. */
export function streetLamps(): Flood[] {
  const lamps: Flood[] = [], random = seeded(1951)
  for (const street of STREETS) {
    let side = 1
    walk(street, (x, z, east, south) => {
      side = -side
      const px = x - south * side * 3, pz = z + east * side * 3
      if (random() > 0.16) lamps.push({ at: [px, groundAt(px, pz) + 7.4, pz], far: 5.5, power: 0.8 + 4.2 * random() ** 2.2 })
      return 24 + random() * 14
    })
  }
  // What lights the front of the hermitage.
  lamps.push({ at: [CHURCH.x - 5, groundAt(CHURCH.x, CHURCH.z + 14) + 2, CHURCH.z + 17], far: 10, power: 4 })
  return lamps
}

/** On a rectangle turned to face its street. A roof of two slopes if it has `rise`; if not, a terrace. */
function house(m: Model, x: number, z: number, wide: number, deep: number, east: number, south: number, floor: number, high: number, rise: number, tone: number, whole: boolean): void {
  const at = (u: number, v: number, y: number): Vec => [x + (u * wide * east - v * deep * south) / 2, floor + y, z + (u * wide * south + v * deep * east) / 2]
  for (const [u0, v0, u1, v1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const) {
    // The wall it turns away from the city is one nobody will ever see, but from up there.
    if (!whole && (v0 + v1) * (0.55 * south + 0.82 * east) + (u0 + u1) * (0.82 * south - 0.55 * east) < -0.6) continue
    const gable = rise > 0 && u0 === u1
    m.face4(gable ? [at(u0, v0, -3), at(u1, v1, -3), at(u1, v1, high), at(u0, 0, high + rise), at(u0, v0, high)] : [at(u0, v0, -3), at(u1, v1, -3), at(u1, v1, high), at(u0, v0, high)], HOUSE, 1, tone)
  }
  if (rise > 0) for (const v of [1, -1]) m.face4([at(-v, v * 1.06, high - 0.1), at(v, v * 1.06, high - 0.1), at(v, 0, high + rise), at(-v, 0, high + rise)], HOUSE, 1, tone)
  else m.face4([at(-1, 1, high), at(1, 1, high), at(1, -1, high), at(-1, -1, high)], HOUSE, 1, tone)
}

/** An ochre box with white corners, one door as high as a house, and behind it eight sides under a dome of tiles. */
function church(m: Model, whole: boolean): void {
  const { x, z } = CHURCH, floor = groundAt(x, z + 6) - 0.5, ochre = 0.7
  house(m, x, z, 14, 9.5, 0, 1, floor, 8.6, 1.9, ochre, whole)
  house(m, x, z - 2, 13, 7, 1, 0, floor, 6.4, 0, ochre, whole)
  for (const s of [-1, 1]) m.block({ x: x + s * 4.75, z: z + 7, wide: 0.9, deep: 0.7, from: floor - 2, to: floor + 8.9, kind: CONCRETE })
  m.face4([[x - 1.9, floor, z + 7.1], [x + 1.9, floor, z + 7.1], [x + 1.9, floor + 5.2, z + 7.1], [x, floor + 6.4, z + 7.1], [x - 1.9, floor + 5.2, z + 7.1]], BRICK, 0.35)
  const ring = (i: number): number => (i / 8) * Math.PI * 2 + Math.PI / 8
  m.cloth(8, 1, (i, j) => [x + Math.sin(ring(i)) * 4.3, floor + mix(11.2, 7, j), z - 4 + Math.cos(ring(i)) * 4.3], { kind: HOUSE, wrap: true, flip: true, thin: ochre })
  m.cloth(16, 4, (i, j) => { const a = (i / 16) * Math.PI * 2, t = (j / 4) * Math.PI * 0.5; return [x + Math.sin(a) * Math.sin(t) * 4.6, floor + 11.1 + Math.cos(t) * 2.9, z - 4 + Math.cos(a) * Math.sin(t) * 4.6] }, { kind: BRICK, wrap: true, flip: true })
}

/** `whole`: with the walls that only he sees, for whoever goes up to him (`venues/christGround.ts`). */
export function village(m: Model, lamps: readonly Flood[], whole = false): void {
  const random = seeded(1243), taken: [number, number, number][] = [[CHURCH.x, CHURCH.z, 10], [CHURCH.x - 9, CHURCH.z + 18, 9], [CHURCH.x - 20, CHURCH.z + 34, 9]] // and the square before its door
  for (const street of STREETS) for (const side of [-1, 1]) {
    // Wall against wall, till there is a gap.
    let tall = 1
    walk(street, (sx, sz, east, south) => {
      const wide = 5.6 + random() * 5.4, deep = 8 + random() * 3, off = side * (3.8 + deep / 2), mid = wide / 2
      const x = sx + east * mid - south * off, z = sz + south * mid + east * off, far = Math.hypot(x, z)
      if (random() < 0.16) {
        // A yard, with something growing over its wall.
        const tall = 2.4 + random() * 2.8
        m.gem([x, groundAt(x, z) + tall * 0.5, z], tall * 0.75, tall * 1.5, TREE)
        return wide * 0.8
      }
      if (reach((Math.atan2(x, -z) * 180) / Math.PI, 8.4) > far) return wide // the rock is too steep there
      if (taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + Math.min(wide, deep) * 0.46)) return wide
      taken.push([x, z, Math.min(wide, deep) * 0.46])
      tall = random() < 0.45 ? tall : [1, 1, 1, 2, 2, 2, 3][Math.floor(random() * 7)]!
      house(m, x, z, wide, deep, east, south, groundAt(x, z), tall * 3 + 0.5 + random() * 0.6, random() < 0.62 ? 1.1 + random() * 0.6 : 0, 0.02 + random() * 0.96, whole)
      return wide + (random() < 0.2 ? 2.5 : 0)
    })
  }
  church(m, whole)
  for (const { at, power } of lamps.slice(0, -1)) m.gem(at, 0.4, 0.4, LAMP, 0.5 + power * 0.4)
}
