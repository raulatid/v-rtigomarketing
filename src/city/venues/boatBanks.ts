/**
 * The edge of the Segura as it is seen from the water, for whoever is on it: the reeds that stand along it, oleanders over them,
 * the stones at their feet, the light of each projector on the wall it stands against, the floats across the river at both ends and
 * the canes that close it beyond the last bridge. Where the banks are is said in `../landmarks/riverPlan.ts`; which walls are lit,
 * in `../riverLights.ts`. Seen from the city none of this is here: tufts are enough for it (`thicket()` in `../scenery.ts`).
 */
import * as THREE from 'three'
import { WATER_LEVEL } from '../format'
import { COMMON, OUTPUT } from '../glsl'
import type { River } from '../landmarks/river'
import { BANKS, bend, CROSSED, MAST, OLD } from '../landmarks/riverPlan'
import type { Point } from '../landmarks/ring'
import type { Shared } from '../materials'
import { MIRROR } from '../scenery'
import { handOver, seeded } from '../shape'
import type { Turns } from '../turns'
import { FLOATS } from './boatPlan'

type Vec3 = readonly [number, number, number]
const { PI, sin, cos, abs, min, max, hypot, floor, round } = Math
const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)

/** What a leaf, a stone or a float is made of. */
const OF = { leaf: 0, plume: 1, stone: 2, float: 3, rope: 4, lamp: 5 } as const

/** A small thing made once and set down many times. A blade is a line with a width of its own, so that far off it never gets thinner than the picture can draw. */
class Sprig {
  private readonly position: number[] = []
  private readonly side: number[] = []
  private readonly normal: number[] = []
  private readonly tone: number[] = []
  private readonly index: number[] = []
  get triangles(): number { return this.index.length / 3 }

  private vertex(p: Vec3, side: Vec3, n: Vec3, tone: Vec3, snow: number, kind: number): number {
    this.position.push(...p)
    this.side.push(...side, kind)
    this.normal.push(...n.map((c) => round(max(-1, min(1, c)) * 127)), 0)
    this.tone.push(...tone.map((c) => round(min(1, Math.sqrt(c)) * 255)), round(max(0, min(1, snow)) * 255))
    return this.position.length / 3 - 1
  }
  /** Along `path`, as wide as `wide` says at each point of it; `flat`: the way across, before it turns. */
  blade(path: readonly Vec3[], wide: (t: number) => number, across: Vec3, tone: (t: number) => Vec3, snow: (t: number) => number, kind: number = OF.leaf): void {
    const n = path.length - 1
    path.forEach((p, j) => {
      const a = path[max(0, j - 1)]!, b = path[min(n, j + 1)]!, way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, w = wide(j / n) / 2
      const c = [across[1] * way[2] - across[2] * way[1], across[2] * way[0] - across[0] * way[2], across[0] * way[1] - across[1] * way[0]], l = hypot(...c) || 1, face = (c[1]! < 0 ? -1 : 1) / l
      const normal: Vec3 = [c[0]! * face, c[1]! * face, c[2]! * face]
      for (const s of [-1, 1]) this.vertex(p, [across[0] * w * s, across[1] * w * s, across[2] * w * s], normal, tone(j / n), snow(j / n), kind)
      if (j) { const i = this.position.length / 3 - 4; this.index.push(i, i + 1, i + 3, i, i + 3, i + 2) }
    })
  }
  /** Any solid of three.js, moved and painted. */
  solid(source: THREE.BufferGeometry, tone: Vec3, kind: number, move: (p: THREE.Vector3) => void = () => {}, snow = 1): void {
    const from = this.position.length / 3, p = new THREE.Vector3(), { position } = source.attributes
    const moved = source.clone()
    for (let i = 0; i < position!.count; i += 1) { move(p.fromBufferAttribute(position!, i)); moved.attributes.position!.setXYZ(i, p.x, p.y, p.z) }
    moved.computeVertexNormals()
    const normal = moved.attributes.normal!
    for (let i = 0; i < position!.count; i += 1) this.vertex([moved.attributes.position!.getX(i), moved.attributes.position!.getY(i), moved.attributes.position!.getZ(i)], [0, 0, 0], [normal.getX(i), normal.getY(i), normal.getZ(i)], tone, snow, kind)
    const { index } = source
    for (let i = 0; i < (index ? index.count : position!.count); i += 1) this.index.push(from + (index ? index.getX(i) : i))
    source.dispose()
    moved.dispose()
  }
  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('aSide', new THREE.Float32BufferAttribute(this.side, 4))
    geometry.setAttribute('aNormal', new THREE.BufferAttribute(new Int8Array(this.normal), 4, true))
    geometry.setAttribute('aTone', new THREE.BufferAttribute(new Uint8Array(this.tone), 4, true))
    geometry.setIndex(this.index)
    return geometry
  }
}

const VERTEX = /* glsl */ `
${COMMON}
uniform float uHeight;
uniform float uLively;
attribute vec4 aSide; // half its width, across; and what it is made of
attribute vec4 aNormal;
attribute vec4 aTone; // and how much snow it holds
attribute vec4 aSpot; // where it stands, and how it is turned
attribute vec4 aOwn; // how large, a number of its own, metres to the nearest projector, and its colours: under zero the other way round
varying vec3 vP;
varying vec3 vN;
varying vec4 vTone;
varying vec3 vLight;
varying vec3 vAt;
flat varying float vKind;
flat varying float vOwn;
/** What the projectors of the river change to, all along it: the wave of riverLights.ts. */
vec3 lamp(float x, float turn) {
  float t = smoothstep(0.439, 0.561, 0.5 + 0.5 * sin(uTime * 0.32 * uLively + x * -0.012));
  return mix(vec3(1.7, 0.10, 0.07), vec3(0.07, 1.25, 0.25), turn > 0.0 ? t : 1.0 - t);
}
void main() {
  float c = cos(aSpot.w), s = sin(aSpot.w), size = aOwn.x, up = position.y * size;
  mat3 turn = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  vec3 q = turn * position * size, side = turn * aSide.xyz * size;
  vKind = aSide.w;
  vOwn = aOwn.y;
  vAt = position;
  if (vKind < 1.5) {
    // The wind goes along the bank, and each blade goes after it in its own time.
    float gust = 0.55 + 0.45 * sin(uTime * 0.55 * uLively + aSpot.x * 0.13), bow = up * up * 0.018 * uLively;
    q.xz += vec2(0.92, 0.40) * bow * (gust * (0.7 + 0.8 * sin(uTime * 2.1 + aSpot.x * 0.7 + position.x * 3.0 + aOwn.y * 9.0)) + 0.35 * sin(uTime * 5.3 + position.z * 9.0 + aOwn.y * 40.0));
  } else if (vKind == ${f(OF.float)} || vKind == ${f(OF.lamp)}) {
    float t = uTime * uLively, a = 0.05 * sin(t * 1.5 + aOwn.y * 30.0);
    q.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xy;
    q.y += 0.022 * sin(t * 1.1 + aOwn.y * 17.0);
  }
  vec3 w = aSpot.xyz + q;
  float width = length(side);
  if (width > 0.0) {
    float need = distance(w, cameraPosition) * 1.05 / (uHeight * projectionMatrix[1][1]);
    side *= max(1.0, need / width);
  }
  w += side;
  vP = w;
  vN = turn * aNormal.xyz;
  vTone = vec4(aTone.rgb * aTone.rgb, aTone.a);
  vec4 m = streetLight(w.xz);
  float deep = vKind < 1.5 ? 0.30 + 0.70 * smoothstep(0.0, 1.1, up) : 0.8;
  vLight = (uSkyLight * 1.05 + m.rgb * 0.42) * deep;
  // The one that lights the wall behind it catches it from under, and from behind.
  float away = abs(aOwn.z);
  vLight += lamp(aSpot.x, aOwn.w) * step(0.5, abs(aOwn.w)) * 0.62 * exp(-away * away * 0.38) * exp(-up * 0.55);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uLively;
varying vec3 vP;
varying vec3 vN;
varying vec4 vTone;
varying vec3 vLight;
varying vec3 vAt;
flat varying float vKind;
flat varying float vOwn;
void main() {
  if (cameraPosition.y < ${f(WATER_LEVEL)} && vP.y < ${f(WATER_LEVEL)}) discard;
  vec3 V = normalize(vP - cameraPosition), N = normalize(vN), albedo = vTone.rgb, glow = vec3(0.0);
  if (dot(N, V) > 0.0) N = -N;
  int kind = int(vKind + 0.5);
  float px = max(length(dFdx(vP)), length(dFdy(vP))), fine = 1.0 - smoothstep(0.004, 0.02, px), snow = vTone.a, shine = 0.0;
  vec3 light = vLight;
  if (kind <= ${OF.plume}) {
    albedo *= 0.70 + 0.60 * fract(vOwn * 7.31) + 0.25 * (sharp(vAt.xy * 40.0) - 0.5) * fine;
    // Light goes through a leaf.
    light *= 0.62 + 0.38 * abs(dot(N, V)) + 0.25 * max(N.y, 0.0);
    snow *= smoothstep(0.35, 0.75, abs(N.y)) * step(0.30, sharp(vAt.xz * 11.0 + vOwn * 50.0));
  } else if (kind == ${OF.stone}) {
    float grain = fbm(vP.xz * 2.3 + vP.y * 3.1), speck = sharp(vP.xz * 60.0 + vP.y * 41.0);
    albedo *= (0.55 + 0.75 * grain) * (1.0 + 0.4 * (speck - 0.5) * fine);
    // Wet and green as far as the river reaches.
    float wet = smoothstep(0.26, 0.02, vP.y - ${f(WATER_LEVEL)} + 0.10 * (grain - 0.5));
    albedo = mix(albedo, albedo * vec3(0.34, 0.42, 0.25), wet);
    shine = 0.25 * wet;
    light *= 0.70 + 0.42 * N.y;
    snow *= smoothstep(0.35, 0.72, N.y + 0.35 * (grain - 0.5)) * (1.0 - wet);
  } else {
    // Hard plastic that has been two winters in the water: scratched, and with a dark line.
    float scratch = sharp(vec2(vAt.y * 90.0, atan(vAt.z, vAt.x) * 6.0)), line = smoothstep(0.10, 0.03, abs(vAt.y - 0.015));
    if (kind == ${OF.float}) { albedo *= 0.86 + 0.22 * (scratch - 0.5) * fine + 0.2 * (fbm(vAt.xy * 9.0 + vOwn * 9.0) - 0.5); albedo = mix(albedo, vec3(0.05, 0.06, 0.03), line * 0.75); shine = 0.10; }
    if (kind == ${OF.lamp}) glow = vec3(1.7, 0.72, 0.12) * (0.25 + 0.95 * mix(1.0, smoothstep(0.55, 0.95, sin(uTime * 2.1 + vOwn * 3.0)), uLively)) * (0.35 + 0.65 * pow(max(dot(N, -V), 0.0), 1.4));
    light *= 0.62 + 0.45 * N.y;
    snow *= kind == ${OF.float} ? smoothstep(0.55, 0.85, N.y + 0.2 * (fbm(vAt.xz * 9.0) - 0.5)) : 0.0;
  }
  albedo = mix(albedo, vec3(0.74, 0.80, 0.90), snow * uSnow * 0.92);
  vec3 r = reflect(V, N), sky = mix(vec3(0.075, 0.09, 0.14), vec3(0.03, 0.05, 0.10), smoothstep(0.0, 0.7, r.y));
  vec3 color = albedo * (light + beam(vP) * (0.45 + 0.55 * max(dot(N, -V), 0.0)) * 1.1) + glow + sky * shine * (0.3 + pow(1.0 - max(dot(-V, N), 0.0), 4.0));
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

const WALL_VERTEX = /* glsl */ `
attribute vec3 aFoot;
attribute vec3 aHead;
attribute float aTurn;
uniform float uTime;
uniform float uLively;
varying vec3 vP;
varying vec2 vAt; // metres aside and up from the projector
varying vec3 vTint;
void main() {
  vec3 way = aHead - aFoot, out_ = normalize(vec3(-way.x, 0.0, -way.z)), aside = vec3(-out_.z, 0.0, out_.x);
  float high = length(way), u = position.x * 3.4, v = position.y * (high + 0.35) - 0.30;
  // On the face of the stone: the line it is drawn by stands off it.
  vec3 p = aFoot + way * (v / high) + aside * u - out_ * mix(0.045, 0.16, clamp(v / high, 0.0, 1.0));
  float t = smoothstep(0.439, 0.561, 0.5 + 0.5 * sin(uTime * 0.32 * uLively + aFoot.x * -0.012));
  vTint = mix(vec3(1.7, 0.10, 0.07), vec3(0.07, 1.25, 0.25), aTurn > 0.0 ? t : 1.0 - t);
  vAt = vec2(u, v);
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
/** The mast of the Malecón, that two of the projectors wash from its foot to where its cables end. */
const MAST_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uLively;
varying vec3 vP;
varying vec3 vN;
varying vec3 vTint;
void main() {
  float t = smoothstep(0.439, 0.561, 0.5 + 0.5 * sin(uTime * 0.32 * uLively + ${f(MAST[0])} * -0.012));
  vTint = mix(vec3(0.07, 1.25, 0.25), vec3(1.7, 0.10, 0.07), t);
  vP = position + vec3(${MAST.map(f).join(', ')});
  vN = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`
const MAST_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vN;
varying vec3 vTint;
void main() {
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  float up = vP.y - ${f(MAST[1])}, side = max(dot(N.xz, vec2(0.7071)), 0.0) + max(dot(N.xz, vec2(-0.7071)), 0.0), light = (0.18 + 0.82 * side) * (0.30 + 1.5 * exp(-up * 0.14)) * smoothstep(24.4, 23.0, up);
  vec3 c = vTint * light * (0.62 + 0.5 * pow(1.0 - max(dot(N, -V), 0.0), 2.0));
  if (cameraPosition.y < ${f(WATER_LEVEL)}) c *= 1.75;
  gl_FragColor = vec4(c * exp(-length(vP - cameraPosition) * uFogDensity * 0.8), 1.0);
${OUTPUT}
}
`
const WALL_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec2 vAt;
varying vec3 vTint;
void main() {
  float u = abs(vAt.x), v = max(vAt.y, 0.0), px = max(length(dFdx(vP)), length(dFdy(vP)));
  // It grazes the stone upwards: narrow and white at the lens, wider and softer the higher.
  float core = 0.075 + v * 0.115, wide = 0.30 + v * 0.42;
  float light = exp(-u * u / (core * core)) * 1.9 / (0.55 + v * 0.62) + exp(-u * u / (wide * wide)) * 0.62 / (0.50 + v * 0.42);
  light *= smoothstep(-0.10, 0.06, vAt.y) * smoothstep(3.4, 2.2, u) * smoothstep(0.0, 0.5, 4.6 - v);
  // On what the wall is: rows of stones, each with its face, and the lip of each in the way of the light.
  vec2 at = vec2(dot(vP.xz, vec2(0.7071)) * 1.18, vP.y);
  float row = at.y / 0.34, turn = 0.5 * mod(floor(row), 2.0), stone = hash2(vec2(floor(at.x / 0.72 + turn), floor(row)));
  vec2 g = abs(vec2(fract(at.x / 0.72 + turn), fract(row)) - 0.5) * vec2(0.72, 0.34);
  float seen = 1.0 - smoothstep(0.03, 0.10, px), joint = max(smoothstep(0.345 - px, 0.357, g.x), smoothstep(0.155 - px, 0.167, g.y)) * seen;
  float face = (0.66 + 0.55 * stone * seen + 0.225 * (1.0 - seen)) * (0.72 + 0.56 * fbm(at * 1.9)) * (1.0 + 0.8 * (sharp(at * 14.0) - 0.5) * seen);
  face *= 1.0 - 0.62 * joint + 0.35 * seen * smoothstep(0.10, 0.155, fract(row) * 0.34 - 0.17);
  vec3 c = vTint * light * face * 0.55;
  c += vec3(1.0, 0.95, 0.85) * max(vTint.r, vTint.g) * 0.55 * exp(-(u * u + vAt.y * vAt.y) / 0.006);
  // From under the water: what the mirror keeps of it is small and dim.
  if (cameraPosition.y < ${f(WATER_LEVEL)}) c *= 1.75;
  c *= exp(-length(vP - cameraPosition) * uFogDensity * 0.8);
  gl_FragColor = vec4(c, 1.0);
${OUTPUT}
}
`

/** The line of the wall there, and the way out of it, over the water. */
function edge(ring: readonly Point[], x: number, north: boolean): { x: number; z: number; nx: number; nz: number } {
  const at = (q: number): number => {
    let best = north ? Infinity : -Infinity
    for (let i = 0; i < ring.length; i += 1) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!
      if (a[0] > q === b[0] > q) continue
      const z = a[1] + ((b[1] - a[1]) * (q - a[0])) / (b[0] - a[0])
      best = north ? min(best, z) : max(best, z)
    }
    return best
  }
  const slope = (at(min(1371, x + 3)) - at(x - 3)) / (min(1371, x + 3) - x + 3), l = hypot(1, slope), s = north ? 1 : -1
  return { x, z: at(x), nx: (-slope / l) * s, nz: s / l }
}
const SPANS = [OLD, ...Object.values(CROSSED)]
/** Under a bridge nothing grows. */
const dark = (x: number, z: number): boolean => SPANS.some(({ from, to, half }) => { const l = hypot(to[0] - from[0], to[1] - from[1]); return abs((z - from[1]) * (to[0] - from[0]) - (x - from[0]) * (to[1] - from[1])) / l < half + 2 })

// --- What grows ---------------------------------------------------------------------------------------------------

/** How much of a plant is drawn: from across the river, from a few boats away, by one's side. */
type Grade = 0 | 1 | 2
/** Reeds: canes that lean apart, their long leaves drooping to one side, and a plume on some. */
function reeds(grade: Grade, seed: number): Sprig {
  const sprig = new Sprig(), random = seeded(seed), canes = [6, 9, 12][grade]!
  const straw: Vec3 = [0.40, 0.31, 0.155], green: Vec3 = [0.105, 0.155, 0.045], dry: Vec3 = [0.30, 0.215, 0.10]
  const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  for (let i = 0; i < canes; i += 1) {
    const a = random() * PI * 2, r = 0.42 * Math.sqrt(random()), high = 1.25 + 0.85 * random(), lean = 0.10 + 0.24 * random(), way = a + (random() - 0.5), x = cos(a) * r, z = sin(a) * r
    const at = (t: number): Vec3 => [x + cos(way) * lean * high * t * t, high * t, z + sin(way) * lean * high * t * t], turn = random() * PI, across: Vec3 = [cos(turn), 0, sin(turn)]
    const own = random(), stalk = mix(straw, green, own * 0.8)
    // Far off each stands for two or three of them.
    sprig.blade([[0, 1], [0, 0.5, 1], [0, 0.35, 0.7, 1]][grade]!.map(at), (t) => (grade ? 0.013 : 0.045) - 0.006 * t, across, (t) => mix(mix(dry, stalk, min(1, t * 2)), straw, t * 0.4), () => 0)
    const leaves = [2, 3, 5][grade]!
    for (let k = 0; k < leaves; k += 1) {
      const t = 0.28 + (0.66 * (k + random() * 0.5)) / leaves, [px, py, pz] = at(t), b = way + (k % 2 ? 1.2 : -1.2) + (random() - 0.5) * 1.4, long = (0.30 + 0.24 * random()) * (1.15 - 0.4 * t), dx = cos(b), dz = sin(b)
      // Up, out, and over: it breaks past its half.
      const path: Vec3[] = (grade === 2 && k % 2 ? [0, 0.3, 0.65, 1] : grade ? [0, 0.5, 1] : [0, 0.7]).map((q) => [px + dx * long * q * 0.92, py + long * (0.85 * q - 1.25 * q * q), pz + dz * long * q * 0.92])
      const tone = mix(random() < 0.55 ? green : straw, dry, random() * 0.6)
      sprig.blade(path, (q) => (grade ? 0.021 * (1 - q) ** 0.7 * (grade > 1 ? 1 : 1.5) + 0.001 : 0.055 - 0.03 * q), [-dz, 0.12, dx], (q) => mix(tone, straw, q * 0.6), (q) => (random() < 0.45 ? 0.9 * sin(PI * min(1, q + 0.1)) : 0))
    }
    if (own < 0.42) {
      const [px, py, pz] = at(1)
      for (let k = 0; k < [1, 2, 5][grade]!; k += 1) {
        const b = way + (random() - 0.5) * 1.6, long = 0.13 + 0.12 * random(), dx = cos(b), dz = sin(b), from = -0.02 - 0.02 * k
        const path: Vec3[] = [[px, py + from, pz], [px + dx * long * 0.42, py + from + long * 0.62, pz + dz * long * 0.42], [px + dx * long, py + from + long * 0.52, pz + dz * long]]
        sprig.blade(grade ? path : [path[0]!, path[1]!], (q) => (grade ? 0.026 * sin(PI * min(1, q * 0.8 + 0.2)) + 0.003 : 0.07), [-dz, 0, dx], () => [0.34, 0.265, 0.19], (q) => 0.55 * q, OF.plume)
      }
    }
  }
  return sprig
}
/** An oleander: stems from one foot, in threes their narrow leaves, that it keeps all winter. */
function oleander(grade: Grade, seed: number): Sprig {
  const sprig = new Sprig(), random = seeded(seed), stems = [9, 13, 18][grade]!, rounds = [3, 4, 6][grade]!, few = grade ? 3 : 2, large = [2.4, 1.5, 1.1][grade]!
  for (let i = 0; i < stems; i += 1) {
    const a = i * 2.39996 + random() * 0.4, out = 0.25 + 0.75 * Math.sqrt((i + 0.5) / stems), high = 1.75 - 0.75 * out * out + 0.35 * random(), reach = out * 0.95
    const at = (t: number): Vec3 => [cos(a) * reach * (0.12 + 0.88 * t ** 1.3), high * t * (1.15 - 0.15 * t), sin(a) * reach * (0.12 + 0.88 * t ** 1.3)]
    sprig.blade((grade > 1 ? [0, 0.5, 1] : [0, 1]).map(at), (t) => 0.017 - 0.010 * t, [-sin(a), 0, cos(a)], () => [0.115, 0.10, 0.065], () => 0)
    for (let k = 0; k < rounds; k += 1) {
      const t = 0.30 + (0.70 * (k + 0.6)) / rounds, [x, y, z] = at(t), top = k > rounds - 2
      for (let j = 0; j < few; j += 1) {
        const b = j * 2.1 + k * 1.05 + i, lift = top ? 0.75 : 0.30 + 0.35 * random(), long = (0.15 + 0.055 * random()) * large, dx = cos(b) * cos(lift), dy = sin(lift), dz = sin(b) * cos(lift), shade = 0.70 + 1.15 * random() * t, dull = random()
        const path: Vec3[] = [[x, y, z], [x + dx * long * 0.55, y + dy * long * 0.60, z + dz * long * 0.55], [x + dx * long, y + dy * long * 0.86, z + dz * long]]
        sprig.blade(grade ? path : [path[0]!, path[2]!], (q) => (grade ? 0.034 * large * sin(PI * min(1, 0.12 + q * 0.86)) + 0.001 : 0.12), [-sin(b), 0.2, cos(b)], () => [(0.052 + 0.050 * dull) * shade, 0.098 * shade, (0.044 - 0.012 * dull) * shade], () => (y > high * 0.42 && random() < 0.62 ? 1 : 0))
      }
    }
  }
  return sprig
}
function stone(seed: number): Sprig {
  const sprig = new Sprig(), random = seeded(seed), lumps = Array.from({ length: 7 }, () => [random() - 0.5, random() - 0.5, random() - 0.5].map((c) => c * 2) as [number, number, number])
  for (let k = 0; k < 4; k += 1) {
    const x = (random() - 0.5) * 1.5, z = (random() - 0.5) * 0.7, r = 0.16 + 0.17 * random(), flat = 0.55 + 0.25 * random(), turn = random() * 6
    sprig.solid(weldRound(), [0.30, 0.265, 0.21], OF.stone, (p) => {
      // Knocked flat by the sides it broke by.
      let cut = 1
      for (const [a, b, c] of lumps) { const l = hypot(a, b, c), d = (p.x * a + p.y * b + p.z * c) / l; if (d > 0.62) cut = min(cut, 0.62 / d + 0.08) }
      const c = cos(turn), s = sin(turn), q = p.clone().multiplyScalar(cut * r)
      p.set(x + (q.x * c - q.z * s) * 1.25, q.y * flat, z + q.x * s + q.z * c)
    })
  }
  return sprig
}
/** A ball whose corners are shared, for its light to go round it. */
function weldRound(): THREE.BufferGeometry { return new THREE.SphereGeometry(1, 9, 6) }
function float(lit: boolean): Sprig {
  const sprig = new Sprig(), lathe = (points: readonly (readonly [number, number])[], sides: number): THREE.BufferGeometry => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides)
  const red: Vec3 = [0.72, 0.080, 0.016], white: Vec3 = [0.66, 0.66, 0.62]
  if (!lit) {
    sprig.solid(lathe([[0.02, -0.17], [0.13, -0.15], [0.20, -0.07], [0.215, 0.0]], 20), red, OF.float)
    sprig.solid(lathe([[0.215, 0.0], [0.218, 0.006], [0.212, 0.045], [0.206, 0.058]], 20), white, OF.float)
    sprig.solid(lathe([[0.206, 0.058], [0.17, 0.125], [0.10, 0.172], [0.045, 0.186], [0.040, 0.205], [0, 0.207]], 20), red, OF.float)
    return sprig
  }
  // One in four is a tall one, with a lamp that comes and goes.
  sprig.solid(lathe([[0.05, -0.30], [0.26, -0.22], [0.31, -0.05], [0.305, 0.07], [0.25, 0.12], [0.20, 0.13]], 22), red, OF.float)
  sprig.solid(lathe([[0.20, 0.13], [0.165, 0.34], [0.150, 0.40]], 22), white, OF.float)
  sprig.solid(lathe([[0.150, 0.40], [0.118, 0.62], [0.075, 0.665], [0.040, 0.67]], 22), red, OF.float)
  sprig.solid(lathe([[0.045, 0.67], [0.050, 0.68], [0.050, 0.745], [0.030, 0.775], [0, 0.782]], 14), [1, 0.6, 0.2], OF.lamp, undefined, 0)
  return sprig
}

export interface Banks {
  group: THREE.Group
  /** Once a picture, before it: only what is before the eye is drawn, and whole only what is by one's side. */
  update(eye: THREE.PerspectiveCamera): void
  dispose(): void
}
interface Spot { at: readonly [number, number, number, number]; size: number; own: number; north?: boolean }

/** Metres of river that come and go at once, and numbers for each plant. */
const CELL = 20, NUMBERS = 8

/** One kind of thing along the river, in a mesh for each of its grades: which of them each stretch is in is chosen as one goes. */
class Crop {
  readonly meshes: THREE.Mesh<THREE.InstancedBufferGeometry>[] = []
  private readonly cells: { x: number; z: number; round: number; rows: Float32Array }[] = []
  private readonly was: Int8Array
  private readonly rows: THREE.InstancedInterleavedBuffer[] = []

  /** `grades`: what is drawn from there on, nearest first, and as far as how many metres. */
  constructor(spots: readonly Spot[], private readonly grades: readonly (readonly [Sprig, number])[], material: THREE.Material, lit: (x: number, z: number) => readonly [number, number]) {
    const by = new Map<number, Spot[]>()
    for (const spot of spots) { const k = floor(spot.at[0] / CELL) * 2 + (spot.north ? 0 : 1), some = by.get(k); if (some) some.push(spot); else by.set(k, [spot]) }
    for (const some of by.values()) {
      const xs = some.map(({ at }) => at[0]), zs = some.map(({ at }) => at[2]), [x0, x1, z0, z1] = [min(...xs), max(...xs), min(...zs), max(...zs)]
      this.cells.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, round: hypot(x1 - x0, z1 - z0) / 2 + 2.4, rows: new Float32Array(some.flatMap(({ at, size, own }) => [...at, size, own, ...lit(at[0], at[2])])) })
    }
    this.was = new Int8Array(this.cells.length).fill(-1)
    for (const [sprig] of grades) {
      const geometry = new THREE.InstancedBufferGeometry(), source = sprig.build(), rows = new THREE.InstancedInterleavedBuffer(new Float32Array(spots.length * NUMBERS), NUMBERS)
      rows.setUsage(THREE.DynamicDrawUsage)
      for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
      geometry.setIndex(source.index)
      geometry.setAttribute('aSpot', new THREE.InterleavedBufferAttribute(rows, 4, 0))
      geometry.setAttribute('aOwn', new THREE.InterleavedBufferAttribute(rows, 4, 4))
      geometry.instanceCount = 0
      geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-500, -6, 100), new THREE.Vector3(1400, 2, 400))
      geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere())
      handOver(source)
      const mesh = new THREE.Mesh(geometry, material)
      mesh.matrixAutoUpdate = mesh.frustumCulled = false
      mesh.renderOrder = -4
      mesh.layers.enable(MIRROR)
      this.meshes.push(mesh)
      this.rows.push(rows)
    }
  }
  /** `ax`, `az`: which way one looks, on the plan; `half`: half of how wide the view is, in radians. */
  choose(x: number, z: number, ax: number, az: number, half: number): void {
    const { cells, grades, was } = this
    let changed = false
    cells.forEach((cell, i) => {
      const dx = cell.x - x, dz = cell.z - z, far = hypot(dx, dz), away = far - cell.round
      const aside = far > cell.round + 1 ? Math.acos(max(-1, min(1, (dx * ax + dz * az) / far))) - Math.asin(min(1, cell.round / far)) : 0
      const grade = aside > half ? -1 : grades.findIndex(([, reach]) => away < reach)
      if (was[i] !== grade) { was[i] = grade; changed = true }
    })
    if (!changed) return
    this.rows.forEach((rows, g) => {
      const { array } = rows
      let at = 0
      cells.forEach((cell, i) => { if (was[i] === g) { array.set(cell.rows, at); at += cell.rows.length } })
      const { geometry } = this.meshes[g]!
      geometry.instanceCount = at / NUMBERS
      this.meshes[g]!.visible = at > 0
      rows.clearUpdateRanges()
      rows.addUpdateRange(0, at)
      rows.needsUpdate = true
    })
  }
}

/** `lamps`: of the river, foot and head of each. `full`: for whoever can draw it all. */
export function* growBanks({ ring, lamps, shared, still, festive, full }: { ring: readonly Point[]; lamps: River['lamps']; shared: Shared; still: boolean; festive: boolean; full: boolean }): Turns<Banks> {
  const group = Object.assign(new THREE.Group(), { name: 'boat-banks' }), random = seeded(77), lively = { value: still ? 0 : 1 }
  const uniforms = { ...shared, uLively: lively }, material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide }), crops: Crop[] = []
  const sorted = lamps.map(([foot], i) => ({ x: foot[0], z: foot[2], turn: i % 2 ? 1 : -1 })).sort((a, b) => a.x - b.x)
  /** How far it is from the nearest projector, and which of the two it is. */
  const lit = (x: number, z: number): readonly [number, number] => {
    let far = 99, turn = 0
    if (festive) for (const lamp of sorted) { const d = hypot(lamp.x - x, lamp.z - z); if (d < far) { far = d; turn = lamp.turn } }
    return far < 9 ? [far, turn] : [99, 0]
  }
  const sow = (spots: readonly Spot[], ...grades: (readonly [Sprig, number])[]): void => { const crop = new Crop(spots, grades, material, lit); crops.push(crop); group.add(...crop.meshes) }

  // --- Along both banks --------------------------------------------------------------------------------------------------------
  const canes: Spot[] = [], bushes: Spot[] = [], stones: Spot[] = [], line = ring.slice(0, -1), thick = (x: number, k: number): number => 0.5 + 0.28 * sin(x * 0.043 + k * 2.1) + 0.24 * sin(x * 0.117 + k * 5.3) + 0.16 * sin(x * 0.31 + k)
  for (const north of [true, false]) {
    const knots = north ? BANKS.north : BANKS.south, side = north ? 0 : 1
    let n = 0
    for (let x = -372; x < 1368; x += full ? 0.62 : 1.05) {
      if (++n % 60 === 0) yield
      const walk = bend(x, knots)
      if (walk < 1.2) continue
      const { z, nx, nz } = edge(line, x, north), water = 0.75 + walk * 1.333, put = (d: number, y: number, size: number): Spot => ({ at: [x + nx * d, WATER_LEVEL + y, z + nz * d, random() * PI * 2], size, own: random(), north })
      // Over the bank: level as far as the walk goes, and down from there into the water.
      const ground = (d: number): number => (d < 0.75 + walk ? 0.8 : 0.8 - (1.2 * (d - 0.75 - walk)) / (walk * 0.5))
      if (dark(x + nx * water, z + nz * water)) { if (random() < 0.4) stones.push(put(water - 0.1 + random() * 0.3, -0.08, 0.8 + 0.5 * random())); continue }
      const dense = thick(x, side), more = north ? 0.42 : 0.12
      for (let k = 0; k < 2; k += 1) if (random() < dense + more - 0.12 * k) {
        const d = water - 1.0 + random()
        canes.push(put(d, max(-0.12, ground(d)) - 0.05, (0.72 + 0.42 * dense + 0.3 * random()) * (north ? 1 : 0.86)))
      }
      if (random() < (north ? 0.05 : 0.17) * (full ? 1 : 1.6) * (1.3 - dense)) { const d = 0.75 + walk * (0.72 + 0.35 * random()); bushes.push(put(d, ground(d) - 0.05, 0.75 + 0.55 * random())) }
      if (random() < 0.30) { const d = water - 0.35 + 0.6 * random(); stones.push(put(d, ground(d) + 0.02, 0.7 + 0.8 * random())) }
    }
  }
  yield
  // --- Beyond the last floats: canes as tall as two men, from one bank to the other --------------------------------------------------
  const tall: Spot[] = []
  for (let i = 0; i < (full ? 520 : 300); i += 1) {
    const x = 1337 + 33 * random() ** 0.8, a = edge(line, x, true), b = edge(line, x, false), t = random(), z = a.z + 3 + (b.z - a.z - 6) * t
    // They come out farther by the banks than in the middle.
    if (x < 1337 + 11 * sin(PI * t) + 3 * sin(z * 0.7)) continue
    tall.push({ at: [x, WATER_LEVEL - 0.1, z, random() * PI * 2], size: 2.1 + 1.0 * random(), own: random() })
  }
  if (full) sow(canes, [reeds(2, 3), 16], [reeds(1, 5), 60], [reeds(0, 7), 230])
  else sow(canes, [reeds(1, 5), 26], [reeds(0, 7), 140])
  yield
  sow(tall, [reeds(1, 11), 70], [reeds(0, 13), 420])
  if (full) sow(bushes, [oleander(2, 8), 14], [oleander(1, 9), 60], [oleander(0, 10), 240])
  else sow(bushes, [oleander(1, 9), 24], [oleander(0, 10), 150])
  yield
  sow(stones, [stone(21), full ? 90 : 50])

  // --- The floats, each line on its rope ------------------------------------------------------------------------------------------------
  const small: Spot[] = [], large: Spot[] = []
  const ropes = new Sprig()
  for (const [a, b] of FLOATS) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), count = round(l / 1.45), at = (t: number): readonly [number, number] => [a[0] + (b[0] - a[0]) * t + 2.4 * sin(PI * t) * (a[0] < 0 ? 1 : -1), a[1] + (b[1] - a[1]) * t]
    for (let i = 0; i <= count; i += 1) { const [x, z] = at(i / count); (i % 5 === 2 ? large : small).push({ at: [x, WATER_LEVEL + 0.02, z, i * 1.3], size: 1, own: (i * 0.137) % 1 }) }
    const path = Array.from({ length: count * 4 + 1 }, (_, i): Vec3 => { const [x, z] = at(i / (count * 4)); return [x, WATER_LEVEL + 0.012 - 0.05 * abs(sin((i * PI) / 4)), z] })
    for (const across of [[1, 0, 0], [0, 1, 0]] as const) ropes.blade(path, () => 0.030, across, () => [0.36, 0.31, 0.20], () => 0, OF.rope)
  }
  sow(small, [float(false), 260])
  sow(large, [float(true), 420])
  // The ropes are drawn whole, wherever one is: they are two threads.
  const ropes_ = new Crop([{ at: [0, 0, 0, 0], size: 1, own: 0 }], [[ropes, Infinity]], material, () => [99, 0])
  ropes_.choose(0, 0, 1, 0, 9)
  group.add(...ropes_.meshes)
  yield

  // --- The light of each projector, on the stone behind it ----------------------------------------------------------------------------------
  const wall = new THREE.ShaderMaterial({ uniforms, vertexShader: WALL_VERTEX, fragmentShader: WALL_FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })
  if (festive && lamps.length) {
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    geometry.setAttribute('aFoot', new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(([foot]) => foot)), 3))
    geometry.setAttribute('aHead', new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(([, head]) => head)), 3))
    geometry.setAttribute('aTurn', new THREE.InstancedBufferAttribute(new Float32Array(lamps.map((_, i) => (i % 2 ? 1 : -1))), 1))
    geometry.instanceCount = lamps.length
    const mesh = new THREE.Mesh(geometry, wall)
    mesh.frustumCulled = mesh.matrixAutoUpdate = false
    mesh.renderOrder = 6
    mesh.layers.enable(MIRROR)
    group.add(mesh)
    const lathe = new THREE.LatheGeometry([[0.65, 0.1], [0.69, 8.4], [0.63, 16.4], [0.51, 23.6]].map(([r, y]) => new THREE.Vector2(r!, y!)), 28)
    // Before the page forgets it.
    lathe.computeBoundingSphere()
    const wash = new THREE.Mesh(handOver(lathe), wall.clone())
    wash.material.vertexShader = MAST_VERTEX
    wash.material.fragmentShader = MAST_FRAGMENT
    // A copy would have the clock stand still.
    wash.material.uniforms = uniforms
    wash.frustumCulled = wash.matrixAutoUpdate = false
    wash.renderOrder = 6
    wash.layers.enable(MIRROR)
    group.add(wash)
  }
  return {
    group,
    update(eye) {
      const { x, z } = eye.position, { elements } = eye.matrixWorld, ax = elements[8]!, az = elements[10]!, l = hypot(ax, az)
      // Looking straight down there is no way one looks.
      const half = l < 0.35 ? PI : min(PI, Math.atan(Math.tan((eye.fov * PI) / 360) * eye.aspect) / l + 0.10)
      for (const crop of crops) crop.choose(x, z, -ax / (l || 1), -az / (l || 1), half)
    },
    dispose() {
      group.traverse((one) => { const { geometry, material: own } = one as THREE.Mesh; geometry?.dispose(); (own as THREE.Material | undefined)?.dispose() })
      material.dispose()
      wall.dispose()
    },
  }
}
