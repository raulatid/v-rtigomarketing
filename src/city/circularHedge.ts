/**
 * The bushes of the Plaza Circular. Each is a card that faces the eye and a shader that finds on it the egg it was clipped
 * to, with its leaves in three layers: round from anywhere, ragged at the edge, and two triangles apiece.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import type { Shared } from './materials'
import type { Colour } from './shape'

const VERTEX = /* glsl */ `
attribute vec3 aPlace; // where it stands, on the map, and how tall it is
attribute vec4 aLeaf; // its colour and half its width
varying vec3 vP;
flat varying vec3 vMiddle;
flat varying vec3 vRadii;
flat varying vec3 vTone;
void main() {
  vRadii = vec3(aLeaf.w, aPlace.z * 0.5, aLeaf.w);
  vMiddle = vec3(aPlace.x, vRadii.y * 0.96, aPlace.y);
  vTone = aLeaf.rgb;
  vec3 look = normalize(cameraPosition - vMiddle), side = normalize(cross(vec3(0.0, 1.0, 0.0), look)), up = cross(look, side);
  float r = max(vRadii.x, vRadii.y) * 1.22;
  vP = vMiddle + (side * position.x + up * position.y) * r;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`
const fragment = ([x, z]: readonly [number, number]): string => /* glsl */ `
#define MIDDLE vec2(${x.toFixed(1)}, ${z.toFixed(1)})
${COMMON}
varying vec3 vP;
flat varying vec3 vMiddle;
flat varying vec3 vRadii;
flat varying vec3 vTone;
/** Leaves in rows round the egg, as many to a row as fit in it: how far inside one, and which. */
vec2 leaf(float turn, float high, vec2 many, float seed) {
  float v = high * many.y; vec2 best = vec2(-1.0, 0.0);
  for (int j = 0; j < 2; j++) {
    float row = floor(v + 0.5) - float(j), about = max(3.0, floor(6.2832 * many.x * cos((row + 0.5) / many.y))), u = (turn / 6.2832 + 0.5) * about + 0.37 * row;
    for (int i = 0; i < 2; i++) {
      float col = floor(u + 0.5) - float(i), s = hash2(vec2(mod(floor(col - 0.37 * row + 0.5), about), row + seed)), a = s * 6.283; vec2 d = vec2(u - col - 0.5, v - row - 0.5) + 0.3 * vec2(sin(s * 91.0), cos(s * 57.0));
      d = vec2(d.x * cos(a) + d.y * sin(a), d.y * cos(a) - d.x * sin(a)); float inside = 1.0 - length(d * vec2(1.0, 2.0));
      if (inside > best.x) best = vec2(inside, s);
    }
  }
  return best;
}
void main() {
  vec3 from = (cameraPosition - vMiddle) / vRadii, ray = normalize(vP - cameraPosition), way = ray / vRadii;
  float px = length(vP - cameraPosition) * fwidth(ray.x + ray.y) * 0.7, far = smoothstep(0.03, 0.14, px), a = dot(way, way), b = dot(from, way);
  // Cypress has small leaves, the rest broader ones.
  bool red = vTone.r > 2.0 * vTone.g; vec2 many = vRadii.xy / (red ? 0.05 : vTone.r < 0.04 ? 0.055 : 0.085);
  vec3 n = vec3(0.0); vec2 found = vec2(0.0); float shell = 0.0;
  for (int i = 0; i < 3; i++) {
    float r = 1.08 - 0.065 * float(i), h = b * b - a * (dot(from, from) - r * r);
    if (h < 0.0) break;
    vec3 q = (from + way * (-b - sqrt(h)) / a) / r; vec2 l = leaf(atan(q.x, q.z), asin(clamp(q.y, -1.0, 1.0)), many, float(i) * 17.0 + vMiddle.x);
    // Clipped by hand: in places it stands out and in places it is worn.
    if (i == 2 || l.x > mix(0.1, 0.5, far) + (1.0 - float(i)) * 0.9 * (noise(q.xz * 3.1 + q.y * 2.3 + vMiddle.xz) - 0.35)) { n = q; found = l; shell = float(i); break; }
  }
  if (dot(n, n) < 0.5) discard;
  vec3 N = normalize(n / vRadii); vec4 m = streetLight(vP.xz);
  float tilt = (found.y - 0.5) * 1.1 * (1.0 - far); vec3 L = normalize(N + vec3(sin(found.y * 40.0), 0.6, cos(found.y * 40.0)) * abs(tilt));
  float y = vMiddle.y + n.y * vRadii.y, snow = 0.80 * smoothstep(0.66, 0.98, N.y + 0.95 * (noise(vP.xz * 2.3) - 0.62) - 0.16 * shell) * uSnow, top = 0.55 + 0.45 * L.y;
  vec3 tone = (red && shell > 0.5 ? vec3(0.05, 0.12, 0.035) : vTone) * mix(0.55 + 1.1 * found.y, 0.95, far) * (1.0 - 0.32 * shell * (1.0 - far)) * (0.75 + 0.45 * smoothstep(-0.2, 0.35, found.x));
  tone = mix(tone, vec3(0.70, 0.75, 0.84) * (0.8 + 0.35 * found.y), snow);
  // Darker underneath, where it nearly touches the ground.
  vec3 light = m.rgb * (0.40 + 0.85 * top) + uSkyLight * m.a * (0.5 + 0.6 * top); light *= 0.35 + 0.65 * smoothstep(0.0, 0.8, y);
  // What is lit in the middle of the square shines on the side that looks at it.
  light += m.rgb * 0.7 * max(dot(L.xz, normalize(MIDDLE - vMiddle.xz)), 0.0);
  gl_FragColor = vec4(air(tone * light * (1.0 + 0.10 * pow(1.0 - abs(dot(N, ray)), 2.0)), vP), 1.0);
${OUTPUT}
}
`

/** Where it stands, how wide and how tall, and its leaves. */
export interface Bush { x: number; z: number; wide: number; tall: number; tone: Colour }

export function hedges(shared: Shared, bushes: readonly Bush[], middle: readonly [number, number], reach: number): THREE.Mesh {
  const [x, z] = middle, geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2) as unknown as THREE.InstancedBufferGeometry)
  geometry.setAttribute('aPlace', new THREE.InstancedBufferAttribute(Float32Array.from(bushes.flatMap((bush) => [x + bush.x, z + bush.z, bush.tall])), 3))
  geometry.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(Float32Array.from(bushes.flatMap((bush) => [...bush.tone, bush.wide])), 4))
  geometry.instanceCount = bushes.length
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 1, z), reach)
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: fragment(middle), side: THREE.DoubleSide, uniforms: { ...shared } }))
}
