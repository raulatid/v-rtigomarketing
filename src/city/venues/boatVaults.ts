/**
 * The bridges of the Segura from under them, for whoever goes through in the boat: the stones of the two old arches, the boards that the
 * concrete was cast against, the girders and rivets of the iron one, and over all of it the light that the water throws up. From the city
 * nobody sees any of this, and there they are one plain sheet each (`../landmarks/riverside.ts`, `../landmarks/oldBridge.ts`): this hangs
 * a couple of centimetres under those, and goes with whoever gets off.
 */
import * as THREE from 'three'
import { WATER_LEVEL } from '../format'
import { COMMON, OUTPUT } from '../glsl'
import { CROSSED, type Span } from '../landmarks/riverPlan'
import type { Point } from '../landmarks/ring'
import type { Shared } from '../materials'
import { MIRROR } from '../scenery'
import { handOver } from '../shape'
import type { Turns } from '../turns'

type Vec3 = readonly [number, number, number]
const { min, max, hypot, sqrt, ceil, round } = Math
const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)

/** What it is made of: grey stone, concrete with the print of its boards, riveted iron, and steel under white paint. */
const OF = { stone: 0, concrete: 1, iron: 2, steel: 3, courses: 4, wedges: 5 } as const
/** Metres that it hangs under what the city draws there. */
const UNDER = 0.02

/** Each point says where it is on its own sheet, and how far from the open air: to the sides, and to the lamps at the two ends. */
class Sheets {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly at: number[] = []
  private readonly own: number[] = []
  private readonly index: number[] = []

  /** `put`: where a point is, its normal, its place on the sheet, and how far in it is from each edge. */
  net(us: number, vs: number, of: number, put: (u: number, v: number) => { p: Vec3; n: Vec3; at: readonly [number, number]; in_: number; end: number }): void {
    const first = this.own.length, turned: number[] = []
    for (let j = 0; j <= vs; j += 1) for (let i = 0; i <= us; i += 1) {
      const { p, n, at, in_, end } = put(i / us, j / vs)
      this.position.push(...p)
      this.normal.push(...n)
      this.at.push(...at, in_, end)
      this.own.push(of)
    }
    for (let j = 0; j < vs; j += 1) for (let i = 0; i < us; i += 1) {
      const a = first + j * (us + 1) + i, b = a + 1, c = b + us + 1, d = a + us + 1
      if (!turned.length) turned.push(this.faces(a, b, c) ? 1 : 0)
      if (turned[0]) this.index.push(a, b, c, a, c, d)
      else this.index.push(a, c, b, a, d, c)
    }
  }
  /** Whether the three go round as their normal asks. */
  private faces(a: number, b: number, c: number): boolean {
    const q = (i: number): Vec3 => [this.position[i * 3]!, this.position[i * 3 + 1]!, this.position[i * 3 + 2]!], [p, r, s] = [q(a), q(b), q(c)]
    const [ux, uy, uz, vx, vy, vz] = [r[0] - p[0], r[1] - p[1], r[2] - p[2], s[0] - p[0], s[1] - p[1], s[2] - p[2]]
    return (uy * vz - uz * vy) * this.normal[a * 3]! + (uz * vx - ux * vz) * this.normal[a * 3 + 1]! + (ux * vy - uy * vx) * this.normal[a * 3 + 2]! > 0
  }
  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3))
    geometry.setAttribute('aAt', new THREE.Float32BufferAttribute(this.at, 4))
    geometry.setAttribute('aOf', new THREE.Float32BufferAttribute(this.own, 1))
    geometry.setIndex(this.index)
    return geometry
  }
}

/** Metres along a bridge from its north end, up, and off to one side of its axis. */
function along({ from, to }: Span): { l: number; at: (u: number, y: number, d: number) => Vec3; way: (u: number, y: number, d: number) => Vec3 } {
  const l = hypot(to[0] - from[0], to[1] - from[1]), tx = (to[0] - from[0]) / l, tz = (to[1] - from[1]) / l
  return { l, at: (u, y, d) => [from[0] + tx * u - tz * d, y, from[1] + tz * u + tx * d], way: (u, y, d) => [tx * u - tz * d, y, tz * u + tx * d] }
}

/** The two arches, on the east face of the bridge: its ends from the south, how deep it is, half of each arch, and how high it climbs (`oldBridge.ts`). */
export const VAULT = { from: [-251, 203.6] as Point, to: [-263.5, 160.2] as Point, deep: 13.9, half: 9.4, off: 11.4, foot: WATER_LEVEL + 0.3, crown: -1.35 } as const
/** Pieces that the city cuts the whole face in: this has the same corners, two centimetres in. */
const PIECES = 96

function oldArches(sheets: Sheets): void {
  const { from, to, deep, half, off, foot, crown } = VAULT, l = hypot(to[0] - from[0], to[1] - from[1]), tx = (to[0] - from[0]) / l, tz = (to[1] - from[1]) / l, rise = crown - foot
  const at = (u: number, y: number, d: number): Vec3 => [from[0] + tx * u - tz * d, y, from[1] + tz * u + tx * d]
  for (const c of [l / 2 - off, l / 2 + off]) {
    const line: { x: number; y: number; nx: number; ny: number; far: number }[] = []
    let run = 0
    const add = (x: number, y: number): void => {
      const was = line[line.length - 1], k = min(1, max(-1, x / half)), nx = -k / half, ny = -sqrt(max(0.0004, 1 - k * k)) / rise, q = hypot(nx, ny)
      if (was) run += hypot(x - was.x, y - was.y)
      line.push({ x, y, nx: nx / q, ny: ny / q, far: run })
    }
    for (let k = 0; k <= PIECES; k += 1) {
      const x = (k * l) / PIECES - c, w = l / PIECES
      if (Math.abs(x) >= half + w) continue
      const y = Math.abs(x) >= half ? WATER_LEVEL - 0.4 : foot + rise * sqrt(1 - (x / half) ** 2)
      // The first piece climbs three metres: in steps, for its light to turn with it.
      const last = line[line.length - 1]
      if (last && Math.abs(y - last.y) > 0.5) for (let j = 1; j < 4; j += 1) add(last.x + ((x - last.x) * j) / 4, last.y + ((y - last.y) * j) / 4)
      add(x, y)
    }
    const whole = run
    sheets.net(line.length - 1, 14, OF.stone, (p, v) => {
      const { x, y, nx, ny, far } = line[round(p * (line.length - 1))]!, d = -v * deep
      return { p: at(c + x + nx * UNDER, y + ny * UNDER, d - 0.005), n: [tx * nx, ny, tz * nx], at: [far, -d], in_: min(-d, deep + d), end: min(far, whole - far) + 3 }
    })
  }
}

/** Its two faces, from the south and from the north: the pier between the arches, that the river has worn, and the stones of each arch. */
const FACES: readonly (readonly [Point, Point])[] = [[[-251, 203.6], [-263.5, 160.2]], [[-277, 164.1], [-264.9, 206.1]]]
function oldFaces(sheets: Sheets): void {
  for (const [from, to] of FACES) {
    const l = hypot(to[0] - from[0], to[1] - from[1]), tx = (to[0] - from[0]) / l, tz = (to[1] - from[1]) / l, { half, off, foot, crown } = VAULT, rise = crown - foot
    const at = (u: number, y: number, d: number): Vec3 => [from[0] + tx * u - tz * d, y, from[1] + tz * u + tx * d], way = (u: number, y: number, d: number): Vec3 => [tx * u - tz * d, y, tz * u + tx * d]
    const outline = [[2.125, 0], [2.125, 1.1], [2.125, 2.2], [2.125, 3.14], [2.15, 3.18], [2.27, 3.22], [2.35, 3.27], [2.378, 3.32], [2.378, 3.60]] as const
    sheets.net(44, outline.length - 1, OF.courses, (p, v) => {
      const j = round(v * (outline.length - 1)), [r, y] = outline[j]!, [r0, y0] = outline[max(0, j - 1)]!, [r1, y1] = outline[min(outline.length - 1, j + 1)]!, a = (p * 1.06 - 0.03) * Math.PI, q = hypot(r1 - r0, y1 - y0)
      return { p: at(l / 2 + Math.cos(a) * r, WATER_LEVEL - 0.4 + y, Math.sin(a) * r), n: way((Math.cos(a) * (y1 - y0)) / q, (r0 - r1) / q, (Math.sin(a) * (y1 - y0)) / q), at: [a * 2.12, y], in_: 0, end: 0 }
    })
    // The same twenty-six pieces of each arch, a finger over them, and the edge that turns into the vault.
    for (const c of [l / 2 - off, l / 2 + off]) {
      const point = (t: number, out: number, d: number): Vec3 => { const a = Math.PI * (1 - t); return at(c + Math.cos(a) * (half + out), foot + Math.sin(a) * (rise + out), d) }
      sheets.net(26, 1, OF.wedges, (t, v) => ({ p: point(t, 0.004 + v * 0.742, 0.158), n: way(0, 0, 1), at: [t * 26, v * 0.75], in_: 0, end: 0 }))
      sheets.net(26, 1, OF.wedges, (t, v) => { const a = Math.PI * (1 - t), q = hypot(Math.cos(a) * 0.45, Math.sin(a)); return { p: point(t, -0.012, 0.158 - v * 0.172), n: way((-Math.cos(a) * 0.45) / q, -Math.sin(a) / q, 0), at: [t * 26, -v * 0.17], in_: 0.1, end: 1 } })
    }
  }
}

/** One flat sheet, or one that thickens towards its ends by the same ten steps as the city's. */
function slab(sheets: Sheets, span: Span, half: number, low: (t: number) => number, us: number, of: number, from = 0, to = 1): void {
  const { l, at, way } = along(span)
  sheets.net(us, ceil(half * 1.2), of, (p, v) => {
    const t = from + (to - from) * p, d = (2 * v - 1) * half, e = 0.5 / us, fall = (low(min(1, t + e)) - low(max(0, t - e))) / (l * (min(1, t + e) - max(0, t - e))), q = hypot(1, fall)
    return { p: at(t * l, low(t) - UNDER, d), n: way(fall / q, -1 / q, 0), at: [t * l, d], in_: half - Math.abs(d), end: min(t, 1 - t) * l }
  })
}
/** A beam with four faces, less the one that nobody sees: `u0` to `u1` along the bridge and `d0` to `d1` across it. */
function beam(sheets: Sheets, span: Span, [u0, u1]: Point, [d0, d1]: Point, [y0, y1]: Point, half: number, of: number): void {
  const { l, at, way } = along(span), lie = u1 - u0 > d1 - d0, long = lie ? u1 - u0 : d1 - d0, n = max(1, ceil(long / 2.4))
  const near = (u: number, d: number): { in_: number; end: number } => ({ in_: max(0, half - Math.abs(d)), end: min(u, l - u) })
  sheets.net(lie ? n : 1, lie ? 1 : n, of, (p, v) => { const u = u0 + (u1 - u0) * p, d = d0 + (d1 - d0) * v; return { p: at(u, y0, d), n: [0, -1, 0], at: lie ? [u, d - d0] : [d, u - u0], ...near(u, d) } })
  for (const s of [-1, 1]) sheets.net(n, 1, of, (p, v) => {
    const u = lie ? u0 + (u1 - u0) * p : s < 0 ? u0 : u1, d = lie ? (s < 0 ? d0 : d1) : d0 + (d1 - d0) * p, y = y0 + (y1 - y0) * v
    return { p: at(u, y, d), n: lie ? way(0, 0, s) : way(s, 0, 0), at: [lie ? u : d, y - y0], ...near(u, d) }
  })
}

/** The iron one of 1903: girders across from truss to truss, joists along it, and the plates that carry the road. */
function iron(sheets: Sheets): void {
  const span = CROSSED.nuevo, { l } = along(span), end = 2.6, n = 16, step = (l - 2 * end) / n, wide = span.half - 0.06, top = -0.40
  slab(sheets, span, wide, () => top + UNDER, 24, OF.iron)
  for (let i = 0; i <= n; i += 1) {
    const u = end + i * step
    // A web and the flange under it.
    beam(sheets, span, [u - 0.05, u + 0.05], [-wide, wide], [-0.98, top], wide, OF.iron)
    beam(sheets, span, [u - 0.17, u + 0.17], [-wide, wide], [-1.02, -0.98], wide, OF.iron)
  }
  for (const d of [-4.25, -2.1, -0.72, 0.72, 2.1, 4.25]) {
    beam(sheets, span, [0, l], [d - 0.035, d + 0.035], [-0.70, top], wide, OF.iron)
    beam(sheets, span, [0, l], [d - 0.10, d + 0.10], [-0.73, -0.70], wide, OF.iron)
  }
}

const VERTEX = /* glsl */ `
attribute vec4 aAt;
attribute float aOf;
varying vec3 vP;
varying vec3 vN;
varying vec4 vAt;
flat varying float vOf;
void main() {
  vP = position;
  vN = normal;
  vAt = aAt;
  vOf = aOf;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uLively;
varying vec3 vP;
varying vec3 vN;
varying vec4 vAt; // where on its sheet, and metres in from the open air and from the lamps
flat varying float vOf;
/** The net of light that a rippled water throws up, always closing somewhere else. */
float web(vec2 p, float t) {
  vec2 q = p + 2.6 * vec2(noise(p * 0.13 + t * 0.02), noise(p * 0.13 + 17.0 - t * 0.02)), i = q;
  float c = 1.0;
  for (int n = 0; n < 4; n++) {
    float k = t * (1.0 - 3.5 / float(n + 1));
    i = q + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
    c += 0.8 / length(1.0 / max(abs(vec2(sin(i.x + k), cos(i.y + k))), 0.001));
  }
  c = max(1.17 - pow(c / 4.2, 1.4), 0.0);
  c *= c; c *= c;
  return c * c;
}
void main() {
  vec3 V = normalize(vP - cameraPosition), N = normalize(vN), normal_ = N;
  float px = max(length(dFdx(vP)), length(dFdy(vP))), fine = 1.0 - smoothstep(0.004, 0.02, px), seen = 1.0 - smoothstep(0.03, 0.12, px), over = vP.y - ${f(WATER_LEVEL)}, shine = 0.0;
  int of = int(vOf + 0.5);
  vec3 albedo;
  vec2 at = vAt.xy;
  float grain = fbm(at * 1.3 + vOf * 7.0), speck = sharp(at * 37.0);
  if (of == ${OF.stone}) {
    // Stones cut to the curve, one row after another across the arch, each row with its joints where it could.
    float row = at.x / 0.44, k = floor(row), len = 0.74 + 0.36 * hash1(k + 3.0), line = at.y / len + hash1(k), n = floor(line), own = hash2(vec2(k, n));
    vec2 g = (0.5 - abs(vec2(fract(row), fract(line)) - 0.5)) * vec2(0.44, len);
    float joint = smoothstep(0.016 + px * 0.6, 0.006, min(g.x, g.y) + 0.010 * (speck - 0.5) * fine), lip = smoothstep(0.075, 0.012, min(g.x, g.y));
    albedo = mix(vec3(0.235, 0.205, 0.160), vec3(0.330, 0.292, 0.232), own) * (0.62 + 0.72 * grain) * (1.0 + 0.55 * (speck - 0.5) * fine + 0.30 * (sharp(at * 9.0) - 0.5) * seen);
    albedo = mix(albedo, albedo * 0.36, max(joint, 0.35 * lip) * seen);
    // Lime that the rain has brought down through the joints, in white tears.
    float tear = smoothstep(0.60, 0.80, fbm(vec2(at.x * 0.35, at.y * 1.7) + 11.0)) * (0.4 + 0.6 * lip);
    albedo = mix(albedo, vec3(0.47, 0.455, 0.41), 0.55 * tear);
    // No two of them quite in line.
    N = normalize(N + seen * 0.24 * (vec3(own, hash2(vec2(n, k)), hash2(vec2(k + 5.0, n))) - 0.5) + fine * 0.20 * (vec3(sharp(at * 23.0), speck, sharp(at.yx * 23.0)) - 0.5));
  } else if (of == ${OF.concrete}) {
    // Boards two hands wide along it, in panels, with the holes of what tied them; and where water has found its way, a dark edge with lime inside.
    float board = at.y / 0.21, b = floor(board), panel = at.x / 2.44 + 0.5 * mod(b, 2.0) * step(0.8, hash1(b)), who = hash2(vec2(b, floor(panel)));
    float gap = smoothstep(0.012 + px * 0.6, 0.003, (0.5 - abs(fract(board) - 0.5)) * 0.21), butt = smoothstep(0.012 + px * 0.6, 0.003, (0.5 - abs(fract(panel) - 0.5)) * 2.44), vein = noise(vec2(at.x * 1.1 + who * 9.0, at.y * 34.0));
    albedo = vec3(0.300, 0.288, 0.262) * (0.74 + 0.24 * who * seen + 0.42 * (grain - 0.35)) * (1.0 + (0.26 * (vein - 0.5) + 0.22 * (speck - 0.5)) * fine);
    albedo *= 1.0 - 0.45 * max(gap, butt) * seen;
    vec2 tie = (fract(at / vec2(1.22, 0.84)) - 0.5) * vec2(1.22, 0.84);
    albedo *= 1.0 - 0.75 * smoothstep(0.024 + px, 0.018, length(tie)) * seen;
    float damp = fbm(at * vec2(0.23, 0.31) + 5.0), edge = smoothstep(0.52, 0.56, damp);
    albedo *= 1.0 - 0.40 * edge;
    albedo = mix(albedo, vec3(0.50, 0.49, 0.45), 0.60 * smoothstep(0.07, 0.0, abs(damp - 0.60)) * smoothstep(0.35, 0.7, sharp(at * 3.1)));
    // Under its edges it drips, and it is black there.
    albedo *= 1.0 - 0.55 * smoothstep(0.5, 0.0, vAt.z + 0.3 * (grain - 0.5));
    shine = 0.10 * edge;
  } else if (of == ${OF.courses} || of == ${OF.wedges}) {
    // Dressed stone, course over course, or wedge by wedge round the arch: worn at every edge, and patched with mortar where it was gone.
    bool wedge = of == ${OF.wedges};
    float row = wedge ? at.x / 0.92 : at.y / 0.395, k = floor(row), len = wedge ? 4.0 : 0.62 + 0.42 * hash1(k * 1.7 + 2.0), line = wedge ? 0.5 : at.x / len + hash1(k + 9.0), n = floor(line), own = hash2(vec2(k * 3.1, n)), size = wedge ? 0.78 : 0.395;
    vec2 g = (0.5 - abs(vec2(fract(row), fract(line)) - 0.5)) * vec2(size, len);
    float worn = min(g.x, g.y) + 0.016 * (sharp(at * vec2(wedge ? 9.0 : 13.0, 13.0)) - 0.5) + 0.010 * (speck - 0.5) * fine, joint = smoothstep(0.009 + px * 0.6, 0.002, worn), lip = smoothstep(0.050, 0.006, worn), pit = smoothstep(0.62, 0.95, sharp(at * vec2(wedge ? 9.0 : 17.0, 17.0) + own * 31.0) * 0.75 + 0.35 * noise(at * 2.3));
    albedo = mix(vec3(0.300, 0.240, 0.160), vec3(0.430, 0.360, 0.255), own * 0.65 + 0.35 * grain) * (0.70 + 0.55 * grain) * (1.0 + 0.45 * (speck - 0.5) * fine + 0.22 * (sharp(at * 7.0) - 0.5) * seen);
    albedo *= 1.0 - (0.50 * joint * (0.5 + 0.8 * grain) + 0.20 * lip + 0.20 * pit) * seen;
    // What the rain has run down it, dark, and lime beside it.
    float run = noise(vec2(dot(vP.xz, vec2(3.7, 2.3)), vP.y * 0.35)) * 0.6 + noise(vec2(dot(vP.xz, vec2(11.0, 7.0)), vP.y * 0.8)) * 0.4, high = smoothstep(0.4, 3.6, over);
    albedo *= mix(1.0, 0.42, smoothstep(0.50, 0.72, run) * high * 0.85);
    albedo = mix(albedo, vec3(0.47, 0.44, 0.37), 0.35 * smoothstep(0.66, 0.80, noise(vec2(dot(vP.xz, vec2(5.0, 3.1)) + 19.0, vP.y * 0.5))) * high);
    vec3 across = normalize(cross(N, vec3(0.0, 1.0, 0.0)) + 1e-4);
    N = normalize(N + seen * (across * ((own - 0.5) * 0.16 + 0.55 * (sharp(at * 8.0 + 3.0) - 0.5)) + vec3(0.0, 0.10 * (hash2(vec2(n, k)) - 0.5) + 0.55 * (sharp(at * 8.0 + 40.0) - 0.5), 0.0)) + fine * 0.30 * (across * (speck - 0.5) + vec3(0.0, sharp(at * 37.0 + 20.0) - 0.5, 0.0)));
    shine = 0.20 * smoothstep(0.9, 0.1, over);
  } else {
    // Many coats of paint: grey over iron with its rows of rivets, and white over steel welded in plates.
    bool old = of == ${OF.iron};
    vec2 plate = old ? vec2(1.56, 1.40) : vec2(3.1, 2.3), g = (0.5 - abs(fract(at / plate) - 0.5)) * plate, along = vec2(fract(at.x / 0.13) - 0.5, fract(at.y / 0.13) - 0.5) * 0.13;
    float seam = smoothstep(0.010 + px * 0.6, 0.003, min(g.x, g.y)), rust = smoothstep(0.60, 0.76, fbm(vP.xz * 0.9 + vP.y * 1.7 + 2.0) + 0.14 * (speck - 0.5) + 0.05 * seam);
    albedo = (old ? vec3(0.215, 0.275, 0.325) : vec3(0.60, 0.63, 0.66)) * (0.72 + 0.50 * grain) * (1.0 + 0.16 * (speck - 0.5) * fine);
    albedo *= 1.0 - 0.45 * seam * seen;
    if (old) {
      // A head on each: bright on the side of the light, and with its shadow on the other.
      float a = smoothstep(0.055, 0.045, abs(g.y - 0.055)), c = smoothstep(0.055, 0.045, abs(g.x - 0.055));
      vec2 q = g.y < g.x ? vec2(along.x, g.y - 0.055) : vec2(g.x - 0.055, along.y);
      float head = smoothstep(0.024 + px * 0.5, 0.018, length(q)) * max(a, c) * (1.0 - smoothstep(0.012, 0.045, px));
      albedo *= 1.0 + head * (0.35 + 26.0 * q.x) - 0.45 * (1.0 - smoothstep(0.012, 0.045, px)) * max(a, c) * smoothstep(0.036, 0.020, length(q - vec2(-0.008, 0.0))) * (1.0 - head);
      albedo = mix(albedo, vec3(0.150, 0.062, 0.026) * (0.6 + 0.9 * speck), rust * 0.55);
    } else albedo = mix(albedo, albedo * vec3(0.62, 0.52, 0.40), 0.5 * rust);
    shine = 0.10 * (1.0 - rust);
  }
  // Green where the river reaches, and black under that.
  float wet = smoothstep(1.15, 0.10, over + 0.8 * (grain - 0.5));
  albedo = mix(albedo, albedo * vec3(0.30, 0.44, 0.20), wet * 0.85);
  // The sky comes in by the sides; the lamps, white, from the two ends; and the river gives back what falls on it.
  vec3 cool = vec3(0.50, 0.56, 0.68), light = uSkyLight * (0.16 + 0.70 * exp(-vAt.z * 0.42)) + cool * (0.075 + 0.62 * exp(-vAt.w * 0.13)) * (0.75 + 0.25 * N.y * -1.0);
  float drift = uTime * uLively;
  // It is sharpest low down by the water, and from afar only its mean is left.
  float far = smoothstep(0.12, 0.45, px), ripples = mix(web(vP.xz * 1.9 + vec2(0.0, vP.y * 1.3), drift * 0.55), 0.22, far), low = 0.35 + 0.65 * exp(-over * 0.16);
  light += cool * ripples * low * (0.06 + 0.42 * exp(-vAt.w * 0.10) + 0.16 * exp(-vAt.z * 0.5));
  // Its two faces are out in the open, over the floodlights that the city has at the water's edge.
  if (of >= ${OF.courses}) light = uSkyLight * (0.45 + 0.25 * N.y) + streetLight(vP.xz + N.xz * 2.0).rgb * 0.25 + vec3(0.86, 0.66, 0.42) * exp(-max(over, 0.0) / 6.0) * (0.42 + 0.75 * max(dot(N, normalize(vec3(normal_.x, -0.75, normal_.z))), 0.0)) * (0.80 + 0.45 * ripples);
  // The lantern of the boat, by way of the water before it.
  vec2 off = vP.xz - uBeam.xz - uBeamTo.xz * 3.4;
  light += vec3(1.0, 0.63, 0.30) * uBeam.w * (0.035 + 0.30 * ripples) * exp(-dot(off, off) * 0.030);
  vec3 r = reflect(V, N);
  vec3 color = albedo * (light + beam(vP) * (0.35 + 0.65 * max(dot(N, -V), 0.0))) + vec3(0.05, 0.07, 0.11) * shine * (0.3 + pow(1.0 - max(dot(-V, N), 0.0), 4.0)) * (1.0 + 2.0 * ripples);
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** One mesh for each bridge, so that only the ones before the eye are drawn. */
export function* lineBridges(shared: Shared, still: boolean): Turns<THREE.Group> {
  const { caballero, hospitalWest, hospitalOld, hospitalEast, vistabella, fica } = CROSSED, group = Object.assign(new THREE.Group(), { name: 'boat-vaults' })
  const material = new THREE.ShaderMaterial({ uniforms: { ...shared, uLively: { value: still ? 0 : 1 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
  /** The city's own ten steps of the haunches of La Fica. */
  const haunched = (t: number): number => { const k = Math.floor(min(9, t * 10)), low = (i: number): number => -1.45 - 1.3 * (i / 5 - 1) ** 2; return low(k) + (low(k + 1) - low(k)) * (t * 10 - k) }
  /** The same nine faces of its belly as in the city, each with the normal of the curve. */
  const belly = (span: Span) => (sheets: Sheets): void => {
    const { l, at, way } = along(span), w = span.half, from = 5.8, to = l - 6.8
    sheets.net(24, 9, OF.steel, (p, v) => {
      const x = 2 * v - 1, u = from + (to - from) * p, nx = x / w, ny = -sqrt(max(0.02, 1 - x * x)) / 1.25, q = hypot(nx, ny)
      return { p: at(u, -0.42 - 1.25 * sqrt(max(0, 1 - x * x)) - UNDER, x * (w + UNDER)), n: way(0, ny / q, nx / q), at: [u, x * w], in_: w * (1 - Math.abs(x)), end: min(u - from, to - u) }
    })
  }
  for (const line of [
    (sheets: Sheets) => { oldArches(sheets); oldFaces(sheets) }, iron, belly(hospitalWest), belly(hospitalEast),
    (sheets: Sheets) => slab(sheets, caballero, caballero.half - 0.12, () => -1.3, 26, OF.concrete),
    (sheets: Sheets) => slab(sheets, hospitalOld, hospitalOld.half - 0.12, () => -1.1, 26, OF.concrete),
    (sheets: Sheets) => slab(sheets, fica, fica.half - 0.12, haunched, 30, OF.concrete),
    (sheets: Sheets) => slab(sheets, vistabella, 2.68, () => -0.3, 24, OF.steel),
  ]) {
    const sheets = new Sheets()
    line(sheets)
    const geometry = sheets.build()
    geometry.computeBoundingSphere()
    handOver(geometry)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = -6
    mesh.layers.enable(MIRROR)
    group.add(mesh)
    yield
  }
  return group
}
