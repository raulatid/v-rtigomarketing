/**
 * Somebody who plays at his console until late, by the bullring, with the window open for the smoke: the owner asked for him.
 * The room is not there: the shader follows each ray into it, past the sash, to him or to the walls. What tells it from the
 * next window from across the city is what moves: the blue of the television on everything, the end of the cigarette that
 * comes alight, and what he blows out, that goes up the front of the house.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { COMMON, OUTPUT } from './glsl'
import { ACROSS, DOWN, dropSheet, PLATE, sharedSheet } from './office'
import { EMBER, HIGH as TALL, PAD, WIDE as BROAD } from './playerFigure'
import { ALONG, CORNER, DEEP, FLOOR, HALF, LINTEL, MIDDLE, SILL } from './playerWindow'

const [UX, UZ] = ALONG
/** Metres from the wall to where he sits, and where his plate begins along it. */
const SEAT = 1.0, FROM = -0.95
/** A window from farther than this is two pixels. */
const FAR = 450
/** Seconds from one draw at the cigarette to the next. */
const BREATH = 7.5

const VERTEX = /* glsl */ `
attribute vec3 aSpot; // metres from the middle of the window and over his floor, and which piece
varying vec3 vP;
varying vec2 vSpot;
flat varying float vWhat;
void main() {
  vP = position;
  vSpot = aSpot.xy;
  vWhat = aSpot.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const n = (value: number): string => value.toFixed(4)
const FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uPicture;
uniform float uClock;
uniform vec3 uScreen; // what the television gives at this moment
varying vec3 vP;
varying vec2 vSpot;
flat varying float vWhat;

const vec3 TELE = vec3(0.60, 0.95, 1.05), LAMP = vec3(-0.66, 1.66, 2.75), WARM = vec3(1.0, 0.60, 0.29);

/** The light on a spot that looks towards n: a lamp in the far corner, and over it whatever is on the screen. */
vec3 lit(vec3 q, vec3 n) {
  vec3 a = LAMP - q, b = TELE - q;
  float la = dot(a, a), lb = dot(b, b);
  return WARM * 1.6 * (0.3 + 0.7 * max(dot(n, a) / sqrt(la), 0.0)) / (0.55 + la) + uScreen * 0.95 * (0.25 + 0.75 * max(dot(n, b) / sqrt(lb), 0.0)) / (0.35 + lb) + vec3(0.012, 0.014, 0.022);
}
/** How far he leans into the game, higher up more. */
float lean(float y) { return (0.034 * sin(uClock * 0.83) + 0.020 * sin(uClock * 2.1 + 1.0)) * smoothstep(0.5, 1.25, y); }
/** His plate, at the size it is seen: whoever asks for it here and there cannot leave the card to work that out. */
vec4 plate(vec2 g, float dots) {
  vec2 at = (vec2(${n(PLATE.player[0])}, ${n(PLATE.player[1] + PLATE.player[3])}) + clamp(g, 0.0, 1.0) * vec2(${n(PLATE.player[2])}, ${n(-PLATE.player[3])})) / vec2(${n(ACROSS)}, ${n(DOWN)});
  return textureLod(uPicture, at, max(log2(dots * float(textureSize(uPicture, 0).x) / ${n(ACROSS)}), 0.0));
}
/** A point of light, never thinner than a pixel. */
float point(vec2 d, float r, float e) { float wide = max(r, e * 0.55); return exp(-dot(d, d) / (wide * wide)) * min(1.0, 5.0 * r / wide); }

/** o where the look comes through the pane, r inwards along z. */
vec3 room(vec3 o, vec3 r, float px) {
  const vec3 low = vec3(-1.75, 0.0, 0.2), high = vec3(1.6, 2.6, 3.5);
  vec3 inv = 1.0 / (r + vec3(1e-5)), far = max((low - o) * inv, (high - o) * inv);
  float t = min(far.z, min(far.x, far.y)), e = px * (1.0 + 0.3 * t);
  vec3 h = o + r * t, c, facing;
  if (t == far.y && r.y < 0.0) {
    facing = vec3(0.0, 1.0, 0.0);
    float plank = hash1(floor(h.x / 0.14)), joint = smoothstep(0.066 - e, 0.069, abs(fract(h.x / 0.14) - 0.5) * 0.14) * (1.0 - smoothstep(0.01, 0.05, e));
    c = vec3(0.42, 0.28, 0.17) * (0.8 + 0.4 * plank) * (1.0 - 0.3 * joint);
    vec2 rug = abs(h.xz - vec2(-0.2, 1.35)) - vec2(0.95, 0.72);
    c = mix(c, vec3(0.17, 0.18, 0.25) * (0.8 + 0.4 * step(0.5, fract(h.z * 4.0))), smoothstep(e, -e, max(rug.x, rug.y)));
  } else if (t == far.y) { facing = vec3(0.0, -1.0, 0.0); c = vec3(0.62, 0.60, 0.57); }
  else if (t == far.x) { facing = vec3(-sign(r.x), 0.0, 0.0); c = vec3(0.50, 0.49, 0.48); }
  else {
    facing = vec3(0.0, 0.0, -1.0);
    c = vec3(0.42, 0.42, 0.44);
    // A print, and two shelves with whatever he keeps on them.
    vec2 q = h.xy - vec2(-0.05, 1.62), f = abs(q) - vec2(0.31, 0.43);
    vec3 print = mix(vec3(0.05, 0.05, 0.12), vec3(0.62, 0.20, 0.10), smoothstep(0.17 + e, 0.17 - e, length(q - vec2(0.03, 0.09)))) + vec3(0.04, 0.12, 0.18) * smoothstep(-0.02, -0.03, q.y + 0.13 * sin(q.x * 9.0) + 0.1);
    c = mix(c, mix(vec3(0.02), print, smoothstep(-0.015, -0.03, max(f.x, f.y))), smoothstep(e, -e, max(f.x, f.y)));
    float row = floor((h.y - 1.25) / 0.42), up = h.y - 1.25 - row * 0.42;
    if (h.x > 0.62 && row >= 0.0 && row < 2.0) {
      float slot = floor(h.x / 0.055), tall = 0.13 + 0.14 * hash2(vec2(slot, row));
      c = up < 0.028 ? vec3(0.20, 0.13, 0.08) : up < tall ? mix(vec3(0.42, 0.12, 0.09), vec3(0.10, 0.22, 0.34), hash2(vec2(slot, row + 5.0))) * (0.5 + 0.7 * hash2(vec2(slot + 3.0, row))) : c * 0.86;
    }
  }
  c *= lit(h, facing);

  // The lamp on its foot, far in the corner.
  float s = (LAMP.z - o.z) / max(r.z, 0.001);
  if (s < t + 0.8) {
    vec2 q = (o + r * s).xy - LAMP.xy;
    c = mix(c, vec3(0.02), smoothstep(0.014 + e, 0.010, abs(q.x)) * step(q.y, 0.0) * step(-1.66, q.y));
    c = mix(c, WARM * 2.1 * (0.75 + 0.35 * smoothstep(0.13, -0.1, q.y)), smoothstep(e, -e, max(abs(q.y) - 0.13, abs(q.x) - 0.15 + 0.28 * (q.y + 0.13))));
    c += WARM * 0.20 * exp(-length(q) * 3.4);
  }

  // The television on its cabinet, turned to him, with the console lying under it.
  const vec2 A = vec2(0.45, 1.58), WAY = vec2(0.4112, -0.9115), OUT = vec2(-0.9115, -0.4112);
  s = dot(A - o.xz, OUT) / min(dot(r.xz, OUT), -0.001);
  if (s > 0.0 && s < t) {
    vec3 q = o + r * s;
    float u = dot(q.xz - A, WAY);
    if (u > 0.0 && u < 0.92 && q.y < 1.17) {
      vec2 at = vec2(u - 0.46, q.y - 0.915);
      vec3 was = c;
      if (q.y < 0.50) c = vec3(0.16, 0.10, 0.065) * (0.6 + 0.4 * step(0.02, abs(q.y - 0.26))) * lit(q, vec3(OUT.x, 0.0, OUT.y));
      else if (q.y < 0.585 && abs(at.x + 0.12) < 0.19) c = vec3(0.012) + vec3(0.25, 0.55, 1.0) * 1.2 * smoothstep(0.006 + e, 0.002, abs(q.y - 0.545)) * step(abs(at.x + 0.12), 0.16);
      else if (q.y > 0.655 && abs(at.x) < 0.44) {
        // Nothing that anybody sells: a light on the horizon, ground that goes by and things that cross.
        vec2 g = at / vec2(0.43, 0.243);
        float pass = uClock * 1.3, ridge = 0.1 + 0.35 * noise(vec2(g.x * 2.0 + pass, floor(uClock * 0.4)));
        vec3 play = uScreen * (g.y > ridge ? 0.16 + 0.95 * exp(-abs(g.y - ridge) * 5.0) : 0.05 + 0.40 * noise(vec2(g.x * 6.0 / (1.2 - g.y), 9.0 / (1.25 - g.y) + pass * 4.0)));
        play += vec3(1.0, 0.55, 0.25) * 0.9 * smoothstep(0.25, 0.0, length(g - vec2(0.7 * sin(uClock * 0.9), 0.25 * sin(uClock * 1.7))));
        c = abs(g.x) < 1.0 && abs(g.y) < 1.0 ? play * 0.85 : vec3(0.01);
      }
      if (c != was) t = s;
    }
  }

  // And he: flat, and lit as if he were not, brighter where nothing of him stands between the edge and each light.
  s = (${n(SEAT)} - o.z) / max(r.z, 0.001);
  if (s < t) {
    vec2 q = (o + r * s).xy, sway = vec2(lean(q.y), 0.0);
    const vec2 size = vec2(${n(BROAD)}, ${n(TALL)}), from = vec2(${n(FROM)}, 0.0);
    vec2 g = (q - sway - from) / size;
    // The pad shakes in his hands when it matters.
    g.x += 0.004 * sin(uClock * 31.0) * step(0.55, fract(uClock * 0.23)) * smoothstep(0.16, 0.0, length((g - vec2(${n(PAD[0] / BROAD)}, ${n(PAD[1] / TALL)})) * size));
    if (g.x > 0.004 && g.x < 0.996 && g.y > 0.004 && g.y < 0.996) {
      float dots = px * (1.0 + s) * ${n(PLATE.player[2] / BROAD)};
      vec4 ink = plate(g, dots);
      if (ink.a > 0.08) {
        float ahead = plate(g + vec2(0.045, 0.012), dots + 22.0).a, behind = plate(g - vec2(0.040, -0.022), dots + 22.0).a;
        vec3 own = min(ink.rgb / ink.a, vec3(1.0)), tv = uScreen * (0.26 + 1.35 * smoothstep(0.75, 0.05, ahead)) * smoothstep(-1.0, 0.2, q.x), lamp = WARM * (0.20 + 1.3 * smoothstep(0.75, 0.05, behind));
        c = mix(c, own * own * (tv + lamp + 0.03), smoothstep(0.08, 0.9, ink.a));
      }
    }
    float breath = mod(uClock, ${n(BREATH)}), draw = smoothstep(0.0, 0.5, breath) * smoothstep(1.7, 1.1, breath);
    vec2 end = q - from - vec2(${n(EMBER[0])} + lean(${n(EMBER[1])}), ${n(EMBER[1])}), pad = q - from - vec2(${n(PAD[0])} + lean(${n(PAD[1])}), ${n(PAD[1])});
    c += vec3(1.0, 0.26, 0.045) * ((0.8 + 4.2 * draw) * point(end, 0.011, e) + 0.45 * draw * exp(-dot(end, end) * 90.0));
    c += vec3(0.25, 0.55, 1.0) * 1.1 * point(pad, 0.008, e);
    // What the cigarette lets go by itself, on its way to the head of the window.
    float up = max(end.y, 0.0), off = end.x - 0.06 * up - (0.020 * sin(up * 9.0 - uClock * 2.2) + 0.011 * sin(up * 23.0 - uClock * 3.7)) * min(up * 3.0, 1.0), thin = 0.007 + 0.045 * up;
    c = mix(c, uScreen * 0.42 + WARM * 0.30, 0.34 * exp(-off * off / (thin * thin + e * e)) * thin / sqrt(thin * thin + e * e) * smoothstep(0.0, 0.05, end.y) * smoothstep(1.15, 0.5, up));
  }
  return c;
}

/** What he blows out: it leaves by the head of the window and goes up the wall, wider and thinner, and away from the corner. */
vec4 smoke(vec2 p) {
  float h = p.y - 1.95, rise = max(h, 0.0), t = uClock, age = rise / 0.62, puff = mod(t - age, ${n(BREATH)});
  puff = smoothstep(1.6, 2.2, puff) * smoothstep(5.2, 3.0, puff);
  float wind = 0.16 * rise * sin(rise * 1.5 - t * 0.42) + 0.10 * rise * rise * (0.6 + 0.4 * sin(t * 0.13)), wide = 0.07 + 0.17 * rise, x = p.x + 0.12 - wind;
  vec2 q = vec2(x / (0.5 + 0.35 * rise), h * 1.25 - t * 0.62) * 2.4;
  q += 0.9 * (vec2(noise(q * 1.3 + 7.0), noise(q * 1.3 + 19.0)) - 0.5);
  float cloud = smoothstep(0.36, 0.72, 0.62 * noise(q * 1.6) + 0.38 * noise(q * 3.9 + 3.0));
  float body = exp(-x * x / (wide * wide)) * (0.12 + 1.0 * cloud) * (0.14 + 1.05 * puff);
  float thread = 0.20 * exp(-pow((x - (0.022 * sin(h * 9.0 - t * 2.4) + 0.012 * sin(h * 21.0 - t * 4.1)) * (0.6 + rise)) / (0.012 + 0.045 * rise), 2.0));
  float a = (body + thread) * smoothstep(-0.05, 0.40, h) * exp(-rise * 0.62) * smoothstep(3.0, 2.0, h) * smoothstep(${n(0.1 - CORNER)}, ${n(0.6 - CORNER)}, p.x);
  vec3 c = uScreen * 0.46 * exp(-rise * 0.8) + WARM * 0.20 * exp(-rise * 1.6) + vec3(0.105, 0.108, 0.130);
  a = min(a * 0.62, 0.7);
  return vec4(c * a, a);
}

void main() {
  vec3 V = normalize(vP - cameraPosition), N = vec3(${n(-UZ)}, 0.0, ${n(UX)}), c;
  float e = max(fwidth(vSpot.x), fwidth(vSpot.y)), cover = 1.0, afar = smoothstep(0.018, 0.055, e);
  if (vWhat < 0.5) {
    vec3 r = vec3(dot(V.xz, vec2(${n(UX)}, ${n(UZ)})), V.y, max(-dot(V, N), 0.03)), o = vec3(vSpot, 0.0) + vec3(r.xy / r.z, 1.0) * ${n(DEEP)};
    vec2 in_ = vec2(${n(HALF)} - abs(o.x), min(o.y - ${n(SILL)}, ${n(LINTEL)} - o.y));
    if (min(in_.x, in_.y) < 0.0) {
      // The thickness of the wall.
      vec3 n_ = in_.x < in_.y ? vec3(-sign(o.x), 0.0, 0.0) : vec3(0.0, o.y < 1.5 ? 1.0 : -1.0, 0.0);
      c = vec3(0.46, 0.39, 0.30) * (0.05 + 0.65 * lit(vec3(clamp(o.x, ${n(-HALF)}, ${n(HALF)}), clamp(o.y, ${n(SILL)}, ${n(LINTEL)}), 0.12), n_));
      if (n_.y > 0.5) c = mix(c, vec3(0.16, 0.18, 0.23), uSnow * 0.8);
    } else {
      // Two sashes that slide: both of them are over his screen, and before him there is only air.
      float edge = max(0.0, e * 0.4), bar = max(smoothstep(0.036 + edge, 0.036 - edge, min(in_.x, in_.y)), smoothstep(0.024 + edge, 0.024 - edge, abs(o.x - 0.085)));
      c = room(o, r, e);
      if (o.x > 0.085) c = c * vec3(0.84, 0.88, 0.88) + vec3(0.020, 0.024, 0.036) * (1.0 + 6.0 * pow(1.0 - r.z, 4.0));
      c = mix(c, vec3(0.42) * (0.10 + 0.5 * lit(vec3(o.xy, 0.3), vec3(0.0, 0.0, 1.0))), bar);
      // From where it is a few pixels it has to hold its own among the lit windows, that are flat and bright; and be blue.
      c = c * (1.0 - 0.2 * afar) + uScreen * 0.85 * afar * (1.0 - bar);
    }
  } else { vec4 s = smoke(vSpot); c = s.rgb * (1.0 + 0.7 * afar); cover = s.a; }
  c = cover > 0.99 ? air(c, vP) : c * (air(vec3(1.0), vP) - air(vec3(0.0), vP)) + air(vec3(0.0), vP) * cover;
  gl_FragColor = vec4(c, cover);
  ${OUTPUT}
}
`

/** Two sheets before the wall: the window, and the smoke. */
function pieces(): THREE.BufferGeometry {
  const position: number[] = [], spot: number[] = [], index: number[] = []
  const lay = (x0: number, x1: number, y0: number, y1: number, d: number, what: number): void => {
    const first = position.length / 3
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as const) {
      position.push(MIDDLE[0] + UX * x - UZ * d, FLOOR + y, MIDDLE[2] + UZ * x + UX * d)
      spot.push(x, y, what)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  lay(-HALF, HALF, SILL, LINTEL, 0.045, 0)
  lay(0.08 - CORNER, 2, LINTEL - 0.4, 4.95, 0.2, 1)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aSpot', new THREE.Float32BufferAttribute(spot, 3))
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return geometry
}

/** The colours his screen goes through, and how long it stays on each: night, water, a flash, a dusk that lasts a moment. */
const SCENES = [[0.16, 0.36, 1.15], [0.12, 0.62, 1.05], [0.18, 0.34, 1.2], [0.10, 0.44, 1.25], [0.50, 0.75, 1.3], [0.18, 0.30, 0.95], [0.26, 0.32, 1.1], [0.14, 0.50, 1.2]] as const
const STAYS = 1.7

export async function buildPlayer({ shared, still, small }: ExtraHost): Promise<Extra> {
  // Those who want no motion find him with the smoke just out.
  const picture = await sharedSheet(small), clock = { value: 3.6 }, screen = new THREE.Color(...SCENES[0]), next = new THREE.Color()
  const object = new THREE.Mesh(pieces(), new THREE.ShaderMaterial({
    uniforms: { ...shared, uPicture: { value: picture }, uClock: clock, uScreen: { value: screen } }, vertexShader: VERTEX, fragmentShader: FRAGMENT,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }))
  object.name = 'player'
  object.material.addEventListener('dispose', dropSheet)
  object.matrixAutoUpdate = false
  return {
    object,
    update(_seconds, elapsed, eye) {
      const x = eye.x - MIDDLE[0], y = eye.y - FLOOR, z = eye.z - MIDDLE[2]
      object.visible = x * -UZ + z * UX > 0 && x * x + y * y + z * z < FAR * FAR
      if (still || !object.visible) return
      const now = (clock.value += elapsed), scene = Math.floor(now / STAYS + 0.35 * Math.sin(now * 0.9)), level = 0.8 + 0.2 * Math.sin(now * 11) * Math.sin(now * 3.7) + 0.2 * Math.sin(now * 5.3)
      const [r, g, b] = SCENES[(scene * 5 + (scene >> 3)) & 7]!
      next.setRGB(r, g, b).multiplyScalar(level)
      screen.lerp(next, 1 - Math.exp(-elapsed * 16))
    },
  }
}
