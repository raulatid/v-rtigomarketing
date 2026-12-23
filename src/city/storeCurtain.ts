/** The curtain of white lamps of the department store: flat panels that one shader dresses. */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import { CURTAIN, DECK, FRONT, LONG, NOTCH, PROW } from './landmarks/storePlan'
import type { Shared } from './materials'
import { frame } from './storeStage'

type Spot = readonly [number, number]
/** What each panel is. The curtain is thin over the corner's dark panels, close along the avenue and almost solid on the edge between them. */
const THIN = 0, CLOSE = 1, SOLID = 2

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // metres along the wall and up it, which panel it is, and how near its bright edge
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
/** One lamp to a cell, anywhere in it and of any strength; one on average, whatever the size of the cell. */
float lamps(vec2 p, float cell, float px) {
  vec2 c = floor(p / cell), at = (fract(p / cell) - 0.18 - 0.64 * vec2(hash2(c), hash2(c + 19.0))) * cell;
  float seed = hash2(c + 7.0), r = cell * (0.12 + 0.12 * seed), R = max(r, px * 0.62);
  float twinkle = 0.8 + 0.2 * sin(uClock * (0.7 + 2.0 * seed) + seed * 50.0);
  return exp(-dot(at, at) / (R * R)) * r * r / (R * R) * (0.10 + 5.2 * seed * seed * seed * seed) * twinkle * 6.6;
}
/**
 * Thousands of them, as snow that shines. Further away the grain is a coarser one that does not move, and flatter, so that
 * it neither boils nor turns into a grey board.
 */
float glitter(vec2 p, float cell, float px) {
  float level = max(0.0, log2(px * 2.4 / cell)), low = exp2(floor(level)) * cell, t = level - floor(level);
  float near = lamps(p, low, px) + lamps(p.yx * 1.31 + 5.0, low, px), next = lamps(p, low * 2.0, px) + lamps(p.yx * 1.31 + 5.0, low * 2.0, px);
  return mix(1.0, mix(near, next, smoothstep(0.0, 1.0, t)) * 0.5, max(0.42, pow(0.8, level)));
}
void main() {
  float u = vSpot.x, y = vSpot.y, px = max(fwidth(u), fwidth(y));
  vec3 color;
  {
    vec3 white = vec3(0.93, 1.0, 0.98);
    float edge = vSpot.z, patches = 0.72 + 0.56 * noise(vec2(u * 0.55, y * 0.16) + vKind * 9.0);
    if (vKind < 0.5) {
      // Over dark panels, whose joints one still makes out, and a brighter string on every upright.
      float fine = 1.0 - smoothstep(0.12, 0.5, px), upright = abs(fract(u / 0.98) - 0.5) * 0.98, level = abs(fract((y - ${DECK.toFixed(1)}) / 2.75) - 0.5) * 2.75;
      float bright = exp(-pow((0.49 - upright) / max(0.05, px * 0.7), 2.0)) * min(1.0, 0.05 / px);
      color = vec3(0.012, 0.017, 0.022) * (0.7 + 0.6 * noise(floor(vec2(u / 0.98, y / 1.375)) * 3.7));
      color += vec3(0.05, 0.06, 0.065) * fine * smoothstep(1.345, 1.36, level);
      color += white * glitter(vec2(u, y), 0.13, px) * (0.06 + 0.075 * patches + 0.5 * edge * edge * edge);
      color += white * bright * 0.34 * glitter(vec2(u * 0.4, y), 0.12, px);
      { vec2 q = vec2(u - 5.0, y - 6.4) / vec2(7.0, 1.7); color += vec3(0.002, 0.045, 0.008) * exp(-dot(q, q)); }
    } else {
      float full = vKind < 1.5 ? 0.25 + 0.16 * patches + 0.55 * edge * edge : 1.0 + 0.4 * edge;
      // Hung string by string: some fuller, and between them the glow they leave on the wall.
      float string = 0.55 + 0.9 * noise(vec2(u * 2.1, y * 0.09)) * noise(vec2(u * 0.5 + 4.0, 1.0)) * 2.0;
      color = white * (full * glitter(vec2(u, y), 0.115, px) * mix(string, 1.0, smoothstep(0.05, 0.3, px)) + full * full * 0.3 + 0.10 * string);
      // The sign dyes what hangs round it.
      if (vKind < 1.5 && u > 8.0) { vec2 q = (vec2(u, y) - vec2(16.0, 15.6)) / vec2(7.4, 1.9); color = mix(color, vec3(0.012, 0.34, 0.06), 0.62 * exp(-dot(q, q) * 1.5)); }
    }
  }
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
  panel(PROW[0], PROW[1], [0, 0.55], whole, 0.46, CLOSE, [1, 1])
  panel(PROW[0], PROW[1], [0.55, prow], whole, 0.45, THIN, [0.35, 0])
  panel(PROW[1], NOTCH, [0, length(PROW[1], NOTCH)], whole, 0.2, THIN, [0, 0.5])
  panel(NOTCH, LONG[0], [0, length(NOTCH, LONG[0]) + 0.2], whole, 0.2, SOLID, [0.3, 1])
  panel(LONG[0], LONG[1], [-0.2, 9], whole, 0.2, CLOSE, [1.15, 0])
  panel(LONG[0], LONG[1], [9, CURTAIN], whole, 0.2, CLOSE)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aSpot', new THREE.Float32BufferAttribute(spot, 4))
  geometry.computeBoundingSphere()
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uClock: clock } }))
}
