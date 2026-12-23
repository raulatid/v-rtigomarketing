/**
 * The stage on the front of the department store: a cuckoo clock as tall as the wall (the one of 2025), before a night of snow
 * painted on cloth. One geometry and one draw: the vertex shader moves every piece, the other one says what it is made of.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { MAP_MIN, MAP_SIZE } from './format'
import { COMMON, OUTPUT } from './glsl'
import { DECK, FRONT, LONG } from './landmarks/storePlan'
import type { Shared } from './materials'
import { weld } from './shape'
import { cast, palm } from './storeCast'
import { clockHouse } from './storeClock'
import { DIAL, FLOOR, front, FRONTAGE, type Parts, type Play, RIDGE, SLOPE } from './storeParts'
import type { Turns } from './turns'

/** Middle of the stage along the long wall, half its width and its height. */
export const STAGE = 57.5, HALF = 18
const HIGH = FRONT - DECK
type Spot = readonly [number, number]
/** A wall seen from its street: metres along it and out of it, to the map. */
export function frame(a: Spot, b: Spot): (u: number, d: number) => [number, number] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
  return (u, d) => [a[0] + ux * u - uz * d, a[1] + uz * u + ux * d]
}

const VERTEX = /* glsl */ `
attribute vec4 aColor;
attribute vec4 aLimb; // the point it turns on, how far it swings, how fast it spins
attribute vec4 aBody; // its moment, how far it leans, how far it turns, about which x
attribute vec4 aJoint; // its elbow, how far that bends, and its part: 1 the cuckoo, 2 a door of its house, 4 a head
uniform float uClock;
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
varying vec3 vView;
flat varying vec4 vColor;
void turn(inout vec2 p, float a) { float s = sin(a), c = cos(a); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
/** There and back, with a rest at each end: a cam moves them, not a spring. */
float cam(float a) { float s = sin(a); s *= 1.5 - 0.5 * s * s; return s * (1.5 - 0.5 * s * s); }
void main() {
  vec3 p = position, n = normal;
  float beat = uClock * 2.1 + aBody.x, call = mod(uClock, 13.0), out_ = smoothstep(1.0, 1.9, call) * smoothstep(7.4, 6.6, call), a;
  if (aJoint.w > 0.5 && aJoint.w < 1.5) {
    a = 0.16 * max(0.0, sin(uClock * 7.0)) * out_;
    p.yz -= vec2(1.9, 1.7); turn(p.yz, a); turn(n.yz, a); p.yz += vec2(1.9, 1.7);
  } else if (aJoint.w > 1.5 && aJoint.w < 2.5) {
    a = aJoint.z * 1.95 * out_;
    p.xz -= aJoint.xy; turn(p.xz, a); turn(n.xz, a); p.xz += aJoint.xy;
  } else {
    a = aJoint.z * cam(beat + 1.3);
    p.xy -= aJoint.xy; turn(p.xy, a); turn(n.xy, a); p.xy += aJoint.xy;
  }
  a = aLimb.z * (aJoint.w == 1.0 ? sin(uClock * 14.0) * out_ : cam(beat)) + aLimb.w * uClock;
  p.xy -= aLimb.xy; turn(p.xy, a); turn(n.xy, a); p.xy += aLimb.xy;
  if (aJoint.w == 1.0) p.z += 1.75 * out_ - 0.35;
  a = aBody.y * cam(beat * 0.5);
  p.xy -= vec2(aBody.w, ${FLOOR.toFixed(1)}); turn(p.xy, a); turn(n.xy, a); p.xy += vec2(aBody.w, ${FLOOR.toFixed(1)});
  a = aBody.z * cam(uClock * 0.7 + aBody.x * 1.7) + (aJoint.w > 3.5 ? 0.5 * cam(uClock * 1.1 + aBody.x * 3.1) : 0.0);
  p.xz -= vec2(aBody.w, ${FRONTAGE}); turn(p.xz, a); turn(n.xz, a); p.xz += vec2(aBody.w, ${FRONTAGE});
  vAt = p;
  vN = n;
  vColor = aColor;
  vec4 world = modelMatrix * vec4(p, 1.0);
  vP = world.xyz;
  vView = transpose(mat3(modelMatrix)) * (cameraPosition - vP);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uClock;
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
varying vec3 vView;
flat varying vec4 vColor;
const vec3 PALE = vec3(0.62, 0.72, 1.0);
/** A range of mountains under snow: height and the side of each fold that looks at the moon. */
vec2 range(float x, float seed) {
  float h = 0.0, side = 0.0, size = 1.0, f = 0.16;
  for (int i = 0; i < 4; i++) { float t = fract(x * f + seed), k = abs(t - 0.5) * 2.0; h += (1.0 - k) * size * (0.6 + 0.4 * hash1(floor(x * f + seed) + seed)); side += (t < 0.5 ? 1.0 : -1.0) * size; size *= 0.42; f *= 2.3; seed += 3.7; }
  return vec2(h, side);
}
vec3 night(vec2 q, float px) {
  float up = q.y / ${HIGH.toFixed(1)}, e = max(px, 0.03);
  vec3 c = mix(vec3(0.10, 0.20, 0.62), vec3(0.018, 0.035, 0.21), smoothstep(0.25, 0.95, up)) * (0.85 + 0.35 * fbm(q * vec2(0.13, 0.3)));
  for (int i = 0; i < 2; i++) {
    // Stars, and among them flakes of six arms, as a painter would.
    float size = i == 0 ? 0.62 : 2.3; vec2 cell = floor(q / size), at = q / size - cell - 0.3 - 0.4 * vec2(hash2(cell + 3.0), hash2(cell + 9.0)); float seed = hash2(cell + float(i) * 31.0), r = length(at) * size;
    if (i == 0) c += vec3(1.0, 0.94, 0.8) * step(0.5, seed) * exp(-r * r / max(0.0012, px * px * 0.5)) * min(1.0, 0.0016 / (px * px + 0.0001)) * (0.7 + 0.5 * sin(uClock * (1.0 + seed) + seed * 60.0));
    else { float a = abs(mod(atan(at.y, at.x) + seed, 1.0472) - 0.5236), arm = r * sin(a), s = 0.2 + 0.16 * seed; c = mix(c, vec3(0.75, 0.86, 1.0), step(0.45, seed) * smoothstep(s, s - e, r) * max(smoothstep(0.022 + e, 0.022, arm), smoothstep(0.02 + e, 0.02, abs(r * cos(a) - s * 0.62)) * step(arm, s * 0.2))); }
  }
  for (int i = 0; i < 3; i++) {
    float k = float(i); vec2 m = range(q.x * (0.62 + 0.2 * k) + k * 7.3, k * 0.37); float top = 7.6 - 2.1 * k + m.x * (2.0 - 0.45 * k), cap = smoothstep(0.40, 0.52, noise(vec2(q.x * 2.6 + m.y * q.y * 1.5, q.y * 0.7 + k * 9.0)) + (q.y - top) * 0.15 + 0.30 + 0.25 * noise(q * 5.0) - 0.12);
    vec3 rock = mix(vec3(0.045, 0.075, 0.26), vec3(0.07, 0.10, 0.30), k * 0.5), snow = PALE * (m.y > 0.0 ? 0.62 : 0.26) * (0.72 + 0.16 * k);
    c = mix(c, mix(rock, snow, cap), smoothstep(e, -e, q.y - top));
  }
  // Fir woods at the foot, dark and with snow on their arms.
  for (int i = 0; i < 2; i++) {
    float k = float(i), w = 1.15 + 0.5 * k, id = floor(q.x / w + k * 0.5), h = (2.3 + 1.7 * hash1(id + k * 40.0)) * (1.0 + 0.25 * k), x = abs(fract(q.x / w + k * 0.5) - 0.5) * w, y = q.y - (2.5 - 1.3 * k), step_ = fract((h - y) * 1.9);
    float arm = (h - y) * 0.13 + step_ * 0.13; c = mix(c, mix(vec3(0.012, 0.045, 0.10), PALE * 0.55, smoothstep(0.62, 0.85, step_ + 0.25 * noise(q * 5.0))), smoothstep(e, -e, x - arm) * step(y, h));
  }
  return c * (0.42 + 0.72 * exp(-max(q.y - 1.0, 0.0) * 0.16));
}
vec3 enamel(vec2 q, float px) {
  float r = length(q), a = atan(q.x, q.y), e = max(px, 0.012), gold = 0.0;
  #define RING(at, w) gold = max(gold, smoothstep(w + e, w, abs(r - (at))));
  RING(3.36, 0.045) RING(2.98, 0.03) RING(2.02, 0.05) RING(1.86, 0.02) RING(0.62, 0.05)
  float tick = abs(fract(a * 9.54930 + 0.5) - 0.5) * r * 0.10472, hour = abs(fract(a * 1.90986 + 0.5) - 0.5) * r * 0.5236;
  if (r > 2.98 && r < 3.36) gold = max(gold, max(smoothstep(0.02 + e, 0.02, tick), smoothstep(0.06 + e, 0.06, hour)));
  // Filigree: two garlands of petals and the rays between them.
  float petal = 0.66 + 1.12 * pow(abs(cos(a * 6.0)), 0.7), leaf = 0.66 + 0.8 * pow(abs(sin(a * 6.0)), 0.8);
  if (r < 1.86 && r > 0.6) gold = max(gold, max(max(smoothstep(0.05 + e, 0.05, abs(r - petal)), smoothstep(0.035 + e, 0.035, abs(r - leaf))), 0.55 * smoothstep(leaf, leaf - 0.35, r)));
  vec3 white = vec3(0.92, 0.88, 0.78) * (0.92 + 0.12 * noise(q * 2.0)) * (1.12 - 0.045 * r * r * 0.5);
  return mix(white, vec3(0.62, 0.32, 0.055) * (0.8 + 0.5 * noise(vec2(a * 4.0, r))), gold);
}
void main() {
  float kind = floor(vColor.a * 0.1 + 0.01), burn = max(vColor.a - kind * 10.0, 0.0), px = max(fwidth(vAt.x), fwidth(vAt.y));
  vec3 color, c = vColor.rgb, N = normalize(vN), V = normalize(vView);
  if (!gl_FrontFacing) N = -N;
  if (kind > 7.5 && kind < 8.5) color = night(vAt.xy, px);
  else if (kind > 8.5 && kind < 9.5) color = enamel(vAt.xy - vec2(0.0, ${DIAL.toFixed(1)}), px) * 0.95;
  else if (kind > 5.5 && kind < 6.5) color = c * (0.55 + 0.6 * exp(-vAt.y * 0.1)) * (0.85 + 0.3 * noise(vAt.xy * 3.0));
  else {
    if (kind > 9.5) { c *= 0.35 + 1.5 * noise(vAt.xy * vec2(13.0, 6.0) + vAt.z * 9.0); N = normalize(N + 0.9 * vec3(noise(vAt.xy * 11.0) - 0.5, noise(vAt.xy * 11.0 + 5.0) - 0.5, 0.0)); kind = 1.0; }
    float fine = 1.0 - smoothstep(0.012, 0.07, px), gloss = 0.0, tight = 40.0, wrap = 0.0, sheen = 0.0;
    vec3 q = vAt, A = abs(N);
    // Laid on the side it shows most.
    vec2 on = A.z > A.x && A.z > A.y ? q.xy : A.x > A.y ? q.zy : q.xz;
    if (kind < 0.5) { c *= 0.88 + 0.18 * noise(on * vec2(9.0, 2.2)) + 0.10 * fine * (noise(on * 46.0) - 0.5); gloss = 0.05 + 0.34 * smoothstep(0.35, 0.75, noise(on * vec2(3.1, 1.3) + 11.0)); tight = 90.0; }
    else if (kind < 1.5) {
      // Cloth: folds that fall, the weave, and the light it catches on edge.
      float fold = noise(vec2(q.x * 7.0 + 2.0 * q.z, q.y * 1.1));
      N = normalize(N + vec3((fold - 0.5) * 0.9, 0.0, 0.0));
      c *= (0.62 + 0.62 * fold) * (1.0 + 0.45 * fine * (noise(on * 70.0) - 0.5)); wrap = 0.25; sheen = 0.55;
    }
    else if (kind < 2.5) { gloss = 1.0; tight = 16.0; c *= 0.75 + 0.4 * noise(on * 5.0); }
    else if (kind < 3.5) { float g = noise(on.yx * vec2(1.3, 15.0) + 3.0 * noise(on * 0.9)); c *= 0.5 + 0.75 * g + 0.25 * fine * (noise(on.yx * vec2(5.0, 70.0)) - 0.5); gloss = 0.16; tight = 24.0; }
    else if (kind < 4.5) c *= 0.82 + 0.22 * fbm(on * 1.7) + 0.10 * fine * (noise(on * 34.0) - 0.5) - 0.18 * smoothstep(0.62, 0.8, noise(on * vec2(2.4, 0.5) + 4.0));
    else if (kind < 5.5) { gloss = 0.22; tight = 28.0; wrap = 0.4; c *= 0.92 + 0.12 * noise(on * 7.0); }
    else { c *= 0.82 + 0.3 * noise(on * 3.0); wrap = 0.5; sheen = 0.15; c += 0.5 * fine * step(0.985, hash2(floor(on * 60.0))) * step(0.5, fract(uClock * 0.5 + hash2(floor(on * 60.0) + 2.0))); }
    // Lamps on the canopy, warm, from below; projectors across the avenue, from the left; and the blue of the cloth behind.
    vec3 L1 = normalize(vec3(-0.45, 0.42, 0.79)), L2 = vec3(0.30, -0.62, 0.72);
    float under = 1.0, roof = ${RIDGE.toFixed(1)} - ${SLOPE} * abs(q.x) - q.y;
    // What the eaves shade, and what their lamps light.
    if (abs(q.x) < 11.6 && q.z < 2.4 && roof > 0.0 && q.y > ${FLOOR.toFixed(1)}) under = mix(0.30, 1.0, smoothstep(0.0, 2.6, roof));
    // And the figures' own shadows on the wall behind them.
    if (q.z < 1.6 && q.y > 1.0 && q.y < 6.5) for (int i = 0; i < 6; i++) { float k = float(i) - 2.5, big = abs(k) < 1.0 ? 1.45 : 1.0; vec2 s = q.xy - vec2(sign(k) * (abs(k) * 2.63 + 1.45) + 0.55, 1.0 + 1.35 * big); s /= vec2(0.62, 1.55) * big; under *= 1.0 - 0.62 * smoothstep(1.25, 0.35, length(s)); }
    float below = mix(0.72, 1.0, smoothstep(-2.5, 1.5, q.y)), k1 = max((dot(N, L1) + wrap) / (1.0 + wrap), 0.0) * under * below, k2 = max((dot(N, L2) + wrap) / (1.0 + wrap), 0.0) * (0.35 + 0.65 * exp(-max(q.y - 0.5, 0.0) * 0.22));
    vec3 near = vec3(1.0, 0.62, 0.26) * 0.55 * exp(-pow((roof - 0.9) * 0.9, 2.0)) * step(abs(q.x), 12.0) * step(q.z, 2.4);
    vec3 light = vec3(0.80, 0.69, 0.58) * k1 + vec3(1.0, 0.62, 0.30) * 0.40 * k2 + near + vec3(0.055, 0.07, 0.13) * (0.8 + 0.5 * N.y) + vec3(0.10, 0.16, 0.42) * max(-N.z, 0.0);
    if (kind > 1.5 && kind < 2.5) {
      vec3 R = reflect(-V, N); float sky = 0.35 + 0.65 * smoothstep(-0.7, 0.9, R.y) * (0.6 + 0.8 * noise(R.xy * 2.6 + 4.0));
      color = c * (0.55 * light + 0.5 * sky * vec3(1.0, 0.86, 0.66)) + c * 1.5 * (pow(max(dot(R, L1), 0.0), tight) * under + 0.7 * pow(max(dot(R, L2), 0.0), tight));
    } else {
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      color = c * light * (1.0 + sheen * rim * 2.0) + vec3(1.0, 0.92, 0.8) * gloss * (pow(max(dot(N, normalize(L1 + V)), 0.0), tight) * under + 0.5 * pow(max(dot(N, normalize(L2 + V)), 0.0), tight) + 0.10 * rim);
    }
    color += vColor.rgb * burn * 2.2;
  }
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

export function* storeStage(shared: Shared, clock: { value: number }, data: CityData): Turns<THREE.Mesh> {
  const pieces: Parts = []
  const play: Play = (parts, { pivot = [0, 0], swing = 0, spin = 0, elbow = [0, 0], bend = 0, lean = 0, turn = 0, phase = 0, centre = 0, role = 0 } = {}) => {
    const piece = weld(parts), many = piece.getAttribute('position').count
    for (const [name, values] of [['aLimb', [...pivot, swing, spin]], ['aBody', [phase, lean, turn, centre]], ['aJoint', [...elbow, bend, role]]] as const) piece.setAttribute(name, new THREE.BufferAttribute(new Float32Array(many * 4).map((_, i) => values[i % 4]!), 4))
    pieces.push(piece)
  }
  const against: Play = (parts, act) => play(parts.map(front), act)
  yield* clockHouse(against, HALF, HIGH)
  yield
  // From afar one tells the house, not who lives in it.
  const far = pieces.reduce((n, piece) => n + piece.getAttribute('position').count, 0)
  yield* cast(against)
  yield
  const at = frame(LONG[0], LONG[1]), free = (u: number, d: number): boolean => { const [x, z] = at(STAGE + u, d); return data.mask[Math.floor(z - MAP_MIN.z) * MAP_SIZE + Math.floor(x - MAP_MIN.x)] === 0 }
  // Wherever the pavement is free; their floor is the street, a storey under the stage.
  for (const [u, high] of [[-15, 3.4], [-10.8, 1.5], [10.8, 1.6], [15, 3.2]] as const) for (const d of [7.4, 6.4]) if ([-1.8, 1.8].every((k) => free(u + k, d) && free(u, d + k))) { play(palm([u, -DECK, d], high)); break }
  yield
  const mesh = new THREE.Mesh(weld(pieces), new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uClock: clock } }))
  const [x, z] = at(STAGE, 0), [x1, z1] = at(STAGE + 1, 0)
  mesh.matrix.makeBasis(new THREE.Vector3(x1 - x, 0, z1 - z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(z - z1, 0, x1 - x)).setPosition(x, DECK, z)
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.userData = { far }
  return mesh
}
