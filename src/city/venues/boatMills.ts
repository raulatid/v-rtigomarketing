/**
 * The long front of the mills of the Segura for whoever goes by it on the water: the first thing beside the boat. From the city it is an
 * orange band with small windows (`mills()` in `../landmarks/riverside.ts`); from here one sees what two centuries of damp have done to
 * it: stucco the rain has run down, the rubble where it has fallen, soot under each outlet, and slime along the river. It lies a finger
 * over the city's own wall, with the same holes in it.
 */
import * as THREE from 'three'
import { WATER_LEVEL } from '../format'
import { COMMON, OUTPUT } from '../glsl'
import type { Point } from '../landmarks/ring'
import type { Shared } from '../materials'
import { MIRROR } from '../scenery'
import { handOver } from '../shape'

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)
/** Its two ends as in the city, how many bays, and the line where the masonry of the outlets ends and the stucco begins. */
export const MILLS = { from: [-112.6, 239.7] as Point, to: [-208.9, 214.8] as Point, bays: 23, sill: -2.7, top: -0.38 } as const
const LONG = Math.hypot(MILLS.to[0] - MILLS.from[0], MILLS.to[1] - MILLS.from[1]), BAY = LONG / MILLS.bays

const VERTEX = /* glsl */ `
attribute vec3 aAt; // metres along it and up, over the river; and what it is
varying vec3 vP;
varying vec3 vN;
varying vec2 vAt;
flat varying float vOf;
void main() {
  vP = position;
  vN = normal;
  vAt = aAt.xy;
  vOf = aAt.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uLively;
varying vec3 vP;
varying vec3 vN;
varying vec2 vAt;
flat varying float vOf;
const vec3 OUT = vec3(${f((MILLS.to[1] - MILLS.from[1]) / -LONG)}, 0.0, ${f((MILLS.to[0] - MILLS.from[0]) / LONG)}), ALONG = vec3(${f((MILLS.to[0] - MILLS.from[0]) / LONG)}, 0.0, ${f((MILLS.to[1] - MILLS.from[1]) / LONG)});
/** How far outside a hole one is, in metres: a door with a round head. */
float hole(vec2 q, float half_, float spring, float rise) { vec2 d = vec2(abs(q.x), max(q.y - spring, 0.0) * half_ / rise); return length(d) - half_ > 0.0 || abs(q.x) > half_ ? max(length(d), abs(q.x)) - half_ : -1.0; }
/** Rubble: stones of any size set in much mortar. x: how much it stands out, y: which stone. */
vec2 rubble(vec2 p) {
  vec2 q = p * vec2(2.1, 4.1), k = floor(q), g = fract(q);
  float one = 9.0, two = 9.0, who = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = vec2(float(i), float(j)), o = c + 0.5 + 0.72 * (vec2(hash2(k + c), hash2(k + c + 37.0)) - 0.5) - g;
    float d = dot(o, o);
    if (d < one) { two = one; one = d; who = hash2(k + c + 11.0); } else two = min(two, d);
  }
  return vec2(smoothstep(0.02, 0.15, sqrt(two) - sqrt(one) + 0.10 * (noise(p * 7.0) - 0.5)), who);
}
void main() {
  vec3 V = normalize(vP - cameraPosition), N = OUT;
  float px = max(length(dFdx(vP)), length(dFdy(vP))), fine = 1.0 - smoothstep(0.004, 0.02, px), seen = 1.0 - smoothstep(0.04, 0.16, px), over = vAt.y;
  float bay = vAt.x / ${f(BAY)}, n = floor(bay), u = (fract(bay) - 0.5) * ${f(BAY)}, own = hash1(n + 2.0);
  vec3 albedo, glow = vec3(0.0);
  float shine = 0.0, shade = 1.0;
  float drip = noise(vec2(vAt.x * 5.3, over * 0.55)) * 0.55 + noise(vec2(vAt.x * 17.0, over * 0.9)) * 0.45, broad = fbm(vAt * 0.55 + 3.0), grain = sharp(vAt * 43.0), lump = sharp(vAt * 6.0);
  if (vOf > 2.5) {
    // Stone of its own round the windows, under the stucco and up the wall in flat piers: limewashed more than once, and black where it drips.
    N = normalize(vN);
    vec2 at = vAt + vec2(dot(vP, OUT) * 1.7, 0.0);
    float lime = smoothstep(0.42, 0.58, fbm(at * vec2(1.7, 1.1) + 33.0) + 0.22 * (sharp(at * 9.0) - 0.5)), bite = smoothstep(0.70, 0.84, sharp(at * vec2(13.0, 9.0)));
    albedo = mix(vec3(0.300, 0.222, 0.145), vec3(0.440, 0.330, 0.215), lime) * (0.72 + 0.45 * broad) * (1.0 + 0.40 * (grain - 0.5) * fine) * (1.0 - 0.38 * bite * seen);
    albedo *= mix(1.0, 0.36, smoothstep(0.42, 0.66, drip) * (0.35 + 0.55 * smoothstep(1.6, 0.2, ${f(MILLS.top - WATER_LEVEL)} - over)));
    vec3 side = normalize(cross(N, vec3(0.0, 1.0, 0.0)) + 1e-4);
    N = normalize(N + seen * 0.5 * (side * (lump - 0.5) + vec3(0.0, sharp(vAt * 6.0 + 9.0) - 0.5, 0.0)) + fine * 0.3 * side * (grain - 0.5));
    // Inside a hole or under a ledge there is little light.
    shade = 0.42 + 0.58 * smoothstep(-0.26, 0.06, dot(vP - vec3(${f(MILLS.from[0])}, 0.0, ${f(MILLS.from[1])}), OUT));
  } else if (vOf > 1.5) {
    // A window of small panes, deep in the wall.
    vec2 q = vec2(u, over - ${f(-1.95 - WATER_LEVEL)}), a = abs(q - vec2(0.0, 0.5));
    float bars = min(abs(q.x), abs(fract(q.y / 0.334 + 0.5) - 0.5) * 0.334);
    float frame = max(smoothstep(0.365, 0.375, a.x), smoothstep(0.435, 0.445, a.y)), bar = smoothstep(0.020 + px * 0.5, 0.012, bars);
    bool lit = own > 0.42;
    vec3 look = vec3(dot(V, ALONG), V.y, max(-dot(V, OUT), 0.05)), back = vec3(q, 0.0) + look * min(2.6 / look.z, 6.0);
    // Inside, a vault of brick with a lamp hung from it, and a wheel or a chest before the far wall.
    float lamp = length(back.xy - vec2(0.35 * (own - 0.5), 0.75)), thing = smoothstep(0.02, 0.0, max(abs(back.x - 1.4 * (own - 0.6)) - 0.55, back.y - 0.15));
    vec3 wall_ = vec3(1.0, 0.60, 0.28) * (0.75 + 0.35 * hash2(floor(back.xy * vec2(3.0, 9.0)))) / (0.55 + 1.5 * lamp * lamp) * (1.0 - 0.75 * thing);
    vec3 R = reflect(V, OUT);
    glow = lit ? wall_ * 0.85 : vec3(0.010, 0.013, 0.020);
    glow = mix(glow, mix(vec3(0.085, 0.085, 0.12), vec3(0.03, 0.05, 0.11), smoothstep(0.0, 0.6, R.y)), 0.06 + 0.9 * pow(1.0 - max(dot(-V, OUT), 0.0), 5.0));
    // Dust in the corners of each pane.
    glow *= 0.72 + 0.28 * smoothstep(0.0, 0.09, bars);
    albedo = vec3(0.075, 0.050, 0.030) * (0.7 + 0.6 * noise(vec2(vAt.x * 60.0, over * 4.0)));
    float wood = max(frame, bar);
    glow *= 1.0 - wood;
    albedo *= wood;
    shade = 0.62;
  } else {
    float half_ = 0.525, spring = ${f(-3.5 - 0.5 - WATER_LEVEL)}, rise = 0.5;
    if (mod(n, 4.0) == 1.0) { half_ = 1.05; spring = ${f(-3.05 - 1.05 - WATER_LEVEL)}; rise = 1.05; }
    vec2 stones = rubble(vAt);
    vec3 bare = mix(vec3(0.330, 0.270, 0.195) * 0.72, mix(vec3(0.300, 0.205, 0.130), vec3(0.430, 0.345, 0.250), stones.y), stones.x) * (0.80 + 0.30 * broad) * (0.85 + 0.30 * grain * fine + 0.15 * (1.0 - fine));
    if (vOf > 0.5) {
      // Stucco: terracotta that the sun has eaten in clouds, with the marks of the trowel, and fallen in the damp.
      vec2 w = vec2(u, over - ${f(-1.95 - WATER_LEVEL)});
      if (abs(w.x) < 0.43 && w.y > 0.0 && w.y < 1.0) discard;
      albedo = mix(vec3(0.440, 0.185, 0.072), vec3(0.500, 0.300, 0.165), smoothstep(0.32, 0.68, broad)) * (0.84 + 0.30 * lump * seen + 0.15 * (1.0 - seen)) * (1.0 + 0.24 * (grain - 0.5) * fine);
      float low = over - ${f(MILLS.sill - WATER_LEVEL)}, fall = fbm(vAt * vec2(0.8, 1.1) + 21.0) + 0.16 * (sharp(vAt * 3.0) - 0.5) + 0.20 * smoothstep(0.9, 0.0, low), gone = smoothstep(0.725, 0.74, fall);
      albedo = mix(albedo, albedo * 0.45, smoothstep(0.705, 0.725, fall) * (1.0 - gone)); // the lip of what is left throws a shadow
      albedo = mix(albedo, bare, gone);
      // Cracks run from the corners of the windows.
      float crack = abs(noise(vAt * vec2(0.9, 0.7) + 5.0) - 0.5) + 0.02 * (noise(vAt * 9.0) - 0.5);
      albedo *= 1.0 - 0.60 * smoothstep(0.006 + px * 0.10, 0.001, crack) * smoothstep(0.45, 0.62, broad) * seen;
      // Rain under the cornice, under each sill, and beside each pilaster.
      float top = smoothstep(1.2, 0.0, ${f(MILLS.top - WATER_LEVEL)} - over), sill = step(abs(w.x), 0.55) * smoothstep(-0.95, 0.0, w.y) * step(w.y, 0.0), side = smoothstep(0.55, 0.0, ${f(BAY / 2 - 0.2)} - abs(u));
      albedo *= mix(vec3(1.0), vec3(0.34, 0.31, 0.29), clamp(smoothstep(0.42, 0.70, drip) * (0.80 * top + 0.95 * sill + 0.55 * side) + 0.35 * top * broad, 0.0, 0.92));
      albedo = mix(albedo, vec3(0.45, 0.42, 0.37), 0.40 * smoothstep(0.62, 0.80, noise(vec2(vAt.x * 7.0 + 40.0, over * 0.5))) * smoothstep(0.7, 0.1, low));
      // The jambs and the sill keep some light off what is by them.
      shade = 0.72 + 0.28 * smoothstep(0.0, 0.10, max(abs(w.x) - 0.43, abs(w.y - 0.5) - 0.5));
    } else {
      float out_ = hole(vec2(u, over), half_, spring, rise);
      if (out_ < 0.0) discard;
      // Masonry of all ages, patched; what comes out of the mill has blackened it round each mouth.
      float patch_ = smoothstep(0.48, 0.53, fbm(vAt * vec2(0.42, 0.7) + 60.0));
      albedo = mix(bare, vec3(0.430, 0.325, 0.225) * (0.75 + 0.45 * broad + 0.20 * (lump - 0.5) * seen), patch_ * 0.75);
      // Cut stones round the mouth.
      float arch = step(out_, 0.24), ring_ = atan(over - spring, u) * 4.2, joint = smoothstep(0.06, 0.02, abs(fract(over > spring ? ring_ : over / 0.36) - 0.5) - 0.44);
      albedo = mix(albedo, vec3(0.400, 0.320, 0.225) * (0.8 + 0.4 * hash1(floor(over > spring ? ring_ : over / 0.36) + n * 7.0)) * (0.65 + 0.35 * joint), arch * seen * 0.85);
      float soot = exp(-out_ * 1.9) * smoothstep(0.25, 0.75, drip + 0.25), wash = smoothstep(0.40, 0.68, drip) * smoothstep(0.1, 1.6, over);
      albedo *= mix(vec3(1.0), vec3(0.26, 0.24, 0.23), clamp(0.75 * soot + 0.62 * wash, 0.0, 0.9));
      shade = 0.55 + 0.45 * smoothstep(0.0, 0.16, out_);
    }
    // The tides of the river: a pale line as high as it came last, green under it, and black where it licks.
    float tide = over + 0.22 * (broad - 0.5) + 0.05 * (lump - 0.5);
    albedo = mix(albedo, vec3(0.38, 0.35, 0.29), 0.45 * smoothstep(0.06, 0.0, abs(tide - 1.02)));
    albedo = mix(albedo, albedo * vec3(0.46, 0.58, 0.30), smoothstep(1.05, 0.55, tide));
    float moss = smoothstep(0.45, 0.62, sharp(vAt * vec2(5.0, 8.0)) * 0.5 + 0.5 * broad + 0.35 * smoothstep(0.7, 0.1, tide));
    albedo = mix(albedo, vec3(0.055, 0.095, 0.018) * (0.5 + grain), moss * smoothstep(0.85, 0.35, tide) * 0.8);
    albedo = mix(albedo, vec3(0.020, 0.024, 0.014), smoothstep(0.24, 0.08, tide));
    shine = smoothstep(0.55, 0.10, tide);
    N = normalize(OUT + fine * 0.34 * (ALONG * (grain - 0.5) + vec3(0.0, sharp(vAt * 43.0 + 0.4) - 0.5, 0.0)) + seen * 0.42 * (ALONG * (lump - 0.5) + vec3(0.0, sharp(vAt * 6.0 + vec2(0.0, 0.25)) - 0.5, 0.0)));
  }
  // The floodlights of the city stand at its foot; the river between them and it is never still.
  float t = uTime * uLively, up = max(dot(N, normalize(OUT * 0.62 + vec3(0.0, -0.78, 0.0))), 0.0);
  vec3 flood = vec3(0.62, 0.48, 0.33) * exp(-max(over, 0.0) / 5.5) * (0.35 + 0.95 * up) * (0.86 + 0.28 * noise(vec2(vAt.x * 0.8 + t * 0.35, over * 2.2 - t * 0.5)));
  vec3 light = (uSkyLight * 0.62 + streetLight(vP.xz + OUT.xz * 1.5).rgb * 0.30 + flood) * shade;
  vec3 to = uBeam.xyz - vP, R = reflect(V, N);
  light += beam(vP) * max(dot(N, normalize(to)), 0.0) * 1.25;
  vec3 color = albedo * light + glow + (vec3(0.05, 0.07, 0.12) + beam(vP) * pow(max(dot(R, normalize(to)), 0.0), 18.0) * 0.6) * shine * (0.2 + pow(1.0 - max(dot(-V, N), 0.0), 4.0));
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

type Corner = readonly [u: number, y: number, d: number]
export function faceMills(shared: Shared, still: boolean): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const { from, to, sill, top } = MILLS, tx = (to[0] - from[0]) / LONG, tz = (to[1] - from[1]) / LONG
  const position: number[] = [], normal: number[] = [], at: number[] = [], index: number[] = []
  /** Four corners, anticlockwise from outside: along it, up, and out of it. */
  const quad = (of: number, ...corners: readonly (readonly [u: number, y: number, d: number])[]): void => {
    const i = position.length / 3, [a, b, , c] = corners as [Corner, Corner, Corner, Corner], p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
    const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]] as const, l = Math.hypot(...n)
    for (const [u, y, d] of corners) {
      position.push(from[0] + tx * u - tz * d, y, from[1] + tz * u + tx * d)
      normal.push((tx * n[0] - tz * n[2]) / l, n[1] / l, (tz * n[0] + tx * n[2]) / l)
      at.push(u, y - WATER_LEVEL, of)
    }
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  /** What stands out of the wall: its front, its two sides and what is under it. */
  const ledge = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number): void => {
    quad(3, [u0, y0, d1], [u1, y0, d1], [u1, y1, d1], [u0, y1, d1])
    quad(3, [u0, y0, d0], [u0, y0, d1], [u0, y1, d1], [u0, y1, d0])
    quad(3, [u1, y0, d1], [u1, y0, d0], [u1, y1, d0], [u1, y1, d1])
    quad(3, [u0, y0, d0], [u1, y0, d0], [u1, y0, d1], [u0, y0, d1])
  }
  // From the masonry of the outlets to the stucco, and last the panes, that stand deep.
  for (const [y0, y1, d, of] of [[WATER_LEVEL - 0.4, sill, 0.30, 0], [sill + 0.16, top, 0.02, 1], [-1.96, -0.94, -0.265, 2]] as const) {
    // In as many pieces as bays, for what is behind one to be left out.
    for (let k = 0; k < MILLS.bays; k += 1) {
      const u0 = k * BAY, u1 = u0 + BAY, [a, b] = of === 2 ? [u0 + BAY / 2 - 0.43, u0 + BAY / 2 + 0.43] : [u0, u1]
      quad(of, [a, y0, d], [b, y0, d], [b, y1, d], [a, y1, d])
    }
  }
  for (let k = 0; k <= MILLS.bays; k += 1) {
    const u = Math.min(LONG - 0.2, Math.max(0.2, k * BAY))
    ledge(u - 0.213, u + 0.213, sill + 0.16, -0.74, 0, 0.134)
    ledge(u - 0.213, u + 0.213, -0.752, top, 0, 0.354)
    if (k === MILLS.bays) break
    ledge(k * BAY, (k + 1) * BAY, sill - 0.006, sill + 0.155, 0.27, 0.434)
    // Round each window its frame of stone, that turns into the hole; and its sill.
    const c = (k + 0.5) * BAY, ring = (g: number, d: number): Corner[] => [[c - 0.43 - g, -1.95 - g, d], [c + 0.43 + g, -1.95 - g, d], [c + 0.43 + g, -0.95 + g, d], [c - 0.43 - g, -0.95 + g, d]]
    const steps = [ring(0.113, 0), ring(0.113, 0.063), ring(-0.012, 0.063), ring(-0.012, -0.262)]
    for (let s = 0; s < 3; s += 1) for (let j = 0; j < 4; j += 1) quad(3, steps[s]![j]!, steps[s]![(j + 1) % 4]!, steps[s + 1]![(j + 1) % 4]!, steps[s + 1]![j]!)
    ledge(c - 0.56, c + 0.56, -2.04, -1.938, 0, 0.098)
    quad(3, [c - 0.56, -1.938, 0.098], [c + 0.56, -1.938, 0.098], [c + 0.56, -1.938, -0.26], [c - 0.56, -1.938, -0.26])
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geometry.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3))
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  const mesh = new THREE.Mesh(handOver(geometry), new THREE.ShaderMaterial({ uniforms: { ...shared, uLively: { value: still ? 0 : 1 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))
  mesh.name = 'boat-mills'
  mesh.matrixAutoUpdate = false
  mesh.renderOrder = -6
  mesh.layers.enable(MIRROR)
  return mesh
}
