/**
 * What shines in the helicopter, and what one sees through: its screens and the light they throw on the cabin, the panes with the
 * flakes that melt on them, the rotor when it is too fast to be seen, and the city's snow kept out of the cabin.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from '../glsl'
import type { Shared } from '../materials'
import { dusky } from '../nightSky'
import { APART } from './craftShader'
import { onDesk } from './heliDesk'
import { SCREENS } from './heliShape'

const f = (v: number): string => { const s = v.toFixed(4); return s.includes('.') ? s : `${s}.0` }
const vec = (p: readonly number[]): string => `vec3(${p.map(f).join(', ')})`
/** The city's own pieces, shared with the screens: where the machine is in it. */
export interface HeliUniforms { /** Over the city, and which way it looks: x, z, cosine, sine. */ uHere: { value: THREE.Vector4 }; /** 0 dark, 1 lit: they wake up while one sits down. */ uAwake: { value: number } }

export const HELI_LIGHTS = /* glsl */ `
uniform vec4 uHere;
uniform float uAwake;
/** The three screens on whatever is before them, and what comes up from the edge of the hood. */
vec3 hung(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0), at[3];
  at[0] = ${vec(onDesk(SCREENS[0]![0], SCREENS[0]![1], 0.02))}; at[1] = ${vec(onDesk(SCREENS[1]![0], SCREENS[1]![1], 0.02))}; at[2] = ${vec(onDesk(SCREENS[2]![0], SCREENS[2]![1], 0.02))};
  vec3 out_ = ${vec(onDesk(0, 0, 1).map((c, k) => c - onDesk(0, 0, 0)[k]!))};
  for (int i = 0; i < 3; i++) {
    vec3 to = at[i] - p;
    float far = dot(to, to), l = sqrt(far + 1e-5);
    sum += (i == 1 ? vec3(0.95, 0.66, 0.36) : i == 0 ? vec3(0.42, 0.62, 0.95) : vec3(0.40, 0.80, 0.62)) * max(dot(n, to) / l * 0.8 + 0.2, 0.0) * max(dot(out_, -to) / l, 0.0) * 0.021 / (far + 0.03);
  }
  // The city under one, by all its windows.
  return sum * uAwake + vec3(0.034, 0.030, 0.030) * (1.0 - 0.45 * n.y) * smoothstep(-1.1, 0.2, p.y);
}
`
/** A digit of seven bars, `p` from its middle, one tall. */
const DIGITS = /* glsl */ `
float bar(vec2 p, vec2 a, vec2 b, float w) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - w; }
float digit(vec2 p, int n) {
  int on = n == 0 ? 119 : n == 1 ? 36 : n == 2 ? 93 : n == 3 ? 109 : n == 4 ? 46 : n == 5 ? 107 : n == 6 ? 123 : n == 7 ? 37 : n == 8 ? 127 : 111;
  float d = 9.0;
  if ((on & 1) != 0) d = min(d, bar(p, vec2(-0.20, 0.45), vec2(0.20, 0.45), 0.055));
  if ((on & 2) != 0) d = min(d, bar(p, vec2(-0.25, 0.40), vec2(-0.25, 0.05), 0.055));
  if ((on & 4) != 0) d = min(d, bar(p, vec2(0.25, 0.40), vec2(0.25, 0.05), 0.055));
  if ((on & 8) != 0) d = min(d, bar(p, vec2(-0.20, 0.0), vec2(0.20, 0.0), 0.055));
  if ((on & 16) != 0) d = min(d, bar(p, vec2(-0.25, -0.05), vec2(-0.25, -0.40), 0.055));
  if ((on & 32) != 0) d = min(d, bar(p, vec2(0.25, -0.05), vec2(0.25, -0.40), 0.055));
  if ((on & 64) != 0) d = min(d, bar(p, vec2(-0.20, -0.45), vec2(0.20, -0.45), 0.055));
  return d;
}
/** A whole number of three figures, its middle at the origin. */
float figures(vec2 p, float value) {
  int v = int(max(value, 0.0) + 0.5), i = int(floor(p.x / 0.72 + 1.5));
  if (i < 0 || i > 2 || abs(p.y) > 0.6) return 9.0;
  int d = i == 0 ? (v / 100) % 10 : i == 1 ? (v / 10) % 10 : v % 10;
  if ((i == 0 && v < 100) || (i == 1 && v < 10)) return 9.0;
  return digit(vec2(p.x - (float(i) - 1.0) * 0.72, p.y), d);
}
`
/**
 * The horizon with its two tapes, the map that turns with the machine, and the engines; the figures of the radio; and a round clock.
 * `uGauge`: roll, pitch, heading, kilometres an hour. `uGauge2`: metres over the street, metres a second up, the rotor, what is asked of it.
 */
export const HELI_DIALS = /* glsl */ `
${DIGITS}
vec3 dial(vec2 at, vec3 tint, float px) {
  // How fast it goes up, from the left: its needle at nine is still air.
  float r = length(at), a = atan(at.y, -at.x), tick = abs(fract(a * 12.0 / 6.28318 + 0.5) - 0.5), turn = clamp(uGauge2.y / 9.0, -1.0, 1.0) * 2.4;
  vec3 c = vec3(0.004, 0.005, 0.006) + vec3(0.62, 0.66, 0.64) * 0.5 * step(0.74, r) * step(r, 0.92) * smoothstep(0.10, 0.05, tick);
  vec2 way = vec2(-cos(turn), sin(turn));
  float along = dot(at, way), off = abs(dot(at, vec2(way.y, -way.x)));
  c = mix(c, vec3(0.80, 0.78, 0.70) * 0.6, smoothstep(0.075, 0.04, off + 0.05 * max(along, 0.0)) * step(-0.16, along) * step(along, 0.80));
  return c * uAwake;
}
vec3 screen(vec2 at, vec3 tint, float px) {
  float e = max(fwidth(at.y), 1e-4) * 1.2, on = smoothstep(0.35, 0.75, uAwake + 0.2 * hash1(floor(at.y * 30.0)) - 0.2 * tint.r);
  vec3 c = vec3(0.0);
  if (tint.r > 1.2) {
    // A frequency in green, that nobody touches.
    float n = floor(at.x / 20.0 + 0.5);
    vec2 q = vec2(at.x - n * 20.0, at.y);
    float d = min(figures((q + vec2(1.45, 0.0)) / 1.25, 118.0 + n * 7.0), figures((q - vec2(1.75, 0.0)) / 1.25, 275.0 + n * 150.0));
    return (vec3(0.002, 0.006, 0.004) + vec3(0.18, 0.95, 0.42) * 0.9 * smoothstep(0.03, -0.03, d)) * uAwake;
  }
  if (tint.r < 0.25) {
    // --- The horizon: sky over ground, as the machine leans ------------------------------------------------------------------
    float cr = cos(uGauge.x), sr = sin(uGauge.x);
    vec2 q = mat2(cr, -sr, sr, cr) * (at - vec2(0.0, 0.10)), l = q + vec2(0.0, uGauge.y * 2.0);
    c = mix(vec3(0.115, 0.052, 0.016), vec3(0.020, 0.105, 0.30), smoothstep(-e, e, l.y)) * (0.85 + 0.15 * abs(l.y));
    c = mix(c, vec3(0.80), smoothstep(0.012 + e, 0.012, abs(l.y)));
    float rung = abs(fract(l.y / 0.175 + 0.5) - 0.5) * 0.175, odd = step(0.5, fract(floor(l.y / 0.175 + 0.5) * 0.5));
    c = mix(c, vec3(0.70), smoothstep(0.008 + e, 0.008, rung) * step(abs(l.x), 0.13 + 0.12 * (1.0 - odd)) * step(0.05, abs(l.y)) * step(abs(l.y), 0.62));
    // The machine itself, that stays.
    vec2 m = at - vec2(0.0, 0.10);
    float wing = min(bar(vec2(abs(m.x), m.y), vec2(0.20, 0.0), vec2(0.44, 0.0), 0.016), bar(vec2(abs(m.x), m.y), vec2(0.20, 0.0), vec2(0.20, -0.06), 0.016));
    c = mix(c, vec3(1.0, 0.62, 0.04), smoothstep(e, -e, min(wing, length(m) - 0.028)));
    // How it leans, on an arc over it all.
    float r = length(q), b = atan(q.x, q.y), mark = abs(fract(b / 0.2618 + 0.5) - 0.5) * 0.2618 * r;
    c = mix(c, vec3(0.75), smoothstep(0.010 + e, 0.010, mark) * step(0.72, r) * step(r, 0.80) * step(abs(b), 0.92));
    // Kilometres an hour to the left, metres over the street to the right: a tape behind and a figure before it.
    for (int i = 0; i < 2; i++) {
      float s = i == 0 ? -1.0 : 1.0, v = i == 0 ? uGauge.w : uGauge2.x, x = at.x * s - 0.74;
      if (x < 0.0) continue;
      c *= 0.30;
      float run = v + (at.y - 0.10) * 32.0, step_ = abs(fract(run / 5.0 + 0.5) - 0.5) * 5.0 / 32.0, ten = step(0.5, fract(floor(run / 5.0 + 0.5) * 0.5));
      c += vec3(0.55) * smoothstep(0.007 + e, 0.007, step_) * step(x, 0.10 - 0.05 * ten) * step(0.0, run);
      vec2 w = vec2(at.x - s * 0.985, at.y - 0.10);
      if (abs(w.y) < 0.115) { c = mix(vec3(0.004), vec3(0.45), smoothstep(0.100 - e, 0.100, abs(w.y))); c += vec3(0.75, 1.0, 0.80) * smoothstep(0.05, -0.05, figures(w / 0.125, v)); }
    }
    // Along the foot, which way it looks: the rose, from above.
    if (at.y < -0.66) {
      c = vec3(0.006, 0.007, 0.009);
      float w = at.x * 0.55 + uGauge.z, ten = abs(fract(w / 0.17453 + 0.5) - 0.5) * 0.17453 / 0.55;
      c += vec3(0.6) * smoothstep(0.008 + e, 0.008, ten) * step(at.y, -0.72) * step(-0.84, at.y);
      float four = abs(fract(w / 1.5708 + 0.5) - 0.5) * 1.5708 / 0.55;
      c = mix(c, vec3(1.0, 0.62, 0.04), smoothstep(0.030 + e, 0.030, four) * step(at.y, -0.70) * step(-0.92, at.y));
      c = mix(c, vec3(0.9), smoothstep(e, -e, abs(at.x) + (at.y + 0.68) * 0.7 - 0.03) * step(at.y, -0.66) * step(-0.73, at.y));
    }
  } else if (tint.r < 0.75) {
    // --- The map: the streets as they are lit tonight, with the machine in the middle and the front of it up ------------------------
    vec2 q = (at + vec2(0.0, 0.35)) * 430.0, w = uHere.xy + uHere.zw * q.y + vec2(-uHere.w, uHere.z) * q.x;
    vec4 m = texture2D(uLight, (w - uMapMin) / 3072.0);
    float street = smoothstep(0.16, 0.62, max(m.r, m.g));
    c = mix(vec3(0.004, 0.012, 0.020), vec3(1.0, 0.60, 0.20) * 0.75, street * street);
    // The rings, a hundred and fifty metres apart, and the nose drawn out before it.
    float r = length(q), ring = abs(fract(r / 150.0 + 0.5) - 0.5) * 150.0 / 430.0;
    c = mix(c, vec3(0.10, 0.62, 0.52), 0.40 * smoothstep(0.006 + e, 0.006, ring) * step(40.0, r));
    vec2 p = at + vec2(0.0, 0.35);
    c = mix(c, vec3(0.16, 0.85, 0.70), 0.55 * smoothstep(0.005 + e, 0.005, abs(p.x)) * step(0.10, p.y));
    float body = min(min(bar(p, vec2(0.0, 0.05), vec2(0.0, -0.10), 0.020), bar(p, vec2(-0.035, -0.10), vec2(0.035, -0.10), 0.010)), min(bar(p, vec2(-0.09, -0.07), vec2(0.09, 0.09), 0.009), bar(p, vec2(0.09, -0.07), vec2(-0.09, 0.09), 0.009)));
    c = mix(c, vec3(0.92, 0.97, 1.0), smoothstep(e, -e, body));
  } else {
    // --- The engines: two arcs, open at the foot, where the figure is, and the bars of what each has left ------------------------------------------------------------------------
    c = vec3(0.004, 0.006, 0.009);
    for (int i = 0; i < 2; i++) {
      float value = i == 0 ? 0.24 + 0.46 * abs(uGauge2.w) + 0.16 * uGauge2.z : uGauge2.z * 0.70;
      vec2 q = at - vec2(i == 0 ? -0.66 : 0.66, 0.36);
      float r = length(q), a = fract(atan(-q.x, -q.y) / 6.28318), along = (a - 0.12) / 0.76, in_ = step(0.0, along) * step(along, 1.0);
      float rim = smoothstep(0.035 + e, 0.035, abs(r - 0.42)) * in_;
      vec3 tone = along > 0.90 ? vec3(0.95, 0.06, 0.03) : along > 0.78 ? vec3(0.95, 0.60, 0.06) : vec3(0.10, 0.80, 0.34);
      c += tone * rim * mix(0.13, 0.85, step(along, value));
      float t = (value * 0.76 + 0.12) * 6.28318;
      vec2 way = vec2(-sin(t), -cos(t));
      c = mix(c, vec3(0.92), smoothstep(e, -e, bar(q, way * 0.10, way * 0.44, 0.012)));
      c += vec3(0.80, 0.92, 0.86) * smoothstep(0.05, -0.05, figures((q + vec2(0.0, 0.27)) / 0.15, value * (i == 0 ? 116.0 : 142.86)));
    }
    for (int i = 0; i < 6; i++) {
      vec2 q = at - vec2(-1.02 + float(i) * 0.41, -0.86);
      float full = i < 2 ? 0.78 : 0.42 + 0.16 * hash1(float(i) * 3.1) + 0.03 * sin(uTime * uLively * (0.6 + 0.2 * float(i)) + float(i)), high = 0.62;
      float in_ = step(abs(q.x), 0.075) * step(0.0, q.y) * step(q.y, high);
      c += in_ * mix(vec3(0.030, 0.036, 0.042), i < 2 ? vec3(0.10, 0.46, 0.85) : vec3(0.10, 0.74, 0.34), step(q.y, full * high * uGauge2.z)) * (0.55 + 0.45 * step(0.25, fract(q.y * 18.0)));
    }
  }
  // The glass over it: a little brighter in the middle, and its edges round.
  return c * on * (0.92 + 0.08 * at.y);
}
`

const GLASS_VERTEX = /* glsl */ `
attribute vec4 aNormal;
attribute vec2 aAt;
varying vec3 vP;
varying vec3 vC;
varying vec3 vN;
varying vec2 vAt;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vC = position;
  vP = w.xyz;
  vN = mat3(modelMatrix) * aNormal.xyz;
  vAt = aAt;
  gl_Position = projectionMatrix * viewMatrix * w;
  ${APART}
}
`
const GLASS_FRAGMENT = /* glsl */ `
${COMMON}
uniform vec3 uEyeIn;
uniform vec4 uThrough; // the pane one goes in and out by: how much of it is not there
uniform float uAwake;
uniform float uLively;
uniform float uWind; // how fast the air comes at it, 0 to 1
varying vec3 vP;
varying vec3 vC;
varying vec3 vN;
varying vec2 vAt;
void main() {
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition), D = normalize(vC - uEyeIn);
  if (dot(N, V) > 0.0) N = -N;
  bool within = abs(uEyeIn.z) < 0.80 && abs(uEyeIn.x) < 2.3 && uEyeIn.y > -1.0 && uEyeIn.y < 1.0;
  float edge = pow(1.0 - max(dot(-V, N), 0.0), 5.0), px = max(length(dFdx(vAt)), length(dFdy(vAt)));
  vec3 R = reflect(V, N), c;
  float a = 0.0;
  if (within) {
    // From inside a pane gives back little: the desk, low in the windshield, and the lamp behind one.
    float low = smoothstep(0.62, 0.02, vC.y) * smoothstep(1.15, 1.6, vC.x);
    c = (vec3(0.30, 0.42, 0.55) * 0.012 * low + vec3(0.55, 0.42, 0.28) * 0.0035) * uAwake * (0.6 + 0.8 * noise(vC.zy * 3.0 + 4.0)) + vec3(0.030, 0.036, 0.050) * edge * 0.6;
    a = 0.05 + 0.10 * edge;
  } else {
    // From outside it is dark glass with the night on it, and behind it what the cabin has lit.
    vec3 town = streetLight(vP.xz + R.xz * 16.0).rgb * 0.30 + vec3(0.026, 0.028, 0.036), sky = mix(${dusky(0.07, 0.082, 0.125)}, ${dusky(0.03, 0.05, 0.105)}, clamp(R.y, 0.0, 1.0));
    c = mix(town, sky, smoothstep(0.05, 0.35, R.y)) * (0.10 + 0.90 * edge);
    a = 0.30 + 0.45 * edge;
  }
  // Flakes that touch it, melt and run: each square of it has one now and then, that is a star first, then a drop.
  float wet = uSnow * smoothstep(0.9, 1.3, vC.x) + uSnow * 0.35;
  if (wet > 0.0 && px < 0.012) {
    vec2 g = vAt / 0.082;
    for (int k = 0; k < 2; k++) {
      vec2 q = g * (k == 0 ? 1.0 : 1.73) + float(k) * 17.3, id = floor(q);
      float one = hash2(id + 3.1), t = uTime * uLively * (0.035 + 0.03 * one) + one * 19.0, turn = floor(t), life = fract(t), here = hash2(id + turn * 7.7 + 1.0);
      if (here > (0.13 + 0.06 * uWind) * wet) continue;
      vec2 at = vec2(hash2(id + turn * 3.1), hash2(id + turn * 5.3 + 9.0)) * 0.5 + 0.25, d = (q - id - at) * 0.082 / (k == 0 ? 1.0 : 1.73);
      float flake = smoothstep(0.0, 0.04, life) * smoothstep(0.34, 0.16, life), drop_ = smoothstep(0.18, 0.34, life) * smoothstep(1.0, 0.80, life), size = (0.0028 + 0.0036 * hash2(id + turn)) * (k == 0 ? 1.0 : 0.62);
      // The air of the rotor and of going draws it up the pane.
      d.x += drop_ * uWind * 0.012 * life;
      float r = length(d), six = 0.72 + 0.28 * cos(atan(d.y, d.x) * 6.0 + one * 6.0), blur = px * 1.2;
      float star = smoothstep(size * six + blur, size * six * 0.45, r) * flake, bead = smoothstep(size * 0.75 + blur, size * 0.60, r) * drop_;
      vec3 lit = uSkyLight * 1.3 + streetLight(vP.xz).rgb * 0.18 + vec3(0.050, 0.060, 0.080) + vec3(0.10, 0.09, 0.07) * uAwake;
      c = mix(c, lit * (0.85 + 0.3 * six), star * 0.62); a = mix(a, 0.62, star);
      // In a drop the city is upside down: bright below and dark above.
      float ball = clamp(d.y / size, -1.0, 1.0);
      c = mix(c, mix(vec3(0.42, 0.27, 0.12), vec3(0.030, 0.045, 0.085), smoothstep(-0.6, 0.35, ball)) * 0.9 + lit * 0.8 * smoothstep(0.35, 0.0, length(d / size - vec2(-0.25, 0.30))), bead * 0.55); a = mix(a, 0.50, bead);
    }
  }
  float gone = vC.z > 0.0 && vC.x > 0.1 && vC.x < 1.2 && vC.y < 0.85 ? uThrough.x : 0.0;
  a *= 1.0 - gone;
  gl_FragColor = vec4(air(c, vP) * (1.0 - gone), a);
${OUTPUT}
  gl_FragColor.rgb = max(gl_FragColor.rgb, 0.0);
}
`
export interface GlassUniforms { uEyeIn: { value: THREE.Vector3 }; uThrough: { value: THREE.Vector4 }; uAwake: { value: number }; uLively: { value: number }; uWind: { value: number } }
export const glassMaterial = (shared: Shared, own: GlassUniforms): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { ...shared, ...own } as unknown as Record<string, THREE.IUniform>, vertexShader: GLASS_VERTEX, fragmentShader: GLASS_FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })

/** The blades when they go too fast for the eye: each is as wide as what it goes through while the picture is taken. `uSpin`: where the first is, how fast, 0 to 1. */
export function rotorDisc(shared: Shared, uSpin: { value: THREE.Vector2 }, reach: number, blades: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const disc = new THREE.RingGeometry(0.45, reach, 72, 10)
  disc.rotateX(-Math.PI / 2)
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uSpin } as unknown as Record<string, THREE.IUniform>, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
varying vec3 vC;
varying vec3 vP;
void main() {
  vC = position;
  // They bend up with what they carry.
  vec3 p = position + vec3(0.0, 0.0052 * dot(position.xz, position.xz), 0.0);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
  ${APART}
}
`,
    fragmentShader: /* glsl */ `
${COMMON}
uniform vec2 uSpin;
varying vec3 vC;
varying vec3 vP;
void main() {
  float r = length(vC.xz), a = atan(vC.z, vC.x) - uSpin.x, share = 6.28318 / ${f(blades)}, at = mod(a, share);
  // The chord of a blade, and what it sweeps behind it.
  float chord = 0.29 / r, sweep = mix(0.02, 0.55, uSpin.y) * share, head = smoothstep(0.0, 0.03 + 0.10 * uSpin.y, at), tail = 1.0 - smoothstep(chord, chord + sweep, at);
  float solid = min(1.0, chord / (chord + sweep * 0.55)), body = head * tail * solid * smoothstep(${f(reach)}, ${f(reach - 0.06)}, r);
  float tip = smoothstep(${f(reach - 0.42)}, ${f(reach - 0.38)}, r) * smoothstep(${f(reach - 0.12)}, ${f(reach - 0.16)}, r);
  vec3 below = vP.y > cameraPosition.y ? streetLight(vP.xz).rgb * 0.05 + vec3(0.020, 0.021, 0.025) : uSkyLight * 0.10 + vec3(0.012, 0.013, 0.016);
  vec3 c = mix(below, vec3(0.30, 0.20, 0.03), tip * 0.8);
  float alpha = body * 0.80;
  gl_FragColor = vec4(air(c, vP), 1.0);
${OUTPUT}
  gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha);
}
`,
  })
  const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(disc, material)
  mesh.frustumCulled = false
  return mesh
}

/** What of the city's snow this rewrites: whether it is still written as it was is for its test. */
export const BEGINS = 'void main() {', MISTS = 'vLit = vec3('
/** The city's own snow, with none of it in the cabin. `uInside`: from the city to the machine. */
export function snowOutside(snow: THREE.ShaderMaterial, uInside: { value: THREE.Matrix4 }): THREE.ShaderMaterial {
  const round = snow.clone()
  round.uniforms = { ...snow.uniforms, uInside }
  round.vertexShader = snow.vertexShader.replace(BEGINS, `uniform mat4 uInside;\n${BEGINS}`).replace(MISTS, `vec3 c = (uInside * vec4(p, 1.0)).xyz;\n  if (c.x > -2.0 && c.x < 2.45 && abs(c.z) < 0.90 && c.y > -1.1 && c.y < 1.1) vAlpha = 0.0;\n  ${MISTS}`)
  return round
}
