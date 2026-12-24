/** What is loose in the belfry: the snow that comes in and the one a blow shakes off a yoke, the pigeons, and the haze round each flame. */
import * as THREE from 'three'
import { COMMON, OUTPUT } from '../glsl'
import type { Shared } from '../materials'
import { FRONTS, ROOM } from './belfryBells'
import type { Vec3 } from './belfryClay'
import { TIES } from './belfryRoom'
import { seeded } from '../shape'
import { LANTERNS } from './belfryShader'

export const BURSTS = 3
export interface AirUniforms {
  uLamp: { value: THREE.Vector4[] }
  /** Where and when each of the last blows shook the snow off, and how much. */
  uBurst: { value: THREE.Vector4[] }
  uBurstSize: { value: THREE.Vector4[] }
  /** Seconds since the pigeons left, and how long until they are back. */
  uFlock: { value: THREE.Vector2 }
  uNow: { value: number }
}

const SNOW_VERTEX = /* glsl */ `
#define LANTERNS ${LANTERNS}
uniform float uNow;
uniform float uHeight;
uniform vec4 uLamp[LANTERNS];
uniform vec4 uBurst[${BURSTS}];
uniform vec4 uBurstSize[${BURSTS}];
attribute vec4 aSeed;
attribute float aSort; // the front it comes in by, or 4 and more for those a blow shakes off
varying vec4 vLit;
void main() {
  vec3 p;
  float size, there;
  if (aSort < 3.5) {
    int k = int(aSort + 0.5);
    vec2 o = k == 0 ? vec2(0.0, 1.0) : k == 1 ? vec2(1.0, 0.0) : k == 2 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0), r = vec2(-o.y, o.x);
    float life = 5.5 + 3.0 * aSeed.w, t = fract(uNow / life + aSeed.x * 7.0), gust = 0.7 + 0.5 * sin(uNow * 0.37 + float(k) * 1.7);
    // In with the wind through the opening, and down to the floor as it gives out.
    float w = 6.2 - (3.4 + 1.8 * aSeed.y) * gust * (1.0 - (1.0 - t) * (1.0 - t)), u = (aSeed.z - 0.5) * 2.7 + sin(uNow * 0.8 + aSeed.w * 40.0) * 0.22;
    p = vec3(r.x * u + o.x * w, 60.0 + 6.4 * aSeed.y - t * (2.2 + 4.0 * aSeed.w) + 0.2 * sin(uNow * 1.3 + aSeed.x * 60.0), r.y * u + o.y * w);
    size = 0.011 + 0.012 * aSeed.w;
    there = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.75, t) * step(${ROOM.floor.toFixed(1)}, p.y);
  } else {
    int k = int(aSort - 3.5);
    vec4 burst = uBurst[k], area = uBurstSize[k];
    float t = uNow - burst.w - aSeed.w * 0.25, fall = 2.4 * (t - 0.42 * (1.0 - exp(-t / 0.42)));
    vec3 off = (aSeed.xyz - 0.5) * 2.0;
    p = burst.xyz + vec3(off.x * area.x, off.y * area.y, off.z * area.z) + vec3(sin(aSeed.x * 50.0 + t * 3.0), 0.0, cos(aSeed.z * 50.0 + t * 2.6)) * 0.16 * t;
    p.y -= fall * (0.55 + 0.75 * aSeed.y);
    size = 0.007 + 0.021 * aSeed.w * aSeed.w;
    there = step(0.0, t) * step(aSeed.y, area.w) * smoothstep(3.4, 2.2, t) * step(${ROOM.floor.toFixed(1)}, p.y);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = there > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  float wanted = size * projectionMatrix[1][1] * 0.5 * uHeight / max(-mv.z, 0.2);
  gl_PointSize = clamp(wanted * 1.5, 1.5, 26.0);
  vec3 lit = vec3(0.16, 0.20, 0.30);
  for (int i = 0; i < LANTERNS; i++) { vec3 to = uLamp[i].xyz - p; lit += vec3(1.0, 0.62, 0.32) * uLamp[i].w * 0.22 / (dot(to, to) + 0.4); }
  vLit = vec4(lit, there * min(1.0, wanted) * smoothstep(0.15, 0.6, -mv.z));
}
`
const SNOW_FRAGMENT = /* glsl */ `
varying vec4 vLit;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.2, r) * vLit.a * 0.9;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vLit.rgb, a);
${OUTPUT}
}
`
export function buildFlakes(uniforms: AirUniforms & Shared, small: boolean): THREE.Points {
  const drifting = small ? 260 : 620, shaken = small ? 110 : 260, count = drifting + shaken * BURSTS, random = seeded(12), geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count * 4 }, random), 4))
  // The wind is from the river: more by those two fronts than by the others.
  geometry.setAttribute('aSort', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => (i < drifting ? [0, 1, 1, 0, 3, 0, 1, 2][i % 8]! : 4 + Math.floor((i - drifting) / shaken))), 1))
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms: uniforms as unknown as Record<string, THREE.IUniform>, vertexShader: SNOW_VERTEX, fragmentShader: SNOW_FRAGMENT, transparent: true, depthWrite: false }))
  points.frustumCulled = false
  points.renderOrder = 22
  return points
}

const BIRD_VERTEX = /* glsl */ `
#define LANTERNS ${LANTERNS}
uniform float uNow;
uniform vec2 uFlock;
uniform vec4 uLamp[LANTERNS];
attribute vec3 aHome; // where it sleeps
attribute vec4 aWay; // which way it looks there, the front it leaves by, its lot, how grey
attribute vec2 aPart; // how far out on a wing, and what it is
varying vec3 vLit;
varying vec3 vTone;
/** Where it is so long after leaving: off its perch, out by an opening, round over the roofs, and back the same way. */
vec3 track(float t) {
  float back = uFlock.y - t, s = min(t, back);
  int k = int(aWay.y + 0.5);
  vec2 o = k == 0 ? vec2(0.0, 1.0) : k == 1 ? vec2(1.0, 0.0) : k == 2 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0), r = vec2(-o.y, o.x);
  vec3 gate = vec3(o.x * 5.6 + r.x * (aWay.z - 0.5) * 1.8, 64.4 + 1.3 * aWay.z, o.y * 5.6 + r.y * (aWay.z - 0.5) * 1.8), p;
  float first = 1.15 + 0.5 * aWay.z;
  if (s < first) { float e = s / first; p = mix(aHome, gate, e * e * (3.0 - 2.0 * e)); p.y -= 0.5 * sin(e * 3.1416) * step(gate.y, aHome.y + 9.0); }
  else {
    float a = (s - first) * (0.42 + 0.1 * aWay.z) * (aWay.z > 0.5 ? 1.0 : -1.0), out_ = 26.0 * (1.0 - exp(-(s - first) * 0.42));
    p = gate + vec3(o.x, 0.0, o.y) * out_ * cos(a * 0.55) + vec3(r.x, 0.0, r.y) * out_ * sin(a) + vec3(0.0, 1.6 * sin(s * 0.7 + aWay.z * 9.0) + out_ * 0.10, 0.0);
  }
  return p;
}
void main() {
  float t = uFlock.x - aWay.z * 0.55;
  bool flying = t > 0.0 && t < uFlock.y;
  vec3 at = aHome, ahead = vec3(sin(aWay.x), 0.0, cos(aWay.x)), q = position;
  if (flying) { at = track(t); vec3 go = track(t + 0.06) - at; if (length(go) > 0.004) ahead = normalize(go); }
  float beat = flying ? sin(uNow * (31.0 + 7.0 * aWay.z) + aWay.z * 30.0) : 0.0, landing = flying ? smoothstep(0.0, 0.25, min(t, uFlock.y - t)) : 0.0;
  if (aPart.y > 0.5 && aPart.y < 1.5) {
    // A wing: spread and beating, or folded along the back.
    float side = sign(q.x + 0.00001), out_ = aPart.x;
    vec3 open = vec3(side * (0.03 + out_ * 0.30 * cos(beat * 0.9)), 0.035 + out_ * 0.30 * sin(beat * 0.9) * (0.6 + 0.4 * out_), q.z);
    q = mix(vec3(side * (0.040 - 0.018 * out_), 0.045 - 0.035 * out_, q.z * 0.75 - 0.10 * out_), open, landing);
  } else if (aPart.y > 1.5) {
    // The head: still, and then somewhere else, as they do.
    float turn = flying ? 0.0 : (fract(sin(floor(uNow * 0.9 + aWay.z * 13.0) * 12.9 + aWay.z * 70.0) * 437.5) - 0.5) * 2.2;
    vec3 n = q - vec3(0.0, 0.10, 0.075);
    q = vec3(n.x * cos(turn) + n.z * sin(turn), n.y, n.z * cos(turn) - n.x * sin(turn)) + vec3(0.0, 0.10, 0.075);
  }
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), ahead) + vec3(0.0001, 0.0, 0.0)), up = cross(ahead, right);
  vec3 n = normalize(right * normal.x + up * normal.y + ahead * normal.z), p = at + right * q.x + up * q.y + ahead * q.z;
  vec3 lit = vec3(0.075, 0.095, 0.15) * (0.8 + 0.4 * n.y);
  for (int i = 0; i < LANTERNS; i++) { vec3 to = uLamp[i].xyz - p; lit += vec3(1.0, 0.60, 0.29) * uLamp[i].w * max(dot(n, normalize(to)) + 0.25, 0.0) / (dot(to, to) + 0.4); }
  vLit = lit;
  vTone = mix(vec3(0.20, 0.215, 0.25), vec3(0.055, 0.06, 0.075), aWay.w) * (aPart.y > 1.5 ? vec3(0.45, 0.62, 0.60) : vec3(1.0)) * (aPart.y > 0.5 && aPart.y < 1.5 && aPart.x > 0.55 ? 0.45 : 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`
const BIRD_FRAGMENT = /* glsl */ `
varying vec3 vLit;
varying vec3 vTone;
void main() {
  gl_FragColor = vec4(vTone * vLit, 1.0);
${OUTPUT}
}
`
/** A pigeon: a breast, a tail, a head and two wings of three feathers' lengths. */
function pigeon(): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], part: number[] = []
  const put = (p: Vec3, n: Vec3, along: number, sort: number): void => { position.push(...p); normal.push(...n); part.push(along, sort) }
  /** An egg drawn out along `z`. */
  const egg = (c: Vec3, r: Vec3, sides: number, rings: number, sort: number): void => {
    const at = (i: number, j: number): [Vec3, Vec3] => { const a = (i / sides) * Math.PI * 2, b = (j / rings) * Math.PI, n: Vec3 = [Math.sin(b) * Math.sin(a), Math.sin(b) * Math.cos(a), -Math.cos(b)]; return [[c[0] + n[0] * r[0], c[1] + n[1] * r[1], c[2] + n[2] * r[2]], n] }
    for (let j = 0; j < rings; j += 1) for (let i = 0; i < sides; i += 1) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]] as const) { const [p, n] = at(a, b); put(p, n, 0, sort) }
  }
  egg([0, 0.03, 0], [0.052, 0.055, 0.115], 7, 5, 0)
  egg([0, 0.105, 0.09], [0.026, 0.028, 0.034], 6, 4, 2)
  for (const p of [[-0.02, 0.03, -0.08], [0.02, 0.03, -0.08], [0.035, 0.015, -0.21], [-0.02, 0.03, -0.08], [0.035, 0.015, -0.21], [-0.035, 0.015, -0.21]] as const) put(p, [0, 1, 0], 0, 0)
  for (const side of [1, -1]) for (let k = 0; k < 3; k += 1) {
    const a = k / 3, b = (k + 1) / 3, front = (t: number): number => 0.055 + 0.03 * Math.sin(t * 2.6) - 0.02 * t, rear = (t: number): number => -0.075 + 0.05 * t * t - 0.02 * t
    for (const [t, z] of [[a, front(a)], [a, rear(a)], [b, rear(b)], [a, front(a)], [b, rear(b)], [b, front(b)]] as const) put([side * 0.001, 0, z], [0, 1, 0], t, 1)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normal), 3))
  geometry.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(part), 2))
  return geometry
}
/** `small`: a phone, with half of them. */
export function buildPigeons(uniforms: AirUniforms & Shared, small: boolean): THREE.Mesh {
  let homes: { at: Vec3; look: number; by: number }[] = []
  const place = (front: 0 | 1 | 2 | 3, u: number, w: number, y: number, look = 0): void => {
    const { out, right } = FRONTS[front]
    homes.push({ at: [right[0] * u + out[0] * w, y, right[1] * u + out[1] * w], look: Math.atan2(-out[0], -out[1]) + look, by: front })
  }
  // On the bars, on the cornice, on the edge of the low openings and on the bench where nobody sits.
  place(0, -2.4, TIES, 66.985, 0.4); place(0, -2.05, TIES, 66.985, -0.2); place(1, 0.9, TIES, 67.155, 2.8); place(3, 1.3, TIES, 67.155, 0.2)
  place(0, 1.2, 4.28, 68.48, 0.5); place(0, 1.42, 4.28, 68.48, -0.7); place(1, -2.6, 4.28, 68.48, 0.1); place(2, 0.4, 4.28, 68.48, 0.9); place(3, 2.9, 4.28, 68.48, -0.3)
  place(0, 3.2, 5.1, 60.02, 2.6); place(1, 3.75, 5.05, 60.02, 0.6); place(1, 3.42, 5.12, 60.02, 3.3); place(3, -3.3, 5.1, 60.02, 2.9); place(2, 4.1, 4.2, ROOM.floor + 0.49, 0.5)
  if (small) homes = homes.filter((_, i) => i % 2 === 0)
  const random = seeded(33), geometry = new THREE.InstancedBufferGeometry(), body = pigeon()
  for (const [name, one] of Object.entries(body.attributes)) geometry.setAttribute(name, one)
  geometry.setAttribute('aHome', new THREE.InstancedBufferAttribute(new Float32Array(homes.flatMap(({ at }) => at)), 3))
  geometry.setAttribute('aWay', new THREE.InstancedBufferAttribute(new Float32Array(homes.flatMap(({ look, by }) => [look, by, random(), random() ** 2])), 4))
  geometry.instanceCount = homes.length
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: uniforms as unknown as Record<string, THREE.IUniform>, vertexShader: BIRD_VERTEX, fragmentShader: BIRD_FRAGMENT, side: THREE.DoubleSide }))
  mesh.frustumCulled = false
  return mesh
}

/** The haze of a flame in cold air: one square to each lantern, turned to whoever looks. */
export function buildHalos(uniforms: AirUniforms & Shared): THREE.Mesh {
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2) as unknown as THREE.InstancedBufferGeometry)
  geometry.instanceCount = LANTERNS
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: /* glsl */ `
#define LANTERNS ${LANTERNS}
uniform vec4 uLamp[LANTERNS];
varying vec3 vAt;
void main() {
  vec4 mv = modelViewMatrix * vec4(uLamp[gl_InstanceID].xyz, 1.0);
  vAt = vec3(position.xy, uLamp[gl_InstanceID].w * smoothstep(0.3, 1.4, -mv.z));
  // Before its bars, or they would cut it.
  mv.xyz += vec3(position.xy * 0.95, 0.0) - normalize(mv.xyz) * 0.22;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
${COMMON}
varying vec3 vAt;
void main() {
  float r = length(vAt.xy);
  vec3 c = vec3(1.0, 0.52, 0.20) * vAt.z * (0.055 * exp(-r * r * 26.0) + 0.0135 * pow(max(1.0 - r, 0.0), 2.0) * (0.7 + 0.6 * noise(vAt.xy * 2.0 + uTime * 0.05)));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 23
  return mesh
}

/** Between one place and another for whoever asked for less motion: the picture goes and comes back. */
export function buildVeil(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uDark; void main() { gl_FragColor = vec4(0.004, 0.006, 0.012, uDark); }',
    uniforms: { uDark: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
  }))
  veil.frustumCulled = false
  veil.renderOrder = 99
  veil.visible = false
  return veil
}
