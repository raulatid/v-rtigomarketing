/**
 * The monument to the Burial of the Sardine: ten metres of head and back out of the Segura, a fin and the end of a tail, twenty of fish
 * between them. Cast in bronze and gone green, with its folds round the eye and its scales one over another: those are said by how high
 * the skin stands in each place, and the light finds them. It is what one presses for the boat (`boatDoor.ts`), and from the boat it is
 * passed at arm's length.
 */
import * as THREE from 'three'
import { WATER_LEVEL } from '../format'
import { COMMON, OUTPUT } from '../glsl'
import type { Shared } from '../materials'
import { dusky } from '../nightSky'
import { handOver } from '../shape'

type Vec3 = readonly [number, number, number]
const { PI, sin, cos, min, max, hypot, sqrt, abs } = Math
const Y = WATER_LEVEL
/** Metres from its nose, to the west; then the height of its middle over the water, half its height and half its width there. */
const RIBS: readonly (readonly [number, number, number, number])[] = [
  [0, 1.70, 0.64, 0.33], [0.3, 1.66, 0.86, 0.60], [0.9, 1.50, 1.05, 0.85], [1.8, 1.26, 1.16, 0.98], [2.8, 0.98, 1.16, 1], [4, 0.58, 1.05, 0.91], [5.4, 0.08, 0.89, 0.77], [6.9, -0.48, 0.72, 0.58], [8.4, -1.08, 0.56, 0.42], [9.2, -1.42, 0.48, 0.34],
]
const LONG = 8.8
/** Round between the ribs, not bent at them. */
function rib(t: number): [number, number, number] {
  let i = 1
  while (i < RIBS.length - 2 && RIBS[i + 1]![0] < t) i += 1
  if (t < RIBS[1]![0]) i = 0
  const a = RIBS[max(0, i - 1)]!, b = RIBS[i]!, c = RIBS[i + 1]!, d = RIBS[min(RIBS.length - 1, i + 2)]!, f = (t - b[0]) / (c[0] - b[0])
  return [1, 2, 3].map((k) => {
    const m0 = i ? ((c[k]! - a[k]!) / (c[0] - a[0])) * (c[0] - b[0]) : c[k]! - b[k]!, m1 = ((d[k]! - b[k]!) / (d[0] - b[0])) * (c[0] - b[0]), q = f * f, r = q * f
    return (2 * r - 3 * q + 1) * b[k]! + (r - 2 * q + f) * m0 + (3 * q - 2 * r) * c[k]! + (r - q) * m1
  }) as [number, number, number]
}
/** On its skin: `a` goes round from the back, towards the north. */
function skin(t: number, a: number): Vec3 {
  const [h, tall, wide] = rib(t)
  return [-189.4 + t * 0.99, Y + h + cos(a) * tall, 198.9 + t * 0.13 - sin(a) * wide * (1 - 0.10 * max(0, cos(a)) ** 3)]
}

/** What a piece of it is, for the shader. */
const PART = { body: 0, face: 1, fin: 2 } as const

class Cast {
  private readonly position: number[] = []
  private readonly at: number[] = []
  private readonly index: number[] = []
  net(us: number, vs: number, part: number, put: (u: number, v: number) => { p: Vec3; at: readonly [number, number, number] }, turned = false): void {
    const from = this.position.length / 3
    for (let j = 0; j <= vs; j += 1) for (let i = 0; i <= us; i += 1) { const { p, at } = put(i / us, j / vs); this.position.push(...p); this.at.push(...at, part) }
    for (let j = 0; j < vs; j += 1) for (let i = 0; i < us; i += 1) {
      const a = from + j * (us + 1) + i, b = a + 1, c = b + us + 1, d = a + us + 1
      if (turned) this.index.push(a, c, b, a, d, c)
      else this.index.push(a, b, c, a, c, d)
    }
  }
  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('aAt', new THREE.Float32BufferAttribute(this.at, 4))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    return geometry
  }
}
const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const between = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
/** A smooth way through some points. */
function through(points: readonly Vec3[]): (t: number) => Vec3 {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), p = new THREE.Vector3()
  return (t) => { curve.getPoint(min(1, max(0, t)), p); return [p.x, p.y, p.z] }
}

/** `fine`: for whoever goes by it; the other is for the rest of the city. */
export function castSardine(fine: boolean): THREE.BufferGeometry {
  const cast = new Cast(), along = fine ? 84 : 22, round_ = fine ? 60 : 18
  // --- Head and back. Its seam is under the water. ---
  cast.net(round_, along, PART.body, (u, v) => {
    const t = LONG * v ** 1.12, a = (u * 2 - 1) * PI, steps = 14
    // Metres round it from the middle of its back.
    let r = 0, was = skin(t, 0)
    for (let k = 1; k <= steps; k += 1) { const now = skin(t, (a * k) / steps); r += hypot(now[1] - was[1], now[2] - was[2]); was = now }
    return { p: skin(t, a), at: [t, r * Math.sign(a), 0] }
  }, true)
  // The blunt front, split from top to bottom, that closes on its lips.
  cast.net(round_, fine ? 7 : 2, PART.face, (u, v) => {
    const a = (u * 2 - 1) * PI, rim = skin(0, a), k = 1 - v, [h, tall, wide] = rib(0), swell = 0.13 * sqrt(max(0, 1 - k * k)), z = (rim[2] - 198.9) * k, y = (rim[1] - Y - h) * k
    return { p: [rim[0] - swell + 0.05 * (1 - k), Y + h + y, 198.9 + z], at: [z / wide, y / tall, 0] }
  })
  // --- What it shows of its fin and of its tail: a blade between two edges, thick at the root. ---
  const blade = (us: number, vs: number, lead: (t: number) => Vec3, trail: (t: number) => Vec3, thick: (u: number, v: number) => number, flesh: number): void => {
    const a = lead(0), b = trail(0), l = hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l
    for (const s of [-1, 1]) cast.net(us, vs, PART.fin, (u, v) => {
      // Its far edge is worn between one ray and the next.
      const q = trail(v), torn = u > 0.999 ? 0.022 * abs(sin(v * 47)) * (1 - v) : 0, p = between(lead(v), q, u - torn), w = u > 0.999 || u < 0.001 ? 0 : thick(u, v) * s
      return { p: [p[0] + nx * w, p[1], p[2] + nz * w], at: [hypot(p[0] - a[0], p[2] - a[2]), p[1] - Y, u + flesh * 10] }
    }, s < 0)
  }
  const n = fine ? 3 : 1
  blade(6 * n, 8 * n,
    through([[-173.3, Y - 0.45, 201.05], [-172.2, Y - 0.05, 201.24], [-170.6, Y + 0.42, 201.48], [-169.1, Y + 1.12, 201.70], [-168.0, Y + 2.05, 201.90], [-167.2, Y + 2.95, 202.08], [-166.86, Y + 3.42, 202.17]]),
    through([[-165.9, Y - 0.75, 202.25], [-166.2, Y - 0.2, 202.2], [-166.75, Y + 0.45, 202.1], [-167.0, Y + 1.15, 202.06], [-166.95, Y + 2.05, 202.1], [-166.8, Y + 2.9, 202.16], [-166.82, Y + 3.44, 202.18]]),
    (u, v) => (0.02 + 0.30 * max(0, 1 - v * 2.6) ** 1.6 + 0.075 * (1 - v)) * sqrt(sin(PI * min(1, max(0, u)))), 1)
  blade(4 * n, 4 * n,
    through([[-176.9, Y - 0.25, 200.42], [-176.2, Y + 0.12, 200.5], [-175.6, Y + 0.44, 200.58], [-175.12, Y + 0.70, 200.64]]),
    through([[-174.7, Y - 0.3, 200.7], [-175.0, Y + 0.05, 200.66], [-175.15, Y + 0.36, 200.64], [-175.08, Y + 0.71, 200.65]]),
    (u, v) => (0.012 + 0.06 * (1 - v)) * sqrt(sin(PI * min(1, max(0, u)))), 0)
  return cast.build()
}

const VERTEX = /* glsl */ `
attribute vec4 aAt; // metres along it and round it, or up; how far across a fin, and ten more if there is flesh under it; and which piece it is
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
flat varying float vPart;
void main() {
  vP = position;
  vN = normal;
  vAt = aAt.xyz;
  vPart = aAt.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uLively;
uniform float uBlow; // a hand is over it
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
flat varying float vPart;
float ring(float d, float at, float wide) { float k = (d - at) / wide; return exp(-k * k); }
/** Scales with their free edge towards the tail, each over two of the next row. x: how high it stands there; y: 1 on that edge; z: which one it is. */
vec3 scales(vec2 at, vec2 size) {
  float row = floor(at.x / size.x);
  for (int j = 1; j >= 0; j--) {
    float r = row - float(j), line = at.y / size.y + 0.5 * mod(r, 2.0), k = floor(line + 0.5);
    vec2 q = vec2(at.x - r * size.x, (line - k) * size.y);
    float bow = sqrt(max(0.0, 1.0 - pow(2.0 * q.y / size.y, 2.0))), edge = size.x * (1.0 + 0.62 * bow);
    if (j == 0 || q.x < edge) {
      float up = q.x / (size.x * 1.62), keel = exp(-pow(q.y / (size.y * 0.09), 2.0)) * smoothstep(0.1, 0.5, up) * smoothstep(1.0, 0.7, up);
      return vec3(0.016 + 0.052 * up + 0.012 * keel - 0.020 * (1.0 - bow), smoothstep(0.045, 0.012, edge - q.x) * step(0.05, bow), hash2(vec2(r, k)));
    }
  }
  return vec3(0.0);
}
/** Where its head ends, by how far round it one is. */
float gill(float r) { return 2.72 + 0.42 * cos(clamp((r - 1.35) * 1.25, -1.6, 1.6)); }
/** How far the bronze stands out there, in metres. */
float relief(vec3 to) {
  vec2 at = to.xy;
  if (vPart > 1.5) {
    // A fin: rays that open from its root and split in two on the way, and scales over the flesh of it.
    float u = mod(to.z, 10.0), ray = u * 62.0 + 0.8 * noise(at * 0.9), h = 0.013 * sin(ray) + 0.006 * sin(ray * 2.0 + 1.0) * smoothstep(0.7, 1.6, at.y);
    if (to.z > 5.0 && at.y < 0.62 + 0.30 * u + 0.05 * sin(u * 31.0)) return 0.02 + scales(vec2(at.x * 0.45 + at.y * 0.9, at.y * 0.45 - at.x * 0.9), vec2(0.17, 0.23)).x * 0.9;
    return h;
  }
  if (vPart > 0.5) {
    // Its lips: a slit from top to bottom, open where the water comes out.
    float open_ = 0.10 + 0.22 * exp(-pow((at.y - 0.40) / 0.20, 2.0)), x = abs(at.x + 0.05 * sin(at.y * 5.0));
    return 0.06 * ring(x, open_ + 0.14, 0.12) + 0.012 * sin(x * 38.0 + 2.0 * sin(at.y * 3.0)) - 0.10 * smoothstep(open_ + 0.03, open_ - 0.03, x);
  }
  float r = abs(at.y), end = gill(r), d = length(vec2(at.x - 1.42, (r - 1.24) * 0.94));
  if (at.x > end) return scales(vec2(at.x - 0.10 * cos(r * 1.4), at.y), vec2(0.27, 0.36)).x;
  // The eye: a ball, its lid, and one ring outside another.
  float h = 0.070 + 0.105 * sqrt(max(0.0, 1.0 - d * d / 0.0484)) + 0.050 * ring(d, 0.33, 0.050) - 0.030 * ring(d, 0.415, 0.035) + 0.062 * ring(d, 0.52, 0.070) - 0.020 * ring(d, 0.64, 0.05);
  // The folds of its face go round the eye, and by the lips they stand upright.
  float bent = d + 0.26 * noise(at * vec2(1.5, 1.1) + 3.0) + 0.05 * noise(at * 5.0), folds = sin(bent * 21.0) * 0.5 + 0.5;
  h += 0.046 * (folds * folds - 0.35) * smoothstep(0.60, 0.78, d) * smoothstep(2.0, 0.9, d) + 0.020 * sin(at.x * 34.0 + 3.0 * noise(vec2(r * 1.3, at.x))) * smoothstep(0.55, 0.15, at.x);
  // And the lid of the gill, in two leaves.
  h += 0.030 * smoothstep(0.03, -0.03, at.x - end + 0.30) - 0.028 * ring(at.x, end - 0.29, 0.030);
  return h + 0.024 * smoothstep(-0.16, -0.02, at.x - end);
}
float web(vec2 p, float t) {
  vec2 q = p + 2.6 * vec2(noise(p * 0.13 + t * 0.02), noise(p * 0.13 + 17.0 - t * 0.02)), i = q;
  float c = 1.0;
  for (int n = 0; n < 3; n++) {
    float k = t * (1.0 - 3.5 / float(n + 1));
    i = q + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
    c += 0.8 / length(1.0 / max(abs(vec2(sin(i.x + k), cos(i.y + k))), 0.001));
  }
  c = max(1.17 - pow(c / 3.4, 1.4), 0.0);
  c *= c;
  return c * c;
}
void main() {
  float over = vP.y - ${Y.toFixed(2)};
  // Seen from under the water is its image in it, and that has nothing below.
  if (cameraPosition.y < ${Y.toFixed(2)} && over < 0.0) discard;
  vec3 V = normalize(vP - cameraPosition), G = normalize(vN);
  float px = max(length(dFdx(vP)), length(dFdy(vP))), near = 1.0 - smoothstep(0.02, 0.11, px), fine = 1.0 - smoothstep(0.003, 0.014, px);
  vec2 at = vAt.xy;
  // The way its skin leans, from how high it stands here and a step aside to each side of the picture.
  float h = relief(vAt);
  vec3 dx = dFdx(vP), dy = dFdy(vP), across = cross(dy, G), down = cross(G, dx);
  float turn = dot(dx, across);
  float hx = relief(vAt + dFdx(vAt)) - h, hy = relief(vAt + dFdy(vAt)) - h;
  vec3 lean = sign(turn) * (hx * across + hy * down), N = normalize(abs(turn) * G - clamp(length(lean), 0.0, 1.35 * abs(turn)) * normalize(lean + 1e-9) * near);
  vec3 s = vPart < 0.5 && at.x > gill(abs(at.y)) ? scales(vec2(at.x - 0.10 * cos(abs(at.y) * 1.4), at.y), vec2(0.27, 0.36)) : vec3(0.05, 0.0, 0.5);
  // Bronze: brown where the river licks it, green everywhere else, bluer in what is deep, pale and rubbed on what stands out.
  float stain = fbm(at * vec2(0.9, 0.5) + 4.0), run = fbm(vec2(at.x * 2.6, at.y * 0.45) + 8.0), grain = sharp(at * 26.0);
  vec3 albedo = mix(vec3(0.150, 0.215, 0.180), vec3(0.235, 0.275, 0.235), smoothstep(0.30, 0.70, stain));
  albedo = mix(albedo, vec3(0.085, 0.215, 0.200), 0.75 * smoothstep(0.52, 0.72, run));
  albedo = mix(albedo, vec3(0.115, 0.075, 0.042), 0.62 * smoothstep(0.55, 0.40, run) * smoothstep(0.42, 0.62, stain));
  albedo *= 0.80 + 0.40 * s.z * near + 0.20 * (1.0 - near);
  float deep = smoothstep(0.075, 0.010, h) * near;
  albedo *= 1.0 - 0.55 * deep;
  albedo = mix(albedo, vec3(0.390, 0.410, 0.345), 0.55 * s.y * near + 0.20 * smoothstep(0.085, 0.135, h) * near);
  albedo *= 1.0 + 0.30 * (grain - 0.5) * fine;
  if (vPart > 0.5 && vPart < 1.5) {
    float open_ = 0.10 + 0.22 * exp(-pow((at.y - 0.40) / 0.20, 2.0)), x = abs(at.x + 0.05 * sin(at.y * 5.0));
    albedo *= 1.0 - 0.94 * smoothstep(open_ + 0.02, open_ - 0.04, x);
  }
  // What it has of the river: a black band, slime over it, and wet as far as its own water splashes.
  float line = over + 0.10 * (stain - 0.5);
  albedo = mix(albedo, vec3(0.022, 0.028, 0.012), smoothstep(0.20, 0.06, line));
  albedo = mix(albedo, albedo * vec3(0.52, 0.66, 0.38), smoothstep(0.75, 0.15, line));
  float wet = max(smoothstep(0.55, 0.05, line), 0.75 * smoothstep(2.6, 0.3, at.x) * step(vPart, 1.5) * smoothstep(0.35, 0.62, run + 0.2));
  // Two lamps under the water look up at it, white, and the river moves in their light.
  float t = uTime * uLively, moving = mix(web(vec2(vP.x + vP.z * 0.4, vP.y * 1.2) * 2.1, t * 0.6), 0.25, smoothstep(0.05, 0.25, px));
  vec3 lamps = vec3(0.60, 0.68, 0.70) * (0.55 + 0.45 * smoothstep(0.75, -0.45, N.y)) * exp(-max(over, 0.0) * 0.42) * (0.58 + 0.95 * moving) * smoothstep(12.0, 2.0, abs(vP.x + 185.0) * step(vP.x, -178.0) + 2.0 * step(-178.0, vP.x));
  vec3 light = uSkyLight * (0.62 + 0.50 * N.y) + streetLight(vP.xz).rgb * 0.30 * (0.7 + 0.3 * N.y) + lamps + vec3(0.60, 0.34, 0.13) * uBlow * (0.35 + 0.65 * max(dot(N, -V), 0.0));
  vec3 to = uBeam.xyz - vP;
  light += beam(vP) * max(dot(N, normalize(to)), 0.0) * 1.3;
  light *= 1.0 - 0.45 * deep;
  // It shines as worn bronze does: a little everywhere, and like glass where it is wet.
  vec3 R = reflect(V, N), sky = mix(${dusky(0.09, 0.09, 0.12)}, ${dusky(0.028, 0.048, 0.105)}, smoothstep(-0.05, 0.6, R.y));
  float fres = 0.10 + 0.90 * pow(1.0 - max(dot(-V, N), 0.0), 5.0), glint = pow(max(dot(R, normalize(vec3(-0.25, -0.55, 0.45))), 0.0), mix(14.0, 60.0, wet));
  vec3 color = albedo * light + (sky * (0.45 + 1.4 * wet) + lamps * glint * mix(0.8, 3.4, wet)) * fres * (0.6 + 0.8 * grain * fine + 0.4 * (1.0 - fine));
  color += beam(vP) * pow(max(dot(R, normalize(to)), 0.0), 24.0) * mix(0.25, 1.2, wet);
  // A little snow, where its back is flat and no water falls: it lies in the shelter of each scale.
  vec4 snow = lain(vP.xz * 1.3 + 7.0, 0.30 + 1.9 * max(0.97 - G.y, 0.0) + 5.0 * max(h - 0.050, 0.0) * near + 0.5 * (stain - 0.45), px * 1.3);
  float cover = snow.x * uSnow * smoothstep(0.62, 0.86, G.y) * smoothstep(1.7, 2.6, at.x) * step(vPart, 0.5) * smoothstep(0.35, 0.7, over);
  color = mix(color, vec3(0.74, 0.80, 0.90) * snow.z * (light + lamps * 0.3), cover * 0.94);
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

export interface Sardine { object: THREE.Group; /** Which of the two is drawn, by how far off one is. */ choose(far: number): void }
export function buildSardine(shared: Shared, own: { uBlow: { value: number }; uLively: { value: number } }, small = false): Sardine {
  const material = new THREE.ShaderMaterial({ uniforms: { ...shared, ...own } as unknown as Record<string, THREE.IUniform>, vertexShader: VERTEX, fragmentShader: FRAGMENT })
  const piece = (which: boolean): THREE.Mesh => {
    const geometry = castSardine(which)
    // Measured before its numbers go to the card: nobody can afterwards, and it is asked for in every picture.
    geometry.computeBoundingSphere()
    const mesh = new THREE.Mesh(handOver(geometry), material)
    mesh.matrixAutoUpdate = false
    mesh.userData.mirrored = true
    return mesh
  }
  const fine = piece(true), plain = piece(false), object = Object.assign(new THREE.Group(), { name: 'sardine' })
  object.add(fine, plain)
  fine.visible = false
  return { object, choose(far) { fine.visible = far < (small ? 130 : 190); plain.visible = !fine.visible } }
}
