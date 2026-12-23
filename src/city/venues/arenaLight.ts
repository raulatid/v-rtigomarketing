/**
 * The light of the show: the house going dark, the lamps round the roof, the
 * slabs that stand in their way and what each of them spills on the sand. All
 * worked out in the shaders, with no shadow maps: a lamp, a box and a disc are
 * exact when they are written down.
 */
import * as THREE from 'three'
import { COMMON, MONUMENT_FRAGMENT, MONUMENT_VERTEX, OUTPUT } from '../glsl'
import { LACED, type Shared } from '../materials'
import { DOOR, RING, STANDS } from './arenaBowl'

/** The last two lamps burn behind the slab in front, towards whoever looks. */
export const LAMPS = 13, SLOTS = 12, BACK = LAMPS - 2
/** Across, up and through, in metres; and the circle they stand on. */
export const SLAB = { w: 3.8, h: 6.8, t: 0.7, ring: 17 } as const
/** The part of the sand that turns with them. */
export const DISC = [SLAB.ring - 3, SLAB.ring + 3] as const
/** Seconds a slab takes to come out of the sand. */
export const RISE = 1.05
/** Where the lamps hang. */
export const LAMP = { r: 41.3, y: 14.9 } as const

const vectors = (n: number): THREE.Vector4[] => Array.from({ length: n }, () => new THREE.Vector4(0, -50, 0, 0))

export function createLight(shared: Shared) {
  return {
    ...shared,
    /** What is left of the house when dark, and how far round the ring it has gone out. */
    uHouse: { value: new THREE.Vector2(0.06, 0) },
    /** Where a lamp hangs and how strong it burns; which way it points and the slab it falls on. */
    uLampAt: { value: vectors(LAMPS) },
    uLampTo: { value: vectors(LAMPS) },
    /** A slab's foot and which way it faces; the light at its foot and how high its top is. */
    uSlab: { value: vectors(SLOTS) },
    uSlabUp: { value: vectors(SLOTS) },
    uBorn: { value: Array.from({ length: SLOTS }, () => -100) },
    /** What burns before the one in front, square to the camera: centre and half sizes, and colour. */
    uGlow: { value: vectors(3) },
    uGlowTint: { value: [0, 1, 2].map(() => new THREE.Vector3()) },
    uFront: { value: new THREE.Vector2(1, 0) },
    uTurn: { value: 0 },
    /** The joints of the disc, once it has moved. */
    uJoint: { value: 0 },
    /** What the sand gives back to the stands. */
    uBounce: { value: new THREE.Vector3() },
    uNow: { value: 0 },
  }
}
export type Light = ReturnType<typeof createLight>

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)
const SHOW = /* glsl */ `
#define LAMPS ${LAMPS}
#define SLOTS ${SLOTS}
#define BACK ${BACK}
const vec2 RING = vec2(${f(RING.x)}, ${f(RING.z)});
const float SAND = ${f(RING.sand)};
const vec3 HALF = vec3(${f(SLAB.w / 2)}, ${f(SLAB.h / 2)}, ${f(SLAB.t / 2)});
const vec3 LAMPLIGHT = vec3(1.0, 0.90, 0.74);
uniform vec2 uHouse;
uniform vec4 uLampAt[LAMPS];
uniform vec4 uLampTo[LAMPS];
uniform vec4 uSlab[SLOTS];
uniform vec4 uSlabUp[SLOTS];
uniform vec3 uBounce;
float house(float angle) {
  float turn = abs(fract((angle - ${f(DOOR)}) / 6.283185 + 0.5) - 0.5) * 2.0;
  return mix(1.0, uHouse.x, smoothstep(0.0, 0.07, uHouse.y * 1.08 - turn));
}
float house(vec2 c) { return house(atan(c.y, c.x)); }
/** How much of the cone of a lamp a point is in. */
float inside(int i, vec3 toLamp) { return smoothstep(0.9938, 0.9962, dot(-toLamp, uLampTo[i].xyz)); }
`
const SHADE = /* glsl */ `
/** What a slab lets through towards a lamp: softer the farther it is. */
float past(vec3 p, vec3 l, int k, float px) {
  vec4 s = uSlab[k];
  vec2 q = p.xz - s.xy;
  vec3 o = vec3(dot(q, vec2(-s.w, s.z)), p.y - uSlabUp[k].w + HALF.y, dot(q, s.zw));
  vec3 d = vec3(dot(l.xz, vec2(-s.w, s.z)), l.y, dot(l.xz, s.zw)) + 1e-5;
  vec3 m = 1.0 / d, n = m * o, b = abs(m) * HALF;
  float near = max(max(-n.x - b.x, -n.y - b.y), -n.z - b.z), far = min(min(b.x - n.x, b.y - n.y), b.z - n.z);
  if (far < 0.0) return 1.0;
  float soft = 0.05 + 0.035 * max(near, 0.0) + px;
  return smoothstep(-soft, soft, near - far);
}
`

// --- The bullring itself, as the city draws it, with its lamps in the show's hand -----------------------------
const LAST = 'gl_FragColor = vec4(air(albedo * light + glow, vP), 1.0);'
const WORN = /* glsl */ `
    // One seat after another, and one board after another: too fine to be built.
    float along = atan(fromMiddle.y, fromMiddle.x) * out_, seen = 1.0 - smoothstep(0.03, 0.09, px), red = step(albedo.g * 2.2, albedo.r);
    bool stands = out_ > 28.2 && out_ < 42.2 && vP.y < 7.7, boards_ = out_ < 27.0 && vP.y > 0.3;
    vec3 bare = albedo;
    if (boards_ && red > 0.5 && px < 0.14) {
      // Oxide red over older coats, bleached by the sun: horns, boots and shoulders have taken it off down to the pine.
      float plank = along / 0.24, own = hash1(floor(plank) + 3.0), up = vP.y - ${f(RING.sand)};
      albedo *= (0.78 + 0.42 * own + 0.30 * (fbm(vec2(along * 0.6, up * 0.5)) - 0.5)) * (1.0 - 0.62 * seen * smoothstep(0.42, 0.47, abs(fract(plank) - 0.5)));
      float wore = fbm(vec2(along * 0.8, up * 1.3) + 5.0) * 0.42 + sharp(vec2(along * 19.0, up * 2.6 + own * 40.0)) * 0.30 + sharp(vec2(along * 64.0, up * 13.0)) * 0.28 + 0.10 * (own - 0.5), low = 0.10 * exp(-up * 2.6) + 0.07 * exp(-abs(up - 1.36) * 14.0), fine = 1.0 - smoothstep(0.02, 0.07, px);
      float gone = smoothstep(0.69, 0.72, wore + low), rind = smoothstep(0.62, 0.66, wore + low) - gone;
      albedo = mix(albedo, vec3(0.42, 0.15, 0.10), 0.55 * rind * fine);
      albedo = mix(albedo, vec3(0.38, 0.265, 0.155) * (0.72 + 0.5 * sharp(vec2(along * 46.0, up * 2.5))), 0.85 * gone * fine);
      // Sand thrown up against their foot.
      albedo = mix(albedo, vec3(0.44, 0.29, 0.14), 0.75 * smoothstep(0.42, 0.0, up - 0.22 * noise(vec2(along * 3.0, 1.0))));
    } else if (stands && red > 0.5) {
      float seat = along / 0.5, own = hash1(floor(seat) + 7.0 * floor(out_ / 0.965));
      albedo *= (0.80 + 0.36 * own) * (1.0 - 0.6 * seen * smoothstep(0.40, 0.46, abs(fract(seat) - 0.5)));
    } else if (stands && albedo.r > 0.30) {
      // Whitewash over stone, coat upon coat: grey where they sit, black in the joints, and the number of each place on its riser.
      // Every block counts its places from its own aisle, and the last one that fits is the last one with a number.
      float row_ = floor((out_ - ${f(STANDS.row0)}) / ${f(STANDS.tread)} + 0.5), middle = ${f(STANDS.half * 4)} * out_, turn = atan(fromMiddle.y, fromMiddle.x) - ${f(DOOR - STANDS.half * 4)}, on_ = mod(turn, ${f(STANDS.half * 8)}) * out_;
      float place_ = (on_ - ${f(STANDS.aisle)}) / 0.5, block_ = (place_ + mod(row_, 3.0)) / 3.0, fine = 1.0 - smoothstep(0.012, 0.045, px);
      float dirt = fbm(vec2(along, out_) * 0.55 + vP.y) * 0.6 + noise(vec2(along * 2.3, vP.y * 5.0 + out_ * 2.0)) * 0.4;
      albedo *= 1.0 - 0.28 * smoothstep(0.42, 0.80, dirt) - 0.45 * fine * smoothstep(0.488, 0.496, abs(fract(block_) - 0.5));
      if (N.y < 0.3) {
        float up = fract((vP.y - 2.0) / 0.4);
        albedo *= mix(0.72, 1.0, smoothstep(0.0, 0.22, up)) * (1.0 + 0.10 * smoothstep(0.90, 0.98, up));
        // Nobody sits on the steps of an aisle, nor over the mouths of the stands.
        float seat = floor(place_);
        bool mouth = mod(turn, ${f(STANDS.half * 16)}) < ${f(STANDS.half * 8)} && (row_ > 4.5 ? row_ > 5.5 && row_ < 12.5 : mod(turn, 3.14159265) < ${f(STANDS.half * 8)}) && abs(seat * 0.5 + ${f(STANDS.aisle + 0.25)} - middle) < ${f(STANDS.mouth + 0.25)};
        if (fine > 0.0 && seat >= 0.0 && (seat + 1.0) * 0.5 < 2.0 * middle - ${f(STANDS.aisle * 2)} && !mouth) {
          vec2 on = vec2((fract(place_) - 0.5) * 0.5, (up - 0.5) * 0.4) / vec2(0.022, 0.026);
          float which = seat + 1.0, right = which < 10.0 ? 1.0 : step(0.0, on.x), digit = right > 0.5 ? mod(which, 10.0) : floor(which / 10.0);
          vec2 dot_ = floor(vec2(on.x + (which < 10.0 ? 1.5 : right > 0.5 ? -0.6 : 3.6), on.y + 2.5));
          // Three dots by five to a figure.
          int bits = int[10](31599, 9362, 29671, 29391, 23497, 31183, 31215, 29257, 31727, 31695)[int(digit)];
          if (dot_.x >= 0.0 && dot_.x < 3.0 && dot_.y >= 0.0 && dot_.y < 5.0) albedo = mix(albedo, vec3(0.10, 0.035, 0.03), 0.55 * fine * float((bits >> int(dot_.y * 3.0 + 2.0 - dot_.x)) & 1));
        }
      }
    }
    // The boards of the fascia under the eaves.
    if (out_ < 42.2 && vP.y > 13.4 && N.y < 0.3 && albedo.g > albedo.r) albedo *= (0.86 + 0.28 * hash1(floor(along / 0.31))) * (1.0 - 0.5 * seen * smoothstep(0.38, 0.46, abs(fract(along / 0.31) - 0.5)));
    // None of it all at once: it comes as the eye comes down.
    albedo = mix(bare, albedo, smoothstep(0.0, 0.5, uHouse.y));
`
/** `openwork`: for what can be seen through, where there is nothing to draw but its light. */
export const houseFragment = (openwork = false): string => MONUMENT_FRAGMENT
  .replace('void main() {', `${SHOW}\nvoid main() {`)
  .replace(LAST, /* glsl */ `
  vec2 fromMiddle = vP.xz - RING;
  float out_ = length(fromMiddle);
  // The roof stays under the sky.
  if (out_ < 48.0 && (vP.y < 14.3 || N.y < 0.3)) {
    float lit = house(fromMiddle);
    // Its lamps go down, never out: an empty bullring in the dark is a hole.
    lit = max(lit, 0.74);
    ${openwork ? '' : WORN}
    light = (light - wash * (1.0 - lit)) * mix(0.36, 1.0, lit);
    vec3 back = normalize(vec3(-fromMiddle.x, 2.0 - vP.y, -fromMiddle.y));
    light += uBounce * (0.25 + 0.75 * max(dot(N, back), 0.0)) / (1.0 + 0.01 * max(out_ - 25.0, 0.0) * max(out_ - 25.0, 0.0)) * vWash.a;
    glow *= mix(0.55, 1.0, lit);
  }
  ${LAST}`)
/** Nobody comes so close to it as to need the long half. Its railings are drawn apart, as everywhere, and it brings theirs (`raise.ts`). */
export function houseMaterial(light: Light): THREE.ShaderMaterial {
  const dress = (fragmentShader: string, extra: THREE.ShaderMaterialParameters): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: light, vertexShader: MONUMENT_VERTEX, fragmentShader, ...extra })
  const house = dress(houseFragment(), { side: THREE.DoubleSide, defines: { SOLID: '', DISTANT: '' } }), railings = dress(houseFragment(true), { ...LACED, defines: { ...LACED.defines, DISTANT: '' } })
  house.userData.railings = railings
  house.addEventListener('dispose', () => railings.dispose())
  RAILINGS.set(light, railings)
  return house
}
/** Theirs, for whoever has to have it ready before anybody sees it (`arenaAir.ts`). */
export const RAILINGS = new WeakMap<Light, THREE.ShaderMaterial>()

// --- Sand --------------------------------------------------------------------------------------------------------
const PLACED = /* glsl */ `
varying vec3 vP;
void main() {
  vP = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const SAND_FRAGMENT = /* glsl */ `
${COMMON}
${SHOW}
${SHADE}
uniform vec4 uGlow[3];
uniform vec3 uGlowTint[3];
uniform vec2 uFront;
uniform float uTurn;
uniform float uJoint;
varying vec3 vP;
uniform float uNow;
/** Raked in rings, then walked on. */
float relief(vec2 g, float r, float bend) {
  float walked = fbm(g * 1.9);
  return walked * 0.055 + noise(g * 7.0) * 0.016 + sin(r * 26.0 + bend) * 0.0045 * smoothstep(0.62, 0.35, walked);
}
void main() {
  vec2 c = vP.xz - RING;
  float r = length(c), a = atan(c.y, c.x);
  float far = distance(vP, cameraPosition), px = fwidth(vP.x) + fwidth(vP.z);
  float on = step(${f(DISC[0])}, r) * step(r, ${f(DISC[1])});
  float place = a - uTurn * on;
  vec2 g = r * vec2(cos(place), sin(place)) + 40.0;
  const float E = 0.05;
  float bend = fbm(g * 0.8) * 9.0, h = relief(g, r, bend), rough = 1.0 - smoothstep(0.03, 0.2, px);
  vec2 slope = vec2(relief(g + vec2(E, 0.0), r + E * cos(place), bend) - h, relief(g + vec2(0.0, E), r + E * sin(place), bend) - h) / E * rough;
  // Boots and hoofs: the ones the snow of the streets has, pressed into sand. Fewer by the boards than where everything happens.
  float close = 1.0 - smoothstep(0.025, 0.10, px), dent = 0.0;
  vec2 wide = texture2D(uNoise, (g * 0.27 + 3.0) / 32.0).rg;
  float used = close * smoothstep(0.30, 0.62, wide.g);
  if (used > 0.0) {
    vec2 q = g / 9.0;
    float level = max(log2(px * 28.4), 0.0), walked = textureLod(uSurface, vec3(q, 17.0), level).a;
    dent = max(0.5 - walked, 0.0) * 2.0 * used;
    slope += vec2(1.0, 0.6) * (textureLod(uSurface, vec3(q + vec2(0.0019, 0.0011), 17.0), level).a - walked) * 0.9 * used;
  }
  float s = sin(a - place), k = cos(a - place);
  vec3 N = normalize(vec3(-(slope.x * k - slope.y * s), 1.0, -(slope.x * s + slope.y * k)));
  float grain = px < 0.03 ? mix(0.5, sharp(g * 70.0), 1.0 - smoothstep(0.008, 0.03, px)) : 0.5;
  vec3 albedo = mix(vec3(0.47, 0.285, 0.125), vec3(0.68, 0.465, 0.245), fbm(g * 0.6)) * (0.78 + 0.44 * grain) * (0.8 + h * 5.0);
  // What the harrow drags round the ring, coarse grit, and the patches that are still damp from the hose.
  float drag = noise(vec2(r * 3.7, place * 5.0929582)), damp = smoothstep(0.50, 0.74, wide.r + 0.16 * (drag - 0.5));
  albedo *= (0.84 + 0.34 * drag) * (1.0 + 0.40 * (noise(g * 9.0) - 0.5) * (1.0 - smoothstep(0.05, 0.16, px)));
  albedo *= mix(vec3(1.0), vec3(0.78, 0.70, 0.62), damp) * (1.0 - 0.38 * dent);
  float bent = 0.05 * (noise(g * 3.0) - 0.5), line = 1.0 - smoothstep(0.07, 0.12 + px * 0.4, min(abs(r - 16.0 + bent), abs(r - 19.0 + bent)));
  if (line > 0.0) albedo = mix(albedo, vec3(0.80, 0.77, 0.70), line * (0.45 + 0.5 * noise(g * 5.0)));
  // Snow where the bowl has it, by the same sums: nobody must see one sand give way to the other.
  float from = 20.9 + 0.8 * sin(3.0 * a + 0.7) + 0.5 * sin(7.0 * a) + 0.4 * sin(11.0 * a + 2.0), t = clamp((r - from) / (24.2 - from), 0.0, 1.0);
  vec3 turned = vec3(0.955 * (1.0 - t), mix(0.297, 0.93, t), 0.37 * t);
  float snow = smoothstep(0.5, 0.8, turned.y / length(turned) + 0.25 * (fbm(vP.xz * 0.6) - 0.5)) * uSnow * mix(0.35, 0.96, smoothstep(0.34, 0.70, fbm(vP.xz * 0.23) + 0.35 * noise(vP.xz * 1.9) + 0.1));
  albedo *= 1.0 - 0.20 * smoothstep(-1.1, 0.0, r - from) * (1.0 - snow); // soaked where it melts
  // Heaped by the wind and trodden by whoever crosses the ring: under the lamps it has to look like snow, not like a pavement.
  vec4 lie = snow > 0.01 ? lain(vP.xz * 0.72, 0.30, px) : vec4(1.0);
  snow *= mix(0.42, 1.0, smoothstep(-0.14, 0.05, lie.w));
  albedo = mix(albedo, vec3(0.72, 0.77, 0.85) * lie.z * (0.92 + 0.16 * grain) * (1.0 - 0.30 * dent), snow);
  // The two joints of the disc.
  float joint = min(abs(r - ${f(DISC[0])}), abs(r - ${f(DISC[1])}));
  // On the way down it never goes out: what is left of the house lies on it, amber, until the lamps have all struck.
  float dark = 1.0 - house(a), lit = max(1.0 - dark, mix(0.44, 0.13, smoothstep(1.3, 3.6, uNow)) * (0.75 + 0.5 * smoothstep(26.0, 4.0, r)));
  albedo *= 1.0 - 0.42 * uJoint * (1.0 - lit) * (1.0 - smoothstep(0.012, 0.03 + px, joint));

  // By the light of the house it is as golden as the bowl's.
  albedo *= mix(vec3(1.0), vec3(0.72, 0.60, 0.41), lit * (1.0 - snow) * (1.0 - line * 0.6));
  vec3 light = uSkyLight * mix(0.34, 0.9, lit) + vec3(1.0, 0.76, 0.48) * 1.05 * lit * (0.85 + 0.15 * N.y);
  for (int i = 0; i < LAMPS; i++) {
    float power = uLampAt[i].w;
    if (power < 0.004) continue;
    vec3 d = uLampAt[i].xyz - vP;
    float away = length(d);
    vec3 l = d / away;
    float cone = inside(i, l);
    if (cone < 0.002) continue;
    // Brighter in the middle, as the mirror throws it.
    float axis = 1.0 - smoothstep(0.9938, 1.0, dot(-l, uLampTo[i].xyz));
    light += LAMPLIGHT * power * cone * (1.0 - 0.45 * axis) * max(dot(N, l), 0.0) * 4.6 * past(vP, l, int(uLampTo[i].w), px);
  }
  for (int i = 0; i < SLOTS; i++) {
    vec4 slab = uSlab[i];
    vec2 q = vP.xz - slab.xy;
    if (dot(q, q) > 90.0) continue;
    vec2 e = max(abs(vec2(dot(q, vec2(-slab.w, slab.z)), dot(q, slab.zw))) - HALF.xz, 0.0);
    float d = length(e), up = smoothstep(SAND, SAND + 0.8, uSlabUp[i].w);
    // The sand it has pushed aside, the gap it came out of and the light that stays at its foot.
    light += uSlabUp[i].rgb * (1.5 / (1.0 + d * d * 5.0) + 0.42 / (1.0 + d * d * 0.35)) * smoothstep(9.0, 4.0, d);
    albedo *= 1.0 - 0.75 * up * (1.0 - smoothstep(0.02, 0.16, d));
  }
  for (int i = 0; i < 3; i++) {
    vec2 q = vP.xz - uGlow[i].xy;
    vec2 e = max(abs(vec2(dot(q, vec2(-uFront.y, uFront.x)), dot(q, uFront))) - uGlow[i].zw, 0.0);
    float d = length(e);
    light += uGlowTint[i] * (1.0 / (1.0 + d * d * 2.2)) * smoothstep(8.0, 2.0, d);
  }
  gl_FragColor = vec4(air(albedo * light, vP), 1.0);
${OUTPUT}
}
`
export const sandMaterial = (light: Light): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: light, vertexShader: PLACED, fragmentShader: SAND_FRAGMENT })

// --- Slabs: black stone, polished --------------------------------------------------------------------------------
const SLAB_VERTEX = /* glsl */ `
attribute vec4 aFoot; // the colour of its light, and how much it is being pointed at
varying vec3 vP;
varying vec3 vN;
varying vec3 vL;
varying vec3 vNl;
flat varying vec4 vFoot;
void main() {
  vL = position;
  vNl = normal;
  vec4 p = instanceMatrix * vec4(position, 1.0);
  vP = p.xyz;
  vN = mat3(instanceMatrix) * normal;
  vFoot = aFoot;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`
const SLAB_FRAGMENT = /* glsl */ `
${COMMON}
${SHOW}
varying vec3 vP;
varying vec3 vN;
varying vec3 vL;
varying vec3 vNl;
flat varying vec4 vFoot;
/** What a ray that leaves the stone meets: the stands with their lamps, the sky or the lit sand. */
vec3 around(vec3 p, vec3 d) {
  vec2 c = p.xz - RING;
  if (d.y < -0.01) {
    float t = (SAND - p.y) / d.y;
    float r = length(c + d.xz * t);
    if (r < 26.0) return vec3(0.34, 0.215, 0.10) * (length(uBounce) * 0.55 + 0.02) * smoothstep(30.0, 14.0, r) * exp(-t * 0.035);
  }
  float A = dot(d.xz, d.xz) + 1e-5, B = dot(c, d.xz), C = dot(c, c) - 1764.0;
  float t = (-B + sqrt(max(B * B - A * C, 0.0))) / A, y = p.y + d.y * t;
  vec2 hit = c + d.xz * t;
  if (y > 15.2) return mix(vec3(0.05, 0.06, 0.09), vec3(0.018, 0.026, 0.05), smoothstep(0.1, 0.7, d.y));
  float lit = house(hit), bay = abs(fract((atan(hit.y, hit.x)) * 10.18592) - 0.5);
  float bulbs = smoothstep(0.10, 0.02, bay) * (smoothstep(0.22, 0.05, abs(y - 10.55)) + smoothstep(0.22, 0.05, abs(y - 14.0)));
  vec3 stands = y > 7.6 ? vec3(0.13, 0.075, 0.03) * (0.2 + lit) : vec3(0.07, 0.03, 0.025) * (0.2 + lit) + uBounce * 0.02;
  return stands + vec3(1.0, 0.72, 0.4) * bulbs * (0.16 + 1.5 * lit);
}
void main() {
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  vec2 uv = abs(vNl.z) > 0.6 ? vL.xy : abs(vNl.x) > 0.6 ? vL.zy + 11.0 : vL.xz + 23.0;
  float px = fwidth(uv.x) + fwidth(uv.y);
  // Veins, and the waviness no polish takes away.
  float vein = fbm(uv * vec2(1.3, 0.8) + 3.0 * fbm(uv * 0.5)), fleck = sharp(uv * 90.0) * (1.0 - smoothstep(0.004, 0.016, px));
  vec3 wave = vec3(noise(uv * 1.7) - 0.5, noise(uv * 1.7 + 9.0) - 0.5, noise(uv * 1.7 + 17.0) - 0.5) * 0.012;
  vec3 R = reflect(V, normalize(N + wave));
  float fres = 0.05 + 0.75 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  vec3 albedo = vec3(0.020, 0.021, 0.025) * (0.6 + 1.1 * vein) + vec3(0.03) * smoothstep(0.86, 0.98, fleck);
  vec3 light = uSkyLight * 0.4 + uBounce * 0.3, shine = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    float power = uLampAt[i].w;
    if (power < 0.004) continue;
    vec3 d = uLampAt[i].xyz - vP;
    vec3 l = normalize(d);
    float cone = smoothstep(0.986, 0.9975, dot(-l, uLampTo[i].xyz)), face = max(dot(N, l), 0.0);
    // It falls from above: the name takes most of it.
    light += LAMPLIGHT * power * cone * face * mix(0.75, 2.1, smoothstep(1.5, 6.8, vP.y));
    shine += LAMPLIGHT * power * cone * step(0.001, face) * (pow(max(dot(R, l), 0.0), 700.0) * 5.0 + pow(max(dot(R, l), 0.0), 40.0) * 0.10);
  }
  float y = vP.y - SAND;
  vec3 foot = vFoot.rgb * (0.055 * exp(-y * 0.55) + 0.35 * exp(-y * 5.0));
  // Sand that has stayed in the corner of its foot and on its head.
  float dusty = max(smoothstep(0.30, 0.02, y + 0.14 * noise(uv * 4.0)), smoothstep(0.55, 0.9, N.y) * smoothstep(0.28, 0.62, fbm(vL.xz * 2.2)));
  albedo = mix(albedo, vec3(0.42, 0.29, 0.15), dusty * 0.85);
  // The edge answers whoever points at it.
  vec3 q = abs(vL) / HALF;
  float rim = smoothstep(0.90, 1.0, max(min(q.x, q.y), max(min(q.y, q.z), min(q.x, q.z))) ) * vFoot.a;
  vec3 color = albedo * light + (around(vP, R) * fres + shine) * (1.0 - dusty) + foot + vFoot.rgb * rim * 0.22;
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`
export const slabMaterial = (light: Light): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: light, vertexShader: SLAB_VERTEX, fragmentShader: SLAB_FRAGMENT })
export { SHOW, SHADE }
