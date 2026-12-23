/** What `lightsWorker.ts` draws with. Every picture has its first row at the top, so `y` goes down here. */

const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
uniform sampler2D uMap; // above, when each point lights; below, how far it is
uniform vec2 uMapSize;
float orderAt(vec2 at) { return texture(uMap, vec2(at.x, clamp(at.y * uMapSize.y, 0.5, uMapSize.y - 0.5) * 0.5 / uMapSize.y)).r; }
float awayAt(vec2 at) { return texture(uMap, vec2(at.x, 0.5 + clamp(at.y * uMapSize.y, 0.5, uMapSize.y - 0.5) * 0.5 / uMapSize.y)).r; }
/** In metres. Past what is built, as good as infinite. */
float farAt(vec2 at) { float v = awayAt(at); return v > 0.985 ? 60000.0 : 60.0 * pow(100.0, v); }
uniform float uHorizon;
/** What the night has left of each colour, written into the dark plate by plates.py: divided by it, the town has its evening sky again. */
vec3 night(float y) { float d = (y - uHorizon) / 0.12; return mix(vec3(0.17, 0.30, 0.54), vec3(0.62, 0.95, 1.30), exp(-d * d)); }
/** A bay of a facade, as wide as it looks from here. */
vec2 bay(vec2 texel, float far) { float wide = far < 330.0 ? 4.0 : far < 700.0 ? 2.0 : 1.0; return floor(texel / wide) + wide * 1000.0; }
`

export const FULL = /* glsl */ `#version 300 es
out vec2 vAt;
void main() {
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(vAt.x * 2.0 - 1.0, 1.0 - vAt.y * 2.0, 0.0, 1.0);
}
`

/**
 * Whether each light has been switched on, and how long ago: once it has, it runs on its own time, however the load
 * goes. Red for the street and what stands in its light, green for the windows, each with somebody else at the switch.
 * And beside it how that looks: worked out here, where one light ends and the next begins, so that between one that is
 * on and one that is not there is never one half way.
 */
export const CURRENT = /* glsl */ `${COMMON}
uniform sampler2D uState;
uniform float uShare, uStep, uTime;
uniform vec3 uHand; // where the visitor points, and how much they are moving
in vec2 vAt;
layout(location = 0) out vec4 oState;
layout(location = 1) out vec4 oLook; // half the street, how white it burns, half a window, the surge
void main() {
  // Drawn upside down: what is read as a picture is written as one.
  vec2 at = vec2(vAt.x, 1.0 - vAt.y), texel = floor(at * uMapSize);
  vec4 before = texelFetch(uState, ivec2(texel), 0);
  float order = orderAt(at), far = farAt(at);
  vec2 key = bay(texel, far);
  float whim = hash(key), late = whim * whim * whim * 0.17;
  float share = uShare * 1.18 - 0.004;
  bool street = share >= order, window = share >= order + 0.012 + late;
  // The lights come on under the visitor's hand, too.
  float reach = length((at - uHand.xy) * vec2(uMapSize.x / uMapSize.y, 1.0)) / 0.13;
  street = street || reach < uHand.z * (0.5 + 0.5 * noise(texel * 0.11));
  window = window || reach < uHand.z * hash(key + 7.0);
  vec2 on = before.rg + vec2(street || before.r > 0.0 ? uStep / 1.15 : 0.0, window || before.g > 0.0 ? uStep / 0.7 : 0.0);
  oState = vec4(on, 0.0, 1.0);
  on = min(on, 1.0);
  // A street lamp catches, stutters, burns orange and then white, a little too much before it settles.
  // All it lights shares its place in the order, so all of it stutters together.
  float stutter = smoothstep(0.42, 0.58, noise(vec2(order * 60.0, floor(uTime * 17.0) * 7.31))) * 0.55 * smoothstep(0.0, 0.05, on.r);
  float arc = sin(3.14159 * clamp((on.r - 0.2) / 0.8, 0.0, 1.0));
  arc *= arc;
  // A window is a switch. Bulbs tremble while there is nothing else to look at.
  float open = smoothstep(0.04, 0.12, on.g) * (1.0 + 1.1 * (1.0 - on.g) * (1.0 - on.g));
  open *= 1.0 + 0.26 * sin(uTime * (1.4 + 2.0 * whim) + 40.0 * hash(key + 3.0)) * step(0.99, on.g);
  oLook = vec4(mix(stutter, 1.0, smoothstep(0.24, 0.62, on.r)) * 0.5 + 0.4 * arc, on.r > 0.0 ? smoothstep(0.35, 1.0, on.r) : 1.0, open * 0.45, arc);
}
`

/**
 * The light of a lamp fades into the dark, and the order knows only which lamp each point belongs to: read as it is,
 * every pool would end in a cut. This spreads it some metres over whatever stands as far away as the point itself.
 * Worked out small, so that the picture reads it once.
 */
export const SOFTEN = /* glsl */ `${COMMON}
uniform sampler2D uLook;
uniform vec2 uTan;
in vec2 vAt;
out vec4 oSoft;
void main() {
  vec2 at = vec2(vAt.x, 1.0 - vAt.y);
  float away = awayAt(at), far = farAt(at);
  vec4 here = texture(uLook, at), sum = here;
  float wide = clamp(13.0 * uMapSize.y / (2.0 * uTan.y * far), 1.0, 46.0), weight = 1.0, turn = 6.2832 * hash(floor(at * uMapSize));
  for (int i = 0; i < 22; i++) {
    float angle = turn + float(i) * 2.39996, reach = sqrt((float(i) + 0.5) / 22.0);
    vec2 there = at + vec2(cos(angle), sin(angle)) * reach * wide / uMapSize;
    if (there != clamp(there, 0.0, 1.0)) continue;
    float w = (1.0 - 0.7 * reach) * exp(-abs(awayAt(there) - away) * 30.0);
    sum += texture(uLook, there) * w;
    weight += w;
  }
  sum /= weight;
  oSoft = vec4(sum.rg, here.b, sum.a);
}
`

export const PICTURE = /* glsl */ `${COMMON}
uniform sampler2D uLit, uDusk, uLook;
uniform mat3 uFrom, uTo; // the plate's x, y and -1 to the world, and back, for where the eye is and for where the plate was taken
uniform vec3 uMoved; // from one to the other
uniform vec2 uTan, uCover;
uniform float uTime, uReady, uSky, uDone;
in vec2 vAt;
out vec4 oColor;

vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec2 onPlate(vec3 p) { vec3 e = uTo * p; return vec2(0.5, 0.5) + vec2(0.5, -0.5) * e.xy / (-e.z * uTan); }

void main() {
  vec2 seen = 0.5 + (vAt - 0.5) * uCover;
  vec3 way = normalize(uFrom * vec3((seen.x * 2.0 - 1.0) * uTan.x, (1.0 - seen.y * 2.0) * uTan.y, -1.0));
  // Where the plate has what this ray meets: a guess, and three better ones.
  vec2 at = onPlate(uMoved + way * farAt(seen));
  float along = dot(uMoved, way), far = 0.0;
  for (int i = 0; i < 3; i++) { far = farAt(at); at = onPlate(uMoved + way * max(far - along, 1.0)); }

  vec3 dusk = texture(uDusk, at).rgb, left = night(at.y);
  if (uReady <= 0.0) { oColor = vec4(encode(dusk), 1.0); return; }
  vec3 lit = texture(uLit, at).rgb;
  // How much of what is seen here is the town's own light: read a little out of focus, or it is the grain of two compressed pictures.
  vec3 near = textureLod(uLit, at, 1.6).rgb, own = max(near - textureLod(uDusk, at, 1.6).rgb / left, 0.0);
  vec3 around = max(textureLod(uLit, at, 3.6).rgb - textureLod(uDusk, at, 3.6).rgb / left, 0.0);
  vec3 breath = max(textureLod(uLit, at, 6.0).rgb - textureLod(uDusk, at, 6.0).rgb / left, 0.0);
  const vec3 EYE = vec3(0.3, 0.6, 0.1);
  float open = smoothstep(0.93, 0.985, awayAt(at));
  float lamp = smoothstep(0.10, 0.62, dot(own, EYE) / (dot(near, EYE) + 0.002)) * (1.0 - open);
  // A window or a bulb stands out from its wall, by a light of its own and not for being white.
  float ring = dot(textureLod(uLit, at, 3.4).rgb, EYE) * 1.15 + 0.004, self = dot(lit, EYE);
  vec3 wall = lit * min(1.0, ring / (self + 0.0001)), bulb = (lit - wall) * smoothstep(0.2, 0.55, dot(lit - dusk / left, EYE) / (self + 0.002));
  vec4 look = texture(uLook, at);
  float street = look.r * 2.0, window = look.b / 0.45, arc = look.a;
  vec3 warm = mix(vec3(1.25, 0.66, 0.30), vec3(1.0), look.g);

  vec3 color = dusk * mix(vec3(1.0), 1.0 / left, uSky) * (1.0 - min(lamp * street, 1.0));
  // To eyes used to the dark a lamp is brighter; the snow in the air takes the surge.
  color += ((wall * lamp + around * (1.0 - lamp) * 0.7) * warm * street * (1.0 - open) + bulb * window) * mix(1.45, 1.0, uSky);
  color += breath * arc * vec3(0.7, 0.5, 0.3) * (1.0 - open);
  // The sky is not switched on: it takes the glow of what is under it, little by little.
  color = mix(color, lit, max(uDone, uSky * open * (1.0 - smoothstep(0.0, 0.03, bulb.r))));
  oColor = vec4(encode(color) + (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 200.0, 1.0);
}
`

/** The city's own snowfall (`SNOW_VERTEX` in `glsl.ts`), so that one goes on where the other stops. */
export const SNOW = /* glsl */ `${COMMON}
uniform sampler2D uLit, uDusk, uLook;
uniform mat3 uBack; // from the world to the eye
uniform vec3 uEye;
uniform vec2 uTan, uCover;
uniform float uTime, uHeight, uSize, uFade, uReady, uShare;
out vec4 vFlake;
void main() {
  vec4 seed = fract(0.5 + float(gl_VertexID) * vec4(0.8191725134, 0.6710436067, 0.5497004779, 0.7548776662));
  vec3 box = vec3(uSize, uSize * 0.7, uSize);
  vec3 fall = vec3(0.55, -1.25, 0.3) * uTime * (0.7 + 0.6 * seed.w);
  fall.x += sin(uTime * (0.6 + seed.w) + seed.w * 40.0) * 0.35;
  fall.z += cos(uTime * (0.5 + seed.x) + seed.w * 60.0) * 0.35;
  vec3 p = mod(seed.xyz * box + fall - uEye, box) - box * 0.5, e = uBack * p;
  float far = -e.z;
  gl_Position = vec4(e.xy / (uTan * uCover), 0.0, far);
  float wanted = (0.020 + 0.022 * seed.w) * (uSize / 34.0) * 0.5 * uHeight / (uTan.y * uCover.y * max(far, 0.4));
  gl_PointSize = clamp(wanted, 1.4, 15.0);
  float edge = length(p / box) * 2.0;
  float alpha = min(1.0, wanted / 1.4) * (1.0 - smoothstep(0.7, 1.0, edge)) * smoothstep(0.35, 1.4, far) * 0.85 * uFade;
  vec2 at = vec2(0.5) + vec2(0.5, -0.5) * e.xy / (max(far, 0.1) * uTan);
  // It is lit by whatever has come on behind it.
  vec3 near = vec3(0.0);
  if (uReady > 0.0) near = max(textureLod(uLit, at, 5.0).rgb - textureLod(uDusk, at, 5.0).rgb / night(at.y), 0.0) * min(1.0, texture(uLook, at).r * 2.0);
  vFlake = vec4(mix(vec3(0.33, 0.42, 0.62), vec3(0.553, 0.592, 0.671), uShare) + sqrt(near) * 0.55, alpha * step(far, farAt(clamp(at, 0.0, 1.0))));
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
