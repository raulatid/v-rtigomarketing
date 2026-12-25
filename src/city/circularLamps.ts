/** What shines in the Plaza Circular and what its fountain throws up: two clouds of points, one draw each. */
import * as THREE from 'three'
import { GLINT, LEAST } from './glint'
import type { Shared } from './materials'
import { GREAT_TREE } from './season'
import { seeded } from './shape'

/** The middle of the fountain, where the mast stands. */
export const CENTRE = { x: GREAT_TREE.x, z: GREAT_TREE.z } as const
/** The rim the strings are tied to, and the ring of light hung over the square: open to the north, as in the photographs. */
export const HOOP = { radius: GREAT_TREE.radius + 0.4, y: 1.9 } as const, RING = { radius: 27, y: 5.4, from: -2.1, to: 2.1 } as const
export const MAST = 33.4
export const STAR = { y: MAST + 2.7, radius: 2.5 } as const
type Rgb = readonly [number, number, number]

/** Kinds of lamp, by what tells them their colour. */
const STRING = 0, PLAIN = 1, BAUBLE = 2
const STRINGS = 64

const VERTEX = /* glsl */ `
attribute vec4 aLamp; // kind, metres across, turn round the mast, share of the way up
attribute vec4 aTone; // rgb, chance
uniform float uClock;
uniform float uHeight;
uniform float uFogDensity;
varying vec4 vTone;
varying vec2 vCore;
${GLINT}
float chance(float n) { return fract(sin(n * 127.1) * 43758.5453); }
/** The tree's programmes. The first is the one it opens with. */
vec3 programme(float k, float s, float t) {
  float id = floor(s * ${STRINGS}.0 + 0.5);
  if (k < 0.5) return mod(id, 3.0) < 1.5 ? vec3(1.75, 0.92, 0.26) : vec3(1.0, 1.1, 1.3);
  if (k < 1.5) return mod(id, 4.0) < 0.5 ? vec3(1.7, 0.16, 0.10) : vec3(0.12, 1.35, 0.55);
  if (k < 2.5) return mix(vec3(1.6, 0.22, 0.95), vec3(0.50, 0.30, 1.75), t);
  if (k < 3.5) return fract(s * 5.0 + t * 1.8 - uClock * 0.08) < 0.5 ? vec3(1.75, 0.20, 0.08) : vec3(1.55, 0.95, 0.36);
  if (k < 4.5) { float c = chance(id + 3.0); return c < 0.3 ? vec3(1.6, 0.14, 0.12) : c < 0.6 ? vec3(1.15, 1.15, 1.2) : c < 0.8 ? vec3(0.2, 0.42, 1.8) : vec3(0.15, 1.2, 0.5); }
  return vec3(0.55, 0.85, 1.6) * (0.35 + 1.5 * pow(fract(t * 1.5 + uClock * 0.22 + chance(id)), 5.0));
}
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  // Glare is in front of what it comes from, wherever one looks from: else the rim, the mast and the star would cut it.
  vec4 fore = projectionMatrix * vec4(mv.xy, min(mv.z + min(aLamp.y * 0.5, 3.0), -0.3), 1.0);
  gl_Position.z = fore.z / fore.w * gl_Position.w;
  float far = max(-mv.z, 0.6), wanted = aLamp.y * projectionMatrix[1][1] * 0.5 * uHeight / far;
  float size = clamp(wanted, ${LEAST}, 240.0), share = min(1.0, wanted / size);
  vec3 tone = aTone.rgb;
  float glint = 1.0;
  if (aLamp.x < 0.5) {
    // Each programme comes down from the star over the one before.
    float turn = uClock / 11.0, in_ = clamp(fract(turn) * 7.0 - (1.0 - aLamp.w) * 1.4, 0.0, 1.0);
    tone = mix(programme(mod(floor(turn) + 5.0, 6.0), aLamp.z, aLamp.w), programme(mod(floor(turn), 6.0), aLamp.z, aLamp.w), in_);
    // Where the strings run together each gives way to the rest.
    glint = (0.62 + 0.38 * sin(uClock * 2.1 + aTone.a * 6.283)) * (1.0 - 0.78 * aLamp.w);
  } else if (aLamp.x < 1.5) glint = 0.86 + 0.14 * sin(uClock * 1.7 + aTone.a * 6.283);
  float air = exp(-far * uFogDensity * 0.72);
  bool solid = aLamp.x > 1.5;
  vTone = vec4(tone * glint * air * (solid ? 1.0 : share * share), solid ? share * share : 0.0);
  vCore = middleOf(wanted, size, 42.0, false);
  gl_PointSize = size;
}
`
const FRAGMENT = /* glsl */ `
varying vec4 vTone;
varying vec2 vCore;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = length(q);
  if (r >= 1.0) discard;
  if (vTone.a > 0.0) {
    // A ball lit from inside, with the shine of the lamps on its shoulder.
    float rim = smoothstep(1.0, 0.86, r), shine = pow(max(0.0, 1.0 - length(q - vec2(-0.3, -0.38)) * 1.5), 2.0);
    gl_FragColor = vec4((vTone.rgb * (0.42 + 0.5 * (1.0 - r * r)) + shine * 0.55) * rim * vTone.a, rim * vTone.a);
  } else {
    float core = exp(-r * r * vCore.x) * 1.5 * vCore.y, halo = (1.0 - r) * (1.0 - r) * (1.0 - r);
    gl_FragColor = vec4(vTone.rgb * (core + halo * 0.24) + core * 0.28 * max(vTone.r, max(vTone.g, vTone.b)), 0.0);
  }
  #include <colorspace_fragment>
}
`

/** Lit things add up; balls hide what is behind them. */
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const

function cloud(rows: number[], names: readonly [string, number][], material: THREE.Material, radius: number, top: number): THREE.Points {
  const stride = names.reduce((n, [, size]) => n + size, 0), buffer = new THREE.InterleavedBuffer(new Float32Array(rows), stride), geometry = new THREE.BufferGeometry()
  let at = 0
  for (const [name, size] of names) { geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, at)); at += size }
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(CENTRE.x, top / 2, CENTRE.z), Math.hypot(radius, top / 2))
  const points = new THREE.Points(geometry, material)
  points.renderOrder = 10
  return points
}

/** Where a stall of the market stands, from the middle of the square, and its heading from there. */
export type Stall = readonly [x: number, z: number, heading: number]
export function plazaLamps(shared: Shared, clock: { value: number }, projectors: readonly number[], market: readonly Stall[], small: boolean): THREE.Points {
  const rows: number[] = [], random = seeded(2026), whole = Math.PI * 2
  const lamp = (r: number, a: number, y: number, kind: number, size: number, rgb: Rgb, t = 0): void => {
    rows.push(CENTRE.x + Math.sin(a) * r, y, CENTRE.z + Math.cos(a) * r, kind, size, (((a / whole) % 1) + 1) % 1, t, ...rgb, random())
  }
  // The strings, straight from the crown of the mast to the rim.
  const each = small ? 64 : 104
  for (let s = 0; s < STRINGS; s += 1) for (let i = 0; i < each; i += 1) {
    const t = (i + random() * 0.5) / each
    lamp(HOOP.radius + (0.85 - HOOP.radius) * t, (s / STRINGS) * whole, HOOP.y + (MAST - 0.4 - HOOP.y) * t, STRING, small ? 0.6 : 0.5, [1, 1, 1], t)
  }
  // Balls hung from them, row by row and never quite in line.
  for (let row = 0; row < 13; row += 1) {
    const t = 0.1 + (row / 13) * 0.82, r = HOOP.radius + (0.85 - HOOP.radius) * t + 0.12, many = Math.max(3, Math.round(r * 1.75))
    for (let i = 0; i < many; i += 1) {
      const a = ((i + (row % 2) * 0.5 + (random() - 0.5) * 0.5) / many) * whole, c = random()
      lamp(r, a, HOOP.y + (MAST - HOOP.y) * (t + (random() - 0.5) * 0.035), BAUBLE, 0.5 + random() * 0.5, c < 0.55 ? [0.95, 0.07, 0.08] : c < 0.8 ? [0.95, 0.9, 0.86] : [0.9, 0.16, 0.42], t)
    }
  }
  // The mast in its gold, and the heap of light at its foot.
  for (let i = 0; i < 560; i += 1) { const t = i / 560; lamp(1.25 - 0.45 * t, i * 2.39996, 0.8 + t * (MAST - 1), PLAIN, 0.9, [1.3, 0.7, 0.17]) }
  for (let i = 0; i < 90; i += 1) { const r = 1 + 2.6 * Math.sqrt(random()); lamp(r, random() * whole, 0.6 + (3.6 - r) * random(), PLAIN, 0.7, [1.6, 1.0, 0.38]) }
  // Two rows of blue on the rim, the white ring overhead, and the glare of every projector.
  for (let i = 0; i < 260; i += 1) lamp(HOOP.radius + 0.1, (i / 260) * whole, i % 2 ? 0.95 : 1.7, PLAIN, 0.75, i % 3 ? [0.32, 0.6, 1.6] : [1.1, 1.25, 1.5])
  const lit = Math.round((RING.to - RING.from) * RING.radius * 1.6)
  for (let i = 0; i <= lit; i += 1) lamp(RING.radius, RING.from + ((RING.to - RING.from) * i) / lit, RING.y - 0.12, PLAIN, 1.0, [0.8, 0.98, 1.35])
  for (let i = 0; i < projectors.length; i += 4) rows.push(projectors[i]!, 1.1, projectors[i + 2]!, PLAIN, 3.4, 0, 0, 0.85, 1.05, 1.35, 0)
  for (const [x, z, a] of market) rows.push(CENTRE.x + x - Math.sin(a) * 1.7, 2.1, CENTRE.z + z - Math.cos(a) * 1.7, PLAIN, 3, 0, 0, 1.4, 0.82, 0.36, random())
  // The star, and the two garlands of the way in from the north.
  lamp(0, 0, STAR.y, PLAIN, 13, [0.8, 0.9, 1.05])
  for (const side of [-7.4, 1]) for (let i = 0; i < 64; i += 1) {
    const s = i / 63, hang = Math.abs(Math.sin(s * Math.PI * 5)) * 0.55
    rows.push(CENTRE.x + side - 3 * s, 4.7 - hang, CENTRE.z - 24 - 34 * s, PLAIN, 0.8, 0, 0, 1.45, 0.95, 0.45, random())
  }
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, ...over, uniforms: { uClock: clock, uHeight: shared.uHeight, uFogDensity: shared.uFogDensity } })
  return cloud(rows, [['position', 3], ['aLamp', 4], ['aTone', 4]], material, 62, 42)
}

const WATER_VERTEX = /* glsl */ `
attribute vec4 aJet; // heading, where it leaves and where it falls (metres from the middle), how high
attribute vec2 aDrop; // when, and which side it strays to
uniform float uClock;
uniform float uHeight;
uniform float uFogDensity;
varying vec3 vTone;
void main() {
  float t = fract(aDrop.x + uClock * 0.55), r = mix(aJet.y, aJet.z, t), rise = 4.0 * t * (1.0 - t) * aJet.w;
  // Water breaks up on its way down.
  float stray = (aDrop.y - 0.5) * (0.12 + 1.1 * t * t);
  vec3 p = position + vec3(sin(aJet.x) * r + cos(aJet.x) * stray, rise, cos(aJet.x) * r - sin(aJet.x) * stray);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float far = max(-mv.z, 0.6), wanted = (0.34 + 0.3 * t) * projectionMatrix[1][1] * 0.5 * uHeight / far, size = clamp(wanted, 2.0, 60.0), share = min(1.0, wanted / size);
  // Lamps under the water: brightest where it leaves them.
  vTone = mix(vec3(0.95, 0.98, 1.05), vec3(0.42, 0.55, 0.72), clamp(rise / 5.0 + 0.4 * t, 0.0, 1.0)) * share * share * exp(-far * uFogDensity * 0.8);
  gl_PointSize = size;
}
`
const WATER_FRAGMENT = /* glsl */ `
varying vec3 vTone;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r >= 1.0) discard;
  gl_FragColor = vec4(vTone * (1.0 - r) * (1.0 - r) * 0.6, 0.0);
  #include <colorspace_fragment>
}
`

/** Forty arcs from the rim inwards, a ring of low jets and the plume in the middle. */
export function plazaWater(shared: Shared, clock: { value: number }): THREE.Points {
  const rows: number[] = [], random = seeded(7), { x, z } = CENTRE
  const jet = (heading: number, from: number, to: number, height: number, drops: number): void => {
    for (let i = 0; i < drops; i += 1) rows.push(x, 0.5, z, heading, from, to, height * (0.96 + random() * 0.08), (i + random() * 0.6) / drops, random())
  }
  for (let i = 0; i < 40; i += 1) jet((i / 40) * Math.PI * 2, 11.2, 4.6, 4.3, 46)
  for (let i = 0; i < 24; i += 1) jet((i / 24) * Math.PI * 2, 4.2, 3.4, 1.5, 14)
  for (let i = 0; i < 16; i += 1) jet((i / 16) * Math.PI * 2, 0.1, 0.8, 6.2, 26)
  const material = new THREE.ShaderMaterial({ vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT, ...over, uniforms: { uClock: clock, uHeight: shared.uHeight, uFogDensity: shared.uFogDensity } })
  return cloud(rows, [['position', 3], ['aJet', 4], ['aDrop', 2]], material, 12, 8)
}
