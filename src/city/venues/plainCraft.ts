/** What one will ride in, seen from the city: a few painted sheets, lit by the street and by its own lamps. The fine one takes its place on the way in. */
import * as THREE from 'three'
import { WATER_LEVEL } from '../format'
import { COMMON, OUTPUT } from '../glsl'
import type { Shared } from '../materials'

type Point = readonly [number, number, number]

/** Sheets of points, each of its colour; the fourth number is how much snow lies on it. */
export class Sheets {
  private readonly position: number[] = []
  private readonly paint: number[] = []
  private readonly index: number[] = []
  net(across: number, along: number, colour: readonly [number, number, number, number], at: (u: number, v: number) => Point): void {
    const { position, paint, index } = this, from = position.length / 3
    for (let j = 0; j <= along; j += 1) for (let i = 0; i <= across; i += 1) { position.push(...at(i / across, j / along)); paint.push(...colour) }
    for (let j = 0; j < along; j += 1) for (let i = 0; i < across; i += 1) { const a = from + j * (across + 1) + i; index.push(a, a + 1, a + across + 2, a, a + across + 2, a + across + 1) }
  }
  /** A bar of so many sides. */
  bar(a: Point, b: Point, r: number, colour: readonly [number, number, number, number], sides = 5, end = r): void {
    const way = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), one = new THREE.Vector3(0, 1, 0.01).cross(way).normalize(), two = way.clone().cross(one)
    this.net(sides, 1, colour, (u, v) => { const t = u * Math.PI * 2, c = Math.cos(t) * (v ? end : r), s = Math.sin(t) * (v ? end : r), p = v ? b : a; return [p[0] + one.x * c + two.x * s, p[1] + one.y * c + two.y * s, p[2] + one.z * c + two.z * s] })
  }
  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('aPaint', new THREE.Float32BufferAttribute(this.paint, 4))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    return geometry
  }
}

const VERTEX = /* glsl */ `
attribute vec4 aPaint; // its colour, and how much of it is snow
uniform float uTime;
uniform float uLively;
varying vec3 vP;
varying vec3 vN;
varying vec4 vPaint;
void main() {
  vec3 p = position;
  #ifdef AFLOAT
  float t = uTime * uLively, a = 0.020 * sin(t * 1.05), c = cos(a), s = sin(a);
  p.yz = mat2(c, s, -s, c) * p.yz;
  p.y += 0.018 * sin(t * 0.83 + 1.0);
  #endif
  vec4 w = modelMatrix * vec4(p, 1.0);
  vP = w.xyz;
  vN = mat3(modelMatrix) * normal;
  vPaint = aPaint;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform vec4 uGlow; // the light of its own lamps on it, and how much of it there is
uniform float uCalls; // a hand is over it
varying vec3 vP;
varying vec3 vN;
varying vec4 vPaint;
void main() {
  #ifdef AFLOAT
  if (cameraPosition.y < ${WATER_LEVEL.toFixed(2)} && vP.y < ${WATER_LEVEL.toFixed(2)}) discard;
  #endif
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  if (dot(N, V) > 0.0) N = -N;
  float glass = step(vPaint.a, -0.5), edge = pow(1.0 - max(dot(-V, N), 0.0), 4.0);
  vec3 albedo = mix(vPaint.rgb, vec3(0.74, 0.80, 0.90), max(vPaint.a, 0.0) * uSnow * smoothstep(0.35, 0.8, N.y));
  vec3 light = uSkyLight * (0.75 + 0.4 * N.y) + streetLight(vP.xz).rgb * 0.42 * upWall(vP.y) + uGlow.rgb * (0.35 + 0.65 * uGlow.w + uCalls) * (0.65 + 0.35 * N.y);
  vec3 color = albedo * light + vec3(0.05, 0.06, 0.09) * (edge + glass * 0.35) + glass * vec3(1.0, 0.62, 0.30) * (0.018 + 0.55 * uCalls) * (1.0 - edge);
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`
/** `glow`: the colour of its own lamps. */
export function plainMaterial(shared: Shared, own: { uCalls: { value: number }; uLively: { value: number } }, glow: readonly [number, number, number, number], afloat = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: { ...shared, ...own, uGlow: { value: new THREE.Vector4(...glow) } } as unknown as Record<string, THREE.IUniform>, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, defines: afloat ? { AFLOAT: '' } : {} })
}

/** What burns before something when it calls: a glow that always faces whoever looks. `strong`: at rest, and called. */
export function callingGlow(uCalls: { value: number }, wide: number, tint: readonly [number, number, number], strong: readonly [number, number]): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uCalls, uWide: { value: wide }, uTint: { value: new THREE.Vector3(...tint) }, uStrong: { value: new THREE.Vector2(...strong) } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */ `
uniform float uWide;
varying vec2 vAt;
void main() {
  vAt = position.xy;
  vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  // No smaller than what can be seen, and before the thing, not in it.
  float wide = max(uWide, -p.z * 0.020);
  p.xyz *= 1.0 - uWide * 0.6 / max(length(p.xyz), uWide);
  gl_Position = projectionMatrix * (p + vec4(position.xy * wide, 0.0, 0.0));
}
`,
    fragmentShader: /* glsl */ `
uniform float uCalls;
uniform vec3 uTint;
uniform vec2 uStrong;
varying vec2 vAt;
void main() {
  float d = dot(vAt, vAt);
  gl_FragColor = vec4(uTint * mix(uStrong.x, uStrong.y, uCalls) * (exp(-d * 4.0) - 0.0183) * step(d, 1.0), 1.0);
${OUTPUT}
}
`,
  }))
  mesh.renderOrder = 9
  mesh.frustumCulled = false
  return mesh
}
