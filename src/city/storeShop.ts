/**
 * The ground floor of the department store: the arcade, its pillars, the glass and what is seen through it. The rooms behind
 * the panes are not built: the shader follows each ray into them, so they have depth and cost two triangles a wall.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import { ARCADE, COLUMNS, DECK, EAVES, EDGE, LONG, NOTCH, PROW, SOUTH } from './landmarks/storePlan'
import type { Shared } from './materials'
import { frame } from './storeStage'

type Spot = readonly [number, number]
const GLASS = 0, FLOOR = 1, GRANITE = 2, FASCIA = 3, SOFFIT = 4, LIFT = 5, STEEL = 6, SIGN = 7
const LINTEL = 3.5, BAY = 4.5

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // metres along and up, a measure of its own, and what it is
attribute vec2 aAlong; // which way it runs on the map
varying vec3 vP;
varying vec3 vSpot;
flat varying vec3 vWay;
void main() {
  vP = position;
  vSpot = aSpot.xyz;
  vWay = vec3(aAlong, aSpot.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uClock;
uniform float uFestive;
varying vec3 vP;
varying vec3 vSpot;
flat varying vec3 vWay;

/** A limb seen from the front, as round as it is: the nearer ones are drawn last. */
void limb(vec2 p, vec2 a, vec2 b, float ra, float rb, vec3 c, float e, inout vec4 o) {
  vec2 d = b - a, off = p - a; float t = clamp(dot(off, d) / max(dot(d, d), 0.0001), 0.0, 1.0), r = mix(ra, rb, t);
  off -= d * t; float cover = smoothstep(r + e, r - e, length(off)); vec2 m = off / r;
  float light = 0.28 + 0.85 * max(0.0, dot(vec3(m, sqrt(max(0.0, 1.0 - dot(m, m)))), vec3(-0.32, 0.62, 0.71)));
  o = vec4(mix(o.rgb, c * light, cover), max(o.a, cover));
}
vec3 cloth(float s) { s = fract(s) * 6.0; return s < 1.0 ? vec3(0.42, 0.025, 0.035) : s < 2.0 ? vec3(0.045, 0.06, 0.12) : s < 3.0 ? vec3(0.52, 0.40, 0.26) : s < 4.0 ? vec3(0.03, 0.16, 0.10) : s < 5.0 ? vec3(0.62, 0.58, 0.52) : vec3(0.05, 0.05, 0.055); }
/** Somebody, or a dummy (no gait) in what is sold this winter: coat, scarf, trousers or skirt, boots. */
vec4 somebody(vec2 p, float s, float gait, float e) {
  vec4 o = vec4(0.0);
  if (abs(p.x) > 0.46 || p.y > 1.9 || p.y < 0.0) return o;
  bool alive = gait > -0.5; float swing = alive ? sin(gait) * 0.1 : 0.02, tall = fract(s * 7.7), skirted = step(0.5, fract(s * 3.3)), weave = 0.85 + 0.3 * noise(p * vec2(60.0, 60.0));
  vec3 skin = alive ? mix(vec3(0.50, 0.30, 0.20), vec3(0.30, 0.17, 0.10), fract(s * 5.1)) : vec3(0.52, 0.48, 0.44), coat = cloth(s * 9.0) * weave, low = mix(cloth(s * 13.0 + 0.4) * 0.6, vec3(0.03), 0.5), wool = cloth(s * 17.0 + 0.7) * weave;
  for (float k = -1.0; k < 2.0; k += 2.0) {
    limb(p, vec2(k * 0.075, 0.88), vec2(k * (0.08 + swing), 0.12), 0.082, 0.05, skirted > 0.5 ? skin * 0.3 : low, e, o);
    limb(p, vec2(k * (0.08 + swing), 0.3), vec2(k * (0.09 + swing), 0.05), 0.056, 0.046, vec3(0.03, 0.02, 0.016), e, o);
    vec2 elbow = vec2(k * 0.235, 1.12), hand = alive ? vec2(k * (0.22 - swing * 0.5), 0.88) : vec2(k * (0.16 + 0.1 * tall), 0.96);
    limb(p, vec2(k * 0.165, 1.39), elbow, 0.06, 0.05, coat, e, o); limb(p, elbow, hand, 0.05, 0.04, coat, e, o); limb(p, hand - vec2(0.0, 0.03), hand - vec2(0.0, 0.06), 0.034, 0.028, skin, e, o);
  }
  // The coat in one piece: hem, waist, chest and shoulders, with its opening, its belt and the folds under it.
  float foot = 0.86 - 0.32 * skirted, w = p.y < 1.08 ? mix(0.175 + 0.075 * skirted, 0.142, smoothstep(foot, 1.08, p.y)) : p.y < 1.32 ? mix(0.142, 0.19, smoothstep(1.08, 1.3, p.y)) : mix(0.19, 0.045, pow(clamp((p.y - 1.32) / 0.19, 0.0, 1.0), 1.6)), m = clamp(p.x / w, -1.0, 1.0);
  float cover = smoothstep(w + e, w - e, abs(p.x)) * smoothstep(foot - e, foot + e, p.y) * step(p.y, 1.51);
  if (cover > 0.0) {
    float light = 0.24 + 0.86 * max(0.0, dot(vec3(m, 0.12, sqrt(max(0.0, 1.0 - m * m))), vec3(-0.42, 0.52, 0.74))), fold = p.y < 1.06 ? 0.78 + 0.3 * sin(p.x * 46.0 / (0.6 + w * 3.0) + s * 30.0) * skirted : 1.0;
    vec3 c = coat * light * fold * (1.0 - 0.55 * smoothstep(0.01 + e, 0.002, abs(p.x - 0.015 - 0.16 * max(p.y - 1.22, 0.0))));
    if (abs(p.y - 1.075) < 0.026) c = vec3(0.03, 0.02, 0.015) + vec3(0.6, 0.4, 0.15) * step(abs(p.x), 0.022);
    c += vec3(0.35, 0.28, 0.18) * smoothstep(0.012 + e, 0.006, length(vec2(p.x + 0.035, (fract(p.y * 7.0) - 0.5) / 7.0))) * step(1.1, p.y) * step(p.y, 1.4);
    o = vec4(mix(o.rgb, c, cover), max(o.a, cover));
  }
  if (alive) limb(p, vec2(0.0, 1.655), vec2(0.0, mix(1.67, 1.54, skirted)), 0.106, 0.1, mix(vec3(0.04, 0.02, 0.012), vec3(0.24, 0.13, 0.05), fract(s * 11.0)), e, o);
  limb(p, vec2(0.0, 1.5), vec2(0.0, 1.57), 0.046, 0.042, skin, e, o);
  limb(p, vec2(0.0, 1.59), vec2(0.0, 1.655), 0.062, 0.08, skin, e, o);
  if (alive && p.y > 1.66 + 0.25 * abs(p.x)) limb(p, vec2(0.0, 1.69), vec2(0.0, 1.7), 0.088, 0.086, mix(vec3(0.04, 0.02, 0.012), vec3(0.24, 0.13, 0.05), fract(s * 11.0)), e, o);
  limb(p, vec2(-0.06, 1.485), vec2(0.06, 1.485), 0.05, 0.05, wool, e, o); limb(p, vec2(0.045, 1.45), vec2(0.07, 1.2), 0.036, 0.042, wool, e, o);
  if (tall > 0.45) { limb(p, vec2(0.0, 1.715), vec2(0.0, 1.725), 0.09, 0.08, wool, e, o); limb(p, vec2(0.0, 1.825), vec2(0.0, 1.83), 0.026, 0.026, wool * 1.4, e, o); }
  return o;
}
/** Gold and red, big and small, each on its thread. */
void baubles(vec2 q, float e, inout vec3 c) {
  float id = floor(q.x / 0.38), s = hash1(id + 4.0), x = (fract(q.x / 0.38) - 0.5) * 0.38, y = q.y - (2.95 - 1.0 * s * s), r = 0.055 + 0.06 * hash1(id + 9.0);
  c = mix(c, vec3(0.3), 0.6 * smoothstep(0.003 + e, 0.0, abs(x)) * step(0.0, y));
  vec2 m = vec2(x, y) / r; float l = length(m);
  if (l < 1.0 + e / r) { vec3 n = vec3(m, sqrt(max(0.0, 1.0 - l * l))), b = s < 0.4 ? vec3(0.55, 0.02, 0.03) : s < 0.75 ? vec3(0.75, 0.42, 0.1) : vec3(0.6, 0.63, 0.68); c = mix(c, b * (0.3 + 0.8 * max(0.0, dot(n, vec3(-0.4, 0.6, 0.69)))) + 1.2 * pow(max(0.0, dot(n, vec3(-0.3, 0.5, 0.81))), 60.0), smoothstep(1.0 + e / r, 1.0 - e / r, l)); }
}
/** What the glass gives back: the night, and the lit windows across the street. The pavement, only their glow. */
vec3 street(vec3 R, float sharp_) {
  float a = atan(R.z, R.x) * 14.0; vec2 cell = floor(vec2(a * 2.0, R.y * 34.0)), at = fract(vec2(a * 2.0, R.y * 34.0));
  vec3 c = mix(vec3(0.05, 0.06, 0.10), vec3(0.016, 0.024, 0.055), smoothstep(0.0, 0.5, R.y));
  float house = step(R.y, 0.22 + 0.16 * hash1(floor(a * 0.45)));
  c = mix(c, vec3(0.022, 0.02, 0.022) + vec3(0.9, 0.62, 0.3) * 0.55 * mix(0.10, step(0.62, hash2(cell)) * step(0.25, at.x) * step(at.x, 0.7) * step(0.25, at.y) * step(at.y, 0.8), sharp_), house * step(0.0, R.y));
  return c;
}
vec3 room(vec2 p, vec3 r, float px, float only) {
  float id = floor(p.x / ${BAY.toFixed(2)}), x = p.x - (id + 0.5) * ${BAY.toFixed(2)}, s = hash1(id * 1.7 + vWay.x * 40.0 + 3.0), e = px * 1.2;
  bool open = only > 0.5 || s > 0.52;
  float deep = open ? 8.5 : 1.9, top = 3.85;
  float back = deep / max(-r.z, 0.02), level = r.y < 0.0 ? -p.y / min(r.y, -0.0001) : (top - p.y) / max(r.y, 0.0001), side = open ? 1000.0 : ((r.x > 0.0 ? 2.2 : -2.2) - x) / (abs(r.x) < 0.0001 ? 0.0001 : r.x);
  float t = min(back, min(level, side)); vec3 h = vec3(x, p.y, 0.0) + r * t, c;
  float farE = e * (1.0 + t * 0.15), pick = hash1(id + 31.0);
  vec3 hue = pick < 0.3 ? vec3(0.30, 0.02, 0.028) : pick < 0.55 ? vec3(0.02, 0.10, 0.065) : pick < 0.8 ? vec3(0.30, 0.22, 0.14) : vec3(0.022, 0.035, 0.10);
  // Spots in the ceiling, and the pools they leave on whatever is below.
  float gap = open ? 1.25 : 0.9; vec2 spot = (fract(h.xz / gap) - 0.5) * gap; float pool = exp(-dot(spot, spot) * (open ? 3.0 : 5.0));
  if (t == level && r.y > 0.0) c = vec3(0.16, 0.13, 0.10) + vec3(1.0, 0.82, 0.58) * 4.0 * smoothstep(0.075 + farE, 0.06, length(spot)) * min(1.0, 0.01 / (farE * farE));
  else if (t == level) {
    c = open ? vec3(0.15, 0.115, 0.08) * (0.86 + 0.14 * step(0.03, fract(h.x)) * step(0.03, fract(h.z))) : mix(vec3(0.34, 0.2, 0.1) * (0.7 + 0.5 * noise(vec2(h.x * 1.5, h.z * 14.0))), vec3(0.42, 0.45, 0.52) * (0.6 + 0.6 * noise(h.xz * 5.0)), uFestive);
    c *= 0.4 + 1.0 * pool; if (open) c += vec3(1.0, 0.76, 0.46) * 0.55 * pow(pool, 5.0);
  } else if (t == side) c = hue * (0.5 + 0.5 * exp(-(top - h.y) * 0.5)) * 0.9;
  else if (open) {
    // The far end of the shop floor: lit shelves, one over another.
    vec2 cell = floor(vec2(h.x / 0.34, h.y / 0.48)), at = fract(vec2(h.x / 0.34, h.y / 0.48)); float n = hash2(cell + id);
    c = vec3(0.13, 0.08, 0.04) * (0.5 + 1.1 * at.y); c = mix(c, (0.05 + 0.8 * cloth(n * 5.0 + cell.x * 0.13)) * vec3(0.85, 0.66, 0.45) * (0.35 + 0.8 * at.y), step(0.18, n) * step(at.y, 0.45 + 0.4 * n) * step(0.12, at.x) * step(at.x, 0.88)); c += vec3(1.0, 0.66, 0.32) * 0.5 * smoothstep(0.88, 1.0, at.y);
    if (h.y > 2.88) c = vec3(0.20, 0.13, 0.07) * (0.7 + 0.6 * pool);
  } else {
    // Panelled, with a pool under each spot; and at Christmas a wreath.
    vec2 frame_ = abs(vec2(fract(h.x / 1.1 + 0.5) - 0.5, fract(h.y / 1.75) - 0.5)); float moulding = smoothstep(0.018, 0.0, abs(max(frame_.x - 0.42, frame_.y - 0.44)));
    c = hue * (1.0 + 0.7 * moulding) * (0.45 + 1.5 * exp(-spot.x * spot.x * 7.0) * exp(-(top - h.y) * 0.42)) * 0.95;
    vec2 w = vec2(h.x, h.y - 2.45); float ring = abs(length(w) - 0.42), leaf = noise(w * 26.0);
    if (pick < 0.62) { c = mix(c, vec3(0.02, 0.11, 0.035) * (0.5 + 1.5 * leaf) + vec3(1.0, 0.7, 0.3) * 1.6 * step(0.985, hash2(floor(w * 24.0))), uFestive * smoothstep(0.13, 0.09, ring + 0.05 * leaf)); c = mix(c, vec3(0.5, 0.02, 0.03), uFestive * smoothstep(0.012, -0.012, min(length((w + vec2(0.13, 0.42)) * vec2(1.0, 1.6)), length((w + vec2(-0.13, 0.42)) * vec2(1.0, 1.6))) - 0.13)); }
  }
  // Now what stands between that and the pane, from the far side to the near one.
  if (open) for (int i = 0; i < 3; i++) {
    float z = i == 0 ? 6.0 : i == 1 ? 3.6 : 1.5, d = z / max(-r.z, 0.02); if (d > t) continue;
    vec2 q = p + r.xy * d; float k = float(i), way = i == 1 ? -1.0 : 1.0, ee = e * (1.0 + d * 0.15);
    if (i < 2) {
      // Counters with their goods, lit from within.
      float cid = floor(q.x / 3.1 + k * 0.4), cx = abs(fract(q.x / 3.1 + k * 0.4) - 0.5) * 3.1; if (cx < 1.05 && q.y < 1.35) { vec3 g = q.y > 0.98 ? vec3(0.0) : mix(vec3(0.16, 0.12, 0.085), vec3(0.9, 0.6, 0.3), step(0.55, q.y) * step(q.y, 0.88) * step(cx, 0.96)) * (0.5 + 0.4 * pool); if (q.y < 0.98) c = g; else { float n = hash1(floor(q.x / 0.11) + cid); if (q.y - 0.98 < 0.08 + 0.26 * n && n > 0.25) c = (0.06 + cloth(n * 7.0)) * vec3(1.0, 0.8, 0.6); } }
    }
    float walk = q.x * way - uClock * (0.7 + 0.12 * k), who = floor(walk / 1.55), n = hash1(who + k * 19.0); if (n > 0.4) { vec4 o = somebody(vec2((fract(walk / 1.55) - 0.5) * 1.55, q.y / (0.9 + 0.14 * fract(n * 7.0))), n, uClock * 5.2 + n * 40.0, ee); c = mix(c, o.rgb * (i == 2 ? 0.95 : 0.75), o.a); }
  } else {
    float d = 1.35 / max(-r.z, 0.02); vec2 q = vec2(x, p.y) + r.xy * d;
    if (d < t && uFestive > 0.5 && pick > 0.5) {
      // A fir, in lights from head to foot, and its parcels.
      vec2 f = q - vec2(pick > 0.75 ? 1.35 : -1.35, 0.45); float tier = fract(f.y * 2.1), w = (2.3 - f.y) * 0.27 * (0.78 + 0.32 * (1.0 - tier)); if (f.y > 0.0 && f.y < 2.3 && abs(f.x) < w) { c = vec3(0.018, 0.075, 0.03) * (0.5 + 1.6 * noise(f * 21.0)) * (0.6 + 0.6 * tier); vec2 l = fract(f * 7.0) - 0.5; float n = hash2(floor(f * 7.0)); c += step(0.62, n) * vec3(1.0, 0.72, 0.34) * 3.0 * exp(-dot(l, l) * 42.0) * (0.7 + 0.3 * sin(uClock * 2.0 + n * 50.0)); }
      vec2 b = vec2(q.x, q.y); float g = floor(b.x / 0.52), gx = abs(fract(b.x / 0.52) - 0.5) * 0.52, gh = 0.2 + 0.26 * hash1(g + id); if (b.y < gh && gx < 0.2 && abs(q.x - (pick > 0.75 ? 1.35 : -1.35)) < 0.8) c = gx < 0.025 ? vec3(0.8, 0.5, 0.14) : cloth(hash1(g + id * 3.0)) * (0.8 + 0.5 * b.y / gh);
    }
    d = 0.85 / max(-r.z, 0.02); q = vec2(x, p.y) + r.xy * d;
    if (d < t) { float side_ = floor(q.x / 1.3), n = hash1(side_ + id * 5.0); if (abs(q.x) < 1.95 && n > 0.12) { if (q.y < 0.3 && abs(fract(q.x / 1.3) - 0.5) < 0.38) c = vec3(0.40, 0.37, 0.33) * (0.4 + 0.6 * q.y / 0.3); vec4 o = somebody(vec2((fract(q.x / 1.3) - 0.5) * 1.3, q.y - 0.3), fract(n * 3.7 + 0.1), -1.0, e); c = mix(c, o.rgb * (0.8 + 0.5 * smoothstep(0.3, 1.9, q.y)), o.a); } }
    if (uFestive > 0.5) baubles(vec2(x, p.y) + r.xy * (0.35 / max(-r.z, 0.02)), e, c);
  }
  // A garland along the head of the pane.
  if (uFestive > 0.5 && p.y > 3.0) { float sag = 3.36 - 0.22 * (1.0 - pow(abs(fract(p.x / 1.5) - 0.5) * 2.0, 2.0)), n = noise(p * 30.0); if (abs(p.y - sag) < 0.05 + 0.05 * n) c = vec3(0.02, 0.09, 0.03) * (0.5 + 1.4 * n) + vec3(1.0, 0.72, 0.36) * 2.6 * step(0.72, hash2(floor(p * 9.0))) * exp(-dot(fract(p * 9.0) - 0.5, fract(p * 9.0) - 0.5) * 30.0); }
  return c;
}
vec3 granite(vec2 p, vec3 N, vec3 ray, float px) {
  float fine = 1.0 - smoothstep(0.004, 0.03, px);
  vec3 c = vec3(0.082, 0.038, 0.029) * (0.8 + 0.4 * noise(p * 1.1)) * (1.0 + 0.9 * fine * (noise(p * 120.0) - 0.5));
  c *= 1.0 - 0.65 * smoothstep(0.010 + px, 0.004, (0.5 - abs(fract(p.y / 0.88) - 0.5)) * 0.88) * min(1.0, 0.02 / px);
  // Splashes and grime at the foot.
  float grime = smoothstep(0.55, 0.0, p.y + 0.22 * noise(vec2(p.x * 6.0, 1.0)));
  float F = 0.05 + 0.75 * pow(1.0 - abs(dot(N, ray)), 5.0);
  vec3 light = vec3(1.0, 0.72, 0.42) * (0.55 + 0.6 * smoothstep(0.0, 4.0, p.y)) + streetLight(vP.xz).rgb * 0.35;
  return mix(c * light, vec3(0.045, 0.036, 0.028), 0.6 * grime) + (vec3(0.62, 0.40, 0.17) * smoothstep(1.0, 4.2, p.y) + 0.06) * F * (1.0 - 0.7 * grime);
}
/** The ceiling of the canopy: narrow slats, gold in their own light, sown with small lamps. */
vec3 ceiling(vec2 p, float px) {
  vec2 c = floor(p / 0.95), at = (fract(p / 0.95) - 0.42 - 0.16 * vec2(hash2(c), hash2(c + 3.0))) * 0.95;
  float R = max(0.07, px * 0.7), d = dot(at, at), slat = smoothstep(0.06, 0.02, abs(fract(dot(p, vec2(0.634, -0.773)) / 0.2) - 0.5) - 0.02) * (1.0 - smoothstep(0.02, 0.1, px));
  return vec3(0.165, 0.090, 0.028) * (0.35 + 0.8 * noise(p * 0.22)) * (1.0 - 0.5 * slat) + vec3(1.0, 0.70, 0.32) * (0.20 * exp(-d * 24.0) + 5.0 * exp(-d / (R * R)) * 0.0049 / (R * R));
}
void main() {
  float u = vSpot.x, y = vSpot.y, kind = vWay.z, px = max(max(fwidth(u), fwidth(y)), 0.0005);
  vec3 ray = normalize(vP - cameraPosition), N = vec3(-vWay.y, 0.0, vWay.x), color;
  if (kind < 0.5) {
    vec3 r = vec3(dot(ray.xz, vWay.xy), ray.y, dot(ray.xz, N.xz));
    float bay = (fract(u / ${BAY.toFixed(2)}) - 0.5) * ${BAY.toFixed(2)}, id = floor(u / ${BAY.toFixed(2)}); bool door = vSpot.z > 0.5 || mod(id, 5.0) == 2.0;
    if (y > ${LINTEL.toFixed(2)}) color = granite(vec2(u, y), N, ray, px);
    else {
      color = room(vec2(u, y), r, px, door ? 1.0 : 0.0) * 0.92;
      vec3 R = reflect(ray, N); float F = 0.05 + 0.8 * pow(1.0 - min(1.0, abs(r.z)), 4.0);
      color = mix(color, street(R, 1.0), F) + vec3(1.0, 0.8, 0.55) * 0.05 * smoothstep(0.35, 0.8, noise(vec2(u * 0.4 + y * 0.35, 2.0)));
      // Frames of bronze; at the ways in, two leaves with their bars, and the head over them.
      float x = abs(bay), bar = smoothstep(${(BAY / 2).toFixed(3)} - 0.07 - px, ${(BAY / 2).toFixed(3)} - 0.07, x);
      if (door) { bar = max(bar, smoothstep(0.035 + px, 0.035, abs(x - 1.15))); if (x < 1.15) bar = max(bar, max(smoothstep(0.03 + px, 0.03, x), smoothstep(0.05 + px, 0.05, abs(y - 2.45)))); }
      else bar = max(bar, smoothstep(0.02 + px, 0.02, x));
      bar = max(bar, max(smoothstep(0.14 + px, 0.14, y), smoothstep(${LINTEL.toFixed(2)} - 0.06 - px, ${LINTEL.toFixed(2)} - 0.06, y)));
      color = mix(color, vec3(0.075, 0.055, 0.04) + vec3(0.5, 0.34, 0.16) * (0.12 + 0.35 * F), bar);
      if (door && y > 0.85 && y < 1.65) color = mix(color, vec3(0.26, 0.225, 0.17) * (0.7 + 0.8 * smoothstep(0.02, 0.0, abs(x - 0.13))), smoothstep(0.022 + px, 0.022, abs(x - 0.14)));
    }
  } else if (kind < 1.5) {
    // Slate in long slabs, worn smooth: it gives back the ceiling, the glass and, further out, the night.
    vec2 q = vec2(dot(vP.xz, vWay.xy), dot(vP.xz, N.xz)); vec2 f = fwidth(q) + 0.0005, thin = min(vec2(1.0), 0.016 / f); float row = floor(q.y / 0.32); q.x += hash1(row) * 0.9; vec2 slab = vec2(floor(q.x / 0.9), row), at = vec2(fract(q.x / 0.9) * 0.9, fract(q.y / 0.32) * 0.32);
    float n = hash2(slab), joint = max(smoothstep(0.012 + f.x, 0.006, min(at.x, 0.9 - at.x)) * thin.x, smoothstep(0.012 + f.y, 0.006, min(at.y, 0.32 - at.y)) * thin.y), edge = vSpot.z;
    vec3 stone = vec3(0.075, 0.068, 0.060) * (0.72 + 0.5 * n) * (0.8 + 0.4 * fbm(vP.xz * 2.3)) * (1.0 - 0.55 * joint);
    float under = smoothstep(0.9, -1.2, edge);
    vec3 lit = vec3(1.0, 0.68, 0.34) * 0.48 * under * (0.7 + 0.5 * noise(vP.xz * 0.6)) + vec3(1.0, 0.75, 0.46) * 0.8 * exp(-(edge + vSpot.y) * 0.6) + streetLight(vP.xz).rgb;
    vec3 M = normalize(vec3((noise(vP.xz * 2.0) - 0.5) * 0.012 + (n - 0.5) * 0.010, 1.0, (noise(vP.xz * 2.0 + 9.0) - 0.5) * 0.012 + (hash2(slab + 5.0) - 0.5) * 0.010)), R = reflect(ray, M);
    float F = 0.09 + 0.85 * pow(1.0 - max(dot(-ray, M), 0.0), 3.4), out_ = dot(R.xz, N.xz), t = ${EAVES.toFixed(2)} / max(R.y, 0.02), hit = edge + out_ * t; vec3 back;
    if (hit > 0.0) back = street(R, 0.0);
    else if (hit < -vSpot.y) back = vec3(0.55, 0.36, 0.18) * (0.35 + 0.7 * noise(vec2(dot(vP.xz + R.xz * (edge + vSpot.y) / max(-out_, 0.02), vWay.xy) * 0.7, 3.0)));
    else back = ceiling(vP.xz + R.xz * t, px * 2.0 + 0.10 + 0.02 * t) * 1.5;
    color = stone * lit + back * F * (1.0 - 0.7 * joint) * (0.55 + 0.45 * noise(vP.xz * 1.3));
    // Out from under the canopy the snow of the pavement goes on over it, in the same patches, and the slate ends in a line.
    float far = length(vP - cameraPosition) * 0.001;
    vec4 lie = lain(vP.xz * 0.62, 0.62 - 1.7 * (fbm(vP.xz * 0.085 + 3.0) - 0.5) + 1.2 * smoothstep(0.7, -0.5, edge), far);
    vec4 m = streetLight(vP.xz);
    color = mix(color, vec3(0.72, 0.76, 0.84) * 0.9 * lie.z * (m.rgb * 0.95 + uSkyLight * m.a * 0.95), smoothstep(-0.09, 0.24, lie.w) * 0.90 * uSnow);
  } else if (kind < 2.5) color = granite(vec2(u, y), N, ray, px);
  else if (kind < 3.5) {
    // Brushed steel, gold in the light of its own lamps.
    float shine = noise(vec2(u * 0.35, 3.0)) * noise(vec2(u * 0.07 + 5.0, 8.0)), seam = smoothstep(0.012 + px, 0.006, abs(fract(u / 3.0) - 0.5) * 3.0);
    color = (vec3(0.085, 0.052, 0.024) + vec3(0.62, 0.36, 0.12) * shine * shine * 1.6 * (0.6 + 0.4 * (y - ${EAVES.toFixed(2)}))) * (1.0 - 0.5 * seam) * (0.9 + 0.2 * noise(vec2(u * 0.4, y * 60.0)));
    color += vec3(1.0, 0.62, 0.24) * 0.5 * smoothstep(${(EAVES + 0.09).toFixed(2)}, ${EAVES.toFixed(2)}, y);
    color += vec3(0.003, 0.07, 0.012) * vSpot.z * exp(-pow((u - 7.5) / 5.2, 4.0)) * smoothstep(${EAVES.toFixed(2)}, ${DECK.toFixed(2)}, y);
  } else if (kind < 4.5) color = ceiling(vP.xz, px);
  else if (kind < 5.5) {
    // The lift of the car park under the avenue: panes of green glass lit from inside, and a crown of pierced sheet.
    vec3 R = reflect(ray, N); float F = 0.06 + 0.8 * pow(1.0 - abs(dot(ray, N)), 4.0), pane = abs(fract(u / 0.86) - 0.5) * 0.86;
    if (y > 3.05) { vec2 h = fract(vec2(u, y) / 0.09) - 0.5; color = vec3(0.115, 0.12, 0.125) * (0.6 + 0.5 * noise(vec2(u * 0.8, y))) * mix(1.0 - 0.75 * smoothstep(0.36, 0.28, length(h)), 0.62, smoothstep(0.012, 0.05, px)) * (vec3(0.35, 0.36, 0.42) + streetLight(vP.xz).rgb * 0.9); }
    else color = mix(vec3(0.085, 0.165, 0.135) * (0.30 + 1.1 * exp(-abs(y - 2.7) * 1.1)) * (0.75 + 0.5 * noise(vec2(floor(u / 0.86) * 3.1, y * 0.5))) + vec3(0.04, 0.05, 0.04) * smoothstep(0.05, 0.02, abs(fract((y + u * 0.55) / 1.1) - 0.5)) * step(y, 2.6), street(R, 1.0), F) * (1.0 - 0.65 * smoothstep(0.018 + px, 0.018, 0.43 - pane));
    if (vSpot.z > 0.5 && abs(u - 2.4) < 0.72 && y < 2.3) { float leaf = abs(u - 2.4); color = leaf > 0.6 || y > 2.18 ? vec3(0.24, 0.24, 0.235) : vec3(0.5, 0.47, 0.4) * (0.55 + 0.25 * y) * (1.0 - 0.7 * smoothstep(0.012 + px, 0.006, leaf)); }
  } else if (kind < 6.5) color = vec3(0.13, 0.135, 0.14) * (0.5 + 0.5 * noise(vec2(u * 5.0, y * 40.0))) * (0.6 + streetLight(vP.xz).rgb);
  else {
    vec2 q = vec2(u, y - 3.35); float letter = min(max(abs(q.x + 0.13) - 0.045, abs(q.y) - 0.27), max(abs(length((q - vec2(-0.01, 0.12)) * vec2(1.0, 1.05)) - 0.115) - 0.042, -(q.x + 0.1)));
    color = mix(vec3(0.012, 0.09, 0.42), vec3(0.95), smoothstep(px, -px, letter)) * 0.95;
  }
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

export function storeShop(shared: Shared, clock: { value: number }, festive: boolean): THREE.Mesh {
  const position: number[] = [], spot: number[] = [], along: number[] = []
  const quad = (corners: readonly (readonly [number, number, number])[], spots: readonly (readonly [number, number, number])[], kind: number, way: Spot): void => { for (const i of [0, 1, 2, 0, 2, 3]) { position.push(...corners[i]!); spot.push(...spots[i]!, kind); along.push(...way) } }
  /** `own`: for the glass, that it is all doors; for the fascia, that the sign stands on it. */
  const panel = (a: Spot, b: Spot, [y0, y1]: Spot, d: number, kind: number, { from = 0, to = 0, own = 0, shift = 0 } = {}): void => {
    const at = frame(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), lap = kind === GLASS ? 0.03 : 0, u0 = from - lap, u1 = (to || l) + lap, [x0, z0] = at(u0, d), [x1, z1] = at(u1, d)
    quad([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], [[u0 + shift, y0, own], [u1 + shift, y0, own], [u1 + shift, y1, own], [u0 + shift, y1, own]], kind, [(b[0] - a[0]) / l, (b[1] - a[1]) / l])
  }
  /** A box on the pavement, as seen all round; its corner, its sides, its height. */
  const pillar = (at: (u: number, d: number) => Spot, u: number, d: number, w: number, deep: number, high: Spot, kind: number, own = 0): void => {
    const ring = [at(u, d + deep), at(u + w, d + deep), at(u + w, d), at(u, d)]
    ring.forEach((a, i) => panel(a, ring[(i + 1) % 4]!, high, 0, kind, { own: i === 0 ? own : 0 }))
  }
  const long = frame(LONG[0], LONG[1]), end = Math.hypot(LONG[1][0] - LONG[0][0], LONG[1][1] - LONG[0][1]), door = Math.hypot(PROW[1][0] - PROW[0][0], PROW[1][1] - PROW[0][1])
  // The glass: behind the arcade, round the corner and down the side street.
  panel(long(0, -ARCADE), long(end, -ARCADE), [0, EAVES], 0, GLASS)
  panel(PROW[1], NOTCH, [0, EAVES], 0.02, GLASS)
  panel(PROW[0], PROW[1], [0, EAVES], 0.02, GLASS, { own: 1, shift: BAY * 1.5 - door / 2 })
  panel(SOUTH[0], [-407.2, -536.8], [0, EAVES], 0.02, GLASS)
  panel([-407.2, -536.8], PROW[0], [0, EAVES], 0.02, GLASS)
  panel(LONG[1], long(end, -ARCADE), [0, EAVES], 0, GRANITE)
  for (let u = 0; u < end; u += 8.9) pillar(long, u, -0.8, 0.84, 0.84, [0, EAVES], GRANITE)
  for (const [x, z] of COLUMNS) pillar(frame(PROW[0], PROW[1]), ...((): Spot => { const w = [(PROW[1][0] - PROW[0][0]) / door, (PROW[1][1] - PROW[0][1]) / door] as const, dx = x - PROW[0][0], dz = z - PROW[0][1]; return [dx * w[0] + dz * w[1] - 0.42, dz * w[0] - dx * w[1] - 0.42] })(), 0.84, 0.84, [0, EAVES], GRANITE)
  // The canopy: its edge, its ceiling, and the pavement under it.
  const { north, east, south, west } = EDGE, inner = long(0, -ARCADE), last = long(end, -ARCADE)
  for (const [a, b, own] of [[south, east, 1], [west, south, 0], [east, north, 0]] as const) panel(a, b, [EAVES - 0.04, DECK - 0.16], 0.03, FASCIA, { own, from: -0.03 })
  // A strip from its edge, `a` to `b`, in to the wall, `c` to `d`. The pavement goes on a step further out, in line with its neighbours'.
  const out = (p: Spot, from: Spot): Spot => [p[0] + (p[0] - from[0]) * 0.4, p[1] + (p[1] - from[1]) * 0.4]
  const cover = (a: Spot, b: Spot, c: Spot, d: Spot): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), way: Spot = l > 0.01 ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [-0.42, -0.91], reach = (p: Spot): number => (p[0] - a[0]) * way[1] - (p[1] - a[1]) * way[0]
    const deep = Math.max(reach(c), reach(d)), ends = [a, b, d, c]
    quad(ends.map(([x, z]) => [x, EAVES - 0.03, z] as const), ends.map((p) => [p[0], p[1], 0] as const), SOFFIT, way)
    quad([out(a, c), out(b, d), d, c].map(([x, z]) => [x, 0.012, z] as const), [[0, deep, reach(c) * 0.4], [0, deep, reach(d) * 0.4], [0, deep, -reach(d)], [0, deep, -reach(c)]], FLOOR, way)
  }
  cover(east, north, inner, last); cover(south, east, PROW[0], PROW[1]); cover(east, east, PROW[1], inner); cover(west, south, SOUTH[0], SOUTH[1])
  // The lift, and the post that says what is below.
  pillar(long, 5, 4.9, 5.2, 4.4, [0, 4.4], LIFT, 1)
  quad([long(5, 9.3), long(10.2, 9.3), long(10.2, 4.9), long(5, 4.9)].map(([x, z]) => [x, 4.4, z] as const), [[0, 0, 0], [5, 0, 0], [5, 4, 0], [0, 4, 0]], STEEL, [1, 0])
  pillar(long, 4.1, 9.5, 0.12, 0.12, [0, 3.9], STEEL)
  for (const [a, b] of [[long(3.75, 9.72), long(4.6, 9.72)], [long(4.6, 9.4), long(3.75, 9.4)]] as const) panel(a, b, [2.9, 3.8], 0, SIGN, { shift: -0.425 })
  const geometry = new THREE.BufferGeometry()
  for (const [name, values, size] of [['position', position, 3], ['aSpot', spot, 4], ['aAlong', along, 2]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size))
  geometry.computeBoundingSphere()
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { ...shared, uClock: clock, uFestive: { value: festive ? 1 : 0 } } }))
}
