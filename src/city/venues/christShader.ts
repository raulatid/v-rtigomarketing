/**
 * The skin of the Christ: plaster over concrete, poured a yard at a time in 1951 and whitewashed since. What the hand of the sculptor left is in two
 * pictures that come made: which way each point really looks, past what its few thousand faces say, and how much of his floodlights and how much of the
 * sky get there. What the weather has done to it since is worked out here: joints with the rust of the iron behind them, streaks under every edge,
 * lichen on all that looks up, pores, chips; and tonight's snow, where it can lie.
 */
import { COMMON, OUTPUT } from '../glsl'
import { FAR_LAMPS, HIS_LAMPS } from './christGround'
import { GROUND_LIGHT } from './christGroundShader'
import { HEIGHTS } from './christPlan'
import { WEATHERED } from './weathered'

/** A normal is told by how far it leans from the one of its face, across two directions that only the latter decides. They run wild where it looks this way, and hardly anything of him does. */
export const POLE = [-0.55, 0.6, 0.58] as const
/** The brightest his lamps get, for a picture that tells their square root. */
export const BRIGHT = 4

export const FIGURE_VERTEX = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec3 vWay;
varying vec3 vOut;
void main() {
  vP = position;
  vN = normal;
  vUv = uv;
  vec4 p = modelMatrix * vec4(position, 1.0);
  vWay = p.xyz - cameraPosition;
  vOut = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
/** All of his lamps, from his feet, and how strong each is. */
const LAMPS = [...HIS_LAMPS.map((at) => [...at, 1] as const), ...FAR_LAMPS].map(([x, y, z, much]) => `vec4(${x.toFixed(2)}, ${(y - HEIGHTS.feet).toFixed(2)}, ${z.toFixed(2)}, ${much.toFixed(1)})`)
export const FIGURE_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uForm;
uniform sampler2D uLuz;
uniform mat3 uTurn; // from his axes to the city's
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec3 vWay;
varying vec3 vOut;
${GROUND_LIGHT}
${WEATHERED}
const vec4 HIS[${LAMPS.length}] = vec4[](${LAMPS.join(', ')});
const vec3 PEARL = vec3(1.0, 0.885, 0.70);
/** The two pictures of each are side by side. */
vec2 pair(sampler2D map, vec2 at, float blur) { at.x *= 0.5; return vec2(texture2D(map, at, blur).r, texture2D(map, at + vec2(0.5, 0.0), blur).r); }
vec3 leant(vec3 N, vec2 t) {
  const vec3 P = normalize(vec3(${POLE.map((v) => v.toFixed(3)).join(', ')})), E = normalize(vec3(P.z, 0.0, -P.x)), F = cross(P, E);
  vec3 n = vec3(dot(N, E), dot(N, F), dot(N, P));
  float s = 1.0 / (1.0 + max(n.z, -0.9999)), c = -n.x * n.y * s;
  vec3 T = vec3(1.0 - n.x * n.x * s, c, -n.x), B = vec3(c, 1.0 - n.y * n.y * s, -n.y), r = T * t.x + B * t.y + n * sqrt(max(0.0, 1.0 - dot(t, t)));
  return normalize(E * r.x + F * r.y + P * r.z);
}
/** How his own lamps, that are close, fall on a surface that looks this way. */
float struck(vec3 p, vec3 N) {
  float sum = 0.0;
  for (int i = 0; i < ${LAMPS.length}; i++) { vec3 to = HIS[i].xyz - p; float d = dot(to, to); sum += max(dot(N, to) / sqrt(d) + 0.12, 0.0) * HIS[i].w / (d + 6.0); }
  return sum;
}
void main() {
  vec3 N0 = normalize(vN), dx = dFdx(vP), dy = dFdy(vP), w = sides(N0);
  float px = max(length(dx), length(dy)), close = 1.0 - smoothstep(0.012, 0.05, px);
  vec3 N = leant(N0, pair(uForm, vUv, -0.5) * 2.0 - 1.0), soft = leant(N0, pair(uForm, vUv, 2.0) * 2.0 - 1.0);
  vec2 luz = pair(uLuz, vUv, 0.0);
  float lamp = luz.x * luz.x * ${BRIGHT.toFixed(1)}, sky = luz.y;
  // What the weather has had with him for seventy years, by the yard and by the hand.
  vec3 old = years3(vP, w, 6.3), worn = years3(vP.zyx + 2.7, w.zyx, 1.35);
  float upright = 1.0 - abs(N0.y), runs = (old.b - 0.5) * 0.7 + (worn.b - 0.5) * 0.3;
  vec3 coat = photo3(vP, w, 0.62, PLASTER) * mix(vec3(1.0), photo3(vP + 3.0, w, 3.3, PLASTER), 0.7);

  // Poured a yard at a time: the joints go along him, or across his arms; none on his face nor on his hands.
  float arm = smoothstep(1.55, 1.95, abs(vP.x)) * smoothstep(8.0, 8.4, vP.y), run = mix(vP.y, abs(vP.x), arm), along = mix(vP.x + vP.z * 0.7, vP.y + vP.z, arm);
  float whole = max(smoothstep(9.55, 9.75, vP.y) * smoothstep(1.35, 1.05, abs(vP.x)), smoothstep(3.75, 3.9, abs(vP.x)));
  float row = run / 1.04 + 0.35 + 0.03 * old.r, line = floor(row), joint = abs(fract(row) - 0.5) * 2.0;
  float open = smoothstep(0.35, 0.75, noise(vec2(along * 1.1, line * 3.7))) * (1.0 - whole) * (0.45 + 0.55 * worn.r), gap = smoothstep(1.0 - 0.009 - px * 1.6, 1.0 - 0.002, joint) * open * min(1.0, 0.012 / px);

  vec3 albedo = vec3(0.79, 0.745, 0.65) * mix(0.90, 1.05, smoothstep(0.1, 0.9, old.r)) * mix(vec3(1.0), coat, 0.85) * (0.97 + 0.06 * worn.r);
  // Dirt stays where nothing washes it, and runs down from there.
  albedo *= mix(vec3(0.46, 0.39, 0.30), vec3(1.0), smoothstep(0.0, 0.60, sky + 0.20 * (worn.r - 0.5) + 0.10 * (old.r - 0.5)));
  albedo *= 1.0 + vec3(1.05, 1.2, 1.4) * min(runs, 0.06) * upright;
  // Ochre: the iron inside him, that comes out in the folds and runs from some of the joints.
  float deep = smoothstep(0.70, 0.25, sky) * smoothstep(0.30, 0.80, old.r * 0.6 + worn.r * 0.4), weep = exp(-(1.0 - fract(row)) * 3.0) * smoothstep(0.04, -0.12, runs) * smoothstep(0.45, 0.8, noise(vec2(along * 0.8, line * 5.1 + 2.0))) * upright * (1.0 - arm) * (1.0 - whole);
  albedo = mix(albedo, vec3(0.60, 0.335, 0.115) * coat, min(0.75, 0.52 * deep + 0.45 * weep + 0.35 * gap));
  albedo *= 1.0 - 0.55 * gap;
  // Lichen, grey and almost black, on his arms, his shoulders and his hair.
  float moss = smoothstep(0.15, 0.80, N0.y) * smoothstep(0.52, 0.80, worn.r * 0.45 + old.r * 0.55);
  albedo = mix(albedo, vec3(0.33, 0.315, 0.275) * coat, 0.5 * moss);
  // Where the coat has come off in crumbs.
  float gone = smoothstep(0.945, 0.965, worn.r) * close;
  albedo = mix(albedo, vec3(0.50, 0.455, 0.375) * coat, 0.6 * gone);
  vec3 fine = leant3(leant3(N, vP, w, 0.62, PLASTER + RELIEF, 0.55), vP + 3.0, w, 3.3, PLASTER + RELIEF, 0.35);
  fine = raised(fine, dx, dy, -(0.0022 * gone + 0.005 * gap) * close);

  // What was worked out for each point is a little blurred: what is sharper than that takes its share of it by how it looks at each lamp.
  float share = (struck(vP, fine) + 0.012) / (struck(vP, soft) + 0.012), snow = 0.0;
  // In the shade of the largest what there is comes from the others and from what is lit under him, and it has its own way of telling a wrinkle.
  vec3 weak = normalize(vec3(-0.50, -0.52, 0.65 * soft.z / (abs(soft.z) + 0.25)));
  share = mix(share, pow((0.62 + 0.38 * dot(fine, weak)) / (0.62 + 0.38 * dot(soft, weak)), 1.8), smoothstep(0.75, 0.22, lamp));
  float light = lamp * clamp(share, 0.30, 2.2);
  if (uSnow > 0.0) {
    float lie = N.y * 0.55 + N0.y * 0.45 + 0.20 * (worn.r - 0.5) + 0.12 * (old.r - 0.5);
    float bed = smoothstep(0.50, 0.66, lie) * smoothstep(0.30, 0.62, sky + 0.10 * (old.r - 0.5));
    snow = bed * uSnow;
    // It lies over what it covers as a sheet that has its own thickness at the edge.
    vec3 heaped = leant3(normalize(mix(soft, N0, 0.6)), vP, w, 0.8, FROST + RELIEF, 0.5);
    heaped = raised(heaped, dx, dy, 0.022 * smoothstep(0.0, 0.7, bed) * close);
    fine = normalize(mix(fine, heaped, smoothstep(0.1, 0.6, snow)));
    albedo = mix(albedo, vec3(0.82, 0.86, 0.93) * photo3(vP, w, 0.8, FROST), smoothstep(0.12, 0.60, snow));
    // It takes light from its other side too.
    light = mix(light, lamp * 0.80 + 0.04, smoothstep(0.1, 0.7, snow));
  }
  vec3 out_ = uTurn * fine;
  vec3 color = albedo * (PEARL * light * lampsOn() + nightOn(out_) * (0.25 + 0.75 * sky));
  // A breath of what the falling snow scatters between him and whoever looks.
  float far = length(vWay);
  color = mix(color, uFogFar * 1.2 + vec3(0.10, 0.085, 0.06) * lampsOn(), 1.0 - exp(-far * 0.0011));
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/** The rays round his head: sheets of iron with a coat of black, that takes a long gleam from his lamps along each fold. */
export const IRON_VERTEX = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec3 vWay;
void main() {
  vP = position;
  vN = normal;
  vWay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
export const IRON_FRAGMENT = /* glsl */ `
${COMMON}
uniform mat3 uTurn;
varying vec3 vP;
varying vec3 vN;
varying vec3 vWay;
${GROUND_LIGHT}
const vec4 HIS[${LAMPS.length}] = vec4[](${LAMPS.join(', ')});
void main() {
  vec3 N = normalize(vN), to_ = normalize(transpose(uTurn) * vWay);
  if (dot(N, to_) > 0.0) N = -N;
  float px = max(length(dFdx(vP)), length(dFdy(vP))), close = 1.0 - smoothstep(0.01, 0.05, px), peel = smoothstep(0.66, 0.95, texture(uSurface, vec3(vP.xy * 0.9 + vP.z, 16.0)).r), grain = noise(vP.xy * 23.0);
  N = raised(N, dFdx(vP), dFdy(vP), 0.003 * noise(vP.xy * 7.0) * close);
  vec3 albedo = mix(vec3(0.088, 0.085, 0.084) * (0.85 + 0.3 * grain), vec3(0.120, 0.074, 0.046) * (0.6 + 0.8 * grain), peel * 0.45), light = vec3(0.0);
  float shine = 0.0;
  for (int i = 0; i < ${LAMPS.length}; i++) {
    vec3 to = HIS[i].xyz - vP; float d = dot(to, to); to /= sqrt(d);
    light += vec3(1.0, 0.885, 0.70) * max(dot(N, to), 0.0) * HIS[i].w * 3.6 / (d + 6.0);
    // Brushed on, not sprayed: most of the gleam is wide, and only the middle of it bright.
    float turned = max(dot(N, normalize(to - to_)), 0.0);
    shine += (0.60 * pow(turned, 6.0) + 0.55 * pow(turned, 46.0)) * HIS[i].w * 3.0 / (d + 6.0);
  }
  light *= lampsOn();
  shine *= lampsOn();
  vec3 color = albedo * (light + nightOn(uTurn * N)) + vec3(1.0, 0.885, 0.70) * shine * 0.105 * (1.0 - 0.6 * peel) * (0.8 + 0.4 * grain) + uSkyLight * 0.07 * pow(1.0 + dot(N, to_), 2.0);
  // The edges that look up keep a thread of snow.
  float lie = smoothstep(0.62, 0.86, N.y + 0.2 * (grain - 0.5)) * uSnow;
  color = mix(color, vec3(0.80, 0.85, 0.93) * (light * 0.4 + nightOn(vec3(0.0, 1.0, 0.0))), lie);
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`
