/**
 * Every spark of the new year in one call: where each one is at a second of the show is worked out by the card, from where
 * it was let go, how the air stops it and how it falls. Nothing is told to it but the time.
 */
import { FLASH, SMOKE } from './fireworksShow'

/** `position`: which side of the streak, how far down its tail (0 to 1), and which of its round ends (-1 ahead, 1 behind). */
export const SPARK_VERTEX = /* glsl */ `
uniform float uNow;
uniform float uHeight;
uniform vec3 uGleam;
uniform float uShown;
attribute vec4 aBorn;
attribute vec4 aWay;
attribute vec4 aLook;
attribute vec4 aHow;
attribute vec4 aThen;
varying vec3 vColor;
varying vec4 vAt;
float chance(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 path(float age) {
  float a = max(age, 0.0), late = max(a - aThen.x, 0.0);
  vec3 p = aBorn.xyz + aWay.xyz * (1.0 - exp(-aHow.x * a));
  p.y -= aHow.y * (late - (1.0 - exp(-1.3 * late)) / 1.3) + 0.9 * a;
  return p;
}
void main() {
  float age = uNow - aBorn.w, t = age / aWay.w;
  vColor = vec3(0.0);
  vAt = vec4(0.0);
  gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  if (age <= 0.0 || t >= 1.0) return;
  mat4 eye = projectionMatrix * viewMatrix;
  float late = max(age - aThen.x, 0.0), soft = step(0.5, aThen.z), smoke = step(${((FLASH + SMOKE) / 2).toFixed(1)}, aThen.z);
  // The longer it has been falling, the longer the line it draws.
  float tail = aHow.z * (1.0 + 2.6 * smoothstep(0.0, 1.1, late) * step(0.001, aHow.y));
  vec4 head = eye * vec4(path(age), 1.0), end = eye * vec4(path(age - tail), 1.0);
  if (head.w < 1.0 || end.w < 1.0) return;
  float back = age - tail * position.y, aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec4 here = eye * vec4(path(back), 1.0), before = eye * vec4(path(back - 0.04), 1.0);
  vec2 run = (here.xy / here.w - before.xy / before.w) * vec2(aspect, 1.0), whole = (head.xy / head.w - end.xy / end.w) * vec2(aspect, 1.0);
  float pace = length(run);
  vec2 along = pace > 1e-6 ? run / pace : vec2(0.0, 1.0), aside = vec2(-along.y, along.x);
  // In pixels. A spark thinner than the screen can hold is drawn as wide as that, and dimmer.
  float wanted = aLook.w * mix(1.0, 0.3 + 0.7 * (1.0 - exp(-4.0 * age)) + smoke * 0.16 * age, soft) * projectionMatrix[1][1] * 0.5 * uHeight / head.w;
  float size = max(wanted, 2.5 * uHeight / 900.0), share = min(1.0, wanted / size);
  float streak = smoothstep(0.8, 4.0, length(whole) * 0.5 * uHeight / size);
  float half_ = size * mix(1.0, 0.34, position.y * streak);
  gl_Position = here;
  gl_Position.xy += (aside * position.x - along * position.z) * half_ * 2.0 / uHeight * vec2(1.0 / aspect, 1.0) * here.w;
  // Each glitters on its own: the sky never goes on and off with them.
  float seed = aHow.w, beat = chance(floor(age * 15.0 + seed * 15.0) + seed * 713.0), worn = smoothstep(0.35, 0.95, t);
  float glitter = mix(1.0, 0.28 + 2.1 * beat * beat, aThen.y * (0.45 + 0.55 * worn));
  float burns = (1.0 - smoothstep(0.5, 1.0, t)) * (1.0 + 2.2 * aThen.w * exp(-age * 7.0)) * glitter;
  // White when it is born, an ember when it dies.
  float young = aThen.w * exp(-age * 3.5);
  vec3 star = mix(aLook.rgb, vec3(max(aLook.r, max(aLook.g, aLook.b))), 0.75 * young) * mix(vec3(1.0), vec3(1.0, 0.55, 0.28), worn * 0.8);
  vec3 cloud = aLook.rgb * (0.16 + 1.25 * uGleam) * smoothstep(0.0, 0.14, t) * (1.0 - t) * (1.0 - t);
  vec3 flash = aLook.rgb * exp(-t * 4.2) * (1.0 - t);
  vColor = mix(star * burns * mix(1.0, pow(1.0 - position.y, 1.5), streak) * mix(share, share * share, 0.35), mix(flash, cloud, smoke), soft) * uShown;
  // Smoke is torn each its own way; of a spark, how white its middle is.
  vAt = vec4(position.x, position.z, soft + smoke, mix(0.07 + 0.55 * young + 0.16 * aThen.y * beat, seed, soft));
}
`
export const SPARK_FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
varying vec3 vColor;
varying vec4 vAt;
void main() {
  float rr = dot(vAt.xy, vAt.xy);
  if (rr >= 1.0) discard;
  float r = sqrt(rr), halo = (1.0 - r) * (1.0 - r) * (1.0 - r);
  vec3 color;
  if (vAt.z < 0.5) {
    float core = exp(-rr * 19.0);
    color = vColor * (halo * 0.42 + core * 1.2) + core * core * vAt.w * max(vColor.r, max(vColor.g, vColor.b));
  } else {
    float torn = texture2D(uNoise, (vAt.xy * 2.1 + vAt.w * 31.0) / 32.0).r;
    color = vColor * (vAt.z < 1.5 ? halo : (1.0 - rr) * (1.0 - rr) * smoothstep(0.05, 1.05, torn + 0.35 * (1.0 - r)));
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`
