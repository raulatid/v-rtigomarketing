/** The curtain of white lamps of the department store: flat panels that one shader dresses. */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import { DECK, FRONT, LONG, NOTCH, PROW, SOUTH } from './landmarks/storePlan'
import type { Shared } from './materials'
import { frame } from './storeStage'

type Spot = readonly [number, number]
/** What each panel hangs from: the corner's dark glass, or the ribbed stone of the long walls. The curtain is the same on both. */
const GLASS = 0, STONE = 1

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // metres along the wall and up it, what is behind it, and how near its bright edge
varying vec3 vP;
varying vec3 vSpot;
flat varying float vKind;
void main() {
  vP = position;
  vSpot = aSpot.xyw;
  vKind = aSpot.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uClock;
varying vec3 vP;
varying vec3 vSpot;
flat varying float vKind;
/**
 * One lamp to a cell, anywhere in it and of any strength; one on average, whatever the size of the cell. From afar they
 * keep off its sides and none is narrower than a pixel, or they would come and go as the camera turns.
 */
float lamps(vec2 p, float cell, float px) {
  float far = smoothstep(0.12, 0.3, px / cell);
  // Each string hangs at its own height, or the lamps would line up in rows.
  vec2 g = p / cell; g.y += hash1(floor(g.x) + 3.0);
  vec2 c = floor(g), at = (fract(g) - 0.5 - (0.64 - 0.34 * far) * (vec2(hash2(c), hash2(c + 19.0)) - 0.5)) * cell;
  float seed = hash2(c + 7.0), r = cell * (0.12 + 0.12 * seed), R = max(r, px * 0.95);
  float twinkle = 0.72 + 0.28 * sin(uClock * (0.5 + 1.3 * seed) + seed * 50.0);
  return exp(-dot(at, at) / (R * R)) * r * r / (R * R) * (0.10 + 5.2 * seed * seed * seed * seed) * twinkle * 7.2;
}
/** Thousands of them, as snow that shines. Further away the grain is a coarser one that does not move, and flatter, so that it does not boil. */
float glitter(vec2 p, float cell, float px) {
  float level = max(0.0, log2(px * 3.6 / cell)), low = exp2(floor(level)) * cell, near = lamps(p, low, px);
  if (level <= 0.0) return near;
  // The coarse grain of one step is the fine one of the next, or a seam would show between them.
  return mix(1.0, mix(near, lamps(p, low * 2.0, px), smoothstep(0.0, 1.0, fract(level))), max(0.16, pow(0.6, level)));
}
/** A line every so many metres: how much of it falls in this pixel. */
float lines(float x, float every, float wide, float px) {
  float d = (0.5 - abs(fract(x / every) - 0.5)) * every, w = max(wide, px * 0.75);
  return exp(-d * d / (w * w)) * wide / w * (1.0 - smoothstep(0.3, 0.6, px / every));
}
void main() {
  float u = vSpot.x, y = vSpot.y, edge = vSpot.z, px = max(fwidth(u), fwidth(y)), stone = step(0.5, vKind), fine = 1.0 - smoothstep(0.12, 0.5, px), away = smoothstep(0.035, 0.09, px);
  vec3 white = vec3(0.93, 1.0, 0.98), color;
  // The wall behind, that one still makes out between string and string.
  if (stone < 0.5) {
    color = vec3(0.012, 0.017, 0.022) * (0.7 + 0.6 * noise(floor(vec2(u / 0.98, y / 1.375)) * 3.7));
    color += vec3(0.05, 0.06, 0.065) * fine * smoothstep(1.345, 1.36, abs(fract((y - ${DECK.toFixed(1)}) / 2.75) - 0.5) * 2.75);
  } else {
    color = vec3(0.030, 0.032, 0.034) * (1.0 - 0.6 * lines(u, 1.45, 0.09, px));
  }
  // It comes in widths, no two as thick; each thins out downwards, and here and there for no reason.
  float width = 3.92, own = hash2(vec2(floor(u / width) + 31.0, vKind)), drop = (y - ${DECK.toFixed(1)}) / ${(FRONT - DECK).toFixed(1)};
  float patches = noise(vec2(u * 0.55, y * 0.16) + vKind * 9.0), thick = (0.74 + 0.52 * own) * (0.76 + 0.40 * drop) * (0.66 + 0.68 * patches) * (1.0 + 0.10 * sin(uClock * 0.6 + patches * 14.0));
  float full = mix(0.115, 0.185, stone) * thick + (0.42 - 0.12 * stone) * edge * edge * edge;
  color += white * full * glitter(vec2(u, y), 0.092, px);
  // A brighter string on every upright, and a fainter one between them.
  float bright = lines(u, 0.98, 0.05, px), faint = lines(u + 0.49, 0.98, 0.035, px);
  if (bright + faint > 0.01) color += white * (bright * (0.42 + 0.5 * own) + faint * 0.22) * (1.0 + 0.35 * away) * mix(1.0, 1.25, stone) * (0.7 + 0.5 * drop) * glitter(vec2(u * 0.4, y) + 7.0, 0.085, px);
  // From the air it is the brightest front around.
  color *= mix(1.0, 1.7, smoothstep(0.03, 0.15, px));
  // The signs dye what hangs round them, and from afar they keep it dark, or it would shine through the letters.
  if (stone > 0.5) { vec2 q = (vec2(abs(u), y) - vec2(16.0, 15.25)) / vec2(7.8, 2.1); float r = dot(q, q), near = exp(-mix(r * 1.5, r * r * 0.9, away)) * step(8.0, abs(u)); color = color * (1.0 - mix(0.72, 0.93, away) * near) + vec3(0.004, 0.10, 0.018) * near; }
  else { vec2 q = vec2(u - 5.0, y - 6.4) / vec2(7.0, 1.7); color += vec3(0.002, 0.045, 0.008) * exp(-dot(q, q)); }
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

export function storeCurtain(shared: Shared, clock: { value: number }): THREE.Mesh {
  const position: number[] = [], spot: number[] = [], length = (a: Spot, b: Spot): number => Math.hypot(b[0] - a[0], b[1] - a[1])
  /** `near` and `far`: how close either end of the panel is to the bright edge. */
  const panel = (a: Spot, b: Spot, [u0, u1]: Spot, [y0, y1]: Spot, d: number, kind: number, [near, far]: Spot = [0, 0]): void => {
    const at = frame(a, b), corners = [[u0, y0, near], [u1, y0, far], [u1, y1, far], [u0, y1, near]] as const
    for (const i of [0, 1, 2, 0, 2, 3] as const) { const [u, y, edge] = corners[i], [x, z] = at(u, d); position.push(x, y, z); spot.push(u, y, kind, edge) }
  }
  const whole = [DECK, FRONT + 0.12] as const, prow = length(PROW[0], PROW[1])
  const south = length(SOUTH[0], SOUTH[1]), beyond = [2 * SOUTH[1][0] - SOUTH[0][0], 2 * SOUTH[1][1] - SOUTH[0][1]] as const
  // From left to right as one looks at the corner. The wall over the Gran Vía is measured back from it.
  panel(SOUTH[1], beyond, [-south, -9], whole, 0.2, STONE)
  panel(SOUTH[1], beyond, [-9, 0.45], whole, 0.2, STONE, [0, 1])
  panel(PROW[0], PROW[1], [0, 1.2], whole, 0.45, GLASS, [1, 0.3])
  panel(PROW[0], PROW[1], [1.2, prow], whole, 0.45, GLASS, [0.3, 0])
  panel(PROW[1], NOTCH, [0, length(PROW[1], NOTCH)], whole, 0.2, GLASS, [0, 0.5])
  panel(NOTCH, LONG[0], [0, length(NOTCH, LONG[0]) + 0.2], whole, 0.2, STONE, [0.4, 1.05])
  panel(LONG[0], LONG[1], [-0.2, 9], whole, 0.2, STONE, [1.05, 0])
  panel(LONG[0], LONG[1], [9, length(LONG[0], LONG[1])], whole, 0.2, STONE)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aSpot', new THREE.Float32BufferAttribute(spot, 4))
  geometry.computeBoundingSphere()
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uClock: clock } }))
}
