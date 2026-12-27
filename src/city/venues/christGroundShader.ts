/**
 * What is under him, seen from beside him: the brick and the concrete of his pedestal, the rammed earth of the castle, the crag, the houses at its
 * foot and the orchards round them. The lamps come worked out for each point (`Model`, in `../monteagudoModel.ts`); what they leave on what is
 * finer than that, and all that is finer than a mesh, is worked out here.
 */
import { COMMON, OUTPUT } from '../glsl'
import { BRICK, CONCRETE, EARTH, HOUSE, IRON, LAMP, ROCK, TREE } from '../monteagudoModel'
import { LAMPS_ON } from './lookoutAir'
import { WEATHERED } from './weathered'

/** Which way the moon is and which way Murcia, as in `../monteagudo.ts`. */
const FROM = /* glsl */ `
const vec3 MOON = vec3(0.740, 0.404, -0.538), CITY = vec3(-0.548, 0.174, 0.818);
${LAMPS_ON}/** What the lamps do not light: the sky, the moon, of which by day no more is left than a side a little lighter, and the glare of the city on the side it sees. */
vec3 nightOn(vec3 N) {
  return uSkyLight * (0.55 + 0.45 * N.y + vec3(1.90, 1.62, 1.32) * max(dot(N, MOON), 0.0) * mix(0.18, 1.0, lampsOn())) + vec3(0.055, 0.045, 0.042) * lampsOn() * max(0.3 + 0.7 * dot(N, CITY), 0.0);
}
/** The normal of a surface that rises h metres over itself at each point. */
vec3 raised(vec3 N, vec3 dx, vec3 dy, float h) {
  vec3 a = cross(dy, N), b = cross(N, dx);
  float det = dot(dx, a);
  return normalize(abs(det) * N - sign(det) * (dFdx(h) * a + dFdy(h) * b));
}
`
export const GROUND_LIGHT = FROM

export const CHRIST_GROUND_VERTEX = /* glsl */ `
attribute vec4 aFace; // normal, and what it is made of
attribute vec4 aLit; // the lamps on it, and what Model says of the last one
varying vec3 vP;
varying vec3 vN;
varying vec4 vLit;
varying vec3 vWay;
flat varying float vKind;
void main() {
  vN = aFace.xyz;
  vKind = floor(aFace.w * 127.0 + 0.5);
  vLit = vec4(aLit.rgb * aLit.rgb * 6.0, aLit.w * 2.55);
  vP = position;
  vWay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
export const CHRIST_GROUND_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vN;
varying vec4 vLit;
varying vec3 vWay;
flat varying float vKind;
${FROM}
${WEATHERED}
/** Clouds and grains, so many to the metre, on whatever way a surface faces. Choosing one side or another would leave a seam between them, and a black one: there the card reads its blurriest noise. */
vec2 round3(vec3 p, vec3 w, float size) {
  p *= size / 32.0;
  return texture2D(uNoise, p.xy).rg * w.z + texture2D(uNoise, p.zy + 0.37).rg * w.x + texture2D(uNoise, p.xz + 0.71).rg * w.y;
}
/** How much of a line there is so far from its middle. Under a pixel or so it gets no thinner, only fainter. */
float line_(float off, float wide, float px) { float w = max(wide, px * 1.3); return smoothstep(w, w * 0.2, off) * wide / w; }
/** Limestone comes apart along three sets of joints, square to one another and none of them plumb. */
const mat3 JOINTS = mat3(0.883, -0.174, -0.437, 0.301, 0.923, 0.241, 0.361, -0.344, 0.867);
/** The block that is there, in a rock that is all blocks: which way it has come to lean, and its tone. joint: metres over the surface to where the next one begins. */
vec4 block(vec3 p, vec3 N, vec3 size, vec3 bent, out float joint) {
  vec3 q = p * JOINTS / size + bent;
  q.x += 7.3 * hash1(floor(q.y));
  q.z += 5.1 * hash2(floor(q.yx));
  vec3 one = floor(q), n = N * JOINTS, edge = (0.5 - abs(q - one - 0.5)) * size / sqrt(max(1.0 - n * n, 0.01));
  joint = min(edge.x, min(edge.y * 2.2, edge.z)); // it opens from top to bottom sooner than along its beds
  return vec4(hash3(one), hash3(one + 17.0), hash3(one + 41.0), hash3(one + 73.0)) - 0.5;
}
void main() {
  vec3 N = normalize(vN), dx = dFdx(vP), dy = dFdy(vP);
  int kind = int(vKind + 0.5);
  float px = max(length(dx), length(dy)), y = vP.y, far = length(vWay), lying = smoothstep(0.62, 0.80, N.y);
  // Along what is flat, by the way it faces; what bends is measured along one axis or the other, or it would stretch with every turn of it: only for what is worked out, never for what is read from a picture.
  vec2 side = kind == ${EARTH} ? (abs(N.x) > abs(N.z) ? vec2(0.0, 1.0) : vec2(1.0, 0.0)) : normalize(vec2(-N.z, N.x) + 0.0001), uv = vec2(dot(vP.xz, side), y);
  float broad = 1.0 - smoothstep(0.5, 1.9, px), close = 1.0 - smoothstep(0.12, 0.5, px), tiny = 1.0 - smoothstep(0.012, 0.05, px);
  vec3 albedo, light = vLit.rgb, glow = vec3(0.0);
  float open = 1.0, bed = 0.0, h = 0.0, white = 1.0;
  // Seventy years on what was built for him, nine hundred on what was there before.
  vec3 w = sides(N), old = years3(vP, w, kind == ${EARTH} ? 11.0 : 5.6), coat = kind == ${ROCK} ? vec3(1.0) : photo3(vP, w, 0.62, PLASTER), leaning = N;
  vec2 large = round3(vP, w, 0.21);
  float rough = large.r - 0.5;
  if (kind == ${ROCK}) {
    open = vLit.w;
    float cliff = 1.0 - smoothstep(0.52, 0.76, N.y), fresh = smoothstep(0.40, 0.60, fbm(vec2(dot(vP.xz, vec2(0.046, 0.031)), y * 0.03) + 3.0)), bared = 1.0 - smoothstep(0.48, 0.70, N.y) * uSnow;
    // Broken in blocks as large as a room, and those in others as large as a chair: each leans its own way and has its own tone. And the grain of what broke last.
    vec2 fair = round3(vP, w, 1.3), sand = round3(vP, w, 6.1);
    float gap, chink;
    vec4 room = block(vP, N, vec3(3.6, 5.4, 3.1), vec3(1.8 * large.r, 1.3 * large.g, 0.4 * fair.g), gap), chair = block(vP + 40.0, N, vec3(1.6, 2.3, 0.85), vec3(1.4 * fair.g, 0.5 * fair.r, 2.6 * large.r), chink);
    // Few of them have come all the way apart.
    float split = line_(gap, 0.30, px) * smoothstep(0.34, 0.60, fair.r) * bared, slit = line_(chink, 0.10, px) * smoothstep(0.46, 0.68, large.g) * bared;
    // What rises within a pixel or two would come out as squares: from further off its lines tell it.
    float crisp = 1.0 - smoothstep(0.03, 0.08, px);
    h = (0.22 * smoothstep(0.0, 0.6, gap) * mix(0.35, 1.0, crisp) * close + 0.07 * smoothstep(0.0, 0.22, chink) * crisp + (0.20 * fair.g + 0.05 * sand.g * tiny) * close) * bared;
    leaning = normalize(leant3(leant3(N, vP, w, 0.13, PLASTER + RELIEF, 1.0), vP + 3.0, w, 0.7, FROST + RELIEF, 0.8) + (0.75 * room.xyz + 0.45 * chair.xyz * close) * bared);
    albedo = mix(vec3(0.26, 0.235, 0.20), mix(vec3(0.36, 0.305, 0.245), vec3(0.42, 0.30, 0.21), fresh), cliff) * (1.0 + 0.7 * rough * broad + 0.5 * (fair.g - 0.5) * close + 0.4 * (sand.g - 0.5) * tiny);
    albedo *= (1.0 + 0.30 * room.w + 0.22 * chair.w * close) * mix(0.80, 1.16, old.r) * mix(0.86, 1.14, old.g) * (1.0 + 1.3 * min(old.b - 0.5, 0.05));
    open *= (1.0 - 0.62 * split) * (1.0 - 0.45 * slit);
    // Lichen where nothing washes it.
    albedo = mix(albedo, vec3(0.31, 0.30, 0.25), 0.45 * smoothstep(0.52, 0.70, fair.g) * close);
    // Thorn and prickly pear on what is not a cliff, each with its load of snow and its twigs through it: more of them on the side that faces whoever looks.
    vec2 at = vP.xz * 0.55 + 1.3 * (noise(vP.xz * 0.5) - 0.5), one = floor(at), off = fract(at) - 0.5 - 0.45 * (vec2(hash2(one + 3.0), hash2(one + 5.0)) - 0.5);
    float thick = 0.10 + 0.62 * smoothstep(0.40, 0.62, fbm(vP.xz * 0.045 + 9.0)), size = 0.22 + 0.30 * hash2(one + 7.0) * hash2(one + 13.0), shrub = step(hash2(one), thick) * smoothstep(1.05, 0.35, length(off) / size + 0.9 * (noise(vP.xz * 2.7) - 0.5));
    shrub *= clamp(0.62 - 0.75 * dot(off, normalize(vWay.xz)) / size, 0.12, 1.0) * mix(0.75, 1.5 * smoothstep(0.28, 0.72, noise(vP.xz * 8.3)), tiny);
    float scrub = mix(thick * 0.35, min(shrub, 1.0), close) * smoothstep(0.62, 0.80, N.y) * smoothstep(1.0, 9.0, y) * smoothstep(104.0, 101.0, y);
    albedo = mix(albedo, vec3(0.200, 0.190, 0.125), scrub);
    bed = smoothstep(0.56, 0.74, N.y + 0.30 * rough * broad + 0.13 * (fair.g - 0.5) * close) * (1.0 - 0.72 * scrub);
  } else if (kind == ${EARTH}) {
    // Rammed in courses of a cubit and a half, washed by nine centuries: the joints open, the pebbles come out, and the holes of the scaffolding are still there.
    float row = y / 0.86, line = floor(row), worn = large.g;
    vec2 hole = vec2(fract(uv.x / 1.05 + hash1(line) * 0.6) - 0.5, fract(row + 0.5) - 0.5) * vec2(1.05, 0.86);
    float dark = line_(length(hole * vec2(1.0, 0.8)), 0.075, px) * step(0.74, hash2(vec2(floor(uv.x / 1.05 + hash1(line) * 0.6), line))) * (1.0 - lying) * close;
    vec2 stones = round3(vP, w, 5.2);
    float pebble = stones.g, grit = stones.r, joint = line_(abs(fract(row + 0.5) - 0.5) * 0.86, 0.075, px) * smoothstep(0.36, 0.58, worn);
    h = (0.05 * smoothstep(0.42, 0.75, pebble) + 0.012 * grit * tiny - 0.06 * joint - 0.10 * smoothstep(0.55, 0.75, worn) - 0.16 * dark) * close;
    albedo = vec3(0.54, 0.425, 0.31) * (1.0 + 0.9 * rough * broad + 0.45 * (pebble - 0.5) * close + 0.35 * (grit - 0.5) * tiny);
    leaning = leant3(leant3(N, vP, w, 0.21, PLASTER + RELIEF, 0.9), vP + 3.0, w, 1.3, FROST + RELIEF, 0.7);
    albedo *= mix(0.78, 1.14, old.r) * mix(0.84, 1.16, old.g) * (1.0 + 1.1 * min(old.b - 0.5, 0.05)) * coat;
    h *= 1.0 - 0.85 * lying * uSnow;
    albedo *= (0.93 + 0.14 * hash1(line * 1.7 + floor(uv.x / 2.6))) * (1.0 - 0.30 * joint * close) * (1.0 - 0.66 * dark);
  } else if (kind == ${BRICK}) {
    // A course to every two inches and a half, as the photograph has them.
    vec2 at = vec2(uv.x, -y);
    vec3 shot = texture(uSurface, vec3(at, WALL)).rgb * 2.0;
    vec2 lay = texture(uSurface, vec3(at, WALL + RELIEF)).rg - 0.5;
    leaning = normalize(N + 1.3 * (vec3(side.x, 0.0, side.y) * lay.x + vec3(0.0, lay.y, 0.0)));
    // Lime that comes out of it, and what the rain has brought down from the concrete.
    albedo = mix(vec3(0.385, 0.205, 0.125), vec3(0.46, 0.265, 0.165), old.r) * mix(shot, vec3(dot(shot, vec3(0.333))), 0.18);
    albedo = mix(albedo, vec3(0.50, 0.455, 0.40) * coat, 0.42 * smoothstep(0.72, 0.98, old.r) * smoothstep(0.35, 0.65, old.g));
    albedo *= 1.0 + 1.7 * min(old.b - 0.5, 0.04);
  } else if (kind == ${CONCRETE}) {
    // Poured by hand, a yard at a time: the joints, the bubbles, the rust of the iron that is too near, and black where the water runs.
    float pour = abs(fract(y / 0.94) - 0.5) * 0.94, line = floor(y / 0.94), seam = smoothstep(0.455, 0.468, pour) * smoothstep(0.35, 0.6, noise(vec2(uv.x * 0.8, line)));
    leaning = leant3(leant3(N, vP, w, 0.62, PLASTER + RELIEF, 0.7), vP + 3.0, w, 2.1, FROST + RELIEF, 0.28 * close);
    h = -0.008 * seam * close;
    albedo = mix(vec3(0.56, 0.52, 0.46), vec3(0.48, 0.45, 0.40), hash1(line * 3.1)) * coat * mix(0.78, 1.10, old.r) * mix(0.90, 1.10, old.g);
    float wet = min(old.b - 0.5, 0.03) * (1.0 - lying);
    albedo *= (1.0 + vec3(2.4, 2.6, 2.9) * wet) * (1.0 - 0.35 * seam * close);
    albedo = mix(albedo, vec3(0.42, 0.23, 0.10) * coat, 0.55 * smoothstep(-0.05, -0.16, wet) * smoothstep(0.45, 0.75, noise(vec2(uv.x * 1.7, line * 3.0))));
    open = clamp(vLit.w, 0.0, 1.0);
  } else if (kind == ${HOUSE}) {
    float tone = vLit.w, one = hash1(tone * 91.7 + 0.37), roof = step(0.35, N.y), flat_ = step(0.97, N.y);
    albedo = tone < 0.6 ? vec3(0.52, 0.49, 0.44) : tone < 0.84 ? vec3(0.50, 0.37, 0.21) : vec3(0.38, 0.24, 0.17);
    albedo *= 1.0 + 0.5 * (fbm(uv * 0.8) - 0.5);
    vec2 down = normalize(N.xz + 0.0001);
    float tile = abs(fract(dot(vP.xz, vec2(-down.y, down.x)) / 0.24) - 0.5) * 2.0;
    albedo = mix(albedo, vec3(0.30, 0.150, 0.095) * (0.72 + 0.5 * mix(0.5, tile, 1.0 - smoothstep(0.05, 0.14, px))) * (0.8 + 0.4 * noise(vP.xz * 2.0)), roof * (1.0 - flat_ * 0.55));
    vec2 room = uv / vec2(2.6, 3.0), hole = abs(fract(room) - 0.5);
    float wall = 1.0 - roof, window = smoothstep(0.19 + px * 0.2, 0.17, hole.x) * smoothstep(0.26 + px * 0.2, 0.24, hole.y) * wall, lit = step(0.70, hash2(floor(room) + floor(one * 90.0)));
    // A shutter half way down, a curtain, or a kitchen with everything on.
    float key = hash2(floor(room) + 31.0), blind = smoothstep(-0.24, -0.23 + px * 0.2, (fract(room.y) - 0.5) * -1.0 + 0.30 * key);
    glow = mix(vec3(0.95, 0.50, 0.19), vec3(0.95, 0.76, 0.50), step(0.72, key)) * mix((0.015 + 0.05 * one * one) * wall, window * lit * (0.35 + 0.9 * key) * mix(0.25, 1.0, blind), close);
    albedo *= 1.0 - 0.75 * window * close;
  } else if (kind == ${TREE}) {
    albedo = vec3(0.055, 0.066, 0.042) * (0.6 + 0.9 * noise(vP.xz * 3.0 + y));
    h = 0.4 * noise(uv * 2.6) * close;
    white = 0.8;
  } else {
    albedo = kind == ${IRON} ? vec3(0.030, 0.028, 0.026) : vec3(0.035);
    white = kind == ${LAMP} ? 0.0 : 0.6;
  }
  vec3 bumpy = raised(leaning, dx, dy, h);
  // Every lamp here stands at the foot of what it lights: what faces down takes more of it than what the point it was worked out for does, and what faces up, less.
  float turned = dot(bumpy - N, normalize(vec3(0.0, -1.0, 0.0) + N * 0.35));
  light *= lampsOn() * clamp(1.0 + 1.5 * turned, 0.35, 1.7) * mix(1.0, open / max(vLit.w, 0.05), kind == ${ROCK} ? 0.8 : 0.0);
  // On rammed earth, by what is as large as a hand: what would lie in each joint and behind each pebble is thinner than a pixel, and would blink.
  if (kind != ${ROCK}) bed = smoothstep(0.48, 0.76, (kind == ${EARTH} ? leaning.y : bumpy.y) + 0.62 * rough) * white;
  float snow = bed * uSnow * 0.94;
  if (snow > 0.01 && kind != ${LAMP}) {
    // It lies smooth over what it covers, and what sticks out of it is bare.
    float lump = fbm(vP.xz * 0.9) - 0.5, grain = noise(vP.xz * 9.0) - 0.5;
    snow = smoothstep(0.30, 0.62, snow + 0.5 * lump * broad - 0.35 * max(h, 0.0) * close);
    vec3 soft = normalize(N + vec3(lump * 0.5, 0.0, -lump * 0.4) + vec3(grain, 0.0, -grain) * 0.18 * close);
    bumpy = normalize(mix(bumpy, soft, snow));
    albedo = mix(albedo, vec3(0.75, 0.80, 0.88) * (1.0 + 0.42 * lump * broad + 0.10 * grain * close), snow);
    // Trodden and tilled at the foot of the hill, until it is as the orchards are.
    if (kind == ${ROCK}) albedo *= mix(0.42 + 0.35 * fbm(vP.xz * 0.05), 1.0, smoothstep(0.5, 17.0, y));
    glow *= 1.0 - snow;
  }
  float sky = kind == ${ROCK} ? mix(0.25, 1.0, open) : kind == ${HOUSE} ? 0.62 + 0.38 * N.y : kind == ${CONCRETE} ? open : 1.0;
  vec3 color = kind == ${LAMP} ? vLit.rgb * 1.1 * max(lampsOn(), 0.15) : albedo * (light + nightOn(bumpy) * sky) + glow * mix(0.25, 1.0, lampsOn());
  // The breath of the plain, thicker by the ground, and among the houses their smoke.
  float low = exp(-max(y, 0.0) * 0.085), haze = 1.0 - exp(-far * (0.00018 + 0.00075 * low));
  color = mix(color, uFogFar * 1.05 + vec3(0.030, 0.018, 0.009) * low * lampsOn(), haze * (kind == ${LAMP} ? 0.4 : 1.0));
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

// --- The orchards round it --------------------------------------------------------------------
/** Metres from him to where the plain of the horizon takes over, and across the picture that says how much light there is on the ground. */
export const ORCHARDS = 2300, POOLS = 2400
export const ORCHARD_VERTEX = /* glsl */ `
varying vec2 vAt;
varying vec3 vWay;
void main() {
  vAt = position.xz;
  vWay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
export const ORCHARD_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uPools;
varying vec2 vAt;
varying vec3 vWay;
${LAMPS_ON}
/**
 * The plots: strips along the ditches, each as long as whoever watered it could manage, and every few of them another ditch that they turn to.
 * Where in it one is, how far from its edge, which one it is and how far from the lane.
 */
vec4 plot(vec2 p, out float lane) {
  vec2 q = p + 34.0 * (vec2(noise(p * 0.0052), noise(p * 0.0052 + 40.0)) - 0.5);
  float across = 178.0, row = floor(q.y / across), wide = 150.0 + 130.0 * hash1(row * 1.7 + 4.0), x = q.x + 230.0 * hash1(row + 0.5), col = floor(x / wide), own = hash2(vec2(col, row) + 0.5);
  vec2 in_ = vec2(x - (col + 0.5) * wide, q.y - (row + 0.5) * across);
  lane = min(wide * 0.5 - abs(in_.x), across * 0.5 - abs(in_.y));
  float turn = 0.5 * (own - 0.5) + (hash1(own * 77.0) > 0.5 ? 1.5708 : 0.0);
  vec2 r = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * in_;
  float broad = 13.0 + 30.0 * hash1(own * 31.0), strip = floor(r.y / broad), reach = 44.0 + 80.0 * hash1(strip * 3.1 + own * 9.0), part = floor((r.x + 40.0 * hash1(strip + own * 5.0)) / reach);
  vec2 at = vec2(r.x + 40.0 * hash1(strip + own * 5.0) - part * reach, r.y - strip * broad);
  return vec4(at, min(min(at.x, reach - at.x), min(at.y, broad - at.y)), hash2(vec2(strip * 1.3 + own * 60.0, part + own * 17.0)));
}
/** An orange tree or none, seen from over it: how much of a point it covers. */
float crowns(vec2 at, float lot) {
  float apart = 4.4 + 1.8 * fract(lot * 7.0);
  vec2 k = floor(at / apart), c = at - (k + 0.5) * apart - 0.9 * (vec2(hash2(k + lot * 90.0), hash2(k + 7.0)) - 0.5);
  float r = (1.35 + 0.8 * hash2(k + 3.0)) * (0.8 + 0.35 * fract(lot * 13.0)) + 0.6 * (noise(at * 1.3) - 0.5);
  return smoothstep(r, r * 0.70, length(c)) * step(0.09, hash2(k + 11.0 + lot));
}
void main() {
  float far = length(vWay), r = length(vAt), px = max(length(dFdx(vAt)), length(dFdy(vAt))), close = 1.0 - smoothstep(0.7, 2.6, px), lane;
  vec4 here = plot(vAt, lane);
  float lot = here.w, edge = here.z, fallow = step(0.66, lot);
  vec2 cloud = texture(uSurface, vec3(vAt / 310.0, 16.0)).rg, clod = texture(uSurface, vec3(vAt.yx / 47.0, 16.0)).rg;
  // A lane between its hedges now and then, a ditch along the others, with its reeds; both as faint as they are thin.
  float path = smoothstep(2.4 + px * 0.5, 1.5, lane) * min(1.0, 3.4 / px), ditch = smoothstep(1.1 + px * 0.5, 0.4, edge) * min(1.0, 1.1 / px);
  vec3 bare = mix(vec3(0.044, 0.040, 0.034) * (0.7 + 0.6 * clod.r), vec3(0.38, 0.41, 0.47) * (0.80 + 0.34 * lot), uSnow * mix(0.62, 1.0, smoothstep(0.10, 0.75, cloud.r * 0.55 + clod.r * 0.45)));
  // Furrows show through the snow.
  float furrow = abs(fract((lot > 0.84 ? here.x : here.y) / 1.35) - 0.5) * 2.0;
  bare *= 1.0 - 0.34 * mix(0.5, furrow, 1.0 - smoothstep(0.3, 0.8, px));
  // The crowns stand over the ground, so one sees them where they are not: as far off as they are tall, by where one looks from.
  vec2 lean = vWay.xz / max(-vWay.y, 1.0);
  float grove = (1.0 - fallow) * (1.0 - path), top = 0.0, foot = 0.0, inner = smoothstep(1.6, 2.6, edge), other;
  if (grove > 0.0 && close > 0.0) {
    vec4 up = plot(vAt - lean * 2.3, other), half_ = plot(vAt - lean * 1.1, other);
    top = up.w == lot ? crowns(up.xy, lot) * inner : 0.0;
    foot = max(crowns(here.xy, lot) * inner, half_.w == lot ? crowns(half_.xy, lot) * inner * 0.8 : 0.0);
  }
  // From far off one sees their sides, dark, and little of the snow on them: the closer to the ground one looks along, the more.
  float flat_ = clamp(-vWay.y / far, 0.0, 1.0), mean = mix(0.86, 0.46, smoothstep(0.1, 0.8, flat_)) * mix(0.72, 1.0, fract(lot * 5.0)) * inner;
  vec3 leaf = mix(vec3(0.030, 0.038, 0.026), vec3(0.19, 0.22, 0.26), uSnow * mix(0.22, 0.72, smoothstep(0.05, 0.8, flat_)) * (0.45 + 0.9 * noise(vAt * 1.9) * close + 0.45 * (1.0 - close)));
  leaf *= 0.72 + 0.56 * clod.r;
  vec3 albedo = mix(bare * (1.0 - 0.55 * foot * close * grove), leaf, mix(mean, top, close) * grove);
  albedo = mix(albedo, mix(vec3(0.075, 0.066, 0.055), vec3(0.20, 0.205, 0.225), uSnow * 0.7), path * 0.8);
  albedo = mix(albedo, vec3(0.040, 0.046, 0.040), ditch * (1.0 - path) * 0.62);
  vec2 at = vAt / ${POOLS.toFixed(1)} + 0.5;
  float pool = texture2D(uPools, at).r * step(max(abs(at.x - 0.5), abs(at.y - 0.5)), 0.498);
  float on = lampsOn();
  vec3 light = uSkyLight * vec3(1.55, 1.43, 1.30) + vec3(1.0, 0.50, 0.17) * pool * pool * 1.7 * on;
  vec3 color = albedo * light;
  float haze = 1.0 - exp(-far * 0.00042);
  color = mix(color, uFogFar + vec3(0.025, 0.015, 0.008) * on * exp(-far * 0.00016), haze);
  gl_FragColor = vec4(color, smoothstep(${ORCHARDS.toFixed(1)}, ${(ORCHARDS * 0.5).toFixed(1)}, r));
${OUTPUT}
}
`

// --- Railings, cables and the arms of his floodlights ------------------------------------------
/** What is thinner than a point of the picture is drawn a point wide, and only as much there as it is. */
export const WIRE_VERTEX = /* glsl */ `
attribute vec4 aThick; // which way it is thick there, and half of how much
uniform float uHeight;
varying float vThere;
varying vec3 vN;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float pixel = -mv.z * 2.0 / (uHeight * projectionMatrix[1][1]), half_ = max(aThick.w, pixel * 0.62);
  vThere = min(1.0, aThick.w / half_);
  vN = normalMatrix * aThick.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aThick.xyz * half_, 1.0);
}
`
export const WIRE_FRAGMENT = /* glsl */ `
uniform vec3 uSkyLight;
varying float vThere;
varying vec3 vN;
${LAMPS_ON}
void main() {
  // The floodlights are right under it.
  vec3 color = vec3(0.050, 0.046, 0.042) * (uSkyLight * 2.4 + vec3(1.5, 1.25, 0.9) * lampsOn() * (0.55 + 0.45 * normalize(vN).z));
  gl_FragColor = vec4(color, vThere);
${OUTPUT}
}
`
