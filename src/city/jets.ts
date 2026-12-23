/**
 * The water of the fountains: a strip for each jet that always faces the eye,
 * two dozen triangles, where the shader makes the drops that climb, open at the
 * top and come down round them.
 */
import * as THREE from 'three'
import type { Materials } from './materials'
import { type Spout, spouts } from './spouts'

const STEPS = 10, CHUNK = 256
const VERTEX = /* glsl */ `
attribute vec4 aFoot; // the nozzle, and how high it goes
attribute vec4 aThrow; // how far it lands, its width and its seed
uniform float uHeight;
uniform float uFogDensity;
varying vec3 vAt; // across, from the nozzle to the end, metres of water
varying vec3 vJet; // height, seed, whether it is an arc
varying float vShare;
void main() {
  float t = position.x, h = aFoot.w, arc = step(0.01, dot(aThrow.xy, aThrow.xy));
  vec3 p = aFoot.xyz + vec3(aThrow.x * t, h * mix(t, 4.0 * t * (1.0 - t) - 0.12 * t * t, arc), aThrow.y * t);
  vec3 way = normalize(vec3(aThrow.x, h * mix(1.0, 4.0 - 8.24 * t, arc), aThrow.y)), eye = p - cameraPosition;
  vec3 side = normalize(cross(way, eye));
  float half_ = aThrow.z * 0.5 * mix(1.0, 0.45 + 1.6 * t, arc);
  float far = length(eye), pixel = far * 2.0 / (projectionMatrix[1][1] * uHeight), shown = max(half_, pixel * 0.8);
  vShare = half_ / shown * exp(-far * uFogDensity * 0.8);
  vAt = vec3(position.y, t, h * mix(t, 2.2 * t, arc));
  vJet = vec3(h, aThrow.w, arc);
  gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.y * shown, 1.0);
}
`
const FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec3 vAt;
varying vec3 vJet;
varying float vShare;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float drops(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
void main() {
  float s = vAt.x, t = vAt.y, m = vAt.z, seed = vJet.y * 37.0, water;
  if (vJet.z > 0.5) {
    // A thread that goes to pieces as it falls.
    float thread = 1.0 - smoothstep(0.35, 1.0, abs(s));
    water = thread * mix(0.75, smoothstep(0.42, 0.62, drops(vec2(s * 1.5 + seed, m * 9.0 - uTime * 11.0))), smoothstep(0.25, 0.75, t));
  } else {
    float climb = drops(vec2(s * 3.0 + seed, m * 3.4 - uTime * 6.5)), top = 1.0 - smoothstep(0.78, 1.0, t + 0.16 * (climb - 0.5));
    float core = (1.0 - smoothstep(0.05 + 0.16 * t, 0.16 + 0.42 * t * t, abs(s))) * (0.45 + 0.55 * climb) * mix(1.0, 0.7, t);
    // What comes down: finer, wider the lower, and never a curtain.
    float fall = drops(vec2(s * 7.0 + seed * 1.7, m * 4.2 + uTime * (7.0 - 4.0 * t))) * drops(vec2(s * 15.0 - seed, m * 9.0 + uTime * 12.0));
    float veil = smoothstep(0.26, 0.55, fall) * (1.0 - smoothstep(0.95 - 0.55 * t, 1.0 - 0.45 * t, abs(s))) * smoothstep(0.0, 0.12, t);
    water = max(core, veil * 0.62) * top;
  }
  float a = clamp(water * vShare, 0.0, 1.0) * 0.62;
  if (a < 0.012) discard;
  // Lit from under the surface, and by the sky.
  vec3 light = vec3(0.30, 0.36, 0.46) + vec3(0.58, 0.48, 0.33) * exp(-m * 0.9);
  gl_FragColor = vec4(light * a, a);
  #include <colorspace_fragment>
}
`

export function buildJets(basins: Parameters<typeof spouts>[0], materials: Materials): THREE.Group {
  const group = new THREE.Group(), { uTime, uHeight, uFogDensity } = materials.water.uniforms as Record<'uTime' | 'uHeight' | 'uFogDensity', THREE.IUniform>
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime, uHeight, uFogDensity }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  })
  const strip = Array.from({ length: STEPS + 1 }, (_, i) => [i / STEPS, -1, 0, i / STEPS, 1, 0]).flat()
  const index = Array.from({ length: STEPS }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2]).flat()
  const chunks = new Map<string, Spout[]>()
  for (const one of spouts(basins)) {
    const key = `${Math.floor(one.x / CHUNK)},${Math.floor(one.z / CHUNK)}`, chunk = chunks.get(key)
    if (chunk) chunk.push(one)
    else chunks.set(key, [one])
  }
  for (const chunk of chunks.values()) {
    const geometry = new THREE.InstancedBufferGeometry(), box = (geometry.boundingBox = new THREE.Box3()), p = new THREE.Vector3()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3))
    geometry.setIndex(index)
    geometry.setAttribute('aFoot', new THREE.InstancedBufferAttribute(Float32Array.from(chunk.flatMap(({ x, y, z, h }) => [x, y, z, h])), 4))
    geometry.setAttribute('aThrow', new THREE.InstancedBufferAttribute(Float32Array.from(chunk.flatMap(({ dx, dz, wide }, i) => [dx, dz, wide, (i * 0.618) % 1])), 4))
    geometry.instanceCount = chunk.length
    for (const { x, y, z, h } of chunk) box.expandByPoint(p.set(x, y, z)).expandByPoint(p.set(x, y + h, z))
    geometry.boundingSphere = box.expandByScalar(1).getBoundingSphere(new THREE.Sphere())
    const mesh = new THREE.Mesh(geometry, material), { center, radius } = geometry.boundingSphere
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = 9
    // From the far side of the city a jet is less than a pixel.
    mesh.onBeforeRender = (_renderer, _scene, camera) => { geometry.instanceCount = camera.position.distanceTo(center) < 420 + radius ? chunk.length : 0 }
    group.add(mesh)
  }
  return group
}
