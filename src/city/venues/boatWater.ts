/**
 * The Segura for whoever is on it: from a metre and a half over the water the one of `../scenery.ts`, made to be seen from a bank or
 * from the air, is all large soft stains. Three sizes of ripple from a picture of slopes, the banks upside down in them, the moon, and
 * what the boat does to the water: a small tank of waves that goes with it, where its hull pushes and the river answers.
 */
import * as THREE from 'three'
import { BANK_VERTEX, COMMON, OUTPUT } from '../glsl'
import type { Materials, Shared } from '../materials'
import { dusky } from '../nightSky'
import { seeded } from '../shape'
import type { Turns } from '../turns'
import { HULL } from './boatPlan'

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)

/** Slopes of a square of small waves that repeats, east and south, and their height: worked out once. */
export function* paintRipples(size = 256): Turns<THREE.DataTexture> {
  const random = seeded(1903), turn = 1024, wave = Float32Array.from({ length: turn }, (_, i) => Math.sin((i / turn) * Math.PI * 2))
  const all = Array.from({ length: 74 }, (_, n) => {
    // Most of them go with the wind; a few come back from the walls.
    const k = 1.6 + 30 * (n / 74) ** 1.7, a = (random() - 0.5) * (n % 5 ? 2 : 5.4) + 0.5
    const x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k) || 1, long = Math.hypot(x, y)
    return { x: ((x % size) + size) % size, y: ((y % size) + size) % size, kx: x, ky: y, at: Math.floor(random() * turn), size: (0.55 + 0.9 * random()) * long ** -1.55 }
  })
  const slope = new Float32Array(size * size * 3), row = turn / size
  let steep = 0, high = 0
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      let sx = 0, sy = 0, h = 0
      for (const { x, y, kx, ky, at, size: a } of all) {
        const p = ((x * i + y * j) * row + at) & (turn - 1), s = wave[p]!, c = wave[(p + turn / 4) & (turn - 1)]!
        // Narrow at the top and wide between, as water stands.
        h += a * s
        sx += a * kx * c
        sy += a * ky * c
      }
      const o = (j * size + i) * 3
      slope[o] = sx
      slope[o + 1] = sy
      slope[o + 2] = h
      steep += sx * sx + sy * sy
      high += h * h
    }
    if (j % 8 === 7) yield
  }
  // So that a quarter of the range is what they lean most of the time.
  const lean = 34 / Math.sqrt(steep / (size * size * 2)), rise = 40 / Math.sqrt(high / (size * size)), map = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i += 1) {
    for (const [c, by] of [[0, lean], [1, lean], [2, rise]] as const) map[i * 4 + c] = Math.max(0, Math.min(255, Math.round(slope[i * 3 + c]! * by) + 128))
    map[i * 4 + 3] = 255
  }
  const texture = new THREE.DataTexture(map, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/** Metres of water in the tank, and cells to a side. */
const TANK = 46, CELLS = 256
/** Metres a second that its waves go: a third of what the boat does, for the wedge of its wake to open as a real one. */
const CELERITY = 1.95

const TANK_FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uWas; // height, how fast it rises, foam
uniform vec2 uShift; // cells that the tank has moved
uniform vec4 uOld; // the boat, in cells: where, and which way
uniform vec4 uNew;
uniform vec4 uGo; // its speed ahead, how hard it is turning, the time, how much of all this there is
uniform vec4 uSplash; // something that falls on the water: where, in cells, how wide and how hard
varying vec2 vAt;
const float CELL = ${f(TANK / CELLS)};
vec3 was(vec2 at) {
  ivec2 q = ivec2(at + uShift);
  if (q.x < 0 || q.y < 0 || q.x >= ${CELLS} || q.y >= ${CELLS}) return vec3(0.0);
  return texelFetch(uWas, q, 0).xyz;
}
/** The water a hull takes the place of. */
float hull(vec2 at, vec4 boat) {
  vec2 d = (at - boat.xy) * CELL, q = vec2(dot(d, boat.zw), dot(d, vec2(-boat.w, boat.z)));
  float u = q.x / ${f(HULL.half)}, wide = ${f(HULL.beam)} * (u > 0.0 ? 1.0 - 0.9 * u * u : 1.0);
  return exp(-pow(abs(u), 4.0) - pow(abs(q.y) / max(wide, 0.12), 4.0));
}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 at = floor(vAt * ${f(CELLS)});
  vec3 me = was(at);
  float near = (was(at + vec2(1.0, 0.0)).x + was(at - vec2(1.0, 0.0)).x + was(at + vec2(0.0, 1.0)).x + was(at - vec2(0.0, 1.0)).x) * 0.2 + (was(at + vec2(1.0)).x + was(at - vec2(1.0)).x + was(at + vec2(1.0, -1.0)).x + was(at + vec2(-1.0, 1.0)).x) * 0.05;
  const float DT = 1.0 / 60.0, C = ${f(CELERITY)} * DT / CELL;
  float up = me.y + (near - me.x) * 3.3333 * C * C / DT;
  up *= 0.9925;
  float h = (me.x + up * DT) * 0.9975;
  float before = hull(at, uOld), after = hull(at, uNew);
  h += (before - after) * 0.115 * uGo.w;
  // Foam: at both shoulders of the bow, behind the screw, and wherever a wave stands too steep.
  vec2 d = (at - uNew.xy) * CELL, q = vec2(dot(d, uNew.zw), dot(d, vec2(-uNew.w, uNew.z)));
  float quick = smoothstep(1.6, 9.0, abs(uGo.x)), beat = hash(at + floor(uGo.z * 60.0));
  float bow = exp(-pow((q.x - 1.75) / 0.42, 2.0) - pow((abs(q.y) - 0.62) / 0.17, 2.0)) * quick;
  float screw = exp(-pow((q.x * sign(uGo.x + 0.01) + ${f(HULL.half + 0.35)}) / 0.38, 2.0) - pow(q.y / 0.42, 2.0)) * smoothstep(0.5, 5.0, abs(uGo.x) + abs(uGo.y) * 2.0);
  float foam = me.z * (0.9865 - 0.012 * me.z);
  foam = max(foam, (bow * 0.95 + screw * 1.05) * (0.45 + 0.75 * beat) * uGo.w);
  foam += max(0.0, abs(near - me.x) * 9.0 - 0.10) * 0.25;
  if (uSplash.w > 0.0) {
    float away = length(at - uSplash.xy) * CELL / uSplash.z, hit = exp(-away * away);
    up += hit * (beat - 0.5) * 3.4 * uSplash.w;
    foam = max(foam, exp(-away * away * 0.55) * uSplash.w * (0.35 + 0.65 * beat));
  }
  // Nothing comes back from the sides of the tank.
  vec2 edge = min(vAt, 1.0 - vAt);
  float held = smoothstep(0.0, 0.09, min(edge.x, edge.y));
  gl_FragColor = vec4(clamp(h, -0.5, 0.5) * mix(0.90, 1.0, held), up * mix(0.90, 1.0, held), clamp(foam, 0.0, 1.0) * mix(0.93, 1.0, held), 1.0);
}
`

/** The water about the boat, simulated from above. */
export class Tank {
  /** Its corner to the west and the north in the city's metres, one over its size, and whether there is any. */
  readonly at = new THREE.Vector4(0, 0, 1 / TANK, 0)
  private readonly pages: THREE.WebGLRenderTarget[] = []
  private readonly quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null
  private readonly scene = new THREE.Scene()
  private readonly eye = new THREE.Camera()
  private readonly cell = new THREE.Vector2(NaN, NaN)
  private readonly old = new THREE.Vector3()
  private page = 0
  private due = 0
  private began = false
  /** Where something falls on the water, how wide and how hard; nothing with a width of zero. */
  readonly splash = { x: 0, z: 0, wide: 0, hard: 0 }

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const { extensions } = renderer
    // Without half numbers to draw on there is no tank, and the rest goes on.
    if (!extensions.has('EXT_color_buffer_float') && !extensions.has('EXT_color_buffer_half_float')) return
    this.pages = [0, 1].map(() => new THREE.WebGLRenderTarget(CELLS, CELLS, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }))
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    this.quad = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { uWas: { value: null }, uShift: { value: new THREE.Vector2() }, uOld: { value: new THREE.Vector4() }, uNew: { value: new THREE.Vector4() }, uGo: { value: new THREE.Vector4() }, uSplash: { value: new THREE.Vector4() } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: TANK_FRAGMENT, depthTest: false, depthWrite: false,
    }))
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }
  get map(): THREE.Texture | null { return this.pages[this.page]?.texture ?? null }
  /** For whoever writes its shader before it is used. */
  get piece(): THREE.Mesh | null { return this.quad }

  /** Forgets where she was. */
  begin(): void { this.began = false; this.due = 0; this.cell.set(NaN, NaN); this.at.w = 0 }
  /** Before the picture, never in the middle of it. */
  step(elapsed: number, x: number, z: number, heading: number, speed: number, turn: number): void {
    const { quad, renderer, cell, old } = this
    if (!quad) return
    const { uWas, uShift, uOld, uNew, uGo, uSplash } = quad.material.uniforms as Record<string, { value: never }> as unknown as { uWas: { value: THREE.Texture }; uShift: { value: THREE.Vector2 }; uOld: { value: THREE.Vector4 }; uNew: { value: THREE.Vector4 }; uGo: { value: THREE.Vector4 }; uSplash: { value: THREE.Vector4 } }
    if (!this.began) { old.set(x, z, heading); this.began = true }
    this.due = Math.min(this.due + elapsed, 3.5 / 60)
    const steps = Math.floor(this.due * 60 + 1e-6)
    if (steps < 1) return
    this.due -= steps / 60
    const before = renderer.getRenderTarget(), size = TANK / CELLS, clears = renderer.autoClear
    renderer.autoClear = false
    for (let k = 1; k <= steps; k += 1) {
      const t = k / steps, bx = old.x + (x - old.x) * t, bz = old.y + (z - old.y) * t, px = old.x + (x - old.x) * ((k - 1) / steps), pz = old.y + (z - old.y) * ((k - 1) / steps)
      // More of it behind than before.
      const cx = Math.round((bx - Math.cos(heading) * 7) / size) - CELLS / 2, cz = Math.round((bz - Math.sin(heading) * 7) / size) - CELLS / 2
      if (Number.isNaN(cell.x)) cell.set(cx, cz)
      uShift.value.set(cx - cell.x, cz - cell.y)
      cell.set(cx, cz)
      uOld.value.set(px / size - cx, pz / size - cz, Math.cos(old.z), Math.sin(old.z))
      uNew.value.set(bx / size - cx, bz / size - cz, Math.cos(heading), Math.sin(heading))
      uGo.value.set(speed, turn, performance.now() / 1000 % 1000, 1)
      uSplash.value.set(this.splash.x / size - cx, this.splash.z / size - cz, Math.max(0.01, this.splash.wide), this.splash.wide > 0 ? this.splash.hard : 0)
      uWas.value = this.pages[this.page]!.texture
      this.page = 1 - this.page
      renderer.setRenderTarget(this.pages[this.page]!)
      renderer.render(this.scene, this.eye)
    }
    renderer.setRenderTarget(before)
    renderer.autoClear = clears
    old.set(x, z, heading)
    // A cell is known by its middle.
    this.at.set((cell.x - 0.5) * size, (cell.y - 0.5) * size, 1 / TANK, 1)
  }
  dispose(): void { for (const page of this.pages) page.dispose(); this.quad?.geometry.dispose(); this.quad?.material.dispose() }
}

const FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uMirror; // the banks and their lights, from under the surface; no alpha where there is only sky
uniform mat4 uMirrorFrom;
uniform vec3 uMirrorTo;
uniform sampler2D uRipples;
uniform sampler2D uTank;
uniform vec4 uTankAt;
uniform vec4 uBoat; // where, and which way it points
uniform vec3 uMoon;
uniform float uMoonShare;
uniform float uFlow; // none for whoever asked for no motion
varying vec3 vP;
varying vec4 vBank; // across, down, foam, 1 where the mirror holds

vec2 slopes(vec2 p) { return (texture2D(uRipples, p).xy - 0.50196) * 3.75; }
/** What the sky is in that direction: the lid of cloud, lit from under. */
vec3 heaven(vec3 d) {
  float up = max(d.y, 0.0);
  vec2 q = d.xz / (up + 0.16), drift = vec2(0.010, 0.006) * uTime;
  vec3 c = mix(${dusky(0.045, 0.072, 0.135)}, ${dusky(0.02, 0.036, 0.082)}, smoothstep(0.05, 0.75, up));
  float shut = smoothstep(0.40, 0.66, noise(q * 1.3 + drift) * 0.62 + noise(q * 3.7 + drift * 2.0) * 0.38), off = distance(d, uMoon);
  c = mix(c, ${dusky(0.075, 0.078, 0.105)} + ${dusky(0.075, 0.042, 0.022)} * exp(-up * 3.2), shut * 0.72);
  c += ${dusky(0.145, 0.175, 0.235, 'moon')} * uMoonShare * (shut * (1.0 - shut) * 3.2 + shut * 0.25) * exp(-off * 9.0) + vec3(0.78, 0.83, 0.95) * uMoonShare * 0.12 * exp(-off * 20.0);
  return mix(uFogFar, c, smoothstep(-0.02, 0.17, d.y));
}
void main() {
  vec3 V = normalize(vP - cameraPosition);
  float far = length(vP - cameraPosition), px = max(length(dFdx(vP.xz)), length(dFdy(vP.xz)));
  vec2 p = vP.xz, flow = vec2(uTime * 0.42, -uTime * 0.06) * uFlow;
  // The wind comes in gusts: here the water is ruffled, there it is nearly oil.
  float t = uTime * uFlow, gust = smoothstep(0.30, 0.72, noise(p * 0.034 - flow * 0.05) * 0.65 + noise(p * 0.11 + flow * 0.09) * 0.35);
  vec2 lean = slopes((p - flow) / 13.7 + vec2(0.004, 0.011) * t) * 0.048;
  lean += slopes(mat2(0.80, 0.60, -0.60, 0.80) * (p - flow) / 4.9 - vec2(0.021, 0.013) * t) * mix(0.026, 0.066, gust);
  lean += slopes(mat2(0.28, -0.96, 0.96, 0.28) * (p - flow) / 1.63 + vec2(0.05, -0.07) * t) * mix(0.012, 0.064, gust);
  // What the picture no longer tells apart still scatters the light.
  float lost = smoothstep(0.004, 0.10, px), rough = mix(0.030, 0.105, lost) * mix(0.62, 1.15, gust);
  float foam = 0.0;
  vec2 in_ = (p - uTankAt.xy) * uTankAt.z;
  if (uTankAt.w > 0.0 && min(in_.x, in_.y) > 0.01 && max(in_.x, in_.y) < 0.99) {
    const vec2 E = vec2(${f(1 / CELLS)}, 0.0);
    vec2 wake = vec2(texture2D(uTank, in_ + E.xy).x - texture2D(uTank, in_ - E.xy).x, texture2D(uTank, in_ + E.yx).x - texture2D(uTank, in_ - E.yx).x) / ${f((2 * TANK) / CELLS)};
    lean += clamp(-wake * 1.25, -0.55, 0.55);
    foam = texture2D(uTank, in_).z;
  }
  vec3 N = normalize(vec3(-lean.x, 1.0, -lean.y));
  // From low down, a wave that leans away hides behind the one before it: the look never meets the back of any.
  float facing = dot(-V, N);
  if (facing < 0.02) { N = normalize(N - V * (0.02 - facing)); facing = 0.02; }
  vec3 R = reflect(V, N);
  R.y = max(R.y, 0.012);
  float fres = 0.02 + 0.98 * pow(1.0 - facing, 5.0) / (1.0 + 6.0 * rough);
  vec4 here = streetLight(p);
  vec3 sky = heaven(normalize(R)), shown = sky;
  float held = uMirrorTo.z * vBank.w, solid = 0.0, shake = hash2(gl_FragCoord.xy * 0.731 + fract(t) * 61.0) - 0.5;
  if (held > 0.0) {
    vec4 q = uMirrorFrom * vec4(vP, 1.0);
    // A wave that leans towards the eye moves what it shows twice as much up or down, and hardly at all aside.
    vec2 ahead = normalize(V.xz), tilt = vec2(dot(N.xz, vec2(-ahead.y, ahead.x)) * max(-V.y, 0.03), dot(N.xz, ahead));
    vec2 uv = q.xy / q.w + tilt * uMirrorTo.xy;
    float streak = rough * 0.62 * uMirrorTo.y, soft = max(mix(1.0, 2.2, smoothstep(0.004, 0.06, px)), log2(streak * float(textureSize(uMirror, 0).y) * 0.30 + 1.0)); // each look wide enough to reach the next, or one would see seven of everything
    vec4 sum = vec4(0.0);
    float weights = 0.0;
    for (int i = -3; i <= 3; i++) {
      float k = (float(i) + shake) / 3.0, w = exp(-2.0 * k * k);
      sum += textureLod(uMirror, uv + vec2(0.0, k * streak), soft) * w;
      weights += w;
    }
    sum /= weights;
    solid = sum.a * held;
    // Eight bits stop at one; a lamp does not.
    shown = mix(shown, sum.rgb * (1.0 + 2.8 * sum.rgb * sum.rgb) + sky * (1.0 - sum.a), held);
  }
  if (held < 1.0) {
    vec2 dir = R.xz / R.y;
    vec3 lamps = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      vec2 q = p + dir * (6.5 + (float(i) + shake) * 1.8);
      if (length(q - p) < 260.0) { vec3 s = streetLight(q).rgb; lamps += s * s; }
    }
    shown += lamps * 0.5 * (1.0 - held);
  }
  // The moon on whatever waves lean just so.
  vec3 H = normalize(uMoon - V);
  vec2 want = -H.xz / max(H.y, 0.05) - lean;
  float spread = rough * 1.25, shine = exp(-dot(want, want) / (2.0 * spread * spread)) / (spread * spread);
  shown += vec3(0.95, 0.97, 1.0) * uMoonShare * shine * 0.012 * (1.0 - solid) * (1.0 + 1.6 * (1.0 - lost) * step(0.62, noise(p * 5.0 + t)));
  // The Segura carries earth: it takes some light in and gives it back, more where a wave is thin.
  vec3 lit = uSkyLight + here.rgb * 0.45 + beam(vP) * 0.55;
  vec3 body = vec3(0.050, 0.060, 0.042) * lit * (1.0 + 2.2 * max(0.0, dot(lean, normalize(V.xz))));
  vec3 color = body + shown * (fres * 0.93 + 0.035);
  // Foam: lace that opens as it dies.
  float torn = 0.52 * sharp(p * 7.0 - flow * 7.0) + 0.30 * sharp(p * 17.0 + 4.0 - flow * 17.0) + 0.18 * sharp(p * 41.0 - flow * 41.0);
  torn = mix(torn, 0.5, smoothstep(0.03, 0.12, px));
  float lace = smoothstep(1.02 - foam * 0.98, 1.24 - foam * 0.80, torn + 0.30 * foam) * smoothstep(0.03, 0.16, foam);
  if (vBank.z > 0.01) {
    // White water under the weir, in threads that fall and break.
    vec2 w = vec2(vBank.x, vBank.y);
    float thread = noise(vec2(w.x * 2.3, w.y * 0.35 - uTime * 1.7)) * 0.42 + noise(vec2(w.x * 7.0, w.y * 1.1 - uTime * 3.1)) * 0.33 + sharp(vec2(w.x * 26.0, w.y * 3.4 - uTime * 7.0)) * 0.25;
    lace = max(lace, smoothstep(0.80 - vBank.z * 0.55, 1.04 - vBank.z * 0.45, thread + 0.14 * torn));
  }
  vec3 white = vec3(0.70, 0.73, 0.74) * (uSkyLight * 1.05 + here.rgb * 0.75 + vec3(0.030, 0.034, 0.042) + beam(vP) * 0.8 + shown * 0.10);
  color = mix(color, white * (0.72 + 0.5 * torn), lace * 0.92);
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

export interface WaterUniforms { uRipples: { value: THREE.Texture | null }; uTank: { value: THREE.Texture | null }; uTankAt: { value: THREE.Vector4 }; uBoat: { value: THREE.Vector4 }; uFlow: { value: number }; uMoonShare: { value: number } }

/** For the same sheets of water as `materials.water`, with its mirror. */
export function boatWater(shared: Shared, materials: Materials, own: WaterUniforms): THREE.ShaderMaterial {
  const { uMirror, uMirrorFrom, uMirrorTo } = materials.water.uniforms, { uMoon } = materials.sky.uniforms
  return new THREE.ShaderMaterial({ uniforms: { ...shared, uMirror, uMirrorFrom, uMirrorTo, uMoon, ...own } as unknown as Record<string, THREE.IUniform>, vertexShader: BANK_VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide })
}
