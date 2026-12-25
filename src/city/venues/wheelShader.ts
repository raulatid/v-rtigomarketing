/**
 * How the wheel takes the light for whoever is on it. What there is: its own leds, that pass by the windows and change colour from
 * the hub outwards; the night of the city, blue from above and amber from below; and the lamp of each cabin. No shadow maps: a
 * circle, a spoke and a box can be written down. All in the wheel's own metres, from its hub (`wheelPlan.ts`).
 */
import type * as THREE from 'three'
import { COMMON, OUTPUT } from '../glsl'
import { dusky } from '../nightSky'
import { HEM, HITHER, LEFT, LOWERED, OF, SEAM } from './wheelCabin'
import { CABIN, DECK, DRAWN, FRAME, LED, LIT, PLATFORM, RIM, SIZE, SPOKE, TURN, WAVE, WHEEL } from './wheelPlan'

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)

const PLACES = /* glsl */ `
const float RADIUS = ${f(WHEEL.radius)}, HUB = ${f(WHEEL.hub)}, TURN = ${f(TURN)};
// A cabin in the metres it is drawn with, and how much larger it stands.
const float HALF = ${f(DRAWN.half)}, DEEP = ${f(DRAWN.deep)}, CEILING = ${f(DRAWN.ceiling)}, LINTEL = ${f(DRAWN.lintel)}, SILL = ${f(DRAWN.sill)}, FLOOR = ${f(DRAWN.floor)}, SIZE = ${f(SIZE)};
uniform float uAngle; // how far round it has gone
uniform float uLively; // none for whoever asked for less motion
`
/** The colours of its leds: the same ones, and with the same waves, that it is seen with from afar (spokes() in wheel.ts). */
const LEDS = /* glsl */ `
const vec3 COLD = vec3(0.60, 0.78, 1.10), VIOLET = vec3(0.16, 0.05, 1.0), WARM = vec3(1.35, 1.12, 0.80), LEGS = vec3(0.50, 0.64, 0.95);
vec3 armAt(float r, float spoke) {
  float k = clamp((r - ${f(LIT.from)}) / ${f(LIT.to - LIT.from)}, 0.0, 1.0);
  return mix(COLD, VIOLET, smoothstep(0.359, 0.641, 0.5 + 0.5 * sin(uTime * 1.6 * uLively - k * ${f(WAVE)} + spoke * TURN * 3.0)));
}
`
const SHINE = /* glsl */ `
/** What the leds of the wheel give a face there: the two rims whole, and the spoke it is nearest to on either side. */
vec3 ledsAt(vec3 p, vec3 n, float soft) {
  float r = length(p.xy);
  vec2 u = p.xy / max(r, 0.01), v = vec2(-u.y, u.x);
  vec3 sum = vec3(0.0);
  float a = (atan(u.y, u.x) - uAngle) / TURN - 0.5, i = floor(a + 0.5), off = (a - i) * TURN * r, between = 1.0 - smoothstep(0.25, 0.5, abs(a - i)), along = clamp((r - ${f(SPOKE.from)}) / ${f(WHEEL.radius - SPOKE.from)}, 0.0, 1.0);
  vec3 arm = armAt(r, i);
  for (float s = -1.0; s < 1.5; s += 2.0) {
    vec3 to = vec3(u * (RADIUS - r), ${f(RIM.aside + 0.1)} * s - p.z);
    float d = length(to) + 0.03;
    sum += COLD * max(dot(n, to) / d + soft, 0.0) / ((1.0 + soft) * (d + 0.22));
    if (r < RADIUS + 0.4) {
      to = vec3(-v * off, s * mix(${f(SPOKE.wide)}, ${f(RIM.aside)}, along) - p.z);
      d = length(to) + 0.03;
      sum += arm * (0.45 + 0.55 * between) * max(dot(n, to) / d + soft, 0.0) / ((1.0 + soft) * (d + 0.22)) * smoothstep(RADIUS + 0.4, RADIUS - 0.4, r);
    }
  }
  return sum;
}
/** The night a ray goes out to: the snow and the lamps under it, blue above. */
vec3 night(vec3 d) { return mix(${dusky(0.115, 0.086, 0.076)}, ${dusky(0.046, 0.067, 0.12)}, smoothstep(-0.06, 0.30, d.y)) + vec3(0.115, 0.066, 0.028) * smoothstep(0.02, -0.30, d.y); }
/** And the leds it meets on its way: where it goes through the two sides of the wheel. Near, one tells each from the next. */
vec3 ledsAlong(vec3 p, vec3 d) {
  vec3 sum = vec3(0.0);
  for (float s = -1.0; s < 1.5; s += 2.0) {
    float t = (${f(RIM.aside + 0.08)} * s - p.z) / (abs(d.z) < 0.001 ? 0.001 : d.z);
    if (t < 0.02 || t > 45.0) continue;
    vec2 q = p.xy + d.xy * t;
    float r = length(q), wide = 0.036 + 0.005 * t, ring = (r - RADIUS) / wide;
    // Most rays meet none of them, and that is known before any angle is worked out.
    if (ring > 2.5 || r < ${f(LIT.from)}) continue;
    float dim = 0.036 / wide * smoothstep(45.0, 12.0, t), apart = smoothstep(0.13, 0.055, wide), turned = atan(q.y, q.x) - uAngle;
    if (ring > -2.5) { float bead = fract(turned * RADIUS / ${f(LED)}) - 0.5; sum += COLD * exp(-ring * ring) * dim * mix(0.45, exp(-bead * bead * ${f(LED * LED)} / (wide * wide)), apart); }
    float a = turned / TURN - 0.5, i = floor(a + 0.5), off = (a - i) * TURN * r / wide;
    if (r < RADIUS && abs(off) < 2.5) { float bead = fract((r - ${f(LIT.from)}) / ${f(LED)}) - 0.5; sum += armAt(r, i) * exp(-off * off) * dim * mix(0.45, exp(-bead * bead * ${f(LED * LED)} / (wide * wide)), apart); }
  }
  return sum;
}
const vec3 LAMP = vec3(1.0, 0.74, 0.47), GOLD = vec3(1.0, 0.55, 0.23);
/** The band of light under the ceiling of a cabin, on a face inside it: one line to each side. */
float coveAt(vec3 p, vec3 n) {
  float sum = 0.0;
  for (float s = -1.0; s < 1.5; s += 2.0) {
    vec3 to = vec3(s * (HALF - 0.06), -0.451, clamp(p.z, -0.66, 0.66)) - p;
    float d = length(to) + 0.02;
    sum += max(dot(n, to) / d, 0.0) / (d + 0.10);
    to = vec3(clamp(p.x, -0.70, 0.70), -0.451, s * (DEEP - 0.06)) - p;
    d = length(to) + 0.02;
    sum += max(dot(n, to) / d, 0.0) / (d + 0.10);
  }
  return sum;
}
/** And how it washes what it runs along, too near it for a cosine to tell: the ceiling, the lining it is let into, and the posts under it. */
float washAt(vec3 p, vec3 n) {
  vec2 off = max(vec2(HALF, DEEP) - ${f(FRAME)} - abs(p.xz), 0.0);
  float under = max(-0.451 - p.y, 0.0);
  if (n.y < -0.6) return dot(exp(-off * 11.0), vec2(1.10)) + dot(exp(-off * 3.4), vec2(0.10));
  return (0.75 * exp(-abs(p.y + 0.451) * 34.0) + 0.42 * exp(-under * 4.5) + 0.10 * exp(-under * 1.2)) * exp(-min(off.x, off.y) * 9.0);
}
`

/** `HUNG`: a cabin, on its pin. Otherwise, the iron: what turns, and what stands. */
export const WHEEL_VERTEX = /* glsl */ `
${PLACES}
uniform float uTime;
attribute vec4 aNormal;
attribute vec2 aAt;
attribute vec4 aTint;
attribute vec4 aKind; // what it is of comes second, and what it moves with third
varying vec3 vP; // from the hub
varying vec3 vL; // from its pin, in the metres it is drawn with
varying vec3 vN;
varying vec2 vAt;
varying vec4 vTint;
flat varying float vOf;
flat varying vec3 vSlot;
#ifdef HUNG
attribute vec3 aSlot; // how many cabins on from the rider's, how its lamp burns, its lot
uniform float uMine; // the turn of the rider's
uniform vec4 uHang; // how it leans along the avenue and along the axle, how open its door is
#endif
void main() {
  vec3 p = position, n = aNormal.xyz;
  vL = p;
  vAt = aAt;
  vTint = vec4(aTint.rgb * 2.0, aTint.a);
  vOf = aKind.y;
  vSlot = vec3(0.0);
#ifdef HUNG
  vSlot = aSlot;
  bool mine = abs(aSlot.x) < 0.5;
  if (mine && aKind.z > 0.5) { p.x += (aKind.z < ${LEFT}.5 ? -0.395 : 0.395) * uHang.z; vL = p; }
  float turn = uMine + aSlot.x * TURN;
  if (aKind.z > ${HITHER}.0 - 0.5) {
    // The backs: low in the rider's; in the others, the one towards the rider goes down as they pass over or under, where nobody sees in.
    float beyond = (cos(turn) - cos(uMine)) * RADIUS * (aKind.z < ${HITHER}.5 ? -1.0 : 1.0);
    p.y -= mine ? ${f(LOWERED.mine)} : ${f(LOWERED.near)} * (1.0 - smoothstep(-0.35, 0.35, beyond));
    vL = p;
  }
  p *= SIZE;
  vec2 hang = mine ? uHang.xy : uLively * 0.011 * vec2(sin(uTime * 1.9 + aSlot.z * 40.0) * sin(uTime * 0.23 + aSlot.z * 9.0), sin(uTime * 2.1 + aSlot.z * 70.0));
  float c = cos(hang.x), s = sin(hang.x), e = cos(hang.y), g = sin(hang.y);
  p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
  p = vec3(p.x, p.y * e + p.z * g, p.z * e - p.y * g);
  n = vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z);
  p.xy += vec2(cos(turn), sin(turn)) * RADIUS;
#else
  if (aKind.z > 0.5) {
    float c = cos(uAngle), s = sin(uAngle);
    p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
    vSlot.x = 1.0;
  }
#endif
  vP = p;
  vN = n;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

const HEAD = /* glsl */ `
${COMMON}
${PLACES}
${LEDS}
${SHINE}
uniform mat4 uCity; // from the wheel's metres to the city's
uniform vec3 uEye; // and the eye in the wheel's
varying vec3 vP;
varying vec3 vL;
varying vec3 vN;
varying vec2 vAt;
varying vec4 vTint;
flat varying float vOf;
flat varying vec3 vSlot;
`

/** Everything that is not glass. */
export const WHEEL_FRAGMENT = /* glsl */ `
${HEAD}
vec3 bump(vec3 N, float h) {
  vec3 dx = dFdx(vP), dy = dFdy(vP), a = cross(dy, N), b = cross(N, dx);
  float det = dot(dx, a);
  return normalize(abs(det) * N - sign(det) * (dFdx(h) * a + dFdy(h) * b));
}
void main() {
  vec3 N = normalize(vN), V = normalize(vP - uEye), albedo = vec3(0.4), glow = vec3(0.0);
  if (!gl_FrontFacing) N = -N;
  int of = int(vOf + 0.5);
  float px = length(fwidth(vP)), near = 1.0 - smoothstep(0.0015, 0.007, px), sharpness = 24.0, gloss = 0.05, wet = 0.0, lamp = 0.0, inside = 0.0, open = 1.0, under = 1.0;
#ifdef HUNG
  vec2 wall = vec2(HALF, DEEP) - abs(vL.xz);
  inside = step(0.02, min(wall.x, wall.y)) * step(vL.y, CEILING + 0.004) * step(FLOOR - 0.004, vL.y);
  // What is in it sees the night through its windows; under the benches there is hardly any.
  // Outside, darker under the eaves and towards the ground, where nothing shines on it.
  under = inside > 0.5 ? 1.0 : mix(0.62, 1.0, smoothstep(FLOOR - 0.1, SILL + 0.2, vL.y)) * (1.0 - 0.35 * smoothstep(LINTEL - 0.22, LINTEL, vL.y) * step(vL.y, LINTEL + 0.01));
  if (inside > 0.5) {
    open = mix(0.30, 0.62, smoothstep(FLOOR, SILL + 0.35, vL.y)) * (0.55 + 0.45 * smoothstep(0.0, 0.22, min(wall.x, wall.y)));
    if (vL.y < -1.69) open *= mix(0.16, 1.0, smoothstep(0.52, 0.34, abs(vL.x)));
    lamp = vSlot.y * coveAt(vL, N) * (vL.y < -1.69 ? smoothstep(0.50, 0.36, abs(vL.x)) : 1.0);
  }
#endif
  if (of == ${OF.lamp}) {
    // Under the ceiling, the lamp of the cabin; outside, the cold band that goes round it.
    float ends = 0.86 + 0.14 * smoothstep(0.25, 0.5, abs(fract(vAt.x * 8.0) - 0.5));
    glow = inside > 0.5 ? mix(LAMP, vec3(1.0, 0.90, 0.74), 0.25) * (0.55 + 1.35 * vSlot.y) * ends : vec3(0.72, 0.82, 1.0) * 1.5 * ends;
    albedo = vec3(0.3);
  } else if (of == ${OF.rubber}) { albedo = vec3(0.017, 0.018, 0.020); gloss = 0.035; sharpness = 9.0; }
  else if (of == ${OF.dark}) { albedo = vec3(0.022); gloss = 0.0; }
  else if (of == ${OF.steel}) {
    // Brushed, and smeared by a season of gloves.
    float brush = sharp(vec2(vAt.x * 900.0, vAt.y * 6.0));
    albedo = vec3(0.30, 0.305, 0.315) * (0.8 + 0.3 * brush * near);
    gloss = 0.85 - 0.25 * noise(vP.xy * 23.0 + vP.z * 31.0);
    sharpness = 60.0;
  } else if (of == ${OF.bolt}) { albedo = vec3(0.24, 0.245, 0.25); gloss = 0.5; sharpness = 40.0; }
  else if (of == ${OF.channel}) { albedo = vec3(0.34, 0.35, 0.37); gloss = 0.2; }
  else if (of == ${OF.hide}) {
    // Brown hide over foam: pores and creases, the piping round what one sits on and leans against, and a seam from one seat to the next with a thread
    // on either side. A line narrower than a dot is drawn a dot wide and as much fainter: from the next cabin they melt into the hide.
    vec2 q = vec2(abs(vAt.x) - ${f(HEM - 0.05)}, 0.05 - vAt.y);
    float past = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05, hem = abs(past), seam = abs(abs(vAt.x) - ${f(SEAM)}), close = 1.0 - smoothstep(0.0012, 0.0045, px);
    float line = max(0.0036, px), thin = 0.0036 / line, side = (hem - 0.0088) / line, cord = close * smoothstep(0.0068, 0.0036, hem), groove = thin * (exp(-side * side) + exp(-seam * seam / (line * line)));
    float cloud = fbm(vAt * vec2(5.0, 7.0) + vSlot.z * 9.0 + 3.0), crease = noise(vAt * vec2(34.0, 21.0) + 5.0), pore = near > 0.0 ? sharp(vAt * 330.0) : 0.5;
    float seat = (abs(vAt.x) - ${f(SEAM)}) > 0.0 ? abs(vAt.x) - ${f(SEAM * 2)} : vAt.x, worn = smoothstep(0.20, 0.03, abs(seat)) * smoothstep(0.02, 0.14, vAt.y) * smoothstep(0.42, 0.24, vAt.y);
    float stitch = max(0.0011, px), beside = (seam - 0.0092) / stitch, thread = 0.0011 / stitch * exp(-beside * beside);
    albedo = mix(vec3(0.172, 0.120, 0.088), vec3(0.300, 0.222, 0.165), 0.62 * cloud + 0.22 * crease + 0.16 * mix(0.5, pore, near)) * (1.0 + 0.16 * worn);
    albedo *= (1.0 - 0.60 * min(groove, 1.0)) * (1.0 + cord * (0.10 + 0.24 * clamp(past / 0.005, -1.0, 1.0))) * (1.0 + 0.42 * thread);
    // The cord is round, and takes the light on the side it comes from: said, and not worked out from one dot to the next, that on so thin a line came out in bits.
    N = bump(N, close * 0.0011 * crease + near * 0.00032 * pore);
    gloss = (0.34 - 0.12 * cloud + 0.10 * worn) * (1.0 - 0.6 * min(groove, 1.0));
    sharpness = 13.0;
    // It is darker where the seat meets the back.
    if (inside > 0.5) open *= mix(0.42, 1.0, max(smoothstep(0.70, 0.60, abs(vL.x)), smoothstep(-1.655, -1.52, vL.y)));
  } else if (of == ${OF.deck}) {
    // Chequered plate: bars crossed one way and the other, worn bright, and in the cabin barely damp from the boots.
#ifndef HUNG
    // The platform: plates of a metre and a half, the shadow of each cabin that goes by, and the snow of the queue: trodden before the doors, whole behind.
    vec2 seam = abs(fract(vP.xz / vec2(1.52, 1.2)) - 0.5) * vec2(1.52, 1.2);
    float low = floor((-1.5707963 - uAngle) / TURN + 0.5), gap = smoothstep(0.006 + px, 0.0, min(0.76 - seam.x, 0.60 - seam.y));
    for (float k = -1.0; k < 1.5; k += 1.0) {
      float turn = uAngle + (low + k) * TURN, over = HUB + sin(turn) * RADIUS + ${f(CABIN.foot)} - ${f(PLATFORM)};
      vec2 d = abs(vP.xz - vec2(cos(turn) * RADIUS, 0.0)) - vec2(HALF, DEEP) * SIZE + 0.12;
      under *= 1.0 - 0.80 / (1.0 + 0.9 * over) * (1.0 - smoothstep(-0.05, 0.25 + 0.9 * over, length(max(d, 0.0))));
    }
#endif
    vec2 q = vL.xz / 0.034, id = floor(q), w = fract(q) - 0.5;
    if (mod(id.x + id.y, 2.0) > 0.5) w = vec2(-w.y, w.x);
    vec2 bar = vec2(w.x + w.y, w.x - w.y) * 0.7071;
    float lift = smoothstep(1.0, 0.72, length(bar * vec2(2.3, 8.5)));
    albedo = mix(vec3(0.155, 0.160, 0.168), vec3(0.300, 0.305, 0.315), 0.65 * lift * near) * (0.72 + 0.5 * noise(vL.xz * 5.0));
    N = bump(N, 0.0013 * lift * near);
    wet = 0.22 * inside * smoothstep(0.25, 0.75, fbm(vL.xz * 1.7 + 4.0));
    albedo *= 1.0 - 0.45 * wet;
    gloss = mix(0.30, 0.9, wet);
    sharpness = mix(20.0, 80.0, wet);
    N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.6 * wet));
#ifndef HUNG
    albedo *= 1.0 - 0.6 * gap;
    float walked = smoothstep(0.75, 1.9, vP.z) * smoothstep(${f(DECK.wide - 1)}, 6.0, abs(vP.x)) * (0.75 + 0.5 * noise(vP.xz * 0.9)), step_ = noise(vP.xz * vec2(5.2, 3.6) + 1.7);
    vec4 lies = lain(vP.xz + 31.0, 0.22 + 0.42 * walked + 0.22 * walked * step_ + 0.25 * smoothstep(1.55, 1.0, abs(vP.z)), px);
    float cover = lies.x * uSnow;
    albedo = mix(albedo, vec3(0.62, 0.67, 0.76) * lies.z * mix(1.0, 0.72 + 0.4 * step_, walked), cover);
    gloss *= 1.0 - cover;
#endif
  } else if (of == ${OF.grille}) {
    // The heater behind it: slots in rows.
    vec2 q = vec2(vAt.x / 0.030, vAt.y / 0.011), w = abs(fract(q) - 0.5);
    float slot = smoothstep(0.46, 0.40, w.x) * smoothstep(0.30, 0.22, w.y) * step(0.06, vAt.y) * step(vAt.y, 0.30);
    albedo = vec3(0.36, 0.37, 0.385) * (1.0 - 0.92 * mix(0.35, slot, near));
    gloss = 0.12;
  } else if (of == ${OF.snow}) {
    float lie = noise(vP.xz * 21.0 + vP.y * 17.0);
    albedo = vec3(0.70, 0.75, 0.84) * (0.86 + 0.2 * lie);
    N = normalize(N + (vec3(noise(vL.xz * 60.0 + vL.y * 40.0), 0.5, noise(vL.zx * 60.0 + 9.0)) - 0.5) * 0.5);
    gloss = 0.0;
    glow = vec3(0.85, 0.92, 1.0) * near * smoothstep(0.985, 1.0, hash3(floor(vL * 420.0))) * 0.10;
  } else {
    // Paint: white from the oven on the cabins, two coats by hand on the iron.
    bool iron = of == ${OF.iron}, post = of == ${OF.post};
    vec2 on = iron ? vec2(vP.x + vP.z, vP.y) : vAt;
    float cloud = fbm(on * 1.7 + 5.0), grit = near > 0.0 ? sharp(on * 420.0) : 0.5;
    albedo = (iron ? vec3(0.62, 0.65, 0.69) : of == ${OF.lining} ? vec3(0.375, 0.385, 0.40) : post ? vec3(0.450, 0.462, 0.480) : vec3(0.60, 0.625, 0.655)) * (0.86 + 0.22 * cloud);
    if (iron) albedo *= mix(vec3(1.0), vec3(0.72, 0.63, 0.56), 0.18 * near * smoothstep(0.66, 0.80, noise(on * vec2(23.0, 5.0)) * 0.55 + 0.45 * sharp(on * 90.0)));
    N = bump(N, near * (of == ${OF.lining} || post ? 0.00022 : 0.00008) * grit);
    gloss = iron ? 0.16 : of == ${OF.lining} ? 0.07 : post ? 0.14 : 0.30;
    sharpness = 38.0;
  }
  // Snow on what lies level and stays level: not on what goes round.
  float still_ = vSlot.x > 0.5 || of == ${OF.deck} ? 0.0 : 1.0;
#ifndef HUNG
  float lain_ = uSnow * still_ * smoothstep(0.45, 0.8, N.y + 0.25 * (noise(vP.xz * 5.0) - 0.5));
  albedo = mix(albedo, vec3(0.70, 0.75, 0.84), lain_);
  gloss *= 1.0 - lain_;
#endif
  vec3 world = (uCity * vec4(vP, 1.0)).xyz, light = vec3(0.0);
  float top = 0.5 + 0.5 * N.y, high = vP.y + HUB;
  vec4 street = streetLight(world.xz);
  light += uSkyLight * (0.45 + 0.75 * top) * open * 1.15 * under;
  // From below, the lamps on the snow of the square: a floodlight that dies away with the height.
  light += (street.rgb * upWall(high) * (0.15 + 0.24 * top) * mix(1.0, under, 0.8) + vec3(0.050, 0.034, 0.022) * (1.0 - 0.6 * top)) * open;
  light += ledsAt(vP, N, inside > 0.5 ? 0.35 : 0.12) * (inside > 0.5 ? 0.12 * open : 0.15) * under;
  light += (of == ${OF.hide} ? LAMP * 0.42 : of == ${OF.deck} ? LAMP * 0.30 : mix(LAMP, GOLD, 0.45) * (N.y < -0.6 ? 0.17 : 0.27)) * lamp;
#ifdef HUNG
  if (inside > 0.5) light += GOLD * washAt(vL, N) * mix(0.55, 1.25, vSlot.y);
#endif
  vec3 R = reflect(V, N);
  float edge = pow(1.0 - max(dot(-V, N), 0.0), 5.0), back = 0.04 + 0.96 * edge;
  vec3 seen = night(R) * open;
#ifdef HUNG
  if (inside > 0.5) {
    // What shines inside gives back the windows, and the band of light where the ray goes up to it.
    vec2 t = (vec2(HALF, DEEP) - 0.06 - sign(R.xz) * vL.xz) / max(abs(R.xz), vec2(0.001));
    float hit = vL.y + R.y * min(t.x, t.y);
    seen = mix(vec3(0.020, 0.022, 0.026), night(R), smoothstep(SILL - 0.05, SILL + 0.05, hit) * smoothstep(LINTEL + 0.05, LINTEL - 0.05, hit)) + LAMP * vSlot.y * 1.4 * exp(-abs(hit + 0.451) * sharpness * 0.4);
  }
#endif
  vec3 color = albedo * light + glow;
  float bright = of == ${OF.steel} || of == ${OF.bolt} ? 0.55 : 0.0;
  color += gloss * (max(back, bright)) * (seen + ledsAt(vP, normalize(N + R * 0.8), 0.0) * 0.16 * open);
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/**
 * Glass: what it gives back, what has condensed on it, and what has settled outside. The city comes through it as it is; only at its
 * edges, where the seal is cold, does breath stay. For whoever is in it, it gives back the cabin; for the others, the night.
 */
export const GLASS_FRAGMENT = /* glsl */ `
${HEAD}
uniform float uWithin; // whether the eye is in the rider's
uniform float uPanes; // how much of it there is: none as one goes out through it
/** What lights the breath and the flakes on a pane. */
vec3 shining(vec3 N) { return ledsAt(vP, N, 0.9) * 0.085 + uSkyLight * 0.62 + vec3(0.030, 0.020, 0.012) + LAMP * vSlot.y * (abs(vSlot.x) < 0.5 ? 0.16 : 0.06); }
void main() {
  vec3 N = normalize(vN), to = vP - uEye, V = normalize(to);
  if (dot(N, V) > 0.0) N = -N;
  bool mine = abs(vSlot.x) < 0.5, within = mine && uWithin > 0.5, hatch = vOf > 100.0;
  vec2 size = vTint.rg, at = vAt, rest = size - at;
  float far = length(to), px = length(fwidth(vAt)), lot = vOf * 3.7 + vSlot.z * 50.0;
  // --- What it gives back -----------------------------------------------------------------------------------------------
  vec3 R = reflect(V, N), back;
  float edge = pow(1.0 - max(-dot(V, N), 0.0), 5.0), F = 0.045 + 0.955 * edge;
  F = 2.0 * F / (1.0 + F);
  if (within) {
    // Off the pane and across the cabin: the band under the ceiling, or the window opposite and the leds that go by it.
    vec2 t = (vec2(HALF, DEEP) - 0.055 - sign(R.xz) * vL.xz) / max(abs(R.xz), vec2(0.001));
    float s = min(t.x, t.y), hit = vL.y + R.y * s;
    if (hatch) { float down = (-1.66 - vL.y) / min(R.y, -0.001); back = down < s ? vec3(0.030, 0.021, 0.013) + LAMP * vSlot.y * 0.05 : vec3(0.016); }
    else {
      float pane = smoothstep(SILL, SILL + 0.02, hit) * smoothstep(LINTEL, LINTEL - 0.02, hit), wall = 0.012 + 0.10 * vSlot.y * exp(-abs(hit + 0.451) * 3.0);
      back = mix(vec3(wall) * LAMP, night(R) + (pane > 0.0 ? ledsAlong(vP + R * s * SIZE, R) * 0.9 : vec3(0.0)), pane) + LAMP * (0.08 + 0.95 * vSlot.y) * smoothstep(0.013, 0.003, abs(hit + 0.451));
    }
  // The others have two panes for one to look through, one behind the other.
  } else back = (night(R) + ledsAlong(vP + N * 0.02, R) * 0.8) * 0.45;
  back *= F;
  // --- Breath: from the seal inwards, more at the foot and in the corners ---------------------------------------------
  // The middle of a pane, which is most of the picture, is clear and costs next to nothing.
  float side = min(at.x, rest.x), cold = exp(-side * 17.0) + 1.15 * exp(-at.y * 8.5) + 0.55 * exp(-rest.y * 21.0), cloud = fbm(at * 2.9 + lot), curl = noise(at * 13.0 + lot * 3.0), veil = 0.0;
  vec3 milk = vec3(0.0), through = vec3(0.0);
  if (hatch) cold = exp(-min(side, min(at.y, rest.y)) * 12.0);
  if (cold > 0.03) {
    float breath = smoothstep(0.30, 1.05, cold + 0.62 * (cloud - 0.5) + 0.20 * (curl - 0.5)) * smoothstep(0.03, 0.12, cold);
    if (breath > 0.002) {
      // Where a drop has run it is clear behind it.
      float lane = at.x * 34.0 + 1.6 * sharp(vec2(at.x * 3.0, at.y * 4.0) + lot), ran = hatch ? 0.0 : smoothstep(0.80, 0.90, hash1(floor(lane) + lot)) * smoothstep(0.40, 0.16, abs(fract(lane) - 0.5)) * smoothstep(0.02 + 0.5 * hash1(floor(lane) * 1.7 + lot), 0.0, at.y - 0.16);
      breath *= 1.0 - 0.72 * ran;
      veil = (mine ? 0.68 : 0.40) * breath;
      through = shining(N);
      milk = through * (0.75 + 0.5 * curl);
#ifdef FINE
      // Seen close, it is made of drops, and each has the city upside down in it.
      float close = 1.0 - smoothstep(0.0009, 0.0026, px);
      if (close > 0.0 && breath > 0.03) {
        vec2 g = at * 118.0 + 0.7 * curl, id = floor(g), w = fract(g) - 0.5 - 0.42 * (vec2(hash2(id + lot), hash2(id + 7.0 + lot)) - 0.5);
        float lucky = hash2(id + 19.0 + lot), r = 0.13 + 0.27 * lucky * lucky, d = length(w) / r, is = step(hash2(id + 31.0 + lot), 0.25 + 0.6 * breath) * smoothstep(1.0, 0.86, d) * close;
        vec3 drop = mix(vec3(0.050, 0.066, 0.105), vec3(0.200, 0.140, 0.085), smoothstep(-0.5, 0.7, w.y / r)) + through * 0.9 * smoothstep(0.55, 0.0, length(w / r - vec2(-0.32, 0.40)));
        milk = mix(milk, drop, is);
        veil = mix(veil, 0.72, is * smoothstep(0.03, 0.2, breath));
      }
#endif
    }
  }
  // --- Outside: flakes that have stuck, and on the skylight what has not slid off yet -----------------------------------
  float stuck = 0.0;
  if (hatch) stuck = smoothstep(0.46, 0.62, 0.72 * exp(-min(side, min(at.y, rest.y)) * 4.6) + 0.55 * (fbm(at * 2.2 + 2.0) - 0.12) + 0.12 * (sharp(at * 60.0) - 0.5));
  else {
    vec2 g = at * 26.0, id = floor(g);
    if (hash2(id + lot + 13.0) < 0.05 + 0.30 * exp(-at.y * 3.2)) {
      vec2 w = fract(g) - 0.5 - 0.5 * (vec2(hash2(id + lot + 3.0), hash2(id + lot + 5.0)) - 0.5);
      float r = 0.05 + 0.11 * hash2(id + lot + 11.0);
      stuck = smoothstep(r, r * 0.35, length(w) * (0.8 + 0.5 * sharp(at * 240.0)));
    }
  }
  stuck *= uSnow * 0.88;
  float cover = stuck + veil * (1.0 - stuck);
  vec3 body = vec3(0.0);
  if (cover > 0.002) {
    if (stuck > 0.0) {
      if (veil == 0.0) through = shining(N);
      // From under it no lamp shines on it: it is the sky that comes through.
      milk = mix(milk, within && hatch ? through * 0.45 + uSkyLight * 0.5 : through * 1.7 + uSkyLight * 0.9, stuck / cover);
    }
    gl_FragColor = vec4(milk, 1.0);
${OUTPUT}
    body = gl_FragColor.rgb;
  }
  gl_FragColor = vec4(back, 1.0);
${OUTPUT}
  // A pane takes a little of what comes through it.
  float dim = 0.05 + 0.10 * edge;
  gl_FragColor = vec4(body * cover + gl_FragColor.rgb * (1.0 - cover), 1.0 - (1.0 - cover) * (1.0 - dim)) * uPanes;
}
`

/** Each led, turned with the wheel and coloured by its wave. */
export const LED_VERTEX = /* glsl */ `
${PLACES}
uniform float uTime;
uniform float uHeight;
uniform float uHot;
${LEDS}
attribute vec4 aLed; // what it moves with, its spoke, how strong, how big
varying vec3 vColor;
varying float vDome;
void main() {
  vec3 p = position;
  float r = length(p.xy);
  if (aLed.x > 0.5) { float c = cos(uAngle), s = sin(uAngle); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // Its glare is before the tube it sits on, and is not cut by it.
  vec4 before = projectionMatrix * vec4(mv.xy, min(mv.z + 0.075, -0.05), 1.0);
  gl_Position.z = before.z / before.w * gl_Position.w;
  float k = 0.5 * projectionMatrix[1][1] * uHeight / max(-mv.z, 0.05), wanted = 0.175 * aLed.w * k, shown = clamp(wanted, 2.4, 150.0);
  gl_PointSize = shown;
  vec3 tone = aLed.y > -0.5 ? armAt(r, aLed.y) : aLed.y > -1.5 ? COLD : aLed.y > -2.5 ? WARM : LEGS;
  // Smaller than a dot can be, it is dimmer instead; and from where one no longer tells them apart, they are the lines the city draws.
  float share = min(1.0, wanted / shown);
  vColor = tone * aLed.z * mix(share, 1.0, smoothstep(2.0, 8.0, wanted)) * (1.0 + uHot) * (1.0 - 0.6 * smoothstep(14.0, 42.0, -mv.z));
  // How big its dome is in the dot: at arm's length one tells it from its glare.
  vDome = mix(0.42, 0.165, smoothstep(6.0, 34.0, wanted));
}
`
export const LED_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vDome;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = length(q);
  if (r > 1.0) discard;
  float dome = smoothstep(vDome, vDome * 0.72, r), halo = (1.0 - r) * (1.0 - r), hot = smoothstep(vDome, 0.0, r);
  gl_FragColor = vec4(vColor * (dome * 1.1 + halo * halo * 0.42) + vec3(dome * hot * 0.55 * max(vColor.r, vColor.b)), 1.0);
  #include <colorspace_fragment>
}
`

const LIT_SNOW = 'vLit = vec3('
/** The city's own snow, with none of it falling in the rider's cabin, and lit as it goes by the rims. */
export function snowRound(snow: THREE.ShaderMaterial, uCabin: THREE.IUniform<THREE.Vector4>): THREE.ShaderMaterial {
  const round = snow.clone()
  round.uniforms = { ...snow.uniforms, uCabin }
  round.vertexShader = snow.vertexShader.replace('void main() {', `${PLACES.split('uniform')[0]!}uniform vec4 uCabin; // the hub in the city, and the turn of the rider's cabin\nvoid main() {`).replace(LIT_SNOW, `vec3 q = p - uCabin.xyz;
  q.xz = vec2(q.x * ${f(Math.cos(WHEEL.along))} - q.z * ${f(Math.sin(WHEEL.along))}, q.x * ${f(Math.sin(WHEEL.along))} + q.z * ${f(Math.cos(WHEEL.along))});
  vec3 c = vec3(q.xy - RADIUS * vec2(cos(uCabin.w), sin(uCabin.w)), q.z);
  if (abs(c.x) < HALF * SIZE + 0.05 && abs(c.z) < DEEP * SIZE + 0.05 && c.y < 0.0 && c.y > FLOOR * SIZE) vAlpha = 0.0;
  vec3 rims = vec3(0.60, 0.78, 1.10) * 0.55 / (1.0 + 3.0 * dot(vec2(length(q.xy) - RADIUS, abs(q.z) - ${f(RIM.aside + 0.1)}), vec2(length(q.xy) - RADIUS, abs(q.z) - ${f(RIM.aside + 0.1)})));
  ${LIT_SNOW}`).replace(/(vLit = [^;]+);/, '$1 + rims;')
  return round
}
/** Whether what this rewrites is still written as it was. */
export const snowFound = (vertex: string): boolean => vertex.split(LIT_SNOW).length === 2 && vertex.split('void main() {').length === 2
