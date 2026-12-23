/** How everything that passes overhead is drawn. The clouds they all hide behind are the sky's own (`deck` in glsl.ts). */
import { COMMON, OUTPUT, SKY_DECK } from './glsl'

/** Drawn this far away: nearer than the sierras' ring, so that they hide it, and past every house. */
export const RIM = 3650
/** Seconds a spark lives. */
export const LIFE = 2.6

/** Low stars shine through more air: dimmer, and never at rest. `aStar`: its light, and a number of its own. */
export const STAR_VERTEX = /* glsl */ `
${COMMON}
${SKY_DECK}
attribute vec4 aStar;
uniform float uHeight;
uniform float uTwinkle;
uniform vec3 uMoon;
varying vec3 vStar;
void main() {
  vec3 d = position;
  float low = 1.0 - smoothstep(0.04, 0.5, d.y), beat = uTime * (2.0 + 3.0 * aStar.w) + aStar.w * 90.0;
  float shiver = 1.0 + uTwinkle * (0.12 + 0.3 * low) * (sin(beat) + 0.6 * sin(beat * 2.7 + 1.0));
  float open = 1.0 - smoothstep(0.1, 0.62, deck(d));
  vStar = aStar.rgb * shiver * open * (1.0 - 0.4 * low) * smoothstep(0.012, 0.05, d.y) * smoothstep(0.03, 0.2, distance(d, uMoon));
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * ${RIM.toFixed(1)}, 1.0);
  float bright = max(aStar.r, aStar.b);
  gl_PointSize = (2.3 + 2.2 * bright) * uHeight / 900.0;
  if (bright * open < 0.01) gl_Position.z = 2.0 * gl_Position.w;
}
`
export const STAR_FRAGMENT = /* glsl */ `
varying vec3 vStar;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vStar * exp(-r * r * 4.5) * smoothstep(1.0, 0.7, r), 1.0);
  #include <colorspace_fragment>
}
`

/**
 * Reindeer, sleigh and airliner. `aSkin` is the square root of a colour and of how much it burns; `aRig`, the unit it
 * hangs from, the limb and its place in the stride. Every unit has its own place in the air, and a limb turns about its
 * joint before that: a gallop is the fore legs one after the other, then the hind ones, all four gathered under the
 * belly, and the back rocking with them.
 */
export const FLYER_VERTEX = /* glsl */ `
${COMMON}
${SKY_DECK}
attribute vec3 aFacing;
attribute vec4 aSkin;
attribute vec4 aRig;
uniform mat4 uUnits[UNITS];
uniform float uStride;
uniform float uWave;
uniform float uShown;
varying vec3 vP;
varying vec3 vN;
varying vec4 vSkin;
varying float vShown;
void turn(inout vec2 p, inout vec2 n, vec2 at, float a) {
  float c = cos(a), s = sin(a);
  mat2 m = mat2(c, s, -s, c);
  p = at + m * (p - at);
  n = m * n;
}
void main() {
  vec3 p = position, n = aFacing;
  if (aRig.z > 0.5) {
    float beat = uStride + aRig.z / 255.0;
    if (aRig.y > 0.5) {
      bool fore = aRig.y < 2.5;
      float side = mod(aRig.y, 2.0), t = (beat + (fore ? 0.0 : 0.56) + side * (fore ? 0.11 : 0.09)) * 6.2832;
      float swing = sin(t), fold = max(0.0, cos(t + 0.5));
      vec2 hip = fore ? vec2(0.37, 1.04) : vec2(-0.45, 1.06), knee = fore ? vec2(0.39, 0.56) : vec2(-0.55, 0.54);
      float under = 1.0 - smoothstep(knee.y - 0.05, knee.y + 0.05, p.y);
      turn(p.zy, n.zy, knee, under * (fore ? -1.75 : 1.0) * fold - under * 0.12);
      turn(p.zy, n.zy, hip, (fore ? 0.18 : -0.16) + swing * (fore ? 0.82 : 0.78));
    }
    turn(p.zy, n.zy, vec2(0.0, 1.0), 0.085 * sin(beat * 6.2832 + 0.9));
    p.y += 0.07 * sin(beat * 6.2832 - 0.6);
  } else if (aRig.y > 4.5) {
    turn(p.xy, n.xy, vec2(-0.27, 1.55), uWave);
  }
  mat4 unit = uUnits[int(aRig.x + 0.5)];
  vP = (unit * vec4(p, 1.0)).xyz;
  vN = mat3(unit) * n;
  vSkin = aSkin * aSkin;
  vShown = uShown;
  #ifdef CLOUDED
  vShown *= 1.0 - 0.94 * smoothstep(0.45, 0.95, deck(normalize(vP - cameraPosition)));
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`
/** The night above, the moon on one side, Murcia lit underneath, and the sleigh's lanterns (`uHearth`: where, and how far they reach). */
export const FLYER_FRAGMENT = /* glsl */ `
${COMMON}
uniform vec3 uMoon;
uniform vec4 uHearth;
varying vec3 vP;
varying vec3 vN;
varying vec4 vSkin;
varying float vShown;
void main() {
  vec3 V = normalize(cameraPosition - vP), N = normalize(vN);
  if (dot(N, V) < 0.0) N = -N;
  float moon = dot(N, uMoon), edge = 1.0 - dot(N, V);
  vec3 light = uSkyLight * (1.15 + 0.55 * N.y) + vec3(0.62, 0.70, 0.86) * max(moon, 0.0) + vec3(0.46, 0.27, 0.13) * (0.42 - 0.5 * N.y);
  vec3 to = uHearth.xyz - vP;
  float far = length(to);
  light += vec3(1.55, 0.86, 0.34) * (0.35 + 0.65 * max(dot(N, to / max(far, 0.01)), 0.0)) * uHearth.w * uHearth.w / (uHearth.w * uHearth.w + far * far * 3.0) * step(0.001, uHearth.w);
  vec3 color = vSkin.rgb * (light + vSkin.a * vec3(2.6, 2.5, 2.4));
  color += vec3(0.30, 0.36, 0.50) * edge * edge * edge * (0.35 + 0.65 * smoothstep(-0.4, 0.7, moon));
  gl_FragColor = vec4(air(color, vP), vShown);
${OUTPUT}
}
`

/**
 * Lamps that go with them, and the sparks they leave: added over the picture, like the street's bulbs. `aSpot` is where
 * one is or was let go, and when; `aGlow`, its light and metres across; `aDrift`, where a spark goes: a lamp goes nowhere.
 * A spark as wide as two metres is only a haze of light, with nothing burning in it.
 */
export const GLOW_VERTEX = /* glsl */ `
${COMMON}
${SKY_DECK}
attribute vec4 aSpot;
attribute vec4 aGlow;
attribute vec3 aDrift;
uniform float uNow;
uniform float uHeight;
uniform float uShown;
varying vec3 vColor;
varying float vHeart;
void main() {
  float age = max(uNow - aSpot.w, 0.0), t = age / ${LIFE.toFixed(1)}, spark = step(0.0001, dot(aDrift, aDrift));
  vec3 p = aSpot.xyz + aDrift * age * (1.0 - 0.28 * t) - vec3(0.0, 0.55 * age * age, 0.0) * spark;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float wanted = aGlow.w * projectionMatrix[1][1] * 0.5 * uHeight / max(-mv.z, 0.6);
  float size = clamp(wanted, 2.4 * uHeight / 900.0, 240.0), share = min(1.0, wanted / size);
  float ember = (1.0 - t) * (1.0 - t) * (0.62 + 0.38 * sin(age * 13.0 + aDrift.x * 40.0));
  vColor = aGlow.rgb * mix(share, share * share, 0.4) * uShown * mix(1.0, ember, spark);
  #ifdef CLOUDED
  vColor *= 1.0 - 0.8 * smoothstep(0.4, 0.95, deck(normalize(p - cameraPosition)));
  #endif
  vHeart = 1.0 - spark * step(2.0, aGlow.w);
  gl_PointSize = size;
  if (t >= 1.0) gl_Position.z = 2.0 * gl_Position.w;
}
`
export const GLOW_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vHeart;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r >= 1.0) discard;
  float core = exp(-r * r * 46.0) * 1.5 * vHeart, halo = (1.0 - r) * (1.0 - r) * (1.0 - r);
  gl_FragColor = vec4(vColor * (core + halo * 0.24) + vec3(core * (0.12 * vColor.r + 0.3 * vColor.g)), 1.0);
  #include <colorspace_fragment>
}
`

/** The sierras are hardly told from the haze, so what goes down behind them fades into it before they cut it. */
export const BOLT_VERTEX = /* glsl */ `
attribute vec2 aEdge;
varying vec2 vEdge;
void main() {
  vEdge = aEdge * vec2(1.0, smoothstep(0.012, 0.07, position.y / ${RIM.toFixed(1)}));
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0);
}
`
export const BOLT_FRAGMENT = /* glsl */ `
uniform float uPower;
varying vec2 vEdge;
void main() {
  float r = abs(vEdge.x);
  gl_FragColor = vec4((vec3(0.95, 0.96, 1.0) * exp(-r * r * 70.0) * 1.5 + vec3(0.34, 0.40, 0.95) * (1.0 - r) * (1.0 - r) * 0.22) * vEdge.y * uPower, 1.0);
  #include <colorspace_fragment>
}
`
