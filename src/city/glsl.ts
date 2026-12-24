import { PLANTS } from './lawnPlants'
import { TURF } from './lawnTurf'
import { MIDDLE } from './playerWindow'

/**
 * What every surface of the city shares: the light it stands in, the snow on
 * it and the air in front of it. No scene lights: the lamps are a texture seen
 * from above (`cityWorker.ts`), so eight thousand of them cost one sample.
 */
export const COMMON = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2D uLight;
uniform sampler2DArray uSurface;
uniform vec2 uMapMin;
uniform float uTime;
uniform vec3 uSkyLight;
uniform vec3 uFogNear;
uniform vec3 uFogFar;
uniform float uFogDensity;
uniform float uSnow;

float hash1(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
/** Value noise worked out for every pixel: for what is drawn finer than the texture below keeps. */
float sharp(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
/** The same, once and for all in a texture that repeats every 32 cells: one sample instead of four or twelve hashes. */
uniform sampler2D uNoise;
float noise(vec2 p) { return texture2D(uNoise, p / 32.0).g; }
float fbm(vec2 p) { return texture2D(uNoise, p / 32.0).r; }

/**
 * Snow that has lain some hours on a level surface (drift() in textures.py): over the hold it stays, under it what it fell
 * on shows. x how much it covers, y how thick it lies, z its light: more on the side of each lump that looks west; w the
 * depth left over the hold, which under zero says how far its edge is.
 */
vec4 lain(vec2 p, float hold, float px) {
  vec2 f = textureLod(uSurface, vec3(p / 20.0, 16.0), max(log2(px * 25.6) - 0.7, 0.0)).rg; // soft enough to do without the slanted samples
  float deep = f.x - hold, blur = 0.025 + px * 0.16, thick = smoothstep(0.02, 0.42, deep);
  return vec4(0.6 * smoothstep(-blur, blur, deep) + 0.4 * smoothstep(0.0, 0.20 + blur, deep), thick, 0.84 + 0.18 * thick + (f.y - 0.5) * mix(0.95, 0.5, thick), deep);
}

/** Boards seen close: at runs across them in x and along them in y, in metres. Its mean is one; y of the answer is the dark between two. */
vec3 boards(vec2 at, float wide, float px) {
  float n = floor(at.x / wide), f = abs(fract(at.x / wide) - 0.5) * wide, one = hash1(n * 0.73 + 5.0);
  float fine = 1.0 - smoothstep(0.006, 0.030, px);
  // The grain runs along, and bends round a knot now and then.
  vec2 q = vec2(at.x, at.y + one * 17.0), k = vec2(fract(at.x / wide) - 0.5, fract(q.y / 1.7) - 0.5) * vec2(wide, 1.7) - vec2((one - 0.5) * wide * 0.5, 0.3 * one);
  float knot = exp(-dot(k * vec2(1.0, 0.45), k * vec2(1.0, 0.45)) * 900.0) * step(0.55, one);
  float grain = noise(vec2(q.x * 62.0 + 3.0 * noise(q * vec2(9.0, 0.8)) + 9.0 * knot, q.y * 1.9)) - 0.5, broad = noise(vec2(q.x * 7.0, q.y * 0.9)) - 0.5;
  float gap = smoothstep(wide * 0.5 - 0.004 - px, wide * 0.5, f + px * 0.3) * (1.0 - smoothstep(0.04, 0.12, px));
  return vec3(1.0, 0.97, 0.93) * (0.80 + 0.42 * one) * (1.0 + (0.75 * grain + 0.35 * broad) * fine) * (1.0 - 0.65 * knot * fine) * (1.0 - 0.72 * gap);
}
/**
 * Painted render seen close: at along the wall and up it, foot metres over the pavement. What rain, sun and boots have done to
 * it: a fine sand, paint that has faded unevenly, cracks, the places where it has come away, mud splashed at its foot. The
 * wear is how long since anybody painted it.
 */
vec3 render(vec3 paint, vec2 at, float foot, float px, float wear, inout vec2 bump) {
  float close = 1.0 - smoothstep(0.010, 0.022, px); // some forty metres
  vec3 sheet = texture(uSurface, vec3(at * 0.61, 4.0)).rgb * 2.0;
  vec2 lay = texture(uSurface, vec3(at * 0.61, 12.0)).rg - 0.5;
  float cloud = fbm(at * vec2(0.9, 0.6) + 11.0), sand = sharp(at * 170.0) * (1.0 - smoothstep(0.004, 0.012, px)) + 0.5 * smoothstep(0.004, 0.012, px);
  vec3 c = paint * mix(vec3(1.0), sheet * sheet, 0.85 * close) * (1.0 + close * ((0.14 + 0.22 * wear) * (cloud - 0.5) + 0.22 * (sand - 0.5)));
  // Streaks thinner than what the weather sheet draws.
  float streak = noise(vec2(at.x * 9.0, at.y * 0.35 + 4.0)) * noise(vec2(at.x * 3.1 + 7.0, at.y * 0.12));
  c *= 1.0 - 0.34 * wear * close * smoothstep(0.30, 0.62, streak);
  float crack = abs(noise(at * 0.83 + 0.6 * noise(at * 3.7)) - 0.5);
  c *= 1.0 - 0.5 * max(wear - 0.3, 0.0) * close * smoothstep(0.004 + px * 0.3, 0.0, crack) * smoothstep(0.52, 0.62, cloud);
  // Where it came away, the mortar under it: more by the ground, where the damp climbs.
  // It breaks along no line, and the coat that is left throws its shadow on the hollow.
  float off = fbm(at * 2.3 + 23.0) + 0.15 * exp(-foot * 2.2) + 0.16 * (noise(at * 13.0) - 0.5) + 0.13 * (sharp(at * 47.0) - 0.5) - 0.90 - 0.2 * (1.0 - wear);
  float gone = smoothstep(0.0, 0.012 + px, off) * close, brink = gone * smoothstep(0.075, 0.0, off);
  c = mix(c, mix(paint, vec3(0.34, 0.30, 0.25), 0.55) * (0.66 + 0.45 * sand) * (0.8 + 0.4 * cloud) * (1.0 - 0.45 * brink), gone);
  // Damp and mud.
  float wet = smoothstep(0.62, 0.0, foot - 0.45 * noise(vec2(at.x * 1.3, 2.0)) - 0.12 * noise(vec2(at.x * 7.0, 5.0)));
  c *= mix(vec3(1.0), vec3(0.50, 0.49, 0.45), wet * (0.25 + 0.50 * wear) * close);
  bump += close * (lay * 1.6 + vec2(sand - 0.5) * 0.10);
  return c;
}

uniform vec4 uBeam; // the scooter's headlight: where it is, and how bright
uniform vec3 uBeamTo;
vec3 beam(vec3 p) {
  if (uBeam.w <= 0.0) return vec3(0.0); // from the air there is none
  vec3 d = p - uBeam.xyz;
  float far = length(d);
  float cone = smoothstep(0.80, 0.985, dot(d / far, uBeamTo));
  return vec3(1.0, 0.95, 0.86) * cone * uBeam.w / (1.0 + 0.035 * far * far);
}

/** rgb lamplight, a the sky a point sees. */
vec4 streetLight(vec2 xz) {
  vec4 m = texture2D(uLight, (xz - uMapMin) / 3072.0);
  vec3 l = m.rgb * m.rgb;
  return vec4(l * (0.72 + 1.5 * l.r), m.a);
}
/** Lamplight up a wall: lamps hang at some five metres, and little goes over them. */
float upWall(float y) { float h = max(y - 3.4, 0.0) * 0.15; return exp(-h * sqrt(h)); }

vec3 air(vec3 color, vec3 p) {
  vec3 d = p - cameraPosition;
  float far = length(d);
  // Thicker by the ground, and lit there by the city itself.
  float low = exp(-max(p.y, 0.0) * 0.012);
  float amount = 1.0 - exp(-far * uFogDensity * (0.35 + 0.65 * low));
  return mix(color, mix(uFogFar, uFogNear, low * exp(-far * 0.0011)), amount);
}
`

/** What is behind the glass: the room, and in some the people of folk.ts. */
const HOMES = /* glsl */ `
/** A lit room seen through glass: a box behind the wall, its far side and its ceiling lamp. */
vec3 room(vec2 q, vec3 dir, vec2 half_, float height, float depth, vec3 tone, float key) {
  vec3 inv = 1.0 / max(abs(dir), vec3(1e-3));
  float tx = (half_.x - q.x * sign(dir.x)) * inv.x;
  float ty = (dir.y > 0.0 ? height - q.y : q.y) * inv.y;
  float tz = depth * inv.z;
  float t = min(tx, min(ty, tz));
  vec3 hit = vec3(q, 0.0) + vec3(dir.xy, abs(dir.z)) * t;
  float shade = t == ty ? (dir.y > 0.0 ? 1.15 : 0.32) : t == tz ? 0.78 : 0.6;
  vec3 surface = mix(vec3(0.9, 0.83, 0.72), 0.55 + 0.45 * cos(vec3(0.0, 1.4, 2.6) + key * 40.0), 0.28);
  vec2 lamp = hit.xz - vec2(0.0, depth * 0.45);
  float glow = 1.0 / (1.0 + 1.1 * dot(lamp, lamp) + 0.7 * (height - hit.y) * (height - hit.y));
  // Furniture against the far wall, as dark blocks.
  if (t == tz) shade *= 1.0 - 0.6 * step(hit.y, 0.7 + 0.9 * hash2(vec2(floor(hit.x * 1.3), key * 91.0)));
  return tone * surface * shade * (0.3 + 1.6 * glow);
}

uniform sampler2D uFolk;
/** Somebody from the sheet in folk.ts: p from between their feet, in metres. Its light is already multiplied by its cover. */
vec4 folk(float cell, vec2 p, float px) {
  vec2 at = p / 2.56 + vec2(0.5, 0.0);
  if (min(at.x, at.y) < 0.01 || max(at.x, at.y) > 0.99) return vec4(0.0);
  return textureLod(uFolk, (at + vec2(mod(cell, 4.0), floor(cell / 4.0))) / vec2(4.0, 3.0), max(log2(px * 100.0) - 0.4, 0.0));
}
vec3 stand(vec3 home, vec4 who, vec3 tone) {
  // The lamp is behind them; what in the sheet is as bright as a lamp is one.
  float lamp = smoothstep(0.80, 0.95, max(who.r, max(who.g, who.b)));
  return home * (1.0 - who.a) + who.rgb * (tone * (0.34 + 2.2 * lamp) + vec3(0.012, 0.016, 0.026));
}
/** The room they are in: papered wall, a picture, a sideboard, boards on the floor and their shadow on it. */
vec3 parlour(vec2 at, vec2 look, vec3 tone, float key, vec2 feet) {
  const float DEEP = 2.7;
  vec2 b = at + look * DEEP;
  vec3 paper = mix(vec3(0.80, 0.70, 0.55), 0.55 + 0.32 * cos(vec3(0.0, 1.5, 2.9) + key * 31.0), 0.45);
  if (b.y < 0.0) {
    float z = at.y / max(-look.y, 0.01), x = at.x + look.x * z;
    vec2 off = (vec2(x, z) - feet) * vec2(2.2, 3.4);
    return tone * vec3(0.34, 0.20, 0.11) * (0.80 + 0.35 * hash1(floor(x * 7.0) + key * 50.0)) * (0.35 + 0.55 / (1.0 + 0.5 * z * z)) * (1.0 - 0.7 * exp(-dot(off, off)));
  }
  float side = step(1.9, abs(b.x)), lamp = dot(b - vec2(0.0, 1.9), b - vec2(0.0, 1.9));
  vec3 wall_ = paper * (0.45 + 0.75 / (1.0 + 0.8 * lamp)) * (1.0 - 0.35 * side);
  float x = b.x - (fract(key * 13.0) - 0.5) * 1.6;
  vec2 frame = abs(vec2(x, b.y - 1.72)) - vec2(0.34, 0.24);
  wall_ = mix(wall_, max(frame.x, frame.y) > -0.045 ? vec3(0.20, 0.12, 0.05) : 0.22 + 0.18 * cos(vec3(0.0, 2.0, 4.0) + floor(x * 6.0) * 1.7 + key * 20.0), step(max(frame.x, frame.y), 0.0) * (1.0 - side));
  wall_ = mix(wall_, vec3(0.13, 0.07, 0.035) * (0.8 + 0.4 * step(0.5, fract(b.x * 1.7))), step(b.y, 0.86) * step(abs(x), 0.8) * (1.0 - side));
  return tone * wall_;
}
/**
 * One of eight evenings at home. at is where the look crosses the glass, from the middle of the window and the floor;
 * slide, how far it moves a metre further in. From high up it would show nothing but floor, so it never looks down that much.
 * Two figures at most, and both are looked up here at the end: code for each would cost every wall, seen or not.
 */
vec3 evening(float scene, vec2 at, vec2 slide, float sill, vec3 tone, float key, float px) {
  float t = uTime + key * 97.0, turn = 1.0;
  vec2 look = vec2(clamp(slide.x, -1.1, 1.1), max(slide.y, -0.55)), cells = vec2(scene, 11.0); // the eleventh is empty
  vec3 one = vec3(0.0, 0.0, 0.8), two = vec3(0.0); // aside, up, and how far from the glass
  if (scene < 0.5) one = vec3(0.02 * sin(t * 0.7), max(sill, 0.7) - 0.95, 0.16); // elbows on the sill
  else if (scene < 1.5) one = vec3(0.0, max(sill - 0.50, 0.0) + 0.05 * abs(sin(t * 5.0)) * smoothstep(0.55, 0.75, sin(t * 0.37)), 0.05); // a child on a chair, nose to the glass, hopping now and then
  else if (scene < 2.5) { cells = vec2(2.0, 3.0); one.z = 1.45; two.z = 1.0; } // supper
  else if (scene < 3.5) { cells = vec2(4.0, 5.0); one = vec3(0.38, 0.0, 1.15); two = vec3(-0.42, 0.03 * sin(t * 0.9), 0.95); } // the tree, and who dresses it
  else if (scene < 4.5) {
    // Two dancing slowly, seen narrower as they turn.
    cells.x = 6.0; turn = cos(t * 0.55);
    turn = turn < 0.0 ? min(turn, -0.45) : max(turn, 0.45);
    one = vec3(0.22 * sin(t * 0.31), 0.015 * abs(sin(t * 1.7)), 0.8);
  } else if (scene < 5.5) { cells.x = 7.0; one = vec3(0.05 * sin(t * 1.2), 0.0, 0.4); } // the baby
  else if (scene < 6.5) {
    // On the telephone, up and down the room.
    cells.x = 8.0; turn = cos(t * 0.24) < 0.0 ? -1.0 : 1.0;
    one = vec3(1.15 * sin(t * 0.24), 0.012 * abs(sin(t * 3.4)), 0.95);
  } else { cells = vec2(10.0, 9.0); one = vec3(-0.18, 0.0, 0.75); two = vec3(0.30, sill, 0.07); } // the armchair, and the cat on the sill
  vec2 p = at + look * one.z - one.xy;
  vec4 far_ = folk(cells.x, vec2(p.x / turn, p.y), px);
  if (cells.x == 4.0) far_.rgb *= 0.75 + 0.5 * step(0.5, fract(hash2(floor(p * 9.0)) + floor(t * 1.3) * 0.37));
  return stand(stand(parlour(at, look, tone, key, one.xz), far_, tone * 1.1), folk(cells.y, at + look * two.z - two.xy, px), tone * 1.1);
}
`

export const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // A grain finer than a step of eight bits: a dark sky has few of them.
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 180.0;
`

export const WALL_VERTEX = /* glsl */ `
attribute vec2 aRun;
attribute vec4 aInfo;
attribute vec4 aTint;
varying vec3 vP;
varying vec3 vN;
varying vec2 vRun;
flat varying vec4 vInfo;
flat varying vec2 vTint;
void main() {
  vP = position;
  vN = normal;
  vRun = aRun;
  vInfo = aInfo;
  vTint = vec2(aTint.x, aTint.y + aTint.z * 256.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`

/**
 * A front seen from across the square to across the river, for both programs that draw one. Everything gives its colour for the
 * share of the pixel it takes, so nothing trembles as the eye moves.
 */
const LIFE = /* glsl */ `
/** All of it is gone by the time a pixel is a hand wide. For tiles that start further off, a program without any of it: only having it there costs a third more. */
#ifdef DISTANT
const bool LIVED = false;
#else
const bool LIVED = true;
#endif
const float GONE = 0.22;
// What share of the pixel lies in a rectangle, or on a bar; and whether it comes near one at all, for most of a wall is only wall.
#define near_by(l, r, b, t) (pixel.z > l && pixel.x < r && pixel.w > b && pixel.y < t)
#define part(l, r, b, t) (max(min(pixel.z, r) - max(pixel.x, l), 0.0) * max(min(pixel.w, t) - max(pixel.y, b), 0.0) * per.x * per.y * fade_)
#define upright(d, w) (clamp(((w) - (d)) * per.x + 0.5, 0.0, 1.0) * min(1.0, 2.0 * (w) * per.x) * fade_)
#define level(d, w) (clamp(((w) - (d)) * per.y + 0.5, 0.0, 1.0) * min(1.0, 2.0 * (w) * per.y) * fade_)
/** What it is made of, at the scale that still shows from there: coats of paint that do not match, courses fired on another day, blocks from another bed. */
vec3 matter(float fade_, vec3 c, int stuff, vec2 at, vec2 years, float seed, float left_, float px) {
  c *= 1.0 + 0.06 * fade_ + years.x + (1.0 + 1.15 * left_) * clamp(years.y, -0.24, 0.19) * (stuff == 1 ? 0.55 : stuff > 3 ? 0.15 : 1.0);
  if (stuff == 1) {
    // A batch lasts some courses: every storey was laid in two or three goes, and the bricks of each came from another kiln.
    float lift = floor(at.y / 1.02), batch = hash2(vec2(floor(at.x / 5.2 + 0.37 * lift), lift + seed));
    c *= 1.0 + 0.38 * (batch - 0.5) * fade_;
  }
  else if (stuff == 2) {
    float row = floor(at.y / 0.46);
    c *= 1.0 + 0.42 * (hash2(vec2(floor(at.x / 0.92 + 0.5 * mod(row, 2.0)), row + seed)) - 0.5) * fade_;
  }
  return c;
}
/** Whoever changed the blind bought it cream, or white: hardly a front has them all alike. */
vec3 blinds(vec3 told, vec3 lot) {
  float own = fract(lot.x * 9.13 + lot.z * 3.71);
  return own < 0.24 ? vec3(0.56, 0.52, 0.43) : own < 0.34 ? vec3(0.62, 0.62, 0.60) : own < 0.42 ? vec3(0.17, 0.10, 0.06) : told;
}
/** A party wall nobody meant to be seen: grey render, whitewash, hollow brick in its frame, foam against the damp; the rooms of the house that leant on it, or a sign too faded to read. */
vec3 bared(vec4 pixel, vec2 per, float fade_, vec3 wall, float u, float y, float fy, float L, float seed, float crest) {
  float bare = fract(seed * 0.7237), odd = fract(seed * 0.3719 + floor(L * 3.0) * 0.173), line = min(fy, (y < GF ? GF : ST) - fy);
  vec3 c = mix(wall, bare < 0.46 ? vec3(0.50, 0.46, 0.40) : bare < 0.68 ? vec3(0.70, 0.67, 0.62) : bare < 0.86 ? vec3(0.50, 0.295, 0.20) : vec3(0.56, 0.42, 0.24), 0.85);
  if (!LIVED || fade_ <= 0.0) return c;
  if (bare > 0.68 && bare < 0.86) return mix(c, vec3(0.45, 0.43, 0.39), 0.9 * max(level(line, 0.15), upright(abs(fract(u / 4.3 + 0.5) - 0.5) * 4.3, 0.16)));
  if (odd < 0.32) {
    float room_ = hash2(vec2(floor(u / 3.4), floor((y - GF) / ST) + seed));
    vec3 paint = room_ < 0.22 ? vec3(0.40, 0.49, 0.54) : room_ < 0.40 ? vec3(0.43, 0.51, 0.40) : room_ < 0.60 ? vec3(0.62, 0.42, 0.35) : room_ < 0.78 ? vec3(0.68, 0.61, 0.45) : c;
    float leant = step(y, crest - 2.0 - 9.0 * odd) * fade_;
    return mix(c, paint, 0.6 * leant) * (1.0 - 0.4 * leant * max(level(line, 0.08), upright(abs(fract(u / 3.4 + 0.5) - 0.5) * 3.4, 0.07)));
  }
  if (odd > 0.84 && L > 6.0) {
    vec2 d = abs(vec2(u - L * 0.5, y - crest + 4.2)) - vec2(min(L * 0.38, 4.4), 2.1);
    float painted = clamp(0.5 - max(d.x, d.y) / 0.16, 0.0, 1.0) * fade_;
    c = mix(c, odd > 0.92 ? vec3(0.15, 0.25, 0.34) : vec3(0.52, 0.37, 0.13), 0.52 * painted);
    c = mix(c, vec3(0.68, 0.64, 0.56), 0.5 * painted * clamp(0.5 - (abs(y - crest + 3.8) - 0.5) / 0.16, 0.0, 1.0) * step(abs(u - L * 0.5), min(L * 0.30, 3.6)));
  }
  return c;
}
/** What sticks out, by the shade it leaves under it: the coping, the edge of every slab. And the rainwater pipes. */
void ledges(vec4 pixel, vec2 per, float fade_, inout vec3 albedo, inout float dark, vec3 edge, float u, float fy, float fl, float down, float L, float seed, bool street, bool banded) {
  if (street) {
    dark *= 1.0 - 0.45 * fade_ * smoothstep(1.3, 0.0, down);
    if (fl > 0.5) {
      if (banded) dark *= 1.0 - 0.40 * fade_ * smoothstep(0.50, 0.08, ST - fy);
      else {
        // The edge of the slab, in concrete or painted; or only the joint where the brick lands on it.
        float shown_ = step(fract(seed * 0.8317), 0.72);
        dark *= 1.0 - (0.18 + 0.20 * shown_) * fade_ * smoothstep(0.42, 0.04, ST - fy);
        albedo = mix(albedo, edge, 0.80 * shown_ * level(abs(fy - 0.14), 0.14));
        albedo *= 1.0 - 0.30 * (1.0 - shown_) * level(min(fy, ST - fy), 0.045);
      }
    }
  }
  float off = street ? (fract(seed * 0.917) > 0.35 ? u - 0.34 : 9.0) : u - L * (0.25 + 0.5 * fract(seed * 0.613));
  dark *= 1.0 - 0.45 * upright(abs(off - 0.13), 0.07);
  albedo = mix(albedo, street ? vec3(0.34, 0.33, 0.31) : vec3(0.46, 0.44, 0.40), 0.85 * upright(abs(off), 0.055));
}
/** Under a window: the shadow of its sill, and what every rain has washed off it. */
void wept(vec4 pixel, vec2 per, float fade_, inout float dark, float l, float r, float b, float fy, float much) {
  if (!near_by(l - 0.16, r + 0.16, b - 1.6, b)) return;
  float fall = clamp((fy - b + 1.6) / 1.5, 0.0, 1.0), from = b - 1.6, to = b - 0.09;
  dark *= 1.0 - much * fall * (0.24 * part(l - 0.05, r + 0.05, from, to) + 0.28 * min(part(l - 0.16, l + 0.05, from, to) + part(r - 0.05, r + 0.16, from, to), 1.0));
  dark *= 1.0 - 0.58 * part(l - 0.08, r + 0.08, b - 0.34, b - 0.09) * smoothstep(b - 0.33, b - 0.09, fy);
}
/** In its recess it is dark under the lintel, and down the side that the last light does not reach. */
float carved(vec4 pixel, vec2 per, float fade_, float l, float r, float t, float fy, float hole, float side) {
  return 1.0 - hole * min(0.80 * smoothstep(t - 0.62, t - 0.16, fy) + 0.45 * (side > 0.0 ? part(r - 0.17, r, -9.0, 99.0) : part(l, l + 0.17, -9.0, 99.0)), 0.82);
}
/** What people hang outside: awnings, the machine that cools the bedroom, the washing. The answer is how much of the window it hides. */
float hung(vec4 pixel, vec2 per, float fade_, inout vec3 albedo, inout float dark, inout float snow, vec3 lot, float x, float fy, float l, float r, float b, float t, bool beside, float seed, bool street, bool tall, bool shaded, bool fond, float px) {
  float own = fract(lot.x * 17.31 + lot.y * 5.7), other = fract(lot.z * 23.7), hid = 0.0;
  // The one who plays with his window open (player.ts) has no awning down before it: this is the middle of it, and no other comes this near.
  if (shaded && own < 0.72 && distance(vP, vec3(${MIDDLE.map((v) => v.toFixed(2)).join(', ')})) > 1.5 && near_by(l - 0.16, r + 0.16, t - 1.6, t + 0.21)) {
    vec4 told = fact(6);
    if (told.a > 0.5 || fond) {
    float pick = fract(seed * 0.1931);
    vec3 dyed = told.a > 0.5 ? dye(told) : pick < 0.48 ? vec3(0.040, 0.17, 0.085) : pick < 0.70 ? vec3(0.46, 0.33, 0.15) : pick < 0.85 ? vec3(0.045, 0.12, 0.26) : vec3(0.40, 0.075, 0.04);
    float stripe = clamp((0.25 - abs(fract(x / 0.34) - 0.5)) * 0.34 / px + 0.5, 0.0, 1.0);
    if (fract(seed * 0.531) > 0.45) dyed = mix(dyed, vec3(0.58, 0.55, 0.47), mix(stripe, 0.5, smoothstep(0.11, 0.20, px)));
    if (own < 0.34) {
      // Down: a slope that takes the sky, its valance, and the shade it was bought for.
      float low = t + 0.12 - (0.62 + 0.62 * other), cloth = part(l - 0.16, r + 0.16, low, t + 0.12);
      dark *= 1.0 - 0.55 * part(l - 0.10, r + 0.14, low - 0.42, low) * (1.0 - cloth);
      albedo = mix(albedo, dyed * (1.25 - 0.50 * step(fy, low + 0.17)), cloth);
      dark = mix(dark, 1.0, cloth);
      hid = cloth;
    } else if (own < 0.72) {
      float roll = part(l - 0.14, r + 0.14, t + 0.03, t + 0.21);
      dark *= 1.0 - 0.45 * part(l - 0.12, r + 0.16, t - 0.10, t + 0.03);
      albedo = mix(albedo, dyed * 1.1, roll);
    }
    }
  }
  if (tall) return hid;
  float cool = fract(lot.y * 31.7 + lot.x * 3.1);
  if (cool < (street ? 0.17 : 0.30)) {
    // Beside the window where there is wall for it, or else under the sill; and the drip it leaves.
    float ax = beside ? r + 0.52 : 0.0, ay = beside ? b + 0.42 : b - 0.52, seen = smoothstep(0.018, 0.034, px);
    if (seen > 0.0 && near_by(ax - 0.42, ax + 0.48, ay - 2.1, ay + 0.35)) {
    dark *= 1.0 - seen * (0.62 * part(ax - 0.36, ax + 0.48, ay - 0.50, ay - 0.27) + 0.40 * part(ax + 0.02, ax + 0.26, ay - 2.1, ay - 0.27) * clamp((fy - ay + 2.1) / 1.7, 0.0, 1.0));
    float body_ = seen * part(ax - 0.42, ax + 0.42, ay - 0.29, ay + 0.29);
    albedo = mix(albedo, vec3(0.66, 0.65, 0.61), body_);
    albedo = mix(albedo, vec3(0.13), 0.72 * seen * part(ax - 0.33, ax + 0.13, ay - 0.21, ay + 0.21));
    dark = mix(dark, 1.0, body_);
    snow = max(snow, seen * part(ax - 0.42, ax + 0.42, ay + 0.25, ay + 0.35));
    hid = max(hid, body_);
    }
  } else if (!street && cool > 0.62 && near_by(-0.94, 0.98, b - 1.2, b - 0.2)) {
    // A line under the window, and on it what did not dry today.
    float cell = floor(x / 0.36), it = hash2(vec2(cell, seed + lot.x * 91.0)), long_ = 0.32 + 0.45 * fract(it * 7.3);
    vec3 dyed = it < 0.40 ? vec3(0.66, 0.65, 0.62) : it < 0.55 ? vec3(0.12, 0.20, 0.38) : it < 0.68 ? vec3(0.46, 0.09, 0.08) : it < 0.80 ? vec3(0.50, 0.42, 0.24) : vec3(0.08, 0.08, 0.10);
    float cloth = part(-0.94, 0.94, b - 0.20 - long_, b - 0.20) * step(0.14, fract(it * 13.1)) * (1.0 - 0.45 * smoothstep(0.11, 0.20, px));
    dark *= 1.0 - 0.35 * part(-0.90, 0.98, b - 0.34 - long_, b - 0.20) * (1.0 - cloth);
    albedo = mix(albedo, dyed, cloth);
  }
  return hid;
}
`

export const WALL_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uSigns;
uniform sampler2D uFacade;
varying vec3 vP;
varying vec3 vN;
varying vec2 vRun;
flat varying vec4 vInfo; // base, top, hidden, style
flat varying vec2 vTint; // seed, facade record

const float GF = 4.2;
const float ST = 3.05;

/** How far a pixel reaches along the wall and up it, for every metre of px: seen aslant, a wall is squeezed one way only. */
vec2 fit;
/** What share of the pixel a rectangle takes: also when it is thinner than the pixel. */
float box(vec2 p, vec2 c, vec2 h, float aa) {
  vec2 a = aa * fit, w = clamp(min(p + a * 0.5, c + h) - max(p - a * 0.5, c - h), 0.0, 1e4) / a;
  return w.x * w.y;
}
/** The same for a shadow, which is soft by itself. */
float haze(vec2 p, vec2 c, vec2 h, float aa) {
  vec2 d = abs(p - c) - h;
  return clamp(0.5 - max(d.x, d.y) / aa, 0.0, 1.0);
}
/** And for a bar, from how far it is. */
float line_(float d, float w, float aa) { return clamp((w - d) / aa + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / aa); }

ivec2 record;
/** One texel of this building's record: a colour and a code (see facades.ts). */
vec4 fact(int k) { return texelFetch(uFacade, record + ivec2(k, 0), 0); }
vec3 dye(vec4 t) { return t.rgb * t.rgb * (0.85 + 0.27 * t.rgb); } // the power of 2.2, near enough
float code(vec4 t) { return floor(t.a * 255.0 + 0.5); }
bool has(float mask, float bit) { return mod(floor(mask / bit), 2.0) > 0.5; }
/** What stands in one bay: 0 window, 1 balcony, 2 glazed bay, 3 terrace, 4 French window, 5 ribbon, 6 curtain wall, 7 nothing. */
float opening(vec4 t, float bay) {
  int k = int(bay);
  float pair = floor((k < 2 ? t.r : k < 4 ? t.g : k < 6 ? t.b : t.a) * 255.0 + 0.5);
  return k % 2 == 0 ? mod(pair, 16.0) : floor(pair / 16.0);
}

/** A material close to: its colour. */
vec3 skin(float mat, vec3 colour, vec2 at, float px) {
  if (mat > 3.5 || px > 0.065) return colour;
  float fade = 1.0 - smoothstep(0.02, 0.05, px);
  float layer = mat > 0.5 && mat < 1.5 ? 6.0 : mat > 1.5 && mat < 2.5 ? 7.0 : 4.0;
  float size = layer > 6.5 ? 0.40 : layer > 5.5 ? 0.80 : 0.23;
  float level = max(log2(px * size * 512.0) - 0.4, 0.0);
  vec3 photo = textureLod(uSurface, vec3(at * size, layer), level).rgb * 2.0;
  if (layer > 5.5) photo = mix(vec3(1.0), photo, 1.0 - 0.9 * smoothstep(0.02, 0.065, px));
  vec3 c = colour * mix(vec3(1.0), photo, layer > 5.5 ? 0.85 : 0.9);
  // Concrete keeps the boards it was cast in.
  if (mat > 2.5) c *= 1.0 - 0.18 * smoothstep(0.03, 0.0, abs(fract(at.y / 0.9) - 0.5) * 0.9) * fade;
  return c;
}
/** And its relief in the lamps that light it from the street: asked for where the light is worked out, not carried there. */
vec2 grain(float layer, vec2 at, float px) {
  // 12.6 is the render that comes away (see render()), on the same photograph as the plain one.
  float size = layer > 14.5 ? 0.40 : layer > 13.5 ? 0.80 : layer > 12.5 ? 0.61 : 0.23;
  vec2 lay = textureLod(uSurface, vec3(at * size, floor(layer)), max(log2(px * size * 512.0) - 0.4, 0.0)).rg - 0.5;
  return lay * (layer > 12.5 && layer < 13.0 ? 1.6 * (1.0 - smoothstep(0.010, 0.022, px)) : (layer > 13.5 ? 1.5 : 2.4) * (1.0 - smoothstep(0.02, 0.05, px)));
}
vec3 lampOf(float power, float key) {
  return (0.24 + 1.05 * power * power) * (key < 0.42 ? vec3(1.0, 0.57, 0.26) : key < 0.68 ? vec3(1.0, 0.68, 0.40) : key < 0.86 ? vec3(1.0, 0.84, 0.63) : key < 0.94 ? vec3(0.86, 0.95, 0.92) : vec3(0.40, 0.58, 1.0));
}

${LIFE}
${HOMES}
void main() {
  vec3 N = normalize(vN);
  vec3 T = vec3(-N.z, 0.0, N.x);
  vec3 V = normalize(vP - cameraPosition);
  float style = vInfo.w, seed = vTint.x, floors = vInfo.y;
  int id_ = int(vTint.y + 0.5);
  record = ivec2((id_ % 64) * 12, id_ / 64);
  float u = vRun.x * 0.01, L = max(vRun.y * 0.01, 0.1), y = vP.y;
  vec2 foot_ = max(vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(y), dFdy(y)))), 7e-4);
  // What can be told apart goes with how much of the wall falls in a pixel, not with its slant.
  float px = max(max(sqrt(foot_.x * foot_.y), max(foot_.x, foot_.y) * 0.55), 1e-3);
  fit = foot_ / px;
  float detail = 1.0 - smoothstep(0.05, 0.22, px);
  bool close = px < 0.22;
  bool street = vInfo.z < 0.5, near_ = px < 0.22;
  float top = floors < 1.5 ? GF : GF + (floors - 1.0) * ST;

  // All that is asked of the record is asked at once, and waited for once.
  float fl = y < GF ? 0.0 : 1.0 + floor((y - GF) / ST), row = fl > 1.5 && fl > floors - 1.5 ? 2.0 : fl < 1.5 && fl > 0.5 ? 1.0 : 0.0;
  vec4 t0 = fact(0), t1 = fact(1), t2 = fact(2), t3 = fact(3), t4 = fact(4), counts = fact(11), stands = fact(8 + int(row));
  vec3 wall = dye(t0), trim = dye(t1), joinery = dye(t2);
  float mat = code(t0), where = code(t1), form = code(t2);
  float shape_ = mod(form, 4.0), moulding = mod(floor(form / 4.0), 4.0), trimMat = floor(where / 64.0);
  bool joined = has(form, 16.0);
  // For LIFE: the pixel on the wall, how many of them to a metre, and how much of it is still told.
  vec2 per = 1.0 / max(px * fit, vec2(1e-4)), reach_ = 0.5 / per;
  vec4 pixel = vec4(u - reach_.x, y - reach_.y, u + reach_.x, y + reach_.y);
  float fade_ = LIVED ? smoothstep(GONE, 0.14, px) : 0.0;
  float bare = fract(seed * 0.7237);
  if (!street) {
    wall = bared(pixel, per, fade_, wall, u, y, y < GF ? y : y - GF - (fl - 1.0) * ST, L, seed, top + 0.95);
    mat = bare > 0.68 && bare < 0.86 ? 1.0 : 0.0; where = 0.0; moulding = 0.0;
  }
  // Here, before there is much else to keep in hand, and once for whatever this is, wall or ground floor: every wall in sight pays for each look at the photographs.
  bool low_ = street && y < GF;
  float relief = 0.0;
  vec3 albedo = low_ ? dye(t4) : wall, trimmed = trim;
  if (px < 0.065 && gl_FrontFacing) {
    float stuff = !low_ ? mat : has(where, 1.0) ? trimMat : mat > 0.5 && mat < 1.5 ? 0.0 : mat;
    vec2 rough = vec2(0.0);
    if (!low_ && mat < 0.5 && px < 0.022) { albedo = render(wall, vec2(u, y), y, px, 0.8, rough); relief = 12.6; }
    else {
      albedo = skin(stuff, albedo, vec2(u, y), px);
      if (px < 0.05 && stuff < 3.5) relief = stuff > 0.5 && stuff < 1.5 ? 14.0 : stuff > 1.5 && stuff < 2.5 ? 15.0 : 12.0;
    }
    if (px < 0.022) trimmed = skin(trimMat, trim, vec2(u, y), px);
  }
  vec3 lower = albedo;

  vec3 glow = vec3(0.0);
  // Who is at home and what hangs outside are worked out last, when most of this has been let go of, and from as little as will do: whatever
  // is carried down to there is paid for by every wall. Where in the bay, its lot, the opening (half its width, foot, head), the balcony over it.
  float scene = -1.0, shown = 0.0, over_ = 0.0, inset = 0.0;
  vec2 on_ = vec2(0.0);
  vec3 lot_ = vec3(0.5), about = vec3(0.0);
  int what_ = 0; // 1 a bay, 2 an opening in it, 4 down to the floor, 8 one that things hang from, 16 also an awning, 32 with wall beside it
  float snow = 0.0, dark = 1.0, gloss = 0.0, crest = top + (floors < 1.5 ? 0.35 : 0.95);
  bool edge = !gl_FrontFacing || y > top || vInfo.x > 0.5;
  // Fourteen metres of thirty winters, begun somewhere else on every house.
  vec2 years = px < GONE ? (textureLod(uSurface, vec3((vec2(u, -y) + seed * vec2(3.7, 5.3)) / 14.0, 16.0), max(log2(px * 36.6) - 0.5, 0.0)).ba * 2.0 - 1.0) * fade_ : vec2(0.0);
  float aged = years.x, coat = years.y;
  aged *= !street ? 1.5 : mat < 0.5 ? 1.15 : mat < 1.5 ? 0.75 : mat < 2.5 ? 0.85 : mat < 3.5 ? 1.2 : 0.3;
  float lumps = edge ? noise(vec2(u * 0.9, seed * 7.0 + 0.5)) : 0.5, cap = crest - 0.07 - 0.11 * lumps;

  if (!gl_FrontFacing) {
    // The parapet's inner side, seen from above: whitewash, the snow blown against its foot and what lies along its top.
    N = -N;
    albedo = vec3(0.60, 0.57, 0.52) * (1.0 + 1.5 * aged);
    snow = max(smoothstep(-0.05 - px, 0.05 + px, top + 0.06 + 0.42 * lumps * lumps + 0.10 * noise(vec2(u * 4.1, seed)) - y), smoothstep(cap - px * 0.7, cap + px * 0.3, y));
  } else if (y > top) {
    albedo *= 1.0 + aged;
    if (street) {
      float line = smoothstep(px, 0.0, abs(y - top - 0.06) - (moulding > 0.5 ? 0.13 : 0.07));
      albedo = mix(albedo, moulding > 0.5 ? trimmed * 1.1 : albedo * 1.3 + 0.04, line);
      // Dentils under a worked cornice.
      if (moulding > 1.5) albedo *= 1.0 - 0.55 * box(vec2(abs(fract(u / 0.34) - 0.5) * 0.34, y), vec2(0.0, top + 0.27), vec2(0.075, 0.07), px) * detail;
    }
    // Soot runs from under the coping, and the snow hangs over it.
    albedo *= 1.0 - 0.22 * smoothstep(0.35, 0.75, noise(vec2(u * 2.9, seed)));
    snow = smoothstep(cap - px * 0.7, cap + px * 0.3, y);
  } else {
    float fy = y < GF ? y : y - GF - (fl - 1.0) * ST;
    vec2 slide = vec2(dot(V, T), V.y) / max(-dot(V, N), 0.12);
    vec3 dir = vec3(dot(V, T), V.y, -dot(V, N));
    float base = fl < 0.5 ? code(t4) : 0.0;

    // Weather: what ran down from the coping and from every ledge, damp by the pavement.
    // Some houses were painted last spring; on others it has been coming away for years.
    float left_ = street ? smoothstep(0.10, 0.95, fract(seed * 0.4142)) : 1.0;
    if (px < GONE) {
      albedo = matter(fade_, albedo, int(mat + 0.5), vec2(u, y), vec2(1.6 * aged, coat), seed, left_, px);
      if (mat < 0.5 || mat > 2.5 && mat < 3.5) albedo = mix(albedo, vec3(0.33, 0.285, 0.23) * (0.85 + 0.6 * aged), 0.80 * smoothstep(0.50, 0.74, -coat) * smoothstep(0.30, 0.62, left_));
      if (y > crest - 9.0) {
        float run = noise(vec2(u * 2.9, seed));
        albedo *= 1.0 - (street ? 0.34 : 0.50) * smoothstep(0.35, 0.75, run) * smoothstep(1.0, 0.0, (crest - y) * (0.11 + 0.3 * fract(run * 9.0)));
      }
      if (mat < 3.5) ledges(pixel, per, fade_, albedo, dark, mix(trimmed, wall, 0.30) * 1.10 + 0.03, u, fy, fl, top - y, L, seed, street, has(where, 2.0));
    }
    // Where it stands on a roof: less light at its foot, and the snow heaped there.
    if (vInfo.x > 0.5) {
      float foot = y - GF - (vInfo.x - 1.0) * ST;
      dark *= 1.0 - 0.34 * exp(-foot * 1.5);
      snow = smoothstep(-0.05 - px, 0.05 + px, 0.05 + 0.40 * lumps * lumps + 0.10 * noise(vec2(u * 4.1, seed)) - foot);
    }
    if (street && fl > 0.5 && has(where, 2.0)) albedo = mix(albedo, trimmed, box(vec2(0.0, fy), vec2(0.0, 0.14), vec2(9.0, 0.17), px));
    if (street && fl < 0.5) {
      albedo = lower * (0.86 + 0.2 * noise(vec2(u * 1.9, y * 0.4)));
      // A plinth, and the cornice that ends the ground floor.
      albedo = mix(albedo, albedo * 0.62, box(vec2(0.0, fy), vec2(0.0, 0.0), vec2(9.0, 0.55), px));
      albedo = mix(albedo, trimmed * 0.95, box(vec2(0.0, fy), vec2(0.0, GF - 0.09), vec2(9.0, 0.09), px));
    }
    if (y < 2.5) albedo *= mix(0.62, 1.0, smoothstep(0.0, 1.6, y - noise(vec2(u * 1.7, seed)) * 0.7));

    if (street && fl < 0.5 && L > 3.4 && style < 4.5 && (base < 0.5 || base < 1.5 && abs(style - 3.0) > 0.5)) {
      float n = max(1.0, floor(L / 4.4 + 0.5)), bw = L / n, bay = min(floor(u / bw), n - 1.0);
      float x = u - (bay + 0.5) * bw, key = hash3(vec3(bay, seed, floors + L));
      float hw = bw * 0.5 - 0.30;
      bool portal = n > 1.5 ? bay == floor(n * fract(seed * 0.31)) : base > 0.5 || L < 6.5 && key < 0.4;
      bool shut = !portal && key > (base > 0.5 ? 0.35 : 0.70);
      if (portal) {
        vec2 h = vec2(min(hw, 1.05), 1.3), c = vec2(0.0, 1.3), p = vec2(x, fy), q = p + slide * 0.32;
        float ring = box(p, c + vec2(0.0, 0.08), h + vec2(0.2, 0.2), px);
        float hole = box(p, c, h, px), door = box(q, c, h, px);
        albedo = mix(albedo, trimmed, ring);
        vec3 wood = mix(joinery * 0.6, vec3(0.03, 0.035, 0.035), step(0.6, key)) * boards(q, 0.21, px);
        float panel = max(abs(abs(q.x) - h.x * 0.5) - h.x * 0.34, abs(mod(q.y, 1.25) - 0.62) - 0.47);
        wood *= 1.0 - 0.45 * smoothstep(0.05, 0.0, abs(panel)) - 0.5 * smoothstep(0.02, 0.0, abs(q.x));
        albedo = mix(albedo, mix(wall * 0.3, wood, door), hole);
        glow += vec3(1.0, 0.62, 0.3) * box(q, vec2(0.0, 2.34), vec2(h.x - 0.1, 0.18), px) * hole * 0.8;
      } else {
        vec2 c = vec2(0.0, 1.62), h = vec2(hw, 1.36), p = vec2(x, fy), q = p + slide * 0.22;
        float hole = box(p, c, h, px), in_ = box(q, c, h, px);
        // The fascia, with the shop's name.
        vec2 sc = vec2(0.0, 3.42), sh = vec2(min(hw, 2.3), 0.31);
        float board = box(p, sc, sh + 0.06, px);
        float id = mod(floor(hash3(vec3(3.0, seed, L)) * 32.0) + bay * 11.0, 32.0); // no two alike in the same building
        vec4 t7 = fact(7);
        vec3 fascia = t7.a > 0.5 && bay < 1.5 ? dye(t7) : fract(id * 0.37) > 0.5 ? vec3(0.045) : fract(id * 0.61) > 0.5 ? vec3(0.5, 0.47, 0.42) : vec3(0.10, 0.11, 0.13) + 0.10 * cos(vec3(0.0, 2.1, 4.2) + id);
        float light = dot(fascia, vec3(0.33));
        albedo = mix(albedo, fascia, board);
        vec2 st = vec2(sc.x - p.x, p.y - sc.y) / sh * 0.5 + 0.5; // the run goes right to left for whoever reads it
        if (st.x > 0.0 && st.x < 1.0 && st.y > 0.0 && st.y < 1.0) {
          float ink = texture2D(uSigns, (vec2(mod(id, 4.0), 7.0 - floor(id / 4.0)) + st) / vec2(4.0, 8.0)).r;
          if (light > 0.22) { albedo *= 1.0 - 0.93 * ink; glow += fascia * (shut ? 0.02 : 0.42) * (1.0 - ink); }
          else glow += (fract(id * 0.71) < 0.75 ? vec3(1.0, 0.9, 0.74) : vec3(1.0, 0.30, 0.16)) * ink * (shut ? 0.12 : 1.4);
        }
        if (shut) {
          // Slats that curve, the damp that climbs, a dent, and rust where the rain stops.
          float slat = 0.5 + 0.5 * cos(q.y * 78.0), rusty = noise(vec2(q.x * 5.0, q.y * 0.7 + key * 30.0));
          vec3 metal = mix(vec3(0.27, 0.28, 0.29), vec3(0.20, 0.13, 0.09), step(0.85, key)) * mix(0.9, 0.65 + 0.5 * slat, detail);
          metal *= (0.72 + 0.5 * noise(vec2(q.x * 1.7, floor(q.y * 12.4) * 0.6 + key * 9.0))) * (1.0 - 0.45 * smoothstep(0.7, 0.0, q.y));
          metal = mix(metal, vec3(0.16, 0.075, 0.035) * (0.6 + 0.8 * slat), 0.75 * detail * smoothstep(0.62, 0.80, rusty + 0.25 * smoothstep(0.9, 0.0, q.y)));
          albedo = mix(albedo, mix(wall * 0.3, metal, in_), hole);
        } else {
          vec3 tone = mix(vec3(1.0, 0.70, 0.42), vec3(1.0, 0.92, 0.82), step(0.35, key)) * (0.55 + 0.9 * key);
          vec3 inside = tone * 0.5;
          if (close) {
            inside = room(q, dir, vec2(bw * 0.5, 0.0), 3.0, 5.5, tone, key + bay);
            inside *= (0.10 + 0.55 * inside) * (0.55 + 0.45 * noise(vec2(q.x * 0.9 + slide.x, q.y * 1.4))); // deeper than a flat: what is near its lamps shines, the rest falls away
            // Against the far wall, lit shelves or rails of clothes.
            vec2 back = p + slide * 3.4;
            float wide_ = bw * 0.5;
            if (abs(back.x) < wide_ && back.y > 0.1 && back.y < 2.7) {
              vec2 cell = vec2(back.x * (key > 0.35 ? 5.0 : 8.0), back.y / (key > 0.35 ? 0.44 : 1.2)), ci = floor(cell), cf = fract(cell);
              float r0 = hash2(ci + key * 77.0), tall0 = key > 0.35 ? 0.35 + 0.5 * r0 : 0.82;
              vec3 dyed = 0.42 + 0.40 * cos(vec3(0.0, 1.9, 3.9) + r0 * 6.3 + key * 20.0);
              dyed = mix(vec3(dot(dyed, vec3(0.33))), dyed, 0.55);
              float on0 = step(0.10, cf.y) * step(cf.y, tall0) * smoothstep(0.5, 0.42, abs(cf.x - 0.5)) * step(0.14, fract(r0 * 13.0));
              float strip = smoothstep(0.92, 1.0, cf.y);
              inside = mix(inside, tone * (0.09 + dyed * 0.34 * on0 + 0.55 * strip), 0.85 * detail);
            }
            // Spots along the ceiling.
            vec2 spot = vec2(p.x + slide.x * 1.4, 2.86 - p.y - slide.y * 1.4);
            float sx = abs(fract(spot.x / 0.9) - 0.5) * 0.9;
            inside += tone * 1.6 * smoothstep(0.09, 0.02, length(vec2(sx, spot.y * 1.6))) * detail;
            vec2 deep = p + slide * 0.75;
            bool clothes = id == 6.0 || id == 18.0 || id == 23.0 || id == 24.0 || id == 26.0;
            bool tables = id == 2.0 || id == 5.0 || id == 11.0 || id == 13.0 || id == 16.0 || id == 19.0 || id == 25.0;
            if (tables) {
              // Lamps over the tables, and the glow each leaves on its own.
              vec2 far_ = p + slide * 1.7;
              float lx = (fract(far_.x / 1.25) - 0.5) * 1.25;
              float shade = smoothstep(px * 2.0 + 0.01, 0.0, abs(lx) - 0.15 * smoothstep(2.18, 1.96, far_.y)) * step(1.94, far_.y) * step(far_.y, 2.16);
              inside *= 0.75;
              inside += tone * vec3(1.0, 0.72, 0.42) * (0.5 / (1.0 + 26.0 * (lx * lx + (far_.y - 1.9) * (far_.y - 1.9))));
              inside = mix(inside, vec3(0.05, 0.03, 0.02), smoothstep(0.012 + px, 0.0, abs(lx)) * step(2.16, far_.y) * 0.8);
              inside = mix(inside, tone * vec3(0.9, 0.55, 0.25), shade);
              float top_ = smoothstep(px * 2.0 + 0.01, 0.0, abs(lx) - 0.36) * step(abs(far_.y - 0.76), 0.022);
              float leg = smoothstep(px * 2.0 + 0.01, 0.0, abs(lx) - 0.03) * step(far_.y, 0.75);
              inside = mix(inside, tone * vec3(0.34, 0.20, 0.10), max(top_, leg * 0.6));
            } else if (clothes) {
              // Mannequins in their winter coats.
              float mx = deep.x / 0.95, mi = floor(mx), mu = (fract(mx) - 0.5) * 0.95, r = hash2(vec2(mi, key * 57.0)), my = deep.y - 0.28;
              float body = my < 0.75 ? 0.13 - 0.02 * step(abs(mu), 0.018) : my < 1.38 ? 0.15 + 0.07 * smoothstep(0.75, 1.32, my) : 0.05;
              float shape = smoothstep(px * 2.0 + 0.01, 0.0, abs(mu) - body) * step(0.0, my) * step(my, 1.44);
              shape = max(shape, smoothstep(px * 2.0 + 0.01, 0.0, length(vec2(mu, (my - 1.56) * 0.8)) - 0.085));
              vec3 coat = r < 0.3 ? vec3(0.30, 0.06, 0.05) : r < 0.55 ? vec3(0.42, 0.30, 0.18) : r < 0.8 ? vec3(0.05, 0.07, 0.12) : vec3(0.50, 0.47, 0.42);
              coat = my < 0.62 ? vec3(0.05, 0.05, 0.06) : my > 1.4 ? vec3(0.62, 0.55, 0.48) : coat;
              coat *= 0.65 + 1.6 * max(0.0, 0.5 - abs(mu + 0.03) * 2.6);
              inside = mix(inside, tone * coat, shape * step(0.18, fract(r * 7.0)));
              inside = mix(inside, tone * 0.30, step(deep.y, 0.28) * step(0.0, deep.y));
            } else {
              // Shelves of small things.
              float shelf = floor(deep.y / 0.52);
              vec2 g = vec2(deep.x * (3.4 + 3.0 * hash2(vec2(shelf, key * 31.0))), fract(deep.y / 0.52));
              float gi = floor(g.x), gx = fract(g.x) - 0.5, r = hash2(vec2(gi, shelf + key * 57.0));
              float tall = 0.3 + 0.5 * r, wide = 0.24 + 0.2 * hash1(r * 91.0);
              float ware_ = smoothstep(px * 4.0 + 0.02, 0.0, abs(gx) - wide * (r > 0.5 ? 1.0 : sqrt(max(0.0, 1.0 - pow(g.y / tall, 3.0))))) * step(g.y, tall) * step(0.09, g.y);
              float goods = step(0.22, hash1(r * 47.0)) * step(shelf, 2.0) * step(0.0, shelf);
              vec3 ware = 0.24 + 0.22 * cos(vec3(0.0, 1.1, 2.3) + hash1(r * 13.0) * 6.3);
              ware = mix(vec3(dot(ware, vec3(0.33))), ware, 0.6) * (0.55 + 1.2 * max(0.0, 0.45 - abs(gx + 0.1)));
              inside = mix(inside, tone * ware, ware_ * goods * detail * 0.95);
              inside = mix(inside, tone * 0.07, step(g.y, 0.07) * step(shelf, 3.0) * detail);
            }
          }
          float bars = max(smoothstep(0.05 + px, 0.05, abs(abs(q.x) - hw)), smoothstep(0.04 + px, 0.04, abs(q.x - hw * 0.34)));
          bars = max(bars, smoothstep(0.05 + px, 0.05, abs(q.y - 2.55)));
          vec3 pane = mix(inside * 0.95, vec3(0.02), bars * 0.9);
          // Behind glass nothing of the wall: a jamb, and then what is inside.
          albedo = mix(albedo, mix(wall * 0.22, vec3(0.012), in_), hole);
          glow += pane * in_ * hole;
          gloss = in_ * hole * (1.0 - bars) * 0.45; // lit from inside, a shop window gives little back
          // Christmas round the glass, on the shops that bother.
          if (close && fract(key * 7.3) < 0.55) {
            float edge = abs(max(abs(p.x) - h.x, abs(p.y - c.y) - h.y) + 0.05);
            float along = abs(p.x) > h.x - 0.1 ? p.y : p.x;
            float bulb = smoothstep(0.32, 0.1, abs(fract(along * 5.0) - 0.5)) * smoothstep(0.06, 0.0, edge);
            glow += (fract(key * 31.0) < 0.6 ? vec3(1.0, 0.62, 0.25) : 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + floor(along * 5.0) * 2.1)) * bulb * (0.7 + 0.5 * sin(uTime * 2.0 + floor(along * 5.0) * 1.9)) * detail * 1.6;
          }
        }
      }
    } else if (L > 1.5 && style < 4.5 || L > 1.7) {
      float want = street ? floor(counts.a * 255.0 + 0.5) * 0.1 : 3.6;
      float len = max(1.0, floor((row < 0.5 ? counts.r : row < 1.5 ? counts.g : counts.b) * 255.0 + 0.5));
      float n = max(1.0, floor(L / want + 0.5)), bw = L / n, bay = clamp(floor(u / bw), 0.0, n - 1.0);
      float x = u - (bay + 0.5) * bw;
      vec3 id = vec3(bay, fl, seed + floor(L * 3.0));
      vec3 lot = fract(id * vec3(0.1031, 0.1030, 0.0973));
      lot += dot(lot, lot.yxz + 33.33);
      lot = fract((lot.xxy + lot.yxx) * lot.zyx);
      float r1 = lot.x, r2 = lot.y, r3 = lot.z;
      float kind = street ? opening(stands, mod(n - 1.0 - bay, len)) : 0.0;
      if (style > 4.5) kind = 0.0;
      bool ribbon = kind > 4.5 && kind < 5.5, curtain = kind > 5.5 && kind < 6.5, blank = kind > 6.5, terrace = kind > 2.5 && kind < 3.5, glazed = kind > 1.5 && kind < 2.5;
      bool toFloor = kind > 0.5 && !ribbon && !curtain && !blank;
      // Widths and heights as each kind of opening has them.
      float half_ = shape_ < 0.5 || shape_ > 2.5 ? min(0.56, bw * 0.3) : shape_ < 1.5 ? min(0.72, bw * 0.32) : min(1.15, bw * 0.38);
      vec2 h = toFloor ? vec2(max(half_, shape_ < 0.5 ? 0.5 : 0.62), shape_ < 0.5 || shape_ > 2.5 ? 1.22 : 1.1) : vec2(half_, shape_ < 0.5 ? 0.98 : shape_ > 2.5 ? 0.95 : 0.68);
      if (terrace) h = vec2(bw * 0.43, 1.2);
      if (glazed) h = vec2(min(bw * 0.44, 1.35), 1.28);
      if (ribbon) h = vec2(bw * 0.5 - 0.11, 0.72);
      if (curtain) h = vec2(bw * 0.5 + 0.1, ST * 0.5 + 0.1);
      vec2 c = vec2(0.0, toFloor ? h.y + 0.04 : curtain ? ST * 0.5 : shape_ < 0.5 ? 1.42 : 1.62);
      if (!street) { h = vec2(0.5, 0.6); c = vec2(0.0, 1.55); }
      // Whoever has a party wall has few windows in it.
      if (!street && hash2(vec2(bay * 3.1 + seed, floor(L * 5.0))) > 0.40) blank = true;
      if (blank && (fl > 0.5 || !street)) { h = vec2(0.0001); c = vec2(0.0, -9.0); }
      if (style > 4.5) {
        // A church: blind below, and small windows up where the light is.
        bool lit = abs(fl - max(1.0, floors - 1.0)) < 0.5 && mod(bay, 2.0) < 0.5 && street;
        h = lit ? vec2(0.42, 0.85) : vec2(0.0001);
        c = lit ? vec2(0.0, 1.45) : vec2(0.0, -9.0);
      }
      if (fl < 0.5) {
        toFloor = false; terrace = false; glazed = false;
        if (base > 2.5 && base < 3.5 && bay < 1.5) { h = vec2(min(bw * 0.45, 1.6), 1.3); c = vec2(0.0, 1.3); }
        else if (base > 3.5 && base < 4.5) { h = vec2(bw * 0.38, 1.7); c = vec2(0.0, 1.7); }
        else if (base > 4.5) { h = vec2(0.0001); c = vec2(0.0, -9.0); }
        else { h.y = min(h.y, 0.85); c.y = 1.95; }
      }
      bool door = fl < 0.5 && base > 2.5 && base < 3.5 && bay < 1.5, porch = fl < 0.5 && base > 3.5 && base < 4.5;
      float drop = r2 < 0.30 ? 1.0 : r2 < 0.62 ? 0.18 + 0.5 * r3 : 0.0;
      if (style > 2.5 && street) drop *= 0.4;
      if (curtain || porch) drop = 0.0;
      if (door) drop = 1.0;
      float chance = style > 4.5 ? 0.0 : style > 2.5 || mat > 3.5 ? 0.24 : street ? 0.44 : 0.34;
      float on = porch ? 1.0 : step(r1, chance) * step(0.05, 1.0 - drop + 0.05);
      // The old bulb, the lamp in the corner, the kitchen's tube and the television. Most rooms are dim; one in some is not.
      float power = fract(r1 * 41.0);
      // In one of every fourteen lit windows somebody can be seen; next door, somebody else.
      if (r1 < chance && fract(r1 * 1301.7) < 0.046 && street && fl > 0.5 && !porch && !curtain && h.x > 0.45) {
        scene = mod(bay * 3.0 + fl * 2.0 + floor(seed * 0.37) + floor(N.x * 5.1 + N.z * 8.3 + 14.0), 8.0);
        r3 = fract(r3 * 7.0) * 0.8; drop = 0.0; on = 1.0; power = 0.78 + 0.2 * r2;
      }
      vec3 tone = porch ? vec3(1.0, 0.72, 0.45) * 0.4 : lampOf(power, r3);
      if (r3 > 0.94 && !porch) tone *= 0.7 + 0.3 * sin(uTime * 3.0 + r1 * 90.0 + sin(uTime * 7.3 + r1 * 40.0)); // the television
      inset = terrace || porch ? 1.4 : glazed || curtain ? 0.05 : ribbon ? 0.12 : mat > 1.5 || shape_ < 0.5 ? 0.24 : 0.16;
      vec2 p = vec2(x, fy), q = p + slide * inset;
      // A shutter is as pale as paper by day. At night, in its recess, it is one more grey of the wall.
      vec3 slat_ = (street && style < 2.5 && !door ? blinds(dye(t3), lot) : dye(t3)) * mix(0.85, 0.74, smoothstep(0.04, 0.16, px));
      float reach = kind < 1.5 ? (joined ? bw * 0.5 + 0.02 : h.x + 0.40) : h.x;
      float hole = box(p, c, h, px), in_ = box(q, c, h, px);
      if (shape_ > 2.5 && street && !curtain && !ribbon) {
        // Round heads.
        float r = h.x, up = c.y + h.y - r;
        hole *= p.y < up ? 1.0 : clamp(0.5 + (r - length(vec2(p.x, p.y - up))) / px, 0.0, 1.0);
        in_ *= q.y < up ? 1.0 : clamp(0.5 + (r - length(vec2(q.x, q.y - up))) / px, 0.0, 1.0);
      }

      pixel = vec4(vec2(x, fy) - reach_, vec2(x, fy) + reach_);
      bool opened = h.x > 0.01 && !curtain && !door && !porch;
      on_ = vec2(x, fy); lot_ = lot; about = vec3(h.x, c.y - h.y, c.y + h.y);
      what_ = 1 + (opened ? 2 : 0) + (toFloor ? 4 : 0) + (!ribbon && fl > 0.5 ? 8 : 0) + (street && !glazed && style < 4.5 ? 16 : 0) + (bw * 0.5 - h.x > 0.70 ? 32 : 0);
      if (street && !curtain) {
        if (has(where, 8.0) && fl > 0.5) albedo = mix(albedo, trimmed, box(vec2(abs(x) - bw * 0.5, 0.0), vec2(0.0), vec2(0.19, 9.0), px));
        if (has(where, 16.0) && !toFloor && fl > 0.5) albedo = mix(albedo, trimmed, box(p, vec2(0.0, (c.y - h.y) * 0.5), vec2(h.x, (c.y - h.y) * 0.5), px));
        if (has(where, 32.0) && fl > 0.5) albedo = mix(albedo, trimmed, step(min(u, L - u), 0.35 + 0.12 * step(0.5, fract(y / 0.8))));
        if (has(where, 4.0) || moulding > 1.5) {
          float ring = box(p, c, h + 0.15, px) + box(p, vec2(0.0, c.y + h.y + 0.2), vec2(h.x + 0.24, 0.05), px);
          albedo = mix(albedo, trimmed, min(ring, 1.0) * 0.95);
          dark *= 1.0 - 0.3 * box(p, vec2(0.0, c.y + h.y + 0.10), vec2(h.x + 0.2, 0.03), px) * detail;
        }
      }
      // The sill, with its snow, and the shadow it throws.
      float sill = toFloor || curtain || h.x < 0.01 || door || porch ? 0.0 : box(p, vec2(0.0, c.y - h.y - 0.05), vec2(ribbon ? h.x : h.x + 0.09, 0.05), px);
      albedo = mix(albedo, trimmed * 0.9 + 0.03, sill);
      snow = max(snow, sill * step(c.y - h.y - 0.05, fy) * step(0.5, fl));

      // Shutters: down, half down, up. In Murcia everyone has them. And only through the hole is there anything to see.
      if (hole > 0.0) {
      float blind = drop > 0.0 ? clamp((q.y - c.y - h.y + drop * 2.0 * h.y) / (px * fit.y) + 0.5, 0.0, 1.0) : 0.0;
      float panes = ribbon || curtain || glazed || terrace ? 1.0 : 0.0, pw = mix(h.x * 2.0, glazed ? 0.62 : 1.2, panes);
      float mull = panes > 0.5 ? abs(fract(q.x / pw + 0.5) - 0.5) * pw : abs(q.x);
      // Drawn no fatter than they are, or from the other pavement the frames would be the whole window.
      vec2 a = px * fit;
      float frame = max(panes > 0.5 && !glazed && !terrace ? 0.0 : line_(abs(abs(q.x) - h.x), 0.05, a.x), line_(mull, 0.04, a.x));
      frame = max(frame, line_(abs(abs(q.y - c.y) - h.y), 0.05, a.y));
      if (glazed) frame = max(frame, line_(abs(fract(q.y / 0.7) - 0.5) * 0.7, 0.035, a.y));
      if (curtain) frame = max(line_(mull, 0.035, a.x), line_(abs(fy - 0.02), 0.06, a.y));
      if (porch) frame = 0.0;
      vec3 slats = slat_ * mix(1.0, 0.73 + 0.59 * abs(sin(q.y * 62.0)), 1.0 - smoothstep(0.01, 0.03, px));
      if (door) slats = dye(t3) * mix(0.7, 0.55 + 0.4 * abs(sin(q.y * 11.0)), detail);

      vec3 pane = vec3(0.0);
      if (on > 0.5) {
        // As it goes away a room turns into a glow with its lamp in the upper half, which is all that is drawn of it from afar.
        pane = tone * (0.40 + 0.30 * smoothstep(c.y - h.y, c.y + h.y, q.y));
        if (px < 0.095) pane = mix(room(q, dir, vec2(bw * 0.5, 0.0), porch ? 3.6 : 2.75, 3.4, tone, r1 + r2), pane, smoothstep(0.06, 0.095, px));
        // Net curtains across, to both sides, or to one: and cloth of every colour, with the lamp behind it.
        float hung = fract(r2 * 9.7), across = hung < 0.30 ? 0.0 : h.x * (0.30 + 0.55 * fract(r3 * 5.1)), side = hung < 0.62 ? abs(q.x) : (q.x * (hung < 0.8 ? 1.0 : -1.0) + h.x) * 0.5;
        float net = smoothstep(across - 0.02, across + 0.02, side) * step(0.22, fract(r2 * 5.3)) * (porch ? 0.0 : 1.0);
        vec3 cloth = mix(vec3(0.95), 0.62 + 0.38 * cos(vec3(0.0, 1.7, 3.1) + r2 * 55.0), 0.45 * step(0.55, fract(r3 * 17.0)));
        pane = mix(pane, tone * cloth * (0.36 + 0.30 * exp(-1.6 * dot(q - c, q - c)) + 0.13 * sin(q.x * 46.0 + sin(q.y * 2.0)) * detail), net * 0.88 * step(scene, -0.5));
        if (scene > -0.5 && px < 0.095) {
          shown = 1.0 - smoothstep(0.07, 0.095, px);
          pane *= 1.0 - shown;
        }
      }
      float glass = in_ * (1.0 - frame) * (1.0 - blind);
      vec3 deepness = curtain ? wall * 0.16 : terrace ? wall * 0.3 : vec3(0.012);
      vec3 body = mix(mix(deepness, slats, blind), joinery, frame * (1.0 - blind * 0.7));
      // What is seen of the recess: its floor, that looks at the sky and has snow on it, or the side that is in the light or out of it.
      float west_ = dot(T.xz, vec2(-0.640, 0.768)), under_ = step(q.y, c.y - h.y);
      vec3 jamb = terrace || porch ? wall * 0.7 : mix(wall * (0.62 + 0.42 * west_ * -sign(slide.x)), trimmed * 1.5 + 0.10, under_);
      albedo = mix(albedo, mix(jamb, body, in_), hole);
      glow += pane * glass * hole * (curtain ? smoothstep(0.7, 0.8, fy) : 1.0); // what is over the slab gives no light
      shown *= glass * hole;
      // Light that leaks through a shutter that is down on a lit room.
      glow += vec3(1.0, 0.6, 0.3) * (0.035 + 0.16 * (1.0 - smoothstep(0.016, 0.034, px)) * smoothstep(0.80, 1.0, sin(q.y * 62.0)) * step(0.5, fract(r2 * 23.0))) * blind * in_ * hole * step(r1, chance) * (door ? 0.0 : 1.0);
      gloss = porch ? 0.0 : glass * hole;
      dark *= mix(1.0, terrace || porch ? 0.55 : 0.80, hole * (1.0 - in_));
      dark *= carved(pixel, per, fade_, -h.x, h.x, c.y + h.y, fy, hole * (curtain ? 0.0 : 1.0), west_);
      }

      float rail_ = code(t3);
      if (fl > 0.5 && (kind > 0.5 && kind < 1.5 || terrace || kind > 3.5 && kind < 4.5)) {
        // Far off the balcony is drawn on the wall; near, a real one hangs over it.
        bool out_ = kind < 1.5;
        albedo = mix(albedo, trimmed, box(p, vec2(0.0, 0.02), vec2(reach + 0.02, 0.07), px) * (out_ ? 1.0 : 0.0));
        float rail = box(p, vec2(0.0, 0.52), vec2(reach, 0.46), px) * (out_ && close ? 1.0 - detail : 1.0);
        float bars = rail_ > 1.5 && rail_ < 2.5 ? 1.0 : rail_ > 2.5 ? 0.35 : close ? mix(0.28, smoothstep(0.018 + px, 0.012, abs(fract(x / 0.13) - 0.5) * 0.13) + step(0.93, fy), detail) : 0.28;
        bars = min(bars, 1.0);
        albedo = mix(albedo, dye(fact(5)), rail * bars);
        glow *= 1.0 - rail * bars * 0.9;
        shown *= 1.0 - rail * bars;
        gloss *= 1.0 - rail * bars;
        over_ = out_ && fl < floors - 1.5 ? reach : 0.0;
      }
    }
  }

  if (what_ > 0 && px < GONE) {
    pixel = vec4(on_ - reach_, on_ + reach_);
    if (over_ > 0.0) dark *= 1.0 - 0.60 * part(-over_, over_, ST - 1.0, ST) * smoothstep(ST - 1.0, ST - 0.08, on_.y);
    if ((what_ & 6) == 2) wept(pixel, per, fade_, dark, -about.x, about.x, about.y, on_.y, (street ? 0.35 + 0.65 * smoothstep(0.10, 0.95, fract(seed * 0.4142)) : 1.0) * (0.35 + 0.65 * fract(lot_.y * 7.7)));
    if ((what_ & 10) == 10) {
      float bare_ = 1.0 - hung(pixel, per, fade_, albedo, dark, snow, lot_, on_.x, on_.y, -about.x, about.x, about.y, about.z, (what_ & 32) != 0, seed, street, (what_ & 4) != 0, (what_ & 16) != 0, style < 2.5 && fract(seed * 0.2771) > 0.50, px);
      glow *= 0.07 + 0.93 * bare_;
      shown *= bare_;
      gloss *= bare_;
    }
  }

  vec4 m = streetLight(vP.xz + N.xz * 1.5);
  vec2 bump = relief > 0.0 ? grain(relief, vec2(u, y), px) : vec2(0.0), facet = lot_.yz - 0.5; // no two panes hang quite straight
  // The lamps stand below what they light, a little to one side.
  float lean = 1.0 + dot(bump, vec2(0.35, -0.65)) * 0.8;
  vec3 light = m.rgb * upWall(y) * 1.15 * (0.55 + 0.45 * smoothstep(0.0, 1.2, y)) * max(lean, 0.2);
  float open = mix(m.a, 1.0, smoothstep(6.0, 26.0, y));
  light += uSkyLight * open * (0.62 + 0.38 * dot(N, normalize(vec3(-0.5, 0.0, 0.6)))) * (1.0 + 0.35 * bump.y);
  if (uBeam.w > 0.0) light += beam(vP) * max(-dot(normalize(vP - uBeam.xyz), N), 0.0);
  albedo = mix(albedo, vec3(0.80, 0.85, 0.93), snow * uSnow);
  light *= 1.0 + 0.45 * snow * uSnow; // it lies on its back, to the sky
  vec3 color = albedo * light * dark + glow;
  if (gloss > 0.02) {
    // Glass gives back the sky over the roofs opposite, or their snow and the lit street from below.
    float graze = 1.0 - max(-dot(V, N), 0.0);
    graze *= graze;
    vec3 R = reflect(V, normalize(N + T * facet.x * 0.05 + vec3(0.0, facet.y * 0.07, 0.0)));
    float fres = (mat > 3.5 ? 0.20 : mix(0.11, 0.075, smoothstep(0.05, 0.2, px))) + 0.75 * graze * graze, west = max(dot(R.xz, vec2(-0.86, 0.51)), 0.0);
    vec3 above = mix(vec3(0.15, 0.15, 0.20) + vec3(0.30, 0.13, 0.07) * west * west * west, uSkyLight * 0.85, smoothstep(0.0, 0.45, R.y));
    vec3 below = uSkyLight * (0.35 + 0.5 * (close && px < 0.05 ? smoothstep(0.35, 0.65, noise(vP.xz * 0.21 + R.xz * 6.0)) : fract(facet.x * 7.0))) + (close && px < 0.05 ? streetLight(vP.xz + R.xz * 7.0).rgb * 0.35 : m.rgb * 0.2);
    color += gloss * fres * mix(below, above, smoothstep(-0.12, 0.02, R.y + facet.y * 0.1));
  }
  if (shown > 0.0) {
    vec2 slide = vec2(dot(V, T), V.y) / max(-dot(V, N), 0.12);
    color += shown * evening(scene, on_ + slide * inset, slide, (what_ & 4) != 0 ? 0.0 : about.y, lampOf(0.78 + 0.2 * lot_.y, fract(lot_.z * 7.0) * 0.8), lot_.x + lot_.y, px);
  }
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/**
 * The same houses from where a window is a few pixels: a program of its own, short, because all of it in one is more than
 * the card can keep in hand, and every wall in the city would pay for it. Both have to look alike where a tile changes
 * from one to the other (`scenery.ts`): what is changed above is changed here.
 */
export const FAR_WALL_FRAGMENT = /* glsl */ `
#if defined(LITE) && !defined(DISTANT)
#define DISTANT
#endif
${COMMON}
uniform sampler2D uSigns;
uniform sampler2D uFacade;
varying vec3 vP;
varying vec3 vN;
varying vec2 vRun;
flat varying vec4 vInfo; // base, top, hidden, style
flat varying vec2 vTint; // seed, facade record

const float GF = 4.2;
const float ST = 3.05;

ivec2 record;
vec4 fact(int k) { return texelFetch(uFacade, record + ivec2(k, 0), 0); }
vec3 dye(vec4 t) { return t.rgb * t.rgb * (0.85 + 0.27 * t.rgb); }
int code(vec4 t) { return int(t.a * 255.0 + 0.5); }
int opening(int row, int bay) {
  ivec4 t = ivec4(fact(8 + row) * 255.0 + 0.5);
  int pair = t[(bay >> 1) & 3];
  return (bay & 1) == 0 ? pair & 15 : pair >> 4;
}
/** The patch of wall in the pixel, and one over its sides. What share of it lies between two uprights, or two heights. */
vec4 pixel;
vec2 per;
float wide(float a, float b) { return max(min(pixel.z, b) - max(pixel.x, a), 0.0) * per.x; }
float high(float a, float b) { return max(min(pixel.w, b) - max(pixel.y, a), 0.0) * per.y; }
${LIFE}
${HOMES}
/** What it is made of, from the photographs: brick, stone, or render for the rest. Gone by the time a brick is less than a pixel. */
vec3 skin(int mat, vec3 colour, vec2 at, float px) {
  float size = mat == 1 ? 0.80 : mat == 2 ? 0.40 : 0.23;
  return colour * mix(vec3(1.0), textureLod(uSurface, vec3(at * size, mat == 1 ? 6.0 : mat == 2 ? 7.0 : 4.0), max(log2(px * size * 512.0) - 0.4, 0.0)).rgb * 2.0, (mat == 1 || mat == 2 ? 0.85 : 0.90) * (1.0 - 0.9 * smoothstep(0.02, 0.065, px)));
}
/** A shop window for whoever goes by above: coats on their stands, tables under their lamps or shelves of small things, with the light in pools and the back of the shop in the dark. at: a step behind the glass, from its middle and the pavement. */
vec3 wares(vec2 at, int sort, float key, vec3 tone, float px) {
  bool coats = (0x05840040 >> sort & 1) == 1, tables = (0x02092824 >> sort & 1) == 1;
  float w = tables ? 1.25 : coats ? 0.95 : 0.34, n = floor(at.x / w), x = (fract(at.x / w) - 0.5) * w, shelf = coats || tables ? 0.0 : floor(at.y / 0.52), soft = px * 0.8 + 0.01;
  float r = hash2(vec2(n + 0.5, shelf + key * 57.0)), pool = fract(at.x * 0.55 + key * 9.0) - 0.5;
  vec3 c = tone * (0.20 + 0.95 * smoothstep(0.6, 3.1, at.y) * exp(-pool * pool * 9.0) + 0.12 * sin(at.x * 2.3 + key * 40.0 + 0.8 * sin(at.y * 2.9)));
  if (coats) {
    float y = at.y - 0.28, body = y < 0.75 ? 0.12 : y < 1.42 ? 0.15 + 0.10 * (y - 0.75) : 0.09;
    vec3 coat = y > 1.42 ? vec3(0.62, 0.55, 0.48) : y < 0.62 ? vec3(0.05, 0.05, 0.06) : r < 0.3 ? vec3(0.40, 0.07, 0.06) : r < 0.55 ? vec3(0.46, 0.32, 0.18) : r < 0.8 ? vec3(0.06, 0.09, 0.17) : vec3(0.55, 0.52, 0.46);
    c = mix(c, tone * coat * (1.5 - 3.0 * abs(x + 0.03)), smoothstep(soft, -soft, abs(x) - body) * step(y, 1.68) * step(0.18, fract(r * 7.0)));
    c = mix(c, tone * 0.30, smoothstep(0.28 + soft, 0.28 - soft, at.y));
  } else if (tables) {
    c = c * 0.8 + tone * vec3(1.1, 0.78, 0.44) * (0.75 / (1.0 + 14.0 * (x * x + (at.y - 1.75) * (at.y - 1.75))));
    c = mix(c, tone * vec3(0.30, 0.17, 0.09), smoothstep(soft, -soft, max(abs(x) - 0.38, abs(at.y - 0.62) - 0.14)));
  } else {
    float h = at.y - shelf * 0.52, tall = 0.16 + 0.24 * r;
    vec3 ware = 0.34 + 0.30 * cos(vec3(0.0, 1.1, 2.3) + r * 23.0);
    ware = mix(vec3(dot(ware, vec3(0.33))), ware, 0.55);
    c = c * 0.62 + tone * 0.55 * smoothstep(0.40, 0.52, h);
    c = mix(c, tone * ware * (0.6 + 0.8 * r), smoothstep(soft, -soft, max(abs(x) - 0.08 - 0.06 * fract(r * 9.0), h - tall)) * step(0.2, fract(r * 13.0)) * step(at.y, 2.6));
    c = mix(c, tone * 0.10, smoothstep(0.03 + soft, 0.03 - soft, h) * 0.7);
  }
  return c;
}
void main() {
  vec3 N = vN, ray = vP - cameraPosition;
  float far = length(ray), style = vInfo.w, seed = vTint.x, floors = vInfo.y;
  vec3 V = ray / far;
  int id_ = int(vTint.y + 0.5);
  record = ivec2((id_ % 64) * 12, id_ / 64);
  float u = vRun.x * 0.01, L = max(vRun.y * 0.01, 0.1), y = vP.y;
  // A little over the pixel, and nothing trembles as the city turns.
  vec2 foot = 1.35 * max(vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(y), dFdy(y)))), 7e-4);
  per = 1.0 / foot;
  bool street = vInfo.z < 0.5;
  float top = floors < 1.5 ? GF : GF + (floors - 1.0) * ST;

  vec4 t0 = fact(0), t1 = fact(1), t2 = fact(2);
  vec3 wall = dye(t0), trimmed = dye(t1);
  int mat = code(t0), where = code(t1), form = code(t2), moulding = (form >> 2) & 3;
  // As above: how much of the wall falls in a pixel.
  float px = max(sqrt(foot.x * foot.y), 0.55 * max(foot.x, foot.y)) * 0.74, bare = fract(seed * 0.7237);
  float fade_ = LIVED ? smoothstep(GONE, 0.14, px) : 0.0;
  if (!street) {
    float fl = floor((y - GF) / ST);
    wall = bared(pixel, per, fade_, wall, u, y, y < GF ? y : y - GF - fl * ST, L, seed, top + 0.95);
    mat = bare > 0.68 && bare < 0.86 ? 1 : 0; where = 0; moulding = 0;
  }
  vec3 albedo = wall, glow = vec3(0.0);
  float facet = 0.0;
  float snow = 0.0, dark = 1.0, gloss = 0.0, crest = top + (floors < 1.5 ? 0.35 : 0.95);

  bool edge = !gl_FrontFacing || y > top;
  // Fourteen metres of thirty winters, begun somewhere else on every house.
  vec2 years = LIVED && px < GONE ? (textureLod(uSurface, vec3((vec2(u, -y) + seed * vec2(3.7, 5.3)) / 14.0, 16.0), max(log2(px * 36.6) - 0.5, 0.0)).ba * 2.0 - 1.0) * fade_ : vec2(0.0);
  years.x *= !street ? 1.5 : mat < 1 ? 1.15 : mat < 2 ? 0.75 : mat < 3 ? 0.85 : mat < 4 ? 1.2 : 0.3;
  #ifdef LITE
  // Only up at a window, as closeups.ts goes: from the air a brick is never there to be told.
  if (px < 0.03 && mat < 4 && gl_FrontFacing && !(street && y < GF)) albedo = skin(mat, albedo, vec2(u, y), px);
  #endif
  #ifndef DISTANT
  if (px < 0.065 && mat < 4 && gl_FrontFacing && !(street && y < GF)) albedo = skin(mat, albedo, vec2(u, y), px);
  #endif
  if (edge) {
    pixel = vec4(0.0, y - 0.5 * foot.y, 1.0, y + 0.5 * foot.y);
    // The snow lies in heaps along its top and blown against its foot.
    float lump = LIVED && px < GONE ? mix(0.5, noise(vec2(u * 0.9, seed * 7.0 + 0.5)), fade_) : 0.5;
    snow = high(crest - 0.07 - 0.11 * lump, 1e3);
    if (!gl_FrontFacing) {
      N = -N;
      albedo = vec3(0.60, 0.57, 0.52) * (1.0 + 1.5 * years.x);
      snow = min(snow + high(-1e3, top + 0.11 + 0.42 * lump * lump), 1.0);
    } else {
      albedo *= 1.0 + years.x - 0.22 * fade_ * smoothstep(0.35, 0.75, lump);
      if (street) albedo = moulding > 0 ? mix(albedo, trimmed * 1.1, high(top - 0.07, top + 0.19)) : mix(albedo, albedo * 1.3 + 0.04, high(top - 0.01, top + 0.13));
      albedo *= 0.92;
    }
  } else {
    float fl = y < GF ? 0.0 : 1.0 + floor((y - GF) / ST), fy = y < GF ? y : y - GF - (fl - 1.0) * ST;
    vec2 slide = vec2(dot(V, vec3(-N.z, 0.0, N.x)), V.y) / max(-dot(V, N), 0.12);
    vec4 t4 = fl < 0.5 ? fact(4) : vec4(0.0);
    int base = code(t4);
    pixel.yw = fy + vec2(-0.5, 0.5) * foot.y;
    if (vInfo.x > 0.5) {
      // It stands on a roof: less light at its foot, and the snow heaped there.
      float up = y - GF - (vInfo.x - 1.0) * ST;
      dark *= 1.0 - 0.34 * exp(-up * 1.5);
      snow = clamp((0.20 - up) * per.y + 0.5, 0.0, 1.0);
    }
    float left_ = street ? smoothstep(0.10, 0.95, fract(seed * 0.4142)) : 1.0;
    if (LIVED && px < GONE) {
      albedo = matter(fade_, albedo, mat, vec2(u, y), years * vec2(1.6, 1.0), seed, left_, px);
      if (mat == 0 || mat == 3) albedo = mix(albedo, vec3(0.33, 0.285, 0.23), 0.80 * smoothstep(0.50, 0.74, -years.y) * smoothstep(0.30, 0.62, left_));
      if (mat < 4) ledges(pixel, per, fade_, albedo, dark, mix(trimmed, wall, 0.30) * 1.10 + 0.03, u, fy, fl, top - y, L, seed, street, (where & 2) != 0);
    }
    if (street) {
      if (fl < 0.5) {
        albedo = dye(t4) * 0.96;
        albedo *= 1.0 - 0.38 * high(-9.0, 0.55);
        albedo = mix(albedo, trimmed * 0.95, high(GF - 0.18, 9.0));
      } else if ((where & 2) != 0) albedo = mix(albedo, trimmed, high(-9.0, 0.31));
    }
    if (y < 2.5) albedo *= mix(0.62, 1.0, smoothstep(0.0, 1.6, y - 0.35));

    if (street && fl < 0.5 && L > 3.4 && style < 4.5 && (base == 0 || base == 1 && abs(style - 3.0) > 0.5)) {
      float n = max(1.0, floor(L / 4.4 + 0.5)), bw = L / n, bay = min(floor(u / bw), n - 1.0);
      float x = u - (bay + 0.5) * bw, key = hash3(vec3(bay, seed, floors + L)), hw = bw * 0.5 - 0.30;
      pixel.xz = x + vec2(-0.5, 0.5) * foot.x;
      bool portal = n > 1.5 ? bay == floor(n * fract(seed * 0.31)) : base > 0 || L < 6.5 && key < 0.4;
      bool shut = !portal && key > (base > 0 ? 0.35 : 0.70);
      if (portal) {
        float w = min(hw, 1.05), hole = wide(-w, w) * high(0.0, 2.6);
        vec2 off = slide * 0.32;
        albedo = mix(albedo, trimmed, wide(-w - 0.2, w + 0.2) * high(-0.12, 2.88));
        albedo = mix(albedo, mix(wall * 0.3, mix(dye(t2) * 0.6, vec3(0.03, 0.035, 0.035), step(0.6, key)) * 0.85, wide(-w - off.x, w - off.x) * high(-off.y, 2.6 - off.y)), hole);
        glow = vec3(1.0, 0.62, 0.3) * wide(0.1 - w - off.x, w - 0.1 - off.x) * high(2.16 - off.y, 2.52 - off.y) * hole * 0.8;
      } else {
        vec2 off = slide * 0.22, q = vec2(x, fy) + off, sh = vec2(min(hw, 2.3), 0.31), st = vec2(-x, fy - 3.42) / sh * 0.5 + 0.5;
        float hole = wide(-hw, hw) * high(0.26, 2.98), in_ = wide(-hw - off.x, hw - off.x) * high(0.26 - off.y, 2.98 - off.y);
        float id = mod(floor(hash3(vec3(3.0, seed, L)) * 32.0) + bay * 11.0, 32.0);
        vec4 t7 = fact(7);
        vec3 fascia = t7.a > 0.5 && bay < 1.5 ? dye(t7) : fract(id * 0.37) > 0.5 ? vec3(0.045) : fract(id * 0.61) > 0.5 ? vec3(0.5, 0.47, 0.42) : vec3(0.10, 0.11, 0.13) + 0.10 * cos(vec3(0.0, 2.1, 4.2) + id);
        albedo = mix(albedo, fascia, wide(-sh.x - 0.06, sh.x + 0.06) * high(3.05, 3.79));
        if (st.x > 0.0 && st.x < 1.0 && st.y > 0.0 && st.y < 1.0) {
          #if defined(DISTANT) && !defined(LITE)
          const float ink = 0.17; // the lettering is a grey
          #else
          float ink = texture2D(uSigns, (vec2(mod(id, 4.0), 7.0 - floor(id / 4.0)) + st) / vec2(4.0, 8.0)).r;
          #endif
          if (dot(fascia, vec3(0.33)) > 0.22) { albedo *= 1.0 - 0.93 * ink; glow = fascia * (shut ? 0.02 : 0.42) * (1.0 - ink); }
          else glow = (fract(id * 0.71) < 0.75 ? vec3(1.0, 0.9, 0.74) : vec3(1.0, 0.30, 0.16)) * ink * (shut ? 0.12 : 1.4);
        }
        vec3 inner = vec3(0.012);
        if (shut) inner = mix(vec3(0.27, 0.28, 0.29), vec3(0.20, 0.13, 0.09), step(0.85, key)) * 0.87 * (1.0 - 0.45 * smoothstep(0.7, 0.0, q.y));
        else {
          vec3 tone = mix(vec3(1.0, 0.70, 0.42), vec3(1.0, 0.92, 0.82), step(0.35, key)) * (0.26 + 0.43 * key);
          #if defined(DISTANT) && !defined(LITE)
          const float bars = 0.22;
          #else
          if (px < 0.17) tone = mix(wares(vec2(x, fy) + slide * 0.75, int(id + 0.5), key, tone, px), tone, smoothstep(0.10, 0.17, px));
          float bars = max(max(smoothstep(0.05 + px, 0.05, abs(abs(q.x) - hw)), smoothstep(0.04 + px, 0.04, abs(q.x - hw * 0.34))), smoothstep(0.05 + px, 0.05, abs(q.y - 2.55)));
          #endif
          in_ *= hole;
          glow += mix(tone, vec3(0.02), bars * 0.9) * in_;
          gloss = in_ * (1.0 - bars) * 0.45;
        }
        albedo = mix(albedo, mix(wall * 0.22, inner, in_), hole);
      }
    } else if (L > 1.5 && style < 4.5 || L > 1.7) {
      vec4 counts = fact(11), t3 = fact(3);
      int row = fl > 1.5 && fl > floors - 1.5 ? 2 : fl < 1.5 && fl > 0.5 ? 1 : 0, shape_ = form & 3;
      float want = street ? floor(counts.a * 255.0 + 0.5) * 0.1 : 3.6;
      float len = max(1.0, floor(counts[row] * 255.0 + 0.5));
      float n = max(1.0, floor(L / want + 0.5)), bw = L / n, bay = clamp(floor(u / bw), 0.0, n - 1.0), x = u - (bay + 0.5) * bw;
      vec3 id = vec3(bay, fl, seed + floor(L * 3.0)), lot = fract(id * vec3(0.1031, 0.1030, 0.0973));
      lot += dot(lot, lot.yxz + 33.33);
      lot = fract((lot.xxy + lot.yxx) * lot.zyx);
      float r1 = lot.x, r2 = lot.y, r3 = lot.z;
      int kind = street && style < 4.5 ? opening(row, int(mod(n - 1.0 - bay, len) + 0.5)) : 0;
      bool ribbon = kind == 5, curtain = kind == 6, blank = kind > 6, terrace = kind == 3, glazed = kind == 2;
      bool toFloor = kind > 0 && kind < 5;
      float half_ = shape_ == 0 || shape_ == 3 ? min(0.56, bw * 0.3) : shape_ == 1 ? min(0.72, bw * 0.32) : min(1.15, bw * 0.38);
      vec2 h = toFloor ? vec2(max(half_, shape_ == 0 ? 0.5 : 0.62), shape_ == 0 || shape_ == 3 ? 1.22 : 1.1) : vec2(half_, shape_ == 0 ? 0.98 : shape_ == 3 ? 0.95 : 0.68);
      if (terrace) h = vec2(bw * 0.43, 1.2);
      if (glazed) h = vec2(min(bw * 0.44, 1.35), 1.28);
      if (ribbon) h = vec2(bw * 0.5 - 0.11, 0.72);
      if (curtain) h = vec2(bw * 0.5 + 0.1, ST * 0.5 + 0.1);
      float c = toFloor ? h.y + 0.04 : curtain ? ST * 0.5 : shape_ == 0 ? 1.42 : 1.62;
      if (!street) {
        h = vec2(0.5, 0.6); c = 1.55;
        blank = blank || hash2(vec2(bay * 3.1 + seed, floor(L * 5.0))) > 0.40;
      }
      if (blank && (fl > 0.5 || !street)) { h = vec2(0.0001); c = -9.0; }
      if (style > 4.5) {
        bool lit = abs(fl - max(1.0, floors - 1.0)) < 0.5 && mod(bay, 2.0) < 0.5 && street;
        h = lit ? vec2(0.42, 0.85) : vec2(0.0001);
        c = lit ? 1.45 : -9.0;
      }
      bool door = false, porch = false;
      if (fl < 0.5) {
        toFloor = false; terrace = false; glazed = false;
        door = base == 3 && bay < 1.5; porch = base == 4;
        if (door) { h = vec2(min(bw * 0.45, 1.6), 1.3); c = 1.3; }
        else if (porch) { h = vec2(bw * 0.38, 1.7); c = 1.7; }
        else if (base > 4) { h = vec2(0.0001); c = -9.0; }
        else { h.y = min(h.y, 0.85); c = 1.95; }
      }
      if (c > 0.0) {
      float drop = r2 < 0.30 ? 1.0 : r2 < 0.62 ? 0.18 + 0.5 * r3 : 0.0;
      if (style > 2.5 && street) drop *= 0.4;
      if (curtain || porch) drop = 0.0;
      if (door) drop = 1.0;
      float chance = style > 4.5 ? 0.0 : style > 2.5 || mat > 3 ? 0.24 : street ? 0.44 : 0.34, power = fract(r1 * 41.0), scene = -1.0;
      float on = porch ? 1.0 : step(r1, chance) * step(0.05, 1.0 - drop + 0.05);
      if (r1 < chance && fract(r1 * 1301.7) < 0.046 && street && fl > 0.5 && !curtain && h.x > 0.45) {
        // Whoever is at home there, still has the lamp on from here.
        scene = mod(bay * 3.0 + fl * 2.0 + floor(seed * 0.37) + floor(N.x * 5.1 + N.z * 8.3 + 14.0), 8.0);
        r3 = fract(r3 * 7.0) * 0.8; drop = 0.0; on = 1.0; power = 0.78 + 0.2 * r2;
      }
      vec3 tone = porch ? vec3(1.0, 0.72, 0.45) * 0.4 : (0.24 + 1.05 * power * power) * (r3 < 0.42 ? vec3(1.0, 0.57, 0.26) : r3 < 0.68 ? vec3(1.0, 0.68, 0.40) : r3 < 0.86 ? vec3(1.0, 0.84, 0.63) : r3 < 0.94 ? vec3(0.86, 0.95, 0.92) : vec3(0.40, 0.58, 1.0));
      float inset = terrace || porch ? 1.4 : glazed || curtain ? 0.05 : ribbon ? 0.12 : mat > 1 || shape_ == 0 ? 0.24 : 0.16;
      vec3 slat_ = (street && style < 2.5 && !door ? blinds(dye(t3), lot) : dye(t3)) * 0.74;

      // A window is a few pixels. Everything in it gives its colour for the share it takes, and none is left out:
      // the slab, the sill with its snow, the recess, the shutter, the glass, the rail across it.
      pixel.xz = x + vec2(-0.5, 0.5) * foot.x;
      vec2 off = slide * inset;
      float l = -h.x, r = h.x, b = c - h.y, t = c + h.y, l2 = max(l, l - off.x), r2_ = min(r, r - off.x), b2 = max(b, b - off.y), t2_ = min(t, t - off.y);
      bool opened = LIVED && !curtain && !door && !porch && px < GONE;
      if (opened && !toFloor) wept(pixel, per, fade_, dark, l, r, b, fy, (0.35 + 0.65 * left_) * (0.35 + 0.65 * fract(r2 * 7.7)));
      float across = wide(l, r), in_x = wide(l2, r2_), hole = across * high(b, t);
      if (street && !curtain) {
        #ifndef LITE
        if (fl > 0.5) {
          if ((where & 8) != 0) albedo = mix(albedo, trimmed, clamp((0.19 - bw * 0.5 + abs(x)) * per.x + 0.5, 0.0, 1.0));
          if ((where & 16) != 0 && !toFloor) albedo = mix(albedo, trimmed, across * high(0.0, b));
          if (LIVED && (where & 32) != 0) albedo = mix(albedo, trimmed, clamp((0.41 - min(u, L - u)) * per.x + 0.5, 0.0, 1.0));
        }
        #endif
        if ((where & 4) != 0 || moulding > 1) albedo = mix(albedo, trimmed, wide(l - 0.15, r + 0.15) * high(b - 0.15, t + 0.15) * 0.95);
      }
      float in_ = in_x * high(b2, t2_), glass = in_x * high(b2, min(t2_, t - off.y - drop * 2.0 * h.y)), blind = max(in_ - glass, 0.0);
      if (!toFloor && !curtain && !door && !porch) {
        float sill = wide(l - 0.09, r + 0.09) * high(b - 0.10, b);
        albedo = mix(albedo, trimmed * 0.9 + 0.03, sill);
        if (fl > 0.5) snow = max(snow, sill);
      }
      // Its frame, and the bars that part it.
      #ifdef DISTANT
      float frame = curtain ? 0.08 * glass : 0.24 * glass;
      #else
      bool panes = ribbon || curtain || glazed || terrace;
      float pw = glazed ? 0.62 : 1.2, qx = x + off.x, bar = panes ? abs(fract(qx / pw + 0.5) - 0.5) * pw : abs(qx);
      float frame = max(curtain ? 0.0 : max(glass - wide(l2 + 0.06, r2_ - 0.06) * high(b2 + 0.06, t2_ - 0.06), 0.0), glass * clamp((0.04 - bar) * per.x + 0.5, 0.0, 1.0) * min(1.0, 0.08 * per.x));
      #endif
      glass -= frame;
      float west_ = dot(vec2(-N.z, N.x), vec2(-0.640, 0.768)), floor_ = 0.0;
      vec3 jamb = wall * (terrace || porch ? 0.38 : 0.23);
      if (opened && !terrace) {
        floor_ = fade_ * across * high(b, min(b - off.y, t));
        jamb = mix(jamb, wall * (0.50 + 0.34 * west_ * -sign(slide.x)), fade_);
      }
      albedo = albedo * (1.0 - hole) + (trimmed * 1.2 + 0.08) * floor_ + jamb * max(hole - in_ - floor_, 0.0) + slat_ * blind + dye(t2) * (0.9 * frame) + (curtain ? wall * 0.16 : terrace ? wall * 0.3 : vec3(0.012)) * glass;
      dark *= 1.0 - 0.35 * (1.0 - fade_) * across * high(t - 0.35, t);
      if (opened) dark *= carved(pixel, per, fade_, l, r, t, fy, hole * fade_, west_);
      if (tone.r * glass > 0.0) {
      // Of somebody's curtains, only the shade they give the lamp.
      float melt = smoothstep(0.5, 1.0, max(foot.x / bw, foot.y / ST)), qy = fy + off.y - c; // when a bay is not two pixels wide, which of them are lit stops mattering
      on = mix(on, chance * 0.7, melt);
      vec3 inside = tone * (0.36 + 0.18 * smoothstep(-h.y, h.y, qy) + 0.16 * fract(r2 * 9.7));
      #ifndef DISTANT
      if (px < 0.095) {
        // Near enough for the room itself, whoever is in it, and what they drew across.
        vec2 q = vec2(x, fy) + off;
        float near_ = 1.0 - smoothstep(0.06, 0.095, px), hung_ = fract(r2 * 9.7), over = hung_ < 0.30 ? 0.0 : h.x * (0.30 + 0.55 * fract(r3 * 5.1)), side = hung_ < 0.62 ? abs(q.x) : (q.x * (hung_ < 0.8 ? 1.0 : -1.0) + h.x) * 0.5;
        vec3 home;
        if (scene > -0.5) home = evening(scene, q, slide, toFloor ? 0.0 : b, tone, r1 + r2, px);
        else {
          home = room(q, vec3(dot(V.xz, vec2(-N.z, N.x)), V.y, -dot(V, N)), vec2(bw * 0.5, 0.0), porch ? 3.6 : 2.75, 3.4, tone, r1 + r2);
          float net = clamp((side - over) * per.x + 0.5, 0.0, 1.0) * step(0.22, fract(r2 * 5.3)) * (porch ? 0.0 : 0.88);
          home = mix(home, tone * mix(vec3(0.95), 0.62 + 0.38 * cos(vec3(0.0, 1.7, 3.1) + r2 * 55.0), 0.45 * step(0.55, fract(r3 * 17.0))) * (0.36 + 0.30 * exp(-1.6 * dot(vec2(q.x, qy), vec2(q.x, qy)))), net);
        }
        inside = mix(inside, home, near_);
      }
      #endif
      glow += inside * (on * glass * (curtain ? smoothstep(0.7, 0.8, fy) : 1.0));
      }
      if (r1 < chance && !door) glow += vec3(0.035, 0.021, 0.0105) * blind;
      gloss = porch ? 0.0 : glass * 0.85;
      facet = r2 - 0.5;
      if (fl > 0.5 && (kind == 1 || terrace || kind == 4)) {
        int shield = code(t3);
        float reach = kind == 1 ? ((form & 16) != 0 ? bw * 0.5 + 0.02 : h.x + 0.40) : h.x, length_ = wide(-reach, reach);
        float rail = length_ * high(0.06, 0.98) * (shield == 2 ? 1.0 : shield > 2 ? 0.35 : 0.28);
        if (kind == 1) {
          albedo = mix(albedo, trimmed, length_ * high(-0.05, 0.09));
          dark *= 1.0 - 0.60 * length_ * high(ST - 1.0, ST) * smoothstep(ST - 1.0, ST - 0.08, fy) * step(fl, floors - 1.5);
        }
        albedo = mix(albedo, dye(fact(5)), rail);
        glow *= 1.0 - rail * 0.9;
        gloss *= 1.0 - rail;
      }
      if (opened && !ribbon && fl > 0.5) {
        float hid = hung(pixel, per, fade_, albedo, dark, snow, lot, x, fy, l, r, b, t, bw * 0.5 - r > 0.70, seed, street, toFloor, street && !glazed && style < 4.5, style < 2.5 && fract(seed * 0.2771) > 0.50, px);
        glow *= 1.0 - hid * 0.93;
        gloss *= 1.0 - hid;
      }
      }
    }
  }

  vec4 m = streetLight(vP.xz + N.xz * 1.5);
  vec3 light = m.rgb * (upWall(y) * 1.15 * (0.55 + 0.45 * smoothstep(0.0, 1.2, y))) + uSkyLight * (mix(m.a, 1.0, smoothstep(6.0, 26.0, y)) * (0.62 + 0.38 * dot(N.xz, vec2(-0.640, 0.768))));
  snow *= uSnow;
  albedo = mix(albedo, vec3(0.80, 0.85, 0.93), snow);
  light *= 1.0 + 0.45 * snow;
  vec3 color = albedo * light * dark + glow;
  #ifdef LITE
  color += gloss * vec3(0.022, 0.025, 0.036);
  #else
  if (gloss > 0.02) {
    // Glass gives back what is opposite: from the air the roofs and the lit street, from the ground the last of the sky.
    float graze = 1.0 - max(-dot(V, N), 0.0);
    graze *= graze;
    vec3 seen = mix(uSkyLight * (0.35 + 0.5 * fract(facet * 7.0)) + m.rgb * 0.2, vec3(0.15, 0.15, 0.20), smoothstep(-0.12, 0.02, V.y));
    color += gloss * ((mat > 3 ? 0.20 : 0.077) + 0.75 * graze * graze) * seen;
  }
  #endif
  // The air in between: air() again, for the distance is known.
  float low = exp(-max(y, 0.0) * 0.012);
  gl_FragColor = vec4(mix(mix(uFogFar, uFogNear, low * exp(-far * 0.0011)), color, exp(-far * uFogDensity * (0.35 + 0.65 * low))), 1.0);
${OUTPUT}
}
`

export const ROOF_VERTEX = /* glsl */ `
attribute vec4 aInfo;
attribute vec4 aTint;
varying vec3 vP;
flat varying vec4 vInfo;
flat varying vec3 vTint;
flat varying vec4 vOwn; // which way its walls run, and where in the pattern it starts
void main() {
  vP = position;
  vInfo = aInfo;
  vTint = aTint.rgb / 255.0;
  float lie = aTint.a / 256.0 * 1.570796;
  vOwn = vec4(cos(lie), sin(lie), fract(vec2(0.137, 0.391) * aInfo.z));
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`

export const ROOF_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uAerial;
varying vec3 vP;
flat varying vec4 vInfo; // style, floors, seed, 1 if of tile
flat varying vec3 vTint;
flat varying vec4 vOwn;
void main() {
  // What the photograph sees on it, its noon taken off and the shade of the neighbours put on (aerial.py).
  vec3 photo = texture2D(uAerial, (vP.xz - uMapMin) / 3072.0).rgb;
  photo *= photo;
  vec3 mean = vTint * vTint, albedo, V = vP - cameraPosition;
  float lum = dot(photo, vec3(0.3, 0.6, 0.1)), px = max(length(dFdx(vP.xz)), length(dFdy(vP.xz)));
  vec4 m = streetLight(vP.xz);
  // Most roofs are white from end to end. Under a few the heating is on, or somebody has been up with a broom.
  float hold = -0.10 + 0.52 * vOwn.z * vOwn.z * vOwn.z + 1.0 * (fbm(vP.xz * 0.045) - 0.5) - 0.7 * (lum - 0.25), facing = 1.05, worn;
  if (vInfo.w > 0.5) {
    // Curved tile, laid down the slope. The snow fills its channels first, and slides off the eaves.
    vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
    N *= sign(N.y + 1e-5);
    vec2 fall = normalize(N.xz + 1e-5), aside = vec2(-fall.y, fall.x);
    vec2 at = vec2(dot(vP.xz, aside), dot(vP.xz, fall) / max(N.y, 0.3)) / 7.2 + vOwn.zw;
    vec4 tile = px < 0.50 ? texture(uSurface, vec3(at, 2.0)) : vec4(vec3(0.5), 0.45);
    float near = 1.0 - smoothstep(0.05, 0.16, px), eave = (vP.y - (vInfo.y < 1.5 ? 4.35 : 1.97 + vInfo.y * 3.05)) / 0.42;
    albedo = mix(vec3(0.42, 0.25, 0.145), mean * 1.15, 0.35) * tile.rgb * 2.0 * mix(1.0, lum * 4.0, 0.45);
    worn = 0.55 + 1.1 * tile.a;
    hold += 0.62 * (tile.a - 0.42) + 0.24 * exp(-max(eave, 0.0) * 0.8);
    facing = 0.98 + 0.45 * dot(N.xz, vec2(-0.86, 0.51)) - 0.30 * near * cos(fract(at.x * 32.0) * 3.1416) * dot(aside, vec2(-0.86, 0.51));
  } else {
    // Murcia walks on its roofs: red paint over tile where the photograph is red, sheets of bitumen where it is grey, gravel between.
    vec2 q = vec2(dot(vP.xz, vOwn.xy), dot(vP.xz, vec2(-vOwn.y, vOwn.x))) / 12.8 + vOwn.zw;
    vec3 coat = px < 0.36 ? mix(textureLod(uSurface, vec3(q, 17.0), max(log2(px * 40.0) - 0.7, 0.0)).rgb * 2.0, vec3(1.0), smoothstep(0.24, 0.36, px)) : vec3(1.0);
    float red = (mean.r - mean.b) / (mean.r + mean.b);
    worn = red > 0.34 ? coat.r : red < 0.13 ? coat.g : coat.b;
    albedo = mix(mean, photo * 1.35, 0.55) * worn;
    worn = mix(1.0, worn, 0.45);
  }
  // Round flues and skylights it melts first; the wind heaps the rest in drifts, lit from the west and blue behind.
  vec2 drift_ = textureLod(uSurface, vec3(vP.xz / 74.0 + vOwn.zw * 3.0, 16.0), max(log2(px * 6.9) - 0.7, 0.0)).rg - 0.5;
  hold += 0.50 * smoothstep(0.17, 0.30, -drift_.x) - 0.34 * drift_.x;
  vec4 snow = lain(vP.xz * 0.72 + vOwn.zw * 9.0, hold, px);
  snow.z *= 1.0 + clamp(1.5 * drift_.y, -0.26, 0.26);
  // Where it is thin, what is under it shows in its tone.
  vec3 white = vec3(0.74, 0.80, 0.90) * snow.z * mix(worn, 1.0, 0.25 + 0.75 * snow.y) * (0.76 + 1.10 * lum);
  albedo = mix(albedo, white, mix(mix(0.05, 0.26, smoothstep(0.07, 0.25, px)), 1.0, snow.x) * uSnow);
  // Among taller ones, less sky.
  float shut = 1.0 / (1.0 + 0.030 * max((1.0 / max(m.a, 0.02) - 1.0) / 0.11 - vP.y, 0.0));
  vec3 light = uSkyLight * facing * shut + m.rgb * exp(-vP.y * 0.16) * 0.8 + vec3(0.05, 0.032, 0.018) * m.a;
  gl_FragColor = vec4(air(albedo * light, vP), 1.0);
${OUTPUT}
}
`

export const GROUND_VERTEX = /* glsl */ `
attribute vec4 aInfo;
varying vec3 vP;
varying float vRun;
flat varying float vKind;
void main() {
  vP = position;
  vKind = aInfo.x;
  vRun = (aInfo.y + aInfo.z * 256.0) * 0.01;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`

export const GROUND_FRAGMENT = /* glsl */ `
${COMMON}
${TURF}
uniform sampler2D uAerial; // how much garden there is round about, in its alpha
varying vec3 vP;
varying float vRun;
// Where the joints of each course of slabs begin in the sheet: pavement() in textures.py.
const float SLABS[6] = float[6](0.853, 0.460, 0.894, 0.442, 0.823, 0.448);
// 0 roadway, 1 pavement, 2 stone, 3 grass, 4 cycle lane, 5 kerb, 6 road paint, 7 iron cover
flat varying float vKind;
void main() {
  int kind = int(vKind + 0.5);
  vec3 V = normalize(vP - cameraPosition);
  float far = length(vP - cameraPosition);
  vec2 p = vP.xz;
  bool road = kind == 0 || kind > 5;
  // Streets run some twenty degrees off the compass, and their tiles with them.
  vec2 g = kind == 0 || kind == 3 ? p : mat2(0.921, 0.39, -0.39, 0.921) * p;
  float layer = road || kind == 4 ? 0.0 : kind == 1 ? 1.0 : kind == 2 ? 7.0 : kind == 3 ? 3.0 : 4.0;
  float size = road || kind == 4 ? 0.42 : kind == 1 ? 0.4167 : kind == 2 ? 0.3333 : 0.5;
  vec3 tint = road ? vec3(0.058, 0.060, 0.064) : kind == 1 ? vec3(0.27, 0.245, 0.22) : kind == 2 ? vec3(0.34, 0.295, 0.25) : kind == 3 ? vec3(0.055, 0.085, 0.03) : kind == 4 ? vec3(0.20, 0.055, 0.035) : vec3(0.34, 0.325, 0.30);
#ifdef DISTANT
  const float near = 0.0; // what is only for whoever walks on it stays out of the program (scenery.ts shares the tiles out)
#else
  float near = 1.0 - smoothstep(12.0, 60.0, far);
#endif
  float px = far * 0.001;
  vec3 photo = px < 0.05 ? texture(uSurface, vec3(g * size, layer)).rgb * 2.0 : px < 0.20 ? mix(textureLod(uSurface, vec3(g * size, layer), max(log2(px * size * 512.0) - 0.5, 0.0)).rgb * 2.0, vec3(1.0), smoothstep(0.12, 0.20, px)) : vec3(1.0);
  vec3 relief = near > 0.0 ? texture(uSurface, vec3(g * size, layer + 8.0)).rgb : vec3(0.5);
  vec3 albedo = tint * photo;
  float broad = fbm(p * 0.085 + 3.0), fine = noise(g * 0.31 + 7.0);
  albedo *= 0.72 + 0.42 * broad + 0.16 * fine;
  vec4 grass = kind == 3 ? turf(p, px) : vec4(0.0);
  if (kind == 3) albedo = grass.rgb * mix(vec3(1.0), photo, 0.75);
  float slick = 1.0;
  vec2 tile = g, tip = vec2(0.0); // the piece it is, and how it has settled
  if (road) {
    // Forty years of repairs: patches of another black, the tar that seals the cracks, oil where cars wait. Twenty-two
    // metres of them, and which way they are laid changes from one stretch to the next.
    float worn = textureLod(uSurface, vec3(mat2(0.921, 0.39, -0.39, 0.921) * p / 22.0, 0.0), max(log2(px * 23.3) - 0.7, 0.0)).a;
    float other = noise(p * 0.021 + 5.0);
    albedo *= 0.30 + 1.40 * mix(worn, 0.5, 0.55 * smoothstep(0.42, 0.62, other)) + 0.30 * (other - 0.5);
    if (near > 0.0) {
      float crack = abs(sharp(p * 0.55 + 2.0 * noise(p * 1.4)) - 0.5);
      albedo *= 1.0 - 0.6 * smoothstep(0.012, 0.003, crack) * near * step(0.45, broad);
    }
  } else if (kind == 1 || kind == 2) {
    if (kind == 2) {
      // The stone of the old streets is framed by bands of a paler one, and no slab is quite its neighbour's colour.
      vec2 frame = abs(fract(g / 5.4) - 0.5) * 5.4;
      float band = smoothstep(2.42 - px, 2.42 + px, max(frame.x, frame.y));
      albedo *= 1.0 + 0.24 * band * (1.0 - near); // seen from above; close by, the pieces tell enough
      tile.y = g.y * 2.0;
      tile.x = g.x - SLABS[int(mod(floor(tile.y), 6.0))];
    } else tile = g * 3.3333;
    // The sheet repeats every three metres; what each piece is like, never: another quarry, another year, one that rocks.
    vec2 piece = floor(tile), from = fract(tile);
    float one = hash2(piece), other = hash2(piece + 31.0), plain = 1.0 - smoothstep(0.10, 0.28, px);
    vec3 hue = 1.0 + (one - 0.5) * vec3(0.10, 0.0, -0.12);
    albedo *= mix(vec3(1.0), hue * (0.82 + 0.36 * other) * (1.0 - 0.34 * step(0.955, one)) * (1.0 + 0.30 * step(one, 0.035)), plain * (kind == 2 ? 1.0 : 0.6));
    if (near > 0.0) {
      // Dirt gathers along the joints, and rain leaves its tide marks.
      vec2 rim = min(from, 1.0 - from) * (kind == 2 ? vec2(1.0, 0.5) : vec2(0.3));
      albedo *= 1.0 - near * (0.20 * smoothstep(0.075, 0.0, min(rim.x, rim.y)) + 0.16 * smoothstep(0.05, 0.0, abs(noise(p * 0.8 + 3.0 * noise(p * 0.23)) - 0.5)));
      albedo *= 0.90 + 0.20 * sharp(p * 38.0) * near;
      tip = (vec2(hash2(piece + 5.0), hash2(piece + 9.0)) - 0.5) * 0.10 * near;
    }
    albedo *= 0.80 + 0.34 * fine;
    if (near > 0.0) {
      // Chewing gum.
      vec2 k = floor(g * 0.9);
      albedo *= 1.0 - 0.5 * near * smoothstep(0.03, 0.02, length(fract(g * 0.9) - vec2(hash2(k), hash2(k + 9.0))));
    }
  }
  float stand = 0.0; // how far the tufts stand out of what lies on them
  if (kind == 3) {
    float tuft = px < 0.12 ? noise(p * 5.3) : 0.5, fade = 1.0 - smoothstep(0.05, 0.12, px);
    stand = 0.13 * (tuft - 0.5) * fade;
    albedo *= 1.0 + 0.9 * (tuft - 0.5) * fade;
    if (near > 0.0) {
      // Blades lie every way: two courses of them, one across the other.
      float blade = max(sharp(p * vec2(95.0, 34.0) + 5.0 * tuft), sharp(vec2(p.x + p.y, p.y - p.x) * vec2(27.0, 74.0) - 5.0 * tuft));
      stand += 0.10 * (blade - 0.4) * near;
      // Between the blades it is dark, and there is frost on whatever sticks up.
      albedo = mix(albedo, albedo * (0.15 + 1.25 * blade) + 0.05 * uSnow * smoothstep(0.62, 0.95, blade * 0.6 + tuft * 0.6), near);
    }
  }
  if (kind == 5) {
    float joint = smoothstep(0.012 + far * 0.0012, 0.004, abs(fract(vRun + 0.5) - 0.5)) * near;
    albedo *= (1.0 - 0.6 * joint) * (0.88 + 0.24 * hash1(floor(vRun) + p.x * 0.001));
  }
  if (kind == 6) {
    float worn = smoothstep(0.26, 0.5, fbm(p * 2.6) * 0.75 + 0.25 * photo.r * 0.5 + 0.12 * noise(p * 0.3));
    albedo = mix(albedo, vec3(0.62, 0.62, 0.59) * (0.72 + 0.28 * photo), worn * 0.92);
  } else if (kind == 7) {
    vec2 s = abs(fract(g * 11.0) - 0.5);
    albedo = vec3(0.045, 0.043, 0.042) * (0.7 + 1.1 * smoothstep(0.32, 0.22, max(s.x, s.y)) * near);
    slick = 2.2;
  }
  vec3 N = normalize(vec3((relief.r - 0.5) * 1.7 * near + tip.x, 1.0, (relief.g - 0.5) * 1.7 * near + tip.y));

  // Snow lies where nobody has trodden: gardens white, pavements by patches, the roadway only slush between the wheels. It
  // knows no kerb: it runs over the edge of a garden and leaves it as it likes.
  float bed = 2.0 - 2.0 * texture2D(uAerial, (p - uMapMin) / 3072.0).a, wander = px < 0.15 ? noise(p * 0.7) + 0.5 * noise(p * 1.9) - 0.75 : 0.5 * (fine - 0.5);
  bed = road ? 0.0 : smoothstep(0.10, 0.90, bed + 0.55 * wander);
  float hold = mix((road ? 0.84 : kind == 1 ? 0.62 : kind == 2 ? 0.66 : kind == 3 ? 0.55 : 0.72) - 1.7 * (broad - 0.5), 0.04 - 0.8 * (broad - 0.5), bed) + (relief.b - 0.5) * 0.12;
  if (kind == 3) hold = through(p) + 0.05 * (relief.b - 0.5);
  vec4 lie = lain(p * 0.62, hold, px);
  // Close by, what boots and wheels have done to it: it goes thin under them, and their rims take the light.
  float dent = 0.0, rim = 0.0;
  if (near > 0.0 && !road) {
    vec2 q = p / 10.24;
    float walked = texture(uSurface, vec3(q, 17.0)).a, over = texture(uSurface, vec3(q.yx * 0.83 + 0.37, 17.0)).a, both = step(over, walked);
    float aside = mix(texture(uSurface, vec3(q + vec2(0.0024, -0.0016), 17.0)).a, texture(uSurface, vec3(q.yx * 0.83 + 0.37 + vec2(-0.0016, 0.0024), 17.0)).a, both);
    float used = near * smoothstep(0.75, 0.40, noise(p * 0.11 + 4.0));
    walked = mix(walked, over, both);
    dent = max(0.5 - walked, 0.0) * 2.0 * used;
    rim = (aside - walked) * used;
  }
  float deep = lie.w - 0.14 * dent - stand;
  // From above the edge is a haze; close by it has crumbs.
  if (near > 0.0) deep += near * (0.10 * (sharp(p * 7.0) - 0.5) + 0.07 * (sharp(p * 23.0) - 0.5));
  float cover = smoothstep(mix(-0.09, 0.0, near), mix(0.24 - 0.10 * bed, 0.10, near), deep) * (road ? 0.62 : 0.90 + 0.05 * bed) * uSnow;
  vec3 grain = near > 0.0 ? texture(uSurface, vec3(p * 0.37, 5.0)).rgb : vec3(0.5);
  // On a lawn it is never a sheet: the green comes through it.
  if (kind == 3) cover *= 0.62 + 0.26 * lie.y;
  // Trodden, it is greyer than where it fell.
  vec3 snow = vec3(0.72, 0.76, 0.84) * lie.z * mix(0.90, 1.0, bed) * (0.7 + 0.6 * grain.r) * (1.0 - 0.42 * dent) * (1.0 + 1.5 * rim);
  // It melts from its edge, and leaves the ground there soaked.
  float thaw = (1.0 - bed) * smoothstep(-0.24, -0.03, lie.w) * uSnow;
  albedo *= 1.0 - 0.26 * thaw;
  albedo = mix(albedo, road ? snow * 0.55 : snow, cover);
  N = normalize(mix(N, vec3((grain.r - 0.5) * 1.1 - 1.6 * rim, 1.0, (grain.g - 0.5) * 1.1 + 1.6 * rim), cover));

  vec4 m = streetLight(p);
  if (kind == 3) m.rgb = sober(m.rgb);
  vec3 light = m.rgb * (0.70 + 0.55 * dot(N, normalize(vec3(0.55, 0.7, 0.35)))) + uSkyLight * m.a * 0.95 + beam(vP) * 0.6;
  if (kind == 3) light += GLOW * m.a;
  vec3 color = albedo * light;

  // Wet between the snow: what the lamps leave on it is drawn out towards the eye.
  float pool = kind == 3 || kind == 5 ? 0.0 : smoothstep(0.60, 0.66, fbm(p * 0.17 + 9.0) + 0.05 * (photo.r - 1.0)) * (1.0 - cover);
  float wet = (1.0 - cover) * (road ? 1.0 : kind == 3 ? 0.0 : 0.6) * slick;
  wet *= 0.35 + 0.65 * max(pool, thaw * 0.6);
  color *= 1.0 - 0.35 * pool;
  vec3 R = reflect(V, normalize(mix(vec3(0.0, 1.0, 0.0), N, 0.22 * (1.0 - pool))));
  float fres = 0.03 + 0.05 * pool + 0.92 * pow(1.0 - max(dot(-V, vec3(0.0, 1.0, 0.0)), 0.0), 5.0);
  vec3 mirrored = vec3(0.0);
  vec2 away = R.xz / max(R.y, 0.09);
#ifdef DISTANT
  mirrored = streetLight(p + away * 2.5).rgb;
#else
  // How sharp it reads is settled out here: the four pixels of a block may not take the same way at the edge of a puddle.
  vec2 wideX = dFdx(p) / 3072.0, wideY = dFdy(p) / 3072.0;
  bool once = far > 90.0 || wet * fres < 0.02;
  for (int i = once ? 4 : 1; i <= 4; i++) {
    vec3 l = textureGrad(uLight, (p + away * (once ? 2.5 : float(i) * 1.25) - uMapMin) / 3072.0, wideX, wideY).rgb;
    l *= l;
    mirrored += l * (0.72 + 1.5 * l.r) * (once ? 1.0 : 0.25);
  }
#endif
  mirrored = mirrored * mirrored * 1.5 + mirrored * 0.4;
  color += wet * fres * (mirrored * 1.4 + uSkyLight * m.a * 1.1);
  if (near > 0.3 && cover > 0.5) {
    // A crystal here and there turns to the eye as it goes by.
    vec2 k = floor(p * 55.0);
    float turned = hash2(k);
    color += (light * 0.9 + 0.05) * step(0.985, turned) * smoothstep(0.93, 1.0, sin(turned * 9000.0 + dot(V, vec3(70.0, 50.0, 60.0)))) * near * smoothstep(9.0, 3.0, far);
  }
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** Where wheels have gone all evening: laid over the roadway, it takes the snow away and leaves it wet. */
export const TRACK_VERTEX = /* glsl */ `
attribute vec3 aLane; // metres from the first lane's edge, lane width, seed
varying vec3 vP;
varying vec3 vLane;
void main() {
  vP = position;
  vLane = aLane;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
export const TRACK_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vLane;
void main() {
  // Each car drove its own line: the pair of ruts wanders, frays and gives out for a stretch.
  float across = (fract(vLane.x / vLane.y) - 0.5) * vLane.y + (noise(vP.xz * 0.045 + vLane.z) - 0.5) * 0.9;
  float ragged = noise(vP.xz * 2.7), far_ = length(vP - cameraPosition);
  float width_ = 0.10 + 0.13 * noise(vP.xz * 0.21 + vLane.z * 3.0) + 0.10 * ragged;
  float soft = 0.05 + far_ * 0.0011;
  float rut = 1.0 - smoothstep(width_ - soft, width_ + soft, abs(abs(across) - 0.74));
  float second = 1.0 - smoothstep(width_ * 0.7 - soft, width_ * 0.7 + soft, abs(abs(across + 0.42) - 0.76));
  float worn = smoothstep(0.30, 0.62, noise(vP.xz * 0.09 + vLane.z * 7.0));
  float amount = max(rut * (0.45 + 0.55 * worn), second * worn * 0.6) * (0.7 + 0.3 * ragged) * (1.0 - smoothstep(180.0, 480.0, far_)) * uSnow;
  gl_FragColor = vec4(mix(vec3(1.0), vec3(0.72, 0.73, 0.76), amount), 1.0);
}
`

/** Full screen, behind everything: a lid of snow cloud lit from below by the city. */
export const SKY_VERTEX = /* glsl */ `
varying vec3 vRay;
uniform mat4 uInverse;
void main() {
  gl_Position = vec4(position.xy, 1.0, 1.0);
  vec4 far = uInverse * vec4(position.xy, 1.0, 1.0);
  vRay = far.xyz / far.w - cameraPosition;
}
`
/** How much cloud there is in a direction, 0 to 1: the lid the snow falls from. The moon, the stars and whoever flies are behind it. */
export const SKY_DECK = /* glsl */ `
float cloud(vec2 p) { return sharp(p) * 0.5 + sharp(p * 2.13 + 7.7) * 0.28 + sharp(p * 4.7 + 3.1) * 0.22; }
float deck(vec3 d) {
  vec2 q = d.xz / (max(d.y, 0.0) + 0.16), drift = vec2(0.010, 0.006) * uTime;
  // Pulled about by the wind, or they are only stains.
  float pull = sharp(q * 0.8 + drift * 0.5 + 11.0) - 0.5;
  float thick = cloud(q * 1.3 + drift + pull * 1.1) * 0.62 + cloud(q * 3.9 - pull * 2.2 + drift * 2.0) * 0.38;
  return smoothstep(0.37, 0.70, thick);
}
`
/**
 * `uMoon` is which way she is; `uMoonEast` and `uMoonNorth`, how she leans; `uMoonSun`, how the sun strikes her and how
 * much she lights. `uStrike` is a lightning: which way, how strong, and a number of its own. `heavens.ts` sets them.
 */
export const SKY_FRAGMENT = /* glsl */ `
${COMMON}
${SKY_DECK}
uniform vec3 uMoon;
uniform vec3 uMoonEast;
uniform vec3 uMoonNorth;
uniform vec4 uMoonSun;
uniform sampler2D uMoonMap;
uniform vec4 uStrike;
varying vec3 vRay;
const float MOON = 0.0225; // half its width: five times the real one, as a long lens would bring it
void main() {
  vec3 d = normalize(vRay);
  float up = max(d.y, 0.0);
  vec3 zenith = vec3(0.020, 0.036, 0.082), mid = vec3(0.045, 0.072, 0.135);
  vec3 color = mix(mid, zenith, smoothstep(0.05, 0.75, up));
  // Where the sun went: the last of it, low in the south west.
  float west = max(dot(normalize(d.xz + 1e-4), normalize(vec2(-0.86, 0.51))), 0.0);
  color += vec3(0.22, 0.095, 0.055) * pow(west, 5.0) * exp(-up * 9.0);
  float shut = deck(d), off = distance(d, uMoon), thin = shut * (1.0 - shut) * 4.0;
  color = mix(color, vec3(0.075, 0.078, 0.105) + vec3(0.075, 0.042, 0.022) * exp(-up * 3.2), shut * 0.72);
  // Thin cloud near the moon carries its light; thick cloud does not.
  color += vec3(0.145, 0.175, 0.235) * uMoonSun.w * (thin * 0.8 + shut * 0.25) * exp(-off * 9.0);
  if (uStrike.z > 0.002) {
    // Lit from inside, behind the sierras: bright where it is thin, and its heart dark.
    vec2 q = d.xz / (up + 0.10);
    float body = cloud(q * 2.6 + uStrike.w), side = dot(normalize(d.xz + 1e-4), uStrike.xy);
    float burst = exp((side - 1.0) * 34.0 - abs(d.y - 0.035) * 13.0) + 0.10 * exp((side - 1.0) * 5.0 - up * 9.0);
    color += vec3(0.44, 0.50, 0.98) * uStrike.z * burst * (0.16 + 1.5 * smoothstep(0.30, 0.72, body) * (1.15 - 0.75 * shut));
  }
  color = mix(uFogFar, color, smoothstep(-0.02, 0.17, d.y));
  float clear = mix(1.0, 0.16, smoothstep(0.12, 0.95, shut)) * smoothstep(-0.03, 0.06, d.y);
  color += vec3(0.78, 0.83, 0.95) * uMoonSun.w * (0.24 * exp(-off * 34.0) + 0.05 * exp(-off * 9.0)) * mix(0.75, 1.0, clear);
  if (off < MOON * 1.2) {
    vec2 m = vec2(dot(d, uMoonEast), dot(d, uMoonNorth)) / MOON;
    float r = length(m), soft = fwidth(r);
    vec3 ball = vec3(m, sqrt(max(0.0, 1.0 - r * r)));
    float day = smoothstep(-0.05, 0.24, dot(ball, uMoonSun.xyz)), seas = texture2D(uMoonMap, m * 0.5 + 0.5).r;
    vec3 moon = vec3(1.0, 0.93, 0.80) * 1.9 * seas * seas * day + vec3(0.016, 0.022, 0.036) * seas;
    color += moon * clear * (1.0 - smoothstep(1.0 - soft, 1.0 + soft * 0.4, r));
  }
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/** The river, on its two levels, and the ponds. */
export const BANK_VERTEX = /* glsl */ `
attribute vec4 aBank; // along, length, kind (0 embankment, 1 bridge side, 2 railing), 0
varying vec3 vP;
varying vec4 vBank;
void main() {
  vP = position;
  vBank = aBank;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
export const WATER_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uMirror; // the banks and their lights, from under the surface; no alpha where there is only sky
uniform mat4 uMirrorFrom;
uniform vec3 uMirrorTo; // its projection's scale, and how much of it there is yet
varying vec3 vP;
varying vec4 vBank; // across, down, foam (2 for a jet), 1 where the mirror holds
void main() {
  vec3 V = normalize(vP - cameraPosition);
  float far = length(vP - cameraPosition);
  vec2 p = vP.xz, flow = vec2(uTime * 0.35, -uTime * 0.1);
  float e = 0.35 + far * 0.004;
  float a = noise(p * 0.9 + flow) + 0.5 * noise(p * 2.7 - flow * 1.4);
  float bx = noise((p + vec2(e, 0.0)) * 0.9 + flow) + 0.5 * noise((p + vec2(e, 0.0)) * 2.7 - flow * 1.4);
  float bz = noise((p + vec2(0.0, e)) * 0.9 + flow) + 0.5 * noise((p + vec2(0.0, e)) * 2.7 - flow * 1.4);
  float calm = 0.085 / (1.0 + far * 0.012);
  vec3 N = normalize(vec3((a - bx) * calm / e, 1.0, (a - bz) * calm / e));
  vec3 R = reflect(V, N);
  R.y = max(R.y, 0.02);
  float steep = max(-V.y, 0.02), fres = 0.03 + 0.97 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  vec4 here = streetLight(p);
  vec3 sky = mix(vec3(0.075, 0.095, 0.15), vec3(0.03, 0.05, 0.10), smoothstep(0.1, 0.7, R.y)) * 1.1;
  float held = uMirrorTo.z * vBank.w;
  vec3 shown = sky;
  if (held > 0.0) {
    vec4 q = uMirrorFrom * vec4(vP, 1.0);
    // A wave that leans towards the eye moves what it shows twice as much up or down, and hardly at all aside.
    vec2 ahead = normalize(V.xz), lean = vec2(dot(N.xz, vec2(-ahead.y, ahead.x)) * steep, dot(N.xz, ahead));
    vec2 uv = q.xy / q.w + lean * uMirrorTo.xy;
    // The waves too small to draw pull every light into a streak.
    float streak = mix(0.022, 0.05, smoothstep(5.0, 160.0, far)) * uMirrorTo.y, soft = mix(2.2, 2.8, smoothstep(5.0, 120.0, far));
    vec4 sum = vec4(0.0);
    float weights = 0.0;
    for (int i = -4; i <= 4; i++) {
      float t = float(i) / 4.0, w = exp(-2.2 * t * t);
      sum += textureLod(uMirror, uv + vec2(0.0, t * streak), soft) * w;
      weights += w;
    }
    sum /= weights;
    // Eight bits stop at one; a lamp does not.
    shown = mix(shown, sum.rgb * (1.0 + 2.5 * sum.rgb * sum.rgb) + sky * (1.0 - sum.a), held);
  }
  // From above, the lamps are too small for the mirror to hold.
  float lost = 1.0 - held * (1.0 - smoothstep(0.14, 0.36, steep));
  if (lost > 0.0) {
    // Whatever burns on the far bank, looked up along the mirrored ray at the height a lamp hangs.
    vec2 dir = R.xz / R.y;
    vec3 lamps = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float h = 6.5 + float(i) * 1.5;
      vec2 q = p + dir * h;
      if (length(q - p) < 260.0) { vec3 s = streetLight(q).rgb; lamps += s * s; }
    }
    shown += lamps * 0.5 * lost;
  }
  // The Segura carries earth: it takes some light in and gives it back.
  vec3 body = vec3(0.055, 0.062, 0.044) * (uSkyLight + here.rgb * 0.45);
  vec3 color = body + shown * (fres * 0.86 + 0.14);
  if (vBank.z > 0.01) {
    float rush = noise(vec2(vBank.x * 1.5, vBank.y * 0.55 - uTime * 1.9)) * 0.6 + noise(vec2(vBank.x * 5.0, vBank.y * 1.4 - uTime * 3.4)) * 0.4;
    float white = smoothstep(0.72 - vBank.z * 0.55, 1.02 - vBank.z * 0.45, rush);
    if (vBank.z > 1.5) {
      if (noise(vec2(vBank.x * 26.0, vBank.y * 2.6 - uTime * 9.0)) < 0.42) discard;
      white = 1.0;
    }
    color = mix(color, vec3(0.68, 0.70, 0.70) * (uSkyLight * 0.9 + here.rgb * 0.7 + vec3(0.16, 0.14, 0.11)), white);
  }
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

export const MONUMENT_VERTEX = /* glsl */ `
attribute vec4 aFace; // normal, and what it is made of
attribute vec4 aPaint;
attribute vec4 aWash; // its floodlights, and how open to the air it is
varying vec3 vP;
varying vec3 vN;
varying vec4 vPaint;
varying vec4 vWash;
flat varying float vKind;
void main() {
  vP = position;
  vN = aFace.xyz;
  vKind = aFace.w;
  vPaint = vec4(aPaint.rgb * aPaint.rgb, aPaint.a);
  vWash = aWash;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
export const MONUMENT_FRAGMENT = /* glsl */ `
${COMMON}
#ifndef DISTANT
${HOMES}
${PLANTS}
#endif
uniform sampler2D uAerial;
varying vec3 vP;
varying vec3 vN;
varying vec4 vPaint;
varying vec4 vWash;
flat varying float vKind;
#ifndef DISTANT
float blocks(vec2 uv, vec2 size, float px, out float id) {
  vec2 b = uv / size;
  b.x += 0.5 * mod(floor(b.y), 2.0);
  id = hash2(floor(b));
  vec2 f = abs(fract(b) - 0.5) * size, edge = size * 0.5;
  float t = max(0.006, px * 0.6);
  return max(smoothstep(edge.x - t * 2.0, edge.x - t * 0.6, f.x), smoothstep(edge.y - t * 2.0, edge.y - t * 0.6, f.y));
}
/** What the street leaves on something polished: its paving, the fronts across the way with their windows, and the dusk over them. */
vec3 across(vec3 p, vec3 R, float soft) {
  vec3 q = p + R * (17.0 / max(length(R.xz), 0.2));
  vec2 w = vec2((q.x + q.z) * 0.36, q.y / 3.2), f = abs(fract(w) - 0.5);
  float lit = step(0.6, hash2(floor(w) + 7.0)) * smoothstep(0.30 + soft, 0.22 - soft * 0.5, f.x) * smoothstep(0.42 + soft, 0.34 - soft * 0.5, f.y);
  vec3 front = vec3(0.040, 0.034, 0.034) + vec3(0.9, 0.58, 0.30) * mix(lit, 0.12, min(1.0, soft * 2.0));
  vec3 dusk = mix(vec3(0.17, 0.16, 0.20), vec3(0.05, 0.085, 0.17), smoothstep(0.1, 0.8, R.y));
  float blur = 0.3 + soft * 6.0;
  return mix(vec3(0.17, 0.12, 0.075), mix(front, dusk, smoothstep(12.0 - blur, 12.6 + blur, q.y + 3.0 * hash1(floor((q.x + q.z) * 0.07)))), smoothstep(-blur, blur, q.y));
}
/** The hall behind the doors of a theatre, as its glass gives it: marble and a red carpet, cream walls on a dado, and a crown of globes. at: from the middle of the door and the pavement; d: the look, inwards along z. */
vec3 foyer(vec2 at, vec3 d) {
  float back = 7.4 / max(d.z, 0.05), flat_ = d.y < 0.0 ? at.y / -d.y : 99.0, top = d.y > 0.0 ? (4.5 - at.y) / d.y : 99.0, side = (3.4 - at.x * sign(d.x)) / max(abs(d.x), 0.001);
  float t = min(min(back, side), min(flat_, top));
  vec3 q = vec3(at, 0.0) + d * t, lamp = vec3(0.0, 3.5, 3.8), to = lamp - q, c = vec3(0.66, 0.55, 0.40);
  if (t == flat_) c = abs(q.x) < 0.78 ? vec3(0.30, 0.010, 0.014) : mix(vec3(0.52, 0.47, 0.39), vec3(0.025), mod(floor(q.x * 2.0) + floor(q.z * 2.0), 2.0));
  else if (t != top) {
    bool end = t == back;
    float along = end ? abs(q.x) : abs(q.z - 3.8);
    if (end && along < 1.3 && q.y < 2.95) c = along > 1.05 || q.y > 2.7 ? vec3(0.58, 0.44, 0.22) : vec3(0.20, 0.007, 0.012) * (0.45 + 0.75 * abs(sin(q.x * 13.0)));
    else if (q.y < 0.92) c = vec3(0.045, 0.048, 0.042);
    else if (q.y < 0.97 || abs(q.y - 3.46) < 0.03) c = vec3(0.60, 0.38, 0.12);
    else if (q.y < 3.4) c = end ? (along > 2.02 && along < 2.95 ? vec3(0.42, 0.21, 0.13) : along > 1.5 && along < 1.85 ? vec3(0.62, 0.54, 0.41) : c) : abs(along - 1.9) < 0.18 ? vec3(0.05, 0.052, 0.046) : along < 1.05 ? vec3(0.30, 0.26, 0.20) : vec3(0.42, 0.21, 0.13);
  }
  c *= 0.05 + 0.80 / (1.0 + 0.34 * dot(to, to));
  // The crown, globe by globe.
  vec3 o = lamp - vec3(at, 0.0);
  c += vec3(1.0, 0.72, 0.40) * 0.10 * exp(-length(cross(d, o)) * 1.5);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854, miss = length(cross(d, o + vec3(0.62 * cos(a), -0.02, 0.62 * sin(a))));
    c += vec3(1.0, 0.76, 0.46) * (1.5 * smoothstep(0.10, 0.075, miss) + 0.10 * exp(-miss * 9.0));
  }
  return c;
}
#endif
/** Corrugated fibre cement down the fall of a roof: each sheet has aged on its own, and dirt gathers where they lap. */
vec3 corrugated(vec3 paint, float px, inout vec3 N, out float ridge) {
  vec2 fall = normalize(N.xz + 1e-4), aside = vec2(-fall.y, fall.x), at = vec2(dot(vP.xz, aside) / 1.06, dot(vP.xz, fall) / 2.35);
  float turn = at.x * 6.0 * 6.283185, wave = cos(turn), bloom = fbm(vP.xz * 2.3), ribs = 1.0 - smoothstep(0.035, 0.085, px), seen = 1.0 - smoothstep(0.12, 0.35, px);
  float lap = 1.0 - smoothstep(0.0, 0.05 + px * 0.3, fract(at.y)), joint = 1.0 - smoothstep(0.0, 0.05 + px * 0.5, fract(at.x));
  vec3 c = paint * (0.84 + 0.30 * hash2(floor(at)) + 0.34 * (bloom - 0.5)) * (1.0 - seen * max(0.42 * lap, 0.30 * joint)) * (1.0 + 0.20 * wave * ribs);
  c = mix(c, vec3(0.27, 0.22, 0.12) * (0.6 + 0.8 * bloom), 0.45 * smoothstep(0.60, 0.74, fbm(vP.xz * 0.55 + 9.0)));
  N = normalize(N - vec3(aside.x, 0.0, aside.y) * 0.32 * sin(turn) * ribs);
  ridge = 0.42 + 0.55 * wave * ribs - 0.30 * lap;
  return c;
}
void main() {
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  int kind = int(vKind + 0.5);
  float upright = 1.0 - smoothstep(0.35, 0.7, abs(N.y)), ridge = 0.45;
  // Along a normal that turns, what is measured from the middle of the city leaps: round pieces take the axis that faces them.
  bool turned = dot(fwidth(N), vec3(1.0)) > 0.0004;
  float s = turned ? (abs(N.x) > abs(N.z) ? vP.z : vP.x) : dot(vP.xz, normalize(vec2(-N.z, N.x) + vec2(0.0001, 0.0))), y = vP.y;
  vec2 uv = mix(vP.xz, vec2(s, y), upright);
  float px = max(length(dFdx(vP)), length(dFdy(vP)));
  float near = 1.0 - smoothstep(0.02, 0.09, px);
  bool raked = kind == 1 && vPaint.a > 0.997; // the sand of the bullring, whose normals lie down for the snow not to settle on it
  vec3 albedo = vPaint.rgb, glow = vec3(0.0);
  vec2 bump = vec2(0.0);
  float id, gloss = 0.0, soft = 0.3, cover = 1.0; // how much it shines, and how blurred
  vec3 shine = vec3(1.0);
  if (kind == 5) {
    // Iron. Its tone says how it is worked: 0 solid, up to 0.35 upright bars and nothing else, over it bars with scrolls.
    float worked = fract(vPaint.a), bar = 1.0 - smoothstep(0.011, 0.011 + px, abs(fract(s / 0.125) - 0.5) * 0.125);
    #ifdef COVERED
    if (worked > 0.0) {
      float scroll = worked < 0.35 ? 0.0 : 1.0 - smoothstep(0.012, 0.012 + px, abs(length(vec2(fract(s / 0.5) - 0.5, fract(y / 0.5) - 0.5) * 0.5) - 0.16));
      cover = mix(max(bar, scroll), worked < 0.35 ? 0.24 : 0.36, smoothstep(0.03, 0.06, px));
      if (cover < 0.12) discard;
    }
    #elif !defined(SOLID)
    if (worked > 0.0 && px < 0.045 && bar < 0.5) {
      float scroll = abs(length(vec2(fract(s / 0.5) - 0.5, fract(y / 0.5) - 0.5) * 0.5) - 0.16);
      if (worked < 0.35 || scroll > 0.012 + px * 0.5) discard;
    } else if (worked > 0.0 && px >= 0.045 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) > (worked < 0.35 ? 0.22 : 0.36)) discard; // the share they take, in a noise with no lines in it
    #endif
  } else if (kind == 6) {
    float x = (fract(s / 0.36) - 0.5) * 0.36, k = fract(y * 1.0);
    float r = 0.055 + 0.055 * pow(abs(sin(k * 6.2831 * 1.0)), 2.0);
    #ifndef SOLID
    if (abs(x) > r && px < 0.12) discard;
    #endif
    albedo *= mix(1.0, 1.0 - 0.6 * smoothstep(0.02, 0.11, abs(x)), step(px, 0.12));
  } else if (kind == 3) {
    // A room behind it, or the sky on it.
    float lit = step(0.62, vPaint.a), warm = fract(vPaint.a * 37.0);
    vec3 R = reflect(V, N);
    float fres = 0.06 + 0.9 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
    glow = mix(vec3(1.0, 0.60, 0.26), vec3(1.0, 0.82, 0.58), warm) * lit * (0.42 + 0.30 * noise(uv * 1.7 + warm * 20.0));
    #ifndef DISTANT
    if (px < 0.05) {
      // Close by: net curtains drawn to both sides, the lamp that shines through them, and the street on the glass.
      vec2 at = vWash.b > 0.95 ? vec2((vWash.r - 0.5) * 4.0, vWash.g * 5.0) : (fract(uv / vec2(1.5, 3.3)) - vec2(0.5, 0.0)) * vec2(1.5, 3.3);
      float close = 1.0 - smoothstep(0.025, 0.05, px), fold = 0.5 + 0.5 * sin(at.x * 41.0 + 1.6 * sin(at.x * 9.0 + warm * 30.0) + 0.5 * sin(at.y * 1.7)), drawn = smoothstep(0.02, 0.09, abs(at.x) - 0.42 * fract(warm * 7.7) * (0.35 + 0.65 * smoothstep(0.2, 2.2, at.y)));
      vec2 off = at - vec2(0.0, 1.9);
      glow *= mix(1.0, (0.62 + 0.75 * exp(-dot(off, off) * 0.55)) * mix(0.80, 0.70 + 0.42 * fold, drawn), close * lit);
      glow += close * ((1.0 - lit) * vec3(0.040, 0.047, 0.066) * drawn * (0.45 + 0.75 * fold) + across(vP, R, 0.03) * (0.10 + 0.55 * fres));
    }
    else
    #endif
    {
      // Farther, a curtain is a paler half of the pane, and the dusk lies along the top of it.
      float drawn = fract(warm * 7.7);
      glow += (1.0 - lit) * (vec3(0.030, 0.035, 0.050) * step(0.35, drawn) * (0.5 + drawn) + vec3(0.050, 0.062, 0.095) * (0.25 + 0.75 * fract(warm * 3.1)));
      glow *= 1.0 - 0.35 * lit * smoothstep(0.35, 0.65, noise(uv * 0.9 + warm * 9.0));
    }
    #ifndef DISTANT
    if (vWash.b > 0.95 && lit > 0.5 && px < 0.20 && fract(vPaint.a * 7.31) < 0.30) {
      // Where the pane knows its window, somebody stands at it: on a balcony's threshold, or behind the sill.
      vec2 at = vec2((vWash.r - 0.5) * 4.0, vWash.g * 5.0 + 0.5), slide = vec2(dot(V.xz, vec2(N.z, -N.x)), V.y) / max(-dot(V, N), 0.12);
      glow = mix(evening(floor(warm * 8.0), at, slide, 0.5, mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.82, 0.58), warm), warm, px), glow, smoothstep(0.15, 0.20, px));
    }
    #endif
    glow += mix(vec3(0.075, 0.095, 0.15), vec3(0.03, 0.05, 0.10), smoothstep(0.0, 0.6, R.y)) * fres * 1.6;
  } else if (kind == 7) {
    // A curtain wall: panes of blue mirror, a few offices still working.
    vec2 cell = vec2(1.35, 1.75), f = abs(fract(uv / cell) - 0.5) * cell;
    float t = max(0.035, px * 0.7);
    float line = max(smoothstep(cell.x * 0.5 - t * 1.4, cell.x * 0.5 - t * 0.5, f.x), smoothstep(cell.y * 0.5 - t * 1.4, cell.y * 0.5 - t * 0.5, f.y)) * (1.0 - smoothstep(0.25, 0.9, px));
    vec2 pane = floor(uv / cell);
    float room = hash2(vec2(floor(pane.x / 3.0), floor(pane.y / 2.0)) + 3.0), work = step(0.86, room) * step(0.5, mod(pane.y, 2.0));
    vec3 R = reflect(V, normalize(N + (vec3(hash2(pane), hash2(pane + 5.0), hash2(pane + 9.0)) - 0.5) * 0.035));
    float fres = 0.28 + 0.72 * pow(1.0 - max(dot(-V, N), 0.0), 4.0);
    vec3 sky = mix(vec3(0.20, 0.20, 0.26), vec3(0.045, 0.085, 0.19), smoothstep(-0.05, 0.55, R.y)) + vec3(0.30, 0.20, 0.12) * exp(-abs(R.y) * 9.0);
    // The paint's tone darkens the mirror: some towers go nearly black at night.
    glow = sky * vec3(0.45, 0.85, 1.7) * fres * (1.0 - 0.6 * line) * min(1.0, vPaint.a * 2.0) + vec3(1.0, 0.86, 0.62) * work * 0.42 * (1.0 - line);
    albedo *= 0.6;
  } else if (kind == 9) {
    glow = vPaint.rgb * 1.5;
    #ifndef DISTANT
    // Close by, a lamp is a round thing with its light inside.
    glow *= mix(1.0, 0.55 + 0.85 * pow(max(dot(N, -V), 0.0), 1.7), 1.0 - smoothstep(0.006, 0.014, px));
    #endif
#ifndef DISTANT
  } else if (kind == 4) {
    // Forged and painted many times over.
    albedo *= 0.75 + 0.5 * mix(0.5, sharp(uv * 60.0 + vP.z * 9.0), near);
    gloss = 1.1; soft = 0.30; shine = vec3(0.90, 0.94, 1.0);
  } else if (kind == 13) {
    // Zinc with its bloom, and brass that is bright where hands go by.
    bool sheet = vPaint.a > 0.9, brass = !sheet && vPaint.r > vPaint.b * 1.6;
    float bloom = fbm(uv * 2.3 + vP.z * 0.7), fine = 1.0 - smoothstep(0.008, 0.035, px);
    if (sheet) albedo = corrugated(albedo, px, N, ridge);
    else albedo *= brass ? 0.22 + 0.26 * bloom : 0.62 + 0.62 * bloom + 0.12 * fine * (sharp(uv * 40.0) - 0.5);
    if (!brass && !sheet && N.y < -0.5) {
      // From below, the sheet is corrugated.
      float wave = sin(s * 82.673), flat_ = 1.0 - smoothstep(0.012, 0.035, px);
      albedo *= 0.92 + 0.42 * wave * flat_;
      N = normalize(N + vec3(0.55 * cos(s * 82.673) * flat_, 0.0, 0.0));
    }
    shine = brass ? vec3(1.0, 0.66, 0.26) : vec3(0.72, 0.78, 0.86);
    gloss = sheet ? 0.0 : brass ? 8.0 : 2.0; soft = brass ? 0.16 : 0.45;
  } else if (kind == 14) {
    // Joinery under its coats of paint: the brush along it, rubbed at the foot, chipped here and there.
    float fine = 1.0 - smoothstep(0.004, 0.016, px), chip = smoothstep(0.88, 0.92, sharp(uv * 63.0) * 0.55 + 0.45 * noise(uv * 4.0)) * fine;
    if (vPaint.r > vPaint.b * 2.5) {
      // Walnut under its varnish. The tone says how far from the hinge, and past the half, that the grain runs across.
      float over_ = step(0.53, vPaint.a), fixed_ = step(0.48, vPaint.a) - over_, l = (vPaint.a - 0.5 * over_) * 2.5;
      vec2 q = over_ > 0.5 ? vec2(y, l + 3.0 * floor(y * 1.3)) : vec2(fixed_ > 0.5 ? s : l, y); // what does not turn takes its place from the wall
      float bend = noise(q * vec2(6.0, 0.9)), ring = noise(vec2(q.x * 38.0 + 5.0 * bend, q.y * 0.8 + bend)), figure = noise(vec2(q.x * 11.0 + 3.0 * bend, q.y * 0.5 + 7.0)), pore = noise(vec2(q.x * 420.0, q.y * 11.0));
      albedo *= (0.42 + 0.62 * ring + 0.46 * figure) * (1.0 - 0.38 * smoothstep(0.62, 0.9, pore) * fine);
      albedo = mix(albedo, albedo.rgb * vec3(1.25, 1.02, 0.80), figure);
      // Where hands push and shoes kick, the varnish has gone dull and pale.
      float worn = (1.0 - fixed_) * 0.75 * smoothstep(0.34, 0.10, length(vec2(l - 0.93, (y - 1.24) * 0.55)) + 0.12 * noise(q * 23.0)) + 0.9 * smoothstep(0.42, 0.18, y + 0.14 * noise(q * vec2(17.0, 9.0)));
      albedo = mix(albedo, vec3(0.26, 0.155, 0.085) * (0.6 + 0.7 * ring), 0.42 * worn);
      N = normalize(N + 0.03 * vec3(ring - 0.5, 0.0, bend - 0.5));
      shine = vec3(1.0, 0.90, 0.78);
      gloss = mix(1.7, 0.5, worn); soft = mix(0.34, 0.5, worn);
    } else {
    albedo *= 0.95 + 0.07 * (noise(vec2(s * 90.0, y * 2.0)) - 0.5) * fine + 0.10 * (fbm(uv * 1.9) - 0.5);
    albedo *= mix(vec3(1.0), vec3(0.62, 0.55, 0.46), smoothstep(0.5, 0.0, y - 0.3 * noise(vec2(s * 5.0, 1.0))) * 0.7);
    albedo = mix(albedo, vec3(0.22, 0.15, 0.09), chip * 0.6);
    gloss = 0.55; soft = 0.28;
    }
  } else if (kind == 15) {
    // Glass with its edges cut on the slant: there the look bends, and takes another piece of the street.
    float t = vPaint.a;
    vec2 cut = t < 0.2 ? vec2(-1.0, 0.0) : t < 0.4 ? vec2(1.0, 0.0) : t < 0.6 ? vec2(0.0) : t < 0.8 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec3 along = vec3(N.z, 0.0, -N.x), d = normalize(vec3(dot(V, along) - cut.x * 0.30, V.y - cut.y * 0.30, max(-dot(V, N), 0.02)));
    vec2 here = vec2((vWash.r - 0.5) * 4.0, vWash.g * 5.0);
    // Breath and fingers at the height of a face, and the lantern of the porch behind whoever looks.
    float smear = smoothstep(0.52, 0.74, fbm(here * vec2(5.0, 3.4) + 2.0)) * smoothstep(0.75, 0.2, abs(here.y - 1.45));
    glow = foyer(here, d) * vPaint.rgb * (0.86 + 0.10 * fbm(uv * 3.1) - 0.10 * smear) + vec3(0.050, 0.042, 0.034) * smear;
    glow += vec3(1.0, 0.70, 0.40) * 0.55 * smoothstep(0.24, 0.10, length(cross(d, vec3(-here.x, 3.75 - here.y, 1.15))));
    N = normalize(N + (along * cut.x + vec3(0.0, cut.y, 0.0)) * 0.24 + 0.012 * vec3(sharp(uv * 1.7) - 0.5, sharp(uv * 1.3 + 4.0) - 0.5, 0.0));
    albedo *= 0.03; gloss = 2.0; soft = 0.09;
    if (N.z < 0.8) {
      // A leaf that has swung in: through it, and on it, the hall itself, each from its own side.
      vec2 u = vec2(0.99966, 0.0262), at = vec2(dot(vP.xz - vec2(-190.905, -293.955), u), vP.y);
      vec3 R = reflect(V, N), in_ = vec3(dot(V.xz, u), V.y, max(dot(V.xz, vec2(u.y, -u.x)), 0.05)), on_ = vec3(dot(R.xz, u), R.y, max(dot(R.xz, vec2(u.y, -u.x)), 0.05));
      glow = mix(foyer(at, in_) * vPaint.rgb * 0.42, foyer(at, on_), 0.08 + 0.55 * pow(1.0 - max(dot(-V, N), 0.0), 3.0)) + vec3(0.050, 0.042, 0.034) * smear;
      gloss = 0.0;
    }
  } else if (kind == 16) {
    // Slabs of slate and quartzite laid across, each split by hand and of its own colour.
    vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * vP.xz / vec2(0.66, 0.42);
    q.x += 0.5 * mod(floor(q.y), 2.0) + 0.16 * hash1(floor(q.y));
    float own = hash2(floor(q)), fine = 1.0 - smoothstep(0.010, 0.045, px), seen = 1.0 - smoothstep(0.05, 0.14, px);
    vec2 f = (0.5 - abs(fract(q) - 0.5)) * vec2(0.66, 0.42);
    vec3 slab = own < 0.34 ? vec3(0.20, 0.215, 0.235) : own < 0.58 ? vec3(0.30, 0.235, 0.165) : own < 0.76 ? vec3(0.27, 0.165, 0.115) : own < 0.9 ? vec3(0.215, 0.235, 0.20) : vec3(0.36, 0.33, 0.285);
    albedo = mix(vec3(0.255, 0.225, 0.195), mix(vec3(0.255, 0.228, 0.198), slab, 0.62) * (0.92 + 0.42 * fract(own * 17.0)), seen);
    float split = sharp(vP.xz * 3.1 + own * 9.0), grain = sharp(vP.xz * 24.0);
    albedo *= 1.0 + fine * (0.42 * (split - 0.5) + 0.34 * (grain - 0.5));
    albedo = mix(albedo, vec3(0.30, 0.27, 0.235) * (0.8 + 0.4 * grain), smoothstep(0.011 + px * 0.5, 0.005, min(f.x, f.y)) * seen * 0.8);
    N = normalize(N + fine * 0.35 * vec3(split - 0.5, 0.0, grain - 0.5));
    // Damp with melted snow and with everybody's shoes.
    gloss = 0.35 + 1.1 * smoothstep(0.42, 0.62, fbm(vP.xz * 0.6 + 5.0)); soft = 0.4;
    // Whoever came in from the snow has left the shape of the soles, each time fainter.
    if (vWash.a < 0.3 && px < 0.03) {
      vec2 lane = vec2(vP.x + 0.0262 * vP.z, vP.z) / vec2(0.78, 0.62), n = floor(lane), g = fract(lane) - 0.5;
      float who = hash2(vec2(n.x, 3.0)), odd = mod(n.y, 2.0) * 2.0 - 1.0;
      vec2 at = (g - vec2(0.16 * odd + 0.3 * (who - 0.5), 0.24 * (hash2(n) - 0.5))) * vec2(0.78, 0.62);
      at = mat2(0.985, 0.17 * odd, -0.17 * odd, 0.985) * at;
      float sole = max(smoothstep(0.012, 0.0, length(at * vec2(1.0, 0.52) - vec2(0.0, 0.028)) - 0.044), smoothstep(0.012, 0.0, length(at * vec2(1.0, 0.8) + vec2(0.0, 0.078)) - 0.032));
      float wet = max(sole * (0.35 + 0.65 * smoothstep(0.35, 0.6, noise(at * 60.0 + n))) * step(0.25, hash2(n + 9.0)), 0.7 * smoothstep(0.56, 0.66, fbm(vP.xz * 1.7 + 3.0))) * (1.0 - smoothstep(0.015, 0.03, px));
      albedo *= 1.0 - 0.55 * wet;
      N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.9 * wet));
      gloss += 2.4 * wet; soft = mix(soft, 0.34, wet);
    }
  } else if (kind == 11) {
    albedo = planting(vP, V, vPaint, vWash.a, px, N);
#else
  } else if (kind == 4) {
  } else if (kind == 13) {
    // From here on, only what is still told from across the river.
    if (vPaint.a > 0.9) albedo = corrugated(albedo, px, N, ridge);
    else albedo *= vPaint.r > vPaint.b * 1.6 ? 0.35 : 0.93;
  } else if (kind == 14) {
    albedo *= 0.95;
  } else if (kind == 15) {
    glow = vec3(0.22, 0.16, 0.10) * vPaint.rgb;
    albedo *= 0.03;
  } else if (kind == 16) {
    albedo = vec3(0.255, 0.225, 0.195);
  } else if (kind == 11) {
    float tuft = noise((abs(N.y) > 0.6 ? vP.xz : vec2(vP.x + vP.z, vP.y)) * 9.0);
    albedo = mix((vPaint.a < 0.02 ? vPaint.rgb : vec3(0.036, 0.066, 0.016)) * (0.45 + 1.1 * tuft), vPaint.rgb * (0.75 + 0.5 * tuft), vPaint.a * smoothstep(0.30, 0.55, tuft + 0.25 * vPaint.a)) * (0.62 + 0.76 * noise(vP.xz * 3.1 + 5.0));
    N = normalize(N + vec3(0.0, -0.35 * N.y, 0.0));
#endif
  } else {
    vec3 over;
    if (kind == 8) {
      // Curved tile down every slope and round every dome; where the paint is blue, glazed.
      vec2 fall = normalize(N.xz + 1e-4), aside = vec2(-fall.y, fall.x);
      vec4 tile = texture(uSurface, vec3(vec2(dot(vP.xz, aside), upright > 0.5 ? -y : dot(vP.xz, fall) / max(N.y, 0.3)) / 7.2, 2.0));
      over = tile.rgb * 2.0 * vec3(1.45, 1.5, 1.5);
      if (vPaint.b > vPaint.r) over = vec3(0.45 + 0.55 * dot(over, vec3(0.33)));
      ridge = tile.a;
    } else if (raked) {
      vec2 g = vP.xz * 0.6 + 40.0;
      over = vec3(0.98, 0.94, 0.88) * (0.78 + 0.40 * fbm(g)) * (0.88 + 0.24 * fbm(vP.xz * 3.1)) * (1.0 - 0.30 * smoothstep(0.50, 0.74, fbm(vP.xz * 0.27 + 3.0)));
    } else if (upright < 0.5) {
      // A roof to walk on, or the top of a cornice.
      over = vec3(0.60 + 0.80 * texture(uSurface, vec3(mat2(0.921, 0.39, -0.39, 0.921) * vP.xz / 12.8, 17.0)).r);
    } else {
      // Rain leaves its marks under every ledge; but whoever pays for floodlights pays for paint too.
      float wear = (1.0 - smoothstep(0.0, 0.12, max(vWash.r, max(vWash.g, vWash.b)))) * (0.25 + 0.75 * smoothstep(0.2, 0.45, vWash.a)); // under a roof there is no rain to leave them
      vec2 years = texture(uSurface, vec3(vec2(s + N.x * 5.0, -y) / 14.0, 16.0)).ba * 2.0;
      float aged = years.x, coat = clamp(years.y - 1.0, -0.30, 0.35), afar = smoothstep(0.012, 0.04, px);
      if (kind == 0) {
        over = mix(vec3(1.0), texture(uSurface, vec3(vec2(s, -y) / 7.52, 10.0), 1.8 - 1.8 * smoothstep(0.004, 0.012, px)).rgb * 2.0, turned ? 0.0 : min(1.0, 2.0 * vPaint.a) * mix(0.42 - 0.20 * near + 0.20 * afar, 0.85, wear)) * mix(1.0, aged, mix(0.38 + 0.12 * afar, 0.62, wear)) * (1.0 + coat * mix(0.14, 0.22, wear));
        #ifndef DISTANT
        // Close by, the pores of the stone and the moss at its foot.
        if (near > 0.0) over *= 1.0 + near * (0.22 * (sharp(uv * 90.0) - 0.5) + mix(0.09, 0.26, wear) * (sharp(uv * 23.0) - 0.5) + mix(0.24, 0.40, wear) * (fbm(uv * 1.7) - 0.5)) - near * 0.30 * smoothstep(0.7, 0.0, y - 0.4 * noise(vec2(s * 1.3, 2.0))) * step(-0.1, y);
        #endif
      }
      else {
        over = vec3(mix(1.0, aged, mix(0.12 + 0.20 * afar, 0.46, wear)) * (1.0 + coat * mix(0.12, 0.18, wear)));
        // Between arm's length and the far side of a square, the float of whoever laid it: paint alone looks like plastic.
        #ifdef DISTANT
        if (kind == 1 || kind == 12) over *= 1.0 + 0.22 * (1.0 - smoothstep(0.10, 0.22, px)) * (fbm(vec2(s, y) * 0.7 + 3.0) - 0.5);
        if (kind == 10) over = vec3(0.98, 0.95, 0.91);
        #else
        if (kind == 1 || kind == 12) over *= 1.0 + smoothstep(0.006, 0.02, px) * (1.0 - smoothstep(0.10, 0.22, px)) * (0.22 * (fbm(vec2(s, y) * 0.7 + 3.0) - 0.5) + 0.16 * (sharp(vec2(s * 1.6, y * 2.6)) - 0.5) + 0.12 * (sharp(vec2(s, y) * 6.0) - 0.5) * (1.0 - smoothstep(0.03, 0.06, px)));
        if (kind == 10) over = boards(vec2(s, y), 0.14, px);
        else if (kind != 2 && px < 0.022) albedo = render(albedo, vec2(s, y), y, px, wear, bump);
        #endif
        if (kind == 12) {
          // Render drawn out in courses: deep joints, the lip under each in the light and the one over it in shadow.
          float row = y / 0.46, line = s / 1.18 + 0.5 * mod(floor(row), 2.0), up = (fract(row) - 0.5) * 0.46, aside = (fract(line) - 0.5) * 1.18, t = max(0.012, px * 0.7), seen = 1.0 - smoothstep(0.05, 0.18, px);
          float joint = max(smoothstep(0.23 - t * 1.7, 0.23 - t * 0.5, abs(up)), 0.45 * smoothstep(0.59 - t * 1.7, 0.59 - t * 0.5, abs(aside)));
          albedo *= mix(1.0, (0.94 + 0.12 * hash2(floor(vec2(line, row)))) * (1.0 + 0.16 * smoothstep(0.23 - t * 4.0, 0.23 - t * 1.7, up) - 0.12 * smoothstep(0.23 - t * 4.0, 0.23 - t * 1.7, -up)) * (1.0 - 0.52 * joint), seen);
        }
        if (kind == 2) {
          #ifndef DISTANT
          over *= mix(1.0, texture(uSurface, vec3(uv * 0.21, 4.0)).r * 2.0, near);
          #endif
          albedo *= 0.90 + 0.20 * noise(vec2(s * 0.21, y * 0.4));
          #ifndef DISTANT
          if (px < 0.035) {
            float joint = blocks(uv, vec2(0.27, 0.078), px, id) * (1.0 - smoothstep(0.012, 0.035, px));
            albedo *= (0.84 + 0.3 * id * (1.0 - smoothstep(0.02, 0.08, px))) * mix(1.0, 1.35, joint);
          }
          #endif
        }
      }
      // Damp climbs from the pavement, higher here than there.
      over *= mix(vec3(0.80, 0.79, 0.77), vec3(1.0), smoothstep(0.0, 1.5, y - 1.1 * noise(vec2(s * 0.7, 5.0)) + 0.5) + step(y, -0.2));
      // The river's walls are wet as far as it splashes, and green under that.
      if (y < 0.0) over *= mix(vec3(1.0), vec3(0.40, 0.46, 0.34), smoothstep(-2.7, -4.7, y + 1.3 * (noise(vec2(s * 0.31, 3.0)) - 0.5) + 0.5 * (aged - 1.0)));
    }
    albedo *= over;
  }
  float solid = kind == 3 || kind == 7 || kind == 9 || kind == 15 ? 0.0 : 1.0;
  if (N.y > 0.34 && solid > 0.5) {
    // Thinner the steeper; and on a roof, over whatever the photograph sees on it.
    vec3 photo = texture2D(uAerial, (vP.xz - uMapMin) / 3072.0).rgb;
    float lum = mix(0.25, dot(photo * photo, vec3(0.3, 0.6, 0.1)), smoothstep(6.0, 9.0, y));
    vec4 snow = lain(vP.xz * 0.72, -0.05 + 1.3 * max(0.93 - N.y, 0.0) + 0.9 * (fbm(vP.xz * 0.045) - 0.5) - 0.5 * (lum - 0.25) + (kind == 8 || kind == 13 ? 0.36 * (ridge - 0.42) : 0.0) + (kind == 13 && vPaint.a > 0.9 ? 0.17 : 0.0) - (kind == 16 ? -0.10 : vPaint.g > 1.15 * max(vPaint.r, vPaint.b) && y < 3.0 ? 0.32 : 0.0), px); // a football pitch is as white as a garden
    albedo = mix(albedo, vec3(0.74, 0.80, 0.90) * snow.z * (0.84 + 0.90 * lum), mix(mix(0.05, 0.26, smoothstep(0.07, 0.25, px)), 1.0, snow.x) * uSnow * smoothstep(0.34, 0.50, N.y) * smoothstep(0.26, 0.38, vWash.a)); // under a roof it does not snow
  }
  // A lamp grazes the wall from the side and from above.
  albedo *= 1.0 + clamp(bump.x * 0.9 - bump.y * 1.1, -0.35, 0.45);
  vec4 m = streetLight(vP.xz + N.xz * 2.4);
  vec3 wash = vWash.rgb * vWash.rgb * 2.0;
  // No two lamps in a row reach the wall alike.
  wash *= 0.62 + 0.76 * noise(vec2(s * 0.15, y * 0.11 + 3.0));
  if (kind == 3 || kind == 15) wash = vec3(0.0); // on glass it says where the window is (mason.ts)
  #ifndef DISTANT
  if (gloss > 0.0) {
    float edge = pow(1.0 - max(dot(-V, N), 0.0), 5.0);
    glow += across(vP, reflect(V, N), soft) * shine * gloss * (0.06 + 0.8 * edge) * mix(1.0, vWash.a, 0.6) + (kind == 15 ? vec3(0.0) : wash * shine * gloss * (kind == 4 ? 0.045 + 0.09 * edge : 0.02 + 0.10 * edge));
  }
  #endif
  vec3 light = wash + (uSkyLight * (0.75 + 0.35 * N.y + 0.32 * dot(N.xz, vec2(-0.86, 0.51))) + m.rgb * upWall(y) * 0.62) * vWash.a + beam(vP) * max(0.25, dot(N, -V)) * 0.7;
  gl_FragColor = vec4(air(albedo * light + glow, vP), 1.0);
  #ifdef COVERED
  gl_FragColor.a = cover;
  #endif
${OUTPUT}
}
`

export const SNOW_VERTEX = /* glsl */ `
uniform vec3 uBox;
uniform vec3 uDrift;
uniform float uTime;
uniform float uHeight;
uniform sampler2D uLight;
uniform vec2 uMapMin;
attribute vec4 aSeed;
varying float vAlpha;
varying vec3 vLit;
void main() {
  vec3 fall = uDrift * uTime * (0.7 + 0.6 * aSeed.w);
  fall.x += sin(uTime * (0.6 + aSeed.w) + aSeed.w * 40.0) * 0.35;
  fall.z += cos(uTime * (0.5 + aSeed.x) + aSeed.w * 60.0) * 0.35;
  vec3 p = mod(aSeed.xyz * uBox + fall - cameraPosition, uBox) - uBox * 0.5 + cameraPosition;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float far = -mv.z;
  float wanted = (0.020 + 0.022 * aSeed.w) * (uBox.x / 34.0) * projectionMatrix[1][1] * 0.5 * uHeight / max(far, 0.4);
  gl_PointSize = clamp(wanted, 1.4, 15.0);
  float edge = length((p - cameraPosition) / uBox) * 2.0;
  vAlpha = min(1.0, wanted / 1.4) * (1.0 - smoothstep(0.7, 1.0, edge)) * smoothstep(0.35, 1.4, far) * 0.85;
  vec3 m = texture2D(uLight, (p.xz - uMapMin) / 3072.0).rgb;
  vLit = vec3(0.17, 0.20, 0.27) + m * m * 1.9 * exp(-max(p.y - 6.0, 0.0) * 0.12);
}
`
export const SNOW_FRAGMENT = /* glsl */ `
varying float vAlpha;
varying vec3 vLit;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.25, r) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vLit, a);
${OUTPUT}
}
`

/**
 * Everything small and solid: lamp posts, balconies, cars, people. Colour by
 * vertex; alpha above zero burns, below zero takes the instance's own colour.
 */
export const PROP_VERTEX = /* glsl */ `
attribute vec4 aColor;
varying vec3 vP;
varying vec3 vN;
varying vec4 vColor;
varying vec2 vLocal;
void main() {
  vec3 p = position, n = normal;
  vLocal = vec2(position.x + position.z, position.y); // along a railing, whichever way it runs
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vP = w.xyz;
  vN = mat3(modelMatrix) * mat3(instanceMatrix) * n;
  vColor = aColor;
  if (aColor.a < 0.0) {
    vColor = vec4(aColor.rgb, -1.0 - aColor.a);
    #ifdef USE_INSTANCING_COLOR
    vColor.rgb *= instanceColor;
    #endif
  }
  gl_Position = projectionMatrix * viewMatrix * w;
}
`
export const PROP_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vN;
varying vec4 vColor;
varying vec2 vLocal;
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  #ifdef RAILING
  // Bars: a panel seen through, but for them.
  float seen = 1.0;
  bool glass = vColor.a > 2.5;
  #ifndef SOLID
  if (vColor.a > 1.5 && !glass) {
    // What the bars cover of each pixel, and through the rest the wall behind: from afar, a fifth all over.
    float px = fwidth(vLocal.x) + fwidth(vLocal.y);
    float bar = clamp((0.011 - abs(fract(vLocal.x / 0.115) - 0.5) * 0.115) / px + 0.5, 0.0, 1.0);
    seen = mix(bar, 0.21, smoothstep(0.045, 0.085, px));
    seen = max(seen, 1.0 - smoothstep(0.10 - px * 0.5, 0.10 + px * 0.5, vLocal.y) * smoothstep(0.94 + px * 0.5, 0.94 - px * 0.5, vLocal.y));
    if (seen < 0.02) discard;
  }
  #endif
  float burn = vColor.a > 1.5 ? 0.0 : vColor.a;
  #else
  float burn = vColor.a;
  #endif
  vec3 V = normalize(vP - cameraPosition);
  vec4 m = streetLight(vP.xz);
  float open = mix(m.a, 1.0, smoothstep(6.0, 26.0, vP.y));
  float snow = smoothstep(0.55, 0.85, N.y) * uSnow * SNOWY;
  vec3 albedo = vColor.rgb;
  float px = max(length(dFdx(vP)), length(dFdy(vP)));
  if (px < 0.06 && GLOSS < 0.2 && burn < 0.005) {
    // Whatever is brown and small in this city is wood, but for who is about (stalls.ts); the rest is paint that has seen some winters.
    float fine = 1.0 - smoothstep(0.02, 0.06, px), wood = step(1.55 * albedo.g, albedo.r) * step(1.5 * albedo.b, albedo.g) * step(0.03, albedo.r) * step(albedo.r, 0.45);
    vec2 on = abs(N.y) > 0.6 ? vP.xz : vec2(vLocal.x, vLocal.y);
    if (wood > 0.5) albedo *= mix(vec3(1.0), 1.15 * boards(on.yx, 0.16, px), fine);
    else albedo *= 1.0 + fine * (0.30 * (fbm(on * 1.9 + 5.0) - 0.5) + 0.14 * (sharp(on * 60.0) - 0.5));
    albedo *= 1.0 - 0.35 * fine * smoothstep(0.45, 0.0, vP.y) * step(abs(N.y), 0.6);
  }
  albedo = mix(albedo, vec3(0.76, 0.80, 0.88) * (0.90 + 0.20 * fbm(vP.xz * 1.3)), snow * (1.0 - min(burn, 1.0)));
  float top = 0.55 + 0.45 * N.y;
  vec3 light = m.rgb * upWall(vP.y) * (0.45 + 0.75 * top) + uSkyLight * open * (0.55 + 0.6 * top) + beam(vP) * max(-dot(normalize(vP - uBeam.xyz), N), 0.0);
  vec3 color = albedo * light;
  float gloss = GLOSS * (1.0 - snow);
  color += gloss * (0.04 + 0.6 * pow(1.0 - max(-dot(V, N), 0.0), 4.0)) * (uSkyLight * 1.2 + m.rgb * 0.7);
  #ifdef RAILING
  // A pane gives back the sky and the street; one with somebody in shows its curtain.
  if (glass) color += (0.10 + 0.75 * pow(1.0 - max(-dot(V, N), 0.0), 3.0)) * (uSkyLight * open * 1.1 + streetLight(vP.xz + reflect(V, N).xz * 7.0).rgb * 0.3);
  else if (burn > 0.0) burn *= 0.45 + 0.9 * smoothstep(0.75, 0.35, abs(vLocal.x - 0.6)) * (0.75 + 0.5 * noise(vec2(vLocal.x * 14.0 + vP.y * 0.3, vP.x + vP.z)));
  #endif
  color += vColor.rgb * burn * 2.2;
  gl_FragColor = vec4(air(color, vP), 1.0);
  #if defined(RAILING) && !defined(SOLID)
  gl_FragColor.a = seen;
  #endif
${OUTPUT}
}
`

/**
 * Foliage. Without GROVE, loose cards on an InstancedMesh (the potted orange
 * trees of `furniture.ts`). With it, the whole trees of `trees.ts`: bark,
 * leaves, fruit and bulbs in one geometry of radius and height one, stretched by
 * twelve numbers per tree. CLOSE adds the grain of the bark and cuts its leaves
 * by the samples of each pixel, which costs twice as much; DISTANT has no holes,
 * so that the depth test spares whatever it hides.
 */
export const LEAF_VERTEX = /* glsl */ `
${COMMON}
attribute vec2 aCell; // corner of the painted sheet; metres round and along, on bark
#ifdef GROVE
attribute vec4 aPart;  // what it is, how open to the sky, how much it sways, metres across if it faces the eye
attribute vec4 aPlace; // x, z, turn, chance
attribute vec4 aSize;  // radius, height, kind, garland + paved * 2
attribute vec4 aLamp;  // the nearest lamp from the foot of the tree, and how much of one it is
uniform sampler2D uLeaves;
uniform float uHeight;
#else
attribute vec2 aCard; // chance
attribute vec3 aOut;  // from the middle of the crown
#endif
varying vec2 vUv;
varying vec3 vP;
varying vec3 vN;
varying vec3 vLamp; // lamplight that gets here
varying vec2 vOpen; // sky that gets here, and the bulbs' brightness
flat varying vec4 vPart; // what it is, kind, chance, garland
varying vec4 vAir; // what the air adds, and what it lets through
#ifdef DISTANT
flat varying vec3 vTone; // the mean colour of its leaves
#endif
void main() {
  vec3 N;
  #ifdef GROVE
  float type = aPart.x, kind = aSize.z, chance = aPlace.w, sway = aPart.z;
  // Out of the picture: not worth another step.
  vec4 middle = projectionMatrix * viewMatrix * vec4(aPlace.x, aSize.y * 0.6, aPlace.y, 1.0);
  float span = (aSize.x + aSize.y) * 1.7;
  if (middle.w < -span || abs(middle.x) > middle.w + span * projectionMatrix[0][0] || abs(middle.y) > middle.w + span * projectionMatrix[1][1]) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    return;
  }
  bool garland = mod(aSize.w, 2.0) > 0.5 && uSnow > 0.5;
  vec3 p = position, stretch = aSize.xyx;
  float foot = 0.0;
  // A palm's crown is measured in radii from the top of its trunk.
  if (sway > 1.5) { stretch.y = aSize.x; foot = aSize.y; sway -= 2.0; }
  #ifdef DISTANT
  if (kind != 1.0) {
    float under = kind < 0.5 ? 0.40 : kind < 2.5 ? 0.05 : kind < 3.5 ? 0.36 : kind < 4.5 ? 0.20 : 0.30;
    if (type > 1.5) {
      if (kind > 1.5 && kind < 2.5) p.xz *= mix(1.1, 0.35, p.y * p.y);
      foot = aSize.y * under;
      stretch.y = aSize.y * (1.0 - under);
    } else stretch.y = aSize.y * (under + 0.12);
  }
  #endif
  // No two crowns alike: each leans and bulges its own way.
  if (kind != 1.0) p.xz *= 1.0 + 0.13 * sway * sin(p.y * 7.0 + chance * 60.0);
  p *= stretch;
  p.y += foot;
  float c = cos(aPlace.z), s = sin(aPlace.z);
  vec3 w = vec3(p.x * c + p.z * s + aPlace.x, p.y, p.z * c - p.x * s + aPlace.y);
  N = normal / stretch;
  N = normalize(vec3(N.x * c + N.z * s, N.y, N.z * c - N.x * s));
  w.x += sway * (sin(uTime * 0.9 + w.z * 0.35 + chance * 20.0) * 0.007 * p.y + sin(uTime * 2.7 + dot(w, vec3(1.9, 1.3, 1.6))) * 0.012);
  vOpen = vec2(aPart.y, 1.0);
  vUv = aCell;
  vPart = vec4(type, kind, chance, garland ? 1.0 : 0.0);
  if (type > 2.5) {
    if (type > 4.5) { if (aSize.w < 1.5) w = vec3(0.0, -50.0, 0.0); }
    else {
      float across = aPart.w;
      if (type > 3.5) {
        // A bulb is never thinner than a pixel and a half: it dims instead.
        float least = length(w - cameraPosition) * 1.5 / (projectionMatrix[1][1] * uHeight);
        across = max(across, least);
        vOpen.y = aPart.w * aPart.w / (across * across) * (0.75 + 0.25 * sin(uTime * 1.7 + dot(position, vec3(40.0))));
        if (!garland) across = 0.0;
      }
      w += across * (aCell.x * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) + aCell.y * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]));
    }
  }
  vec4 m = streetLight(w.xz);
  vec3 to = vec3(aPlace.x, 0.0, aPlace.y) + aLamp.xyz - w;
  float far = dot(to, to), facing = 0.5 + 0.5 * dot(N, to) / sqrt(far + 0.01);
  // The street lights a crown from below, and its own lamp the side that looks at it.
  vLamp = m.rgb * (exp(-max(w.y - 4.5, 0.0) * 0.085) * (0.85 - 0.45 * N.y) + aLamp.w * facing * facing * 24.0 / (9.0 + far)) * (0.45 + 0.55 * aPart.y);
  #ifdef CLOSE
  // And through the leaves, to whoever has the lamp behind them.
  if (type < 0.5) vLamp += aLamp.w * aPart.y * 16.0 / (9.0 + far) * pow(max(dot(normalize(w - cameraPosition), to) / sqrt(far + 0.01), 0.0), 4.0);
  #endif
  // What the whole city gives off, wherever no lamp comes.
  vLamp += vec3(0.115, 0.082, 0.055) * exp(-w.y * 0.05) * (0.8 - 0.35 * N.y) * (0.4 + 0.6 * aPart.y);
  if (garland) vLamp += vec3(0.24, 0.15, 0.07) * (type > 0.5 && type < 1.5 ? 0.35 : 0.6);
  vOpen.x *= mix(m.a, 1.0, min(1.0, w.y / 14.0));
  #ifdef DISTANT
  vec2 cell = kind < 0.5 ? vec2(0.5, 0.5) : kind < 1.5 ? vec2(3.5, 0.5) : kind < 2.5 ? vec2(2.5, 1.5) : kind < 3.5 ? vec2(1.5, 0.5) : vec2(2.5, 0.5);
  vec3 tone = textureLod(uLeaves, cell / vec2(4.0, 2.0), 6.0).rgb;
  vTone = tone * tone * (1.15 + 0.6 * fract(chance * 7.7));
  // Few leaves and many twigs: paler and greyer than either.
  if (kind == 3.0) vTone = mix(vTone, vec3(0.115, 0.098, 0.078), 0.6);
  #endif
  #else
  vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
  float chance = fract(instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.71);
  vec3 w = at.xyz;
  w.x += sin(uTime * 0.9 + w.z * 0.6 + chance * 20.0) * 0.009 * position.y;
  N = normalize(mat3(instanceMatrix) * aOut);
  vUv = aCell;
  vPart = vec4(0.0, 0.0, fract((chance + aCard.x) * 7.7), 0.0);
  vec4 m = streetLight(w.xz);
  vLamp = m.rgb * (0.75 - 0.35 * N.y);
  vOpen = vec2(mix(m.a, 1.0, 0.4), 1.0);
  #endif
  vP = w;
  vN = N;
  vec3 fog = air(vec3(0.0), w);
  vAir = vec4(fog, air(vec3(1.0), w).x - fog.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`
export const LEAF_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uLeaves;
varying vec2 vUv;
varying vec3 vP;
varying vec3 vN;
varying vec3 vLamp;
varying vec2 vOpen;
flat varying vec4 vPart;
varying vec4 vAir; // what the air adds, and what it lets through
#ifdef DISTANT
flat varying vec3 vTone; // the mean colour of its leaves
#endif

vec3 bark(float kind, vec2 at) {
  if (kind < 0.5) return vec3(0.115, 0.093, 0.072) * (0.45 + 0.7 * noise(vec2(at.x * 26.0, at.y * 5.0)) + 0.5 * noise(at * vec2(7.0, 2.1) + 3.0));
  if (kind < 1.5) {
    #ifdef CLOSE
    // The stubs of cut leaves, in crossed spirals.
    vec2 q = vec2(at.x / 0.184, at.y / 0.15);
    q = vec2(q.x + q.y, q.x - q.y) * 0.5;
    vec2 f = abs(fract(q) - 0.5);
    float edge = smoothstep(0.5, 0.36, max(f.x, f.y)), lip = fract(q.x) - fract(q.y);
    return vec3(0.21, 0.155, 0.105) * mix(0.28, 0.75 + 0.45 * lip + 0.35 * noise(at * 30.0), edge);
    #else
    return vec3(0.15, 0.11, 0.075);
    #endif
  }
  if (kind < 2.5) return vec3(0.12, 0.085, 0.065);
  if (kind < 3.5) {
    // Bark that falls in plates: cream where it is new, olive and grey where it is not.
    float n = noise(at * vec2(4.6, 3.1)) , o = noise(at * vec2(9.0, 6.0) + 7.0);
    vec3 c = mix(vec3(0.36, 0.34, 0.265), vec3(0.265, 0.26, 0.185), smoothstep(0.40, 0.52, n));
    return mix(c, vec3(0.175, 0.16, 0.13), smoothstep(0.55, 0.64, o) * 0.8) * (0.85 + 0.3 * noise(at * 34.0));
  }
  #ifdef CLOSE
  // A fig's: grey skin as an elephant's, wrinkled across, with folds down it, warts, pale lichen and green on the damp side.
  float fold = noise(vec2(at.x * 4.2 + 0.7 * noise(at * 1.9), at.y * 0.55)), wrinkle = noise(vec2(at.x * 5.0, at.y * 19.0 + 3.0 * noise(at * 4.0)));
  float wart = smoothstep(0.80, 0.92, noise(at * vec2(21.0, 27.0))), lichen = smoothstep(0.60, 0.70, fbm(at * 1.7 + 9.0));
  vec3 c = vec3(0.185, 0.162, 0.135) * (0.38 + 0.85 * smoothstep(0.20, 0.62, fold)) * (0.78 + 0.44 * wrinkle) * (0.86 + 0.28 * sharp(at * 70.0)) * (1.0 + 0.5 * wart);
  c = mix(c, vec3(0.30, 0.31, 0.27) * (0.7 + 0.5 * wrinkle), 0.55 * lichen);
  return mix(c, vec3(0.075, 0.095, 0.045), 0.55 * smoothstep(0.52, 0.72, fbm(at * vec2(0.9, 0.35) + 3.0)) * smoothstep(3.0, 0.3, at.y));
  #else
  return vec3(0.17, 0.15, 0.125) * (0.7 + 0.6 * noise(vec2(at.x * 5.0, at.y * 1.3)));
  #endif
}

const vec3 WHITE = vec3(0.80, 0.85, 0.94);
#ifdef CLOSE
const float LEAST = 0.03;
#else
const float LEAST = 0.5;
#endif
/** Dusk from above, and a little of it back from the snowy ground. */
vec3 dusk(vec3 N) { return uSkyLight * (0.66 + 0.40 * N.y) * vOpen.x; }

void main() {
  vec3 N = normalize(vN);
  #ifdef DISTANT
  // A mass of leaves seen as one: boughs that stand out of the ball, their mottling, and the
  // snow on the heads of the leaves that lets the dark between them through.
  vec2 a = texture2D(uNoise, (vP.xz * 1.5 + vP.y * 1.1 + sin(vP.zy * 0.9)) / 32.0).rg, b = texture2D(uNoise, (vP.zx * 4.3 - vP.y * 3.3 + sin(vP.yz * 2.3) * 1.6) / 32.0).rg;
  vec3 albedo = vTone * 0.8;
  if (vPart.x > 1.5) {
    N = normalize(N + (vec3(a.g, b.r, 1.0 - a.r) - 0.5) * 1.2);
    float snow = smoothstep(0.25, 0.95, N.y + 1.2 * (a.r - 0.45) + 1.1 * (b.g - 0.5)) * uSnow * (vPart.y == 1.0 ? 0.35 : 0.85);
    albedo = mix(vTone * (0.3 + 1.4 * b.g) * (0.4 + 0.6 * vOpen.x), WHITE, snow * (0.6 + 0.4 * b.g));
  }
  vec3 color = albedo * (vLamp + dusk(N));
  color += vPart.w * vec3(1.5, 0.82, 0.3) * smoothstep(0.80, 0.96, noise(vP.xz * 9.0 + vP.y * 7.0)) * 0.9;
  gl_FragColor = vec4(color * vAir.a + vAir.rgb, 1.0);
  #else
  float type = vPart.x, alpha = 1.0, snow = 0.0, shine = 0.0;
  vec3 albedo, burn = vec3(0.0), V = normalize(vP - cameraPosition);
  if (type < 0.5 || (type > 1.5 && type < 2.5)) {
    vec2 at = vUv, behind = vUv;
    vec3 face = abs(normalize(cross(dFdx(vP), dFdy(vP))));
    #ifdef GROVE
    if (type > 1.5) {
      // The heart of the crown wears the same leaves, laid on it from its flattest side and folded back at each edge.
      vec2 q = face.y > max(face.x, face.z) ? vP.xz : face.x > face.z ? vP.zy : vP.xy;
      #ifdef CLOSE
      q = q * 1.7 + 0.30 * vec2(noise(q * 2.3), noise(q.yx * 2.1 + 9.0)); // or the fold would show its symmetry
      behind = (floor(vUv * vec2(4.0, 2.0)) + 0.24 + 0.52 * abs(fract(q.yx * 0.67 + 0.37) * 2.0 - 1.0)) / vec2(4.0, 2.0);
      #endif
      at = (floor(vUv * vec2(4.0, 2.0)) + 0.24 + 0.52 * abs(fract(q * (vPart.y == 4.0 ? 0.42 : 0.9)) * 2.0 - 1.0)) / vec2(4.0, 2.0);
    }
    #endif
    #ifdef CLOSE
    // Close by each card carries several small twigs in place of a big one: a leaf is as long as a finger, not as a hand.
    vec4 leaf;
    if (type < 0.5 && (vPart.y == 0.0 || vPart.y > 3.5)) {
      vec2 grid = vec2(4.0, 2.0), cell = floor(at * grid), in_ = (at * grid - cell) * 1.75;
      leaf = texture2D(uLeaves, (cell + 0.02 + 0.96 * (1.0 - abs(1.0 - mod(in_ + 0.12, 2.0)))) / grid);
      leaf.a *= smoothstep(0.02, 0.30, texture2D(uLeaves, at, 4.0).a); // the round of the whole one
    } else leaf = texture2D(uLeaves, at);
    if (type > 1.5) {
      // The heart has leaves behind its leaves, not night.
      vec4 rear = texture2D(uLeaves, behind);
      leaf = vec4(mix(rear.rgb * mix(0.70, 0.85, rear.a), leaf.rgb, smoothstep(0.35, 0.55, leaf.a)), 0.6 + 0.4 * leaf.a);
    }
    leaf.rgb *= 0.80 + 0.40 * noise(vP.xy * 5.0 + vP.z * 4.0);
    #else
    vec4 leaf = texture2D(uLeaves, at);
    #endif
    // Far away the mean of holes and leaves is all holes: thicken it as it shrinks.
    vec2 step_ = fwidth(at) * vec2(textureSize(uLeaves, 0));
    float a = leaf.a * (1.0 + 0.22 * max(0.0, log2(max(step_.x, step_.y))));
    // A card seen by its edge is a line in the air: better not seen.
    if (vPart.y != 1.0 && type < 0.5) a *= smoothstep(0.04, 0.26, abs(dot(normalize(cross(dFdx(vP), dFdy(vP))), V)));
    alpha = clamp((a - 0.45) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0);
    if (type > 1.5) { leaf.rgb *= 0.45 + 0.45 * alpha; alpha = 1.0; }
    if (alpha < LEAST) discard;
    albedo = leaf.rgb * leaf.rgb * (vPart.y > 4.5 ? 0.75 : 1.15 + 0.6 * vPart.z) * (0.45 + 0.55 * vOpen.x);
    float n = noise(vP.xz * 4.0 + vP.y * 3.0 + sin(vP.yz * 1.7) * 1.8);
    snow = smoothstep(0.30, 0.95, N.y + 1.3 * (n - 0.45) + (type > 1.5 ? 0.5 : 1.1) * (leaf.g - 0.32)) * uSnow * smoothstep(0.35, 0.8, vOpen.x);
    shine = smoothstep(0.30, 0.62, leaf.g) * (vPart.y == 1.0 ? 0.02 : 0.05);
    snow *= vPart.y == 1.0 ? 0.28 : type > 1.5 ? 0.6 : 0.82;
  }
  #ifdef GROVE
  else if (type < 1.5) {
    albedo = bark(vPart.y, vUv);
    snow = smoothstep(0.55, 0.85, N.y) * uSnow * vOpen.x;
  } else if (type < 4.5) {
    float r = dot(vUv, vUv);
    if (r > 1.0) discard;
    if (type < 3.5) {
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 ball = right * vUv.x + up * vUv.y + cross(right, up) * sqrt(1.0 - r);
      N = normalize(ball + N * 0.35);
      albedo = vec3(1.0, 0.36, 0.03) * (0.8 + 0.4 * ball.y);
      snow = smoothstep(0.75, 0.95, ball.y) * uSnow * 0.7;
      shine = 0.06;
    } else {
      albedo = vec3(0.0);
      // A small bright glass, and round it a breath of its light.
      alpha = r < 0.22 ? 1.0 : 0.62 * (1.0 - r);
      if (alpha < LEAST * 0.6) discard;
      burn = (r < 0.22 ? vec3(3.4, 2.1, 0.95) : vec3(2.2, 0.95, 0.25)) * vOpen.y;
    }
  } else {
    albedo = vUv.x > 0.5 ? vec3(0.03) : vec3(0.07, 0.052, 0.038) * (0.5 + noise(vP.xz * 9.0));
    snow = (vUv.x > 0.5 ? 0.25 : smoothstep(0.35, 0.7, noise(vP.xz * 2.2)) * 0.8) * uSnow;
  }
  #endif
  albedo = mix(albedo, WHITE, snow);
  vec3 light = vLamp + dusk(N) + beam(vP) * 0.5;
  // Leaves of wax: at a low angle they give the street back.
  vec3 color = albedo * light + burn + shine * (1.0 - snow) * (vLamp * 1.6 + uSkyLight * vOpen.x) * (0.35 + pow(1.0 - abs(dot(V, N)), 3.0));
  #ifndef CLOSE
  alpha = 1.0;
  #endif
  gl_FragColor = vec4(color * vAir.a + vAir.rgb, alpha);
  #endif
${OUTPUT}
}
`

/** Bulbs and the glare round them, added over the picture: there is no bloom pass. */
export const BULB_VERTEX = /* glsl */ `
attribute vec4 aBulb; // rgb, metres across
attribute vec2 aBlink; // how much, phase
uniform float uTime;
uniform float uHeight;
uniform float uFogDensity;
varying vec3 vColor;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float far = max(-mv.z, 0.6);
  float wanted = aBulb.w * projectionMatrix[1][1] * 0.5 * uHeight / far;
  float size = clamp(wanted, 2.0, 220.0);
  float share = min(1.0, wanted / size);
  vColor = aBulb.rgb * share * share * exp(-far * uFogDensity * 0.8) * (1.0 - aBlink.x * (0.5 + 0.5 * sin(uTime * 2.4 + aBlink.y)));
  gl_PointSize = size;
}
`
export const BULB_FRAGMENT = /* glsl */ `
varying vec3 vColor;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r >= 1.0) discard;
  float core = exp(-r * r * 60.0) * 1.6;
  float halo = (1.0 - r) * (1.0 - r) * (1.0 - r);
  gl_FragColor = vec4(vColor * (core + halo * 0.2) + vec3(core * 0.3 * max(vColor.r, vColor.g)), 1.0);
  #include <colorspace_fragment>
}
`
