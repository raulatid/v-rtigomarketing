/**
 * The tram: five modules that follow one another round the curves. Its shell is
 * smooth and plain; windows, doors, lamps and lettering are worked out here from
 * where on the module a point is, so they are as sharp at arm's length as from
 * the air, and the doors slide without moving a vertex.
 */
import { COMMON, OUTPUT } from './glsl'
import { dusky } from './nightSky'

/** Half the length of each module, joints included. `MODULES` in `tramTrain.ts` says the same. */
const HALVES = 'const float HALF[5] = float[5](4.1, 2.95, 2.1, 2.95, 4.1);'

const PLACING = /* glsl */ `
attribute vec4 aM0; // where each module is: x, z, y, yaw
attribute vec4 aM1;
attribute vec4 aM2;
attribute vec4 aM3;
attribute vec4 aM4;
attribute vec4 aState; // doors open, brakes on, how fast it goes, seed
${HALVES}
vec4 module_(int k) { return k == 0 ? aM0 : k == 1 ? aM1 : k == 2 ? aM2 : k == 3 ? aM3 : aM4; }
vec3 turned(vec4 m, vec3 p) { float c = cos(m.w), s = sin(m.w); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
vec3 put(vec4 m, vec3 p) { return turned(m, p) + vec3(m.x, m.z, m.y); }
`

export const TRAIN_VERTEX = /* glsl */ `
attribute vec4 aPart; // module, or the joint behind it; how far through the joint; what it is; inside the parapet of the roof
${PLACING}
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
varying float vDeck;
flat varying int vModule;
flat varying int vKind;
flat varying vec3 vEye;
flat varying vec4 vState;
void main() {
  int k = int(aPart.x + 0.5);
  vKind = int(aPart.z + 0.5);
  vec4 m = module_(k);
  vec3 p = position;
  if (vKind == 1) {
    vec3 here = put(m, vec3(p.xy, 0.24 - HALF[k])), there = put(module_(k + 1), vec3(p.xy, HALF[k + 1] - 0.24));
    vP = mix(here, there, aPart.y);
    vN = turned(m, normal);
    p.z = aPart.y;
  } else {
    vP = put(m, p);
    vN = turned(m, normal);
  }
  vAt = p;
  vDeck = aPart.w;
  vModule = k;
  vState = aState;
  vec3 e = cameraPosition - vec3(m.x, m.z, m.y);
  float c = cos(m.w), s = sin(m.w);
  vEye = vec3(e.x * c - e.z * s, e.y, e.z * c + e.x * s);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`

export const TRAIN_FRAGMENT = /* glsl */ `
${COMMON}
${HALVES}
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
varying float vDeck;
flat varying int vModule;
flat varying int vKind; // 0 shell, 1 joint, 2 what is under it, 3 machines on the roof, 4 pantograph
flat varying vec3 vEye;
flat varying vec4 vState;
const vec3 LIME = vec3(0.40, 0.57, 0.018);
const vec3 LAMPS = vec3(0.92, 1.0, 0.94); // the light of the saloon

/** The map's light without the edges its shadows have on the ground: on something that stands over it they would be cuts. */
vec4 about(vec2 xz) {
  vec4 m = textureLod(uLight, (xz - uMapMin) / 3072.0, 2.2);
  vec3 l = m.rgb * m.rgb;
  return vec4(l * (0.72 + 1.5 * l.r), m.a);
}
float cover(float d, float px) { return clamp(0.5 - d / px, 0.0, 1.0); }
float slab(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

/** What a polished panel sees: wet ground below, house fronts across the street, the cloud above. */
vec3 street(vec3 p, vec3 R, bool close) {
  float away = min(R.y > 0.0 ? 4.5 / (R.y + 0.3) : p.y / max(-R.y, 0.05), 15.0);
  vec3 l = about(p.xz + R.xz * away).rgb;
  vec3 h = p + R * (7.5 / max(length(R.xz), 0.2));
  vec3 fronts = l * (0.10 + 0.42 * exp(-max(h.y, 0.0) * 0.45)) + uSkyLight * 0.10;
  if (close) {
    vec2 cell = vec2((h.x + h.z) / 2.7, h.y / 3.05), f = abs(fract(cell) - 0.5);
    fronts += vec3(1.0, 0.62, 0.32) * step(0.62, hash2(floor(cell))) * smoothstep(0.27, 0.19, f.x) * smoothstep(0.35, 0.27, f.y) * 0.42;
  }
  vec3 sky = mix(${dusky(0.115, 0.11, 0.135)}, ${dusky(0.045, 0.062, 0.115)}, smoothstep(0.15, 0.9, R.y));
  return mix(l * 0.26 + uSkyLight * 0.30, mix(fronts, sky, smoothstep(10.0, 13.5, h.y)), smoothstep(-0.07, 0.03, R.y));
}

/** Whether nobody can sit there, because a door opens on it. */
bool doorway(float z) { return vModule == 1 || vModule == 3 ? abs(abs(z) - 1.75) < 0.78 : vModule == 0 ? abs(z - 0.30) < 0.6 : vModule == 4 && abs(z + 0.30) < 0.6; }

uniform sampler2D uRiders;
/** Somebody from the sheet in tramRiders.ts: q from between their feet, in metres. Already multiplied by how much it covers. */
vec4 rider(float cell, vec2 q, float px) {
  vec2 at = vec2(q.x * 116.0 + 64.0, q.y * 116.0 + 2.0);
  if (at.x < 2.0 || at.x > 126.0 || at.y < 0.0 || at.y > 254.0) return vec4(0.0);
  return textureLod(uRiders, vec2(at.x + cell * 128.0, at.y) / vec2(1536.0, 256.0), max(log2(px * 116.0) - 0.3, 0.0));
}

/** The saloon, seen from outside: lit from its ceiling, with seats down each side but by the doors, and people. */
vec3 saloon(vec3 p, vec3 d, vec3 outside, float px) {
  d = mix(d, vec3(1e-3), vec3(lessThan(abs(d), vec3(1e-3))));
  const float FLOOR = 0.36;
  vec3 lo = vec3(-1.10, FLOOR, -15.0), hi = vec3(1.10, 2.38, 15.0), out_ = max((lo - p) / d, (hi - p) / d);
  float t = min(out_.x, min(out_.y, out_.z)), hand = -sign(d.x), seed = vState.w * 61.0 + float(vModule) * 13.0;
  vec3 e = p + d * t;
  vec3 c;
  if (t == out_.y) c = d.y > 0.0 ? vec3(0.26) + 2.2 * smoothstep(0.12, 0.07, abs(abs(e.x) - 0.60)) : vec3(0.060, 0.064, 0.070) * (0.6 + 0.5 * noise(e.xz * 3.0) + 0.5 * smoothstep(0.5, 0.0, abs(e.x)));
  else if (t == out_.x) {
    bool way = doorway(e.z);
    float pillar = way ? step(0.60, abs(abs(abs(e.z) - (vModule == 1 || vModule == 3 ? 1.75 : 0.30)) - 0.30)) : step(0.86, abs(fract(e.z / 1.9 + 0.5) - 0.5) * 2.0);
    bool pane = e.y > (way ? 0.62 : 1.08) && e.y < 2.22 && pillar < 0.5;
    // The far windows are black mirrors: the street, and over it the saloon's own ceiling.
    c = pane ? outside * 0.26 + vec3(0.022, 0.024, 0.024) + 0.30 * smoothstep(0.04, 0.0, abs(e.y - 2.04)) : vec3(0.27, 0.28, 0.28) * (0.35 + 0.55 * smoothstep(0.4, 2.3, e.y));
    if (!pane && way) c = vec3(0.07, 0.074, 0.078);
    // Notices over the windows: paper, with a band of colour and lines of print.
    if (e.y > 2.24) {
      float n = e.z / 0.62, u = abs(fract(n) - 0.5), k = hash1(floor(n) + seed);
      vec3 paper = mix(vec3(0.34, 0.34, 0.32), 0.12 + 0.16 * cos(vec3(0.0, 2.1, 4.2) + k * 6.28), step(fract(n), 0.25 + 0.5 * fract(k * 7.0)));
      c = mix(c, paper * (0.7 + 0.3 * step(0.4, fract(e.y * 34.0))), step(u, 0.38) * step(e.y, 2.34) * step(0.35, fract(k * 13.0)));
    }
  } else c = vec3(0.16);
  float clear = 1.0;
  vec3 seen = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    // Near seats, those who stand, and the far seats.
    float side = i < 2 ? hand : -hand, plane = side * (i == 0 || i == 3 ? 0.74 : 0.24), s = (plane - p.x) / d.x;
    if (s < 0.0 || s > t) continue;
    vec3 q = p + d * s;
    float up = q.y - FLOOR, light = 1.5 / (1.0 + s * 0.12), size = px * (1.0 + s * 0.2);
    bool way = doorway(q.z);
    if (i == 0 || i == 3) {
      if (way) continue;
      float pitch = 0.86, row = floor(q.z / pitch), a = (fract(q.z / pitch) - 0.5) * pitch, who = hash2(vec2(row + seed, side * 7.0 + 3.0));
      if (who < 0.66) {
        vec4 one = rider(7.0 + floor(fract(who * 7.3) * 5.0), vec2(a + 0.06, up - 0.02), size);
        seen += clear * one.rgb * light * (0.45 + 0.60 * smoothstep(0.3, 1.3, up));
        clear *= 1.0 - one.a;
      }
      float back = abs(a + 0.33 + (up - 0.7) * 0.10);
      float seat = max(step(back, 0.038 + 0.012 * smoothstep(1.02, 0.9, up)) * step(up, 1.04 - 9.0 * back * back) * step(0.40, up), step(abs(a + 0.08), 0.26) * step(abs(up - 0.44), 0.035));
      seen += clear * seat * LAMPS * light * mix(vec3(0.050, 0.072, 0.030), vec3(0.045, 0.048, 0.052), step(up, 0.5)) * (0.5 + 0.7 * smoothstep(0.4, 1.0, up));
      clear *= 1.0 - seat;
    } else {
      float pitch = 0.74, slip = side * 0.19, row = floor((q.z + slip) / pitch), a = (fract((q.z + slip) / pitch) - 0.5) * pitch, who = hash2(vec2(row * 3.0 + seed + 5.0, side * 5.0));
      if (who < (way ? 0.52 : 0.20)) {
        float flip = fract(who * 91.0) < 0.5 ? -1.0 : 1.0;
        vec4 one = rider(floor(fract(who * 23.7) * 7.0), vec2(a * flip, up / (0.97 + 0.07 * fract(who * 57.0))), size);
        seen += clear * one.rgb * light * (0.40 + 0.65 * smoothstep(0.4, 1.7, up));
        clear *= 1.0 - one.a;
      }
      float bar = abs(fract(q.z / 1.72 + 0.25 * side) - 0.5) * 1.72, pole = smoothstep(0.018 + size, 0.013, bar);
      seen += clear * pole * LAMPS * vec3(0.42, 0.46, 0.05) * light * (0.6 + 0.8 * smoothstep(0.012, 0.0, abs(fract(q.z / 1.72 + 0.25 * side) - 0.497) * 1.72));
      clear *= 1.0 - pole;
    }
    if (clear < 0.02) break;
  }
  return seen + clear * c * LAMPS;
}

/** Through the windscreen: whoever drives, the desk's small lamps and the saloon behind its partition. */
vec3 cabin(vec3 p, vec3 d, vec3 outside, float px) {
  float s = (1.35 - p.z) / min(d.z, -1e-3);
  vec3 e = p + d * s;
  vec3 c = vec3(0.010, 0.011, 0.013) + outside * 0.04;
  if (d.z < 0.0 && abs(e.x) < 1.08 && e.y > 0.4 && e.y < 2.38) {
    float glass = step(abs(abs(e.x) - 0.52), 0.40) * step(1.05, e.y) * step(e.y, 2.2);
    c = mix(vec3(0.020, 0.021, 0.022), LAMPS * (0.06 + 0.16 * smoothstep(1.7, 2.2, e.y) + 0.09 * noise(e.xy * 6.0)), glass);
  }
  if (vModule == 0) {
    float to = (2.05 - p.z) / min(d.z, -1e-3);
    vec3 q = p + d * to;
    // Sitting high, with the saloon's light behind and the desk's on the chest.
    vec4 one = rider(0.0, vec2(q.x + 0.02, q.y - 0.24), px * 1.6);
    c = c * (1.0 - one.a) + one.rgb * (0.10 + 0.10 * smoothstep(1.75, 1.35, q.y));
    c += vec3(0.10, 0.28, 0.30) * smoothstep(0.10, 0.02, abs(q.y - 1.30)) * smoothstep(0.34, 0.20, abs(q.x - 0.25)) * 0.35;
  }
  return c;
}

/** The number of the line, in dots: seven rows of a small screen. */
float lettering(vec2 p, float px) {
  vec2 cell = vec2(floor(p.x / 0.026), floor(p.y / 0.026)), f = fract(p / 0.026) - 0.5;
  int x = int(cell.x), y = int(cell.y);
  bool on = false;
  if (y >= 0 && y < 7) {
    if (x >= 0 && x < 4) on = x == 0 || y == 0;
    else if (x >= 6 && x < 9) on = x == 7 || y == 0 || (x == 6 && y == 5);
  }
  return on ? mix(smoothstep(0.46, 0.30, length(f)), 0.55, smoothstep(0.004, 0.016, px)) : 0.0;
}

void main() {
  // Where the city ends, it fades into the snow.
  float gone = smoothstep(-1478.0, -1496.0, vP.z);
  if (gone > 0.0 && gone >= hash2(gl_FragCoord.xy)) discard;
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  float far = length(vP - cameraPosition), px = max(far * 0.0010, 0.0006);
  bool close = far < 60.0;
  vec4 m = about(vP.xz);
  vec3 albedo = vec3(0.02), glow = vec3(0.0);
  float coat = 0.0, glass = 0.0, hole = 0.0, brushed = 0.0, front = 0.0, snowy = 1.0;
  if (vKind == 0) {
    // The last module is the first one turned round.
    vec3 q = vModule == 4 ? vec3(-vAt.x, vAt.y, -vAt.z) : vAt;
    bool cab = vModule == 0 || vModule == 4, hung = vModule == 1 || vModule == 3;
    float open = vAt.x > 0.0 ? vState.x : 0.0, H = HALF[vModule];
    vec2 s = q.zy;
    albedo = mix(vec3(0.66, 0.67, 0.68), vec3(0.50, 0.51, 0.53), smoothstep(2.40, 2.44, q.y));
    brushed = 0.5;
    coat = 0.8;
    float lime = smoothstep(2.62 - px, 2.62 + px, q.y);
    if (cab) lime = max(lime, cover(1.06 + 0.42 * smoothstep(1.25, 0.25, q.y) - 0.16 * smoothstep(1.4, 2.6, q.y) - q.z, px));
    albedo = mix(albedo, LIME, lime);
    brushed *= 1.0 - lime;
    float deck = smoothstep(0.45, 0.55, vDeck);
    albedo = mix(albedo, vec3(0.10, 0.105, 0.11), deck);
    coat *= 1.0 - deck;

    // Joints between panels.
    float seams = min(abs(q.y - 2.615), abs(q.y - 0.56) + step(cab ? 0.9 : 9.0, q.z));
    seams = min(seams, abs(q.y - 1.02) + (cab && q.z > 0.9 ? 1.0 : 0.0));
    if (q.y > 2.64) seams = min(seams, abs(abs(q.z) - H * 0.36));
    albedo *= 1.0 - 0.75 * cover(seams - 0.005, px) * min(1.0, 0.012 / px);

    // The band of windows: black from end to end, with the panes in it.
    float from = 0.42 - H, to = cab ? -0.40 : H - 0.42;
    float band = cover(slab(s, vec2((from + to) * 0.5, 1.73), vec2((to - from) * 0.5, 0.70), 0.10), px);
    float panes = cab ? min(slab(s, vec2(-2.90, 1.73), vec2(0.72, 0.62), 0.07), slab(s, vec2(-1.28, 1.73), vec2(0.80, 0.62), 0.07))
      : hung ? slab(s, vec2(0.0, 1.73), vec2(1.00, 0.62), 0.07) : slab(vec2(abs(s.x), s.y), vec2(0.84, 1.73), vec2(0.78, 0.62), 0.07);
    float ink = band;
    glass = cover(panes, px);
    // Doors: two leaves that part, or one that slides back, over the outside of the wall.
    if (cab || hung) {
      float centre = cab ? 0.30 : 1.75, u = cab ? s.x - centre : abs(s.x) - centre, wide = cab ? 0.46 : 0.67;
      float frame = cover(slab(vec2(u, s.y), vec2(0.0, 1.38), vec2(wide + 0.035, 1.075), 0.05), px);
      ink = max(ink, frame);
      glass *= 1.0 - frame;
      hole = open > 0.01 ? cover(slab(vec2(u, s.y), vec2(0.0, 1.38), vec2(wide, 1.04), 0.03), px) : 0.0;
      float slid = open * (cab ? 0.88 : 0.64), l = cab ? u + slid : abs(u) - slid - wide * 0.5, half_ = cab ? wide : wide * 0.5;
      float leaf = cover(slab(vec2(l, s.y), vec2(0.0, 1.38), vec2(half_ - 0.006, 1.045), 0.03), px);
      float light = cover(slab(vec2(l, s.y), vec2(0.0, 1.44), vec2(half_ - 0.085, 0.90), 0.06), px);
      hole *= 1.0 - leaf;
      ink = max(ink, leaf);
      glass = mix(glass, light, leaf);
      // Rubber down the middle, the lit button, the line of light over whoever gets on.
      float button = length(vec2(l - half_ + 0.045, s.y - 1.32)) - 0.028;
      glow += (open > 0.5 ? vec3(0.1, 0.9, 0.2) : vec3(0.9, 0.55, 0.08)) * cover(button, px) * leaf * 0.9;
      glow += LAMPS * 1.1 * open * cover(slab(vec2(u, s.y), vec2(0.0, 2.435), vec2(wide, 0.016), 0.01), px) * min(1.0, 0.032 / px);
    }
    if (cab && q.z > 0.9) {
      // The driver's side window, that leans with the nose.
      float w = max(max(1.34 - q.z, q.z - (3.10 - 0.44 * (q.y - 1.2))), abs(q.y - 1.80) - 0.56);
      float side = cover(w, px);
      ink = max(ink, side);
      glass = max(glass, side * cover(w + 0.045, px));
      if (q.z > 2.2) {
        float x = abs(q.x), reach = 0.90 + 0.10 * smoothstep(1.2, 2.1, q.y) - 0.16 * smoothstep(2.45, 2.95, q.y);
        float screen = slab(vec2(x, q.y), vec2(0.0, 2.01), vec2(reach, 0.92), 0.16);
        // Only what looks forward: the roof behind it is lime again.
        front = cover(screen, px) * step(2.25, q.z);
        ink = max(ink, front);
        glass = max(glass * (1.0 - front), front * smoothstep(1.38 - px, 1.38 + px, q.y) * smoothstep(2.74 + px, 2.74 - px, q.y));
        float sign_ = cover(slab(vec2(x, q.y), vec2(0.0, 2.56), vec2(0.60, 0.115), 0.02), px);
        glass *= 1.0 - sign_;
        glow += vec3(1.0, 0.42, 0.03) * lettering(vec2(q.x + 0.12, q.y - 2.47), px) * sign_ * 1.7;
        // Lamps: white ahead, red behind, each in its bowl.
        vec2 lamp = vec2(x - 0.70, q.y - 0.90 - 0.10 * (x - 0.70));
        float bowl = cover(slab(lamp, vec2(0.0), vec2(0.165, 0.075), 0.07), px) * step(2.9, q.z), red = cover(slab(vec2(x, q.y), vec2(0.60, 1.235), vec2(0.13, 0.040), 0.035), px) * front;
        albedo = mix(albedo, vec3(0.05), cover(slab(lamp, vec2(0.0), vec2(0.19, 0.098), 0.09), px) * step(2.9, q.z));
        float facing = max(dot(N, -V), 0.0);
        if (vModule == 0) glow += vec3(1.0, 0.95, 0.86) * bowl * (0.16 + 4.2 * facing * facing * (0.12 + 0.88 * smoothstep(0.062, 0.018, length(vec2(abs(lamp.x) - 0.078, lamp.y)))));
        else glow += vec3(1.0, 0.025, 0.012) * red * (1.3 + 4.5 * vState.y) * (0.4 + 0.6 * facing);
        albedo = mix(albedo, vec3(0.20, 0.008, 0.006), red);
        // The bumper stands out under a dark slot.
        albedo = mix(albedo, vec3(0.015), cover(slab(vec2(x, q.y), vec2(0.0, 0.625), vec2(0.86, 0.018), 0.015), px) * step(3.0, q.z) * min(1.0, 0.036 / px));
      }
    }
    glass *= 1.0 - deck;
    albedo = mix(albedo, vec3(0.012, 0.012, 0.013), ink);
    brushed *= 1.0 - ink;
    coat = mix(coat, 1.0, ink);
    snowy = 1.0 - ink;
    if (q.y < 0.31) { albedo *= 0.35; coat *= 0.3; }
  } else if (vKind == 1) {
    // Bellows: grey pleats, black in their folds.
    float pleat = vAt.z * 11.0, fold = sin(pleat * 6.2832);
    vec3 along = normalize(cross(vec3(0.0, 1.0, 0.0), N) + vec3(1e-4));
    N = normalize(N + along * cos(pleat * 6.2832) * 0.7 * (1.0 - smoothstep(0.006, 0.03, px)));
    albedo = vec3(0.23, 0.235, 0.24) * mix(0.35 + 0.65 * smoothstep(-0.9, 0.3, fold), 0.75, smoothstep(0.006, 0.03, px));
  } else if (vKind == 2) { albedo = vec3(0.014); snowy = 0.0; }
  else if (vKind == 3) {
    vec2 g = abs(fract(vAt.xz * vec2(5.0, 14.0)) - 0.5);
    albedo = vec3(0.30, 0.31, 0.32) * (close ? 0.6 + 0.4 * step(0.18, g.y) : 0.85);
  } else { albedo = vec3(0.055, 0.057, 0.06); coat = 0.3; snowy = 0.0; }

  // Grey slush thrown up along the skirts, and a season's dust higher up.
  float rough = close ? noise(vec2(vAt.z * 2.3 + vState.w * 31.0 + float(vModule) * 7.0, vAt.y * 5.0)) : 0.5;
  float mud = vKind == 0 ? smoothstep(0.95, 0.20, vAt.y + (rough - 0.5) * 0.4) * 0.42 : 0.0;
  albedo = mix(albedo, vec3(0.095, 0.085, 0.074), mud * (1.0 - 0.6 * glass));
  coat *= 1.0 - 0.8 * mud;
  brushed *= 1.0 - mud;

  // Dirty water has run down it, and the wind of its going has combed it.
  if (vKind == 0 && close) albedo *= 1.0 - 0.20 * (1.0 - 0.7 * glass) * smoothstep(0.52, 0.78, noise(vec2(vAt.z * 9.0 + float(vModule) * 5.0, vAt.y * 0.55 + vAt.z * 0.4))) - 0.10 * smoothstep(0.45, 0.8, noise(vec2(vAt.z * 1.3, vAt.y * 3.1) + 7.0));

  // Snow on the roof, thin where the wind of its going takes it.
  float lie = N.y + (close ? (noise(vP.xz * 2.3) - 0.5) * 0.34 + (noise(vAt.xz * 9.0) - 0.5) * 0.12 : 0.0);
  float snow = smoothstep(0.62, 0.78, lie) * snowy * uSnow;
  if (snow > 0.01) {
    if (close) N = normalize(N + vec3(noise(vP.xz * 9.0) - 0.5, 0.0, noise(vP.zx * 9.0 + 7.0) - 0.5) * 0.7 * snow);
    albedo = mix(albedo, vec3(0.70, 0.74, 0.82), snow * 0.94);
    coat *= 1.0 - snow;
    brushed *= 1.0 - snow;
  }

  // The lamps are to the side the light grows towards.
  vec3 L = vec3(0.0, 1.0, 0.0);
  if (far < 140.0) {
    float east = about(vP.xz + vec2(3.0, 0.0)).r - about(vP.xz - vec2(3.0, 0.0)).r, south = about(vP.xz + vec2(0.0, 3.0)).r - about(vP.xz - vec2(0.0, 3.0)).r;
    L = normalize(vec3(east, 0.16 + 0.35 * m.r, south));
  }
  float under = mix(0.35, 1.0, smoothstep(0.0, 0.8, vAt.y + 0.35 * N.y));
  vec3 light = m.rgb * upWall(vP.y) * (0.42 + 0.14 * N.y + 0.62 * max(dot(N, L), 0.0)) + uSkyLight * m.a * (0.55 + 0.5 * N.y);
  light = light * under + beam(vP) * max(dot(normalize(uBeam.xyz - vP), N), 0.0);
  vec3 color = albedo * light;

  float shine = max(coat, glass);
  vec3 outside = vec3(0.0), d = normalize(vAt - vEye);
  if (glass > 0.01 || hole > 0.01) {
    if (vKind == 0 && front > 0.5) {
      vec3 at = vModule == 4 ? vec3(-vAt.x, vAt.y, -vAt.z) : vAt, way = vModule == 4 ? vec3(-d.x, d.y, -d.z) : d;
      color = mix(color, close ? cabin(at, way, street(vP, V, true), px) : vec3(0.05, 0.055, 0.052), glass);
    } else {
      bool drivers = (vModule == 0 && vAt.z > 0.9) || (vModule == 4 && vAt.z < -0.9);
      vec3 inside;
      if (drivers) inside = vec3(0.016, 0.018, 0.020) + LAMPS * 0.10 * smoothstep(1.9, 1.3, abs(vAt.z));
      else if (close) inside = saloon(vAt, d, street(vP, V, true), px);
      else inside = LAMPS * (0.13 + 0.26 * noise(vec2(vAt.z * 1.7 + float(vModule) * 5.0, vAt.y * 1.5)) + 0.22 * smoothstep(1.9, 2.3, vAt.y));
      // Breath on the panes, from below.
      float mist = drivers || !close ? 0.0 : 0.05 + 0.5 * smoothstep(0.42, 0.75, noise(vec2(vAt.z * 1.1 + vState.w * 9.0 + float(vModule) * 3.0, vAt.y * 1.3)) + 0.30 * smoothstep(1.6, 1.0, vAt.y) - 0.12);
      color = mix(color, mix(inside, LAMPS * 0.16, mist) * vec3(0.66, 0.70, 0.68), glass);
      color = mix(color, inside, hole);
    }
  }
  shine *= 1.0 - hole;
  if (shine > 0.02) {
    vec3 R = reflect(V, N);
    float back = (0.050 + 0.90 * pow(1.0 - max(-dot(V, N), 0.0), 5.0)) * shine;
    vec3 seen = street(vP, R, close) * under;
    color += brushed * albedo * seen * 0.55 + back * seen;
  }
  color += glow * (1.0 - snow);
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** On the ground, under and beside it: its shadow, the light of its windows and lamps, and all of it again in the wet. */
export const GLOW_VERTEX = /* glsl */ `
${PLACING}
attribute vec4 aLie0; // how high the ground is under each cross section, the first one farthest ahead
attribute vec4 aLie1;
attribute vec4 aLie2;
attribute vec4 aLie3; // two stretches of grass, from and to; the other way round, only outside the rails
flat varying vec4 vGrass;
varying vec3 vP;
varying vec2 vAt;
varying vec2 vSide;
flat varying vec4 vState;
void main() {
  // position: x to its left, y which cross section, z how far past the end it goes
  int k = int(position.y + 0.5);
  vec3 p = vec3(position.x, 0.0, 0.0), w, side = vec3(1.0, 0.0, 0.0);
  float along = 16.2;
  if (k == 0) { w = put(aM0, p + vec3(0.0, 0.0, HALF[0] + position.z)); side = turned(aM0, side); along += position.z; }
  else if (k == 5) { w = put(aM4, p - vec3(0.0, 0.0, HALF[4] + position.z)); side = turned(aM4, side); along = -along - position.z; }
  else {
    vec4 a = module_(k - 1), b = module_(k);
    w = (put(a, p - vec3(0.0, 0.0, HALF[k - 1])) + put(b, p + vec3(0.0, 0.0, HALF[k]))) * 0.5;
    side = turned(a, side) + turned(b, side);
    for (int i = 0; i < k; i++) along -= HALF[i] * 2.0;
  }
  int row = gl_VertexID / 3;
  w.y = row < 4 ? aLie0[row] : row < 8 ? aLie1[row - 4] : aLie2[row - 8];
  vGrass = aLie3;
  vP = w + vec3(0.0, 0.012, 0.0);
  vAt = vec2(p.x, along);
  vSide = normalize(side.xz);
  vState = aState;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`
export const GLOW_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec2 vAt; // metres to its left, metres ahead of its middle
varying vec2 vSide;
flat varying vec4 vState;
flat varying vec4 vGrass;
const vec3 LAMPS = vec3(0.92, 1.0, 0.94);
/** How much light comes out of its side there: more by an open door. */
float lit(float along, float hand) {
  float a = abs(along), doors = min(abs(abs(a - 5.05) - 1.75) - 0.35, abs(a - 12.4) - 0.2);
  return smoothstep(12.9, 11.5, a) * (0.75 + 0.25 * noise(vec2(along * 1.3, hand + vState.w * 40.0))) + (hand > 0.0 ? 2.2 * vState.x * smoothstep(0.7, 0.0, doors) : 0.0);
}
/** Whether it is grass there. */
float grassy(vec2 run, vec2 at) { return smoothstep(-0.12, 0.12, at.y - min(run.x, run.y)) * smoothstep(-0.12, 0.12, max(run.x, run.y) - at.y) * (run.x > run.y ? step(1.42, abs(at.x)) : 1.0); }
void main() {
  float far = length(vP - cameraPosition), wide = abs(vAt.x), hand = sign(vAt.x);
  // Grass takes the light in its own colour and gives nothing back like the wet does.
  float grass = max(grassy(vGrass.xy, vAt), grassy(vGrass.zw, vAt)), slick = 1.0 - grass;
  vec2 d = vec2(wide - 1.02, abs(vAt.y) - 15.9);
  float out_ = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  float shadow = 0.88 * smoothstep(0.75, -0.2, out_);
  float ground = mix(0.10, 0.23, smoothstep(0.40, 0.66, fbm(vP.xz * 0.55)));
  vec3 light = vec3(0.0);
  float beside = max(wide - 1.15, 0.0);
  if (wide > 1.0) light += LAMPS * lit(vAt.y, hand) * ground * 0.19 * smoothstep(0.0, 0.7, beside) * exp(-beside * 0.75);
  float ahead = vAt.y - 16.2, behind = -vAt.y - 16.2;
  if (ahead > 0.0) {
    float w = 0.34 + 0.16 * ahead;
    vec2 x = vec2(vAt.x - 0.7, vAt.x + 0.7) / w;
    light += vec3(1.0, 0.95, 0.86) * (exp(-x.x * x.x) + exp(-x.y * x.y)) * smoothstep(0.1, 2.4, ahead) / (1.0 + ahead * ahead * 0.035) * ground * 0.45;
  } else if (behind > 0.0) light += vec3(1.0, 0.03, 0.015) * exp(-vAt.x * vAt.x * 0.7 - behind * 0.8) * smoothstep(0.0, 0.6, behind) * ground * (0.14 + 0.36 * vState.y);
  light *= mix(vec3(1.0), vec3(0.50, 0.85, 0.21), grass);
  // The wet gives the side of it back: up along the mirrored ray to where it meets the glass.
  vec3 V = (vP - cameraPosition) / far;
  float toSide = dot(V.xz, vSide), s = (hand * 1.2 - vAt.x) / (abs(toSide) < 1e-3 ? 1e-3 : toSide);
  if (wide > 1.2 && s > 0.0 && far < 160.0 && slick > 0.0) {
    float height = -V.y * s, along = vAt.y + dot(V.xz, vec2(-vSide.y, vSide.x)) * s, soft = 0.10 + 0.10 * s;
    float ripple = noise(vP.xz * 3.7), panes = smoothstep(1.05 - soft, 1.05 + soft, height) * smoothstep(2.4 + soft, 2.4 - soft, height), roof = smoothstep(2.6 - soft, 2.6 + soft, height) * smoothstep(3.1 + soft, 3.1 - soft, height);
    float fres = 0.035 + 0.93 * pow(1.0 - max(-V.y, 0.0), 5.0), wet = smoothstep(0.30, 0.62, ripple * 0.5 + 0.5 * fbm(vP.xz * 0.17 + 9.0));
    vec4 m = streetLight(vP.xz);
    light += slick * fres * wet * smoothstep(16.6, 15.6, abs(along)) * (LAMPS * panes * lit(along, hand) * 0.11 + vec3(0.40, 0.57, 0.02) * roof * m.rgb * 0.4 + m.rgb * 0.06);
  }
  // Each lamp drawn out towards whoever looks at it.
  if (far < 140.0 && slick > 0.0) {
    vec2 forward = vec2(-vSide.y, vSide.x), flat_ = vP.xz - cameraPosition.xz;
    vec2 way = normalize(vec2(dot(flat_, vSide), dot(flat_, forward)));
    float height = cameraPosition.y - vP.y, reach = length(flat_);
    bool nose = ahead > 0.0 && way.y <= 0.0, tail = behind > 0.0 && way.y > 0.0;
    if (nose || tail) for (int i = 0; i < 2; i++) {
      vec2 to = vec2((i == 0 ? 1.0 : -1.0) * (nose ? 0.70 : 0.60), nose ? 16.1 : -16.1) - vAt;
      float along = dot(to, way), off = to.x * way.y - to.y * way.x, ideal = (nose ? 0.90 : 1.24) * reach / max(height, 0.3);
      float streak = exp(-off * off * 40.0) * exp(-pow((along - ideal) / (0.45 + ideal * 0.7), 2.0)) * smoothstep(0.05, 0.6, along) * (0.35 + 0.65 * noise(vP.xz * 3.7));
      streak *= 0.05 + 0.95 * pow(1.0 - height / length(vec2(height, reach)), 3.0);
      light += slick * streak * (nose ? vec3(1.0, 0.95, 0.86) * 0.55 : vec3(1.0, 0.03, 0.015) * (0.20 + 0.45 * vState.y));
    }
  }
  light *= smoothstep(5.0, 4.0, wide) * smoothstep(0.0, 2.5, 18.0 - ahead) * smoothstep(0.0, 1.5, 6.0 - behind) * smoothstep(-1496.0, -1478.0, vP.z);
  gl_FragColor = vec4(light * exp(-far * uFogDensity) * 1.6, shadow * smoothstep(-1496.0, -1478.0, vP.z));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
