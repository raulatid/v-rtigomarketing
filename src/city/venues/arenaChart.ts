/**
 * A case's own figures as a thing of light: glass prisms, a ribbon on its
 * strings, a wall or a wheel, standing on the plinth before its slab. Built
 * once per case at 4.4 by 1.76 metres; the shader makes it grow.
 */
import * as THREE from 'three'
import type { CaseChart } from '../../content/types'
import { COMMON, OUTPUT } from '../glsl'
import type { Light } from './arenaLight'

export const CHART = { w: 4.4, h: 1.76 } as const
/** What the plinth says under it: words at their place along it, from -1 to 1. */
export interface Mark { at: number; text: string; value?: string; /** Shade of the piece it names. */ tone?: number }
export interface Sculpture { geometry: THREE.BufferGeometry; wheel: boolean; marks: Mark[] }

type V3 = readonly [number, number, number]
/** Kinds of light: the glass of a body, what burns at its end, and the glow under a line. */
const GLASS = 0, HOT = 1, VEIL = 2
class Glass {
  private readonly at: number[] = []
  private readonly normal: number[] = []
  /** Turn to grow, kind, share of its height, shade. */
  private readonly mark: number[] = []
  /** Metres to each of the four sides of its face: where the light gathers. */
  private readonly rim: number[] = []
  face(a: V3, b: V3, c: V3, d: V3, turns: readonly [number, number], kind: number, tone = 1, rim: readonly [number, number] | null = null, top: number = CHART.h): void {
    const u = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...d).sub(new THREE.Vector3(...a)), n = u.clone().cross(v).normalize()
    const [w, h] = rim ?? [9, 9]
    const corners = [[a, turns[0], [0, w, 0, h]], [b, turns[1], [w, 0, 0, h]], [c, turns[1], [w, 0, h, 0]], [d, turns[0], [0, w, h, 0]]] as const
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [p, turn, sides] = corners[k]!
      this.at.push(...p)
      this.normal.push(n.x, n.y, n.z)
      this.mark.push(turn, kind, p[1] / top, tone)
      this.rim.push(...(rim ? sides : [9, 9, 9, 9]))
    }
  }
  box(x: number, w: number, y0: number, y1: number, d: number, turn: number, kind: number, z = 0): void {
    const [l, r, f, b] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2], t = [turn, turn] as const, side = [w, y1 - y0] as const, deep = [d, y1 - y0] as const
    // From the back to the front, as they are laid one over another.
    this.face([r, y0, b], [l, y0, b], [l, y1, b], [r, y1, b], t, kind, 1, side, y1)
    this.face([l, y0, b], [l, y0, f], [l, y1, f], [l, y1, b], t, kind, 1, deep, y1)
    this.face([r, y0, f], [r, y0, b], [r, y1, b], [r, y1, f], t, kind, 1, deep, y1)
    this.face([l, y1, f], [r, y1, f], [r, y1, b], [l, y1, b], t, kind, 1, [w, d], y1)
    this.face([l, y0, f], [r, y0, f], [r, y1, f], [l, y1, f], t, kind, 1, side, y1)
  }
  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    for (const [name, data, size] of [['position', this.at, 3], ['normal', this.normal, 3], ['aMark', this.mark, 4], ['aRim', this.rim, 4]] as const) geometry.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(data), size))
    return geometry
  }
}

const SPANISH = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })
export const spanish = (n: number): string => SPANISH.format(n)

/** A curve through every value that never goes past them: what lies between two months is not made up. */
function between(values: readonly number[]): (x: number) => number {
  const n = values.length, slope = values.slice(1).map((v, i) => v - values[i]!)
  const tangent = values.map((_, i) => { const a = slope[i - 1] ?? slope[0]!, b = slope[i] ?? slope[n - 2]!; return a * b <= 0 ? 0 : (2 * a * b) / (a + b) })
  return (x) => {
    const i = Math.min(n - 2, Math.max(0, Math.floor(x))), t = x - i, u = 1 - t
    return values[i]! * (1 + 2 * t) * u * u + tangent[i]! * t * u * u + values[i + 1]! * t * t * (3 - 2 * t) - tangent[i + 1]! * t * t * u
  }
}

export function sculpt(chart: CaseChart): Sculpture {
  const g = new Glass(), { w: W, h: H } = CHART, { type, labels } = chart, values = chart.values.map((v) => Math.max(0, v)), n = values.length
  if (type === 'donut') return wheel(g, values, labels ?? [])
  const most = Math.max(...values, 1e-6)
  if (type === 'bars' || n < 2) {
    const slot = W / n, wide = Math.min(slot * 0.62, 0.72), deep = Math.min(wide, 0.6)
    values.forEach((v, i) => {
      const x = -W / 2 + (i + 0.5) * slot, y = Math.max(0.03, (v / most) * H), turn = i / Math.max(1, n - 1)
      g.box(x, wide, 0, y, deep, turn, GLASS)
      g.face([x - wide / 2, y, deep / 2], [x + wide / 2, y, deep / 2], [x + wide / 2, y, -deep / 2], [x - wide / 2, y, -deep / 2], [turn, turn], HOT, 0.55, null, y)
    })
    return { geometry: g.build(), wheel: false, marks: values.map((v, i) => ({ at: ((i + 0.5) / n) * 2 - 1, text: labels?.[i] ?? '', value: spanish(v) })) }
  }
  // From its own least to its own most, as the page's panel draws it: the shape is what is told.
  const least = Math.min(...values), curve = between(values), steps = (n - 1) * 7, depth = 0.5
  const point = (x: number): readonly [number, number] => [-W / 2 + (x / (n - 1)) * W, H * (0.16 + 0.84 * ((curve(x) - least) / Math.max(1e-6, most - least)))]
  for (let k = 0; k < steps; k += 1) {
    const a = (k / steps) * (n - 1), b = ((k + 1) / steps) * (n - 1), [xa, ya] = point(a), [xb, yb] = point(b), t = [k / steps, (k + 1) / steps] as const
    const F = depth / 2, r = 0.02
    // The ribbon, and the two wires along its edges.
    g.face([xa, ya, F], [xb, yb, F], [xb, yb, -F], [xa, ya, -F], t, GLASS, 1.5)
    for (const z of [F, -F]) {
      const tone = z > 0 ? 1 : 0.5
      g.face([xa, ya - r, z], [xb, yb - r, z], [xb, yb + r, z], [xa, ya + r, z], t, HOT, tone)
      g.face([xa, ya, z + r], [xb, yb, z + r], [xb, yb, z - r], [xa, ya, z - r], t, HOT, tone)
    }
    for (const z of type === 'area' ? [F, 0, -F] : [F]) g.face([xa, 0, z], [xb, 0, z], [xb, yb, z], [xa, ya, z], t, VEIL, type === 'area' ? 1.35 : 0.5, null)
  }
  // A string from each value down to the stone, and a bead where it is tied.
  values.forEach((_, i) => {
    const [x, y] = point(i), t = i / (n - 1)
    for (const z of [depth / 2, -depth / 2]) g.box(x, 0.016, 0, y, 0.016, t, HOT, z)
    for (let k = 0; k < 4; k += 1) {
      const rim = (j: number): V3 => { const a = (j / 8) * Math.PI * 2; return [x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, depth / 2 + 0.03] }
      g.face([x, y, depth / 2 + 0.03], rim(k * 2), rim(k * 2 + 1), rim(k * 2 + 2), [t, t], HOT)
    }
  })
  const ends = [0, n - 1].map((i): Mark => ({ at: i ? 1 : -1, text: labels?.[i] ?? '', value: spanish(chart.values[i]!) }))
  return { geometry: g.build(), wheel: false, marks: ends }
}

/** Shares of a whole, one shade each of the same colour, clockwise from the top. */
function wheel(g: Glass, values: readonly number[], labels: readonly string[]): Sculpture {
  const total = values.reduce((a, b) => a + b, 0) || 1, middle = CHART.h * 0.54, R = CHART.h * 0.5, r = R * 0.6, d = 0.24
  const tone = (i: number): number => Math.max(0.15, 1.35 * 0.52 ** i)
  let from = 0
  values.forEach((v, i) => {
    const to = from + v / total, gap = Math.min(0.006, (to - from) / 4), a = from + gap, b = to - gap, steps = Math.max(2, Math.ceil((b - a) * 72)), arc = (b - a) * Math.PI * 2 * R
    const at = (share: number, radius: number, z: number): V3 => { const w = share * Math.PI * 2; return [Math.sin(w) * radius, middle + Math.cos(w) * radius, z] }
    for (let k = 0; k < steps; k += 1) {
      const p = a + ((b - a) * k) / steps, q = a + ((b - a) * (k + 1)) / steps, t = [p, q] as const
      g.face(at(p, r, d), at(q, r, d), at(q, R, d), at(p, R, d), t, GLASS, tone(i) * 1.9)
      g.face(at(p, R, d), at(q, R, d), at(q, R, -d), at(p, R, -d), t, GLASS, tone(i))
      g.face(at(p, r, -d), at(q, r, -d), at(q, r, d), at(p, r, d), t, GLASS, tone(i))
      for (const radius of [r, R]) g.face(at(p, radius - 0.012, d + 0.004), at(q, radius - 0.012, d + 0.004), at(q, radius + 0.012, d + 0.004), at(p, radius + 0.012, d + 0.004), t, HOT, 0.35 + 0.5 * tone(i))
    }
    for (const e of [a, b]) g.face(at(e, r, -d), at(e, r, d), at(e, R, d), at(e, R, -d), [e, e], GLASS, tone(i) * 1.4, [d * 2, Math.min(arc, R - r)])
    from = to
  })
  return { geometry: g.build(), wheel: true, marks: values.map((v, i) => ({ at: 0, text: labels[i] ?? '', value: `${spanish(Math.round((v / total) * 1000) / 10)} %`, tone: tone(i) / 1.35 })) }
}

const VERTEX = /* glsl */ `
attribute vec4 aMark;
attribute vec4 aRim;
uniform float uGrow;
uniform float uWheel;
varying vec3 vP;
varying vec3 vN;
varying vec4 vMark;
varying vec4 vRim;
varying float vFresh;
void main() {
  float x = clamp(uGrow * 1.75 - aMark.x * 0.75, 0.0, 1.0), y = 1.0 - x;
  // Up past its height and back, once.
  float g = uWheel > 0.5 ? 1.0 : 1.0 - y * y * y * (1.0 - 2.2 * x);
  vec3 p = position;
  p.y *= g;
  vFresh = 1.0 - x;
  vec4 at = modelMatrix * vec4(p, 1.0);
  vP = at.xyz;
  vN = mat3(modelMatrix) * normal;
  vMark = aMark;
  vRim = aRim;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform float uGrow;
uniform float uWheel;
uniform float uPower;
uniform vec3 uTint;
varying vec3 vP;
varying vec3 vN;
varying vec4 vMark;
varying vec4 vRim;
varying float vFresh;
void main() {
  if (uWheel > 0.5 ? vMark.x > uGrow * 1.02 : vFresh > 0.999) discard;
  vec3 V = normalize(cameraPosition - vP);
  float face = abs(dot(normalize(vN), V)), h = vMark.z;
  float side = min(min(vRim.x, vRim.y), min(vRim.z, vRim.w)), px = fwidth(side) + 0.0001;
  float rim = 1.0 - smoothstep(0.012, 0.022 + px, side);
  vec3 hot = mix(uTint, vec3(1.0), 0.5);
  vec3 c;
  float a;
  if (vMark.y < 0.5) { c = uTint * (0.16 + 0.5 * h * h + 0.4 * pow(1.0 - face, 2.0)) * vMark.w + hot * rim * 1.1; a = max(0.62, rim); }
  else if (vMark.y < 1.5) { c = hot * 2.0 * vMark.w; a = 1.0; }
  else { c = uTint * (0.03 + 0.5 * h * h) * vMark.w; a = 0.35; }
  // Whatever is still climbing burns brighter.
  c *= (1.0 + 1.4 * vFresh) * max(uPower, 1.0);
  gl_FragColor = vec4(c, 1.0);
${OUTPUT}
  gl_FragColor = vec4(gl_FragColor.rgb, a) * min(uPower, 1.0);
}
`
export const chartMaterial = (light: Light): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERTEX, fragmentShader: FRAGMENT,
  uniforms: { ...light, uGrow: { value: 0 }, uWheel: { value: 0 }, uPower: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } },
})
