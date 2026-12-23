/**
 * The people of Murcia, dressed for December. Bodies are skins drawn over
 * rings, all on one skeleton of 1.75 m and seven and a half heads; what sets
 * them apart is what they wear. Three takes of each, by how far they are.
 */
import * as THREE from 'three'
import { JOINTS, STUFF, WEARS } from './peopleShader'

export const KINDS = ['man', 'longCoat', 'jacket', 'puffer', 'elder', 'child'] as const
export type Kind = (typeof KINDS)[number]
type Level = 0 | 1 | 2
type Stuff = keyof typeof STUFF
type Wear = keyof typeof WEARS

// --- Skins over rings --------------------------------------------------------------------------

/** Centre, half width, reach to the front and to the back, how square, and the ring's tilt sideways and forwards. */
type Ring = readonly [x: number, y: number, z: number, side: number, front: number, back: number, square?: number, roll?: number, pitch?: number]
/** Limb and its two weights. */
type Rig = readonly [number, number, number]
type P3 = readonly [number, number, number]
interface Skin {
  stuff: Stuff
  /** Worn only by some; `!` for those who go without. */
  only?: Wear | `!${Wear}`
  rig: Rig | ((p: P3, t: number) => Rig)
  shade?: (p: P3, angle: number, t: number) => number
  /** Times the ring's reach: folds and lumps. */
  fold?: (angle: number, y: number) => number
  detail?: (p: P3) => P3
}

const clamp = (v: number, low = 0, high = 1): number => Math.min(high, Math.max(low, v))
const ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const bell = (v: number, wide: number): number => Math.exp(-((v / wide) ** 2))

type Rows = readonly (readonly (number | undefined)[])[]
/** Every point of a ring asks for the same one. */
const asked: { keys: Rows | null; t: number; row: number[] } = { keys: null, t: 0, row: [] }
/** Catmull-Rom over rows of numbers. */
function between(keys: Rows, t: number): number[] {
  if (asked.keys !== keys || asked.t !== t) Object.assign(asked, { keys, t, row: blend(keys, t) })
  return asked.row
}
function blend(keys: Rows, t: number): number[] {
  const k = clamp(t) * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(k)), f = k - i
  const row = (n: number): readonly (number | undefined)[] => keys[Math.min(keys.length - 1, Math.max(0, n))]!
  const a = row(i - 1), b = row(i), c = row(i + 1), d = row(i + 2)
  return Array.from({ length: 9 }, (_, n) => {
    const rest = n === 6 ? 2 : 0
    const p0 = a[n] ?? rest, p1 = b[n] ?? rest, p2 = c[n] ?? rest, p3 = d[n] ?? rest
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))
  })
}
function onRing(ring: readonly number[], angle: number, fold = 1): P3 {
  const [x, y, z, side, front, back, square, roll, pitch] = ring as [number, number, number, number, number, number, number, number, number]
  const s = Math.sin(angle), c = Math.cos(angle)
  const r = fold * (Math.abs(s) ** square + Math.abs(c) ** square) ** (-1 / square)
  const u = side * s * r, v = (c > 0 ? front : back) * c * r
  return [x + u * Math.cos(roll), y + u * Math.sin(roll) + v * Math.sin(pitch), z + v * Math.cos(pitch)]
}

class Sculptor {
  private position: number[] = []
  private detail: number[] = []
  private rig: number[] = []
  private index: number[] = []

  /** A net of `rows` by `cols`, closed on itself sideways or not. */
  net(rows: number, cols: number, closed: boolean, at: (row: number, col: number) => P3, skin: Skin): void {
    const first = this.position.length / 3, wide = closed ? cols : cols + 1
    const only = skin.only ? (skin.only.startsWith('!') ? 16 + WEARS[skin.only.slice(1) as Wear] : WEARS[skin.only as Wear]) : 0
    for (let i = 0; i <= rows; i += 1) {
      for (let j = 0; j < wide; j += 1) {
        const p = at(i / rows, j / cols), t = i / rows, angle = (j / cols - 0.5) * Math.PI * 2
        this.position.push(...p)
        this.detail.push(...(skin.detail ? skin.detail(p) : p), skin.shade ? skin.shade(p, angle, t) : 1)
        this.rig.push(...(typeof skin.rig === 'function' ? skin.rig(p, t) : skin.rig), STUFF[skin.stuff] + only * 16)
      }
    }
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        const a = first + i * wide + j, b = first + i * wide + ((j + 1) % wide), c = a + wide, d = b + wide
        this.index.push(a, c, b, b, c, d)
      }
    }
  }
  /** Down (or along) a list of rings. */
  sweep(rings: readonly Ring[], rows: number, cols: number, skin: Skin): void {
    this.net(rows, cols, true, (t, u) => {
      const ring = between(rings, t), angle = (u - 0.5) * Math.PI * 2
      return onRing(ring, angle, skin.fold?.(angle, ring[1]!) ?? 1)
    }, skin)
  }
  /** A round-edged slab: bags. */
  slab(level: Level, at: P3, size: P3, skin: Skin, soft = 5): void {
    const [x, y, z] = at, [w, h, d] = size
    this.sweep([[x, y + h / 2, z, w * 0.36, d * 0.3, d * 0.3, 3], [x, y + h * 0.47, z, w * 0.47, d * 0.44, d * 0.44, soft], [x, y, z, w / 2, d / 2, d / 2, soft], [x, y - h * 0.46, z, w * 0.49, d * 0.47, d * 0.47, soft], [x, y - h / 2, z, w * 0.4, d * 0.34, d * 0.34, 3], [x, y - h / 2, z, 0.001, 0.001, 0.001]], level === 0 ? 5 : 3, level === 0 ? 10 : 6, skin)
  }
  /** A band through points, `wide` across, lying along `flat`. */
  band(points: readonly P3[], flat: P3, wide: number, skin: Skin): void {
    this.net(points.length - 1, 1, false, (t, u) => {
      const p = points[Math.round(t * (points.length - 1))]!, o = (u - 0.5) * wide
      return [p[0] + flat[0] * o, p[1] + flat[1] * o, p[2] + flat[2] * o]
    }, skin)
  }

  finish(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('aDetail', new THREE.Float32BufferAttribute(this.detail, 4))
    geometry.setAttribute('aRig', new THREE.Float32BufferAttribute(this.rig, 4))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    return geometry
  }
}

// --- Heads ------------------------------------------------------------------------------------------

/** From chin to crown, in metres: every measure of the head is in heads. */
const HEAD = 0.233
/** Height, half width, front, back, how square. The jaw rises from the chin to the ear by itself. */
const SKULL: readonly (readonly number[])[] = [
  [1.0, 0.004, 0.004, 0.004, 2], [0.975, 0.13, 0.15, 0.17, 2], [0.92, 0.222, 0.25, 0.285, 2], [0.84, 0.286, 0.326, 0.375, 2.05],
  [0.74, 0.322, 0.374, 0.425, 2.1], [0.64, 0.334, 0.398, 0.44, 2.1], [0.56, 0.328, 0.398, 0.436, 2.05], [0.48, 0.314, 0.386, 0.415, 2],
  [0.4, 0.3, 0.384, 0.38, 1.95], [0.32, 0.284, 0.384, 0.335, 1.9], [0.24, 0.264, 0.386, 0.3, 1.86], [0.16, 0.236, 0.386, 0.28, 1.84],
  [0.09, 0.2, 0.38, 0.27, 1.86], [0.03, 0.156, 0.352, 0.262, 1.95], [-0.015, 0.15, 0.25, 0.262, 2], [-0.07, 0.205, 0.165, 0.275, 2], [-0.22, 0.22, 0.15, 0.285, 2], [-0.4, 0.24, 0.15, 0.3, 2],
]
function skull(y: number): number[] {
  let i = 0
  while (i < SKULL.length - 2 && SKULL[i + 1]![0]! > y) i += 1
  const a = SKULL[i]!, b = SKULL[i + 1]!, t = clamp((a[0]! - y) / (a[0]! - b[0]!))
  return a.map((v, n) => mix(v, b[n]!, t))
}
/** A point of the head, `out` heads off the skin. */
function onHead(y: number, angle: number, woman: boolean, out = 0, relief = true): P3 {
  const [, side, front, back, square] = skull(y) as [number, number, number, number, number]
  const s = Math.sin(angle), c = Math.cos(angle), r = (Math.abs(s) ** square + Math.abs(c) ** square) ** (-1 / square)
  const slim = woman ? 1 - 0.07 * ease(0.45, 0.1, y) - 0.05 * ease(0.02, -0.1, y) : 1
  let x = side * s * r * slim, z = (c > 0 ? front : back) * c * r * (woman && c > 0 && y < 0.2 ? 0.98 : 1), up = y
  // The jaw climbs towards the ear.
  up += 0.26 * ease(0.1, 0.75, 0.5 - 0.5 * c) * ease(0.42, 0.04, y) * ease(-0.36, -0.1, y)
  if (relief && c > 0) {
    const a = Math.abs(x), f = woman ? 0.7 : 1
    const ridge = y > 0.3 ? 0.112 * clamp((0.545 - y) / 0.245) ** 1.15 : 0.112 * clamp((y - 0.235) / 0.065)
    z += ridge * f * bell(x, mix(0.034, 0.058, clamp((0.54 - y) / 0.24)))
    z += (woman ? 0.004 : 0.014) * bell(y - 0.6, 0.035) * bell(a - 0.1, 0.12)
    z -= 0.05 * bell(a - 0.13, 0.075) * bell(y - 0.515, 0.055)
    z += 0.024 * bell(a - 0.137, 0.045) * bell(y - 0.503, 0.03)
    z += 0.016 * bell(a - 0.2, 0.08) * bell(y - 0.39, 0.07)
    z += 0.022 * bell(a, 0.1) * (bell(y - 0.228, 0.02) + 0.9 * bell(y - 0.178, 0.02)) + 0.018 * bell(a, 0.09) * bell(y - 0.06, 0.05)
    x -= Math.sign(x) * 0.012 * bell(y - 0.27, 0.1) * bell(a - 0.23, 0.07)
  }
  const top = ease(0.76, 1, y), l = Math.hypot(s, c)
  x += (s / l) * out * (1 - top * 0.8)
  z += (c / l) * out * (1 - top * 0.8)
  return [x, up + out * top, z]
}
/** More columns where the face is. */
const facing = (u: number, k = 0.52): number => { const a = (u - 0.5) * Math.PI * 2; return a - k * Math.sin(a) }

const along = (points: readonly (readonly [number, number])[], v: number): number => {
  for (let i = 1; i < points.length; i += 1) {
    const [x1, y1] = points[i]!, [x0, y0] = points[i - 1]!
    if (v <= x1) return mix(y0, y1, ease(x0, x1, v))
  }
  return points[points.length - 1]![1]
}
const HAIRLINE = [[0, 0.85], [0.5, 0.84], [0.8, 0.76], [1.1, 0.68], [1.32, 0.46], [1.5, 0.4], [1.72, 0.5], [2.05, 0.3], [2.5, 0.1], [Math.PI, 0.07]] as const
/** Height, half width, front, back, and the half angle left open for the face. */
const LONG: readonly (readonly number[])[] = [
  [1.055, 0.004, 0.004, 0.004, 0], [1.03, 0.16, 0.17, 0.2, 0], [0.96, 0.265, 0.295, 0.34, 0], [0.86, 0.342, 0.372, 0.44, 0.1], [0.74, 0.374, 0.405, 0.49, 0.78],
  [0.6, 0.388, 0.41, 0.5, 1.08], [0.44, 0.396, 0.4, 0.49, 1.2], [0.28, 0.4, 0.385, 0.47, 1.2], [0.1, 0.405, 0.365, 0.47, 1.08], [-0.08, 0.42, 0.35, 0.51, 0.95],
  [-0.26, 0.43, 0.36, 0.585, 0.85], [-0.42, 0.4, 0.4, 0.63, 0.85], [-0.58, 0.32, 0.42, 0.64, 0.95],
]
const HOOD: readonly (readonly number[])[] = [
  [1.13, 0.004, 0.004, 0.004, 0], [1.1, 0.2, 0.22, 0.3, 0], [1.0, 0.34, 0.4, 0.48, 0], [0.86, 0.42, 0.47, 0.57, 0.42], [0.7, 0.45, 0.49, 0.6, 0.82],
  [0.5, 0.46, 0.49, 0.6, 0.92], [0.3, 0.45, 0.48, 0.58, 0.9], [0.1, 0.42, 0.46, 0.55, 0.78], [-0.08, 0.42, 0.44, 0.54, 0.5], [-0.24, 0.46, 0.42, 0.56, 0],
]

interface Face { woman: boolean; hair: 'short' | 'long' | 'perm'; other?: 'tail' | 'hood'; size?: number }

function head(s: Sculptor, level: Level, { woman, hair, other, size = 1 }: Face): void {
  const h = HEAD * size * 1.045
  const place = ([x, y, z]: P3): P3 => [x * h, 1.522 + y * h, 0.014 + z * h]
  const local = ([x, y, z]: P3): P3 => [x / h, (y - 1.522) / h, (z - 0.014) / h]
  const held = (p: P3): Rig => [4, ease(1.44, 1.535, p[1]), 0]
  const rows = [
    [1, 0.84, 0.69, 0.61, 0.56, 0.52, 0.485, 0.43, 0.36, 0.305, 0.262, 0.23, 0.203, 0.175, 0.12, 0.06, 0.02, -0.02, -0.07, -0.4],
    [1, 0.75, 0.53, 0.31, 0.2, 0.03, -0.07, -0.4], [1, 0.65, 0.3, 0.02, -0.4],
  ][level]!
  s.net(rows.length - 1, [20, 9, 5][level]!, true, (t, u) => place(onHead(rows[Math.round(t * (rows.length - 1))]!, facing(u), woman)), {
    stuff: 'skin', rig: held, detail: local,
    shade: (p) => { const q = local(p); return q[1] < 0.02 ? 0.55 : 1 - 0.25 * ease(0.2, -0.1, q[2]) },
  })
  if (level === 0) {
    for (const side of [-1, 1] as const) {
      s.net(3, 6, true, (t, u) => {
        const a = u * Math.PI * 2, r = Math.sin(Math.max(0.02, t) * Math.PI) ** 0.7, k = 1 - t
        const y = 0.455 + Math.cos(a) * 0.115 * r, z = -0.045 + Math.sin(a) * 0.062 * r - Math.cos(a) * 0.02 * r
        return place([side * (0.292 + (1 - k) * 0.055 + 0.03 * Math.max(0, -Math.sin(a)) * r), y, z])
      }, { stuff: 'skin', rig: [4, 1, 0], detail: ([x, y, z]) => { const q = local([x, y, z]); return [q[0], q[1], Math.min(-0.01, q[2])] }, shade: (_, __, t) => 0.62 + 0.38 * Math.abs(t - 0.5) * 2 })
    }
  }

  const shell = (table: readonly (readonly number[])[], tall: number, wide: number, skin: Omit<Skin, 'rig'>, deep = 0.7): void => {
    s.net(tall, wide, true, (t, u) => {
      const [y, side, front, back, open] = between(table, t).slice(0, 5) as [number, number, number, number, number]
      const angle = (u - 0.5) * Math.PI * 2, x = Math.sin(angle), z = Math.cos(angle)
      const shut = open < 0.02 ? 1 : ease(open - 0.16, open + 0.12, Math.abs(angle))
      const r = mix(y > 0 ? deep : 0.35, 1, shut) * (1 + 0.018 * Math.sin(angle * 9) * ease(0.6, -0.3, y))
      return place([side * x * r, y, (z > 0 ? front : back) * z * r])
    }, { ...skin, rig: (p) => [4, 0.4 + 0.6 * ease(1.42, 1.56, p[1]), 0], detail: skin.stuff === 'hair' ? local : (p) => p, shade: (p) => 0.62 + 0.38 * ease(-0.5, 0.75, local(p)[1]) })
  }
  /** Close to the skull; its last ring is the hairline itself, tucked under the skin. */
  const cap = (thick: number, crown: number, only: Skin['only'], lumps = 0): void => {
    s.net([9, 4, 3][level]!, [17, 8, 5][level]!, true, (t, u) => {
      const angle = facing(u, 0.2), a = Math.abs(angle), y = 1 - t ** 1.25 * (1.03 - along(HAIRLINE, a))
      const full = mix(thick, crown, ease(0.7, 0.98, y)) + 0.02 * ease(0.9, 0.2, a) * ease(0.8, 0.95, y)
      return place(onHead(y, angle, woman, mix(-0.02, full, ease(1, 0.8, t)) * (1 + lumps * Math.sin(angle * 8 + y * 11) * Math.sin(y * 25 - angle)), false))
    }, { stuff: 'hair', ...(only ? { only } : {}), rig: [4, 1, 0], detail: local, shade: (p) => 0.7 + 0.3 * ease(0.1, 0.8, local(p)[1]) })
  }

  if (hair === 'long') shell(LONG, [12, 5, 3][level]!, [18, 8, 5][level]!, { stuff: 'hair', ...(other && level < 2 ? { only: '!other' } : {}) })
  else if (hair === 'perm') cap(0.1, 0.1, undefined, 0.2)
  else cap(0.028, 0.06, undefined)
  if (other === 'tail' && level < 2) {
    cap(0.028, 0.03, 'other')
    const tail: Ring[] = [[0, 0.8, -0.4, 0.05, 0.05, 0.05], [0, 0.79, -0.53, 0.085, 0.07, 0.07], [0, 0.66, -0.62, 0.11, 0.08, 0.08], [0, 0.42, -0.62, 0.11, 0.08, 0.085], [0, 0.16, -0.59, 0.08, 0.06, 0.06], [0, -0.06, -0.57, 0.015, 0.015, 0.015]]
    s.net([5, 3, 2][level]!, [7, 4, 4][level]!, true, (t, u) => place(onRing(between(tail, t), (u - 0.5) * Math.PI * 2)), { stuff: 'hair', only: 'other', rig: [4, 1, 0], detail: local })
  }
  if (other === 'hood') shell(HOOD, [10, 5, 3][level]!, [16, 8, 5][level]!, { stuff: 'quilt', only: 'other' }, 0.6)

  // A knitted hat, turned up at the brim.
  const off = hair === 'perm' ? 0.03 : 0
  const knit: readonly (readonly number[])[] = [
    [0.6, 0.348, 0.41, 0.46], [0.585, 0.4, 0.462, 0.515], [0.66, 0.412, 0.472, 0.528], [0.76, 0.4, 0.45, 0.515], [0.775, 0.376, 0.42, 0.49],
    [0.9, 0.35, 0.385, 0.455], [1.03, 0.27, 0.29, 0.355], [1.12, 0.14, 0.15, 0.2], [1.145, 0.004, 0.004, 0.004],
  ]
  s.net([8, 4, 2][level]!, [15, 8, 5][level]!, true, (t, u) => {
    const [y, side, front, back] = between(knit, t) as [number, number, number, number], a = (u - 0.5) * Math.PI * 2
    return place([Math.sin(a) * (side + off), y - 0.05 * Math.cos(a) * ease(1, 0.6, y) * -1 - 0.03, Math.cos(a) * ((Math.cos(a) > 0 ? front : back) + off)])
  }, { stuff: 'hat', only: 'hat', rig: [4, 1, 0], detail: local, shade: (p) => 0.75 + 0.25 * ease(0.62, 0.8, local(p)[1]) })
}

// --- Bodies -------------------------------------------------------------------------------------------

interface Outfit {
  torso: readonly Ring[]
  coat: 'wool' | 'quilt' | 'jacket'
  legs: 'cloth' | 'denim'
  boots: boolean
  slim: boolean
  /** How far the arms hang from the body, and how thick the sleeves are. */
  sleeve: readonly [out: number, thick: number]
  face: Face
}

// Hem first, then up to the neck.
const TORSO: Record<Kind, readonly Ring[]> = {
  man: [[0, 0.74, -0.005, 0.18, 0.12, 0.12], [0, 0.65, -0.005, 0.222, 0.152, 0.15, 2.2], [0, 0.655, -0.005, 0.227, 0.157, 0.155, 2.2], [0, 0.8, -0.005, 0.215, 0.15, 0.148, 2.2], [0, 0.95, -0.005, 0.202, 0.143, 0.145, 2.25], [0, 1.08, -0.005, 0.18, 0.132, 0.122, 2.25], [0, 1.2, -0.008, 0.184, 0.136, 0.12, 2.3], [0, 1.31, -0.01, 0.19, 0.133, 0.126, 2.35], [0, 1.39, -0.012, 0.184, 0.11, 0.125, 2.3], [0, 1.44, -0.014, 0.14, 0.088, 0.108, 2.1], [0, 1.48, -0.012, 0.088, 0.075, 0.09], [0, 1.5, -0.01, 0.066, 0.06, 0.07]],
  longCoat: [[0, 0.5, -0.01, 0.17, 0.12, 0.13], [0, 0.375, -0.01, 0.222, 0.163, 0.178, 2.1], [0, 0.38, -0.01, 0.227, 0.168, 0.183, 2.1], [0, 0.55, -0.01, 0.212, 0.154, 0.168, 2.1], [0, 0.73, -0.01, 0.198, 0.143, 0.156, 2.1], [0, 0.89, -0.01, 0.186, 0.136, 0.15, 2.1], [0, 1.0, -0.006, 0.166, 0.122, 0.124, 2.15], [0, 1.09, -0.004, 0.15, 0.113, 0.104, 2.2], [0, 1.19, -0.004, 0.158, 0.122, 0.106, 2.25], [0, 1.275, -0.006, 0.168, 0.133, 0.11, 2.25], [0, 1.36, -0.01, 0.17, 0.106, 0.112, 2.25], [0, 1.42, -0.014, 0.142, 0.08, 0.1, 2.1], [0, 1.465, -0.014, 0.088, 0.066, 0.082], [0, 1.49, -0.012, 0.058, 0.054, 0.066]],
  jacket: [[0, 0.93, -0.005, 0.12, 0.09, 0.1], [0, 0.855, -0.008, 0.172, 0.128, 0.148, 2.1], [0, 0.862, -0.008, 0.18, 0.134, 0.154, 2.1], [0, 0.93, -0.008, 0.18, 0.133, 0.15, 2.1], [0, 1.02, -0.006, 0.164, 0.122, 0.124, 2.15], [0, 1.1, -0.004, 0.155, 0.116, 0.108, 2.2], [0, 1.19, -0.004, 0.162, 0.124, 0.108, 2.25], [0, 1.275, -0.006, 0.171, 0.134, 0.112, 2.25], [0, 1.36, -0.01, 0.172, 0.108, 0.114, 2.25], [0, 1.42, -0.014, 0.144, 0.082, 0.102, 2.1], [0, 1.465, -0.014, 0.09, 0.07, 0.084], [0, 1.495, -0.012, 0.06, 0.056, 0.068]],
  puffer: [[0, 0.92, -0.005, 0.14, 0.1, 0.11], [0, 0.835, -0.005, 0.186, 0.132, 0.14, 2.2], [0, 0.842, -0.005, 0.2, 0.146, 0.155, 2.2], [0, 0.91, -0.005, 0.204, 0.156, 0.162, 2.2], [0, 1.02, -0.005, 0.203, 0.158, 0.154, 2.25], [0, 1.13, -0.005, 0.202, 0.16, 0.148, 2.3], [0, 1.24, -0.008, 0.203, 0.16, 0.148, 2.3], [0, 1.33, -0.01, 0.196, 0.146, 0.146, 2.3], [0, 1.4, -0.012, 0.176, 0.12, 0.136, 2.25], [0, 1.45, -0.012, 0.134, 0.1, 0.116, 2.1], [0, 1.49, -0.006, 0.094, 0.086, 0.09], [0, 1.545, 0.002, 0.082, 0.086, 0.08], [0, 1.55, 0.002, 0.07, 0.074, 0.07]],
  elder: [[0, 0.62, -0.01, 0.17, 0.13, 0.13], [0, 0.505, -0.01, 0.222, 0.172, 0.172, 2.15], [0, 0.51, -0.01, 0.228, 0.178, 0.178, 2.15], [0, 0.68, -0.01, 0.222, 0.172, 0.176, 2.15], [0, 0.86, -0.01, 0.214, 0.166, 0.172, 2.2], [0, 0.99, -0.006, 0.206, 0.164, 0.156, 2.2], [0, 1.09, -0.004, 0.2, 0.16, 0.14, 2.2], [0, 1.18, -0.004, 0.198, 0.163, 0.134, 2.25], [0, 1.27, -0.008, 0.196, 0.156, 0.136, 2.25], [0, 1.35, -0.014, 0.182, 0.122, 0.138, 2.25], [0, 1.415, -0.018, 0.146, 0.088, 0.124, 2.1], [0, 1.465, -0.016, 0.092, 0.07, 0.094], [0, 1.495, -0.012, 0.062, 0.056, 0.072]],
  child: [[0, 0.86, -0.005, 0.14, 0.11, 0.11], [0, 0.755, -0.005, 0.2, 0.152, 0.156, 2.2], [0, 0.762, -0.005, 0.212, 0.164, 0.168, 2.2], [0, 0.88, -0.005, 0.214, 0.168, 0.17, 2.2], [0, 1.0, -0.005, 0.21, 0.168, 0.16, 2.25], [0, 1.12, -0.005, 0.206, 0.164, 0.152, 2.3], [0, 1.24, -0.008, 0.2, 0.156, 0.146, 2.3], [0, 1.34, -0.01, 0.184, 0.136, 0.138, 2.25], [0, 1.41, -0.012, 0.152, 0.112, 0.124, 2.1], [0, 1.47, -0.008, 0.108, 0.1, 0.104], [0, 1.535, 0.0, 0.098, 0.104, 0.094], [0, 1.54, 0.0, 0.086, 0.09, 0.084]],
}
const OUTFITS: Record<Kind, Omit<Outfit, 'torso'>> = {
  man: { coat: 'wool', legs: 'cloth', boots: false, slim: false, sleeve: [-0.006, 1.02], face: { woman: false, hair: 'short' } },
  longCoat: { coat: 'wool', legs: 'cloth', boots: true, slim: true, sleeve: [-0.028, 0.84], face: { woman: true, hair: 'long', other: 'tail' } },
  jacket: { coat: 'jacket', legs: 'denim', boots: true, slim: true, sleeve: [-0.028, 0.82], face: { woman: true, hair: 'long', other: 'tail' } },
  puffer: { coat: 'quilt', legs: 'denim', boots: false, slim: false, sleeve: [-0.006, 1.12], face: { woman: false, hair: 'short', other: 'hood' } },
  elder: { coat: 'wool', legs: 'cloth', boots: false, slim: false, sleeve: [-0.01, 0.98], face: { woman: true, hair: 'perm' } },
  child: { coat: 'quilt', legs: 'denim', boots: false, slim: false, sleeve: [-0.02, 1.06], face: { woman: false, hair: 'short', other: 'hood', size: 1.27 } },
}

/** How far out the coat is at a height, before (or behind) that side. */
function coatAt(rings: readonly Ring[], x: number, y: number, behind = false): number {
  let low = 2 / (rings.length - 1), high = 1
  for (let i = 0; i < 18; i += 1) { const t = (low + high) / 2; if (blend(rings, t)[1]! < y) low = t; else high = t }
  const [, , z, side, front, back, square] = blend(rings, low) as [number, number, number, number, number, number, number]
  const reach = Math.max(0, 1 - Math.min(1, Math.abs(x) / side) ** square) ** (1 / square)
  return behind ? z - back * reach : z + front * reach
}

/** One person, facing +z with both feet on y = 0. */
export function personGeometry(kind: Kind, level: Level): THREE.BufferGeometry {
  const s = new Sculptor(), outfit = OUTFITS[kind], torso = TORSO[kind]
  const { coat, legs, boots, slim, sleeve: [out, thick], face } = outfit
  const n = (a: number, b: number, c: number): number => [a, b, c][level]!
  const hem = torso[1]![1], skirted = hem < 0.8

  head(s, level, face)

  // The coat, with its lining turned in at the hem.
  s.sweep(level === 0 ? torso : torso.slice(1), n(13, 6, 4), n(20, 9, 6), {
    stuff: coat,
    rig: ([, y]) => [0, ease(1.0, 0.7, y), 0],
    fold: (a, y) => 1 + (skirted ? ease(1.0, hem, y) : 0) * (0.045 * Math.sin(a * 5 + 1) + 0.026 * Math.sin(a * 9 + 2)),
    shade: ([x, y], a, t) => t < 0.05 ? 0.12 : 1 - 0.42 * bell(Math.abs(a) - 1.57, 0.5) * ease(0.8, 0.95, y) * ease(1.42, 1.3, y) - (Math.abs(x) < 0.08 && y > 1.47 ? 0.35 : 0),
  })

  for (const side of [-1, 1] as const) {
    // Sleeves: over the shoulder and down.
    const w = 0.052 * thick, x = (v: number): number => side * (v + out)
    const arm: Ring[] = [
      [x(0.09), 1.385, -0.012, w * 0.85, w * 1.05, w * 1.05, 2, side * 1.3], [x(0.146), 1.385, -0.012, w * 1.04, w * 1.2, w * 1.2, 2, side * 1.05], [x(0.183), 1.352, -0.012, w * 1.12, w * 1.26, w * 1.26, 2, side * 0.6],
      [x(0.2), 1.285, -0.013, w * 1.08, w * 1.22, w * 1.22, 2, side * 0.18], [x(0.207), 1.2, -0.016, w * 1.0, w * 1.12, w * 1.12], [x(0.212), 1.13, -0.018, w * 0.97, w * 1.06, w * 1.08], [x(0.218), 1.04, -0.008, w * 0.94, w * 1.0, w * 1.0],
      [x(0.224), 0.95, 0.004, w * 0.86, w * 0.92, w * 0.92], [x(0.227), 0.885, 0.012, w * 0.84, w * 0.9, w * 0.9], [x(0.227), 0.882, 0.012, w * 0.72, w * 0.78, w * 0.78], [x(0.227), 0.92, 0.012, w * 0.5, w * 0.5, w * 0.5],
    ]
    const bent = (p: P3): Rig => [side * 2, 1, ease(1.19, 1.08, p[1])]
    s.sweep(level === 0 ? arm : arm.slice(0, -2), n(10, 4, 2), n(9, 5, 3), {
      stuff: coat, detail: ([a, b, c]) => [a + side, b, c], rig: (p, t) => [side * 2, ease(0.02, 0.24, t), ease(1.2, 1.07, p[1])],
      shade: (p, a, t) => t > 0.92 && level === 0 ? 0.2 : 1 - 0.4 * bell(a + side * 1.57, 0.8) * ease(0.95, 1.1, p[1]),
    })
    // The hand, half closed.
    const k = slim ? 0.82 : 0.94, hx = (v: number): number => side * (v + out)
    const palm: Ring[] = [
      [hx(0.228), 0.915, 0.014, 0.022 * k, 0.026 * k, 0.026 * k], [hx(0.228), 0.875, 0.017, 0.021 * k, 0.03 * k, 0.029 * k], [hx(0.226), 0.835, 0.022, 0.018 * k, 0.04 * k, 0.037 * k, 2.3], [hx(0.222), 0.798, 0.028, 0.016 * k, 0.04 * k, 0.038 * k, 2.4],
      [hx(0.213), 0.762, 0.034, 0.0145 * k, 0.036 * k, 0.034 * k, 2.4], [hx(0.2), 0.734, 0.039, 0.0125 * k, 0.03 * k, 0.028 * k, 2.3], [hx(0.188), 0.719, 0.041, 0.004, 0.018 * k, 0.018 * k],
    ]
    s.sweep(palm, n(6, 2, 1), n(8, 4, 3), { stuff: 'hand', only: side > 0 ? '!pocketL' : '!pocketR', rig: bent, shade: (p) => 0.55 + 0.45 * ease(0.9, 0.86, p[1]) })
    if (level === 0) {
      s.sweep([[hx(0.224), 0.872, 0.04, 0.012, 0.012, 0.012], [hx(0.217), 0.838, 0.064, 0.0125, 0.0125, 0.0125], [hx(0.206), 0.805, 0.074, 0.0105, 0.0105, 0.0105], [hx(0.197), 0.782, 0.077, 0.003, 0.003, 0.003]], 3, 5, { stuff: 'hand', only: side > 0 ? '!pocketL' : '!pocketR', rig: bent })
    }

    // Trousers.
    const l = slim ? 0.86 : 1, q = slim ? 0.72 : 1, bone = kind === 'elder' ? 0.82 : 1
    const leg: Ring[] = [
      [side * 0.068, 0.95, -0.012, 0.1 * l, 0.09 * l, 0.108], [side * 0.086, 0.87, -0.012, 0.094 * l, 0.09 * l, 0.108 * l], [side * 0.09, 0.75, -0.004, 0.087 * l, 0.09 * l, 0.092 * l], [side * 0.089, 0.62, 0.002, 0.076 * l, 0.08 * l, 0.077 * l],
      [side * 0.089, 0.5, 0.005, 0.065 * l, 0.069 * l, 0.063 * l], [side * 0.091, 0.38, -0.004, 0.062 * l, 0.062 * l, 0.071 * l], [side * 0.092, 0.25, -0.008, 0.058 * q, 0.058 * q, 0.064 * q], [side * 0.094, 0.13, -0.006, 0.056 * q, 0.058 * q, 0.058 * q],
      [side * 0.095, 0.052, -0.002, 0.058 * q, 0.066 * q, 0.058 * q], [side * 0.095, 0.075, -0.002, 0.034 * q, 0.036 * q, 0.034 * q],
    ]
    s.sweep((level === 0 ? leg : leg.slice(0, -1)).map((r) => [r[0], r[1], r[2], r[3] * bone, r[4] * bone, r[5] * bone] as const), n(9, 4, 2), n(9, 6, 4), {
      stuff: legs, rig: ([, y]) => [side, ease(0.58, 0.42, y), 0],
      shade: (p, a, t) => (t > 0.96 && level === 0 ? 0.2 : 1) * (1 - 0.72 * ease(hem - 0.28, hem - 0.01, p[1])) * (1 - 0.4 * bell(a + side * 1.57, 0.7) * ease(0.2, 0.7, p[1])),
    })
    // Shoes: rings from the heel to the toe, flat below.
    const shoe = (v: number, z: number, wide: number, top: number, flat = 0.03): Ring => [side * (0.094 + v), flat, z, wide * (slim ? 0.86 : 1), top, flat, 2.5, 0, Math.PI / 2]
    s.sweep([shoe(-0.002, -0.078, 0.004, 0.012, 0.014), shoe(-0.002, -0.072, 0.028, 0.036), shoe(0, -0.04, 0.036, 0.058), shoe(0.001, 0.0, 0.037, 0.062), shoe(0.004, 0.045, 0.04, 0.05), shoe(0.008, 0.095, 0.045, 0.031), shoe(0.01, 0.14, 0.044, 0.02, 0.026), shoe(0.01, 0.175, 0.032, 0.014, 0.022), shoe(0.01, 0.192, 0.006, 0.004, 0.018)], n(8, 3, 2), n(8, 5, 3), {
      stuff: 'shoe', rig: [side, 1, 1],
    })
    if (boots && level < 2) {
      const high = kind === 'longCoat' ? 0.4 : 0.19, r = kind === 'longCoat' ? 1 : 0.9
      s.sweep([[side * 0.093, high - 0.03, -0.006, 0.036, 0.036, 0.04], [side * 0.093, high, -0.006, 0.058 * r, 0.058 * r, 0.066 * r], [side * 0.093, high * 0.7, -0.008, 0.055 * r, 0.055 * r, 0.062 * r], [side * 0.094, 0.13, -0.006, 0.043, 0.046, 0.044], [side * 0.094, 0.075, 0, 0.041, 0.052, 0.045], [side * 0.094, 0.03, 0, 0.036, 0.05, 0.04]], n(5, 2, 1), n(9, 5, 3), {
        stuff: 'shoe', rig: ([, y]) => [side, ease(0.58, 0.42, y), ease(0.115, 0.07, y)], shade: (_, __, t) => t < 0.1 ? 0.2 : 1,
      })
    }
  }

  collar(s, kind, coat, torso, level)
  accessories(s, kind, torso, level)
  return s.finish()
}

/** Something wound round the neck: `cross` answers radius out and height for a turn of its section. */
function ruff(s: Sculptor, turns: number, sides: number, from: number, to: number, cross: (a: number, round: number) => readonly [number, number], skin: Skin): void {
  const whole = to - from > 6.2
  s.net(turns, sides, true, (t, u) => {
    const a = whole ? (t % 1) * Math.PI * 2 : mix(from, to, t), [r, y] = cross(a, (u - 0.5) * Math.PI * 2)
    return [Math.sin(a) * r * 1.04, y, -0.004 + Math.cos(a) * r]
  }, skin)
}

function collar(s: Sculptor, kind: Kind, coat: Stuff, torso: readonly Ring[], level: Level): void {
  if (level === 2) return
  const n = (a: number, b: number): number => level === 0 ? a : b
  if (coat === 'quilt') {
    // A hood down on the back, for those who do not wear it.
    const big = kind === 'child' ? 1.12 : 1
    ruff(s, n(10, 6), n(7, 4), 1.0, Math.PI * 2 - 1.0, (a, round) => {
      const back = ease(-0.4, 0.95, -Math.cos(a))
      return [(0.098 + 0.045 * back + Math.cos(round) * mix(0.012, 0.052, back)) * big, 1.478 - 0.012 * back + Math.sin(round) * mix(0.02, 0.062, back)]
    }, { stuff: 'quilt', only: '!other', rig: [0, 0, 0], detail: ([x, y, z]) => [x, y * 0.5, z], shade: (p) => 0.6 + 0.4 * ease(1.42, 1.5, p[1]) })
    return
  }
  // Turned over all round, and open in front.
  const jacket = coat === 'jacket', low = jacket ? 1.44 : 1.425, wide = kind === 'man' || kind === 'elder' ? 1.08 : 0.98
  if (level !== 0) return
  s.net(4, 14, false, (t, u) => {
    const a = mix(0.42, Math.PI * 2 - 0.42, u), back = 0.5 - 0.5 * Math.cos(a)
    const [r, y] = ([[0.071, 1.47], [0.073, 1.515 + 0.016 * back], [0.083, 1.522 + 0.018 * back], [0.103, 1.488], [0.124, low + 0.012 * back]] as const)[Math.round(t * 4)]!
    return [Math.sin(a) * r * wide * 1.12, y, -0.008 + Math.cos(a) * r * wide]
  }, { stuff: coat, rig: [0, 0, 0], detail: ([x, y, z]) => [x + 0.3, y, -Math.abs(z)], shade: (_, __, t) => t < 0.2 ? 0.35 : t > 0.9 ? 0.75 : 1 })
  // Lapels lie on the chest from the collar to the first button.
  const bottom = jacket ? 1.33 : 1.2, span = jacket ? 0.052 : 0.075
  for (const side of [-1, 1] as const) {
    s.net(5, 2, false, (t, u) => {
      const y = mix(1.478, bottom, t), inner = 0.042 * wide * (1 - t) + (side > 0 ? 0.004 : 0), outer = inner + span * Math.min(1, 2.6 * t + 0.42) * (1 - t ** 2.2)
      const x = mix(inner, outer, side > 0 ? u : 1 - u)
      const edge = (side > 0 ? u : 1 - u)
      return [side * x, y, coatAt(torso, x, y) + 0.004 + 0.012 * Math.sin(Math.min(1, edge + 0.25) * Math.PI * 0.8) * (1 - t * 0.6)]
    }, { stuff: coat, rig: [0, 0, 0], detail: ([x, y, z]) => [x + side * 0.3, y, -z], shade: () => 0.95 })
  }
}

function accessories(s: Sculptor, kind: Kind, torso: readonly Ring[], level: Level): void {
  const n = (a: number, b: number, c: number): number => [a, b, c][level]!
  if (level < 2) {
    // A scarf: two turns that lie on each other, and an end hanging.
    const fat = kind === 'child' ? 1.22 : 1
    ruff(s, n(15, 8, 8), n(7, 4, 4), 0, Math.PI * 2, (a, round) => {
      const lump = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7)
      return [(0.088 + 0.03 * Math.cos(round) * lump + 0.012 * Math.max(0, Math.cos(a))) * fat, 1.49 - 0.022 * Math.cos(a) + 0.047 * Math.sin(round) * lump - 0.012 * Math.cos(round) + 0.008 * Math.sin(a * 2)]
    }, { stuff: 'scarf', only: 'scarf', rig: ([, y]) => [4, 0.35 * ease(1.44, 1.54, y), 0], shade: (p) => 0.55 + 0.45 * ease(1.43, 1.5, p[1]) })
    if (level === 0 && kind !== 'child') {
      const ends = (x0: number, length: number, z: number): void => s.sweep([0, 0.12, 0.4, 0.75, 1, 1].map((t, i): Ring => {
        const y = 1.47 - length * t, x = x0 + 0.012 * Math.sin(t * 4)
        return [x, y, coatAt(torso, x, Math.min(1.44, y)) + z, i === 5 ? 0.001 : 0.038, i === 5 ? 0.001 : 0.012, 0.01, 2.6]
      }), 5, 6, { stuff: 'scarf', only: 'scarf', rig: [0, 0, 0] })
      ends(0.035, 0.34, 0.016)
      if (kind === 'man') ends(-0.03, 0.27, 0.014)
    }
  }
  const strap = (from: P3, to: P3, wide: number, behind: boolean, lift = 0.006): void => {
    const points = Array.from({ length: 9 }, (_, i): P3 => {
      const x = mix(from[0], to[0], i / 8), y = mix(from[1], to[1], i / 8)
      return [x, y, coatAt(torso, x, Math.min(1.475, y), behind) + (behind ? -lift : lift)]
    })
    const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy)
    s.band(points, [-dy / l, dx / l, 0], wide, { stuff: 'leather', only: 'bag', rig: [0, 0, 0], detail: ([x, y]) => [x * 0.1, y * 0.1, 0] })
  }
  if (kind === 'puffer') {
    // A backpack.
    s.slab(level, [0, 1.21, -0.225], [0.28, 0.42, 0.15], { stuff: 'leather', only: 'bag', rig: [0, 0, 0] }, 3.4)
    if (level === 0) {
      s.slab(level, [0, 1.13, -0.3], [0.22, 0.2, 0.05], { stuff: 'leather', only: 'bag', rig: [0, 0, 0], shade: () => 0.85 }, 3.4)
      for (const side of [-1, 1]) strap([side * 0.075, 1.462, 0], [side * 0.13, 1.08, 0], 0.045, false, 0.012)
    }
  } else if (kind === 'longCoat' || kind === 'jacket') {
    // Across the body, on the right hip.
    const y = 0.985, z = coatAt(torso, 0.115, y) + 0.03
    s.slab(level, [-0.118, y, z], [0.215, 0.155, 0.07], { stuff: 'leather', only: 'bag', rig: [0, 0.12, 0] }, 4)
    if (level === 0) {
      s.slab(level, [-0.118, y + 0.035, z + 0.014], [0.205, 0.09, 0.055], { stuff: 'leather', only: 'bag', rig: [0, 0.12, 0], shade: () => 0.9 }, 4)
      strap([0.07, 1.462, 0], [-0.128, 1.05, 0], 0.013, false, 0.009)
      strap([0.07, 1.462, 0], [-0.15, 1.0, 0], 0.013, true)
    }
  } else if (kind === 'elder') {
    // A handbag, by its handle.
    s.slab(level, [JOINTS.handX, 0.6, 0.025], [0.09, 0.19, 0.25], { stuff: 'leather', only: 'bag', rig: [5, 0, 0] }, 4)
    if (level === 0) s.band(Array.from({ length: 9 }, (_, i): P3 => { const a = (i / 8) * Math.PI; return [JOINTS.handX, 0.68 + Math.sin(a) * 0.105, 0.025 - Math.cos(a) * 0.07] }), [1, 0, 0], 0.014, { stuff: 'leather', only: 'bag', rig: [5, 0, 0] })
  }
  // The day's shopping, in the right hand.
  if (kind !== 'child') {
    const x = -JOINTS.handX, wide = 0.055, deep = 0.13, top = 0.665, end = 0.36
    const wall = (a: P3, b: P3): void => s.net(1, 1, false, (t, u) => [mix(a[0], b[0], u), mix(top, end, t), mix(a[2], b[2], u)], { stuff: 'paper', only: 'shopping', rig: [-5, 0, 0], shade: (_, __, t) => t < 0.5 ? 1 : 0.8 })
    const c: P3[] = [[x - wide, 0, 0.025 - deep], [x + wide, 0, 0.025 - deep], [x + wide, 0, 0.025 + deep], [x - wide, 0, 0.025 + deep]]
    for (let i = 0; i < 4; i += 1) wall(c[(i + 1) % 4]!, c[i]!)
    if (level === 0) {
      for (const d of [-1, 1]) s.band(Array.from({ length: 7 }, (_, i): P3 => { const a = (i / 6) * Math.PI; return [x + d * wide * (1 - Math.sin(a) * 0.9), top + Math.sin(a) * 0.125, 0.025 - Math.cos(a) * 0.06] }), [0, 0, 1], 0.008, { stuff: 'paper', only: 'shopping', rig: [-5, 0, 0], shade: () => 0.6 })
    }
    if (level === 0) {
      // A telephone, held up to read.
      const face_ = (z: number, lit: boolean): void => s.net(1, 1, false, (t, u) => [-(0.231 + (lit ? 0.5 - u : u - 0.5) * (lit ? 0.062 : 0.072)), 0.725 + (0.5 - t) * (lit ? 0.135 : 0.15), z], { stuff: 'screen', only: 'phone', rig: [-2, 1, 1], detail: ([a, b, d]) => [lit ? 1 : 0, b * 9 + d, a * 9] })
      face_(0.081, true)
      face_(0.0795, false)
    }
  }
}

// --- What each one looks like -----------------------------------------------------------------------------

export interface Look { kind: Kind; height: number; girth: number; skin: number; wears: number; chance: number; cloth: readonly [number, number, number, number] }

const COATS: Record<Kind, readonly number[]> = {
  man: [0x2b2c31, 0x2b2c31, 0x2c3548, 0x2c3548, 0x3e3f42, 0x40362e, 0x7a6650, 0x2f362c, 0x55585d],
  longCoat: [0x2a2a2e, 0x2a2a2e, 0x9c8265, 0x9c8265, 0xb5a288, 0x5c2029, 0x6a6b70, 0x27304a, 0x2a4034, 0xc6bba8, 0x8f6b66],
  jacket: [0x29292c, 0x29292c, 0x2a2d33, 0x45372e, 0x857258, 0x30384a, 0x5b2229, 0x474b3a, 0x9c8f7d],
  puffer: [0x2a2b2f, 0x2a2b2f, 0x2a2b2f, 0x2b354a, 0x2b354a, 0x464b34, 0x642024, 0x3b4c62, 0x55585c, 0x8a6a28],
  elder: [0x262d40, 0x6f6152, 0x4c2028, 0x57595e, 0x382a3b, 0x2b2b2f, 0x2d4038],
  child: [0x86302f, 0x34496b, 0x94763a, 0x9c566c, 0x3c6449, 0x26304a, 0x5a3c6e],
}
const TROUSERS = [0x2d2e33, 0x2d2e33, 0x3c3f45, 0x4a4743, 0x5f5447, 0x333a4b] as const
const JEANS = [0x2f3a4c, 0x2f3a4c, 0x43516a, 0x2b3240, 0x2b2b30, 0x5d6c82] as const
const HAIR = [0x17120f, 0x17120f, 0x251b14, 0x251b14, 0x3a291c, 0x5a402a, 0x86683f] as const
const GREY = [0xb9b6b0, 0xd0cdc7, 0x9a958d, 0xa58c69, 0x6d5138] as const
const KNITS = [0x5c1f28, 0x77797d, 0x93783f, 0xc9bfae, 0x2b4236, 0x232b3e, 0x7c2f2c, 0x9d7c59, 0x2a2a2e] as const

export function dress(kind: Kind, random: () => number): Look {
  const pick = (list: readonly number[]): number => list[Math.floor(random() * list.length)]!
  const child = kind === 'child', man = kind === 'man' || kind === 'puffer', girl = child && random() < 0.5
  const old = kind === 'elder' || (kind === 'man' && random() < 0.34)
  const odds: Partial<Record<Wear, number>> = {
    scarf: child ? 0.4 : kind === 'man' ? 0.5 : kind === 'puffer' ? 0.2 : kind === 'elder' ? 0.5 : 0.5,
    hat: child ? 0.72 : kind === 'puffer' ? 0.3 : kind === 'man' ? 0.18 : kind === 'elder' ? 0.12 : 0.24,
    bag: kind === 'elder' ? 0.85 : kind === 'puffer' ? 0.3 : 0.62,
    shopping: 0.2,
    other: kind === 'puffer' || child ? 0.14 : 0.3,
    beard: man ? 0.38 : 0, glasses: old ? 0.6 : 0.2, gloves: child ? 0.6 : 0.4,
    trainers: kind === 'puffer' || child ? 1 : kind === 'jacket' ? 0 : 0,
  }
  let wears = !man && !child || girl ? 2 ** WEARS.woman : 0
  for (const [name, chance] of Object.entries(odds)) if (random() < chance) wears += 2 ** WEARS[name as Wear]
  // Nobody pulls a hood over a woolly hat, nor winds a scarf round a hood.
  if (has(wears, 'other') && (kind === 'puffer' || child)) for (const name of ['hat', 'scarf'] as const) if (has(wears, name)) wears -= 2 ** WEARS[name]
  return {
    kind, wears, chance: random(),
    height: child ? 0.6 + random() * 0.16 : kind === 'elder' ? 0.88 + random() * 0.05 : man ? 0.965 + random() * 0.1 : 0.905 + random() * 0.085,
    girth: child ? 1 : 0.95 + random() * (old ? 0.2 : 0.13),
    skin: random() < 0.86 ? random() * 0.42 : 0.45 + random() * 0.5,
    cloth: [pick(COATS[kind]), pick(OUTFITS[kind].legs === 'denim' ? JEANS : TROUSERS), pick(old ? GREY : HAIR), pick(KNITS)],
  }
}
export const has = (wears: number, name: Wear): boolean => Math.floor(wears / 2 ** WEARS[name]) % 2 === 1

// --- How they move -------------------------------------------------------------------------------------------

/**
 * A pose is twenty angles, as the shader takes them: hip and knee of each leg;
 * ankles, lean and twist; four of each arm; the head's two, weight and breath.
 * The last number is how far the hips have come down.
 */
export type Pose = Float32Array
export const POSE = 21
const THIGH = JOINTS.hip - JOINTS.knee, SHIN = JOINTS.knee - JOINTS.ankle
const STANCE = 0.62
/** What the arms are busy with. */
export type Arms = 'swing' | 'pockets' | 'phone' | 'talk'

const foot = { z: 0, y: 0, pitch: 0 }
/**
 * Where an ankle is at a moment of its step, seen from the hips. On the ground
 * the foot goes back exactly as fast as the body goes forward, rolling over the
 * heel and then over the ball, so it never slides.
 */
export function step(phase: number, stride: number): typeof foot {
  const ground = (p: number): void => {
    const flat = (0.235 - p) * stride, reach = Math.min(1, stride / 1.25)
    const pitch = p < 0.11 ? 0.34 * reach * (1 - p / 0.11) ** 1.5 : p < 0.33 ? 0 : -1.02 * reach * ((p - 0.33) / (STANCE - 0.33)) ** 1.7
    const c = Math.cos(pitch), s = Math.sin(pitch), arm = pitch > 0 ? 0.066 : -0.122
    foot.z = flat - arm + arm * c - JOINTS.ankle * s
    foot.y = arm * s + JOINTS.ankle * c
    foot.pitch = pitch
  }
  const p = phase - Math.floor(phase)
  if (p <= STANCE) { ground(p); return foot }
  const t = (p - STANCE) / (1 - STANCE), slope = -stride * (1 - STANCE)
  ground(STANCE)
  const { z: z0, y: y0, pitch: a0 } = foot
  ground(0)
  const { z: z1, y: y1, pitch: a1 } = foot, t2 = t * t, t3 = t2 * t
  foot.z = (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * slope + (3 * t2 - 2 * t3) * z1 + (t3 - t2) * slope * 0.6
  foot.y = mix(y0, y1, ease(0, 0.9, t)) + 0.035 * Math.sin(t * Math.PI) * Math.min(1, stride)
  foot.pitch = mix(a0, a1, ease(0, 0.85, t))
  return foot
}
/** Bends a leg so that its ankle gets there. */
function reach(pose: Pose, side: 0 | 1, z: number, y: number, pitch: number, hip: number): void {
  const down = hip - y, far = Math.min(Math.hypot(z, down), (THIGH + SHIN) * 0.9995)
  const knee = Math.PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - far * far) / (2 * THIGH * SHIN), -1, 1))
  const thigh = Math.atan2(z, down) + Math.asin(clamp((SHIN * Math.sin(knee)) / far, -1, 1))
  pose[side * 2] = thigh
  pose[side * 2 + 1] = knee
  pose[4 + side] = pitch - (thigh - knee)
}
/** Metres in two steps at a speed, for someone of 1.75 m. */
export const strideAt = (speed: number): number => 1.26 * Math.sqrt(clamp(speed / 1.2, 0, 1.6))

function arms(pose: Pose, look: Look, busy: Arms, time: number, swing: number, forward: number): void {
  const seed = look.chance * 40
  for (const side of [0, 1] as const) {
    const o = 8 + side * 4, ahead = (side === 0 ? -1 : 1) * swing
    const laden = has(look.wears, 'shopping') && side === 1 || has(look.wears, 'bag') && look.kind === 'elder' && side === 0
    // Hanging: opposite to the leg on its side, the elbow closing as it comes forward.
    let a = -0.03 + ahead * forward * (laden ? 0.3 : 1), out = 0.055, elbow = 0.27 + Math.max(0, ahead) * forward * 0.6 + 0.1 * forward, inwards = 0.24
    if (laden) { elbow = 0.1; out = 0.07 }
    else if (busy === 'pockets') { a = -0.34 + ahead * 0.03; out = 0.13; elbow = 1.02; inwards = 0.46 }
    else if (busy === 'phone' && side === 1) { a = 0.1; out = 0.03; elbow = 1.86 + 0.02 * Math.sin(time * 1.1); inwards = 0.5 }
    else if (busy === 'talk') {
      const wave = Math.max(0, Math.sin(time * 0.37 + seed + side * 1.7)) ** 2
      a = 0.05 + wave * 0.22
      out = 0.07 + 0.05 * wave
      elbow = 0.28 + wave * (1.1 + 0.22 * Math.sin(time * 3.1 + side))
      inwards = 0.25 + 0.3 * wave
    }
    pose[o] = a
    pose[o + 1] = out + (look.kind === 'puffer' || look.kind === 'child' ? 0.045 : 0)
    pose[o + 2] = elbow
    pose[o + 3] = inwards
  }
}

/** `phase` counts strides: whole ones, from the left heel's touch. */
export function walk(pose: Pose, look: Look, phase: number, stride: number, busy: Arms, time: number): void {
  const much = Math.min(1, stride / 1.2), turn = Math.PI * 2 * phase, seed = look.chance * 40
  const hip = JOINTS.hip - 0.012 - 0.024 * much + 0.017 * much * Math.cos(2 * turn - 3.7)
  for (const side of [0, 1] as const) { const { z, y, pitch } = step(phase + side * 0.5, stride); reach(pose, side, z, y, pitch, hip) }
  const swing = Math.cos(turn - 0.25), old = look.kind === 'elder' ? 1 : 0
  pose[6] = 0.035 * much + old * 0.17 + 0.01 * Math.cos(2 * turn)
  pose[7] = -0.10 * swing * much
  arms(pose, look, busy, time, swing, 0.4 * much)
  pose[16] = 0.07 * swing * much + 0.28 * Math.sin(time * 0.31 + seed) * Math.sin(time * 0.13 + seed * 2)
  pose[17] = (busy === 'phone' ? 0.42 : 0.02 + 0.05 * Math.sin(time * 0.23 + seed)) - old * 0.1
  pose[18] = 0.02 * much * Math.cos(turn - 1.95)
  pose[19] = 0
  pose[20] = JOINTS.hip - hip
}

/** On the spot: the weight goes from foot to foot, the chest goes up and down, the head follows the talk. */
export function stand(pose: Pose, look: Look, busy: Arms, time: number, gaze: number, tilt: number): void {
  const seed = look.chance * 40, side = ease(-0.35, 0.35, Math.sin(time * 0.19 + seed)) * 2 - 1, old = look.kind === 'elder' ? 1 : 0
  const hip = JOINTS.hip - 0.014, apart = 0.05 + 0.05 * look.chance
  reach(pose, 0, apart, JOINTS.ankle, 0, hip - 0.004 * (1 - side))
  reach(pose, 1, -apart * 0.6, JOINTS.ankle, 0, hip - 0.004 * (1 + side))
  pose[6] = 0.01 + old * 0.17 + 0.012 * Math.sin(time * 0.4 + seed)
  pose[7] = 0.07 * Math.sin(time * 0.27 + seed)
  arms(pose, look, busy, time, 0, 0)
  pose[16] = gaze + 0.16 * Math.sin(time * 0.43 + seed) * Math.sin(time * 0.17 + seed)
  pose[17] = tilt + (busy === 'phone' ? 0.5 : 0) + (busy === 'talk' ? 0.05 * Math.sin(time * 1.7 + seed) * Math.max(0, Math.sin(time * 0.5 + seed)) : 0) - old * 0.1
  pose[18] = 0.034 * side
  pose[19] = Math.sin(time * 1.5 + seed)
  pose[20] = JOINTS.hip - hip
}

// --- Dealt out by distance --------------------------------------------------------------------------------------

/** Pose, cloth and self, in floats per person. */
const STRIDE = 28
const NEAR = 25, MIDDLE = 60

class Take {
  readonly mesh: THREE.InstancedMesh
  private readonly own: THREE.InstancedInterleavedBuffer
  private used = 0
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, capacity: number) {
    this.own = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * STRIDE), STRIDE).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer
    for (const [name, size, offset] of [['aLegs', 4, 0], ['aTrunk', 4, 4], ['aArmL', 4, 8], ['aArmR', 4, 12], ['aLook', 4, 16], ['aCloth', 4, 20], ['aWho', 3, 24]] as const) {
      geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.own, size, offset))
    }
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.count = 0
  }
  start(): void { this.used = 0 }
  add(look: Look, pose: Pose, x: number, y: number, z: number, yaw: number): void {
    const to = this.used, c = Math.cos(yaw), s = Math.sin(yaw), tall = look.height, wide = tall * look.girth
    const matrix = this.mesh.instanceMatrix.array, own = this.own.array as Float32Array
    const m = to * 16, o = to * STRIDE
    matrix[m] = c * wide
    matrix[m + 2] = -s * wide
    matrix[m + 5] = tall
    matrix[m + 8] = s * tall
    matrix[m + 10] = c * tall
    matrix[m + 12] = x
    matrix[m + 13] = y - pose[20]! * tall
    matrix[m + 14] = z
    matrix[m + 15] = 1
    for (let i = 0; i < 20; i += 1) own[o + i] = pose[i]!
    own.set(look.cloth, o + 20)
    own[o + 24] = look.skin
    own[o + 25] = look.wears
    own[o + 26] = look.chance
    this.used += 1
  }
  finish(): void {
    this.mesh.count = this.used
    this.mesh.visible = this.used > 0
    if (!this.used) return
    for (const [buffer, size] of [[this.mesh.instanceMatrix, 16], [this.own, STRIDE]] as const) {
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0, this.used * size)
      buffer.needsUpdate = true
    }
  }
}

/** Every kind in its three takes, ready for a cast that is known from the start. */
export class Troupe {
  readonly group = new THREE.Group()
  private readonly takes = new Map<Kind, Take[]>()
  constructor(cast: readonly Look[], material: THREE.Material) {
    for (const kind of KINDS) {
      const many = cast.filter((look) => look.kind === kind).length
      if (!many) continue
      const takes = ([0, 1, 2] as const).map((level) => new Take(personGeometry(kind, level), material, many))
      this.takes.set(kind, takes)
      this.group.add(...takes.map((take) => take.mesh))
    }
  }
  start(): void { for (const takes of this.takes.values()) for (const take of takes) take.start() }
  add(look: Look, pose: Pose, x: number, y: number, z: number, yaw: number, far: number): void {
    this.takes.get(look.kind)![far < NEAR ? 0 : far < MIDDLE ? 1 : 2]!.add(look, pose, x, y, z, yaw)
  }
  finish(): void { for (const takes of this.takes.values()) for (const take of takes) take.finish() }
}
