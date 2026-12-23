/** How the theatre takes the light: its own lamps, worked out beforehand, and what comes from the stage. */
import { OUTPUT } from '../glsl'

export const FLOOR = 1.15

const NOISE = /* glsl */ `
uniform sampler2D uNoise;
float noise(vec2 p) { return texture2D(uNoise, p / 32.0).g; }
float fbm(vec2 p) { return texture2D(uNoise, p / 32.0).r; }
`
/** Relief worked into a surface, from how a height changes between neighbouring pixels. */
const BUMP = /* glsl */ `
vec3 bump(vec3 N, float h) {
  vec3 dx = dFdx(vP), dy = dFdy(vP), a = cross(dy, N), b = cross(N, dx);
  float det = dot(dx, a);
  vec3 slope = sign(det) * (dFdx(h) * a + dFdy(h) * b);
  return normalize(abs(det) * N - slope);
}
`

export const HOUSE_VERTEX = /* glsl */ `
attribute vec4 aNormal;
attribute vec4 aPaint; // colour, and what it shines by itself
attribute vec4 aSkin; // rough, metal, nap, what is drawn on it
attribute vec4 aLight; // from the lamps, from the stage, how open it is
attribute vec2 aUv;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec4 vPaint;
varying vec3 vLight;
flat varying vec4 vSkin;
void main() {
  vec4 p = vec4(position, 1.0);
  vN = aNormal.xyz;
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
  vN = mat3(instanceMatrix) * vN;
#endif
  vP = p.xyz;
  vPaint = vec4(aPaint.rgb * aPaint.rgb, aPaint.a);
  vSkin = aSkin;
  vLight = vec3(aLight.r * aLight.r * 4.0, aLight.g * aLight.g, aLight.b);
#ifdef USE_INSTANCING_COLOR
  vLight *= instanceColor;
#endif
  vUv = aUv;
  gl_Position = projectionMatrix * modelViewMatrix * p;
}
`

export const HOUSE_FRAGMENT = /* glsl */ `
uniform vec3 uEye; // in the theatre's own metres
uniform float uHouse;
uniform vec3 uStage;
uniform float uTime;
uniform sampler2D uRelief;
uniform sampler2D uPainting;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec4 vPaint;
varying vec3 vLight;
flat varying vec4 vSkin;
${NOISE}
${BUMP}
const vec3 LAMP = vec3(1.0, 0.76, 0.46);
/** The lamps round the balconies, found by following the reflection to the ring they stand on. */
float lampsSeen(vec3 p, vec3 R, float soft) {
  vec2 o = p.xz - vec2(0.0, -22.0), d = R.xz;
  float a = dot(d, d) + 0.0001, b = dot(o, d), c = dot(o, o) - 64.0;
  float t = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
  vec3 q = p + R * t;
  if (q.y < 2.4 || q.y > 13.6) return 0.0;
  float u = atan(q.x, q.z + 22.0) * 3.6, across = (abs(fract(u) - 0.5) - 0.5) * 2.2, up = mod(q.y - 2.35, 2.72) - 1.36;
  return exp(-(across * across + up * up) / soft) * 0.12 / soft;
}
/** The arch full of light, seen in something polished. */
float stageSeen(vec3 p, vec3 R, float soft) {
  if (R.z > -0.02) return 0.0;
  vec3 q = p + R * ((-33.6 - p.z) / R.z);
  vec2 d = abs(q.xy - vec2(0.0, 4.6)) - vec2(5.2, 3.4);
  return smoothstep(soft * 5.0, -soft * 2.0, max(d.x, d.y));
}
/** The lobby in whatever is polished there: its own walls, its ceiling, the crown of globes and the lamps on both sides. */
vec3 lobbySeen(vec3 p, vec3 R, float soft) {
  vec3 far = vec3((3.5 - p.x * sign(R.x)) / max(abs(R.x), 0.001), (R.y > 0.0 ? 4.5 - p.y : p.y - 0.06) / max(abs(R.y), 0.001), (R.z > 0.0 ? -1.7 - p.z : p.z + 9.15) / max(abs(R.z), 0.001));
  float t = max(min(far.x, min(far.y, far.z)), 0.0), edge = 0.02 + soft * 0.5;
  vec3 q = p + R * t, to = vec3(0.0, 3.5, -5.43) - q, c;
  if (t == far.y) c = R.y > 0.0 ? vec3(0.62, 0.57, 0.47) : vec3(0.16, 0.14, 0.12);
  else {
    float along = t == far.x ? q.z + 5.43 : q.x;
    c = mix(vec3(0.42, 0.20, 0.115), vec3(0.055, 0.060, 0.052), smoothstep(edge, -edge, abs(abs(along) - (t == far.x ? 1.55 : 2.9)) - 0.19));
    c = mix(vec3(0.045, 0.046, 0.040), c, smoothstep(0.94 - edge, 0.94 + edge, q.y));
    c = mix(c, vec3(0.62, 0.56, 0.45), smoothstep(3.5 - edge, 3.5 + edge, q.y));
    // The way to the stalls, or that to the street.
    if (t == far.z) c = mix(c, R.z > 0.0 ? vec3(0.035, 0.045, 0.07) : vec3(0.16, 0.006, 0.010), smoothstep(edge, -edge, max(abs(q.x) - 1.05, q.y - 2.7)));
  }
  c *= 0.16 + 1.1 / (1.0 + 0.30 * dot(to, to));
  vec3 o = vec3(0.0, 3.5, -5.43) - p;
  float ahead = dot(o, R), wide = 0.09 + soft * 0.9, ring = length(o - R * ahead) - 0.62;
  c += step(0.0, ahead) * exp(-ring * ring / (wide * wide)) * 0.24 / wide;
  for (int i = 0; i < 4; i++) {
    o = vec3(i < 2 ? -3.2 : 3.2, 2.3, (i & 1) == 0 ? -3.88 : -6.98) - p;
    ahead = dot(o, R);
    vec3 miss = o - R * ahead;
    c += step(0.0, ahead) * exp(-dot(miss, miss) / (wide * wide * 1.6)) * 0.20 / wide;
  }
  return c;
}
/** Veins as marble has them: a few long ones that fork, and a cloud of thin ones round them. */
float veins(vec2 p) {
  vec2 q = p + 0.9 * vec2(noise(p * 1.3), noise(p * 1.3 + 9.0));
  float a = abs(noise(q * 1.9) - 0.5), b = abs(noise(q * 5.3 + 3.0) - 0.5);
  return max(smoothstep(0.045, 0.0, a), 0.5 * smoothstep(0.05, 0.0, b) * smoothstep(0.30, 0.0, a));
}
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), albedo = vPaint.rgb, glow = vec3(0.0);
  float rough = vSkin.x / 255.0, metal = vSkin.y / 255.0, sheen = vSkin.z / 255.0, open = vLight.b;
  int pattern = int(vSkin.w + 0.5);
  // What is finer than a pixel stops standing out, or it would glitter.
  float px = length(fwidth(vP)), crisp = 1.0 - smoothstep(0.012, 0.05, px);
  if (pattern >= 1 && pattern <= 7) {
    // Carved, cast or woven: gold wherever it stands out of the ground.
    vec2 at = vec2(vUv.x, (float(pattern - 1) + 0.03 + 0.94 * clamp(vUv.y, 0.0, 1.0)) / 8.0);
    float h = texture2D(uRelief, at).r;
    float gold = pattern == 5 ? smoothstep(0.30, 0.42, h) : smoothstep(0.10, 0.30, h);
    N = bump(N, h * (pattern == 7 ? 0.012 : 0.03) * (0.25 + 0.75 * crisp));
    vec3 leaf = pattern == 7 ? vec3(0.62, 0.44, 0.13) : vec3(0.68, 0.46, 0.16);
    albedo = mix(albedo * (pattern == 1 ? 1.0 : 0.75 + 0.25 * gold), leaf * (0.42 + 0.75 * h), gold);
    metal = mix(metal, pattern == 7 ? 0.35 : 0.85, gold);
    rough = mix(rough, pattern == 7 ? 0.62 : 0.36 + 0.22 * (1.0 - crisp), gold);
  } else if (pattern == 8) {
    // Buttoned satin: a pillow in every lozenge.
    vec2 q = vUv / 0.2, r = vec2(q.x + q.y, q.x - q.y) * 0.5, f = fract(r) - 0.5;
    float pillow = (1.0 - 4.0 * f.x * f.x) * (1.0 - 4.0 * f.y * f.y);
    float fine = 1.0 - smoothstep(0.02, 0.07, px);
    N = bump(N, pillow * 0.014 * fine);
    albedo *= mix(0.72, 0.42 + 0.7 * smoothstep(0.0, 0.5, pillow), fine);
    rough = mix(0.62, rough, fine);
  } else if (pattern == 9) {
    // Coffers: gilded ribs, a stepped frame and a red ground with its rose.
    vec2 f = abs(fract(vUv) - 0.5) * 2.0;
    float e = max(f.x, f.y), rose = length(fract(vUv) - 0.5) * 2.0;
    float h = smoothstep(0.66, 0.80, e) * 0.6 + smoothstep(0.80, 0.86, e) * 0.4 + 0.45 * smoothstep(0.26, 0.10, rose);
    albedo = mix(vec3(0.20, 0.022, 0.018), vPaint.rgb, smoothstep(0.58, 0.68, e) + smoothstep(0.27, 0.2, rose));
    albedo *= 1.0 - 0.45 * smoothstep(0.66, 0.60, e) * smoothstep(0.40, 0.60, e);
    N = bump(N, h * 0.07 * (0.3 + 0.7 * crisp));
    metal *= smoothstep(0.8, 0.9, e) * 0.8;
  } else if (pattern == 10) {
    albedo *= 0.82 + 0.36 * fbm(vUv * 5.0);
  } else if (pattern == 11) {
    // Hangings: folds as they fall, no two alike.
    float u = vUv.x * 9.0 + 1.3 * noise(vec2(vUv.x * 2.1, vUv.y * 0.12)), fold = sin(u) + 0.45 * sin(u * 2.3 + 1.7);
    N = bump(N, fold * 0.045);
    open *= 0.62 + 0.38 * smoothstep(-1.1, 0.7, fold);
    albedo *= 0.55 + 0.45 * smoothstep(-1.2, 0.6, fold);
  } else if (pattern == 12) {
    // Boards of oak.
    vec2 q = vec2(vUv.x / 0.12, vUv.y / 1.7 + 0.37 * floor(vUv.x / 0.12));
    float id = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453), w = fwidth(q.x);
    float joint = smoothstep(0.42 - w, 0.5, abs(fract(q.x) - 0.5)) * (1.0 - smoothstep(0.2, 0.7, w));
    albedo *= (0.72 + 0.4 * id) * (0.8 + 0.4 * noise(vec2(vUv.x * 40.0, vUv.y * 2.0))) * (1.0 - 0.5 * joint);
  } else if (pattern == 13 || pattern == 23) {
    // Wool: tufts that stand and tufts that feet have laid down.
    float w = fwidth(vUv.x), fine = 1.0 - smoothstep(0.004, 0.018, w), laid = fbm(vUv * vec2(2.6, 1.7));
    if (pattern == 23) {
      // A border between two threads of gold, with a flower and a leaf by turns.
      float e = 0.78 - abs(vUv.x - 0.78), k = vUv.y / 0.26, turn_ = mod(floor(k), 2.0);
      vec2 f = vec2(e - 0.135, (fract(k) - 0.5) * 0.26);
      float bloom = length(f) - 0.040 * (0.72 + 0.28 * cos(atan(f.y, f.x) * (5.0 - turn_))), thread = min(abs(e - 0.055), abs(e - 0.215)) - 0.007;
      float gilt = smoothstep(w + 0.002, -w, min(bloom, thread)), field = smoothstep(0.0, 0.01 + w, abs(e - 0.135) - 0.08);
      albedo = mix(mix(albedo * vec3(0.45, 0.30, 0.35), albedo, field), vec3(0.42, 0.24, 0.06), gilt * 0.85);
    }
    albedo *= (0.72 + 0.56 * laid) * (1.0 + fine * 0.9 * (noise(vUv * 210.0) - 0.5) + (1.0 - fine) * 0.25 * (noise(vUv * 38.0) - 0.5));
    N = normalize(N + vec3(noise(vUv * 150.0) - 0.5, 0.0, noise(vUv * 150.0 + 7.0) - 0.5) * 0.7 * fine);
    sheen *= 0.6 + 0.9 * laid;
  } else if (pattern == 14) {
    albedo = texture2D(uPainting, vUv).rgb;
  } else if (pattern == 15) {
    // Ivory and black by turns, each slab from another part of the quarry.
    vec2 cell = vUv / 0.5, f = 0.5 - abs(fract(cell) - 0.5);
    float black = mod(floor(cell.x) + floor(cell.y), 2.0), own = fract(sin(dot(floor(cell), vec2(12.9898, 78.233))) * 43758.5453), w = max(fwidth(vUv.x), fwidth(vUv.y));
    float vein = veins(vUv * (own < 0.5 ? 1.0 : -1.0) + own * 31.0) * (1.0 - smoothstep(0.01, 0.05, w)), cloud = fbm(vUv * 2.2 + own * 19.0);
    albedo = mix(vec3(0.58, 0.53, 0.45) * (0.78 + 0.44 * cloud) * (1.0 - 0.42 * vein), vec3(0.020, 0.019, 0.020) + vec3(0.20, 0.19, 0.17) * vein * (0.4 + 0.6 * cloud), black);
    float joint = smoothstep(0.004 + w * 0.5, 0.001, min(f.x, f.y) * 0.5) * (1.0 - smoothstep(0.01, 0.04, w));
    albedo = mix(albedo, vec3(0.12, 0.11, 0.095), joint * 0.7);
    // Polished, but for the way everybody takes.
    rough = 0.10 + 0.16 * fbm(vUv * 1.1 + 4.0) + 0.5 * joint;
  } else if (pattern == 16) {
    float vein = veins(vUv * 0.9 + vPaint.r * 40.0), cloud = fbm(vUv * vec2(1.5, 1.1) + vPaint.g * 60.0);
    albedo = mix(albedo * (0.70 + 0.62 * cloud), albedo * 0.5 + vec3(0.30, 0.27, 0.22), vein * (vPaint.g < 0.09 ? 0.55 : 0.28));
  } else if (pattern == 0 && metal > 0.5) {
    // Leaf laid by hand: a square here and there duller than the next, and the red ground where cloths have rubbed.
    vec2 q = vec2(vP.x + vP.z, vP.y + (abs(vN.y) > 0.6 ? vP.z : 0.0));
    float fine = 1.0 - smoothstep(0.004, 0.02, px), old = fbm(q * 5.0), rubbed = smoothstep(0.56, 0.70, 0.6 * noise(q * 31.0) + 0.4 * old) * fine;
    albedo = mix(albedo * (0.62 + 0.70 * old), vec3(0.20, 0.050, 0.018), 0.42 * rubbed);
    rough = clamp(rough + 0.34 * (old - 0.5) + 0.25 * rubbed, 0.12, 1.0);
    N = normalize(N + 0.10 * (vec3(noise(q * 13.0), noise(q * 13.0 + 5.0), noise(q * 13.0 + 11.0)) - 0.5) * (0.4 + 0.6 * fine));
  } else if (pattern == 0 && sheen > 0.5) {
    // Velvet keeps the mark of every back and every hand.
    sheen *= 0.55 + 0.9 * fbm(vP.xy * 2.7 + vP.z * 1.9);
  } else if (pattern == 0) {
    // Stucco, by the hand of whoever laid it.
    albedo *= 0.93 + 0.14 * fbm(vec2(vP.x + vP.z, vP.y) * 1.6) + 0.05 * (noise(vec2(vP.x + vP.z, vP.y) * 40.0) - 0.5) * (1.0 - smoothstep(0.004, 0.02, px));
  }

  // Where the light comes from, for what stands in relief: the lamps round the hall, and the stage.
  vec3 n = normalize(vN), toHall = normalize(vec3(-vP.x * 0.8, 8.2 - vP.y, -21.0 - vP.z)), toStage = normalize(vec3(0.0, 4.2, -33.6) - vP);
  float house = vLight.r * clamp((max(dot(N, toHall), 0.0) + 0.22) / (max(dot(n, toHall), 0.0) + 0.22), 0.25, 2.2);
  float stage = vLight.g * clamp((max(dot(N, toStage), 0.0) + 0.15) / (max(dot(n, toStage), 0.0) + 0.15), 0.25, 2.2);
  vec3 light = LAMP * house * uHouse + uStage * stage * 1.5 + (LAMP * 0.035 * (0.25 + uHouse) + uStage * 0.028) * open;
  vec3 color = albedo * (1.0 - metal * 0.72) * light;

  float nv = max(dot(N, V), 0.0);
  if (sheen > 0.0) {
    float nap = pow(1.0 - nv, 3.0) * 0.9 + 0.12;
    color += (albedo * 0.8 + vec3(0.05, 0.008, 0.008)) * light * sheen * nap * 2.2;
  }
  vec3 R = reflect(-V, N), f0 = mix(vec3(0.035), albedo * 1.35, metal);
  vec3 fres = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - rough) * 0.8;
  float soft = 0.05 + rough * rough * 1.8 + px * 2.0;
  vec3 seen;
  if (vP.z > -9.24) seen = LAMP * uHouse * lobbySeen(vP, R, soft);
  else {
    seen = LAMP * uHouse * lampsSeen(vP, R, soft) * 1.7 + uStage * stageSeen(vP, R, 0.12 + rough) * (1.0 - rough * 0.55);
    seen += (LAMP * uHouse * 0.10 + uStage * 0.04) * (0.4 + 0.6 * R.y * R.y);
  }
  color += fres * seen * open;
  glow += vPaint.rgb * vPaint.a * 9.0 * (0.05 + uHouse);
  color += glow;
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/** Places of the stage lamps: over the stalls, both wings and over the back. The last one follows whoever has the scene. */
export const LAMPS = 5

const STAGE_COMMON = /* glsl */ `
uniform vec3 uEye;
uniform float uTime;
uniform vec3 uLampAt[${LAMPS}];
uniform vec3 uLampColour[${LAMPS}];
uniform vec3 uAim; // where the follow spot lands, and its width
uniform vec3 uSkyHigh;
uniform vec3 uSkyLow;
varying vec3 vP;
${NOISE}
`

const ROUND = /* glsl */ `
/** What something polished sees round it: the lamps of both wings, the battens above, the red hall in front and the backdrop behind. */
vec3 round_(vec3 R, float rough) {
  float w = 0.05 + rough * 0.6, up = R.y;
  vec3 c = mix(vec3(0.030, 0.012, 0.009), vec3(0.075, 0.032, 0.018), smoothstep(-0.2, 0.6, R.z)) * (0.6 + uLampColour[0] * 0.5);
  c = mix(c, mix(uSkyLow, uSkyHigh, smoothstep(-0.05, 0.7, up)) * 0.9, smoothstep(w, -w - 0.12, R.z + 0.25));
  float side = smoothstep(w + 0.10, 0.0, abs(abs(R.x) - 0.80)) * smoothstep(-0.25 - w, 0.05, up) * smoothstep(0.85 + w, 0.5, up);
  c += (R.x < 0.0 ? uLampColour[1] : uLampColour[2]) * side * 0.55 / (1.0 + rough * 5.0);
  float over = smoothstep(0.55 - w, 0.72, up) * (0.45 + 0.55 * smoothstep(0.25 + w, 0.0, abs(fract(R.z * 2.6) - 0.5)));
  c += (uLampColour[0] * 0.55 + uLampColour[3] * 0.25) * over * 0.5 / (1.0 + rough * 4.0);
  // The balconies' lamps, far away in front.
  float far = smoothstep(0.10 + w, 0.0, abs(fract(up * 5.0 + 0.2) - 0.5)) * smoothstep(0.16 + w, 0.0, abs(fract(R.x * 6.0) - 0.5)) * step(0.0, R.z) * step(0.0, up);
  c += vec3(1.0, 0.72, 0.4) * far * 0.35 / (1.0 + rough * 12.0);
  return up < 0.0 ? c * mix(1.0, 0.6, smoothstep(0.0, -0.3, up)) + 0.035 * uLampColour[0] * smoothstep(0.0, -0.4, up) : c;
}
`

export const STAGE_VERTEX = /* glsl */ `
attribute vec4 aNormal;
attribute vec4 aPaint;
attribute vec4 aSkin;
attribute vec4 aLight;
attribute vec2 aUv;
uniform vec3 uEye;
uniform vec4 uLens; // centre and radius
uniform float uLevels[24]; // eight for each of the two scenes that may be there
flat varying float vLevel;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec4 vPaint;
varying float vOpen;
varying vec2 vThrough;
flat varying vec4 vSkin;
void main() {
  vec4 p = vec4(position, 1.0);
  vN = aNormal.xyz;
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
  vN = mat3(instanceMatrix) * vN;
#endif
  p = modelMatrix * p;
  vN = mat3(modelMatrix) * vN;
  vP = p.xyz;
  vPaint = vec4(aPaint.rgb * aPaint.rgb, aPaint.a);
  vSkin = aSkin;
  vOpen = aLight.b;
  vLevel = uLevels[int(aLight.a * 255.0 + 0.5)];
  vUv = aUv;
  vThrough = vec2(0.0);
#ifdef MIRROR
  p.y = 2.0 * ${FLOOR.toFixed(2)} - p.y;
#endif
#ifdef LENS
  // Through the glass: each point slides out from its middle, on the plane of the lens.
  vec3 d = p.xyz - uEye, q = uEye + d * ((uLens.z - uEye.z) / d.z);
  vThrough = (q.xy - uLens.xy) * 1.75;
  vec3 seen = vec3(uLens.xy + vThrough, uLens.z);
  p.xyz = uEye + (seen - uEye) * (1.004 + 0.0011 * (length(d) - length(q - uEye)));
#endif
  gl_Position = projectionMatrix * viewMatrix * p;
}
`

export const STAGE_FRAGMENT = /* glsl */ `
${STAGE_COMMON}
uniform sampler2D uRelief;
uniform vec4 uLens;
flat varying float vLevel;
uniform vec4 uTouch; // the hand on the scene: where, and how much
varying vec3 vN;
varying vec2 vUv;
varying vec4 vPaint;
varying float vOpen;
varying vec2 vThrough;
flat varying vec4 vSkin;
${BUMP}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${ROUND}
void main() {
#ifdef MIRROR
  if (vP.y < ${FLOOR.toFixed(2)}) discard;
#endif
#ifdef LENS
  if (dot(vThrough, vThrough) > uLens.w * uLens.w) discard;
#endif
#ifdef MIRROR
  vec3 V = normalize(vec3(uEye.x, 2.0 * ${FLOOR.toFixed(2)} - uEye.y, uEye.z) - vP);
#else
  vec3 V = normalize(uEye - vP);
#endif
  // Paper, cloth and card are seen from both sides.
  vec3 N = normalize(vN), albedo = vPaint.rgb, glow = albedo * vPaint.a * 3.2;
  if (dot(N, V) < 0.0) N = -N;
  float rough = max(vSkin.x / 255.0, 0.045), metal = vSkin.y / 255.0, sheen = vSkin.z / 255.0;
  int pattern = int(vSkin.w + 0.5);
  if (pattern >= 1 && pattern <= 7) {
    float h = texture2D(uRelief, vec2(vUv.x, (float(pattern - 1) + 0.03 + 0.94 * clamp(vUv.y, 0.0, 1.0)) / 8.0)).r, gold = smoothstep(0.10, 0.30, h);
    N = bump(N, h * 0.02);
    albedo = mix(albedo, vec3(0.70, 0.48, 0.17) * (0.4 + 0.75 * h), gold);
    metal = mix(metal, 0.9, gold);
    rough = mix(rough, 0.32, gold);
  } else if (pattern == 12) {
    float id = hash(floor(vec2(vUv.x / 0.14, 1.0)));
    albedo *= (0.72 + 0.4 * id) * (0.78 + 0.44 * noise(vec2(vUv.x * 30.0, vUv.y * 1.6)));
  } else if (pattern == 10) {
    float w = length(fwidth(vUv));
    N = bump(N, (sin(vUv.x * 900.0) + sin(vUv.y * 900.0)) * 0.0005 * smoothstep(0.004, 0.001, w));
  } else if (pattern == 17) {
    // Shutters and panes: the light comes on where the glass looks.
    vec2 cell = floor(vUv), f = abs(fract(vUv) - 0.5);
    float pane = step(f.x, 0.24) * step(f.y, 0.31), found = smoothstep(uLens.w * 1.5, uLens.w * 0.35, length(vP.xy - uLens.xy));
    float lit = step(0.22, hash(cell + 3.0)) * found;
    albedo = mix(albedo * (0.9 + 0.2 * hash(cell)), vec3(0.012, 0.016, 0.026), pane);
    glow += vec3(1.0, 0.62, 0.24) * pane * (lit * 2.3 + 0.035 * step(0.8, hash(cell + 9.0))) * (0.7 + 0.3 * step(0.035, f.x) * step(0.03, abs(f.y - 0.1)));
    rough = mix(rough, 0.1, pane);
  } else if (pattern == 18) {
    if (vUv.y > vLevel) discard;
  } else if (pattern == 19) {
    // Every now and then a gleam goes along all of them.
    glow *= vLevel * (1.0 + 0.8 * smoothstep(0.14, 0.0, abs(fract(uTime * 0.17) * 2.4 - 0.4 - vUv.y)));
  } else if (pattern == 20) {
    // Distemper on canvas: blue in the belly of the cloud, white on its brow.
    float paint = clamp(vUv.y + 0.35 * (fbm(vUv * vec2(2.0, 3.0) + 7.0) - 0.5), 0.0, 1.0);
    albedo = mix(vec3(0.16, 0.24, 0.40), vec3(0.86, 0.82, 0.74), smoothstep(0.05, 0.85, paint)) * (0.86 + 0.28 * noise(vUv * vec2(26.0, 7.0)));
  } else if (pattern == 21) {
    glow *= vLevel * (0.22 + 0.95 * smoothstep(0.55, 0.1, abs(fract((vUv.y - uTime * 4.0) / 3.0) - 0.5) * 2.0));
  } else if (pattern == 22) {
    // Bulbs in rows. Every five, a line two bulbs high, with its words; the third and fourth of the lines are left dark for
    // what is mounted over them. The level is how far it has got, in lines; its tens, which answer it is.
    vec2 cell = floor(vUv), f = fract(vUv) - 0.5;
    float seed = floor(vLevel * 0.1), got = vLevel - seed * 10.0, line = floor(cell.y / 5.0), row = mod(cell.y, 5.0), w = fwidth(vUv.x);
    float order = line < 3.0 ? line : line - 1.0, ends = 0.55 + 0.43 * hash(vec2(line, seed + 2.0));
    float mine = step(0.5, row) * step(row, 2.5) * (1.0 - step(1.5, line) * step(line, 3.5)), at = order + cell.x / 62.0;
    float lit = mine * step(3.0, cell.x) * step(cell.x, 3.0 + ends * 56.0) * step(0.17, hash(vec2(cell.x, line * 7.0 + seed))) * step(at, got), head = mine * step(abs(at - got) * 62.0, 1.0) * step(got, 4.95);
    float r = length(f), ball = smoothstep(0.36 + w * 0.5, 0.36 - w * 0.5, r);
    albedo = mix(vec3(0.010, 0.008, 0.009), vec3(0.075, 0.055, 0.040), ball);
    N = normalize(mix(N, normalize(vec3(f * 2.4, 0.5)), ball * 0.8));
    rough = mix(0.5, 0.12, ball);
    glow = vec3(1.0, 0.50, 0.14) * max(lit, head * 1.6) * (ball * 3.4 + 0.55 * exp(-r * r * 9.0));
  }

  vec3 f0 = mix(vec3(0.04), albedo, metal), diffuse = albedo * (1.0 - metal);
  float nv = max(dot(N, V), 0.001), a = rough * rough;
  // Less light deep down between things, and near the floor.
  float open = vOpen * mix(0.45, 1.0, smoothstep(0.0, 0.55, vP.y - ${FLOOR.toFixed(2)} + 0.12 + 0.3 * max(N.y, 0.0)));
  vec3 color = diffuse * (0.05 * uLampColour[0] + 0.10 * mix(uSkyLow, uSkyHigh, 0.5 + 0.5 * N.y)) * open;
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 L = uLampAt[i] - vP;
    float d2 = dot(L, L);
    L *= inversesqrt(d2);
    float nl = dot(N, L), beam = 1.0;
    if (i == ${LAMPS - 1}) beam = smoothstep(uAim.z * 1.12, uAim.z * 0.86, length((vP + L * ((uAim.y - vP.y) / L.y)).xz - vec2(uAim.x, -36.6)) * 0.8);
    float cloth = sheen > 0.0 ? 0.35 * sheen : 0.0;
    nl = max((nl + cloth) / (1.0 + cloth), 0.0);
    if (nl * beam <= 0.0) continue;
    vec3 H = normalize(L + V);
    float nh = max(dot(N, H), 0.0), lh = max(dot(L, H), 0.0), q = nh * nh * (a * a - 1.0) + 1.0;
    float D = a * a / (3.14159 * q * q), F = pow(1.0 - lh, 5.0);
    vec3 spec = (f0 + (1.0 - f0) * F) * D * 0.25 / (max(lh * lh, 0.1) * (a + 0.5));
    color += uLampColour[i] * (90.0 / d2) * nl * beam * (diffuse + min(spec, vec3(12.0))) * open;
  }
  vec3 fres = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
  color += fres * round_(reflect(-V, N), rough) * open * (0.35 + 0.65 * smoothstep(1.0, 0.0, rough));
  if (sheen > 0.0) color += albedo * sheen * pow(1.0 - nv, 3.0) * (uLampColour[0] + uLampColour[1] + uLampColour[2]) * 0.4 * open;
  // Whatever the hand is over answers.
  color += (diffuse + f0 * 0.4) * uTouch.w * smoothstep(1.5, 0.0, length(vP.xy - uTouch.xy)) * vec3(1.0, 0.86, 0.66) * 0.55;
  color += glow * (0.15 + 0.85 * min(1.0, uLampColour[0].r));
#ifdef MIRROR
  // The further from the boards, the less they keep of it.
  color *= exp(-(vP.y - ${FLOOR.toFixed(2)}) * 0.55);
#endif
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/** The backdrop, lit from above and from below as they are. */
export const SKY_FRAGMENT = /* glsl */ `
${STAGE_COMMON}
uniform float uStars;
uniform vec3 uCalm; // what is left of its light where the words are, and between which points it comes back
void main() {
  float y = (vP.y - ${FLOOR.toFixed(2)}) / 9.0, x = vP.x / 9.0;
  // Eleven lamps on the floor, each with its own pool, that melt together higher up.
  float pools = 1.0 + 0.16 * cos(vP.x * 3.7) * exp(-y * 5.0), low = exp(-y * y * 9.0) * pools;
  vec3 color = mix(uSkyHigh * (0.55 + 0.45 * smoothstep(0.35, 1.0, y)), uSkyLow, low);
  float calm = mix(uCalm.x, 1.0, smoothstep(uCalm.y, uCalm.z, vP.x));
  color *= (1.0 - 0.42 * x * x) * calm;
  // The weave and the seams of a cloth nine metres high.
  color *= 0.94 + 0.12 * fbm(vP.xy * 0.55) - 0.025 * smoothstep(0.02, 0.0, abs(fract(vP.x / 3.1) - 0.5) * 3.1);
  if (uStars > 0.0) {
    vec2 q = vP.xy * 2.1, c = floor(q);
    float id = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453), r = length(fract(q) - vec2(0.5) - 0.32 * (vec2(id, fract(id * 57.0)) - 0.5));
    color += vec3(1.0, 0.94, 0.82) * smoothstep(0.045, 0.02, r) * step(0.8, id) * (0.5 + 0.5 * sin(uTime * (0.6 + id) + id * 40.0)) * uStars * smoothstep(0.25, 0.5, y) * smoothstep(0.3, 1.0, calm);
  }
#ifdef MIRROR
  color *= exp(-(vP.y - ${FLOOR.toFixed(2)}) * 0.3);
#endif
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`
export const SKY_VERTEX = /* glsl */ `
varying vec3 vP;
void main() {
  vP = position;
  vec4 p = vec4(position, 1.0);
#ifdef MIRROR
  p.y = 2.0 * ${FLOOR.toFixed(2)} - p.y;
#endif
  gl_Position = projectionMatrix * viewMatrix * p;
}
`

/** Black varnished boards: what stands on them shows through from below, more the lower one looks. */
export const FLOOR_FRAGMENT = /* glsl */ `
${STAGE_COMMON}
uniform sampler2D uShadeA;
uniform sampler2D uShadeB;
uniform vec4 uShift; // how far each scene is from its place, and how much of it there is
uniform float uHouse;
float left(sampler2D map, float shift, float share) { return 1.0 - share * texture2D(map, vec2((vP.x - shift + 6.4) / 12.8, (vP.z + 43.0) / 12.8)).r; }
void main() {
  vec3 V = normalize(uEye - vP), N = vec3(0.0, 1.0, 0.0);
  float board = floor(vP.x / 0.19), id = fract(sin(board * 91.7) * 4375.5), w = fwidth(vP.x) / 0.19;
  float joint = smoothstep(0.5 - 0.05 - w, 0.5, abs(fract(vP.x / 0.19) - 0.5)) * (1.0 - smoothstep(0.25, 0.8, w));
  float worn = fbm(vP.xz * vec2(1.4, 0.35) + id * 9.0);
  vec3 albedo = vec3(0.052, 0.036, 0.028) * (0.75 + 0.18 * id + 0.5 * worn) * (1.0 - 0.3 * joint), light = vec3(0.0);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 L = uLampAt[i] - vP;
    float d2 = dot(L, L), beam = 1.0;
    if (i == ${LAMPS - 1}) beam = smoothstep(uAim.z * 1.12, uAim.z * 0.86, length(vP.xz - vec2(uAim.x, -36.6)) * 0.8);
    light += uLampColour[i] * (90.0 / d2) * max(L.y * inversesqrt(d2), 0.0) * beam;
  }
  float dark = left(uShadeA, uShift.x, uShift.y) * left(uShadeB, uShift.z, uShift.w);
  vec3 color = albedo * (light * dark * 0.8 + vec3(1.0, 0.76, 0.46) * uHouse * 0.12 * smoothstep(-34.5, -32.0, vP.z));
  float nv = max(V.y, 0.0), fres = 0.16 + 0.76 * pow(1.0 - nv, 3.2);
  gl_FragColor = vec4(color, 1.0 - fres * (0.82 + 0.18 * worn) * (1.0 - 0.22 * joint));
${OUTPUT}
}
`

/** Velvet that goes up: one cloth, its folds gathered as it rises. */
export const CURTAIN_VERTEX = /* glsl */ `
uniform float uRise; // 0 down, 1 gone
uniform float uTime;
uniform float uSway;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying float vFold;
float folds(float u, float v) {
  // They open out towards the hem.
  return (0.62 + 0.38 * v) * (sin(u * 5.6 + 0.7 * sin(u * 0.9)) + 0.34 * sin(u * 12.7 + 1.3) + 0.2 * sin(u * 23.0 + v * 0.8));
}
void main() {
  float u = position.x, v = 1.0 - uv.y; // 0 at the top
  float wave = sin(uTime * 1.1 + u * 0.55) * 0.05 * v * v + uSway * 0.32 * v * v * sin(u * 0.42 + uTime * 3.0);
  float deep = 0.15 * (1.0 + 0.5 * uRise * v), k = 0.05;
  vec3 p = vec3(u, position.y + uRise * 7.6 + uSway * 0.05 * sin(u * 1.3) * v, ${(-33.42).toFixed(2)} + folds(u, v) * deep + wave);
  float du = (folds(u + k, v) - folds(u - k, v)) * deep / (2.0 * k);
  vN = normalize(vec3(-du, 0.06, 1.0));
  vFold = folds(u, v);
  vP = p;
  vUv = vec2(u, v);
#ifdef MIRROR
  p.y = 2.0 * ${FLOOR.toFixed(2)} - p.y;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
export const CURTAIN_FRAGMENT = /* glsl */ `
uniform vec3 uEye;
uniform float uHouse;
uniform vec3 uFoot; // the row of lamps at its feet
uniform sampler2D uRelief;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying float vFold;
${NOISE}
void main() {
  if (vP.y > 10.6) discard;
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  float nv = max(dot(N, V), 0.0), deep = smoothstep(-1.5, 0.9, vFold), h = vP.y - ${FLOOR.toFixed(2)};
  vec3 red = vec3(0.150, 0.0045, 0.010), hall = normalize(vec3(-vP.x * 0.6, 4.0, 14.0)), foot = normalize(vec3(-vP.x * 0.12, -2.2, 1.5));
  vec3 light = vec3(1.0, 0.76, 0.46) * uHouse * (0.35 + 0.75 * max(dot(N, hall), 0.0)) * 0.95;
  light += uFoot * exp(-h * 0.42) * (0.25 + 0.95 * max(dot(N, foot), 0.0) + 0.6 * abs(N.x));
  float nap = pow(1.0 - nv, 2.2), pile = 0.86 + 0.28 * noise(vec2(vUv.x * 34.0, vUv.y * 9.0));
  vec3 color = red * light * (0.10 + 0.90 * deep * deep) * pile + (red * 1.5 + vec3(0.030, 0.005, 0.005)) * nap * light * (0.3 + 0.7 * deep) * 1.6;
  // A band of gold thread over the hem, and its fringe.
  float hem = (1.0 - vUv.y) * 8.4;
  if (hem < 1.35) {
    float band = hem < 0.42 ? 6.0 : 1.0, t = hem < 0.42 ? hem / 0.42 : (hem - 0.55) / 0.62;
    float g = t > 0.0 && t < 1.0 ? texture2D(uRelief, vec2(vUv.x * (hem < 0.42 ? 0.55 : 0.20), (band + 0.03 + 0.94 * t) / 8.0)).r : 0.0;
    vec3 gold = vec3(0.62, 0.40, 0.12) * (0.35 + 0.9 * g) * light * (0.35 + 0.65 * deep) * 1.5;
    color = mix(color, gold, smoothstep(0.12, 0.34, g));
  }
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/** The light itself, where it crosses the dust. */
export const BEAM_VERTEX = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying float vAlong;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  vN = mat3(modelMatrix) * normal;
  vAlong = uv.y;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`
export const BEAM_FRAGMENT = /* glsl */ `
uniform vec3 uEye;
uniform vec3 uColour;
uniform float uTime;
varying vec3 vP;
varying vec3 vN;
varying float vAlong;
${NOISE}
void main() {
  float facing = abs(dot(normalize(vN), normalize(uEye - vP)));
  float dust = 0.55 + 0.9 * fbm(vP.xy * 0.7 + vec2(uTime * 0.05, uTime * 0.02)) * noise(vP.zy * 1.1 - uTime * 0.04);
  gl_FragColor = vec4(uColour * smoothstep(0.0, 0.85, facing) * dust * smoothstep(0.0, 0.25, vAlong) * (0.25 + 0.75 * vAlong), 1.0);
}
`

/** Clear glass: nothing but what shines on it. */
export const GLASS_VERTEX = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`
export const GLASS_FRAGMENT = /* glsl */ `
${STAGE_COMMON}
varying vec3 vN;
${ROUND}
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  if (dot(N, V) < 0.0) N = -N;
  float nv = max(dot(N, V), 0.0), fres = 0.05 + 0.95 * pow(1.0 - nv, 4.0);
  vec3 color = round_(reflect(-V, N), 0.03) * fres * 1.7;
  for (int i = 0; i < ${LAMPS - 1}; i++) {
    vec3 H = normalize(normalize(uLampAt[i] - vP) + V);
    color += uLampColour[i] * pow(max(dot(N, H), 0.0), 2600.0) * 3.0;
  }
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`
