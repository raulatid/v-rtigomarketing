/** What a sculptor adds to a wall: saints, leaves, clouds, medallions. All in the frame of the mason: `u` along, `y` up, `d` out. */
import type { Paint } from './paint'

type Local = readonly [number, number, number]
type Four<T> = readonly [T, T, T, T]
/** What a sculptor asks of the mason they work for (`mason.ts`). */
interface Mason {
  least: 0 | 1 | 2
  random(): number
  quad(a: Local, b: Local, c: Local, d: Local, p: Paint, tone?: number | Four<number>, shade?: number | Four<number>, normals?: Four<Local>): void
  panel(u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, tone?: number, shade?: number): void
  ring(u: number, y: number, r: number, width: number, d0: number, d1: number, p: Paint): void
  palmette(u: number, y: number, h: number, d: number, p: Paint, leaves?: number): void
}
const TAU = Math.PI * 2
/** Carved from one block: stone of no tone shows no joints. */
const whole = (p: Paint): number => (p.kind === 0 ? 0 : 0.5)
const unit = (x: number, y: number, z: number): Local => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }

/** Skin over a stack of rings, each a list of points and where they look. */
function skin(m: Mason, rings: readonly (readonly { at: Local; n: Local; shade: number }[])[], p: Paint): void {
  for (let j = 0; j + 1 < rings.length; j += 1) {
    const low = rings[j]!, high = rings[j + 1]!
    for (let k = 0; k < low.length; k += 1) {
      const i = (k + 1) % low.length, [a, b, c, d] = [low[i]!, low[k]!, high[k]!, high[i]!]
      m.quad(a.at, b.at, c.at, d.at, p, whole(p), [a.shade, b.shade, c.shade, d.shade], [a.n, b.n, c.n, d.n])
    }
  }
}
/** An arm, a leg, a staff. */
export function limb(m: Mason, a: Local, b: Local, r0: number, r1: number, p: Paint, sides = 5): void {
  const way = unit(b[0] - a[0], b[1] - a[1], b[2] - a[2]), s = unit(way[1], -way[0], 0.001), t: Local = [way[1] * s[2] - way[2] * s[1], way[2] * s[0] - way[0] * s[2], way[0] * s[1] - way[1] * s[0]]
  const ring = (c: Local, r: number) => Array.from({ length: sides }, (_, k) => { const q = (-k / sides) * TAU, x = Math.cos(q), y = Math.sin(q), n: Local = [s[0] * x + t[0] * y, s[1] * x + t[1] * y, s[2] * x + t[2] * y]; return { at: [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r] as Local, n, shade: 1 } })
  skin(m, [ring(a, r0), ring(b, r1)], p)
}

/** Height, half width, half depth, how far the folds go in: a standing figure in a cloak, from the hem to the neck. */
const CLOAK = [[0, 0.165, 0.13, 0.2], [0.12, 0.15, 0.12, 0.2], [0.34, 0.14, 0.115, 0.16], [0.5, 0.135, 0.105, 0.1], [0.64, 0.145, 0.105, 0.07], [0.755, 0.15, 0.095, 0.03], [0.81, 0.105, 0.075, 0], [0.85, 0.036, 0.036, 0]] as const
/** Someone in stone, `h` high: the weight on one leg, a hand on the breast and the other holding something. `lean` tips the head. */
export function statue(m: Mason, u: number, y: number, d: number, h: number, p: Paint): void {
  const side = m.random() < 0.5 ? -1 : 1, turn = m.random() * TAU, sides = 14
  const sway = (t: number): number => side * h * 0.028 * Math.sin(t * Math.PI * 1.15)
  skin(m, CLOAK.map(([t, w, deep, fold]) => Array.from({ length: sides }, (_, k) => {
    const a = (k / sides) * TAU, c = Math.cos(a), s = Math.sin(a), wave = Math.cos(a * 6 + turn + t * 3 * side), r = 1 - fold * (0.5 - 0.5 * wave)
    return { at: [u + sway(t) + c * w * h * r, y + t * h, d + s * deep * h * r] as Local, n: unit(c + fold * 1.6 * Math.sin(a * 6 + turn + t * 3 * side) * s, 0.06, s - fold * 1.6 * Math.sin(a * 6 + turn + t * 3 * side) * c), shade: 1 - fold * 1.9 * (0.5 - 0.5 * wave) }
  })), p)
  const x = u + sway(0.85), head = 0.062 * h, tone = whole(p)
  // Head, hair and beard are one egg, a little bowed.
  for (const [r, up, out, tall] of [[1, 0.905, 0.012, 1.32], [0.98, 0.925, -0.012, 1.15]] as const) {
    const rings = [-1, -0.6, 0, 0.6, 1].map((t) => Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * TAU, c = Math.cos(a), s = Math.sin(a), q = Math.sqrt(1 - t * t); return { at: [x + side * h * 0.008 + c * q * head * r, y + up * h + t * head * tall * r, d + out * h + s * q * head * r] as Local, n: unit(c * q, t, s * q), shade: 0.8 + 0.2 * t } }))
    skin(m, rings, p)
  }
  for (const e of [-1, 1]) {
    const from: Local = [x + e * h * 0.13, y + h * 0.755, d], elbow: Local = [x + e * h * (e === side ? 0.185 : 0.165), y + h * 0.6, d + h * 0.04], hand: Local = e === side ? [x + e * h * 0.16, y + h * 0.69, d + h * 0.15] : [x + e * h * 0.03, y + h * 0.66, d + h * 0.125]
    limb(m, from, elbow, h * 0.042, h * 0.036, p)
    limb(m, elbow, hand, h * 0.036, h * 0.02, p)
  }
  // The end of the cloak, thrown over an arm.
  const fall = x + side * h * 0.165
  for (const [o, z] of [[-0.03, 0.09], [0.02, 0.11]] as const) m.quad([fall + (o - 0.03) * h, y + h * 0.22, d + z * h * 0.8], [fall + (o + 0.025) * h, y + h * 0.27, d + z * h * 0.7], [fall + (o + 0.02) * h, y + h * 0.63, d + z * h], [fall + (o - 0.03) * h, y + h * 0.63, d + z * h], p, tone, [0.75, 0.6, 0.85, 1])
}

/** A leaf of acanthus lying on a wall: broad, its tip round and rolled, soft across. */
export function leaf(m: Mason, u: number, y: number, angle: number, long: number, wide: number, d: number, p: Paint, curl: number, shade = 1): void {
  const tone = whole(p), steps = [[0, 0.32, 0.05, 0.72], [0.42, 0.52, 0.11, 0.88], [0.82, 0.46, 0.13, 1], [1, 0.24, 0.06, 0.95]] as const
  let x = u, h = y, a = angle
  const ribs = steps.map(([t, w, out, light], i) => {
    const c = Math.cos(a), s = Math.sin(a), rib = { x, h, c, s, w: w * wide, out: d + out * long, light: light * shade }
    const go = ((steps[i + 1]?.[0] ?? 1) - t) * long
    x += c * go; h += s * go; a += curl / 3
    return rib
  })
  for (let i = 0; i < 3; i += 1) {
    const r = ribs[i]!, q = ribs[i + 1]!
    for (const e of [-1, 1]) {
      const edge = (b: typeof r): Local => [b.x - b.s * b.w * e, b.h + b.c * b.w * e, d + 0.008], n = (b: typeof r): Local => unit(-b.s * e * 0.5, b.c * e * 0.5, 0.86), up = unit(0, 0.12, 1)
      const [c0, c1, e0, e1]: Local[] = [[r.x, r.h, r.out], [q.x, q.h, q.out], edge(r), edge(q)] as Local[]
      if (e > 0) m.quad(c0!, c1!, e1!, e0!, p, tone, [r.light, q.light, q.light * 0.74, r.light * 0.74], [up, up, n(q), n(r)])
      else m.quad(e0!, e1!, c1!, c0!, p, tone, [r.light * 0.74, q.light * 0.74, q.light, r.light], [n(r), n(q), up, up])
    }
  }
}
/** A swelling of the stone: a cloud, a boss, the oval of a shield. */
export function boss(m: Mason, u: number, y: number, rw: number, rh: number, d: number, deep: number, p: Paint, sides = 9): void {
  const ring = (t: number) => Array.from({ length: sides }, (_, k) => { const a = (-k / sides) * TAU, c = Math.cos(a), s = Math.sin(a), q = Math.cos(t); return { at: [u + c * q * rw, y + s * q * rh, d + Math.sin(t) * deep] as Local, n: unit((c * q) / rw, (s * q) / rh, Math.sin(t) / deep), shade: 0.6 + 0.4 * Math.sin(Math.min(1.4, t * 1.6 + 0.2)) } })
  skin(m, [ring(0), ring(0.55), ring(1.05), ring(1.5)], p)
}
/** Clouds heaped on a wall, wider than high at the foot. */
export function clouds(m: Mason, u: number, y: number, w: number, h: number, d: number, p: Paint, n = 9): void {
  for (let i = 0; i < n; i += 1) {
    const a = (i * 0.618 * TAU) % TAU, q = Math.sqrt((i + 0.4) / n), r = (Math.sqrt((w * h) / n) * (0.55 + 0.25 * m.random()))
    boss(m, u + Math.cos(a) * q * (w / 2 - r * 0.6), y + Math.sin(a) * q * (h / 2 - r * 0.45), r * 1.15, r * 0.8, d, r * (0.75 - 0.35 * q), p, 8)
  }
}
/** Leaves in two rows round an oval, or along a stem where there is only room for that. */
export function relief(m: Mason, u: number, y: number, w: number, h: number, d: number, p: Paint, lobes = 14): void {
  const long = Math.max(w, h), short = Math.min(w, h)
  if (long > short * 1.7) {
    // A garland: hanging by its two ends where there is width, straight down where there is height, thicker in the middle.
    const up = h > w, n = Math.max(3, Math.round(long / short / 0.42)), at = (i: number): readonly [number, number, number] => {
      const t = (2 * (i + 0.5)) / n - 1, fat = 0.62 + 0.38 * (1 - t * t)
      return up ? [u, y - (t * h) / 2, fat] : [u + (t * (w - short * 0.4)) / 2, y + h * (0.62 * t * t - 0.3), fat]
    }
    for (let i = 0; i < n; i += 1) {
      const [cu, cy, fat] = at(i), t = (i + 0.5) / n - 0.5, way = up ? -Math.PI / 2 : t >= 0 ? 0.5 * t : Math.PI + 0.5 * t
      for (const e of [-1, 1]) leaf(m, cu, cy, way + e * 1.05, short * 0.46 * fat, short * 0.4 * fat, d, p, -e * 0.9)
      boss(m, cu, cy, short * 0.2 * fat, short * 0.2 * fat, d + short * 0.04, short * 0.16, p, 7)
    }
    return
  }
  const n = Math.max(7, Math.min(13, lobes))
  for (const [count, from, reach, lift, shade] of [[n, 0.2, 0.36, 0, 0.8], [n - 2, 0.14, 0.27, 0.035, 1]] as const) for (let i = 0; i < count; i += 1) {
    const a = ((i + (lift ? 0 : 0.5)) / count) * TAU + Math.PI / 2, c = Math.cos(a), s = Math.sin(a)
    leaf(m, u + c * w * from, y + s * h * from, Math.atan2(s * h, c * w), Math.hypot(c * w, s * h) * reach, (TAU * (from + reach * 0.5) * (w + h) * 0.32) / count, d + lift * short, p, (c > 0 ? -1 : 1) * 0.7, shade)
  }
  boss(m, u, y, w * 0.21, h * 0.24, d + short * 0.05, short * 0.13, p, 14)
  boss(m, u, y, w * 0.13, h * 0.16, d + short * 0.15, short * 0.07, p, 12)
}
/** A round of mouldings with a flower in the middle, or, stretched, the frame of a medallion. */
export function rosette(m: Mason, u: number, y: number, rx: number, ry: number, d: number, p: Paint, flower: boolean | Paint = true): void {
  const n = 20, rings = [[1, 0], [0.96, 0.16], [0.84, 0.18], [0.76, 0.07], [0.7, 0.05]] as const, r = Math.min(rx, ry)
  for (let i = 0; i + 1 < rings.length; i += 1) for (let k = 0; k < n; k += 1) {
    const [q0, o0] = rings[i]!, [q1, o1] = rings[i + 1]!, at = (q: number, o: number, j: number): Local => { const a = (j / n) * TAU; return [u + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, d + o * r] }
    m.quad(at(q0, o0, k), at(q0, o0, k + 1), at(q1, o1, k + 1), at(q1, o1, k), p, whole(p), i === 2 ? 0.7 : 1)
  }
  const back = typeof flower === 'object' ? flower : p
  for (let k = 0; k < n; k += 2) { const at = (j: number): Local => { const a = (j / n) * TAU; return [u + Math.cos(a) * rx * 0.7, y + Math.sin(a) * ry * 0.7, d + 0.05 * r] }; m.quad([u, y, d + 0.05 * r], at(k), at(k + 1), at(k + 2), back, whole(back), 0.75) }
  if (flower !== true) return
  for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU; leaf(m, u + Math.cos(a) * rx * 0.1, y + Math.sin(a) * ry * 0.1, a, r * 0.5, r * 0.38, d + 0.05 * r, p, 0) }
  boss(m, u, y, rx * 0.16, ry * 0.16, d + 0.1 * r, r * 0.16, p, 8)
}
/** One of those that hold up shields and look on from the clouds: leaning to the other side of `side`, skirts and wings behind. */
export function angel(m: Mason, u: number, y: number, h: number, d: number, side: number, p: Paint): void {
  const hip: Local = [u, y + h * 0.4, d + h * 0.1], neck: Local = [u - side * h * 0.13, y + h * 0.74, d + h * 0.15], knee: Local = [u + side * h * 0.22, y + h * 0.2, d + h * 0.12]
  limb(m, hip, neck, h * 0.12, h * 0.1, p, 8)
  // Shoulders, and the skirts that widen down to the hem.
  boss(m, neck[0], neck[1] - h * 0.02, h * 0.13, h * 0.08, d + h * 0.1, h * 0.12, p, 8)
  limb(m, hip, knee, h * 0.13, h * 0.15, p, 8)
  limb(m, knee, [knee[0] + side * h * 0.2, knee[1] - h * 0.1, d + h * 0.06], h * 0.15, h * 0.1, p, 8)
  for (const [a, l] of [[-0.55, 0.5], [-0.95, 0.42]] as const) leaf(m, hip[0], hip[1], side > 0 ? a : Math.PI - a, h * l, h * 0.26, d + h * 0.14, p, side * 0.4, 0.85)
  boss(m, neck[0] - side * h * 0.03, neck[1] + h * 0.13, h * 0.07, h * 0.09, d + h * 0.09, h * 0.1, p, 8)
  limb(m, [neck[0] - side * h * 0.08, neck[1] - h * 0.03, d + h * 0.17], [neck[0] - side * h * 0.22, neck[1] - h * 0.13, d + h * 0.22], h * 0.045, h * 0.035, p)
  limb(m, [neck[0] - side * h * 0.22, neck[1] - h * 0.13, d + h * 0.22], [neck[0] - side * h * 0.34, neck[1] + h * 0.02, d + h * 0.2], h * 0.035, h * 0.022, p)
  // A wing folded up along the back, its feathers one over another.
  for (const [a, l, z] of [[0.75, 0.5, 0.01], [1.05, 0.58, 0.03], [1.35, 0.52, 0.05]] as const) leaf(m, neck[0] + side * h * 0.05, neck[1] - h * 0.12, side > 0 ? a : Math.PI - a, h * l, h * 0.2, d + z * h, p, side * 0.35, 0.8 + z * 4)
}
/** The two rows of acanthus of a Corinthian capital, bent out at the tip, and the scrolls under its corners. */
export function acanthus(m: Mason, u: number, d: number, y: number, r: number, h: number, p: Paint): void {
  const tone = whole(p), n = 8
  for (const [row, from, tall] of [[0, 0, 0.42], [1, 0.12, 0.66]] as const) for (let k = 0; k < n; k += 1) {
    const a = ((k + row / 2) / n) * TAU, c = Math.cos(a), s = Math.sin(a), w = r * (row ? 0.3 : 0.36)
    if (s < -0.5) continue // against the wall
    const at = (t: number, out: number, side: number): Local => [u + c * r * out - s * side, y + h * t, d + s * r * out + c * side], up = unit(c, 0.1, s), down = unit(c, 0.28, s)
    const mid = from + (tall - from) * 0.72
    m.quad(at(from, 1.02, w), at(from, 1.02, -w), at(mid, 1.12, -w * 0.9), at(mid, 1.12, w * 0.9), p, tone, [0.55, 0.55, 0.9, 0.9], [up, up, up, up])
    m.quad(at(mid, 1.12, w * 0.9), at(mid, 1.12, -w * 0.9), at(tall, 1.36, -w * 0.4), at(tall, 1.36, w * 0.4), p, tone, [0.9, 0.9, 1, 1], [up, up, down, down])
  }
  for (const [x, z] of [[-1, 1], [1, 1]] as const) boss(m, u + x * r * 1.12, y + h * 0.74, r * 0.24, r * 0.26, d + z * r * 1.02, r * 0.3, p, 8)
}
/** A leaf of a great door, clad in plates of metal with rows of studs, and its knocker. */
export function studded(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, side: number): void {
  const least = m.least, w = u1 - u0, h = y1 - y0
  m.panel(u0, u1, y0, y1, d, p)
  m.least = 2
  const stud = (u: number, y: number): void => { const r = 0.055, at: Local[] = [[u - r, y, d], [u, y - r, d], [u + r, y, d], [u, y + r, d]], top: Local = [u, y, d + 0.06]; for (let k = 0; k < 4; k += 1) { const a = at[k]!, b = at[(k + 1) % 4]!; m.quad(a, b, top, top, p, 0.5, 1.6) } }
  const rows = Math.round(h / 0.36), bands = [0, Math.round(rows * 0.3), Math.round(rows * 0.66), rows - 1]
  for (let j = 0; j < rows; j += 1) for (const u of bands.includes(j) ? [0.1, 0.3, 0.5, 0.7, 0.9] : [0.1, 0.9]) stud(u0 + w * u, y0 + (j + 0.5) * (h / rows))
  m.ring(side > 0 ? u0 + w * 0.34 : u1 - w * 0.34, y0 + Math.min(4.2, h * 0.52), 0.17, 0.05, d, d + 0.08, p)
  m.least = least
}
/** A ridge of stone along a line, each point with half its width. */
function cord(m: Mason, line: readonly Local[], d: number, p: Paint, rise = 0.9): void {
  const tone = whole(p)
  for (let i = 0; i + 1 < line.length; i += 1) {
    const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l
    for (const e of [-1, 1]) {
      const n = unit(-s * e * 0.8, c * e * 0.8, 0.6), crest = (q: Local): Local => [q[0], q[1], d + q[2] * rise], edge = (q: Local): Local => [q[0] - s * q[2] * e, q[1] + c * q[2] * e, d]
      if (e > 0) m.quad(crest(a), crest(b), edge(b), edge(a), p, tone, [1, 1, 0.55, 0.55], [n, n, n, n])
      else m.quad(edge(a), edge(b), crest(b), crest(a), p, tone, [0.55, 0.55, 1, 1], [n, n, n, n])
    }
  }
}
/** A volute: it leaves at `start` and winds in, `hand` 1 to the left. */
export function scroll(m: Mason, u: number, y: number, r: number, start: number, hand: number, d: number, p: Paint): void {
  const steps = 9
  cord(m, Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, a = start + hand * t * 8.2, q = r * (1 - 0.74 * t); return [u + Math.cos(a) * q, y + Math.sin(a) * q, r * (0.24 - 0.1 * t)] as Local }), d, p, 1.1)
  boss(m, u, y, r * 0.24, r * 0.24, d, r * 0.34, p, 7)
}
/** Leaves and volutes of a pilaster's capital, laid on its shaft `w` wide. */
export function capital(m: Mason, u: number, w: number, y: number, h: number, d: number, p: Paint): void {
  const tone = whole(p), least = m.least
  m.least = 2
  for (const [n, from, tall, wide] of [[3, 0, 0.45, 0.36], [2, 0.2, 0.72, 0.42]] as const) for (let i = 0; i < n; i += 1) {
    const o = u + (n === 3 ? i - 1 : i - 0.5) * w * 0.37, at = (t: number, out: number, side: number): Local => [o + side * w * wide * 0.5, y + h * t, d + out * w], mid = from + (tall - from) * 0.7
    m.quad(at(from, 0.02, -1), at(from, 0.02, 1), at(mid, 0.09, 0.9), at(mid, 0.09, -0.9), p, tone, [0.6, 0.6, 0.9, 0.9])
    m.quad(at(mid, 0.09, -0.9), at(mid, 0.09, 0.9), at(tall, 0.24, 0.45), at(tall, 0.24, -0.45), p, tone, [0.9, 0.9, 1, 1], [[0, 0.25, 0.97], [0, 0.25, 0.97], [0, 0.25, 0.97], [0, 0.25, 0.97]])
  }
  m.least = Math.max(least, 1) as 0 | 1 | 2
  for (const e of [-1, 1]) scroll(m, u + e * w * 0.42, y + h * 0.8, w * 0.2, e > 0 ? Math.PI : 0, -e, d + w * 0.12, p)
  m.least = least
}
/** One of the children who play about a frame: sitting, an arm up towards what is on the other side of `side`. */
export function cherub(m: Mason, u: number, y: number, h: number, d: number, side: number, p: Paint): void {
  const at = (x: number, t: number, z: number): Local => [u + side * x * h, y + t * h, d + z * h]
  boss(m, u, y + h * 0.36, h * 0.15, h * 0.17, d, h * 0.26, p, 8)
  boss(m, u - side * h * 0.04, y + h * 0.56, h * 0.14, h * 0.15, d + h * 0.02, h * 0.24, p, 8)
  boss(m, u - side * h * 0.08, y + h * 0.82, h * 0.12, h * 0.14, d + h * 0.06, h * 0.2, p, 9)
  for (const [a, b, r0, r1] of [
    [at(-0.12, 0.62, 0.14), at(-0.32, 0.7, 0.18), 0.055, 0.045], [at(-0.32, 0.7, 0.18), at(-0.46, 0.78, 0.16), 0.045, 0.03],
    [at(0.1, 0.6, 0.12), at(0.24, 0.45, 0.16), 0.055, 0.045], [at(0.24, 0.45, 0.16), at(0.2, 0.3, 0.26), 0.045, 0.03],
    [at(-0.04, 0.3, 0.14), at(-0.2, 0.26, 0.32), 0.09, 0.07], [at(-0.2, 0.26, 0.32), at(-0.22, 0, 0.26), 0.065, 0.04],
    [at(0.06, 0.28, 0.12), at(0.2, 0.16, 0.28), 0.09, 0.07], [at(0.2, 0.16, 0.28), at(0.32, -0.02, 0.18), 0.065, 0.04],
  ] as const) limb(m, a, b, r0 * h, r1 * h, p)
  for (const [a, l] of [[0.5, 0.42], [0.95, 0.38]] as const) leaf(m, u + side * h * 0.08, y + h * 0.56, side > 0 ? a : Math.PI - a, h * l, h * 0.2, d + h * 0.04, p, side * 0.4)
}
/** Rocaille about a dial of radius `r`: a rim in two mouldings, volutes and leaves that leave the circle, and a shell on top. */
export function rocaille(m: Mason, u: number, y: number, r: number, d: number, p: Paint): void {
  // It throws its shade on the wall.
  for (let k = 0; k < 18; k += 1) {
    const at = (j: number, q: number): Local => { const a = (j / 18) * TAU, w = q * (1 + 0.08 * Math.sin(a * 9)); return [u + Math.cos(a) * w, y - r * 0.08 + Math.sin(a) * w, d + 0.015] }
    m.quad(at(k, r), at(k, r * 1.86), at(k + 1, r * 1.86), at(k + 1, r), p, whole(p), [0.5, 0.94, 0.94, 0.5])
  }
  m.ring(u, y, r, r * 0.16, d - 0.02, d + 0.5, p)
  m.ring(u, y, r * 1.16, r * 0.09, d - 0.02, d + 0.3, p)
  for (const k of [-1, 1]) {
    // From the top down: two that hold the shell, the great ones at the shoulders, a long S along the side and two at the foot.
    for (const [a, far, q, hand] of [[1.16, 1.5, 0.3, 1], [0.66, 1.52, 0.4, -1], [-0.08, 1.4, 0.24, 1], [-0.62, 1.5, 0.34, 1], [-1.12, 1.46, 0.27, -1]] as const) {
      const x = u + k * Math.cos(a) * r * far, h = y + Math.sin(a) * r * far, way = a + 1.0 * hand
      scroll(m, x, h, r * q, k > 0 ? a + Math.PI : -a, hand * k, d + 0.12, p)
      leaf(m, x, h, k > 0 ? way : Math.PI - way, r * q * 1.9, r * q * 0.9, d + 0.08, p, 1.1 * hand * k)
    }
  }
  m.palmette(u, y + r * 1.22, r * 0.8, d + 0.2, p, 7)
  boss(m, u, y + r * 1.25, r * 0.2, r * 0.14, d + 0.2, r * 0.3, p, 8)
  boss(m, u, y - r * 1.22, r * 0.2, r * 0.16, d + 0.1, r * 0.3, p, 8)
}
