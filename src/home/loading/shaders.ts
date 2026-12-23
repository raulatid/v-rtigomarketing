/** What `show.ts` draws with. Every picture has its first row at the top, so `y` goes down here. */
import { BENDS as KEYS } from './swarm'

const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** In metres. Past what is built, as good as infinite. */
float metres(float v) { return v > 0.985 ? 60000.0 : 60.0 * exp2(6.6438562 * v); }
const vec3 GOLD = vec3(1.0, 0.62, 0.24);
/** Seconds a light takes from the river to its place. */
const float FALL = 1.05;
uniform float uHorizon;
/** What the night has left of each colour, written into the dark plate by plates.py: divided by it, the town has its evening sky again. */
vec3 night(float y) { float d = (y - uHorizon) / 0.12; return mix(vec3(0.17, 0.30, 0.54), vec3(0.62, 0.95, 1.30), exp(-d * d)); }
`

export const FULL = /* glsl */ `#version 300 es
out vec2 vAt;
void main() {
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(vAt.x * 2.0 - 1.0, 1.0 - vAt.y * 2.0, 0.0, 1.0);
}
`

/**
 * Once, before anything: the map as the picture wants it. The order knows only which lamp each point belongs to, and
 * read as it is every pool of light would end in a cut: this spreads it some metres over whatever stands as far away
 * as the point itself. Red, the order; green, how far.
 */
export const SOFTEN = /* glsl */ `${COMMON}
uniform sampler2D uMap; // above, when each point lights; below, how far it is
uniform vec2 uMapSize, uTan;
in vec2 vAt;
out vec4 oWhen;
float rowAt(float y) { return clamp(y * uMapSize.y, 0.5, uMapSize.y - 0.5) * 0.5 / uMapSize.y; }
void main() {
  // Drawn upside down: what is read as a picture is written as one.
  vec2 at = vec2(vAt.x, 1.0 - vAt.y);
  float away = texture(uMap, vec2(at.x, 0.5 + rowAt(at.y))).r, order = texture(uMap, vec2(at.x, rowAt(at.y))).r;
  float sum = order, weight = 1.0, turn = 6.2832 * hash(floor(at * uMapSize));
  float wide = clamp(11.0 * uMapSize.y / (2.0 * uTan.y * metres(away)), 1.5, 40.0);
  for (int i = 0; i < 32; i++) {
    float angle = turn + float(i) * 2.39996, reach = sqrt((float(i) + 0.5) / 32.0);
    vec2 there = at + vec2(cos(angle), sin(angle)) * reach * wide / uMapSize;
    if (there != clamp(there, 0.0, 1.0)) continue;
    float w = (1.0 - 0.7 * reach) * exp(-abs(texture(uMap, vec2(there.x, 0.5 + rowAt(there.y))).r - away) * 30.0);
    sum += texture(uMap, vec2(there.x, rowAt(there.y))).r * w;
    weight += w;
  }
  oWhen = vec4(sum / weight, away, 0.0, 1.0);
}
`

export const PICTURE = /* glsl */ `${COMMON}
uniform sampler2D uLit, uDusk, uWhen, uAges;
uniform mat3 uFrom, uTo; // the plate's x, y and -1 to the world, and back, for where the eye is and for where the plate was taken
uniform vec3 uEye, uPlate, uMoved; // where the eye is, where the plate was taken from, and from there to the eye
uniform vec2 uTan, uCover, uTexels;
uniform float uTime, uReady, uCalled, uDark, uMoon, uSwarm, uWave, uDone;
in vec2 vAt;
out vec4 oColor;

vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec2 onPlate(vec3 p) { vec3 e = uTo * p; return vec2(0.5) + vec2(0.5, -0.5) * e.xy / (-e.z * uTan); }

void main() {
  vec2 seen = 0.5 + (vAt - 0.5) * uCover;
  vec3 way = normalize(uFrom * vec3((seen.x * 2.0 - 1.0) * uTan.x, (1.0 - seen.y * 2.0) * uTan.y, -1.0));
  // Where the plate has what this ray meets: a guess, and two better ones.
  float along = dot(uMoved, way);
  vec2 at = seen, when = texture(uWhen, at).rg;
  for (int i = 0; i < 2; i++) { at = onPlate(uMoved + way * max(metres(when.g) - along, 1.0)); when = texture(uWhen, at).rg; }
  vec3 ground = uEye + way * max(metres(when.g) - along, 1.0);
  at = onPlate(ground - uPlate);

  mediump vec3 dusk = texture(uDusk, at).rgb, day = dusk / night(at.y);
  mediump float open = smoothstep(0.93, 0.985, when.g), town = length(ground.xz);
  // The lights that turn round the tower shine on what is under them: on the snow of the roofs and on the tower itself.
  mediump float near = max(town - 52.0, 0.0) / 95.0;
  mediump vec3 shine = day * GOLD * uSwarm * (1.0 - open) / (1.0 + near * near * near) * mix(1.0, 0.5, clamp(ground.y / 90.0, 0.0, 1.0));
  // The moon is awake before anything else.
  mediump vec3 color = dusk * mix(uDark, uMoon, open * smoothstep(0.02, 0.4, dusk.g)) + shine;

  if (uReady > 0.0) {
    mediump vec3 lit = texture(uLit, at).rgb, around = textureLod(uLit, at, 3.2).rgb;
    const vec3 EYE = vec3(0.3, 0.6, 0.1);
    mediump float self = dot(lit, EYE), ring = dot(around, EYE), plain = dot(day, EYE);
    // A window or a bulb stands out from its wall, and has somebody else at the switch.
    mediump float bulb = smoothstep(0.25, 0.6, (self - ring * 1.1) / (self + 0.003)), whim = hash(floor(at * uTexels / 5.0));
    // How much of it is a lamp's doing: that comes first, and what only stands there comes out of the dark behind it.
    mediump float lamp = smoothstep(0.15, 1.1, (self - plain) / (plain + 0.004));
    float age = texture(uAges, vec2((when.r * 255.0 + 0.5) / 256.0, 0.5)).r - FALL * 0.86;
    mediump float mine = max(age - bulb * whim * 0.5, 0.0), on = smoothstep(0.0, mix(0.7, 0.16, bulb), mine), fresh = exp(-mine * 1.6);
    // Were the load to stop here, the town would end in shade and not in a line.
    mediump float seenBy = smoothstep(0.0, 2.4, age) * smoothstep(0.0, 0.42, uCalled - when.r) * 0.82;
    // It burns gold before it has its own colour, a little too much before it settles; and a window is never quite still.
    mediump vec3 burn = mix(lit, GOLD * self * 1.7, fresh * 0.85) * (1.0 + 0.8 * fresh) * (1.0 + 0.22 * bulb * (1.0 - fresh) * sin(uTime * (1.3 + 2.2 * whim) + whim * 40.0));
    // Past the last street everything is for the wave.
    mediump float built = 1.0 - smoothstep(0.74, 0.83, when.g);
    color = mix(color, mix(mix(color, lit, seenBy), burn, lamp * on), step(0.0001, age) * built);
    // What the wave has passed is the city as it will be seen; where it is, everything it touches lights up.
    mediump float done = open > 0.5 ? uDone : uWave <= 0.0 ? 0.0 : mix(smoothstep(1.3, 0.75, town / uWave), uDone, smoothstep(0.55, 0.78, when.g));
    mediump float front = (town - uWave) / (uWave * 0.2 + 12.0), crest = uWave > 0.0 ? exp(-front * front) * (1.0 - open) * (1.0 - uDone) : 0.0;
    color = mix(color, lit, done) + lit * (0.35 + 1.9 * lamp) * vec3(1.0, 0.74, 0.42) * crest;
  }
  oColor = vec4(encode(color) + (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 200.0, 1.0);
}
`

/**
 * A light, where it is and where it was a moment ago: what is drawn is the stroke between the two, as a camera would
 * have it. It runs down the river until the load calls it; then it leaves it by a curve, always onwards round the
 * tower, and comes to rest in its place.
 */
export const LIGHT = /* glsl */ `${COMMON}
layout(location = 0) in vec4 aPlace; // where it lands, and its step in the order
layout(location = 1) in vec4 aTone; // its colour, and a chance of its own
uniform sampler2D uWhen, uAges;
uniform mat3 uBack; // from the world to the eye
uniform vec3 uEye;
uniform vec2 uTan, uCover, uPixels;
uniform vec4 uRiver[${KEYS}];
uniform float uClock, uShutter, uGrain, uWave, uTown, uThin, uFar, uGlow;
out vec3 vTone;
out vec2 vAt; // on the stroke, in pixels
flat out vec3 vShape; // half its length, how thick, how far out of focus

float flow(float c) { return 0.105 * c + 1.0 * (1.0 - exp(-c * 1.75)); }
vec4 river(float f) {
  float at = clamp(f, 0.0, 1.0) * float(${KEYS - 1}), t = fract(at);
  int i = min(int(at), ${KEYS - 2});
  if (i == ${KEYS - 2} && at >= float(${KEYS - 1})) t = 1.0;
  vec4 a = uRiver[max(i - 1, 0)], b = uRiver[i], c = uRiver[i + 1], d = uRiver[min(i + 2, ${KEYS - 1})];
  vec4 p = 0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t + (3.0 * b - 3.0 * c + d - a) * t * t * t);
  // Whoever is past its end goes on round the tower.
  p.y += max(f - 1.0, 0.0) * 25.0;
  return p;
}
/** Metres from the tower, angle and height, somewhere across the river: most of it in strands that wind round each other. */
vec3 across(float f, vec4 seed) {
  vec4 p = river(f);
  // With fewer of them left it is a thinner river, not a poorer one.
  p.w *= uThin;
  float strand = floor(seed.x * 6.0), stray = step(0.88, seed.y);
  float turn = strand * 1.0472 + f * 17.0 + (seed.z - 0.5) * 0.9, off = p.w * (0.72 + 0.5 * (seed.w - 0.5));
  turn = mix(turn, seed.z * 6.2832 + f * 5.0, stray);
  off = mix(off, p.w * (0.4 + 2.4 * seed.w), stray);
  return vec3(max(exp(p.x) + cos(turn) * off, 3.0), p.y, max(p.z + sin(turn) * off * 0.75, 4.0));
}
vec3 stand(vec3 q) { return vec3(q.x * cos(q.y), q.z, q.x * sin(q.y)); }

void main() {
  vec4 seed = fract(aTone.w * vec4(1.0, 37.31, 113.7, 389.9) + vec4(0.0, 0.13, 0.57, 0.79));
  float start = fract(float(gl_InstanceID) * 0.61803398875) - 1.0;
  float age = texelFetch(uAges, ivec2(int(aPlace.w * 255.0 + 0.5), 0), 0).r;
  float falls = FALL * (0.78 + 0.3 * seed.y);
  bool called = age >= 0.0 && uTown > 0.0;

  // --- Where it was when it was called, or now ------------------------------------------------
  float then = called ? uClock - age : uClock, passed = start + flow(then);
  bool entered = passed > 0.0;
  float f0 = entered ? fract(passed) : 0.0;
  float home = atan(aPlace.z, aPlace.x), apart = max(length(aPlace.xz), 1.0);
  float leaves = across(f0, seed).y;
  // Its place is ahead of it, never behind: no light turns back.
  float ahead = leaves + 0.5 + mod(home - leaves - 0.5, 6.2832);
  vec2 dots[2];
  float depth = 1.0, share = 0.0;
  vec3 eyed;
  for (int k = 0; k < 2; k++) {
    float back = k == 0 ? 0.0 : uShutter;
    vec3 q = across(f0 + (called ? flow(uClock - back) - flow(then) : flow(uClock - back) - flow(uClock)), seed);
    if (called) {
      float e = clamp((age - back) / falls, 0.0, 1.0), s = e * e * e * (e * (e * 6.0 - 15.0) + 10.0), soft = 1.0 - (1.0 - e) * (1.0 - e);
      if (k == 0) share = e;
      // Out by ratios, round as it goes, up a little and then down onto its place.
      float reach = exp(mix(log(q.x), log(apart), s));
      q = vec3(reach, mix(q.y, ahead, mix(s, soft * soft, 0.35)), mix(q.z, aPlace.y, s) + (16.0 + 0.085 * abs(apart - q.x)) * 4.0 * e * (1.0 - e) * (1.0 - e));
    }
    vec3 e3 = uBack * (stand(q) - uEye);
    if (k == 0) { depth = -e3.z; eyed = e3; }
    dots[k] = e3.xy / (uTan * uCover * max(-e3.z, 1.0));
  }
  // --- How it looks from here --------------------------------------------------------------------
  float light = entered ? smoothstep(0.0, 0.06, f0) * (1.0 - smoothstep(0.97, 1.0, f0)) : 0.0;
  if (called) light = mix(light, 1.0, smoothstep(0.0, 0.3, share));
  light *= mix(uGlow, 1.0, smoothstep(0.1, 0.8, share));
  float rest = called ? max(age - falls, 0.0) : 0.0;
  // Landed, it flares a little and gives its place over to the light of the picture.
  light *= (1.0 + 0.9 * exp(-rest * 7.0) * step(1.0, share)) * (1.0 - smoothstep(0.25, 1.25, rest));
  float town = length(aPlace.xz);
  if (uWave > 0.0) light *= smoothstep(0.85, 1.15, town / uWave);
  vec2 at = vec2(0.5) + vec2(0.5, -0.5) * eyed.xy / (max(depth, 1.0) * uTan);
  light *= smoothstep(26.0, 60.0, depth) * step(depth * 0.985 - 6.0, metres(texture(uWhen, clamp(at, 0.0, 1.0)).g));
  if (light < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  float perMetre = uPixels.y * 0.5 / (uTan.y * uCover.y * max(depth, 1.0));
  float heft = 0.13 + 0.42 * seed.w * seed.w * seed.w * seed.w + (called ? 0.26 * share : 0.0);
  float wanted = heft * perMetre, thick = max(wanted, 0.62 * uGrain);
  // Only what passes near the lens is out of focus, and it is a disc, as through a real one. What lands is as sharp as the town.
  float blur = min(max(225.0 / max(depth, 1.0) - 1.0, 0.0) * 4.2, 0.0075 * uPixels.y / uGrain) * uGrain * (0.55 + 0.9 * seed.z) * (1.0 - smoothstep(0.3, 0.85, share));
  // Of those, only some: they are the lens, not the light.
  if (blur > 1.6 * uGrain) light *= step(0.62, seed.x + 0.4 * smoothstep(4.0, 8.0, blur / uGrain));
  float whole = thick + blur;
  light *= min(1.0, wanted / thick * 1.4 + 0.4) * pow(thick / whole, 0.72) * (0.42 + 1.1 * seed.y * seed.y * seed.y);
  vec2 now = dots[0] * uPixels * 0.5, was = dots[1] * uPixels * 0.5, step_ = now - was;
  // The same light all along the river: far away, where it comes straight at the eye, it would gather in a knot.
  float pace = length(step_) / (max(flow(uClock) - flow(uClock - uShutter), 1e-5) * uPixels.y);
  if (!called) light *= mix(mix(0.22, 1.0, smoothstep(0.1, 0.75, pace)), 1.0, smoothstep(0.24, 0.36, f0));
  // What is out of focus stays a disc.
  float dim = smoothstep(0.7, 2.2, blur / uGrain), half_ = min(length(step_) * 0.5, 70.0 * uGrain) * (1.0 - dim);
  vec2 dir = half_ > 0.01 ? normalize(step_) : vec2(1.0, 0.0);
  light /= 1.0 + half_ / whole * 0.42;
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, room = vec2(half_, 0.0) + mix(whole * 2.7, whole, dim) + 1.0;
  vAt = corner * room;
  vec2 pixel = now - dir * half_ + dir * vAt.x + vec2(-dir.y, dir.x) * vAt.y;
  gl_Position = vec4(pixel / (uPixels * 0.5), min(depth / uFar, 0.999) * 2.0 - 1.0, 1.0);
  vShape = vec3(half_, whole, dim);
  // Moonlight when it sets out, gold by the time it gets here.
  float cold = called ? 0.0 : 1.0 - smoothstep(0.04, 0.3, f0);
  vec3 tone = mix(mix(vec3(1.0, 0.52, 0.16), vec3(1.0, 0.76, 0.38), seed.x), vec3(0.78, 0.84, 1.0), cold * 0.7);
  vTone = mix(tone, aTone.rgb, called ? smoothstep(0.5, 1.0, share) : 0.0) * light;
}
`
export const STROKE = /* glsl */ `#version 300 es
precision highp float;
in vec3 vTone;
in vec2 vAt;
flat in vec3 vShape;
out vec4 oColor;
void main() {
  // A comet: thinner and dimmer towards where it comes from.
  float along = smoothstep(-1.0, 1.0, vAt.x / (vShape.x + vShape.y)), drawn = smoothstep(0.5, 3.0, vShape.x / vShape.y);
  float d = length(vec2(max(abs(vAt.x) - vShape.x, 0.0), vAt.y)) / (vShape.y * mix(1.0, 0.45 + 0.55 * along, drawn));
  float point = exp(-d * d * 3.6) + 0.075 * exp(-d * d * 0.6), lens = smoothstep(1.0, 1.0 - 1.6 / vShape.y, d) * (0.62 + 0.38 * smoothstep(0.55, 0.97, d));
  float a = mix(point, lens, vShape.z);
  a *= mix(1.0, 0.15 + 1.1 * along * along, drawn);
  oColor = vec4(vTone * a + vec3(1.0, 0.9, 0.7) * point * point * (1.0 - vShape.z) * vTone.r * vTone.r * 0.4, 0.0);
}
`

/** The number, standing in the air over the tower: it hides what is behind it, and what passes in front goes over it. */
export const FIGURE = /* glsl */ `#version 300 es
uniform vec4 uCell; // left, top, wide and high, in pixels
uniform vec4 uGlyph; // the same in its sheet, 0 to 1
uniform vec2 uPixels;
uniform float uDepth;
out vec2 vSheet;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1), at = uCell.xy + corner * uCell.zw;
  vSheet = uGlyph.xy + corner * uGlyph.zw;
  gl_Position = vec4(at.x / uPixels.x * 2.0 - 1.0, 1.0 - at.y / uPixels.y * 2.0, uDepth, 1.0);
}
`
export const INK = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uSheet;
uniform float uShown;
in vec2 vSheet;
out vec4 oColor;
void main() {
  float a = texture(uSheet, vSheet).a * uShown;
  if (a < 0.02) discard;
  oColor = vec4(vec3(a), a);
}
`

/** The city's own snowfall (`SNOW_VERTEX` in `glsl.ts`), so that one goes on where the other stops. */
export const SNOW = /* glsl */ `${COMMON}
uniform sampler2D uWhen;
uniform mat3 uBack; // from the world to the eye
uniform vec3 uEye;
uniform vec2 uTan, uCover;
uniform float uTime, uHeight, uSize, uFade, uShare, uSwarm, uFar;
out vec4 vFlake;
void main() {
  vec4 seed = fract(0.5 + float(gl_VertexID) * vec4(0.8191725134, 0.6710436067, 0.5497004779, 0.7548776662));
  vec3 box = vec3(uSize, uSize * 0.7, uSize);
  vec3 fall = vec3(0.55, -1.25, 0.3) * uTime * (0.7 + 0.6 * seed.w);
  fall.x += sin(uTime * (0.6 + seed.w) + seed.w * 40.0) * 0.35;
  fall.z += cos(uTime * (0.5 + seed.x) + seed.w * 60.0) * 0.35;
  vec3 p = mod(seed.xyz * box + fall - uEye, box) - box * 0.5, e = uBack * p;
  float far = -e.z;
  gl_Position = vec4(e.xy / (uTan * uCover), (min(max(far, 0.0) / uFar, 0.999) * 2.0 - 1.0) * far, far);
  float wanted = (0.020 + 0.022 * seed.w) * (uSize / 34.0) * 0.5 * uHeight / (uTan.y * uCover.y * max(far, 0.4));
  gl_PointSize = clamp(wanted, 1.4, 15.0);
  float edge = length(p / box) * 2.0;
  float alpha = min(1.0, wanted / 1.4) * (1.0 - smoothstep(0.7, 1.0, edge)) * smoothstep(0.35, 1.4, far) * 0.85 * uFade;
  vec2 at = vec2(0.5) + vec2(0.5, -0.5) * e.xy / (max(far, 0.1) * uTan);
  float gold = uSwarm * 0.5 / (1.0 + dot(uEye.xz + p.xz, uEye.xz + p.xz) / 26000.0);
  vFlake = vec4(mix(vec3(0.33, 0.42, 0.62), vec3(0.553, 0.592, 0.671), uShare) + GOLD * gold, alpha * step(far, metres(texture(uWhen, clamp(at, 0.0, 1.0)).g)));
}
`
export const FLAKE = /* glsl */ `#version 300 es
precision highp float;
in vec4 vFlake;
out vec4 oColor;
void main() {
  float a = smoothstep(1.0, 0.25, length(gl_PointCoord - 0.5) * 2.0) * vFlake.a;
  if (a < 0.01) discard;
  oColor = vec4(vFlake.rgb * a, a);
}
`
