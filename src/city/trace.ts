/**
 * Lines of light: leds along a wire, a wall or the spokes of a wheel. Each keeps
 * its brightness however thin the distance makes it, which is what a lit avenue
 * has from the air and loose bulbs do not.
 */
import * as THREE from 'three'
import { GLINT, LEAST } from './glint'

export type Rgb = readonly [number, number, number]
export type At = readonly [number, number, number]
/** From one colour to the other and back: `pace` in radians a second, `edge` how sudden (0 a switch, 0.5 a wave). */
export interface Change { to: Rgb; pace: number; phase?: number; edge?: number }

const VERTEX = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec3 aOne;
attribute vec3 aTwo;
attribute vec4 aChange; // metres across, pace, phase, edge
uniform float uTime;
uniform float uHeight;
uniform float uFogDensity;
varying vec2 vAt;
varying vec3 vColor;
varying vec2 vCore;
${GLINT}
void main() {
  vec4 a = viewMatrix * modelMatrix * vec4(aFrom, 1.0), b = viewMatrix * modelMatrix * vec4(aTo, 1.0);
  const float NEAR = 0.3;
  if (a.z > -NEAR && b.z > -NEAR) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (a.z > -NEAR) a = mix(a, b, (-NEAR - a.z) / (b.z - a.z));
  if (b.z > -NEAR) b = mix(b, a, (-NEAR - b.z) / (a.z - b.z));
  vec4 A = projectionMatrix * a, B = projectionMatrix * b;
  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec2 way = (B.xy / B.w - A.xy / A.w) * vec2(aspect, 1.0);
  float span = length(way);
  vec2 along = span > 1e-5 ? way / span : vec2(1.0, 0.0);
  bool dot_ = distance(aFrom, aTo) < 0.001;
  vec4 P = mix(A, B, position.x);
  float half_ = aChange.x * 0.25 * projectionMatrix[1][1] * uHeight / P.w;
  float shown = clamp(half_, ${LEAST / 2}, 160.0), share = min(1.0, half_ / shown);
  vCore = middleOf(half_ * 2.0, shown * 2.0, 22.0, !dot_);
  vAt = vec2(dot_ ? position.x * 2.0 - 1.0 : 0.0, position.y);
  vec2 push = (vec2(-along.y, along.x) * vAt.y + along * vAt.x) * shown;
  P.xy += push * 2.0 / (uHeight * vec2(aspect, 1.0)) * P.w;
  gl_Position = P;
  float t = smoothstep(0.499 - aChange.w, 0.501 + aChange.w, 0.5 + 0.5 * sin(uTime * aChange.y + aChange.z));
  vColor = mix(aOne, aTwo, t) * share * (dot_ ? share : 1.0) * exp(-P.w * uFogDensity * 0.8);
}
`
const FRAGMENT = /* glsl */ `
uniform float uHot; // how white the middle burns
varying vec2 vAt;
varying vec3 vColor;
varying vec2 vCore;
void main() {
  float r = length(vAt);
  if (r >= 1.0) discard;
  float core = exp(-r * r * vCore.x) * vCore.y, halo = (1.0 - r) * (1.0 - r);
  gl_FragColor = vec4(vColor * (core + halo * 0.16) + vec3(core * uHot * max(vColor.r, max(vColor.g, vColor.b))), 1.0);
  #include <colorspace_fragment>
}
`
const FLOATS = 16

export function traceMaterial(shared: Record<string, THREE.IUniform>, hot = 0.16): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uHot: { value: hot } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  })
}

export class Trace {
  private readonly chunks = new Map<string, number[]>()
  /** `chunk`: how many metres of city go in one piece, so that what is behind the eye is not drawn. */
  constructor(private readonly chunk = 512) {}

  line(a: At, b: At, colour: Rgb, across: number, change?: Change): void {
    const key = `${Math.floor(a[0] / this.chunk)},${Math.floor(a[2] / this.chunk)}`
    let chunk = this.chunks.get(key)
    if (!chunk) this.chunks.set(key, (chunk = []))
    chunk.push(...a, ...b, ...colour, ...(change?.to ?? colour), across, change?.pace ?? 0, change?.phase ?? 0, change?.edge ?? 0.5)
  }
  dot(p: At, colour: Rgb, across: number, change?: Change): void { this.line(p, p, colour, across, change) }
  path(points: readonly At[], colour: Rgb, across: number, change?: (i: number) => Change): void {
    for (let i = 0; i + 1 < points.length; i += 1) this.line(points[i]!, points[i + 1]!, colour, across, change?.(i))
  }

  build(material: THREE.Material): THREE.Group {
    const group = new THREE.Group()
    for (const chunk of this.chunks.values()) {
      const geometry = new THREE.InstancedBufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3))
      geometry.setIndex([0, 1, 2, 0, 2, 3])
      const rows = new THREE.InstancedInterleavedBuffer(new Float32Array(chunk), FLOATS)
      for (const [name, size, at] of [['aFrom', 3, 0], ['aTo', 3, 3], ['aOne', 3, 6], ['aTwo', 3, 9], ['aChange', 4, 12]] as const) geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(rows, size, at))
      geometry.instanceCount = chunk.length / FLOATS
      const box = (geometry.boundingBox = new THREE.Box3()), p = new THREE.Vector3()
      for (let i = 0; i < chunk.length; i += FLOATS) for (const o of [0, 3]) box.expandByPoint(p.set(chunk[i + o]!, chunk[i + o + 1]!, chunk[i + o + 2]!))
      geometry.boundingSphere = box.expandByScalar(2).getBoundingSphere(new THREE.Sphere())
      const mesh = new THREE.Mesh(geometry, material)
      mesh.matrixAutoUpdate = false
      mesh.renderOrder = 10
      group.add(mesh)
    }
    return group
  }
}

/** Points along an arc in the plane of `u` (across, x and z) and up. */
export function arc(centre: At, u: readonly [number, number], radius: number, from: number, to: number, steps: number): At[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps
    return [centre[0] + u[0] * Math.cos(a) * radius, centre[1] + Math.sin(a) * radius, centre[2] + u[1] * Math.cos(a) * radius] as const
  })
}
/** A wire that sags between two points, with a lamp every so many metres. */
export function strand(trace: Trace, a: At, b: At, every: number, size = 0.7, wire: Rgb = [1.35, 0.8, 0.3], lamp: Rgb = [1.15, 1.05, 0.88]): void {
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / every))
  const at = (i: number): At => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.4 * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * t] }
  trace.path(Array.from({ length: n + 1 }, (_, i) => at(i)), [wire[0] * size * 0.36, wire[1] * size * 0.36, wire[2] * size * 0.36], size * 0.14)
  for (let i = 0; i <= n; i += 1) trace.dot(at(i), lamp, size)
}
