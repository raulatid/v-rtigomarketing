/** Searchlights over the three buildings that open, as on the night of a première, and in the light of each what is inside. */
import * as THREE from 'three'
import type { Shared } from '../materials'
import { buildSigns, SIGNS } from './signs'
import { GATES, type PlaceId } from './venue'

/** Searchlights to each word. */
const MANY = 5

const VERTEX = /* glsl */ `
attribute vec3 aFoot;
attribute vec4 aLight; // rgb, which building
attribute vec2 aAim; // its place along the word (-1 to 1), phase
uniform vec4 uAt[3];
uniform vec3 uAcross[3];
uniform vec3 uHot, uWide;
uniform float uTime, uFogDensity;
varying vec3 vColor;
varying vec2 vUv;
void main() {
  int k = int(aLight.w + 0.5);
  vec4 at = uAt[k];
  float wide = k == 0 ? uWide.x : k == 1 ? uWide.y : uWide.z, hot = k == 0 ? uHot.x : k == 1 ? uHot.y : uHot.z;
  // To its stretch of the word and never quite still, and a little past it.
  vec3 to = at.xyz + uAcross[k] * at.w * (aAim.x * wide * 0.42 + 0.35 * sin(uTime * 0.4 + aAim.y));
  vec3 ray = to - aFoot, axis = normalize(ray), mid = aFoot + ray * uv.y * 1.45;
  vec3 side = normalize(cross(axis, cameraPosition - mid));
  float half_ = mix(0.8, at.w * 0.95, uv.y), away = distance(cameraPosition, mid);
  vec3 p = mid + side * position.x * half_;
  // One that passes close to the eye would be a wall of light over the town: it goes out as it comes near.
  vColor = aLight.rgb * (0.62 + 0.7 * hot) * exp(-away * uFogDensity * 0.55) * smoothstep(5.0, 17.0, away / half_) * smoothstep(40.0, 160.0, away);
  vUv = vec2(position.x, uv.y * 1.45);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const FRAGMENT = /* glsl */ `
uniform float uShow, uRise;
varying vec3 vColor;
varying vec2 vUv;
void main() {
  float across = 1.0 - vUv.x * vUv.x, along = mix(1.0, 0.22, smoothstep(0.0, 0.85, vUv.y)) * (1.0 - smoothstep(0.95, 1.45, vUv.y));
  along *= smoothstep(0.0, 0.02, vUv.y) * (1.0 - smoothstep(uRise - 0.3, uRise, vUv.y));
  gl_FragColor = vec4(vColor * across * across * along * 0.5 * uShow, 1.0);
  #include <colorspace_fragment>
}
`

export function buildBeacons(shared: Shared, still: boolean) {
  const hot = new THREE.Vector3(), wanted = new THREE.Vector3(), show = { value: 0 }, rise = { value: 0 }
  const signs = buildSigns(shared, hot, show, still)
  const strip = new THREE.PlaneGeometry(2, 1, 1, 18), geometry = new THREE.InstancedBufferGeometry()
  geometry.index = strip.index
  geometry.setAttribute('position', strip.getAttribute('position')!)
  geometry.setAttribute('uv', strip.getAttribute('uv')!)
  const foot: number[] = [], light: number[] = [], aim: number[] = []
  SIGNS.forEach((id, k) => {
    const { spot, light: colour } = GATES[id]
    for (let i = 0; i < MANY; i += 1) {
      const a = (i / MANY) * Math.PI * 2 + 0.6, r = spot.radius * 0.62
      foot.push(spot.x + Math.cos(a) * r, id === 'blog' ? 4 : spot.height, spot.z + Math.sin(a) * r)
      light.push(...colour, k)
      aim.push((i / (MANY - 1)) * 2 - 1, a * 1.7 + k)
    }
  })
  geometry.setAttribute('aFoot', new THREE.InstancedBufferAttribute(new Float32Array(foot), 3))
  geometry.setAttribute('aLight', new THREE.InstancedBufferAttribute(new Float32Array(light), 4))
  geometry.setAttribute('aAim', new THREE.InstancedBufferAttribute(new Float32Array(aim), 2))
  geometry.instanceCount = foot.length / 3
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { ...signs.uniforms, uTime: shared.uTime, uFogDensity: shared.uFogDensity, uHot: { value: hot }, uShow: show, uRise: rise, uWide: { value: new THREE.Vector3().fromArray(signs.widths) } },
  })
  const mesh = new THREE.Mesh(geometry, material), group = new THREE.Group()
  mesh.frustumCulled = false
  mesh.renderOrder = 9
  group.name = 'beacons'
  group.add(mesh, signs.mesh)
  return {
    group,
    /** The place whose word is under a point of the picture. */
    under: signs.under,
    signs,
    /** `on` while the city is seen from the air; `pointed` is the building being pointed at; `chart` and `named`, as in `signs.ts`. */
    update(elapsed: number, on: boolean, pointed: PlaceId | null, camera: THREE.PerspectiveCamera, chart = 0, named = false): void {
      const ease = Math.min(1, elapsed * 4)
      show.value += ((on ? 1 : 0) - show.value) * ease
      mesh.visible = show.value > 0.01
      rise.value = still ? 2 : mesh.visible ? Math.min(2, rise.value + elapsed * 2) : 0
      hot.lerp(wanted.fromArray(SIGNS.map((id) => (id === pointed ? 1 : 0))), ease)
      signs.update(elapsed, on, camera, chart, named, pointed)
    },
  }
}
