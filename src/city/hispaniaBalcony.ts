/**
 * The balcony of the tenth floor of the Hispania as whoever goes up to it finds it (`closeups.ts`): concrete with its boards
 * and its rust, a rail with the snow of the night on it, a garland of fir with its balls and its bows, and the room behind
 * the curtains. Drawn at less than `NEAR` metres, over the plain one that the rest of the city sees, and only then.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import type { ExtraHost } from './extra'
import { BELT, HIGH, type Line, rim, SILL, spot, TENTH, THICK } from './landmarks/hispaniaPlan'
import { DOOR as DOOR_FRAGMENT, SKIN, TWIG_FRAGMENT, TWIG_VERTEX, VERTEX } from './hispaniaBalconyShader'
import { ball, handOver, seeded, weld } from './shape'
import type { Turns } from './turns'

type V3 = readonly [number, number, number]
type Four = readonly [number, number, number, number]
type Two = readonly [number, number]
export const TOP = rim(TENTH), FLOOR = TOP - SILL
/** Metres from which it is told from the plain one. */
export const NEAR = 21
/** What it covers of the outline: the side of the two of them and what turns back at both ends of it. */
const [WEST, EAST] = [HIGH[11]!, HIGH[16]!], FRONT: Line = [[WEST[0], WEST[1] - 1.2], ...HIGH.slice(11, 17), [EAST[0], EAST[1] - 0.7]]
/** The door behind the two of them, along its wall, and its height over the floor. */
const DOOR = { from: 3.1, to: 6.2, wall: 18.6, high: 2.405 } as const
/** Where the lady rests a hand on the rail: there the snow has been brushed away. */
const HANDS = [3.57]

/** How much a garland falls between two hooks a metre apart. */
const SAG = 0.18
/** Under the hook, at a share of the way to the next: round where it hangs, round at its lowest. */
const hang = (t: number, length: number): number => -length * SAG * Math.abs(Math.sin(Math.PI * t)) ** 1.5
export interface Swag { at(t: number): V3; length: number; out: Two; bow: boolean }
/** The garland along a line, `off` metres out of the concrete, one stretch between two hooks at a time. */
export function swags(line: Line, off: number): Swag[] {
  return line.slice(1).flatMap((b, i) => {
    const a = line[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.95)), length = l / n, out = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as const
    return Array.from({ length: n }, (_, k) => ({
      at: (t: number): V3 => { const s = (k + t) / n; return [a[0] + (b[0] - a[0]) * s + out[0] * off, TOP + 0.01 + hang(t, length), a[1] + (b[1] - a[1]) * s + out[1] * off] },
      length, out, bow: k > 0 || l < 1.5,
    }))
  })
}
/** Those of the rest of the flat, and those that this balcony draws again. */
export const isNear = ({ at }: Swag): boolean => { const [u, , v] = at(0.5); return v > 17.8 && u > -5.2 }

/** One dimension of soft chance. */
function wave(seed: number): (x: number) => number {
  const at = (i: number): number => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s) }
  return (x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return at(i) * (1 - k) + at(i + 1) * k }
}

/** What each piece is made of, as the shader asks for it. */
const CONCRETE = 0, WOOD = 1, SNOW = 2, CURTAIN = 3, VELVET = 4, GLASS_BALL = 5, GILT = 6, STEM = 7
const ROUND = 0.07
/** The first number that the shader takes: what it is, and the length of a stretch of garland after the point. */
const made = (kind: number, length = 0): number => kind + 0.05 + length / 10

/** A place along the outline: what is `d` metres out of the concrete there. */
interface Post { at(d: number): Two; out: Two; length: number; what: readonly [s: number, t: number, joint: number] }
/** The outline, corner by corner, those towards the street rounded as they were poured; and every `step` metres if it is to have lumps. */
function posts(line: Line, step?: (length: number) => number): Post[] {
  const ways = line.slice(1).map((b, i) => { const a = line[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, l, way: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const } }), all: Post[] = []
  const outOf = ([u, v]: Two): Two => [-v, u]
  let far = 0, hooks = 0
  ways.forEach(({ a, l, way }, i) => {
    const out = outOf(way), before = ways[i - 1], after = ways[i + 1], n = Math.max(1, Math.round(l / 1.95))
    const bend = (one: Two, next: Two): number => Math.sign(one[1] * next[0] - one[0] * next[1])
    const first = before ? bend(before.way, way) : 0, last = after ? bend(way, after.way) : 0
    const corner = (p: Two, one: Two, next: Two) => (d: number): Two => [p[0] + d * (one[0] + next[0]), p[1] + d * (one[1] + next[1])]
    const b: Two = [a[0] + way[0] * l, a[1] + way[1] * l], x0 = first > 0 ? ROUND : 0, x1 = l - (last > 0 ? ROUND : 0)
    const put = (x: number, joint = 9): void => {
      const miter = x === x0 && first ? corner(a, outOf(before!.way), out) : x === x1 && last ? corner(b, out, outOf(after!.way)) : null, turns = x === x0 ? first > 0 : last > 0
      all.push({ out, length: l / n, what: [far + x, hooks + (x / l) * n, joint], at: (d) => (miter && (!turns || d < -ROUND) ? miter(d) : [a[0] + way[0] * x + out[0] * d, a[1] + way[1] * x + out[1] * d]) })
    }
    if (step) { const many = Math.ceil((x1 - x0) / step(l)); for (let k = 0; k <= many; k += 1) put(k === many ? x1 : x0 + ((x1 - x0) * k) / many) } else {
      // Where one pour ends and the next begins, as in `landmarks/hispaniaKit.ts`: each post says how far it is from the nearest, and halfway between two there is one for each.
      const pours = Math.max(1, Math.round((x1 - x0) / 2.45)), long = (x1 - x0) / pours
      for (let k = 0; k <= pours; k += 1) { const none = (k === 0 && first >= 0) || (k === pours && last >= 0), at = x0 + k * long; for (const x of [Math.max(x0, at - long / 2), Math.min(x1, at + long / 2)]) put(x, none ? 9 : x - at) }
    }
    far += l
    hooks += n
    if (last <= 0) return
    const next = outOf(after!.way), miter = corner(b, out, next), centre = miter(-ROUND)
    for (const k of [1, 2, 3]) {
      const c = Math.cos((k * Math.PI) / 8), s = Math.sin((k * Math.PI) / 8), turned: Two = [out[0] * c + next[0] * s, out[1] * c + next[1] * s]
      all.push({ out: turned, length: l / n, what: [far, hooks, 9], at: (d) => (d < -ROUND ? miter(d) : [centre[0] + turned[0] * (ROUND + d), centre[1] + turned[1] * (ROUND + d)]) })
    }
  })
  return all
}

/** A sheet of `n` by `m` corners. Its normals come from its own shape, unless they are told. */
function sheet(n: number, m: number, corner: (i: number, j: number) => { at: V3; normal?: V3; what: Four; lit: number }): THREE.BufferGeometry {
  const at: number[] = [], normal: number[] = [], what: number[] = [], lit: number[] = [], index: number[] = []
  for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) {
    const one = corner(i, j), k = i * m + j
    at.push(...one.at); what.push(...one.what); lit.push(one.lit)
    if (one.normal) normal.push(...one.normal)
    if (i < n - 1 && j < m - 1) index.push(k, k + 1, k + m, k + 1, k + m + 1, k + m)
  }
  const one = new THREE.BufferGeometry()
  one.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  one.setIndex(index)
  if (normal.length) one.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  else one.computeVertexNormals()
  one.setAttribute('aWhat', new THREE.Float32BufferAttribute(what, 4))
  one.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1))
  return one
}
/** A solid of three.js, moved to its place. */
function solid(one: THREE.BufferGeometry, what: Four, lit: (p: THREE.Vector3) => number, move: THREE.Matrix4): THREE.BufferGeometry {
  one.deleteAttribute('uv')
  one.applyMatrix4(move)
  const at = one.getAttribute('position') as THREE.BufferAttribute, p = new THREE.Vector3(), many = at.count
  one.setAttribute('aWhat', new THREE.Float32BufferAttribute(Array.from({ length: many * 4 }, (_, i) => what[i % 4]!), 4))
  one.setAttribute('aLit', new THREE.Float32BufferAttribute(Array.from({ length: many }, (_, i) => lit(p.fromBufferAttribute(at, i))), 1))
  return one
}
/** A section carried along the outline: each of its corners out of the concrete, up, and which way it looks. */
type Section = readonly (readonly [d: number, y: number, normal?: Two])[]
function sweep(along: readonly Post[], kind: number, section: (post: Post, i: number) => Section): THREE.BufferGeometry {
  const cuts = along.map(section)
  return sheet(along.length, cuts[0]!.length, (i, j) => {
    const { at, out, what, length } = along[i]!, [d, y, normal] = cuts[i]![j]!, [u, v] = at(d)
    return { at: [u, y, v], what: [made(kind, length), ...what], lit: Math.atan2(out[0], out[1]), ...(normal && { normal: [out[0] * normal[0], normal[1], out[1] * normal[0]] as const }) }
  })
}

/** Its concrete, a hair over the plain one, on the floors that get into the picture. */
function* concrete(): Turns<THREE.BufferGeometry[]> {
  const over = 0.006, parts: THREE.BufferGeometry[] = [], quarter = [0, 0.38, 0.71, 0.92, 1].map((_, k): Two => [Math.sin((k * Math.PI) / 8), Math.cos((k * Math.PI) / 8)])
  const along = posts(FRONT)
  for (const floor of [TENTH, TENTH + 1, TENTH - 1, TENTH + 2]) {
    const y1 = rim(floor), y0 = y1 - BELT
    parts.push(sweep(along, CONCRETE, () => [
      [-0.28, y0 - over, [0, -1]],
      ...quarter.map(([a, b]): Section[number] => [a * (ROUND + over) - ROUND, y0 + ROUND - b * (ROUND + over), [a, -b]]),
      ...quarter.map(([a, b]): Section[number] => [b * (ROUND + over) - ROUND, y1 - ROUND + a * (ROUND + over), [b, a]]),
      [-THICK - over, y1 + over, [0, 1]], [-THICK - over, y1 + over, [-1, 0]], [-THICK - over, y1 - SILL, [-1, 0]],
    ]))
    yield
  }
  return parts
}

/** The rail of a floor, and the night's snow on it: as thick as three fingers, uneven, over its edge here and there, and none where they lean. */
function* rail(snowy: boolean, floor: number): Turns<THREE.BufferGeometry[]> {
  const mine = floor === TENTH, top = rim(floor), shift = floor * 31.7, d0 = -0.05, d1 = -0.16, y1 = top + 0.078, cut = 0.012
  const wood = sweep(posts(FRONT), WOOD, () => ([[d0, top, 1, 0], [d0, y1 - cut, 1, 0], [d0 - cut, y1, 0, 1], [d1 + cut, y1, 0, 1], [d1, y1 - cut, -1, 0], [d1, top, -1, 0]] as const).map(([d, y, a, b]) => [d, y, [a, b]]))
  yield
  if (!snowy) return [wood]
  const along = posts(FRONT, (l) => (!mine ? 0.2 : l > 7 ? 0.031 : 0.12))
  const big = wave(3), small = wave(5), tiny = wave(7), front = wave(11), back = wave(13), slip = wave(17), melt = wave(19)
  /** 0 where a hand has been. */
  const left = ({ at }: Post): number => { const [u, v] = at(0); return !mine || v < 20.7 ? 1 : HANDS.reduce((least, hand) => Math.min(least, Math.min(1, Math.max(0, (Math.abs(u - hand) - 0.13 - 0.05 * small(u * 9)) / 0.12))), 1) }
  const across = [-1, -0.94, -0.8, -0.55, -0.2, 0.2, 0.55, 0.8, 0.94, 1]
  const cap = sweep(along, SNOW, (post) => {
    const s = post.what[0] + shift, much = left(post), high = much * (0.02 + 0.034 * big(s * 1.7) + 0.013 * small(s * 7) + 0.005 * tiny(s * 24))
    return across.map((c) => {
      const side = c > 0 ? front : back, wide = (0.05 + 0.012 * side(s * 5) + 0.005 * tiny(s * 19 + c)) * (0.55 + 0.45 * much), fall = Math.abs(c) === 1 ? much * (0.004 + 0.03 * side(s * 3.1 + 40) ** 2) + 0.014 * (1 - much) : 0
      return [-0.105 + c * wide, y1 - 0.004 + (Math.abs(c) === 1 ? -fall : high * (1 - Math.abs(c) ** 3) ** 0.6 * (1 + 0.12 * (small(s * 11 + c * 3) - 0.5)) - 0.012 * (1 - much))]
    })
  })
  yield
  // What fell before the rail, on the top of the concrete: it leans on the wood and hangs over the edge.
  const lip = sweep(along, SNOW, ({ what: [far] }) => {
    const s = far + shift
    const deep = 0.010 + 0.026 * melt(s * 2.3) + 0.008 * tiny(s * 17), edge = 0.030 * slip(s * 3.3) ** 2.4 + 0.016 * slip(s * 11 + 7) ** 2 + 0.005 * tiny(s * 29)
    return [[-0.052, top + deep], [-0.036, top + deep * 0.93], [-0.018, top + deep * 0.7 - 0.002], [-0.001, top - 0.004 + deep * 0.2], [0.012 + 0.005 * tiny(s * 13), top - 0.018 - edge * 0.45], [0.012, top - 0.022 - edge], [0.002, top - 0.032 - edge]]
  })
  yield
  if (!mine) return [wood, cap, lip]
  // And behind it, up to the inner edge.
  const inside = sweep(along, SNOW, ({ what: [s] }) => { const deep = 0.02 + 0.025 * melt(s * 1.9 + 50); return [[-0.155, top + deep], [-0.178, top + deep * 0.85], [-0.202, top + deep * 0.35], [-0.212, top - 0.02 - 0.03 * slip(s * 2.7 + 20) ** 2], [-0.204, top - 0.035 - 0.03 * slip(s * 2.7 + 20) ** 2]] })
  return [wood, cap, lip, inside]
}

interface Lamp { at: V3; out: Two }
/** What the lamps of a stretch leave on a point of it, and which of them is the nearest. */
function glow(lamps: readonly Lamp[], [x, y, z]: V3): { lit: number; nearest: V3 } {
  let lit = 0, least = Infinity, nearest: V3 = [0, 0, 0]
  for (const { at } of lamps) { const far = (at[0] - x) ** 2 + (at[1] - y) ** 2 + (at[2] - z) ** 2; lit += 1 / (1 + far * 420); if (far < least) { least = far; nearest = at } }
  return { lit, nearest }
}

/** A twig: needles all round a stem that bends, the last ones closing over its tip. */
const LONG = 0.135
function twig(): THREE.BufferGeometry {
  const at: number[] = [], normal: number[] = [], random = seeded(31), many = 38
  const tri = (a: V3, b: V3, c: V3, n: V3): void => { at.push(...a, ...b, ...c); normal.push(...n, ...n, ...n) }
  for (const [a, b] of [[1, 0], [0, 1]] as const) tri([-0.002 * a, 0, -0.002 * b], [0.002 * a, 0, 0.002 * b], [0, LONG, 0], [b, 0, a])
  for (let i = 0; i < many; i += 1) {
    const t = i / (many - 1), y = 0.008 + (LONG - 0.012) * t, turn = i * 2.4 + random() * 0.5, open = 1.05 - 0.55 * t ** 3 + (random() - 0.5) * 0.25, l = (0.037 - 0.012 * t * t) * (0.85 + 0.3 * random()), w = 0.0018
    const c = Math.cos(turn), s = Math.sin(turn), r = Math.sin(open) * l, up = Math.cos(open) * l
    tri([-s * w, y, c * w], [s * w, y, -c * w], [c * r, y + up, s * r], [-c * Math.cos(open), Math.sin(open), -s * Math.cos(open)])
  }
  const one = new THREE.BufferGeometry()
  one.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  one.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  return one
}

/** Ribbon of velvet: two loops that open from the knot, and two tails that end in a swallow's. */
function bow(centre: V3, [ou, ov]: Two, size: number, lit: number): THREE.BufferGeometry[] {
  const place = (x: number, y: number, z: number): V3 => [centre[0] + (ov * x + ou * z) * size, centre[1] + y * size, centre[2] + (-ou * x + ov * z) * size], parts: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    parts.push(sheet(19, 6, (i, j) => {
      const q = i / 18, a = q * Math.PI, c = (j / 5) * 2 - 1, r = Math.sin(a), wide = 0.13 + 0.25 * r ** 0.75, x = 0.62 * r ** 0.9
      // Out before the knot, round, and back behind it; the loop is higher at its end and heavy.
      return { at: place(s * (x - 0.05 * r * c * c), 0.16 * r - 0.1 * r * r + c * wide * 0.62 + 0.02 * Math.sin(c * 5 + q * 6), 0.1 + 0.2 * Math.cos(a) * r ** 0.6 + 0.05 * r - 0.05 * c * c * r), what: [made(VELVET), q, c, 0.35 + 0.65 * r], lit }
    }))
    parts.push(sheet(13, 6, (i, j) => {
      const q = i / 12, c = (j / 5) * 2 - 1, wide = 0.05 + 0.11 * Math.min(1, q * 2.2)
      return { at: place(s * (0.05 + 0.36 * q - 0.1 * q * q) + c * wide, -0.06 - 1.06 * q + (i === 12 ? 0.13 * (Math.abs(c) - 1) * -1 : 0) + 0.03 * c * s, 0.12 + 0.05 * Math.sin(q * 7 + s) + 0.03 * Math.sin(c * 2.4 + q * 5)), what: [made(VELVET), 1 + q, c, 0.55 + 0.45 * q], lit }
    }))
  }
  parts.push(solid(ball(0.105 * size, 12, 9), [made(VELVET), 2.2, 0, 1], () => lit, new THREE.Matrix4().makeRotationY(Math.atan2(ou, ov)).premultiply(new THREE.Matrix4().makeTranslation(...place(0, 0, 0.27))).multiply(new THREE.Matrix4().makeScale(0.85, 1.15, 0.7))))
  return parts
}

const WREATH: V3 = [1.15, TOP - 0.86, 21.02]
/** What hangs from the hooks: twigs, balls, bows, snow and lamps. */
function* garland(): Turns<{ parts: THREE.BufferGeometry[]; twigs: { move: THREE.Matrix4; own: Four; lamp: V3 }[]; lamps: Lamp[]; few: number }> {
  const parts: THREE.BufferGeometry[] = [], twigs: { move: THREE.Matrix4; own: Four; lamp: V3 }[] = [], lamps: Lamp[] = [], random = seeded(1010), snowed = wave(23), lumps = wave(29), some = (much: number): number => (random() - 0.5) * much
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), up = new THREE.Vector3()
  /** A stretch of bough: `at` its middle, from 0 to 1. */
  function* bough(at: (t: number) => V3, [ou, ov]: Two, length: number, fine: boolean, thick: number, seed: number): Turns<Lamp[]> {
    const way = (t: number): THREE.Vector3 => { const a = at(t - 0.004), b = at(t + 0.004); return new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize() }
    /** A place round it: 0 towards the street, a quarter of a turn on top. */
    const round = (t: number, turn: number, r: number): V3 => { const c = at(t), w = way(t); up.set(ou, 0, ov).cross(w); if (up.y < 0 && Math.abs(w.y) < 0.9) up.negate(); const a = Math.cos(turn) * r, b = Math.sin(turn) * r; return [c[0] + ou * a + up.x * b, c[1] + up.y * b, c[2] + ov * a + up.z * b] }
    const own: Lamp[] = [], bulbs = Math.round(length / (fine ? 0.062 : 0.1))
    for (let k = 0; k < bulbs; k += 1) own.push({ at: round((k + 0.5 + some(0.7)) / bulbs, some(3.2) + 0.1, thick * (0.62 + 0.34 * random())), out: [ou, ov] })
    lamps.push(...own)
    const many = Math.round(length * (fine ? 164 : 44))
    for (let k = 0; k < many; k += 1) {
      const t = (k + random()) / many, turn = random() < 0.56 ? some(2.2) + 0.1 : some(4.4) + 0.2, a = round(t, turn, 0.004 + 0.03 * random()), b = round(t, turn, 1.012), along = way(t)
      y.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).multiplyScalar(0.5 + 0.35 * random()).addScaledVector(along, (random() < 0.5 ? -1 : 1) * (0.55 + 0.35 * random()))
      y.y -= 0.12
      y.normalize()
      x.set(some(1), some(1), some(1)).cross(y).normalize()
      z.crossVectors(x, y)
      const size = (fine ? 0.82 + 0.35 * random() : 1.1 + 0.4 * random()) * (thick / 0.12), tip: V3 = [a[0] + y.x * LONG * size * 0.7, a[1] + y.y * LONG * size * 0.7, a[2] + y.z * LONG * size * 0.7], { lit, nearest } = glow(own, tip)
      const move = new THREE.Matrix4().makeBasis(x.multiplyScalar(size), y.multiplyScalar(size), z.multiplyScalar(size)).setPosition(...a)
      // The snow lies in patches, as much as it has been shaken.
      twigs.push({ move, own: [lit, Math.min(1, Math.max(0, snowed((seed + t) * length * 2.6) * 2.6 - 0.75)), random(), Math.sin(turn)], lamp: nearest })
    }
    yield
    const steps = Math.ceil(length / 0.09)
    parts.push(sheet(steps + 1, 6, (i, j) => { const p = round(i / steps, (j / 5) * Math.PI * 2, thick * 0.03); return { at: p, what: [made(STEM), 0, 0, 0], lit: 0 } }))
    // Handfuls of it on top.
    const fines = Math.ceil(length / (fine ? 0.026 : 0.06)), wide = 9
    parts.push(sheet(fines + 1, wide, (i, j) => {
      const t = i / fines, s = (seed + t) * length, deep = Math.min(1, Math.max(0, snowed(s * 2.6) * 2.2 - 0.95)) * Math.max(0, 1 - 1.3 * Math.abs(way(t).y)) * Math.min(1, 9 * Math.min(t, 1 - t)) * (0.7 + 0.6 * lumps(s * 21 + 5)), c = (j / (wide - 1)) * 2 - 1, edge = 1 - Math.abs(c) ** 2.5
      const turn = Math.PI / 2 + 0.12 + c * (0.5 + 0.55 * deep + 0.25 * (lumps(s * 13 + j * 3.7) - 0.5)), p = round(t, turn, thick * (0.04 + deep * (0.78 + 0.3 * edge) + 0.12 * deep * (lumps(s * 17 + j * 5.1) - 0.5)))
      return { at: p, what: [made(SNOW), s, 0, 0], lit: deep > 0.05 ? glow(own, p).lit * 0.8 : 0 }
    }))
    yield
    return own
  }
  const hung = (at: V3, r: number, red: boolean, own: readonly Lamp[], fine: boolean): void => {
    const lit = (p: THREE.Vector3): number => glow(own, [p.x, p.y, p.z]).lit
    parts.push(solid(ball(r, fine ? 15 : 9, fine ? 10 : 6), [made(GLASS_BALL), red ? 1 : 0, random(), 0], lit, new THREE.Matrix4().makeTranslation(...at)))
    if (fine) parts.push(solid(new THREE.CylinderGeometry(r * 0.24, r * 0.27, r * 0.34, 9), [made(GILT), 0, 0, 0], lit, new THREE.Matrix4().makeRotationZ(some(0.4)).setPosition(at[0], at[1] + r * 1.08, at[2])))
  }
  let seed = 0
  let few = 0
  const before = (one: Swag): boolean => one.out[1] > 0.5 && one.at(0.5)[2] > 20.5
  for (const swag of swags(HIGH.slice(11, 17), 0.1).filter(isNear).sort((a, b) => Number(before(b)) - Number(before(a)) || b.at(0.5)[0] - a.at(0.5)[0])) {
    const { at, length, out, bow: tied } = swag, fine = before(swag)
    // What follows is behind the corner for whoever is up there.
    if (at(0.5)[0] < -1 && !few) few = twigs.length
    const own = yield* bough(at, out, length, fine, 0.125, seed += 1), balls = fine ? 7 : 4
    for (let k = 0; k < balls; k += 1) {
      const t = (k + 0.5 + some(0.5)) / balls, r = 0.026 + 0.016 * random(), c = at(t), away = 0.075 + 0.02 * random()
      hung([c[0] + out[0] * away, c[1] - 0.035 - 0.055 * random(), c[2] + out[1] * away], r, k % 2 === 0, own, fine)
    }
    if (tied) { const c = at(0); parts.push(...bow([c[0] + out[0] * 0.06, c[1] - 0.01, c[2] + out[1] * 0.06], out, 0.29, 1)) }
    yield
  }
  // The wreath, that is one more bough whose end is its beginning.
  const ring = (t: number): V3 => { const a = t * Math.PI * 2; return [WREATH[0] + Math.sin(a) * 0.42, WREATH[1] + Math.cos(a) * 0.42, WREATH[2]] }, own = yield* bough(ring, [0, 1], 2.64, false, 0.13, 40)
  for (let k = 0; k < 9; k += 1) { const c = ring((k + 0.5) / 9); hung([c[0], c[1], c[2] + 0.1], 0.036 + 0.01 * random(), k % 3 !== 0, own, false) }
  parts.push(...bow([WREATH[0], WREATH[1] - 0.4, WREATH[2] + 0.09], [0, 1], 0.42, 1))
  return { parts, twigs, lamps, few }
}

/** In one mesh what stands still, in another the twigs, and their lamps. Nothing of it is drawn from afar. */
export function* buildBalcony({ festive, shared, materials, still }: ExtraHost): Turns<{ object: THREE.Group; seen(far: number): boolean }> {
  const object = new THREE.Group(), uniforms = { ...shared, uFestive: { value: festive ? 1 : 0 }, uWind: { value: still ? 0 : 1 } }
  const [x, z] = spot([0, 0]), [x1, z1] = spot([1, 0]), move = new THREE.Matrix4().makeBasis(new THREE.Vector3(x1 - x, 0, z1 - z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(z - z1, 0, x1 - x)).setPosition(x, 0, z)
  const parts = [...(yield* concrete()), ...(yield* rail(festive, TENTH)), ...(yield* rail(festive, TENTH + 1)), ...(yield* rail(festive, TENTH - 1))]
  yield
  const hung = festive ? yield* garland() : null
  if (hung) parts.push(...hung.parts)
  yield
  const whole = weld(parts)
  const door = sheet(2, 2, (i, j) => { const u = i ? DOOR.to : DOOR.from, y = j * DOOR.high; return { at: [u, FLOOR + y, DOOR.wall + 0.024], normal: [0, 0, 1], what: [made(CURTAIN), u, y, 0], lit: 0 } })
  for (const [geometry, skin] of [[whole, SKIN(TOP, SAG)], [door, DOOR_FRAGMENT]] as const) {
    // Measured before it is handed over: whoever sends it ahead (`arrivals.ts`) asks for that when its corners are gone.
    geometry.computeBoundingSphere()
    const mesh = new THREE.Mesh(handOver(geometry), new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: `${COMMON}${skin}${OUTPUT}}`, side: THREE.DoubleSide, uniforms }))
    // Before the plain stone, that then need not be painted where this covers it.
    mesh.renderOrder = -1
    object.add(mesh)
  }
  yield
  if (hung) {
    const one = twig(), { twigs } = hung, needles = new THREE.InstancedMesh(one, new THREE.ShaderMaterial({ vertexShader: TWIG_VERTEX, fragmentShader: `${COMMON}${TWIG_FRAGMENT}${OUTPUT}}`, side: THREE.DoubleSide, uniforms }), twigs.length)
    one.setAttribute('aOwn', new THREE.InstancedBufferAttribute(new Float32Array(twigs.flatMap(({ own }) => own)), 4))
    one.setAttribute('aLamp', new THREE.InstancedBufferAttribute(new Float32Array(twigs.flatMap(({ lamp }) => lamp)), 3))
    twigs.forEach(({ move: to }, i) => needles.setMatrixAt(i, to))
    needles.computeBoundingSphere()
    object.add(needles)
    yield
    // In the city's own coordinates, as their material takes them.
    const random = seeded(12), rows = hung.lamps.flatMap(({ at: [u, y, v], out }) => { const [a, b] = spot([u + out[0] * 0.004, v + out[1] * 0.004]); return [a, y, b, 1.5, 0.9, 0.38, 0.13, 0.22, random() * 6.28] })
    const buffer = new THREE.InterleavedBuffer(new Float32Array(rows), 9), cloud = new THREE.BufferGeometry()
    for (const [name, size, at] of [['position', 3, 0], ['aBulb', 4, 3], ['aBlink', 2, 7]] as const) cloud.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, at))
    cloud.computeBoundingSphere()
    const points = new THREE.Points(cloud, materials.bulb)
    points.renderOrder = 10
    object.add(points)
  }
  for (const child of object.children) { if (!(child instanceof THREE.Points)) child.matrix.copy(move); child.matrixAutoUpdate = false }
  object.visible = false
  return {
    object,
    seen(far) {
      const near = far < NEAR, needles = object.children[2] as THREE.InstancedMesh | undefined
      object.visible = near
      if (needles && hung) needles.count = far < 9 ? hung.few : hung.twigs.length
      return near
    },
  }
}
