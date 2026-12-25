/**
 * The two bowed fronts as screens: behind every pane a room, and between the room and the glass a mesh of
 * lamps that draws the article. Pane by pane it comes on, answers to a hand and opens; a pane that is off
 * is not drawn at all, and the tower's own glass is there behind it.
 */
import * as THREE from 'three'
import { COMMON } from '../glsl'
import { fronts, GLASS_TOP } from '../landmarks/towersPlan'
import { dusky } from '../nightSky'
import { panesOf, ROW } from './towersPage'
import type { Shared } from '../materials'

const VERTEX = /* glsl */ `
attribute vec3 aFront; // metres from the left end, and the way it faces
uniform vec4 uBand;
varying vec3 vP;
varying vec3 vN;
varying float vAcross;
void main() {
  vP = vec3(position.x, mix(uBand.x, uBand.y, position.y), position.z);
  vP.y = clamp(vP.y, 7.0, ${(GLASS_TOP - 0.3).toFixed(1)});
  vN = vec3(aFront.y, 0.0, aFront.z);
  vAcross = aFront.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uPage;
uniform vec4 uBand;  // foot, head and where the picture starts, in metres; a number of its own
uniform vec4 uShow;  // how far it has come on, how much it is the one in front, how sharp its picture is, whether it is painted
uniform vec2 uWide;  // metres across, metres of a pane
uniform vec4 uHand;  // a hand near this front: across, up, how near; and the strength of the flash as it comes on
uniform vec4 uBurst; // a press: across, up, how far the windows have opened, how much
varying vec3 vP;
varying vec3 vN;
varying float vAcross;

/** The light of a room seen through its window: \`at\` from its lower left corner, \`d\` along the wall, up and in. */
float room(vec2 at, vec2 size, float deep, vec3 d, float id) {
  vec3 reach = vec3(d.x > 0.0 ? size.x - at.x : at.x, d.y > 0.0 ? size.y - at.y : at.y, deep) / max(abs(d), vec3(1e-4));
  float t = min(min(reach.x, reach.y), reach.z);
  vec3 p = vec3(at, 0.0) + d * t;
  if (t == reach.y) {
    // Two strips of lamps along the ceiling; a floor that keeps some of their light.
    if (d.y > 0.0) return 0.62 + 1.9 * (1.0 - smoothstep(0.10, 0.16, abs(abs(p.x / size.x - 0.5) - 0.24))) * step(0.5, p.z);
    return 0.34;
  }
  float wall = 0.42 + 0.34 * p.y / size.y;
  if (t == reach.z) {
    // Shelves, a door, somebody's plant: from the street, a few darker shapes.
    float unit = floor(p.x / 0.62), tall = hash2(vec2(unit, id)) * 1.7;
    wall *= p.y < tall ? 0.55 : 1.0;
  }
  return wall * (1.0 - 0.10 * p.z / deep);
}

void main() {
  vec3 V = normalize(vP - cameraPosition), N = normalize(vN), T = vec3(N.z, 0.0, -N.x);
  vec2 cell = vec2(uWide.y, ${ROW}), g = vec2(vAcross, vP.y) / cell, pane = floor(g), f = fract(g), off = (f - 0.5) * cell;
  float px = max(length(vec2(dFdx(vAcross), dFdy(vAcross))), length(vec2(dFdx(vP.y), dFdy(vP.y))));
  float own = hash2(pane + uBand.w), other = hash2(pane * 1.7 + uBand.w + 31.0);
  vec2 centre = (pane + 0.5) * cell;
  float h = uBand.y - uBand.x;
  vec2 uv = vec2(vAcross / uWide.x, (vP.y - uBand.x) / h), middle = vec2(centre.x / uWide.x, (centre.y - uBand.x) / h);

  // --- Coming on ---------------------------------------------------------------
  // From the head down and never in a straight line; each window stutters like an old tube before it holds.
  float turn = 0.52 * (1.0 - middle.y) + 0.48 * own, since = uShow.x * 1.3 - turn;
  if (since <= 0.0) discard;
  float steady = smoothstep(0.10, 0.26, since), stutter = step(0.55, hash2(vec2(floor(since * 60.0), own * 91.0)));
  float on = mix(stutter * 0.8, 1.0, steady), flash = exp(-since * 9.0) * uHand.w;

  // --- The glass: its frames and what it mirrors ---------------------------------
  float edge = max(0.032, px * 0.6), joint = max(0.045, px * 0.6);
  float mullion = 1.0 - smoothstep(edge, edge + px * 1.1 + 0.012, cell.x * 0.5 - abs(off.x));
  float slab = 1.0 - smoothstep(joint, joint + px * 1.1 + 0.012, cell.y * 0.5 - abs(off.y));
  float frame = max(mullion, slab);
  vec3 tilt = (vec3(hash2(pane), hash2(pane + 5.0), hash2(pane + 9.0)) - 0.5) * 0.045;
  vec3 R = reflect(V, normalize(N + tilt));
  float fres = 0.22 + 0.78 * pow(1.0 - max(dot(-V, N), 0.0), 4.0);
  vec3 sky = mix(${dusky(0.2, 0.2, 0.26)}, ${dusky(0.045, 0.085, 0.19)}, smoothstep(-0.05, 0.55, R.y)) + vec3(0.30, 0.20, 0.12) * exp(-abs(R.y) * 9.0);
  sky += vec3(0.10, 0.08, 0.08) * smoothstep(0.35, 0.8, fbm(R.xz / (abs(R.y) + 0.2) * 3.0)) * step(0.0, R.y);
  // The city over the river of roofs, upside down in it.
  vec2 town = vec2(atan(R.x, R.z) * 60.0, R.y * 90.0);
  sky += vec3(1.0, 0.66, 0.34) * step(0.93, hash2(floor(town))) * smoothstep(0.0, -2.0, town.y) * smoothstep(-16.0, -3.0, town.y) * 0.9 * (1.0 - smoothstep(0.1, 0.3, length(fract(town) - 0.5)));
  vec3 glass = sky * vec3(0.45, 0.80, 1.5) * fres * 0.30 * (1.0 - 0.7 * frame);

  // --- The room behind -------------------------------------------------------------
  vec3 d = vec3(dot(V, T), V.y, max(0.05, -dot(V, N)));
  vec2 office = floor(pane / vec2(3.0, 2.0));
  float lamps = room(vec2(mod(vAcross, cell.x * 3.0), mod(vP.y, cell.y * 2.0)), cell * vec2(3.0, 2.0), 4.2, d, office.x * 7.0 + office.y);

  // --- What it shows ---------------------------------------------------------------
  // Windows wake up round a hand, each at its own pace.
  float near = smoothstep(0.15, 0.75, exp(-dot(centre - uHand.xy, centre - uHand.xy) / 16.0) * (0.75 + 0.5 * own)) * uHand.z;
  // In front one by one, not all at a stroke.
  float front = smoothstep(other * 0.6, other * 0.6 + 0.4, uShow.y), level = mix(0.20, 1.0, front) * on;
  vec3 lit;
  float words = step(vP.y, uBand.z);
  if (uShow.w < 0.5) {
    // Passing by at full speed: nobody reads, but whole runs of offices are lit in the colours of the towers.
    float run = hash2(vec2(floor((pane.x + floor(hash2(pane.yy + uBand.w) * 5.0)) / 4.0), pane.y + uBand.w));
    vec3 tone = run < 0.45 ? vec3(0.03, 0.07, 0.55) : run < 0.72 ? vec3(0.06, 0.13, 1.0) : run < 0.86 ? vec3(0.55, 0.68, 1.0) : vec3(1.0, 0.08, 0.02);
    lit = tone * step(0.22, run) * (0.25 + lamps * 0.8) * on * (1.0 - frame * 0.88);
  } else if (words > 0.5) {
    vec3 ink = texture2D(uPage, uv).rgb;
    // Under the words and beside them the floors stay dark; farther off, somebody works late.
    vec2 desk = (office + 0.5) * cell * vec2(3.0, 2.0);
    float written = textureLod(uPage, vec2(desk.x / uWide.x, (desk.y - uBand.x) / h), 7.0).r;
    float late = step(0.66, hash2(office + uBand.w)) * step(written, 0.003) * step(desk.y + ${ROW}, uBand.z);
    vec3 quiet = vec3(0.0015, 0.004, 0.020) * (0.4 + lamps) + vec3(1.0, 0.70, 0.38) * late * lamps * 0.62;
    // Somebody comes to the window to see who is there.
    quiet += vec3(1.0, 0.66, 0.34) * near * lamps * 0.13 * (1.0 - late);
    lit = (quiet * level + ink * mix(0.16, 1.0, front) * on) * (1.0 - frame * mix(0.72, 0.34, step(0.05, ink.r)));
  } else {
    float sharp = step(own * 0.92, uShow.z), wake = near * (0.5 + 0.5 * step(0.35, other));
    // The hand draws the panes towards it, as if each could be pushed.
    vec2 pushed = uv + (middle - uv) * near * 0.35;
    vec3 whole = texture2D(uPage, pushed).rgb, one = textureLod(uPage, middle, 4.0).rgb;
    float breath = 0.90 + 0.10 * sin(uTime * (0.5 + own) + other * 40.0), corner = smoothstep(0.0, 0.35, cell.x * 0.5 - abs(off.x)) * smoothstep(0.0, 0.4, cell.y * 0.5 - abs(off.y));
    vec3 tinted = one * (0.16 + lamps * 1.05) * breath;
    // The lamps of the mesh, once close enough to tell one from the next.
    vec2 grain = abs(fract(vec2(vAcross, vP.y) / 0.085) - 0.5);
    float dots = mix(1.0, 1.55 * (1.0 - smoothstep(0.24, 0.44, length(grain))), 1.0 - smoothstep(0.006, 0.013, px));
    vec3 drawn = whole * (0.93 + 0.12 * other) * (0.86 + 0.14 * corner) * dots;
    // Where a picture is black the offices behind it show, in blue: it is a lit screen and not glass that is off.
    // Faintly: the agency's own covers are white letters on black, and the ceilings of the offices ran through them.
    float ink = max(whole.r, max(whole.g, whole.b));
    drawn += vec3(0.006, 0.018, 0.085) * (0.35 + 0.65 * lamps) * (1.0 - smoothstep(0.0, 0.14, ink));
    // For the same reason a frame lets the light of a letter through, as it does below with the words.
    lit = mix(tinted, drawn, sharp) * level * (1.0 + near * 0.35) * (1.0 - frame * mix(0.88, 0.34, sharp * smoothstep(0.30, 0.75, ink)));
    // The rooms behind the picture light up too.
    lit += (0.35 * one + vec3(0.10, 0.13, 0.22)) * wake * lamps * 0.55 * level * (1.0 - frame);
  }
  lit += vec3(0.10, 0.20, 1.0) * flash * (1.0 - frame);

  // --- Opening ---------------------------------------------------------------------
  // Each window's light grows from its middle until it is all paper white.
  float open = clamp((uBurst.z - distance(centre, uBurst.xy)) / 5.0 + (own - 0.5) * 0.4, 0.0, 1.0) * uBurst.w;
  vec2 leaf = abs(f - 0.5) * 2.0;
  float gap = open <= 0.0 ? 0.0 : 1.0 - smoothstep(open * 1.12 - 0.04, open * 1.12, max(leaf.x, leaf.y));

  vec3 color = toneMapping(air(glass, vP)) + lit * 0.96;
  color = mix(color, vec3(0.965, 0.965, 0.955), gap);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 180.0;
}
`

/** One of the fronts, from the blue fin to the neon, as somebody outside reads it: left to right. */
export class Strip {
  readonly geometry = new THREE.BufferGeometry()
  /** Its points on the plan from left to right, and how far along each is. */
  readonly points: readonly (readonly [number, number])[]
  readonly along: readonly number[]
  readonly wide: number
  constructor({ curve, out }: ReturnType<typeof fronts>[number], steps = 48) {
    // Clear of the fin at one end and of the tube at the other.
    const fine = Array.from({ length: 401 }, (_, i) => curve(i / 400)), run = [0]
    for (let i = 1; i < fine.length; i += 1) run.push(run[i - 1]! + Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]))
    const from = 1.36, to = run.at(-1)! - 0.42
    const place = (s: number): readonly [number, number] => {
      let i = 1
      while (i < 400 && run[i]! < s) i += 1
      const a = fine[i - 1]!, b = fine[i]!, t = (s - run[i - 1]!) / (run[i]! - run[i - 1]!)
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    }
    const raw = Array.from({ length: steps + 1 }, (_, i) => place(from + ((to - from) * i) / steps))
    // Right, for whoever faces it, is (out.z, -out.x).
    if ((raw.at(-1)![0] - raw[0]![0]) * out[1] - (raw.at(-1)![1] - raw[0]![1]) * out[0] < 0) raw.reverse()
    const facing = raw.map((_, i) => {
      const a = raw[Math.max(0, i - 1)]!, b = raw[Math.min(steps, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as const
    })
    this.points = raw.map(([x, z], i) => [x + facing[i]![0] * 0.14, z + facing[i]![1] * 0.14])
    const along = [0]
    for (let i = 1; i <= steps; i += 1) along.push(along[i - 1]! + Math.hypot(this.points[i]![0] - this.points[i - 1]![0], this.points[i]![1] - this.points[i - 1]![1]))
    this.along = along
    this.wide = along.at(-1)!
    const position: number[] = [], front: number[] = [], index: number[] = []
    this.points.forEach(([x, z], i) => {
      for (const y of [0, 1]) { position.push(x, y, z); front.push(along[i]!, facing[i]![0], facing[i]![1]) }
      if (i < steps) { const a = i * 2; index.push(a, a + 2, a + 3, a, a + 3, a + 1) }
    })
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3))
    this.geometry.setAttribute('aFront', new THREE.BufferAttribute(new Float32Array(front), 3))
    this.geometry.setIndex(index)
  }
  /** Metres across, and metres of one of its panes. */
  get grid(): [number, number] { return [this.wide, this.wide / panesOf(this.wide)] }
  /** The place on the plan at a share of the way across, and the way it faces there. */
  at(share: number): { x: number; z: number; nx: number; nz: number } {
    const k = Math.max(0, Math.min(this.points.length - 1.001, share * (this.points.length - 1))), i = Math.floor(k), a = this.points[i]!, b = this.points[i + 1]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = k - i
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l }
  }
  /** Where a line of sight meets it from outside: metres across, metres up and how far away. */
  hit(eye: THREE.Vector3, sight: THREE.Vector3): { across: number; up: number; far: number } | null {
    let best: { across: number; up: number; far: number } | null = null
    for (let i = 0; i + 1 < this.points.length; i += 1) {
      const [ax, az] = this.points[i]!, [bx, bz] = this.points[i + 1]!, ex = bx - ax, ez = bz - az
      const across = sight.x * ez - sight.z * ex
      // From behind it, there is a tower in between.
      if (sight.x * -ez + sight.z * ex >= 0 || Math.abs(across) < 1e-9) continue
      const t = ((ax - eye.x) * ez - (az - eye.z) * ex) / across, s = ((ax - eye.x) * sight.z - (az - eye.z) * sight.x) / across
      if (t <= 0 || s < 0 || s > 1 || (best && t >= best.far)) continue
      best = { across: this.along[i]! + (this.along[i + 1]! - this.along[i]!) * s, up: eye.y + sight.y * t, far: t }
    }
    return best
  }
}

/** What one stretch of glass shows, and how: see the shader's own words. */
export const newLook = (page: THREE.Texture) => ({
  uPage: { value: page }, uBand: { value: new THREE.Vector4() }, uShow: { value: new THREE.Vector4() }, uWide: { value: new THREE.Vector2(1, 1) },
  uHand: { value: new THREE.Vector4() }, uBurst: { value: new THREE.Vector4() },
})
export type Look = ReturnType<typeof newLook>
export const glassMaterial = (shared: Shared, look: Look): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ uniforms: { ...shared, ...look }, vertexShader: VERTEX, fragmentShader: FRAGMENT })
