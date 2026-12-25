/**
 * The courts and pools of the neighbourhoods and schools, from the map: each one a sheet laid on the ground with its own
 * paint, its lines to measure, and, where somebody plays at night, the lamps on.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import type { Pitch } from './format'
import { COMMON, OUTPUT } from './glsl'
import { spill } from './spill'
import { type Rgb, Trace, traceMaterial } from './trace'

const VERTEX = /* glsl */ `
attribute vec2 aOn;
attribute vec4 aCourt;
varying vec3 vP;
varying vec2 vOn;
flat varying vec4 vCourt;
void main() {
  vP = position;
  vOn = aOn;
  vCourt = aCourt;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`

const FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec2 vOn; // metres from the middle, along and across
flat varying vec4 vCourt; // half length, half width, sport, seed; the seed over one, lit
float px;
/** A line of paint five to ten centimetres wide; thinner than a pixel, it pales. */
float line(float d, float wide) { float w = max(wide, px * 0.55); return smoothstep(w + px * 0.6, w - px * 0.6, abs(d)) * min(1.0, wide / w * 1.6); }
float box(vec2 p, vec2 h, float wide) { vec2 d = abs(p) - h; return line(max(d.x, d.y), wide); }
float ring(vec2 p, float r, float wide) { return line(length(p) - r, wide); }
void main() {
  vec3 V = vP - cameraPosition;
  float far = length(V), sport = mod(vCourt.z, 10.0), coat = floor(vCourt.z / 20.0), one = fract(vCourt.w), lit = step(1.0, vCourt.w);
  px = far * 0.001 / max(0.25, abs(V.y) / far);
  vec2 p = vOn, h = vCourt.xy, edge = h - abs(p), q = vec2(h.x - abs(p.x), p.y);
  bool turf = mod(vCourt.z, 20.0) > 9.5;
  float mark = 0.0;
  vec3 paint = coat < 0.5 ? vec3(0.155, 0.15, 0.142) : coat < 1.5 ? vec3(0.215, 0.062, 0.036) : coat < 2.5 ? vec3(0.045, 0.115, 0.07) : coat < 3.5 ? vec3(0.028, 0.085, 0.21) : vec3(0.20, 0.155, 0.10);
  if (sport < 0.5) {
    if (turf) paint = vec3(0.042, 0.105, 0.035) * (0.86 + 0.28 * step(0.5, fract(p.x / 11.0)));
    float k = clamp(h.x / 50.0, 0.4, 1.0), m = min(1.6, h.y * 0.08);
    vec2 f = h - m;
    if (max(abs(p.x) - f.x, abs(p.y) - f.y) < 0.4) {
      mark = max(box(p, f, 0.06), max(line(p.x, 0.06), ring(p, k > 0.55 ? 9.15 * k : 3.0, 0.06)));
      vec2 g = vec2(f.x - abs(p.x), p.y);
      if (k > 0.55) mark = max(mark, max(box(g, vec2(16.5, 20.15) * k, 0.06), box(g, vec2(5.5, 9.16) * k, 0.06)));
      else mark = max(mark, line(length(vec2(g.x, max(abs(g.y) - 1.5, 0.0))) - 6.0, 0.05));
    }
  } else if (sport < 1.5) {
    bool clay = coat > 0.5 && coat < 1.5;
    vec2 f = vec2(11.885, 5.485) * min(1.0, min(h.x / 13.5, h.y / 6.6));
    bool inside = all(lessThan(abs(p), f));
    if (!inside && !clay) paint *= one < 0.5 ? vec3(0.62) : vec3(1.3, 1.2, 0.9);
    if (abs(p.x) < f.x + 0.1 && abs(p.y) < f.y + 0.1) {
      mark = max(box(p, f, 0.04), line(abs(p.y) - f.y * 0.75, 0.03));
      if (abs(p.y) < f.y * 0.75) mark = max(mark, max(line(abs(p.x) - f.x * 0.538, 0.03), abs(p.x) < f.x * 0.538 ? line(p.y, 0.03) : 0.0));
    }
  } else if (sport < 2.5) {
    mark = max(line(abs(p.x) - 6.95 * h.x / 10.0, 0.03), abs(p.x) < 6.95 * h.x / 10.0 ? line(p.y, 0.03) : 0.0);
  } else if (sport < 3.5) {
    vec2 f = h - min(1.2, h.y * 0.09), g = vec2(f.x - abs(p.x), p.y);
    if (max(abs(p.x) - f.x, abs(p.y) - f.y) < 0.3) {
      if (one < 0.7 && g.x < 5.8 && g.x > 0.0 && abs(g.y) < 2.45) paint *= 1.8;
      mark = max(max(box(p, f, 0.04), line(p.x, 0.04)), max(ring(p, 1.8, 0.04), max(box(g, vec2(5.8, 2.45), 0.04), ring(g - vec2(1.575, 0.0), 6.75, 0.04))));
    }
  } else paint = sport < 4.5 ? vec3(0.34, 0.27, 0.18) : vec3(0.19, 0.185, 0.18);
  // Nobody paints lines on bare earth.
  if (coat > 3.5) mark *= 0.25;
  float broad = fbm(vP.xz * 0.085 + 3.0), worn = fbm(vP.xz * 0.9 + 5.0);
  vec3 albedo = paint * (0.74 + 0.36 * broad + 0.24 * (worn - 0.5));
  if (turf && px < 0.1) albedo *= 1.0 + 0.5 * (noise(vP.xz * 5.3) - 0.5);
  albedo = mix(albedo, vec3(0.56, 0.57, 0.56) * (0.75 + 0.4 * worn), mark * 0.85);
  // Swept where they play; where nobody does, the snow stays.
  vec4 lie = lain(vP.xz * 0.62, (lit > 0.5 ? 0.80 : 0.52) - 1.1 * (broad - 0.5) - 0.22 * smoothstep(1.6, 0.0, min(edge.x, edge.y)), px);
  float cover = lie.x * 0.88 * uSnow;
  albedo = mix(albedo, vec3(0.70, 0.74, 0.82) * lie.z, cover);
  vec4 m = streetLight(vP.xz);
  vec3 light = m.rgb * 0.95 + uSkyLight * m.a * 0.95;
  vec3 color = albedo * light;
  float wet = (1.0 - cover) * (turf ? 0.0 : 0.6) * smoothstep(0.55, 0.66, fbm(vP.xz * 0.17 + 9.0));
  color += wet * uSkyLight * m.a * 0.12;
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** Water nobody swims in until June: dark, still, with the sky on it and snow on its rim. */
const POOL = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec2 vOn; // metres in from the edge
flat varying vec4 vCourt;
void main() {
  vec3 V = normalize(vP - cameraPosition);
  float far = length(vP - cameraPosition), one = fract(vCourt.w), lit = step(1.0, vCourt.w);
  vec4 m = streetLight(vP.xz);
  vec3 light = m.rgb * 0.9 + uSkyLight * m.a;
  float rim = smoothstep(0.45, 0.35, vOn.x), slow = noise(vP.xz * 0.9 + uTime * 0.12) - 0.5;
  vec3 water = vec3(0.012, 0.085, 0.105) * light * 2.2 + lit * vec3(0.03, 0.42, 0.50) * (0.62 + 0.5 * slow) * smoothstep(-1.0, 3.0, vOn.x);
  water += uSkyLight * m.a * (0.05 + 0.75 * pow(1.0 - abs(V.y), 4.0)) + m.rgb * 0.05 * (1.0 + slow);
  vec3 stone = mix(vec3(0.36, 0.34, 0.31), vec3(0.72, 0.76, 0.84), uSnow * smoothstep(0.38, 0.52, fbm(vP.xz * 0.4 + one * 9.0))) * light;
  gl_FragColor = vec4(air(mix(water, stone, rim), vP), 1.0);
${OUTPUT}
}
`

const seed = (x: number, z: number): number => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s) }
const inside = (x: number, z: number, ring: readonly (readonly number[])[]): number => ring.reduce((near, a, i) => {
  const b = ring[(i + 1) % ring.length]!, dx = b[0]! - a[0]!, dz = b[1]! - a[1]!, t = Math.max(0, Math.min(1, ((x - a[0]!) * dx + (z - a[1]!) * dz) / (dx * dx + dz * dz || 1)))
  return Math.min(near, Math.hypot(x - a[0]! - dx * t, z - a[1]! - dz * t))
}, 99)

/** Sheets of corners with what the shader wants to know of each. */
class Sheet {
  readonly position: number[] = []
  readonly on: number[] = []
  readonly court: number[] = []
  corner(x: number, y: number, z: number, u: number, v: number, court: readonly number[]): void {
    this.position.push(x, y, z)
    this.on.push(u, v)
    this.court.push(...court)
  }
  build(material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('aOn', new THREE.Float32BufferAttribute(this.on, 2))
    geometry.setAttribute('aCourt', new THREE.Float32BufferAttribute(this.court, 4))
    const mesh = new THREE.Mesh(geometry, material)
    mesh.matrixAutoUpdate = false
    return mesh
  }
}

/** Who still has the lamps on: the big ones more often than the one behind a school. */
export const isLit = ([sport, x, z, , , l, w]: Pitch): boolean => sport % 10 < 4 && seed(x, z) < (l * w > 700 ? 0.55 : sport % 10 === 2 ? 0.45 : 0.16)

export function buildCourts({ data, shared, small }: ExtraHost): Extra {
  const object = new THREE.Group(), ground = new Sheet(), water = new Sheet(), masts = new Trace(small ? Infinity : 1024), { pitches = [], pools = [] } = data.index
  object.name = 'courts'
  const GREY: Rgb = [0.03, 0.032, 0.036], LAMP: Rgb = [2.4, 2.6, 2.9], FLOOD: Rgb = [0.40, 0.43, 0.46], MIDDLE: Rgb = [0.52, 0.56, 0.60]
  for (const pitch of pitches) {
    const [sport, x, z, ux, uz, l, w] = pitch, lit = isLit(pitch), court = [l, w, sport, seed(z, x) * 0.98 + (lit ? 1 : 0)]
    const at = (u: number, v: number): [number, number] => [x + ux * u - uz * v, z + uz * u + ux * v]
    for (const [su, sv] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]] as const) {
      const [cx, cz] = at(su * l, sv * w)
      ground.corner(cx, 0.05, cz, su * l, sv * w, court)
    }
    if (!lit) continue
    // The four are pointed at the middle. All of it on the map of the streets' light, so that it falls past the line, on the pavement and the walls next door.
    spill(data.light, [x, z], l * 1.3, MIDDLE)
    const tall = l * w > 700 ? 13 : 7
    for (const su of [-0.62, 0.62]) for (const sv of [-1.04, 1.04]) {
      const [mx, mz] = at(su * l, sv * w)
      masts.line([mx, 0, mz], [mx, tall, mz], GREY, 0.16)
      masts.dot([mx, tall, mz], LAMP, l * w > 700 ? 1.5 : 0.8)
      spill(data.light, [mx, mz], tall * 2.3, FLOOD)
    }
  }
  for (const ring of pools) {
    const shape = ring.map(([x, z]) => new THREE.Vector2(x, z)), [x0, z0] = ring[0]!, court = [0, 0, 0, seed(x0, z0) * 0.98 + (seed(z0, x0) < 0.2 ? 1 : 0)]
    const middle = shape.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(shape.length), deep = inside(middle.x, middle.y, ring)
    // Cut from its own middle, so that how far in it is can be told across the sheet.
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]!, turn = (b[0] - a[0]) * (middle.y - a[1]) - (b[1] - a[1]) * (middle.x - a[0])
      const [p, q] = turn > 0 ? [b, a] : [a, b]
      water.corner(p[0], 0.06, p[1], 0, 0, court)
      water.corner(q[0], 0.06, q[1], 0, 0, court)
      water.corner(middle.x, 0.06, middle.y, deep, 0, court)
    })
  }
  const lift = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }
  if (ground.position.length) object.add(ground.build(new THREE.ShaderMaterial({ uniforms: shared, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, ...lift })))
  if (water.position.length) object.add(water.build(new THREE.ShaderMaterial({ uniforms: shared, vertexShader: VERTEX, fragmentShader: POOL, side: THREE.DoubleSide, ...lift })))
  object.add(masts.build(traceMaterial(shared, 0.04)))
  return { object }
}
