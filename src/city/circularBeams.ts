/**
 * The projectors round the great tree. Each leans inwards, so that they close like a cone, and where they meet they are one
 * glow that goes on up to the clouds. They leave the ground hard and narrow, and the higher the wider, softer and fainter.
 * Still, with the snow falling through them.
 */
import * as THREE from 'three'
import { CENTRE, HOOP, RING } from './circularLamps'
import type { Shared } from './materials'

/** Where their axes meet, low enough for whoever flies over the square to see them close, and how far their light is drawn. Over `PAIRED` metres, where they overlap, every other one hands its light to its neighbour; past the meeting there is only one: a few layers to paint instead of fifty. */
const MEET = 150, REACH = 980, CLOUDS = 760, PAIRED = 88

const VERTEX = /* glsl */ `
attribute vec4 aFoot; // where it stands, and its turn in the ring. Under the ground, the patch of light on the clouds (-1) and what is left of them all past the meeting (-2)
uniform float uClock;
uniform float uHeight;
uniform float uFogDensity;
varying vec2 vUv;
varying vec4 vLight; // rgb, metres per pixel
varying vec3 vTall; // half its width, how much of its light is left there, its turn
flat varying float vHigh; // its share of the light up there
varying float vAir; // how much from above it is seen
void main() {
  vec3 foot = aFoot.xyz, way = normalize(vec3(${CENTRE.x.toFixed(1)}, ${MEET.toFixed(1)}, ${CENTRE.z.toFixed(1)}) - foot);
  vHigh = float(1 - (gl_InstanceID & 1)) * 2.0;
  bool all = foot.y < -1.5;
  float up = all ? mix(${(MEET * 0.45).toFixed(1)}, ${REACH.toFixed(1)}, uv.y * uv.y) : uv.y * uv.y * (vHigh > 0.0 ? ${MEET.toFixed(1)} : ${PAIRED.toFixed(1)}), past = min(up, ${MEET.toFixed(1)});
  float wide = 0.42 + past * 0.020 + past * past * 1.4e-4 + (up - past) * 0.036;
  vec3 axis = all ? vec3(foot.x, up, foot.z) : foot + way * up, look = cameraPosition - axis;
  if (foot.y < 0.0 && !all) {
    vec3 eye = normalize(cameraPosition - vec3(foot.x, ${CLOUDS.toFixed(1)}, foot.z)), right = normalize(cross(vec3(0.0, 0.0, 1.0), eye));
    vUv = vec2(position.x, uv.y * 2.0 - 1.0);
    vTall = vec3(-1.0);
    vLight = vec4(0.0);
    vec3 at = vec3(foot.x, ${CLOUDS.toFixed(1)}, foot.z) + (right * vUv.x + cross(eye, right) * vUv.y) * 210.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    return;
  }
  float far = length(look);
  // Never thinner than a pixel and a half: past that it only gets fainter.
  float px = far * 2.0 / (projectionMatrix[1][1] * uHeight), drawn = max(wide, px * 0.75);
  vec3 side = normalize(cross(all ? vec3(0.0, 1.0, 0.0) : way, look) + vec3(1e-4, 0.0, 0.0));
  vec3 p = axis + side * position.x * drawn;
  // The brightness runs slowly round the corral; the beams themselves never move.
  float turn = 0.82 + 0.18 * sin(uClock * 0.7 - aFoot.w * 12.566);
  vLight = vec4(vec3(0.78, 0.90, 1.0) * turn * (wide / drawn) * exp(-far * uFogDensity * 0.42), px);
  vUv = vec2(position.x * drawn, up);
  // How many of them lie over each other up here. The same light is shared out among them, less what the air keeps on the way: no height burns, and none draws a point.
  float left = max(1.0 - up / ${MEET.toFixed(1)}, 0.0), crowd = 36.0 * wide / (27.9 * left + wide) + 18.0 * wide / (14.3 * left + wide), share = pow(crowd, -0.84) * exp(-up * 0.0017) * (1.0 - 0.45 * smoothstep(${(MEET * 0.3).toFixed(1)}, ${(MEET * 0.9).toFixed(1)}, up));
  // From above one looks through all of them at once at what they stand round: there their feet hold back.
  vAir = smoothstep(9.0, 45.0, cameraPosition.y);
  share *= mix(1.0, 0.80 + 0.75 * smoothstep(8.0, 70.0, up), vAir);
  float met = smoothstep(${(MEET * 0.62).toFixed(1)}, ${(MEET * 1.0).toFixed(1)}, up);
  vTall = vec3(drawn, share * (all ? 14.0 * met * exp(-max(up - ${MEET.toFixed(1)}, 0.0) * 0.0030) * pow(${(0.42 + MEET * 0.02 + MEET * MEET * 1.4e-4).toFixed(2)} / wide, up > ${MEET.toFixed(1)} ? 0.7 : 0.0) : 1.0 - met), aFoot.w);
  if (all) vHigh = 1.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const FRAGMENT = /* glsl */ `
uniform float uClock;
uniform sampler2D uNoise;
varying vec2 vUv;
varying vec4 vLight;
varying vec3 vTall;
flat varying float vHigh;
varying float vAir;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  // So many faint layers would lose their light to the steps of eight bits: each rounds by chance.
  float grain = hash(gl_FragCoord.xy + vTall.z * 911.0);
  if (vTall.x < 0.0) {
    float r = dot(vUv, vUv), lit = (1.0 - r) * (1.0 - r) * (0.35 + 1.1 * texture2D(uNoise, vUv * 0.05 + uClock * 0.0004).r);
    if (r >= 1.0) discard;
    gl_FragColor = vec4(floor(vec3(0.62, 0.76, 1.0) * lit * 0.11 * 255.0 + grain) / 255.0, 1.0);
    return;
  }
  float x = abs(vUv.x) / vTall.x, up = vUv.y, soft = max(smoothstep(2.0, 100.0, up), 0.72 * vAir);
  float body = mix(smoothstep(1.0, 0.45, x), (1.0 - x * x) * (1.0 - x * x) * (1.0 - x), soft) * (0.62 + 0.8 * exp(-up * 0.11) * (1.0 - 0.6 * vAir));
  // What hangs in the air drifts down it, and close by one sees every flake.
  float mist = texture2D(uNoise, vec2(vUv.x * 0.02 + vTall.z * 7.0, (up + uClock * 1.1) * 0.012)).r;
  body *= 0.62 + 0.85 * mist;
  float near = 1.0 - smoothstep(0.10, 0.26, vLight.a);
  if (near > 0.0 && up < 150.0) {
    vec2 q = vec2(vUv.x + sin(up * 0.35 + uClock) * 0.2, up + uClock * 1.7) / vec2(0.55, 0.9), cell = floor(q);
    vec2 at = (fract(q) - vec2(0.25 + 0.5 * hash(cell), 0.2 + 0.6 * hash(cell + 7.0))) * vec2(0.55, 0.9);
    float r = 0.045 + vLight.a * 0.6;
    body += near * (1.0 - x * x) * smoothstep(r, r * 0.3, length(at)) * step(0.35, hash(cell + 3.0)) * 1.5 * exp(-up * 0.018);
  }
  gl_FragColor = vec4(vLight.rgb * body * 0.155, 1.0);
  #include <colorspace_fragment>
  // Shared out after that, so that however many cross, their sum never burns.
  gl_FragColor.rgb = floor(gl_FragColor.rgb * vTall.y * mix(1.0, vHigh, smoothstep(${(PAIRED * 0.55).toFixed(1)}, ${(PAIRED * 0.97).toFixed(1)}, up)) * smoothstep(${REACH.toFixed(1)}, ${(REACH * 0.55).toFixed(1)}, up) * 255.0 + grain) / 255.0;
}
`

export function buildCorral(shared: Shared, clock: { value: number }): { mesh: THREE.Mesh; feet: number[] } {
  const strip = new THREE.PlaneGeometry(2, 1, 1, 14), geometry = new THREE.InstancedBufferGeometry()
  strip.translate(0, 0.5, 0)
  geometry.index = strip.index
  geometry.setAttribute('position', strip.getAttribute('position')!)
  geometry.setAttribute('uv', strip.getAttribute('uv')!)
  const feet: number[] = []
  const stand = (many: number, radius: number, y: number): void => {
    for (let i = 0; i < many; i += 1) {
      const t = (i + 0.5) / many, a = t * Math.PI * 2
      feet.push(CENTRE.x + Math.sin(a) * radius, y, CENTRE.z + Math.cos(a) * radius, t)
    }
  }
  stand(36, RING.radius + 0.9, 0.5)
  stand(18, HOOP.radius + 2.4, 0.5)
  const strips = [...feet, CENTRE.x, -1, CENTRE.z, 0, CENTRE.x, -2, CENTRE.z, 0]
  geometry.setAttribute('aFoot', new THREE.InstancedBufferAttribute(new Float32Array(strips), 4))
  geometry.instanceCount = strips.length / 4
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(CENTRE.x, REACH / 2, CENTRE.z), REACH / 2 + RING.radius)
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { uClock: clock, uHeight: shared.uHeight, uFogDensity: shared.uFogDensity, uNoise: shared.uNoise },
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.renderOrder = 9
  return { mesh, feet }
}
