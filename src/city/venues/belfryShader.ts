/**
 * How the belfry takes the light: four lanterns that hang from its bars, warm and never quite still, and the evening that comes in
 * through its twelve openings, blue. No shadow maps: a stair, a bell and an opening can be written down. Everything is in the
 * room's own metres (`belfryBells.ts`), and the bells move here, by the angles they are given.
 */
import { COMMON, OUTPUT } from '../glsl'
import { dusky } from '../nightSky'
import { BELLS, HUNG, OPENINGS, ROOM } from './belfryBells'
import { yokeOf } from './belfryCast'
import { MATTER } from './belfryClay'
import { type Hand, HANDS } from './belfryHand'

export const LANTERNS = 4
/** All that hangs and moves by an angle: the bells, and the lanterns after them. */
export const THINGS = BELLS.length + LANTERNS
/** One rope to each bell. */
export const ROPES = BELLS.length
const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(5)}`)
const { great, low, high } = OPENINGS
/** What a hand wrote, at a point of the wall given along it and over the floor. Clear all round, so that past its paper there is nothing. */
const wrote = ({ paper: { x, y, w, h }, on: { along, up, wide } }: Hand, at: string): string => {
  const tall = (wide * h) / w
  return `texture2D(uMarks, vec2(${f(x / 2048)}, ${f(y / 1024)}) + vec2(${f(w / 2048)}, ${f(h / 1024)}) * clamp(vec2(${at} - ${f(along - wide / 2)}, ${f(up + tall / 2)} - up) / vec2(${f(wide)}, ${f(tall)}), 0.0, 1.0)).b`
}

const ROOMS = /* glsl */ `
#define BELLS ${BELLS.length}
#define THINGS ${THINGS}
#define LANTERNS ${LANTERNS}
const float FLOOR = ${f(ROOM.floor)}, HALF = ${f(ROOM.half)}, OUTER = ${f(ROOM.outer)}, STAIR = ${f(ROOM.column)};
uniform vec3 uEye;
uniform vec4 uLamp[LANTERNS]; // where each hangs, and how it burns
uniform vec2 uLampTurn[LANTERNS]; // how each has swung round, for the shadow of its bars
/** Out of the front a point is nearest to, and how far along it to the right of whoever looks out. */
vec2 frontOf(vec2 q) { return abs(q.x) > abs(q.y) ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y)); }
float alongOf(vec2 q, vec2 o) { return dot(q, vec2(-o.y, o.x)); }
/** What a lamp gives at a distance squared. It dies out before the far wall: the one across the room is not worth asking about. */
float powerOf(int i, float far) { return uLamp[i].w * max(0.0, 1.0 / (far + 0.35) - 0.0125); }
/** What the stair leaves of a lamp. */
float pastStair(vec3 p, vec3 to) {
  float r = length(p.xz);
  if (r < STAIR + 0.06) return 1.0;
  float t = clamp(-dot(p.xz, to.xz) / max(dot(to.xz, to.xz), 0.001), 0.0, 1.0);
  return smoothstep(STAIR - 0.02 - 0.05 * t, STAIR + 0.03 + 0.09 * t, length(p.xz + to.xz * t));
}
`

/** A vertex goes with its bell, or with its clapper; and takes the evening from each opening, as much as it sees of it. */
export const BELFRY_VERTEX = /* glsl */ `
${ROOMS}
attribute vec4 aNormal;
attribute vec2 aAt;
attribute vec4 aTint;
attribute vec4 aKind; // its matter, its bell, and whether it goes with the clapper or along a rope
uniform vec4 uPivot[THINGS]; // and its front; the ones that never turn, minus one less
uniform vec4 uSwing[THINGS]; // its angle, its clapper's, from pin to pin, and how much a hand warms it
uniform vec3 uFrom[BELLS]; // each rope: where it is tied, what it hangs towards, where it ends
uniform vec3 uBend[BELLS];
uniform vec3 uTo[BELLS];
varying vec3 vP;
varying vec3 vN;
varying vec2 vAt;
varying vec4 vTint;
varying vec3 vDay;
flat varying vec3 vUp; // of what it hangs from
flat varying vec4 vKind;
flat varying float vWarm;
varying vec4 vFar; // what each lamp gives, for the ones that are not the nearest
vec3 about(vec3 v, vec3 axis, float a) { float c = cos(a); return v * c + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1.0 - c); }
/** What of the evening an opening lets through to a point: as much as it is seen, and as squarely. */
float seen(vec3 q, vec3 n, vec3 c, float area) {
  vec3 d = c - q;
  float far = dot(d, d) + 0.05;
  d /= sqrt(far);
  return area * max(d.z, 0.0) * max(dot(n, d) + 0.08, 0.0) / (3.1416 * far + area);
}
vec3 evening(vec3 p, vec3 n) {
  float sum = 0.0, under = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 o = k == 0 ? vec2(0.0, 1.0) : k == 1 ? vec2(1.0, 0.0) : k == 2 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0), r = vec2(-o.y, o.x);
    float w = dot(p.xz, o);
    vec3 q = vec3(dot(p.xz, r), p.y, w - 4.9), m = vec3(dot(n.xz, r), n.y, dot(n.xz, o));
    // The stair stands before some of them.
    vec2 to = o * 4.9 - p.xz;
    float t = clamp(-dot(p.xz, to) / dot(to, to), 0.0, 1.0), clear = t <= 0.0 ? 1.0 : mix(0.25, 1.0, smoothstep(STAIR - 0.3, STAIR + 1.5, length(p.xz + to * t)));
    if (length(p.xz) < STAIR + 0.1) clear = 1.0;
    float all = seen(q, m, vec3(0.0, 62.7, 0.0), 22.0) + seen(q, m, vec3(${f(low.u)}, 62.3, 0.0), 6.2) + seen(q, m, vec3(-${f(low.u)}, 62.3, 0.0), 6.2) + seen(q, m, vec3(${f(high.u)}, 66.9, 0.0), 1.5) + seen(q, m, vec3(-${f(high.u)}, 66.9, 0.0), 1.5);
    // In the thickness of the wall one has half the sky before one.
    all = mix(all, 0.55 + 0.45 * m.z, smoothstep(4.35, 5.5, w));
    sum += all * clear;
    under += all * clear * max(-m.y, 0.0);
  }
  return vec3(sum, under, 0.0);
}
void main() {
  vec3 p = position, n = aNormal.xyz;
  vWarm = 0.0;
  vUp = vec3(0.0, 1.0, 0.0);
  if (aKind.z > 1.5) {
    // Along a rope: how far, how thick there, and which side of it.
    int k = int(aKind.y + 0.5);
    float s = position.x;
    vec3 a = uFrom[k], b = uBend[k], c = uTo[k], along = normalize(mix(b - a, c - b, s) + vec3(0.0, -0.0001, 0.0));
    vec3 one = normalize(cross(along, abs(along.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    n = one * cos(position.z) + cross(along, one) * sin(position.z);
    p = mix(mix(a, b, s), mix(b, c, s), s) + n * position.y;
  } else if (aKind.y < 254.0) {
    int k = int(aKind.y + 0.5);
    vec4 pivot = uPivot[k], swing = uSwing[k];
    bool turns = pivot.w >= 0.0;
    int front = int(turns ? pivot.w + 0.5 : -pivot.w - 0.5);
    vec2 o = front == 0 ? vec2(0.0, 1.0) : front == 1 ? vec2(1.0, 0.0) : front == 2 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0);
    // Those that turn come towards the room; the clapper of the great ones goes from side to side.
    vec3 axis = turns ? vec3(-o.y, 0.0, o.x) : vec3(-o.x, 0.0, -o.y);
    float way = turns ? -1.0 : 1.0;
    vec3 v = p - pivot.xyz;
    if (aKind.z < 0.5) { v = about(v, axis, way * swing.x); n = about(n, axis, way * swing.x); vUp = about(vUp, axis, way * swing.x); }
    else { vec3 pin = vec3(0.0, -swing.z, 0.0); v = about(v - pin, axis, way * swing.y) + about(pin, axis, way * swing.x); n = about(n, axis, way * swing.y); }
    p = pivot.xyz + v;
    vWarm = swing.w;
  }
  vP = p;
  vN = n;
  vAt = aAt;
  vTint = vec4(aTint.rgb * 2.0, aTint.a);
  vKind = aKind;
  vDay = evening(p, n);
  for (int i = 0; i < LANTERNS; i++) {
    vec3 to = uLamp[i].xyz - p;
    float far = dot(to, to);
    vFar[i] = powerOf(i, far) * max(dot(n, to) / sqrt(far), 0.0) * pastStair(p, to) * 0.8;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

/** What both kinds of face share. */
const LIGHT = /* glsl */ `
${COMMON}
${ROOMS}
uniform vec4 uPivot[THINGS];
uniform vec4 uSwing[THINGS];
varying vec3 vP;
varying vec3 vN;
varying vec2 vAt;
varying vec4 vTint;
varying vec3 vDay;
flat varying vec3 vUp;
flat varying vec4 vKind;
flat varying float vWarm;
varying vec4 vFar;
const vec3 FLAME = vec3(1.0, 0.60, 0.285);
// The great ones: half their width, their height, from the pin to the mouth, half their yoke; and the height of their yoke.
const vec4 SHAPE[4] = vec4[4](${HUNG.slice(0, 4).map((one) => `vec4(${f(one.bell.wide / 2)}, ${f(one.bell.tall)}, ${f(one.mouth)}, ${f(yokeOf(one).half)})`).join(', ')});
const vec4 CREST = vec4(${HUNG.slice(0, 4).map((one) => f(yokeOf(one).tall)).join(', ')});
vec3 bump(vec3 N, float h) {
  vec3 dx = dFdx(vP), dy = dFdy(vP), a = cross(dy, N), b = cross(N, dx);
  float det = dot(dx, a);
  vec3 slope = sign(det) * (dFdx(h) * a + dFdy(h) * b);
  return normalize(abs(det) * N - slope);
}
/** And what a great bell leaves, with its yoke: the ray's nearest point to its axis says how wide it is there. */
float pastBell(vec3 p, vec3 to, int k) {
  vec3 w = p - uPivot[k].xyz;
  vec2 o = k == 0 ? vec2(0.0, 1.0) : k == 1 ? vec2(1.0, 0.0) : k == 2 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0);
  float lean = k == 1 ? uSwing[1].x : 0.0;
  vec3 a = vec3(-o.x * sin(lean), -cos(lean), -o.y * sin(lean)), r = vec3(-o.y, 0.0, o.x);
  float b = dot(to, a), c = dot(to, to), t = clamp((b * dot(a, w) - dot(to, w)) / max(c - b * b, 0.001), 0.0, 1.0);
  vec3 q = w + to * t;
  float down = dot(q, a), soft = 0.02 + 0.06 * t;
  vec4 s = SHAPE[k];
  float up = (s.z - down) / s.y, bell = (s.x * (0.58 + 0.42 * exp(-max(up, 0.0) * 4.6)) - length(q - a * down));
  float dark = smoothstep(-soft, soft, bell) * smoothstep(-soft, soft, up) * smoothstep(1.06 + soft, 1.0, up);
  float high = (-down + 0.1) / CREST[k];
  if (high > -0.05 && high < 1.1) {
    float wide = high < 0.3 ? 1.0 : 0.36 + 0.2 * smoothstep(0.5, 0.78, high) - 0.25 * smoothstep(0.88, 0.95, high);
    dark = max(dark, smoothstep(-soft, soft, s.w * wide - abs(dot(q, r))) * smoothstep(-soft, soft, 0.16 - abs(dot(q, vec3(o.x, 0.0, o.y)))) * smoothstep(-0.05, 0.0, high) * smoothstep(1.05, 1.0, high));
  }
  return 1.0 - dark;
}
/** The bars of a lantern and its roof, thrown on whatever stands round it. */
float pastCage(vec3 to, int i) {
  float a = atan(to.z, to.x) + uLampTurn[i].x, corner = abs(fract(a / 1.5708 + 0.5) - 0.5) * 1.5708, up = -to.y / length(to.xz);
  return (0.45 + 0.55 * smoothstep(0.02, 0.10, corner)) * mix(1.0, 0.22, smoothstep(1.1, 2.3, up)) * mix(1.0, 0.12, smoothstep(-1.4, -3.4, up));
}
/**
 * All that the lanterns give a face; what shines back of them goes to shine, for a gloss of that sharpness. Each corner of the
 * room has its own: that one is worked out here, and those of the other corners were at each vertex, which cannot be told apart
 * from as far away. Bronze has them all: they are what one sees in it.
 */
vec3 lanterns(vec3 p, vec3 N, vec3 V, float sharpness, bool bronze, bool own, inout vec3 shine) {
  float sum = 0.0, back = 0.0;
#ifndef FINE
  // A phone works out one, that of the corner, and leaves the bells of its own fronts out of the way of it.
  if (!bronze) {
    int i = p.z > 0.0 ? (p.x > 0.0 ? 0 : 1) : p.x > 0.0 ? 3 : 2;
    vec2 deep = smoothstep(0.0, 0.6, abs(p.xz));
    vec3 to = uLamp[i].xyz - p;
    float far = dot(to, to), mine = deep.x * deep.y, power = powerOf(i, far) * mine;
    vec3 l = to / sqrt(far);
    float face = max(dot(N, l), 0.0);
    power *= pastStair(p, to) * pastCage(to, i);
    shine += FLAME * power * pow(max(dot(N, normalize(l - V)), 0.0), sharpness) * step(0.001, face) * (sharpness + 8.0) * 0.04;
    return FLAME * (dot(vFar, vec4(1.0)) - vFar[i] * mine + power * face);
  }
#endif
  for (int i = 0; i < LANTERNS; i++) {
    vec2 side = sign(uLamp[i].xz) * p.xz;
    vec3 to = uLamp[i].xyz - p;
    float mine = bronze ? 1.0 : smoothstep(-0.6, 0.6, side.x) * smoothstep(-0.6, 0.6, side.y), given = 0.0;
    if (mine < 1.0) given = vFar[i] * (1.0 - mine);
    if (mine > 0.0) {
      float far = dot(to, to), power = powerOf(i, far) * mine;
      vec3 l = to / sqrt(far);
      float face = dot(N, l);
      if (face > 0.0 && power > 0.004) {
        power *= pastStair(p, to) * pastCage(to, i);
        given += power * face;
        back += power * pow(max(dot(N, normalize(l - V)), 0.0), sharpness);
      }
    }
#ifdef FINE
    // Each stands between two fronts: only their bells can come between, and only for what is by them. From a lamp to the
    // floor or to the stair there is no bell in the way.
    if (!own && given > 0.012) {
      if (side.y > 3.5) given *= pastBell(p, to, uLamp[i].z > 0.0 ? 0 : 2);
      if (side.x > 3.5) given *= pastBell(p, to, uLamp[i].x > 0.0 ? 1 : 3);
    }
#endif
    sum += given;
  }
  shine += FLAME * back * (sharpness + 8.0) * 0.04;
  return FLAME * sum;
}
/** The evening outside: the glow of the city low down, and blue above. */
vec3 dusk(vec3 d) { return mix(${dusky(0.2, 0.142, 0.118)}, ${dusky(0.042, 0.066, 0.128)}, smoothstep(-0.10, 0.42, d.y)) + vec3(0.17, 0.095, 0.04) * smoothstep(0.05, -0.35, d.y); }
/** What a ray meets that leaves a point of the room: through an opening the evening, or else stone with the lanterns on it. */
vec3 around(vec3 p, vec3 d, float soft) {
  vec2 o = frontOf(abs(p.x) > HALF ? vec2(p.x, 0.0) : abs(p.z) > HALF ? vec2(0.0, p.z) : vec2(0.0));
  vec3 out_ = dusk(d);
  if ((abs(p.x) > HALF && d.x * p.x > 0.0) || (abs(p.z) > HALF && d.z * p.z > 0.0)) return out_;
  vec2 t = (HALF + 0.2 - sign(d.xz) * p.xz) / max(abs(d.xz), vec2(0.0001));
  float away = min(t.x, t.y);
  vec3 q = p + d * away;
  vec2 side = t.x < t.y ? vec2(sign(d.x), 0.0) : vec2(0.0, sign(d.z));
  float u = abs(alongOf(q.xz, side)), blur = 0.02 + soft * away;
  float hole = smoothstep(blur, -blur, u - ${f(great.half)}) * smoothstep(-blur, blur, q.y - FLOOR - 0.2) * smoothstep(blur, -blur, q.y - ${f(great.spring + 1)});
  hole += smoothstep(blur, -blur, abs(u - ${f(low.u)}) - ${f(low.half)}) * smoothstep(-blur, blur, q.y - ${f(low.y0)}) * smoothstep(blur, -blur, q.y - ${f(low.spring + 0.5)});
  vec3 stone = vec3(0.105, 0.062, 0.030) * (0.55 + 0.9 * exp(-abs(q.y - 61.6) * 0.5)) + vec3(0.010, 0.013, 0.021);
  if (d.y < 0.0) { float down = (FLOOR - p.y) / d.y; if (down < away) { stone = vec3(0.075, 0.052, 0.034) + vec3(0.03, 0.036, 0.05) * smoothstep(2.0, 4.4, length(p.xz + d.xz * down)); hole = 0.0; } }
  // The stair before it.
  float A = dot(d.xz, d.xz) + 0.0001, B = dot(p.xz, d.xz), C = dot(p.xz, p.xz) - STAIR * STAIR, D = B * B - A * C;
  if (B < 0.0 && D > 0.0) hole *= smoothstep(0.5, 0.0, D);
  return mix(stone, out_, min(hole, 1.0));
}
`

const STONE = /* glsl */ `
/** Dressed stone: how high it stands in x, what of it is joint in y, the lot of the block in z. */
vec3 ashlar(vec2 at, vec2 size, float px) {
  float row = floor(at.y / size.y), lot = hash1(row * 1.7 + 3.0), x = at.x / size.x + lot * 0.7 + 0.5 * mod(row, 2.0), col = floor(x);
  float one = hash2(vec2(col, row) + 0.5);
  // No two are as long: each joint has moved to one side.
  float left_ = (hash2(vec2(col, row) + 9.0) - 0.5) * 0.42, right_ = (hash2(vec2(col + 1.0, row) + 9.0) - 0.5) * 0.42, fx = fract(x);
  if (fx < left_) { col -= 1.0; one = hash2(vec2(col, row) + 0.5); }
  else if (fx > 1.0 + right_) { col += 1.0; one = hash2(vec2(col, row) + 0.5); }
  float ex = min(abs(fx - left_), abs(1.0 + right_ - fx)) * size.x, fy = fract(at.y / size.y), ey = min(fy, 1.0 - fy) * size.y;
  // Edges that have lost their corners, here a little and there a handful.
  float gnaw = 0.011 * noise(at * 11.0) + 0.030 * smoothstep(0.60, 0.80, noise(at * 3.1 + 5.0)) * noise(at * 17.0 + 3.0);
  float edge = min(ex, ey) - gnaw, soft = 0.0035 + px * 1.1;
  float joint = smoothstep(soft, -soft, edge - 0.0045);
  return vec3(smoothstep(-0.002 - px, 0.016 + px * 1.5, edge), joint, one);
}
`

/** Stone, wood, iron and what is dark. */
export const CLAY_FRAGMENT = /* glsl */ `
${LIGHT}
${STONE}
uniform sampler2D uMarks;
void main() {
  vec3 N = normalize(vN), V = normalize(vP - uEye), albedo = vec3(0.4), glow = vec3(0.0);
  if (!gl_FrontFacing) N = -N;
  int kind = int(vKind.x + 0.5);
  float px = length(fwidth(vP)), near = 1.0 - smoothstep(0.004, 0.016, px), open = vTint.a, sharpness = 10.0, gloss = 0.0, wall = max(abs(vP.x), abs(vP.z)), up = vP.y - FLOOR;
  if (kind == ${MATTER.dark}) { gl_FragColor = vec4(vec3(0.05, 0.034, 0.020) * open, 1.0); ${OUTPUT} return; }
  if (kind == ${MATTER.glass}) {
    // A pane with a flame behind it: soot at the top, and hottest where the wick is.
    vec2 q = vAt - vec2(0.0, 0.42);
    float fire = exp(-dot(q * vec2(2.4, 1.5), q * vec2(2.4, 1.5)) * 5.0);
    gl_FragColor = vec4(mix(vec3(1.0, 0.44, 0.13), vec3(1.0, 0.80, 0.50), fire) * (0.55 + 3.4 * fire) * vTint.a * (0.85 + 0.3 * noise(vAt * 7.0)), 1.0);
    ${OUTPUT}
    return;
  }
  if (kind == ${MATTER.iron}) {
    float rust = smoothstep(0.46, 0.66, fbm(vec2(vP.x + vP.z, vP.y) * 3.1) + 0.25 * (sharp(vec2(vP.x + vP.z, vP.y) * 90.0) - 0.5) * near);
    albedo = mix(vec3(0.030, 0.028, 0.029), vec3(0.115, 0.045, 0.020), 0.8 * rust) * vTint.rgb;
    sharpness = mix(46.0, 14.0, rust);
    gloss = mix(0.55, 0.12, rust);
  } else if (kind == ${MATTER.rope}) {
    // Hemp in three strands, grey where the weather gets it and dark where hands do.
    float lay = fract(vAt.x * 3.0 / 6.2832 + vAt.y * 13.0), strand = sqrt(max(0.0, 1.0 - pow(abs(lay - 0.5) * 2.0, 2.0)));
    albedo = mix(vec3(0.120, 0.086, 0.052), vec3(0.330, 0.262, 0.175), strand) * (0.7 + 0.5 * noise(vec2(vAt.y * 9.0, 1.0))) * vTint.rgb;
    N = bump(N, 0.0022 * strand * near);
  } else if (kind == ${MATTER.wood}) {
    // Planks laid one on another, their grain along them, under a varnish of twenty winters.
    float plank = floor(vAt.y / 0.27), own = hash1(plank * 3.1 + floor(vKind.y) * 7.0), seam = abs(fract(vAt.y / 0.27) - 0.5) * 0.27;
    vec2 q = vec2(vAt.x * 1.1 + own * 13.0, vAt.y);
    float wave = noise(vec2(q.x * 1.7, q.y * 5.0 + own * 9.0)), grain = mix(0.5, noise(vec2(q.x * 3.1, q.y * 96.0 + 5.0 * wave)), 1.0 - smoothstep(0.004, 0.012, px)), pore = sharp(vec2(q.x * 14.0, q.y * 420.0));
    albedo = mix(vec3(0.046, 0.021, 0.013), vec3(0.122, 0.056, 0.031), (smoothstep(0.25, 0.80, grain) * 0.35 + 0.65 * wave) * 0.8 + 0.35 * (own - 0.3)) * vTint.rgb;
    albedo *= 1.0 - 0.45 * near * smoothstep(0.60, 0.85, pore);
    albedo *= 1.0 - 0.75 * smoothstep(0.004 + px * 0.5, 0.0, 0.135 - seam);
    // A check that has opened along the grain.
    albedo *= 1.0 - 0.6 * near * smoothstep(0.012, 0.0, abs(noise(vec2(q.x * 0.6, q.y * 8.0 + 3.0)) - 0.5)) * smoothstep(0.55, 0.62, wave);
    N = bump(N, 0.0006 * near * grain);
    sharpness = 34.0;
    gloss = 0.30 * (0.5 + 0.7 * wave);
  } else {
    vec2 at = vAt;
    float dirt = fbm(at * 0.75 + 3.0), damp = fbm(vec2(at.x * 1.3, at.y * 0.32) + 17.0), h = 0.0;
    vec3 rock = mix(vec3(1.0), texture(uSurface, vec3(at * 0.83, 0.0)).rgb * 2.0, 0.55), lay = texture(uSurface, vec3(at * 0.57, 13.0)).rgb - 0.5;
    float pit = near > 0.0 ? sharp(at * 95.0) * 0.6 + sharp(at * 230.0) * 0.4 : 0.5;
    vec3 warm = vec3(0.445, 0.330, 0.205), grey = vec3(0.330, 0.285, 0.225), pale = vec3(0.520, 0.440, 0.325);
    if (kind == ${MATTER.floor}) {
      // Paving walked on for two centuries and a half: hollowed, patched with mortar.
      vec3 slab = ashlar(at + 40.0, vec2(0.92, 0.61), px);
      albedo = mix(grey, vec3(0.375, 0.305, 0.225), slab.z) * (0.62 + 0.5 * dirt) * mix(vec3(1.0), rock, 0.6);
      albedo = mix(albedo, vec3(0.115, 0.092, 0.070), 0.85 * slab.y);
      h = 0.004 * slab.x + 0.0012 * pit * near + 0.006 * fbm(at * 2.0);
      albedo *= (1.0 - 0.22 * smoothstep(0.36, 0.72, fbm(at * 2.3 + 9.0))) * (1.0 - 0.20 * near * smoothstep(0.55, 0.90, pit)) * (0.86 + 0.28 * fract(slab.z * 7.3));
    } else if (kind == ${MATTER.moulding}) {
      albedo = mix(warm, pale, 0.45) * (0.60 + 0.62 * dirt) * mix(vec3(1.0), rock, 0.55);
      float cut = abs(fract(at.x / 0.83 + 0.21) - 0.5) * 0.83;
      albedo *= 1.0 - 0.4 * smoothstep(0.004 + px * 0.6, 0.0, 0.415 - cut);
      h = 0.0010 * pit * near + 0.004 * noise(at * 7.0);
    } else {
      bool rib = kind == ${MATTER.vault};
      vec3 block = ashlar(rib ? vec2(at.x, at.y * 1.0) : at, rib ? vec2(0.62, 0.30) : kind == ${MATTER.round} ? vec2(0.74, 0.36) : vec2(0.86, 0.44), px);
      albedo = mix(mix(warm, grey, 0.75 * smoothstep(0.35, 0.95, block.z)), pale, 0.7 * smoothstep(0.32, 0.0, block.z)) * (0.80 + 0.40 * fract(block.z * 7.3));
      if (rib) albedo = mix(albedo, vec3(0.440, 0.385, 0.300), 0.5);
      albedo *= (0.68 + 0.56 * dirt) * mix(vec3(1.0), rock, 0.72);
      // Lime in the joints, pale where it holds and a black line where it has gone.
      float gone = smoothstep(0.40, 0.62, noise(at * 1.7 + 30.0));
      albedo = mix(albedo, mix(vec3(0.40, 0.350, 0.270), vec3(0.075, 0.055, 0.038), gone), 0.85 * block.y);
      // The strokes of whoever dressed it, slanting, a little different on each.
      float comb = 0.5 + 0.5 * sin((at.x * (0.7 + 0.6 * fract(block.z * 3.7)) + at.y * (fract(block.z * 11.0) > 0.5 ? 1.0 : -1.0)) * 210.0 + 5.0 * noise(at * 9.0));
      h = 0.0075 * block.x + near * (0.0011 * pit + 0.0006 * comb * (1.0 - smoothstep(0.0015, 0.006, px))) + 0.005 * noise(at * 2.6);
      albedo *= 1.0 - 0.16 * near * smoothstep(0.62, 0.92, pit);
      // Where the face of a block has come off in a flake.
      float flake = smoothstep(0.0, 0.02 + px, fbm(at * 1.9 + block.z * 3.0) + 0.10 * (noise(at * 19.0) - 0.5) - 0.70) * block.x;
      albedo = mix(albedo, albedo * vec3(1.32, 1.20, 1.05), flake);
      h -= 0.007 * flake;
      if (!rib && up < 2.7 && up > 0.5) {
        // Two hundred years of ringers with time and a knife: crosses, tallies, boats, a date. Nothing one can read, but for two.
        vec2 m = vec2(at.x / 6.1, (up - 0.62) / 1.96);
        vec2 mark = texture2D(uMarks, vec2(m.x, 0.5 - 0.5 * m.y)).rg;
        // In the corners where one waits, and not everywhere.
        mark *= smoothstep(0.44, 0.60, noise(at * vec2(0.62, 0.9) + 21.0));
        float cut = smoothstep(0.25, 0.75, mark.r) * step(0.0, m.y) * step(m.y, 1.0) * (1.0 - smoothstep(0.004, 0.02, px) * 0.6);
        h -= 0.0022 * cut;
        albedo *= 1.0 - (0.14 + 0.24 * noise(at * 3.7 + 2.0)) * cut;
        albedo = mix(albedo, vec3(0.205, 0.060, 0.032), 0.55 * smoothstep(0.15, 0.8, mark.g) * step(m.y, 1.0) * (0.5 + 0.8 * noise(at * 23.0)));
        // With a knife, not long ago: the stone is still pale in it.
        float knife = kind == ${MATTER.round} ? smoothstep(0.30, 0.62, ${wrote(HANDS.knife, 'atan(vP.x, vP.z) * STAIR')}) : 0.0;
        albedo = mix(albedo, vec3(0.800, 0.715, 0.570) * (0.78 + 0.35 * noise(at * 60.0)), 0.88 * knife);
        h -= 0.0010 * knife;
        // And with a pencil, that skips over the grain.
        float pencil = kind != ${MATTER.round} && vP.z > HALF - 0.1 ? smoothstep(0.30, 0.62, ${wrote(HANDS.pencil, '-vP.x')}) : 0.0;
        albedo *= 1.0 - pencil * (0.52 + 0.30 * noise(at * 140.0));
        // Shoulders and hands have polished it at their height.
        float worn = smoothstep(0.55, 0.95, up) * smoothstep(1.75, 1.2, up) * smoothstep(0.35, 0.6, dirt);
        albedo *= 1.0 - 0.18 * worn;
      }
    }
    // Rain driven in, down from every ledge and out of every opening; soot over the lanterns.
    float streak = smoothstep(0.44, 0.70, noise(vec2(at.x * 5.0, at.y * 0.22 + 7.0))) * smoothstep(0.35, 0.65, damp);
    if (abs(N.y) < 0.5) albedo *= 1.0 - 0.42 * streak;
    albedo *= mix(vec3(1.0), vec3(0.60, 0.62, 0.55), smoothstep(0.52, 0.74, damp) * smoothstep(3.0, 0.0, up) * 0.8);
    // What the pigeons leave: under where they sleep, and down the wall from there.
    vec2 g = kind == ${MATTER.floor} || N.y > 0.5 ? vP.xz : at;
    float roost = kind == ${MATTER.floor} ? smoothstep(2.6, 4.2, wall) * smoothstep(0.35, 0.62, noise(g * 0.9 + 2.0)) : N.y > 0.5 ? 0.85 : smoothstep(0.52, 0.70, noise(vec2(at.x * 1.9, 3.0))) * (smoothstep(68.0, 66.4, vP.y) * smoothstep(63.0, 66.2, vP.y) + smoothstep(1.1, 0.3, up));
    float drop_ = roost < 0.01 ? 0.0 : N.y > 0.5 ? smoothstep(0.66, 0.74, noise(g * 13.0) * 0.55 + sharp(g * 31.0) * 0.45 + 0.16 * roost) : smoothstep(0.60, 0.72, noise(vec2(at.x * 17.0, at.y * 1.6)) * 0.7 + 0.3 * sharp(vec2(at.x * 60.0, at.y * 6.0)));
    if (drop_ > 0.0) albedo = mix(albedo, vec3(0.62, 0.60, 0.54) * (0.75 + 0.4 * sharp(g * 70.0)), 0.85 * drop_ * roost);
    N = bump(N, h);
    // The finest of it, that no shadow of a neighbour tells.
    if (abs(N.y) < 0.8) N = normalize(N + near * 0.55 * (normalize(cross(vec3(0.0, 1.0, 0.0), N)) * lay.x + vec3(0.0, lay.y, 0.0)));
    // Snow that the wind has brought in: a tongue in front of each great opening, a line on every sill.
    float hold = 1.0;
    if (N.y > 0.55 && vP.y < 69.0) {
      vec2 o = frontOf(vP.xz);
      float u = abs(alongOf(vP.xz, o));
      if (up < 0.4) hold = 0.98 - 1.15 * smoothstep(3.5, 5.0, wall) * smoothstep(2.0, 0.9, u + 0.5 * noise(vP.xz * 1.6)) + 0.25 * (noise(vP.xz * 0.8 + 4.0) - 0.5);
      else hold = 0.95 - 0.95 * smoothstep(4.05, 4.9, wall) - 0.12 * step(up, 0.6);
      vec4 snow = lain(vP.xz * 1.3, hold, px);
      float cover = snow.x * smoothstep(0.50, 0.75, N.y);
      albedo = mix(albedo, vec3(0.70, 0.76, 0.86) * snow.z, cover);
      // And what has melted and frozen round it.
      float wet = (1.0 - cover) * smoothstep(-0.34, -0.02, snow.w) * (up < 0.4 ? 1.0 : 0.6);
      albedo *= 1.0 - 0.45 * wet;
      gloss = 0.75 * wet * smoothstep(0.42, 0.60, noise(vP.xz * 2.1));
      sharpness = 90.0;
      if (gloss > 0.02) N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.85 * gloss));
    }
    albedo *= vTint.rgb;
  }
  // Corners are dark: the wall and the floor take the light from each other.
  if (vKind.y > 254.0) {
    float corner = HALF - min(abs(vP.x), abs(vP.z)), foot = smoothstep(0.0, 0.55, up);
    if (kind != ${MATTER.floor}) open *= 0.55 + 0.45 * foot;
    if (wall < HALF + 0.05 && wall > HALF - 0.4 && kind != ${MATTER.iron}) open *= 0.6 + 0.4 * smoothstep(0.0, 0.7, corner);
    if (kind == ${MATTER.floor}) open *= 0.5 + 0.5 * smoothstep(0.0, 0.45, min(length(vP.xz) - STAIR, wall > HALF ? 1.0 : HALF - 0.36 - wall + step(abs(alongOf(vP.xz, frontOf(vP.xz))), 1.55)));
  }
  vec3 shine = vec3(0.0), light = lanterns(vP, N, V, sharpness, false, vKind.y < 254.0, shine) * mix(0.35, 1.0, open);
  float lean = 0.5 + 0.5 * dot(N, normalize(vN));
  light += open * lean * (vDay.x * uSkyLight * 2.5 + vDay.x * vec3(0.045, 0.030, 0.018) + vDay.y * vec3(0.16, 0.095, 0.045));
  // Stone on stone: what the walls give back, more where the lanterns are.
  light += open * FLAME * (0.030 + 0.050 * exp(-abs(vP.y - 61.8) * 0.36)) * (0.75 + 0.25 * N.y);
  vec3 color = albedo * light + glow;
  if (gloss > 0.01) {
    float edge = 0.05 + 0.95 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
    color += gloss * (shine * (0.12 + edge) + around(vP, reflect(V, N), 2.2 / sharpness) * edge * open);
  }
  color += albedo * vWarm * FLAME * 0.35;
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/** Bronze: two hundred years of patina on it, letters and cords in relief, and bright metal only where the clapper strikes. */
export const BRONZE_FRAGMENT = /* glsl */ `
${LIGHT}
uniform sampler2D uMarks;
uniform vec4 uCast[BELLS]; // half its width, its height, which legend it bears and what it wears on its waist
/** What stands out of it, at a share of the way round and of the way up. */
float relief(vec2 at, vec4 me, float px, out float letters) {
  float round_ = at.x * 6.2832 * me.x, up = at.y * me.y, k = me.y, out_ = 0.0;
  // Cords: three under the shoulder, two over the legend, three over the sound bow and one by the lip.
  float cord = 0.0;
  for (int i = 0; i < 9; i++) {
    float y = i < 2 ? 0.905 + 0.018 * float(i) : i < 4 ? 0.735 + 0.016 * float(i - 2) : i < 7 ? 0.262 + 0.020 * float(i - 4) : 0.112 + 0.022 * float(i - 7);
    float d = (at.y - y) * k, r = (i == 5 ? 0.0075 : 0.0045) * (0.6 + 0.5 * me.x);
    cord = max(cord, sqrt(max(0.0, 1.0 - d * d / (r * r))) * r);
  }
  out_ += cord * 0.8;
  // The legend, between the cords of its shoulder, going round.
  letters = 0.0;
  float band = (at.y - 0.765) / 0.128;
  if (band > 0.0 && band < 1.0) letters = texture2D(uMarks, vec2(at.x, 0.5 + (me.z + 1.0 - band) * 0.09375)).b;
  // On its waist, towards the square and towards the room, what it was given to wear.
  float half_ = 0.150 * k / (6.2832 * me.x * 0.66), side = fract(at.x * 2.0 + 0.0) - 0.5, tall = (at.y - 0.375) / 0.30;
  vec2 badge = vec2(side / (4.0 * half_) + 0.5, tall);
  if (badge.x > 0.0 && badge.x < 1.0 && badge.y > 0.0 && badge.y < 1.0) letters = max(letters, texture2D(uMarks, vec2((mod(me.w + floor(at.x * 2.0) * 3.0, 6.0) + badge.x) / 8.0, 0.875 + (1.0 - badge.y) * 0.125)).b);
  // Tassels under the legend.
  float hang = (at.y - 0.66) / 0.075;
  if (hang > 0.0 && hang < 1.0 && me.x > 0.5) letters = max(letters, 0.8 * texture2D(uMarks, vec2(0.75 + fract(at.x * 9.0) * 0.25, 0.875 + (1.0 - hang) * 0.125)).b);
  out_ += letters * 0.0045 * (0.55 + 0.5 * me.x);
  return out_;
}
void main() {
  vec3 N = normalize(vN), V = normalize(vP - uEye);
  if (!gl_FrontFacing) N = -N;
  int who = int(vKind.y + 0.5);
  vec4 me = uCast[who];
  bool inside = vAt.y > 5.0;
  vec2 at = vec2(vAt.x, vAt.y - (inside ? 10.0 : 0.0));
  float px = length(fwidth(vP)), near = 1.0 - smoothstep(0.003, 0.012, px), letters = 0.0, h = 0.0, own = hash1(float(who) + 2.0);
  vec2 skin = vec2(at.x * 6.2832 * me.x, at.y * me.y);
  vec3 old = mix(vec3(0.100, 0.082, 0.050), vec3(0.078, 0.080, 0.060), own);
  float cloud = fbm(skin * 1.7 + own * 30.0), pit = near > 0.0 ? sharp(skin * 150.0) : 0.5;
  // Hollows and seams of the casting: it was poured here below, in a pit.
  h = near * (0.0004 * pit + 0.0016 * noise(skin * 13.0)) - 0.0011 * near * smoothstep(0.70, 0.90, noise(skin * 34.0 + own * 9.0));
  if (!inside && at.y < 1.05) {
    // How steep the relief is, round it and up it, in metres: from pixel to pixel it would come out in dashes.
    float e = max(0.0016, px * 0.9), other, h0 = relief(at, me, px, letters);
    vec2 slope = vec2(relief(at + vec2(e / (6.2832 * me.x * 0.7), 0.0), me, px, other), relief(at + vec2(0.0, e / me.y), me, px, other)) - h0;
    vec3 along = normalize(cross(vUp, N)), up = cross(N, along);
    N = normalize(N - (along * slope.x + up * slope.y) / e * (1.0 - smoothstep(0.010, 0.045, px)));
  }
  N = bump(N, h);
  // Raised edges keep some metal; everything else has gone brown, and green where the water runs.
  float ridge = smoothstep(0.35, 0.95, letters);
  vec3 albedo = old * (0.62 + 0.75 * cloud) * (1.0 + 0.5 * ridge * near);
  float run = smoothstep(0.42, 0.72, noise(vec2(skin.x * 7.0, skin.y * 0.45 + own * 7.0))) * smoothstep(0.30, 0.62, cloud);
  if (!inside) {
    albedo = mix(albedo, vec3(0.150, 0.190, 0.145), 0.50 * run);
    // What the pigeons think of it.
    float white = smoothstep(0.62, 0.86, noise(vec2(skin.x * 31.0, skin.y * 1.1 + own * 3.0))) * smoothstep(0.40, 0.62, noise(vec2(skin.x * 5.0, own * 9.0))) * smoothstep(0.05, 0.8, at.y) * (0.45 + 0.55 * sharp(vec2(skin.x * 160.0, skin.y * 9.0)));
    float splash = smoothstep(0.80, 0.94, noise(skin * vec2(58.0, 13.0) + own * 20.0) + 0.08 * (sharp(skin * vec2(220.0, 90.0)) - 0.5)) * smoothstep(0.50, 0.66, noise(skin * 1.1 + own));
    albedo = mix(albedo, vec3(0.36, 0.35, 0.30), max(0.60 * white, 0.5 * splash * near));
    // Dust and frost on its shoulders.
    albedo = mix(albedo, vec3(0.30, 0.29, 0.27), 0.65 * smoothstep(0.45, 0.95, N.y + 0.3 * (cloud - 0.5)));
  } else albedo *= vec3(0.78, 0.86, 0.80);
  // Where iron meets it: the clapper of the great ones goes from side to side, the others' in and out.
  float from = abs(fract(at.x * 2.0 + (uPivot[who].w >= 0.0 ? 0.0 : 0.5)) - 0.5) * 3.1416 * me.x, bow = (at.y - 0.10) * me.y;
  float struck = exp(-(from * from * 70.0 + bow * bow * 180.0)) * (inside ? 1.0 : 0.30);
  struck = max(struck, inside ? 0.30 * exp(-bow * bow * 260.0) : 0.22 * smoothstep(0.03, 0.0, at.y));
  albedo = mix(albedo, vec3(0.62, 0.40, 0.165), 0.85 * struck * (0.6 + 0.6 * pit));
  float metal = mix(0.42 + 0.35 * cloud, 1.0, struck), gloss = mix(0.26 + 0.42 * smoothstep(0.30, 0.65, cloud) - 0.2 * run, 0.95, struck), sharpness = mix(16.0, 70.0, struck) + 14.0 * ridge;
  vec3 shine = vec3(0.0), light = lanterns(vP, N, V, sharpness, true, true, shine);
  float open = vTint.a * (inside ? 0.55 : 1.0);
  light *= inside ? 0.5 : 1.0;
  light += open * (vDay.x * uSkyLight * 2.5 + vDay.y * vec3(0.16, 0.095, 0.045) + FLAME * (0.035 + 0.02 * N.y));
  vec3 tint = mix(vec3(0.55), mix(vec3(0.66, 0.50, 0.30), vec3(1.0, 0.72, 0.36), struck), metal), R = reflect(V, N);
  float edge = pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  vec3 color = albedo * light + tint * gloss * (shine * 0.55 + around(vP, R, 0.32 - 0.22 * struck) * (0.34 + 0.9 * edge) * open);
  // Under a hand it warms.
  color += (albedo * 1.6 + 0.02 * tint) * FLAME * vWarm * (0.35 + 0.9 * edge);
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`
