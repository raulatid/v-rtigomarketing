/**
 * The trees of `trees.ts`, of radius and height one, stretched by twelve numbers each. CROWN draws the tree itself, bark,
 * leaves, fruit and bulbs, with fewer leaves from further off, and BAKE the same onto the sheet its pictures are cut from. FAR
 * draws those pictures, a card per tree, and POLE the trunk under a palm's. What has holes is slow to draw, because what is
 * behind has to be painted too: SOLID is the rest of each, bark, hearts and the middle of the pictures, and goes first. All share how much of a crown is left at a distance, so that none is seen
 * to take over from another.
 */
import { COMMON, OUTPUT } from './glsl'
import { KEPT } from './crownsGrow'

/** Pictures of each kind: this many all round, by this many heights, from the street to nearly over it. */
export const ROUND = 8, STOREYS = 4
export const KINDS = 8
/** Pixels down a picture where it takes the place of the tree. */
export const TURNS = 150
/** And this many times smaller than that, it is all middle: nothing of it has holes. */
export const WHOLE = 5.4

const f = (n: number): string => n.toFixed(4)
const DISTANCE = /* glsl */ `
uniform float uZoom; // pixels a metre takes a metre away from the eye
uniform float uMid; // 1 with fewer leaves
uniform float uAlone; // 1 while there is nothing but pictures, close by as well
uniform float uCard[${KINDS}]; // metres across a card of leaves, per metre of radius
/** What a crown keeps of its leaves from here: no card takes much less than fifty pixels, and what is left grows to cover for the rest. */
float keeps(float far, float card) { float s = card * uZoom / (far * 46.0); return clamp(s * s, 0.13, 1.0); }
/** Over one, only its picture is left. */
float gone(float far, float radius, float height) { return far * ${f(TURNS)} / (uZoom * max(height, 2.0 * radius)); }
const vec3 WHITE = vec3(0.80, 0.85, 0.94);
/** Snow on leaves: on the heads of the boughs that look up, in rags, and on the leaves that stand out. */
float laid(vec3 p, float up, float tone) {
  float n = texture2D(uNoise, (p.xz * 1.15 + p.y * 0.8 + sin(p.zy * 1.3) * 0.7) / 32.0).r;
  return smoothstep(0.0, 0.26, up * 0.92 + 1.7 * (n - 0.5) + 1.5 * (tone - 0.36) - 0.93) * uSnow;
}
`
const LAMPS = /* glsl */ `
/** The street lights a crown from below, and its own lamp the side that looks at it. */
vec3 lamped(vec3 street, vec3 p, vec3 N, vec3 to, float lamp) {
  float far = dot(to, to), facing = 0.5 + 0.5 * dot(N, to) / sqrt(far + 0.01);
  vec3 l = street * (exp(-max(p.y - 4.5, 0.0) * 0.085) * (0.90 - 0.50 * N.y) + lamp * facing * facing * 26.0 / (9.0 + far));
  // What the whole city gives off, wherever no lamp comes.
  return l + vec3(0.125, 0.088, 0.058) * exp(-p.y * 0.045) * (0.85 - 0.45 * N.y);
}
/** Dusk from above, and a little of it back from the ground. */
vec3 dusk(vec3 N) { return uSkyLight * (0.62 + 0.44 * N.y); }
`

export const CROWN_VERTEX = /* glsl */ `
${COMMON}
${DISTANCE}
${LAMPS}
attribute vec2 aCell; // corner of the sheet; metres round and along, on bark
attribute vec4 aPart; // what it is and eight times its sheet, how open to the sky, how much it sways, metres across if it faces the eye
attribute vec4 aCard; // from the middle of its card, and its rank: under nought it is always there
#ifdef BAKE
uniform vec4 uBox; // half as wide as it is, its foot and its top, 1 if only the crown
uniform vec3 uSize; // radius, height, kind
flat varying vec3 vFrom;
varying vec2 vTile;
#else
attribute vec4 aPlace; // x, z, turn, chance
attribute vec4 aSize;  // radius, height, kind, garland + paved * 2
attribute vec4 aLamp;  // the nearest lamp from the foot of the tree, and how much of one it is
#endif
uniform float uHeight;
varying vec2 vUv;
varying vec3 vP;
varying vec3 vN;
varying vec3 vLamp; // lamplight that gets here
varying vec2 vOpen; // how little of the crown is over it; sky between the houses, or the brightness of a bulb
flat varying vec4 vPart; // what it is, kind, chance, garland
flat varying vec2 vSheet; // which, and how much of the tree is left
varying vec4 vAir; // what the air adds, and what it lets through
void main() {
  float type = mod(aPart.x, 8.0), sway = aPart.z;
#ifdef BAKE
  vec4 aPlace = vec4(0.0, 0.0, 0.0, 0.5), aSize = vec4(uSize, 0.0);
  if (type > 3.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
#else
  // Out of the picture: not worth another step.
  vec4 middle = projectionMatrix * viewMatrix * vec4(aPlace.x, aSize.y * 0.6, aPlace.y, 1.0);
  float span = (aSize.x + aSize.y) * 1.7;
  if (middle.w < -span || abs(middle.x) > middle.w + span * projectionMatrix[0][0] || abs(middle.y) > middle.w + span * projectionMatrix[1][1]) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    return;
  }
#endif
  float kind = aSize.z, chance = aPlace.w;
  bool garland = mod(aSize.w, 2.0) > 0.5 && uSnow > 0.5;
  vec3 p = position, stretch = aSize.xyx, N = normal;
  float foot = 0.0;
  // A palm's crown is measured in radii from the top of its trunk.
  if (sway > 1.5) { stretch.y = aSize.x; foot = aSize.y; sway -= 2.0; }
#ifdef BAKE
  float keep = 0.7;
  vSheet = vec2(floor(aPart.x / 8.0), 1.0);
#else
  float off = distance(cameraPosition, vec3(aPlace.x, aSize.y * 0.6, aPlace.y)), keep = keeps(off, uCard[int(kind)] * aSize.x);
  float left = gone(off, aSize.x, aSize.y);
  #ifdef POLE
  vSheet = vec2(0.0, max(uAlone, smoothstep(0.86, 0.93, left)));
  #else
  vSheet = vec2(floor(aPart.x / 8.0), 1.0 - smoothstep(0.94, 1.0, left));
  #endif
  #ifdef SOLID
  bool mine = vSheet.y == 1.0;
  #elif defined(POLE)
  bool mine = vSheet.y > 0.0;
  #else
  bool mine = vSheet.y > 0.0 && (vSheet.y < 1.0 || type < 0.5 || (type > 2.5 && type < 4.5));
  #endif
  if (!mine) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  keep = min(keep, mix(1.0, ${f(KEPT)}, uMid));
#endif
  // The leaves over what is kept fold up, and the rest widen to cover for them.
  if (aCard.w >= 0.0) p += aCard.xyz * (smoothstep(0.0, 0.12 * keep, keep - aCard.w * 0.999) * (kind == 1.0 ? inversesqrt(keep) * 0.8 + 0.2 : inversesqrt(keep) * 0.92 + 0.08) - 1.0);
  // No two crowns alike: each leans and bulges its own way.
  if (kind != 1.0) p.xz *= 1.0 + 0.13 * min(sway, 1.0) * sin(p.y * 7.0 + chance * 60.0);
  p *= stretch;
  p.y += foot;
  float c = cos(aPlace.z), s = sin(aPlace.z);
  vec3 w = vec3(p.x * c + p.z * s + aPlace.x, p.y, p.z * c - p.x * s + aPlace.y);
  N /= stretch;
  N = normalize(vec3(N.x * c + N.z * s, N.y, N.z * c - N.x * s));
  vOpen = vec2(aPart.y, 1.0);
  vUv = aCell;
  vPart = vec4(type, kind, chance, garland ? 1.0 : 0.0);
#ifdef BAKE
  int frame = gl_InstanceID;
  float az = float(frame % ${ROUND}) * ${f((Math.PI * 2) / ROUND)}, el = float(frame / ${ROUND}) * ${f((26 * Math.PI) / 180)};
  vec3 look = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)), right = vec3(cos(az), 0.0, -sin(az)), up = cross(look, right);
  vec3 q = w - vec3(0.0, (uBox.y + uBox.z) * 0.5 + uBox.w * uSize.y, 0.0);
  if (type > 2.5) w += aPart.w * (aCell.x * right + aCell.y * up), q += aPart.w * (aCell.x * right + aCell.y * up);
  vTile = vec2(dot(q, right) / uBox.x, dot(q, up) / ((uBox.z - uBox.y) * 0.5 * cos(el) + uBox.x * sin(el)));
  vFrom = -look;
  vP = w;
  vN = N;
  vLamp = vec3(0.0);
  vAir = vec4(0.0);
  gl_Position = vec4((vec2(frame % ${ROUND}, frame / ${ROUND}) + vTile * 0.5 + 0.5) / vec2(${f(ROUND)}, ${f(STOREYS)}) * 2.0 - 1.0, -dot(q, look) / 40.0, 1.0);
#else
  w.x += sway * (sin(uTime * 0.9 + w.z * 0.35 + chance * 20.0) * 0.007 * p.y + sin(uTime * 2.7 + dot(w, vec3(1.9, 1.3, 1.6))) * 0.012);
  vec4 m = streetLight(aPlace.xy);
  vOpen.y = mix(m.a, 1.0, min(1.0, w.y / 14.0));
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
  vec3 to = vec3(aPlace.x, 0.0, aPlace.y) + aLamp.xyz - w;
  vLamp = lamped(mix(m.rgb, streetLight(w.xz).rgb, 0.6), w, N, to, aLamp.w);
  // And through the leaves, to whoever has the lamp behind them.
  if (type < 0.5) { float far = dot(to, to); vLamp += aLamp.w * vec3(1.0, 0.86, 0.6) * aPart.y * 14.0 / (9.0 + far) * pow(max(dot(normalize(w - cameraPosition), to) / sqrt(far + 0.01), 0.0), 4.0); }
  if (garland) vLamp += vec3(0.24, 0.15, 0.07) * (type > 0.5 && type < 1.5 ? 0.35 : 0.6);
  vP = w;
  vN = N;
  vec3 fog = air(vec3(0.0), w);
  vAir = vec4(fog, air(vec3(1.0), w).x - fog.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
#endif
}
`

const BARK = /* glsl */ `
vec3 bark(float kind, vec2 at) {
  if (kind < 0.5) return vec3(0.115, 0.093, 0.072) * (0.45 + 0.7 * noise(vec2(at.x * 26.0, at.y * 5.0)) + 0.5 * noise(at * vec2(7.0, 2.1) + 3.0));
  if (kind < 1.5) {
    if (uMid > 0.5) return vec3(0.15, 0.11, 0.075);
    // The stubs of cut leaves, in crossed spirals.
    vec2 q = vec2(at.x / 0.184, at.y / 0.15);
    q = vec2(q.x + q.y, q.x - q.y) * 0.5;
    vec2 f = abs(fract(q) - 0.5);
    float edge = smoothstep(0.5, 0.36, max(f.x, f.y)), lip = fract(q.x) - fract(q.y);
    return vec3(0.21, 0.155, 0.105) * mix(0.28, 0.75 + 0.45 * lip + 0.35 * noise(at * 30.0), edge);
  }
  if (kind < 2.5) return vec3(0.12, 0.085, 0.065);
  if (kind < 3.5) {
    // Bark that falls in plates: cream where it is new, olive and grey where it is not.
    float n = noise(at * vec2(4.6, 3.1)) , o = noise(at * vec2(9.0, 6.0) + 7.0);
    vec3 c = mix(vec3(0.36, 0.34, 0.265), vec3(0.265, 0.26, 0.185), smoothstep(0.40, 0.52, n));
    return mix(c, vec3(0.175, 0.16, 0.13), smoothstep(0.55, 0.64, o) * 0.8) * (0.85 + 0.3 * noise(at * 34.0));
  }
  // A jacaranda's, pale and finely split; a pine's, red plates with black between them.
  if (kind > 6.5) return mix(vec3(0.055, 0.040, 0.032), vec3(0.24, 0.135, 0.085) * (0.7 + 0.6 * noise(at * 9.0)), smoothstep(0.34, 0.5, noise(vec2(at.x * 11.0, at.y * 3.4) + 1.5 * noise(at * 2.0))));
  if (kind > 5.5) return vec3(0.19, 0.165, 0.135) * (0.55 + 0.75 * noise(vec2(at.x * 19.0, at.y * 2.6)));
  if (uMid > 0.5) return vec3(0.17, 0.15, 0.125) * (0.7 + 0.6 * noise(vec2(at.x * 5.0, at.y * 1.3)));
  // A fig's: grey skin as an elephant's, wrinkled across, with folds down it, warts, pale lichen and green on the damp side.
  float fold = noise(vec2(at.x * 4.2 + 0.7 * noise(at * 1.9), at.y * 0.55)), wrinkle = noise(vec2(at.x * 5.0, at.y * 19.0 + 3.0 * noise(at * 4.0)));
  float wart = smoothstep(0.80, 0.92, noise(at * vec2(21.0, 27.0))), lichen = smoothstep(0.60, 0.70, fbm(at * 1.7 + 9.0));
  vec3 c = vec3(0.185, 0.162, 0.135) * (0.38 + 0.85 * smoothstep(0.20, 0.62, fold)) * (0.78 + 0.44 * wrinkle) * (0.86 + 0.28 * sharp(at * 70.0)) * (1.0 + 0.5 * wart);
  c = mix(c, vec3(0.30, 0.31, 0.27) * (0.7 + 0.5 * wrinkle), 0.55 * lichen);
  return mix(c, vec3(0.075, 0.095, 0.045), 0.55 * smoothstep(0.52, 0.72, fbm(at * vec2(0.9, 0.35) + 3.0)) * smoothstep(3.0, 0.3, at.y));
}
`

export const CROWN_FRAGMENT = /* glsl */ `
${COMMON}
${DISTANCE}
${LAMPS}
uniform sampler2DArray uBoughs;
varying vec2 vUv;
varying vec3 vP;
varying vec3 vN;
varying vec3 vLamp;
varying vec2 vOpen;
flat varying vec4 vPart;
flat varying vec2 vSheet;
varying vec4 vAir;
#ifdef BAKE
flat varying vec3 vFrom;
varying vec2 vTile;
#endif
${BARK}
void main() {
  vec3 N = normalize(vN), albedo, burn = vec3(0.0);
  float type = vPart.x, alpha = 1.0, snow = 0.0, shine = 0.0;
#ifdef BAKE
  if (max(abs(vTile.x), abs(vTile.y)) > 1.0) discard;
  vec3 V = vFrom;
#else
  vec3 V = normalize(vP - cameraPosition);
#endif
  #ifndef SOLID
  if (type < 0.5) {
    vec4 leaf = texture(uBoughs, vec3(vUv, vSheet.x));
    // Far away the mean of holes and leaves is all holes: thicken it as it shrinks.
    vec2 texels = fwidth(vUv) * float(textureSize(uBoughs, 0).x);
    float a = leaf.a * (1.0 + 0.24 * max(0.0, log2(max(texels.x, texels.y))));
    // A card seen by its edge is a line in the air: better not seen.
    if (vPart.y != 1.0) a *= smoothstep(0.10, 0.46, abs(dot(normalize(cross(dFdx(vP), dFdy(vP))), V)));
    alpha = clamp((a - 0.42) / max(fwidth(a), 0.05) + 0.5, 0.0, 1.0) * vSheet.y;
    if (alpha < 0.04) discard;
    float tone = leaf.g;
    albedo = leaf.rgb * leaf.rgb * (1.1 + 0.6 * vPart.z);
    snow = laid(vP, N.y, tone * (0.6 + 0.4 * vOpen.x)) * smoothstep(0.42, 0.75, vOpen.x) * (vPart.y == 1.0 ? 0.35 : vPart.y == 3.0 ? 0.6 : 0.9);
    // Leaves of wax: at a low angle they give the street back.
    shine = smoothstep(0.26, 0.58, tone) * (vPart.y == 1.0 ? 0.02 : 0.05) * (1.0 - snow);
  } else
  #endif
  if (type < 1.5) {
    albedo = bark(vPart.y, vUv);
    snow = smoothstep(0.0, 0.16, N.y - 0.98 + 0.24 * vOpen.x + 0.9 * (fbm(vP.xz * 2.1 + vP.y) - 0.5) + 0.3 * (sharp(vP.xz * 24.0) - 0.5)) * uSnow * 0.9 * vOpen.x;
    alpha = vSheet.y;
  } else if (type < 2.5) {
    // Leaves behind the leaves, that nothing but the dark lets one see.
    vec3 side = abs(N);
    vec4 leaf = texture(uBoughs, vec3((side.y > max(side.x, side.z) ? vP.xz : side.x > side.z ? vP.zy : vP.xy) * 0.45, vSheet.x));
    albedo = leaf.rgb * leaf.rgb * (0.35 + 0.95 * leaf.a);
    snow = laid(vP, N.y, 0.5 * leaf.g * leaf.a) * 0.8;
    alpha = vSheet.y;
  }
  #ifndef SOLID
  else if (type < 4.5) {
    float r = dot(vUv, vUv);
    if (r > 1.0) discard;
    if (type < 3.5) {
#ifdef BAKE
      vec3 ball = vec3(0.0, vUv.y, 0.0);
#else
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 ball = right * vUv.x + up * vUv.y + cross(right, up) * sqrt(1.0 - r);
      N = normalize(ball + N * 0.35);
#endif
      albedo = vec3(1.0, 0.36, 0.03) * (0.8 + 0.4 * ball.y);
      snow = smoothstep(0.75, 0.95, ball.y) * uSnow * 0.7;
      shine = 0.06;
      alpha = vSheet.y;
    } else {
      albedo = vec3(0.0);
      // A small bright glass, and round it a breath of its light.
      alpha = (r < 0.22 ? 1.0 : 0.62 * (1.0 - r)) * vSheet.y;
      if (alpha < 0.03) discard;
      burn = (r < 0.22 ? vec3(3.4, 2.1, 0.95) : vec3(2.2, 0.95, 0.25)) * vOpen.y;
    }
  }
  #endif
  else {
    albedo = vUv.x > 0.5 ? vec3(0.03) : vec3(0.07, 0.052, 0.038) * (0.5 + noise(vP.xz * 9.0));
    snow = (vUv.x > 0.5 ? 0.25 : smoothstep(0.35, 0.7, noise(vP.xz * 2.2)) * 0.8) * uSnow;
  }
  // The dark between the heads of a crown is what makes it round.
  float shade = type > 3.5 ? 1.0 : type > 1.5 && type < 2.5 ? 0.24 + 0.34 * max(N.y, 0.0) : type > 0.5 && type < 1.5 ? 0.42 + 0.58 * vOpen.x : 0.24 + 0.76 * vOpen.x * sqrt(vOpen.x);
  albedo = mix(albedo, WHITE, snow) * shade;
#ifdef BAKE
  if (alpha < 0.5) discard;
  gl_FragColor = vec4(sqrt(albedo), 1.0);
#else
  vec3 color = albedo * (vLamp + dusk(N) * vOpen.y + beam(vP) * 0.5) + burn + shine * shade * (vLamp * 1.6 + uSkyLight * vOpen.y) * (0.35 + pow(1.0 - abs(dot(V, N)), 3.0));
  gl_FragColor = vec4(color * vAir.a + vAir.rgb, alpha);
${OUTPUT}
#endif
}
`

/** From the great sheet to a picture of its own: four samples to one, and round the leaves their own colour, or the smaller pictures would go black at the edge. */
export const CUT_VERTEX = /* glsl */ `
varying vec2 vAt;
void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`
export const CUT_FRAGMENT = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uFrame;
varying vec2 vAt;
void main() {
  vec2 many = vec2(${f(ROUND)}, ${f(STOREYS)}), tile = vec2(mod(uFrame, many.x), floor(uFrame / many.x));
  vec4 c = textureLod(uAtlas, (tile + vAt) / many, 0.0), wide = textureLod(uAtlas, (tile + clamp(vAt, 0.1, 0.9)) / many, 4.0), all = textureLod(uAtlas, (tile + 0.5) / many, 7.0);
  vec3 round_ = wide.a > 0.03 ? wide.rgb / wide.a : all.rgb / max(all.a, 0.01);
  gl_FragColor = vec4(c.a > 0.1 ? c.rgb / c.a : round_, c.a);
}
`

export const FAR_VERTEX = /* glsl */ `
${COMMON}
${DISTANCE}
${LAMPS}
attribute vec4 aPlace;
attribute vec4 aSize;
attribute vec4 aLamp;
uniform vec4 uBox[${KINDS}]; // half as wide as the picture, its foot and its top in metres, 1 if it is only the crown
uniform vec2 uModel[${KINDS}]; // one over the radius and the height it was drawn with
uniform vec3 uCore[${KINDS}]; // the ball inside it that has no holes: half as wide, its middle, half as tall
varying vec2 vAt; // metres of the model, from the middle of the picture
varying vec3 vP;
varying vec4 vAir;
flat varying vec3 vHalf; // half the width, and half the height of the two storeys
flat varying vec4 vFrame; // the first picture of the lower storey, the next one round, how near that one is, how near the upper storey
flat varying vec4 vWho; // kind, chance, garland, how much of it there is yet
varying vec3 vLight;
void main() {
  int kind = int(aSize.z);
  vec4 box = uBox[kind];
  vec3 scale = box.w > 0.5 ? vec3(aSize.x * uModel[kind].x) : vec3(aSize.x * uModel[kind].x, aSize.y * uModel[kind].y, aSize.x * uModel[kind].x);
  vec3 at = vec3(aPlace.x, box.w * aSize.y + (box.y + box.z) * 0.5 * scale.y, aPlace.y), off = cameraPosition - at;
  float far = distance(cameraPosition, vec3(aPlace.x, aSize.y * 0.6, aPlace.y)), left = gone(far, aSize.x, aSize.y), there = max(uAlone, smoothstep(0.86, 0.93, left));
  // While it fades in, and where there are always gaps, it has no core. Further off the core grows until, at some thirty pixels, it is the whole tree:
  // what has no holes costs the card nothing, and at that size nobody finds them missing.
  vec3 core = there < 1.0 ? vec3(0.0) : uCore[kind];
  float whole = smoothstep(3.4, ${f(WHOLE)}, left);
  #ifdef SOLID
  if (core.x == 0.0) there = 0.0;
  #else
  if (core.x > 0.0 && whole == 1.0) there = 0.0;
  #endif
  core.xz *= 1.0 + whole * (0.10 + 0.24 * hash2(position.xy * 3.0 + aPlace.w * 17.0));
  vec4 middle = projectionMatrix * viewMatrix * vec4(at, 1.0);
  float span = (aSize.x + aSize.y) * 1.3;
  if (there <= 0.0 || middle.w < 0.0 || abs(middle.x) > middle.w + span * projectionMatrix[0][0] || abs(middle.y) > middle.w + span * projectionMatrix[1][1]) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    return;
  }
  float c = cos(aPlace.z), s = sin(aPlace.z);
  // The eye, as the model sees it.
  vec3 look = normalize(vec3(off.x * c - off.z * s, off.y, off.z * c + off.x * s) / scale), right = normalize(vec3(look.z, 0.0, -look.x)), up = cross(look, right);
  float el = clamp(asin(clamp(look.y, -1.0, 1.0)) / ${f((26 * Math.PI) / 180)}, 0.0, ${f(STOREYS - 1.001)}), az = mod(atan(look.x, look.z) / ${f((Math.PI * 2) / ROUND)} + ${f(ROUND)}, ${f(ROUND)});
  float half_ = (box.z - box.y) * 0.5, e0 = floor(el) * ${f((26 * Math.PI) / 180)}, e1 = e0 + ${f((26 * Math.PI) / 180)};
  vHalf = vec3(box.x, half_ * cos(e0) + box.x * sin(e0), half_ * cos(e1) + box.x * sin(e1));
  float first = float(kind) * ${f(ROUND * STOREYS)} + floor(el) * ${f(ROUND)};
  // Between two pictures it is one or the other nearly all the way.
  vFrame = vec4(first + floor(az), first + mod(floor(az) + 1.0, ${f(ROUND)}), smoothstep(0.34, 0.66, fract(az)), smoothstep(0.34, 0.66, fract(el)));
  float tall = mix(vHalf.y, vHalf.z, fract(el));
  vAt = position.xy * vec2(vHalf.x, tall);
  // The inner corners go round the core, as it is seen from here, or meet in the middle.
  if (position.z > 0.5) vAt = core.x == 0.0 ? vec2(0.0) : vec2(0.0, (core.y - (box.y + box.z) * 0.5) * cos(asin(look.y))) + normalize(position.xy) * vec2(core.x, length(vec2(core.z * cos(asin(look.y)), core.x * look.y)));
  vec2 turned = vAt / vec2(vHalf.x, tall);
  vec3 p = (right * vAt.x + up * vAt.y) * scale;
  #ifdef SOLID
  vAt *= 1.0 - 0.16 * whole; // its paint, always from where there are leaves
  #endif
  p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) + at;
  // It stands for a round thing: the light goes round it from corner to corner.
  vec3 N = normalize(right * turned.x * 0.85 + up * turned.y * 0.85 + look * (1.0 - 0.45 * dot(turned, turned) * 0.5));
  N = vec3(N.x * c + N.z * s, N.y, N.z * c - N.x * s);
  vec4 street = streetLight(aPlace.xy);
  vLight = lamped(street.rgb, p, N, vec3(aPlace.x, 0.0, aPlace.y) + aLamp.xyz - p, aLamp.w) + dusk(N) * mix(street.a, 1.0, min(1.0, at.y / 14.0));
  vWho = vec4(aSize.z, aPlace.w, mod(aSize.w, 2.0) > 0.5 ? uSnow : 0.0, there);
  vP = p;
  vec3 fog = air(vec3(0.0), p);
  vAir = vec4(fog, air(vec3(1.0), p).x - fog.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
export const FAR_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2DArray uPictures;
varying vec2 vAt;
varying vec3 vP;
varying vec4 vAir;
flat varying vec3 vHalf;
flat varying vec4 vFrame;
flat varying vec4 vWho;
varying vec3 vLight;
vec4 sum = vec4(0.0);
void add(float frame, vec2 at, float much, float lod) {
  if (much < 0.004) return;
  vec4 c = textureLod(uPictures, vec3(at * 0.5 + 0.5, frame), lod);
  sum += vec4(c.rgb * c.a, c.a) * much;
}
void main() {
  vec2 at = vAt / vHalf.xy, high = vec2(at.x, vAt.y / vHalf.z), texels = fwidth(vAt / vHalf.xz) * 0.5 * float(textureSize(uPictures, 0).x);
  float lod = max(0.0, log2(max(texels.x, texels.y)) - 0.35);
  // Each bulges its own way, as the tree itself does.
  float bulge = vWho.x == 1.0 ? 1.0 : 1.0 / (1.0 + 0.10 * sin((at.y * 0.5 + 0.5) * 7.0 + vWho.y * 60.0));
  at.x *= bulge;
  high.x *= bulge;
  add(vFrame.x, at, (1.0 - vFrame.z) * (1.0 - vFrame.w), lod);
  add(vFrame.y, at, vFrame.z * (1.0 - vFrame.w), lod);
  add(vFrame.x + ${f(ROUND)}, high, (1.0 - vFrame.z) * vFrame.w, lod);
  add(vFrame.y + ${f(ROUND)}, high, vFrame.z * vFrame.w, lod);
  float a = sum.a * (1.0 + 0.10 * lod), alpha = clamp((a - 0.42) / max(fwidth(a), 0.22) + 0.5, 0.0, 1.0) * vWho.w;
  #ifdef SOLID
  alpha = 1.0;
  #else
  if (alpha < 0.04) discard;
  #endif
  vec3 albedo = sum.rgb / max(sum.a, 0.01);
  albedo *= albedo * (0.80 + 0.40 * vWho.y);
  vec3 color = albedo * (vLight + vWho.z * vec3(0.13, 0.08, 0.04));
  if (vWho.z > 0.0) color += vWho.z * vec3(1.35, 0.74, 0.27) * smoothstep(0.80, 0.96, noise(vP.xz * 9.0 + vP.y * 7.0));
  gl_FragColor = vec4(color * vAir.a + vAir.rgb, alpha);
${OUTPUT}
}
`
