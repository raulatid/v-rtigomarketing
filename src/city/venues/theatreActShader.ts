/**
 * How the show takes the light. The stage is a dark box with a rig of its own:
 * long battens overhead and tall strips in the wings, that anything polished
 * gives back where they really are, and six lamps with a cone each. Four of
 * those hang behind the object and are seen crossing the haze.
 */
import { OUTPUT } from '../glsl'
import { BOTH, FLOOR } from './theatreShader'

/** The key over the stalls, the one that follows the hand, and four behind. */
export const RIG = 6

export const RIGGING = /* glsl */ `
#define FLOOR ${FLOOR.toFixed(2)}
uniform float uTime;
uniform float uBelow;
uniform sampler2D uNoise;
uniform vec3 uLampAt[${RIG}];
uniform vec3 uLampTo[${RIG}];
uniform vec3 uLampColour[${RIG}];
uniform vec2 uLampCone[${RIG}]; // cosines: whole inside the first, gone at the second
uniform vec3 uTop;
uniform vec3 uLeft;
uniform vec3 uRight;
uniform vec3 uHall;
uniform vec3 uWash; // the light on the cloth at the back: its middle and how far it reaches
uniform vec4 uWashAt;
uniform vec3 uPaneAt; // the lit face of the object: where, which way, half its size and its light
uniform vec3 uPaneTo;
uniform vec2 uPaneHalf;
uniform vec3 uPaneColour;
varying vec3 vP;
float noise(vec2 p) { return texture2D(uNoise, p / 32.0).g; }
float fbm(vec2 p) { return texture2D(uNoise, p / 32.0).r; }
vec3 lampOn(int i, vec3 p, out vec3 L) {
  vec3 d = uLampAt[i] - p;
  float r2 = dot(d, d);
  L = d * inversesqrt(r2);
  return uLampColour[i] * smoothstep(uLampCone[i].y, uLampCone[i].x, dot(-L, uLampTo[i])) * 100.0 / r2;
}
/** What the lit face leaves on a point that looks along N. */
vec3 paneOn(vec3 p, vec3 N) {
  vec3 d = uPaneAt - p;
  float r2 = dot(d, d);
  d *= inversesqrt(r2);
  return uPaneColour * max(dot(N, d) + 0.15, 0.0) * max(dot(-d, uPaneTo) + 0.08, 0.0) * uPaneHalf.x * uPaneHalf.y / (r2 + uPaneHalf.x * uPaneHalf.y);
}
`
/** Seen from under the boards, how deep a point is, in the alpha of whatever is solid: they read it there to know how blurred it is. */
const DEEP = 'mix(1.0, clamp((-30.0 - vP.z) / 13.0, 0.0, 1.0), uBelow)'
export const STUDIO = /* glsl */ `
float card(vec2 q, vec2 h, float soft) {
  vec2 a = smoothstep(vec2(soft), vec2(-soft), abs(q) - h) * h / (h + soft * 0.6);
  return a.x * a.y;
}
/** What is seen from a point along R: the rig, the lit face, and the hall in the dark. */
vec3 studio(vec3 p, vec3 R, float rough) {
  float open = 0.05 + rough * 0.75;
  vec3 c = uHall * mix(0.25, 1.0, smoothstep(-0.3, 0.7, R.z));
  if (R.y > 0.03) {
    float t = (13.0 - p.y) / R.y, soft = 0.05 + t * open * 0.6;
    vec2 q = p.xz + R.xz * t;
    c += uTop * (card(q - vec2(0.0, -29.0), vec2(6.5, 0.8), soft) + card(q - vec2(0.0, -34.0), vec2(6.5, 0.45), soft) * 0.8 + card(q - vec2(0.0, -39.0), vec2(6.5, 0.6), soft));
  }
  if (R.z < -0.05) {
    // The haze lit at the back: what looks up, seen from the house, gives this back.
    float t = (-42.0 - p.z) / R.z;
    vec2 q = p.xy + R.xy * t;
    c += (uWash * 2.0 + uTop * 0.16) * card(q - vec2(uWashAt.x, 6.5), vec2(5.5, 3.2), 0.6 + t * open * 0.4);
  }
  if (abs(R.x) > 0.03) {
    float side = sign(R.x), t = (side * 9.5 - p.x) / R.x, soft = 0.05 + t * open * 0.6;
    vec2 q = p.yz + R.yz * t;
    c += (side < 0.0 ? uLeft : uRight) * (card(q - vec2(5.2, -30.6), vec2(4.3, 0.9), soft) + 0.7 * card(q - vec2(5.2, -41.2), vec2(4.3, 2.2), soft));
  }
  if (R.z > 0.05) {
    // The lamps of the balconies, far away in front.
    float t = (-13.0 - p.z) / R.z;
    vec2 q = p.xy + R.xy * t, f = vec2(abs(fract(q.x / 1.9) - 0.5) * 1.9, abs(fract((q.y - 2.2) / 2.7) - 0.5) * 2.7);
    float soft = 0.1 + t * open * 0.35;
    c += uHall * 9.0 * smoothstep(soft + 0.12, 0.0, length(f)) * step(2.0, q.y) * step(q.y, 13.0) * 0.12 / (0.12 + soft);
  }
  float facing = dot(R, uPaneTo);
  if (facing < -0.02) {
    float t = dot(uPaneAt - p, uPaneTo) / facing;
    if (t > 0.0) {
      vec3 q = p + R * t - uPaneAt, x = normalize(vec3(uPaneTo.z, 0.0, -uPaneTo.x));
      c += uPaneColour * card(vec2(dot(q, x), dot(q, cross(uPaneTo, x))), uPaneHalf, 0.04 + t * open * 0.5);
    }
  }
  return c;
}
`
const GGX = /* glsl */ `
vec3 gleam(vec3 N, vec3 V, vec3 L, vec3 f0, float a) {
  vec3 H = normalize(L + V);
  float nh = max(dot(N, H), 0.0), lh = max(dot(L, H), 0.0), q = nh * nh * (a * a - 1.0) + 1.0;
  return min((f0 + (1.0 - f0) * pow(1.0 - lh, 5.0)) * a * a / (3.14159 * q * q) * 0.25 / (max(lh * lh, 0.1) * (a + 0.5)), vec3(10.0));
}
`

export const SOLID_VERTEX = /* glsl */ `
attribute vec2 aTag; // which finish, and its turn among its fellows
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec2 vTag;
#ifdef LETTERS
uniform vec2 uRise; // how far they are up, and how much later the last one comes than the first
#endif
void main() {
  vec3 at = position;
#ifdef LETTERS
  float t = clamp(uRise.x * (1.0 + uRise.y) - aTag.y * uRise.y, 0.0, 1.0);
  at.y -= pow(1.0 - t, 3.0) * 2.2;
#endif
  vec4 p = modelMatrix * vec4(at, 1.0);
  vP = p.xyz;
  vN = mat3(modelMatrix) * normal;
  vUv = uv;
  vTag = aTag;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`
/** Metal, lacquer, cloth: whatever is solid. A second finish goes on the faces of what is cut out of a plate. */
export const SOLID_FRAGMENT = /* glsl */ `
${RIGGING}
${STUDIO}
${GGX}
uniform vec3 uColour;
uniform vec3 uSkin; // rough, metal, how much it shines by itself
uniform vec3 uFaceColour;
uniform vec3 uFaceSkin;
varying vec3 vN;
varying vec2 vUv;
varying vec2 vTag;
#ifdef LETTERS
uniform vec4 uSweep; // where the lamp crossing them is, its width, their foot and their height
#endif
void main() {
  if (vP.y < FLOOR - 0.01) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  float face = step(0.5, vTag.x);
  vec3 albedo = mix(uColour, uFaceColour, face), skin = mix(uSkin, uFaceSkin, face);
  float rough = skin.x, metal = skin.y;
#ifdef BRUSHED
  // Fine lines along the edge, that break up what it reflects.
  float grain = (noise(vec2(vUv.x * 1.5, vUv.y * 210.0)) - 0.5) * smoothstep(0.9, 0.25, fwidth(vUv.y) * 210.0);
  N = normalize(N + vec3(0.0, 0.0, grain * 0.10) * (1.0 - face));
  rough += grain * 0.08;
#endif
  // An edge thinner than a pixel would sparkle: the more it turns inside one, the duller it is.
  rough = min(1.0, rough + 0.45 * length(fwidth(N)));
  vec3 f0 = mix(vec3(0.045), albedo, metal), diffuse = albedo * (1.0 - metal), color = vec3(0.0);
  float nv = max(dot(N, V), 0.001), open = mix(0.35, 1.0, smoothstep(0.0, 0.6, vP.y - FLOOR + 0.25 * max(N.y, 0.0)));
  color += diffuse * (uTop * (0.5 + 0.5 * N.y) * 0.12 + uLeft * max(-N.x, 0.0) * 0.10 + uRight * max(N.x, 0.0) * 0.10 + uHall * 0.6) * open;
  for (int i = 0; i < ${RIG}; i++) {
    vec3 L, light = lampOn(i, vP, L);
    float nl = max(dot(N, L), 0.0);
    if (nl > 0.0) color += light * nl * (diffuse * 0.32 + gleam(N, V, L, f0, rough * rough));
  }
  color += diffuse * paneOn(vP, N) * 0.6;
  vec3 fres = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
  // Cloth gives nothing back.
  color += fres * studio(vP, reflect(-V, N), rough) * open * smoothstep(1.0, 0.9, skin.x);
#ifndef LETTERS
  color += albedo * skin.z;
#else
  float high = clamp((vP.y - uSweep.z) / uSweep.w, 0.0, 1.0);
  // Milky fronts lit from inside, a little brighter at the brow, and what a lamp leaves as it goes by.
  color += face * uFaceColour * uFaceSkin.z * mix(0.13, 1.0, high * high * (3.0 - 2.0 * high));
  color += (face * 1.4 + 0.6 * f0) * smoothstep(uSweep.y, 0.0, abs(vP.x + (vP.y - uSweep.z) * 0.35 - uSweep.x)) * uLampColour[1];
#endif
  gl_FragColor = vec4(color, ${DEEP});
${BOTH}
}
`

/** Black lacquered boards. What stands on them is seen again underneath, sharp at its foot and less and less further up. */
export const LACQUER_VERTEX = /* glsl */ `
uniform mat4 uMirror;
varying vec3 vP;
varying vec4 vSeen;
void main() {
  vP = position;
  vSeen = uMirror * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
export const LACQUER_FRAGMENT = /* glsl */ `
${RIGGING}
${GGX}
uniform sampler2D uReflection;
uniform float uHouse;
varying vec4 vSeen;
void main() {
  vec3 V = normalize(cameraPosition - vP);
  float board = vP.x / 0.62, id = fract(sin(floor(board) * 91.7) * 4375.5), w = fwidth(board);
  float joint = smoothstep(0.488 - w, 0.5, abs(fract(board) - 0.5)) * (1.0 - smoothstep(0.1, 0.5, w));
  float worn = fbm(vP.xz * vec2(1.3, 0.4) + id * 7.0), fine = noise(vP.xz * vec2(9.0, 2.0) + id * 3.0);
  // Each board lies a hair off the level of the next.
  vec3 N = normalize(vec3((id - 0.5) * 0.004 + (fine - 0.5) * 0.006, 1.0, (worn - 0.5) * 0.012));
  float rough = 0.13 + 0.14 * worn;
  vec3 color = vec3(0.0), albedo = vec3(0.013, 0.012, 0.012) * (0.7 + 0.6 * worn);
  for (int i = 0; i < ${RIG}; i++) {
    vec3 L, light = lampOn(i, vP, L);
    color += light * max(L.y, 0.0) * (albedo * 0.5 + gleam(N, V, L, vec3(0.04), rough * rough + 0.03) * 0.45);
  }
  color += albedo * paneOn(vP, vec3(0.0, 1.0, 0.0)) * 5.0;
  color += albedo * vec3(1.0, 0.76, 0.46) * uHouse * 0.5 * smoothstep(-34.0, -31.5, vP.z);
  // How far the reflected ray goes before it meets what it shows: the further, the less of it is left.
  vec2 at = vSeen.xy / vSeen.w * 0.5 + 0.5;
  float away = max(vP.z + 30.0 + 13.0 * textureLod(uReflection, at, 3.0).a, 0.0) / max(V.z, 0.2);
  float lod = clamp(log2(1.0 + away * rough * 7.0) + 0.3, 0.0, 6.0);
  at += N.xz * vec2(0.12, 0.3) * min(away, 1.5) * 0.35;
  vec2 step_ = exp2(lod) * 0.55 / vec2(textureSize(uReflection, 0));
  vec3 seen = textureLod(uReflection, at, lod).rgb * 0.36;
  seen += (textureLod(uReflection, at + step_ * vec2(1.0, 0.6), lod).rgb + textureLod(uReflection, at - step_ * vec2(1.0, 0.6), lod).rgb) * 0.16;
  seen += (textureLod(uReflection, at + step_ * vec2(-0.6, 1.4), lod).rgb + textureLod(uReflection, at - step_ * vec2(-0.6, 1.4), lod).rgb) * 0.16;
  float fres = 0.13 + 0.87 * pow(1.0 - max(V.y, 0.0), 4.0);
  color += seen * fres * (0.85 + 0.3 * worn);
  color *= 1.0 - 0.3 * joint;
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`

/** The cloth at the back: black, with its folds, and a wash of light where the object stands out against it. */
export const CLOTH_VERTEX = /* glsl */ `
varying vec3 vP;
void main() {
  vP = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
export const CLOTH_FRAGMENT = /* glsl */ `
${RIGGING}
void main() {
  float u = vP.x * 3.4 + 1.5 * noise(vec2(vP.x * 0.9, vP.y * 0.05)), fold = 0.5 + 0.5 * sin(u) * (0.7 + 0.3 * sin(u * 0.37 + 1.0));
  vec2 d = (vP.xy - uWashAt.xy) / uWashAt.zw;
  float haze = 0.75 + 0.5 * fbm(vP.xy * 0.35 + vec2(uTime * 0.03, uTime * 0.012));
  vec3 color = uWash * exp(-dot(d, d) * 1.6) * mix(0.55, 1.0, fold) * haze;
  for (int i = 0; i < 2; i++) { vec3 L; color += lampOn(i, vP, L) * 0.010 * mix(0.5, 1.0, fold); }
  color += uHall * 0.05 * fold;
  gl_FragColor = vec4(color, 1.0);
${BOTH}
}
`

/** A lamp crossing the haze: a card along its axis that always faces the eye, so what stands before it hides it. */
export const RAY_VERTEX = /* glsl */ `
#define FLOOR ${FLOOR.toFixed(2)}
attribute vec3 aRay; // which lamp, across, along
uniform vec3 uLampAt[${RIG}];
uniform vec3 uLampTo[${RIG}];
uniform vec4 uRayShape[${RIG}]; // radius at the glass, how it opens, how long it may be, how much of it is seen
uniform vec3 uLampColour[${RIG}];
varying vec3 vP;
flat varying vec3 vFrom;
flat varying vec3 vTo;
flat varying vec3 vSide;
flat varying vec4 vShape;
flat varying vec3 vColour;
void main() {
  int i = int(aRay.x + 0.5);
  vFrom = uLampAt[i];
  vTo = uLampTo[i];
  vShape = uRayShape[i];
  float s = aRay.z * vShape.z;
  vec3 axis = vFrom + vTo * s, eye = normalize(cameraPosition - vFrom);
  vSide = normalize(cross(vTo, eye));
  // Light that comes towards the eye is seen far better than light that goes away from it.
  float towards = max(dot(vTo, eye), 0.0);
  vColour = uLampColour[i] * vShape.w * (0.35 + 1.5 * towards * towards);
  vP = axis + vSide * aRay.y * (vShape.x + s * vShape.y) * 1.3;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`
export const RAY_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uBelow;
uniform sampler2D uNoise;
varying vec3 vP;
flat varying vec3 vFrom;
flat varying vec3 vTo;
flat varying vec3 vSide;
flat varying vec4 vShape;
flat varying vec3 vColour;
void main() {
  if (vP.y < ${FLOOR.toFixed(2)}) discard;
  vec3 d = vP - vFrom;
  float s = dot(d, vTo), r = vShape.x + s * vShape.y, u = dot(d, vSide) / r;
  float body = pow(max(1.0 - u * u, 0.0), 1.6) * 0.75 + 0.45 * exp(-u * u * 14.0);
  float fall = (vShape.x + 0.32) / (r + 0.32), end = smoothstep(vShape.z, vShape.z * 0.55, s);
  float haze = texture2D(uNoise, (vP.xy * 0.8 + vec2(uTime * 0.12, -uTime * 0.05)) / 32.0).r * 0.9 + texture2D(uNoise, (vP.zy * 2.1 - uTime * 0.09) / 32.0).g * 0.5;
  gl_FragColor = vec4(vColour * body * fall * end * (0.35 + haze), 1.0);
${BOTH}
}
`

/** Dust, seen only where a lamp finds it. */
export const DUST_VERTEX = /* glsl */ `
${RIGGING.replace('varying vec3 vP;', '')}
attribute vec4 aMote;
uniform float uHeight;
varying vec3 vLight;
void main() {
  vec3 box = vec3(13.0, 8.5, 9.0), p = mod(aMote.xyz * box + vec3(sin(uTime * 0.11 + aMote.w * 40.0) * 0.6 + uTime * 0.05, -uTime * (0.04 + 0.05 * aMote.w), cos(uTime * 0.09 + aMote.w * 70.0) * 0.5), box) + vec3(-6.5, FLOOR, -41.5);
  vLight = vec3(0.0);
  for (int i = 0; i < ${RIG}; i++) { vec3 L; vLight += lampOn(i, p, L) * (0.25 + 0.75 * max(dot(-L, normalize(cameraPosition - p)), 0.0)); }
  vLight = min(vLight * 0.10 * (0.4 + aMote.w), vec3(1.2));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_PointSize = clamp(uHeight * 0.020 * (0.5 + aMote.w) / gl_Position.w, 1.0, 4.0);
}
`
export const DUST_FRAGMENT = /* glsl */ `
varying vec3 vLight;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  gl_FragColor = vec4(vLight * smoothstep(0.25, 0.02, dot(q, q)), 1.0);
${OUTPUT}
}
`

/** The front of a telephone: black glass, the lit screen under it, and an answer that is still being written. */
export const PHONE_VERTEX = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec2 vAt; // metres, from the middle of the top edge down
uniform vec2 uGlass; // half its width, and its height
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  vN = mat3(modelMatrix) * normal;
  vAt = vec2(position.x, uGlass.y - position.y);
  gl_Position = projectionMatrix * viewMatrix * p;
}
`
export const LINES = 18
export const PHONE_FRAGMENT = /* glsl */ `
${RIGGING}
${STUDIO}
uniform sampler2D uShot;
uniform vec2 uGlass;
uniform vec4 uScreen; // half its width, its corner, its top, and metres to a pixel of the picture
uniform vec2 uShotSize;
uniform vec4 uLine[${LINES}]; // each piece of the answer: from and to, across and down, in pixels
uniform float uWritten; // how many of them, and how much of the next
uniform float uLit;
varying vec3 vN;
varying vec2 vAt;
float round_(vec2 q, vec2 h, float r) { vec2 d = abs(q) - h + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
void main() {
  if (vP.y < FLOOR - 0.01) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), R = reflect(-V, N);
  float tall = uGlass.y * 0.5, px = fwidth(vAt.y);
  if (round_(vAt - vec2(0.0, tall), vec2(uGlass.x, tall), uScreen.y + (uGlass.x - uScreen.x)) > 0.0) discard;
  float edge = round_(vAt - vec2(0.0, tall), vec2(uScreen.x, tall - uScreen.z), uScreen.y), lit = smoothstep(px, -px, edge);
  vec2 pixel = vec2(vAt.x + uScreen.x, vAt.y - uScreen.z) / uScreen.w;
  // Four looks for each pixel, from the finer picture: one alone, from the halved ones the card keeps, smears the small print.
  vec2 at = vec2(pixel.x, uShotSize.y - pixel.y) / uShotSize, ax = dFdx(at), ay = dFdy(at);
  vec3 shown = 0.25 * (texture2D(uShot, at + 0.125 * ax + 0.375 * ay, -1.0).rgb + texture2D(uShot, at - 0.375 * ax + 0.125 * ay, -1.0).rgb
    + texture2D(uShot, at - 0.125 * ax - 0.375 * ay, -1.0).rgb + texture2D(uShot, at + 0.375 * ax - 0.125 * ay, -1.0).rgb), paper = vec3(0.973);
  if (pixel.y > uShotSize.y - 2.0) shown = paper;
  for (int i = 0; i < ${LINES}; i++) {
    vec4 l = uLine[i];
    if (pixel.y < l.y || pixel.y >= l.w || pixel.x < l.x || pixel.x >= l.z) continue;
    // As it comes out of the machine: from left to right, the newest words still faint.
    float t = clamp(uWritten - float(i), 0.0, 1.0), head = l.x + (l.z - l.x + 90.0) * t;
    shown = mix(paper, shown, smoothstep(head, head - 90.0, pixel.x) * step(0.0001, t));
  }
  // The island, with its lens.
  float island = round_(vAt - vec2(0.0, uScreen.z + 0.235), vec2(0.42, 0.125), 0.125);
  shown *= smoothstep(-px, px, island);
  // Screens are not evenly bright seen from the side.
  shown *= lit * uLit * mix(0.86, 1.0, smoothstep(0.35, 0.95, dot(N, V)));
  float nv = max(dot(N, V), 0.0), fres = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
  vec3 shine = studio(vP, R, 0.02) * fres * 1.2 + vec3(0.002);
  if (uBelow < 0.5) {
    // What the screen shows keeps its own colours: only what is reflected on it goes through the lens.
    gl_FragColor = vec4(shown + toneMapping(shine), 1.0);
    #include <colorspace_fragment>
  } else gl_FragColor = vec4(shown + shine, ${DEEP});
}
`
