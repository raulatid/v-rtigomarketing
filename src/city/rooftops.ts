/**
 * What stands on the roofs of ordinary houses: chimneys, aerials, the outside halves of the air conditioning, tanks,
 * skylights, solar panels. All of it is boxes, those in the picture in a single draw call: from the air each is a few pixels,
 * but a roof with nothing on it is the roof of a model.
 */
import * as THREE from 'three'
import type { Mesh } from './cityWorker'
import { heightOf } from './format'
import { COMMON, OUTPUT } from './glsl'
import { refaced } from './landmarks/remade'
import { dusky } from './nightSky'
import { inHand } from './seen'
import { seeded } from './shape'

/** Metres from the eye. Over the last of them things sink into the roof, instead of going out. */
const REACH = 230
const SINK = 50
/** Rods and wires fade before this, and are not drawn past it. */
const FINE = 145
/** Metres to a cell of the map of what is free. */
const CELL = 0.5
/** How far a roof of tile stands out from its walls (`build_city.py`). */
const EAVE = 0.4

const COOLER = 0, RENDER = 1, IRON = 2, GLASS = 3, FIBRE = 4, PANEL = 5, DISH = 6, SHADE = 7, BRICK = 8, STEEL = 9, DRAIN = 10, EAVES = 11

export const ROOFTOP_VERTEX = /* glsl */ `
attribute vec4 aAt; // the foot of its middle, and which way it is turned
attribute vec4 aBox; // centimetres, and what it is made of, with sixteen times its lean and 256 times its tone
uniform float uHeight;
varying vec3 vP;
varying vec3 vN;
varying vec3 vOn; // metres from the foot of its middle
varying float vThin;
flat varying vec3 vSize;
flat varying vec3 vWhat; // material, tone, lean
void main() {
  float kind = mod(aBox.w, 16.0), lean = mod(floor(aBox.w / 16.0), 16.0) / 10.0, far = distance(cameraPosition, aAt.xyz);
  // Nothing is drawn thinner than a pixel: what it lacks, it is seen through.
  vec3 size = aBox.xyz / 100.0, drawn = kind == ${SHADE}.0 ? size : max(size, vec3(2.0 * far / (uHeight * projectionMatrix[1][1])));
  vThin = min(size.x / drawn.x, min(size.y / drawn.y, size.z / drawn.z));
  if (kind == ${IRON}.0 || kind >= ${DRAIN}.0) vThin *= smoothstep(${FINE}.0, ${FINE - 35}.0, far);
  vec2 along = vec2(cos(aAt.w), sin(aAt.w)), across = vec2(-along.y, along.x), eye = cameraPosition.xz - aAt.xz;
  // Of its four sides, the two that face the eye.
  vec3 turn = vec3(dot(eye, along) < 0.0 ? -1.0 : 1.0, 1.0, dot(eye, across) < 0.0 ? -1.0 : 1.0), p = position * drawn * turn, n = normal * turn;
  // What hangs from the eaves shows its underside to the street.
  if (kind >= ${DRAIN}.0 && cameraPosition.y < aAt.y) { p.y = drawn.y - p.y; n.y = -n.y; }
  vOn = p;
  // The two faces seen of a pipe are half of something round, and the ones of a gutter curl under it.
  if (kind == ${DRAIN}.0) n = size.y > size.x ? vec3(p.x, 0.0, p.z) : n + vec3(0.0, (p.y / drawn.y - 1.0) * (1.0 - normal.y), 0.0);
  p.y += lean * (drawn.z * 0.5 - p.z);
  n.z += lean * n.y;
  vP = vec3(aAt.x, aAt.y + p.y - 4.5 * smoothstep(${REACH - SINK}.0, ${REACH}.0, far), aAt.z);
  vP.xz += along * p.x + across * p.z;
  n = normalize(n);
  vN = vec3(along.x * n.x + across.x * n.z, n.y, along.y * n.x + across.y * n.z);
  vSize = drawn;
  vWhat = vec3(kind, floor(aBox.w / 256.0) / 255.0, lean);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`

export const ROOFTOP_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vN;
varying vec3 vOn;
varying float vThin;
flat varying vec3 vSize;
flat varying vec3 vWhat;
void main() {
  int kind = int(vWhat.x + 0.5);
  float tone = vWhat.y, px = max(length(dFdx(vP)), length(dFdy(vP)));
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  vec4 m = streetLight(vP.xz);
  bool top = N.y > 0.5;
  if (kind == ${SHADE}) {
    // Where a thing meets the roof there is less sky, and the snow stops short of it.
    if (!top) discard;
    vec2 out_ = max(abs(vOn.xz) - vSize.xz * 0.5 + 0.55, 0.0) / 0.55;
    float dark = max(1.0 - length(out_), 0.0);
    gl_FragColor = vec4(air(vec3(0.020, 0.024, 0.034), vP), 0.62 * dark * sqrt(dark));
${OUTPUT}
    return;
  }
  // Which face it is of, and where on it.
  bool front = abs(vOn.z) > vSize.z * 0.5 - 0.0005;
  vec2 q = top ? vOn.xz : vec2(front ? vOn.x : vOn.z, vOn.y);
  float grain = 0.80 + 0.40 * noise(vec2(q.x * 2.3 + tone * 37.0, q.y * 1.1 + vP.x)), snow = top ? 1.0 : smoothstep(0.09, 0.05, vSize.y - vOn.y), burn = 0.0, shine = 0.0;
  vec3 albedo;
  if (kind == ${COOLER}) {
    albedo = mix(vec3(0.78, 0.78, 0.74), vec3(0.62, 0.57, 0.46), tone) * grain;
    if (front) {
      float r = length(vec2(q.x + vSize.x * 0.12, q.y - vSize.y * 0.5)) / (vSize.y * 0.40);
      albedo *= mix(1.0, 0.16 + 0.22 * step(0.5, fract(r * 4.0)) * (1.0 - smoothstep(0.02, 0.05, px)), 1.0 - smoothstep(0.95 - px, 1.0 + px * 2.0, r));
    }
  } else if (kind == ${RENDER}) {
    albedo = mix(vec3(0.68, 0.64, 0.57), tone > 0.6 ? vec3(0.52, 0.31, 0.20) : vec3(0.42, 0.42, 0.41), fract(tone * 3.0) * 0.8) * grain;
    // Rain runs from under the cap.
    albedo *= 0.72 + 0.28 * smoothstep(0.0, 0.7, vSize.y - vOn.y + 0.5 * noise(vec2(q.x * 7.0, tone * 90.0)));
  } else if (kind == ${IRON}) { albedo = vec3(0.060, 0.060, 0.062); snow = 0.0; }
  else if (kind == ${GLASS}) {
    vec2 pane = abs(fract(q / vec2(0.62, 0.9) + 0.5) - 0.5) * vec2(0.62, 0.9);
    float bar = 1.0 - smoothstep(0.018, 0.022 + px, min(pane.x, pane.y));
    albedo = mix(vec3(0.03), vec3(0.16), bar);
    snow *= smoothstep(0.42, 0.56, noise(vP.xz * 0.9));
    shine = 1.0 - bar;
    burn = tone > 0.72 ? 1.0 - 0.9 * bar : 0.0;
  } else if (kind == ${FIBRE}) { albedo = (tone > 0.35 ? vec3(0.62, 0.63, 0.61) : vec3(0.07, 0.10, 0.16)) * grain; }
  else if (kind == ${PANEL}) {
    vec2 cell = abs(fract(q / vec2(0.16, 0.16)) - 0.5);
    float rim = max(abs(vOn.x) - vSize.x * 0.5 + 0.05, abs(vOn.z) - vSize.z * 0.5 + 0.05);
    albedo = mix(vec3(0.010, 0.014, 0.032) * (1.0 + 2.0 * step(0.46, max(cell.x, cell.y)) * (1.0 - smoothstep(0.02, 0.05, px))), vec3(0.34), smoothstep(-px, px * 0.5, rim));
    // It slides off, and stays along the lower edge.
    snow *= top ? smoothstep(0.52, 0.60, 0.42 * vOn.z / vSize.z + 0.38 + 0.35 * (noise(vP.xz * 1.6) - 0.3)) : 1.0;
    shine = 0.8;
  } else if (kind == ${DISH}) {
    float r = length(vec2(vOn.x, vOn.y - vSize.y * 0.5)) / (vSize.y * 0.5);
    if (r > 1.0) discard;
    albedo = vec3(0.46, 0.46, 0.44) * (0.65 + 0.35 * r) * grain;
    snow = 0.0;
  } else if (kind == ${BRICK}) {
    float course = fract(q.y / 0.07), joint = (1.0 - smoothstep(0.012, 0.035, px)) * step(0.80, course);
    albedo = mix(vec3(0.44, 0.19, 0.105), vec3(0.34, 0.20, 0.14), tone) * grain * (1.0 + 0.25 * (hash1(floor(q.y / 0.07)) - 0.5));
    albedo = mix(albedo, vec3(0.30, 0.27, 0.23), joint * 0.7);
    albedo *= 0.55 + 0.45 * smoothstep(0.0, 0.5, vSize.y - vOn.y);
  } else if (kind == ${DRAIN}) {
    // Zinc, or painted like the eaves. Each of the two faces seen is half of something round; the gutter has its irons, the pipe its rings and a shoe of cast iron.
    bool pipe = vSize.y > vSize.x;
    vec3 tint = tone < 0.5 ? vec3(0.27, 0.265, 0.25) : tone < 0.75 ? vec3(0.21, 0.13, 0.088) : vec3(0.40, 0.36, 0.285);
    float ring = abs(fract((pipe ? vOn.y : vOn.x) / (pipe ? 1.9 : 0.75)) - 0.5) * (pipe ? 1.9 : 0.75), held = 1.0 - smoothstep(0.02, 0.025 + px, ring);
    albedo = (pipe && vOn.y < 1.9 ? vec3(0.085, 0.088, 0.09) : tint) * grain * (1.0 - (pipe ? 0.0 : 0.45) * held + (pipe ? 0.35 : 0.0) * held);
    snow = top ? 0.85 : pipe ? 0.0 : smoothstep(0.022, 0.010, vSize.y - vOn.y);
    shine = 0.05;
  } else if (kind == ${EAVES}) {
    // Seen from the street: boards or plaster between the ends of the rafters, and darker towards the wall.
    float rafter = smoothstep(0.045 + px, 0.045 - px, abs(fract(vOn.x / 0.52) - 0.5) * 0.52);
    vec3 wood = mix(vec3(0.20, 0.125, 0.078), vec3(0.30, 0.215, 0.14), hash1(tone * 91.0));
    albedo = mix(tone < 0.6 ? wood * 0.72 : vec3(0.47, 0.42, 0.34), wood, mix(rafter, 0.17, smoothstep(0.06, 0.2, px)));
    albedo *= grain * (0.78 - 0.9 * vOn.z);
    snow = 0.0;
  } else { albedo = vec3(0.48, 0.49, 0.50) * grain; shine = 0.25; }
  if (!top) albedo *= 0.62 + 0.38 * smoothstep(0.0, 0.45, vOn.y + (vSize.y < 0.4 ? 0.4 : 0.0));
  albedo = mix(albedo, vec3(0.70, 0.765, 0.87) * (0.92 + 0.16 * noise(vP.xz * 2.1)), snow * uSnow);
  shine *= 1.0 - snow;
  float facing = 0.84 + 0.20 * N.y + 0.34 * dot(N.xz, vec2(-0.86, 0.51)), shut = 1.0 / (1.0 + 0.030 * max((1.0 / max(m.a, 0.02) - 1.0) / 0.11 - vP.y, 0.0));
  vec3 light = uSkyLight * facing * shut + m.rgb * exp(-vP.y * 0.16) * 0.8 + ${dusky(0.05, 0.032, 0.018)} * m.a;
  vec3 color = albedo * light + shine * uSkyLight * (0.16 + 0.7 * pow(1.0 - max(-dot(V, N), 0.0), 3.0)) + burn * (1.0 - snow) * vec3(0.95, 0.62, 0.30) * (0.35 + 0.5 * noise(vP.xz * 0.7));
  gl_FragColor = vec4(air(color, vP), vThin);
${OUTPUT}
}
`

/** A corner of a box standing on its foot: three faces, which is all that anybody sees of one at a time. */
const BLOCK = ((): { position: THREE.BufferAttribute; normal: THREE.BufferAttribute; index: THREE.BufferAttribute } => {
  const position: number[] = [], normal: number[] = [], index: number[] = []
  for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]] as const) {
    const first = position.length / 3
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      position.push((n[0] + u[0] * a + v[0] * b) / 2, (n[1] + u[1] * a + v[1] * b + 1) / 2, (n[2] + u[2] * a + v[2] * b) / 2)
      normal.push(...n)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  return { position: new THREE.Float32BufferAttribute(position, 3), normal: new THREE.Float32BufferAttribute(normal, 3), index: new THREE.Uint16BufferAttribute(index, 1) }
})()

interface Boxes { at: Float32Array; box: Uint16Array; count: number }

/** Everything that stands on the roofs of a tile. `drained`: with the gutters that hang from them. */
export function furnishRoofs({ position: p, info, tint, index, bounds: [x0, , z0, x1, , z1] }: Mesh, seed: number, drained = false): Boxes {
  const wide = Math.ceil((x1 - x0) / CELL) + 1, deep = Math.ceil((z1 - z0) / CELL) + 1, high = new Float32Array(wide * deep), random = seeded(seed)
  const at: number[] = [], box: number[] = []
  const between = (a: number, b: number): number => a + (b - a) * random()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]! * 3, b = index[i + 1]! * 3, c = index[i + 2]! * 3
    const ax = (p[a]! - x0) / CELL, az = (p[a + 2]! - z0) / CELL, bx = (p[b]! - x0) / CELL, bz = (p[b + 2]! - z0) / CELL, cx = (p[c]! - x0) / CELL, cz = (p[c + 2]! - z0) / CELL
    const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
    if (Math.abs(area) < 1e-4) continue
    for (let z = Math.max(0, Math.floor(Math.min(az, bz, cz))); z <= Math.min(deep - 1, Math.max(az, bz, cz)); z += 1) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(wide - 1, Math.max(ax, bx, cx)); x += 1) {
        const px = x + 0.5, pz = z + 0.5, u = ((bx - px) * (cz - pz) - (bz - pz) * (cx - px)) / area, v = ((cx - px) * (az - pz) - (cz - pz) * (ax - px)) / area
        if (u < 0 || v < 0 || u + v > 1) continue
        const y = u * p[a + 1]! + v * p[b + 1]! + (1 - u - v) * p[c + 1]!
        if (high[z * wide + x]! < y) high[z * wide + x] = y
      }
    }
  }
  const heightAt = (x: number, z: number): number => high[Math.floor((z - z0) / CELL) * wide + Math.floor((x - x0) / CELL)] ?? 0
  const clear = (x: number, z: number, y: number, r: number, slack = 0.05): boolean => {
    for (let k = 0; k < 8; k += 1) if (Math.abs(heightAt(x + Math.cos(k * 0.7854) * r, z + Math.sin(k * 0.7854) * r) - y) > slack) return false
    return Math.abs(heightAt(x, z) - y) <= slack
  }
  /** Taken: nothing else goes there. */
  const take = (x: number, z: number, r: number): void => {
    for (let j = -r; j <= r; j += CELL) for (let i = -r; i <= r; i += CELL) {
      const k = Math.floor((z + j - z0) / CELL) * wide + Math.floor((x + i - x0) / CELL)
      if (k >= 0 && k < high.length) high[k] = -1
    }
  }
  /** Puts boxes about a point, in metres along the house and across it. */
  const about = (x: number, y: number, z: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const put = (dx: number, dy: number, dz: number, w: number, h: number, d: number, kind: number, tone = 0, lean = 0, turn = 0): void => {
      at.push(x + c * dx - s * dz, y + dy, z + s * dx + c * dz, yaw + turn)
      box.push(Math.round(w * 100), Math.max(1, Math.round(h * 100)), Math.round(d * 100), kind + 16 * Math.round(lean * 10) + 256 * Math.floor(tone * 255))
    }
    const foot = (dx: number, dz: number, w: number, d: number): void => put(dx, 0.02, dz, w + 1.1, 0.02, d + 1.1, SHADE)
    return { put, foot }
  }
  type Hand = ReturnType<typeof about>
  const aerial = ({ put }: Hand, dx: number, dy: number, dz: number, tall: number): void => {
    const turn = between(0, 3)
    put(dx, dy, dz, 0.05, tall, 0.05, IRON)
    put(dx, dy + tall - 0.15, dz, 1.25, 0.035, 0.035, IRON, 0, 0, turn)
    // Its rods run across the boom, wherever the relay is.
    for (const [far, long] of [[-0.55, 0.75], [-0.2, 0.6], [0.15, 0.5], [0.5, 0.42]] as const) put(dx + Math.cos(turn) * far, dy + tall - 0.14, dz + Math.sin(turn) * far, 0.022, 0.022, long, IRON, 0, 0, turn)
  }
  const stack = ({ put, foot }: Hand, w: number, d: number, tall: number, tone: number, kind: number): void => {
    foot(0, 0, w, d)
    put(0, 0, 0, w, tall, d, kind, tone)
    put(0, tall, 0, w * 0.72, 0.2, d * 0.72, IRON)
    put(0, tall + 0.18, 0, w + 0.2, 0.09, d + 0.2, RENDER, 0.2)
  }
  const drum = ({ put, foot }: Hand, dx: number, r: number, tall: number, tone: number): void => {
    foot(dx, 0, r * 1.7, r * 1.7)
    // Four slabs crossed make eight sides.
    for (let k = 0; k < 4; k += 1) put(dx, 0.12, 0, r * 1.848, tall, r * 0.765, FIBRE, tone, 0, k * 0.7854)
  }

  // --- Gutters: along the lowest edge of every roof of tile, and a pipe from each down to whatever is under it ---
  const eaves = new Map<string, readonly [number, number, number, number, number, number]>(), name = (x: number, z: number, y: number): string => `${Math.round(x * 10)},${Math.round(z * 10)},${Math.round(y * 10)}`
  if (drained) for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k += 1) {
    const [a, b, c] = [index[i + k]!, index[i + ((k + 1) % 3)]!, index[i + ((k + 2) % 3)]!], y = p[a * 3 + 1]!
    if (!info[a * 4 + 3] || Math.abs(y - p[b * 3 + 1]!) > 0.02 || p[c * 3 + 1]! < y - 0.02 || Math.abs(y - heightOf(info[a * 4 + 1]!) - (info[a * 4 + 1]! > 1 ? 0.8 : 0.2)) > 0.03) continue
    let [ax, az, bx, bz] = [p[a * 3]!, p[a * 3 + 2]!, p[b * 3]!, p[b * 3 + 2]!]
    // As its front is told: from left to right for who looks at it.
    if ((bz - az) * (p[c * 3]! - ax) - (bx - ax) * (p[c * 3 + 2]! - az) > 0) [ax, az, bx, bz] = [bx, bz, ax, az]
    // Shared by two triangles, it is no edge.
    if (!eaves.delete(name(bx, bz, y) + name(ax, az, y))) eaves.set(name(ax, az, y) + name(bx, bz, y), [ax, az, bx, bz, y, info[a * 4 + 2]! / 256])
  }
  // Which way the eaves come to each corner, which way they leave it, and how much they turn there.
  const came = new Map<string, number>(), left = new Map<string, number>()
  for (const [ax, az, bx, bz, y] of eaves.values()) {
    const yaw = Math.atan2(bz - az, bx - ax)
    came.set(name(bx, bz, y), yaw)
    left.set(name(ax, az, y), yaw)
  }
  const turned = (corner: string): number => {
    const a = came.get(corner), b = left.get(corner)
    return a === undefined || b === undefined ? 0 : Math.atan2(Math.sin(b - a), Math.cos(b - a))
  }
  // Where the roof passes over a corner of its walls.
  const corners = new Set<string>()
  if (drained) for (let v = 0; v < p.length / 3; v += 1) if (info[v * 4 + 3]) corners.add(name(p[v * 3]!, p[v * 3 + 2]!, 0))
  const cornered = (x: number, z: number): boolean => [-0.1, 0, 0.1].some((i) => [-0.1, 0, 0.1].some((j) => corners.has(name(x + i, z + j, 0))))
  let nth = 0
  for (const [ax, az, bx, bz, y, tone] of eaves.values()) {
    const long = Math.hypot(bx - ax, bz - az)
    if (long < 0.5) continue
    const c = (bx - ax) / long, s = (bz - az) / long, yaw = Math.atan2(s, c), { put } = about(ax, y, az, yaw)
    const under = (u: number): number => Math.max(0, heightAt(ax + c * u + s * 0.8, az + s * u - c * 0.8))
    const wall = (u: number): readonly [number, number] => [ax + c * u - s * EAVE, az + s * u + c * EAVE]
    // The fronts drawn by hand bring their own cornice.
    if (under(long / 2) > y - 1 || refaced(...wall(long * 0.4), ...wall(long * 0.6))) continue
    put(long / 2, -0.1, -0.055, long + 0.06, 0.12, 0.13, DRAIN, tone)
    // The underside of the eaves, that nobody drew. A square corner belongs to the front that leaves it; an open one, to both, one a hair lower.
    const bend = turned(name(bx, bz, y)), reach = Math.max(0.3, long - (bend > 0 && bend < 1.2 ? 0 : EAVE * Math.tan(Math.max(-1.6, Math.min(1.9, bend)) / 2)))
    put(reach / 2, -0.05 - 0.01 * (nth++ % 2), EAVE / 2, reach, 0.04, EAVE, EAVES, tone)
    // One pipe to a front, a hand from the corner of its wall, which is not that of the eaves: these stand out from it.
    const start = name(ax, az, y), turn = turned(start)
    if (came.has(start) && Math.abs(turn) < 0.3) continue
    const corner = EAVE * Math.tan(turn / 2), u = corner + 0.34, foot = under(u)
    if (u > long - 1.5 || y - foot < 2.5 || !cornered(...wall(corner))) continue
    put(u, -0.36, 0.14, 0.085, 0.085, 0.42, DRAIN, tone, 0.5)
    put(u, foot - y, 0.335, 0.095, y - foot - 0.3, 0.095, DRAIN, tone)
  }

  let owed = random()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]! * 3, b = index[i + 1]! * 3, c = index[i + 2]! * 3
    const area = Math.abs((p[b]! - p[a]!) * (p[c + 2]! - p[a + 2]!) - (p[b + 2]! - p[a + 2]!) * (p[c]! - p[a]!)) / 2
    const tiled = info[index[i]! * 4 + 3]! > 0 || info[index[i + 1]! * 4 + 3]! > 0 || info[index[i + 2]! * 4 + 3]! > 0
    owed += area / (tiled ? 95 : 15)
    const yaw = ((tint?.[index[i]! * 4 + 3] ?? 0) / 256) * 1.570796
    for (; owed > 1; owed -= 1) {
      let u = random(), v = random()
      if (u + v > 1) { u = 1 - u; v = 1 - v }
      const x = p[a]! + u * (p[b]! - p[a]!) + v * (p[c]! - p[a]!), y = p[a + 1]! + u * (p[b + 1]! - p[a + 1]!) + v * (p[c + 1]! - p[a + 1]!), z = p[a + 2]! + u * (p[b + 2]! - p[a + 2]!) + v * (p[c + 2]! - p[a + 2]!)
      const roll = random(), tone = random(), hand = about(x, y, z, yaw)
      if (tiled) {
        // On a slope, chimneys through the tile, and an aerial strapped to one of them.
        if (!clear(x, z, y, 0.9, 0.75)) continue
        const w = between(0.55, 0.85), tall = between(1.4, 2.1), kind = roll < 0.45 ? BRICK : RENDER
        const deeper = about(x, y - 0.6, z, yaw)
        stack({ put: deeper.put, foot: () => {} }, w, between(0.6, 1.7), tall, tone, kind)
        if (tone > 0.55) stack({ put: (dx, dy, ...rest) => deeper.put(dx + w + 0.7, dy, ...rest), foot: () => {} }, 0.5, 0.5, tall - 0.3, tone, kind)
        if (roll > 0.7) aerial(deeper, w * 0.5 + 0.05, tall - 0.6, 0, between(1.8, 2.6))
        take(x, z, 2.2)
        continue
      }
      if (!clear(x, z, y, 1)) continue
      if (clear(x, z, y, 2.3)) {
        if (roll < 0.24) {
          const w = between(1.1, 2.1), d = between(1.4, 3), lean = random() < 0.5 ? 0 : 0.2
          hand.foot(0, 0, w, d)
          hand.put(0, 0, 0, w, 0.38, d, RENDER, tone * 0.5)
          hand.put(0, 0.36, 0, w - 0.14, 0.07, d - 0.14, GLASS, tone, lean)
          take(x, z, 2)
        } else if (roll < 0.42) {
          // Water heated by the sun: they all look south, whatever the house does.
          const south = about(x, y, z, between(-0.12, 0.12))
          for (const dx of random() < 0.6 ? [-0.56, 0.56] : [0]) {
            south.foot(dx, 0, 1, 1.4)
            south.put(dx, 0.22, 0, 1.04, 0.07, 1.6, PANEL, tone, 0.8)
            south.put(dx, 0, -0.62, 0.05, 1.35, 0.05, STEEL)
          }
          south.put(0, 1.42, -0.92, 1.5, 0.46, 0.46, STEEL, tone)
          take(x, z, 1.8)
        } else if (roll < 0.60) {
          const r = between(0.5, 0.72), tall = between(0.95, 1.4)
          drum(hand, 0, r, tall, tone)
          if (tone > 0.45) drum(hand, r * 2 + 0.35, r, tall, tone)
          take(x, z, 2.2)
        } else if (roll < 0.80) {
          // Along the house, to wherever it goes down.
          const long = between(2.4, 4.2), high_ = between(0.3, 0.5)
          hand.foot(0, 0, long, high_)
          hand.put(0, 0.14, 0, long, high_, high_ * 1.3, STEEL, tone)
          hand.put(long / 2 - 0.4, 0, 0, 0.85, 1.05, 1, COOLER, tone)
          take(x, z, 2.4)
        } else {
          hand.foot(0, 0, 0.2, 0.2)
          aerial(hand, 0, 0, 0, between(2.6, 4.4))
          if (tone > 0.5) hand.put(0.1, 1.1, 0.12, 0.8, 0.8, 0.05, DISH, tone, 0, between(-0.4, 0.8) - yaw)
          take(x, z, 1.4)
        }
      } else if (roll < 0.46) {
        const n = 1 + Math.floor(random() * 3), turn = random() < 0.5 ? 0 : Math.PI
        for (let k = 0; k < n; k += 1) {
          hand.foot((k - (n - 1) / 2) * 1.15, 0, 0.8, 0.3)
          hand.put((k - (n - 1) / 2) * 1.15, 0.12, 0, 0.86, random() < 0.2 ? 1.25 : 0.68, 0.34, COOLER, random(), 0, turn)
        }
        take(x, z, 1.6)
      } else if (roll < 0.80) {
        stack(hand, between(0.45, 0.7), between(0.5, 1.3), between(1.1, 1.8), tone, tone > 0.8 ? BRICK : RENDER)
        if (random() < 0.35) aerial(hand, 0.45, 0, 0, between(2.8, 3.8))
        take(x, z, 1.5)
      } else {
        hand.foot(0, 0, 0.25, 0.25)
        hand.put(0, 0, 0, 0.24, between(1.2, 2), 0.24, STEEL, tone)
        if (tone > 0.4) hand.put(0.5, 0.3, 0, 0.7, 0.7, 0.05, DISH, tone, 0, between(-0.4, 0.8) - yaw)
        take(x, z, 1.2)
      }
    }
  }
  return { at: new Float32Array(at), box: new Uint16Array(box), count: at.length / 4 }
}

export const rooftopMaterial = (uniforms: THREE.ShaderMaterialParameters['uniforms']): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ uniforms, vertexShader: ROOFTOP_VERTEX, fragmentShader: ROOFTOP_FRAGMENT, transparent: true, side: THREE.DoubleSide })

const SPOT = new THREE.Vector3()
/** Metres to a side of what is kept, or left out, together. */
const BLOCK_SIDE = 64
/** Things there is room for at once. If it is not enough, the farthest do without. And metres the eye goes before they are written again. */
const ROOM = 8000, STRIDE = 6

interface Block { at: Float32Array; box: Uint16Array; bounds: THREE.Box3; ball: THREE.Sphere; all: number; stout: number }

function blocks({ at, box, count }: Boxes): Block[] {
  const kept = new Map<string, number[]>()
  for (let i = 0; i < count; i += 1) {
    const key = `${Math.floor(at[i * 4]! / BLOCK_SIDE)},${Math.floor(at[i * 4 + 2]! / BLOCK_SIDE)}`, list = kept.get(key)
    if (list) list.push(i)
    else kept.set(key, [i])
  }
  return [...kept.values()].map((all) => {
    const fine = (i: number): boolean => { const kind = box[i * 4 + 3]! % 16; return kind === IRON || kind >= DRAIN }, stout = all.filter((i) => !fine(i)), list = [...stout, ...all.filter(fine)]
    const place = new Float32Array(list.length * 4), size = new Uint16Array(list.length * 4), bounds = new THREE.Box3()
    list.forEach((i, k) => {
      place.set(at.subarray(i * 4, i * 4 + 4), k * 4)
      size.set(box.subarray(i * 4, i * 4 + 4), k * 4)
      bounds.expandByPoint(SPOT.set(at[i * 4]!, at[i * 4 + 1]!, at[i * 4 + 2]!))
    })
    return { at: place, box: size, bounds: bounds.expandByScalar(4), ball: bounds.getBoundingSphere(new THREE.Sphere()), all: list.length, stout: stout.length }
  })
}

/** Those of the whole city, the nearest first. A tile is worked out the first time somebody comes near. */
export function buildRooftops(tiles: readonly Mesh[], material: THREE.Material, drained: boolean): THREE.Mesh {
  const geometry = new THREE.InstancedBufferGeometry(), at = new Float32Array(ROOM * 4), box = new Uint16Array(ROOM * 4)
  geometry.setAttribute('position', BLOCK.position)
  geometry.setAttribute('normal', BLOCK.normal)
  geometry.setIndex(BLOCK.index)
  geometry.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4))
  geometry.setAttribute('aBox', new THREE.InstancedBufferAttribute(box, 4))
  geometry.instanceCount = 0
  const waiting = tiles.map((roofs) => { const [x0, y0, z0, x1, y1, z1] = roofs.bounds, bounds = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1 + 4, z1)); return { roofs, bounds, ball: bounds.getBoundingSphere(new THREE.Sphere()) } })
  const near: Block[] = [], mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'rooftops'
  mesh.matrixAutoUpdate = false
  // Before anything else that lets light through: only their wires do.
  mesh.renderOrder = -0.5
  return inHand(mesh, STRIDE, (sight, eye) => {
    const within = ({ bounds, ball: { center, radius } }: { bounds: THREE.Box3; ball: THREE.Sphere }): boolean => bounds.distanceToPoint(eye) <= REACH + STRIDE && sight.sees(center.x, center.y, center.z, radius, center.distanceTo(eye))
    // No more than one tile to a picture, or the picture is late.
    const next = waiting.findIndex(within), [tile] = next < 0 ? [] : waiting.splice(next, 1)
    if (tile) near.push(...blocks(furnishRoofs(tile.roofs, Math.round(tile.roofs.bounds[0] * 7 + tile.roofs.bounds[2] * 13) & 0xffff, drained)))
    let count = 0
    for (const { block, far } of near.filter(within).map((block) => ({ block, far: block.bounds.distanceToPoint(eye) })).sort((a, b) => a.far - b.far)) {
      const many = Math.min(ROOM - count, far > FINE + STRIDE ? block.stout : block.all)
      at.set(block.at.subarray(0, many * 4), count * 4)
      box.set(block.box.subarray(0, many * 4), count * 4)
      count += many
    }
    return { count, more: !!tile }
  })
}
