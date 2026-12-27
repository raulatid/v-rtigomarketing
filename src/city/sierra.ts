/**
 * The sierra that closes Murcia to the south, in one piece with what stands on it: La Fuensanta, the villages at its foot
 * and the road that climbs to the sanctuary. It is where it is, five kilometres away and more, past what the camera
 * reaches: like Monteagudo, it is drawn first, on a clean slate, with every depth there is for itself.
 */
import * as THREE from 'three'
import { pines, shrine, shrineFloods, TERRACE_LAMPS } from './fuensanta'
import { COMMON, OUTPUT } from './glsl'
import type { Shared } from './materials'
import { BRICK, CONCRETE, EARTH, HOUSE, IRON, Model, PANE, ROCK, STATUE, TILE, TREE, mix, smooth, type Flood, type Vec } from './monteagudoModel'
import { dusky } from './nightSky'
import { seeded } from './shape'
import { TERRACE, groundAt } from './sierraRelief'
import type { Turns } from './turns'

type Way = readonly (readonly [number, number])[]
/** The road up from Santo Angel, till the hill hides it, and the one that comes down to Algezares. */
const ROADS: readonly Way[] = [
  [[560, 4840], [728, 5032], [747, 5089], [788, 5127], [847, 5159], [890, 5140], [914, 5100], [951, 5050], [1000, 4992], [1048, 4972], [1100, 5000], [1116, 5060], [1108, 5140], [1101, 5222]],
  [[1150, 4800], [1162, 4900], [1190, 4960], [1258, 4960], [1300, 4985], [1330, 5010], [1303, 5040], [1212, 5080], [1160, 5130], [1118, 5190], [1101, 5222]],
]
/** The villages: middle, how far they go, which way their streets run, houses, and floors of the tallest. */
const VILLAGES = [
  { x: 1560, z: 4390, wide: 420, deep: 330, turn: -0.62, houses: 150, floors: 4 }, { x: 1210, z: 4720, wide: 230, deep: 150, turn: -0.62, houses: 46, floors: 4 },
  { x: 60, z: 4760, wide: 480, deep: 260, turn: -0.2, houses: 100, floors: 4 }, { x: -880, z: 4830, wide: 560, deep: 380, turn: 0.04, houses: 150, floors: 4 }, { x: 3330, z: 3130, wide: 380, deep: 260, turn: -0.5, houses: 60, floors: 4 },
  // And the farms of the huerta before them.
  { x: 700, z: 3950, wide: 1900, deep: 560, turn: 0, houses: 110, floors: 1.5 },
] as const

/** The aerials of the tops: east, south, how tall. */
const MASTS = [[980, 7855, 58], [1120, 7850, 40], [860, 7880, 36], [1050, 7862, 22]] as const

/** Points along the roads, one every `gap` metres. */
function* along(way: Way, gap: number): Generator<readonly [number, number, number, number]> {
  let left = 0
  for (let k = 1; k < way.length; k += 1) {
    const [ax, az] = way[k - 1]!, [bx, bz] = way[k]!, long = Math.hypot(bx - ax, bz - az), east = (bx - ax) / long, south = (bz - az) / long
    let at = left
    for (; at < long; at += gap) yield [ax + east * at, az + south * at, east, south]
    left = at - long
  }
}
/** Street lamps of the sierra: east, height, south, and how strong. The last ones are the red lights of the aerials of El Relojero. */
export function sierraLamps(): readonly (readonly [number, number, number, number, number])[] {
  const lamps: [number, number, number, number, number][] = []
  ROADS.forEach((way, k) => {
    let side = 1
    for (const [x, z, east, south] of along(way, k ? 38 : 34)) {
      side = -side
      const px = x - south * side * 5, pz = z + east * side * 5
      if (Math.hypot(px - TERRACE.x, pz - TERRACE.z) > TERRACE.reach + 4) lamps.push([px, groundAt(px, pz) + 7, pz, 0.8, 0])
    }
  })
  for (const [x, y, z] of TERRACE_LAMPS) lamps.push([x, y, z, 0.9, 0])
  for (const [x, z, high] of MASTS) if (high > 30) lamps.push([x, groundAt(x, z) + high, z, 2.6, 1])
  return lamps
}

// --- The ground -------------------------------------------------------------------------------
const FROM = 91, TO = 252, COLUMNS = 410, NEAR = 3300
/** What stands on finer ground than the rest: the hill of the sanctuary. */
const PATCH = { x: 1030, z: 5130, half: 330, step: 13.2 }
const patched = (x: number, z: number): number => smooth(PATCH.half, PATCH.half - 60, Math.max(Math.abs(x - PATCH.x), Math.abs(z - PATCH.z)))

/** On a fan of bearings that opens from the cathedral: every column is as wide on the screen as any other, near or far. */
function* land(m: Model): Turns<void> {
  const ways: [number, number][] = [], rows: number[] = []
  for (let i = 0; i <= COLUMNS; i += 1) { const a = (mix(FROM, TO, i / COLUMNS) * Math.PI) / 180; ways.push([Math.sin(a), -Math.cos(a)]) }
  for (let r = NEAR; r < 18500; r *= r < 4550 ? 1.026 : r < 6200 ? 1.0185 : r < 9600 ? 1.026 : 1.05) rows.push(r)
  const wide = COLUMNS + 1, n = rows.length, high = new Float32Array(wide * n), rise = new Float32Array(wide * n), crest = new Float32Array(wide * n)
  for (let i = 0; i < wide; i += 1) {
    yield
    const [e, s] = ways[i]!
    // Nothing ends at a wall: at both ends it sinks into the plain.
    const edge = smooth(0, 10, i) * smooth(COLUMNS, COLUMNS - 33, i)
    let top = -1
    for (let j = 0; j < n; j += 1) {
      const r = rows[j]!, x = e * r, z = s * r, y = groundAt(x, z) * edge
      high[j * wide + i] = y - 16 * patched(x, z)
      crest[j * wide + i] = top
      top = Math.max(top, rise[j * wide + i] = (y - 420) / r)
    }
  }
  // What the crests before it hide is not even sent: neither from high over the city nor from any side of it.
  const seen = (i: number, j: number): boolean => {
    let top = 1
    for (let k = -10; k <= 10; k += 5) top = Math.min(top, crest[j * wide + Math.min(COLUMNS, Math.max(0, i + k))]!)
    return high[j * wide + i]! > 1.5 && rise[j * wide + i]! > top - 0.014
  }
  const id = new Int32Array(wide * n).fill(-1), none: Vec = [0, 0, 0]
  const at = (i: number, j: number): number => high[Math.min(n - 1, Math.max(0, j)) * wide + Math.min(COLUMNS, Math.max(0, i))]!
  const point = (i: number, j: number): number => {
    const k = j * wide + i
    if (id[k]! >= 0) return id[k]!
    const [e, s] = ways[i]!, r = rows[j]!, r0 = rows[Math.max(0, j - 1)]!, r1 = rows[Math.min(n - 1, j + 1)]!, y = high[k]!, step = ((TO - FROM) / COLUMNS / 180) * Math.PI * r
    // Slope away from the city and slope across; the second one along the way the bearing grows, which is south-west-ish: (-s, e).
    const out = (at(i, j + 1) - at(i, j - 1)) / (r1 - r0), across = (at(i + 1, j) - at(i - 1, j)) / (2 * step)
    const nx = -(e * out - s * across), nz = -(s * out + e * across), long = Math.hypot(nx, 1, nz)
    // How much sky it sees: less at the bottom of a ravine than on the spurs.
    const round = (at(i - 2, j) + at(i + 2, j) + at(i, j - 1) + at(i, j + 1)) / 4, open = Math.min(1, Math.max(0.12, 0.66 + (y - round) / (step * 1.6)))
    return (id[k] = m.vertex([e * r, y, s * r], nx / long, 1 / long, nz / long, ROCK, 1, open * 2.5, none))
  }
  for (let j = 0; j + 1 < n; j += 1) for (let i = 0; i < COLUMNS; i += 1) {
    if (i === 0) yield
    if (!seen(i, j) && !seen(i + 1, j) && !seen(i, j + 1) && !seen(i + 1, j + 1)) continue
    // Nor what turns its back on it, wherever one looks from.
    const a = j * wide + i, near = rows[j]!, long = rows[j + 1]! - near, broad = ((TO - FROM) / COLUMNS / 180) * Math.PI * near
    const out = Math.max(high[a + wide]! - high[a]!, high[a + wide + 1]! - high[a + 1]!) / long, across = Math.max(Math.abs(high[a + 1]! - high[a]!), Math.abs(high[a + wide + 1]! - high[a + wide]!)) / broad
    if (out + (across * 1200 + 400) / near < 0) continue
    const p = point(i, j), q = point(i + 1, j), r = point(i, j + 1), s = point(i + 1, j + 1)
    m.index.push(p, q, r, q, s, r)
  }
}
/** The hill of the sanctuary, close enough together for its terrace and the bends of the road. */
function hill(m: Model): void {
  const { x, z, half, step } = PATCH, n = Math.round((half * 2) / step), high = new Map<number, number>()
  const y = (i: number, j: number): number => {
    const key = j * 1000 + i
    let h = high.get(key)
    if (h === undefined) { const px = x - half + i * step, pz = z - half + j * step; high.set(key, h = groundAt(px, pz) - 17 * (1 - patched(px, pz))) }
    return h
  }
  m.cloth(n, n, (i, j) => [x - half + i * step, y(i, j), z - half + j * step], { kind: ROCK, flip: true, open: (i, j) => 2.5 * Math.min(1, Math.max(0.15, 0.7 + (y(i, j) * 4 - y(i - 2, j) - y(i + 2, j) - y(i, j - 2) - y(i, j + 2)) / 60)) })
}
/** Asphalt with its snow ploughed off, a little over the ground. */
function roads(m: Model): void {
  for (const way of ROADS) {
    const line = [...along(way, 12)]
    m.cloth(1, line.length - 1, (i, j) => { const [x, z, east, south] = line[j]!, s = i ? -4.4 : 4.4, px = x - south * s, pz = z + east * s; return [px, groundAt(x, z) + 1.3, pz] }, { kind: CONCRETE, flip: true })
  }
}

/** White and ochre boxes, row after row; only the sides the city sees. */
function villages(m: Model): void {
  const random = seeded(4711)
  for (const { x: cx, z: cz, wide, deep, turn, houses, floors } of VILLAGES) {
    const c = Math.cos(turn), s = Math.sin(turn)
    for (let k = 0; k < houses; k += 1) {
      const a = random() * Math.PI * 2, off = Math.sqrt(random()), u = Math.cos(a) * off * wide, v = Math.round((Math.sin(a) * off * deep) / 34) * 34 + (random() < 0.5 ? -7 : 7)
      const x = cx + u * c - v * s, z = cz + u * s + v * c, long = 9 + random() * 17, broad = 9 + random() * 4, y = groundAt(x, z), tall = 4 + Math.floor(random() ** 1.6 * floors) * 3.1, tone = 0.02 + random() * 0.96
      const at = (p: number, q: number, h: number): Vec => [x + (p * long * c - q * broad * s) / 2, y + h, z + (p * long * s + q * broad * c) / 2]
      for (const [u0, v0, u1, v1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const) {
        const e = ((u0 + u1) * c - (v0 + v1) * s) / 2, o = ((u0 + u1) * s + (v0 + v1) * c) / 2
        if ((e * x + o * z) / Math.hypot(x, z) > 0.12) continue // it looks away from the city
        m.face4([at(u0, v0, -4), at(u1, v1, -4), at(u1, v1, tall), at(u0, v0, tall)], HOUSE, 1, tone)
      }
      m.face4([at(-1, 1, tall), at(1, 1, tall), at(1, -1, tall), at(-1, -1, tall)], HOUSE, 1, tone)
    }
  }
}

/** The masts on El Relojero: a dark comb on the highest top there is. */
function aerials(m: Model): void {
  for (const [x, z, high] of MASTS) { const y = groundAt(x, z); m.block({ x, z, wide: high > 30 ? 5 : 2.5, deep: 5, from: y - 6, to: y + high, kind: IRON, batter: high > 30 ? 1.6 : 0 }) }
}

/** Orchards of the huerta, tree after tree along their ditches: without them the plain might be water. */
function orchards(m: Model): void {
  const random = seeded(1836)
  for (let k = 0; k < 100; k += 1) {
    const x = -1500 + random() * 4300, z = 3420 + random() * 900, turn = random() * 3.1, long = 7 + random() * 9
    for (let n = 0; n < long; n += 1) {
      const px = x + Math.cos(turn) * n * 16 + random() * 5, pz = z + Math.sin(turn) * n * 16 + random() * 5, tall = 4 + random() * 5
      if (Math.hypot(px, pz) > NEAR) m.gem([px, groundAt(px, pz) + tall * 0.35, pz], tall * 0.5, tall * 0.75, TREE)
    }
  }
}

// --- How it is painted ------------------------------------------------------------------------
/** How thick the air of the vega is, for whoever draws it. */
export const PLAIN_AIR = '0.00042'
const HEAD = /* glsl */ `
const vec3 MOON = vec3(0.740, 0.404, -0.538), CITY = vec3(-0.19, 0.17, -0.967); // which way each of them is
uniform sampler2D uTowns;
vec3 nightOn(vec3 N) {
  return uSkyLight * (0.42 + 0.42 * N.y) + ${dusky(0.225, 0.262, 0.345)} * max(dot(N, MOON), 0.0) + ${dusky(0.046, 0.04, 0.042)} * max(0.3 + 0.7 * dot(N, CITY), 0.0);
}
// One and the same air for the hill and for what is lit on it: as much of it as there are metres, and lower down the breath of
// the plain, with the glow of its towns. What it adds, and in w how much of what is behind it goes through.
vec4 airAt(vec3 p) {
  float far = distance(p, cameraPosition), low = exp(-pow(max(p.y, 0.0) * 0.022 * min(1.0, 6500.0 / far), 1.5));
  float haze = mix(1.0 - exp(-far / 11500.0), 1.0 - exp(-far * ${PLAIN_AIR}), low);
  return vec4(uFogFar * haze + vec3(0.050, 0.030, 0.016) * textureLod(uTowns, p.xz / 28000.0 + 0.5, 0.0).r * exp(-far * 0.00016) * low, 1.0 - haze);
}
`
const PLACE = /* glsl */ `
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  // The camera reaches 4200 metres: here every depth from 300 to 30000 is its own.
  gl_Position.z = mix(-0.95, 0.95, (1.0 / 300.0 - 1.0 / gl_Position.w) / (1.0 / 300.0 - 1.0 / 30000.0)) * gl_Position.w;
`
/** The hills fill a tenth of the screen: their light and their air are worked out once for every corner. */
const LAND_VERTEX = /* glsl */ `
${COMMON}
${HEAD}
attribute vec4 aFace;
attribute vec4 aLit;
varying vec4 vGround; // east, height, south, and how level it is
varying vec4 vLight; // and what helps pines to grow
varying vec3 vAir;
void main() {
  vec3 N = normalize(aFace.xyz);
  float open = aLit.w * 1.02;
  vec4 air = airAt(position);
  vGround = vec4(position, N.y);
  vLight = vec4((aLit.rgb * aLit.rgb * 6.0 + nightOn(N) * (0.22 + 0.78 * open)) * air.w, 0.30 * (0.72 - open) + 0.00016 * (300.0 - position.y) - 1.275 + smoothstep(12.0, 40.0, position.y));
  vAir = air.rgb;
${PLACE}
}
`
const LAND_FRAGMENT = /* glsl */ `
${COMMON}
varying vec4 vGround;
varying vec4 vLight;
varying vec3 vAir;
void main() {
  // Pines, thicker in the ravines and on the lower slopes; between them snow, and bare rock where it is too steep for either.
  float y = vGround.y, wood = fbm(vGround.xz * 0.0125 + 3.0), crown = fbm(vGround.xz * 0.14 + 7.0);
  float bare = (1.0 - smoothstep(0.66, 0.84, vGround.w + 0.5 * crown - 0.25)) * smoothstep(90.0, 330.0, y + 260.0 * wood - 130.0);
  float pine = smoothstep(0.24, 0.50, wood + 0.55 * crown + vLight.w) * (1.0 - bare);
  vec3 albedo = mix(vec3(0.135, 0.115, 0.085), vec3(0.74, 0.80, 0.90), uSnow * (0.35 + 0.5 * smoothstep(0.40, 0.62, crown)));
  albedo = mix(albedo, vec3(0.27, 0.215, 0.17) * (0.55 + 0.9 * crown), bare);
  // On the crowns the snow stays in handfuls, more the higher they grow.
  albedo = mix(albedo, mix(vec3(0.024, 0.032, 0.026), vec3(0.30, 0.34, 0.40), uSnow * smoothstep(0.50, 0.74, crown) * (0.35 + 0.5 * smoothstep(80.0, 480.0, y))), pine * 0.94);
  gl_FragColor = vec4(albedo * vLight.rgb + vAir, 1.0);
${OUTPUT}
}
`
const VERTEX = /* glsl */ `
${COMMON}
${HEAD}
attribute vec4 aFace; // normal, and what it is made of
attribute vec4 aLit; // the lamps on it, and how much sky it sees or, on a house, its number
varying vec3 vP;
varying vec3 vN;
varying vec4 vLit;
varying vec4 vAir;
flat varying float vKind;
void main() {
  vN = aFace.xyz;
  vKind = floor(aFace.w * 127.0 + 0.5);
  vLit = vec4(aLit.rgb * aLit.rgb * 6.0 + nightOn(normalize(aFace.xyz)), aLit.w * 2.55);
  vP = position;
  vAir = airAt(position);
${PLACE}
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vN;
varying vec4 vLit;
varying vec4 vAir;
flat varying float vKind;
void main() {
  vec3 N = normalize(vN);
  int kind = int(vKind + 0.5);
  float y = vP.y, bed = smoothstep(0.55, 0.85, N.y) * 0.9;
  vec3 albedo, glow = vec3(0.0);
  if (kind == ${TREE}) {
    albedo = mix(vec3(0.030, 0.040, 0.032), vec3(0.30, 0.34, 0.40), uSnow * 0.22);
    bed = smoothstep(0.15, 0.8, N.y) * 0.62;
  } else if (kind == ${HOUSE}) {
    float tone = vLit.w, one = hash1(tone * 91.7 + 0.37), close = 1.0 - smoothstep(0.3, 1.1, fwidth(y) + fwidth(vP.x)), wall = 1.0 - smoothstep(0.3, 0.6, N.y);
    albedo = tone < 0.62 ? vec3(0.52, 0.49, 0.44) : tone < 0.86 ? vec3(0.50, 0.37, 0.21) : vec3(0.38, 0.24, 0.17);
    // Windows, till they are finer than a pixel; then what is left is their mean.
    vec2 room = vec2(dot(vP.xz, normalize(vec2(-N.z, N.x) + 0.0001)), y) / vec2(3.1, 3.1), hole = abs(fract(room) - 0.5);
    float pane = step(hole.x, 0.17) * step(hole.y, 0.24) * step(0.70, hash2(floor(room) + floor(one * 90.0)));
    glow = vec3(0.95, 0.55, 0.22) * wall * mix(0.012 + 0.075 * one * one, pane * 0.8, close);
  } else if (kind == ${EARTH}) {
    albedo = vec3(0.42, 0.34, 0.25) * (0.7 + 0.6 * fbm(vP.xy * 0.6));
  } else if (kind == ${BRICK}) {
    // Rubble between bands of brick.
    albedo = vec3(0.40, 0.225, 0.15) * (0.75 + 0.5 * fbm(vec2(vP.x + vP.z, y) * 0.5));
  } else if (kind == ${CONCRETE}) {
    // The carved stone of the portal, and the asphalt, which lies flat.
    albedo = N.y > 0.8 ? vec3(0.10, 0.10, 0.105) : vec3(0.60, 0.48, 0.34) * (0.6 + 0.8 * fbm(vec2(vP.x - vP.z, y) * 0.8));
    bed *= N.y > 0.8 ? 0.25 : 1.0;
  } else if (kind == ${STATUE}) {
    albedo = vec3(0.72, 0.685, 0.60);
  } else if (kind == ${TILE}) {
    albedo = vec3(0.115, 0.10, 0.082);
    bed *= 0.55;
  } else {
    albedo = vec3(0.022, 0.020, 0.018);
    bed = 0.0;
    if (kind == ${PANE}) glow = vec3(0.95, 0.56, 0.23) * 0.7;
  }
  gl_FragColor = vec4((mix(albedo, vec3(0.74, 0.80, 0.90), bed * uSnow) * vLit.rgb + glow) * vAir.w + vAir.rgb, 1.0);
${OUTPUT}
}
`
/** A strip round the camera, where the horizon is drawn: whatever the sierra covered ends up there, past the last house and nearer than the plain and the sky. */
const SEAL_VERTEX = /* glsl */ `
void main() { gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0); }
`
/** The depth buffer tells apart what is three metres from it that far, at best: the lamps are nearer by twenty five, the plain further by as much. */
const SEAL_AT = 3672

/** Which way the strip lies, in degrees clockwise from the north, and from end to end: with room for whoever goes about the city. */
const MIDDLE = 167.5, WIDE = 195
/** Where it ends, east and south: going about, now one and now another is the last of it to be seen. */
const EAST = [[3745, 220], [6971, 122], [8782, 153], [18351, 320]] as const, WEST = [[-3666, 2593], [-6690, 3018], [-8776, 3603], [-14865, 5515], [-17208, 6385]] as const
/** How far round from the south that is, towards the east (-1) or the west. */
const farthest = (ends: readonly (readonly [number, number])[], x: number, z: number, side: number): number => ends.reduce((far, [east, south]) => Math.max(far, side * Math.atan2(x - east, south - z)), -Math.PI)
const VIEW = new THREE.Matrix4(), SLICES = 8
/** Whether any of it can be in the picture. The camera's reach ends long before it, and it is not where it seems: of a sphere round it, now an end was left out until it jumped in, and now all of it, by whoever looked straight at it. */
export function facesSierra({ matrixWorld: { elements: at }, matrixWorldInverse, projectionMatrix }: THREE.Camera): boolean {
  const x = at[12]!, z = at[14]!, east = -farthest(EAST, x, z, -1), wide = farthest(WEST, x, z, 1) - east, e = VIEW.multiplyMatrices(projectionMatrix, matrixWorldInverse).elements
  // How steep, from its nearest foot to over its tops.
  const low = -0.02 - Math.max(0, at[13]!) / 2200, high = 0.2
  next: for (let slice = 0; slice < SLICES; slice += 1) {
    for (let side = 0; side < 4; side += 1) {
      const row = side >> 1, sign = side & 1 ? -1 : 1, a = e[3]! + sign * e[row]!, b = e[7]! + sign * e[row + 4]!, c = e[11]! + sign * e[row + 8]!
      let inside = false
      for (let corner = 0; corner < 4 && !inside; corner += 1) { const way = east + (wide * (slice + (corner & 1))) / SLICES; inside = b * (corner & 2 ? high : low) + c * Math.cos(way) - a * Math.sin(way) >= 0 }
      if (!inside) continue next
    }
    return true
  }
  return false
}
export function* buildSierra(shared: Shared, uTowns: THREE.IUniform<THREE.Texture>): Turns<THREE.Group> {
  const { white, amber } = shrineFloods(), street: Flood[] = sierraLamps().filter((lamp) => !lamp[4]).map(([x, y, z]) => ({ at: [x, y, z], far: 9, power: 2.2 }))
  const model = new Model({ castle: amber, christ: white, street, streetTop: 170 }, 110000, 0)
  yield
  shrine(model)
  yield
  aerials(model)
  villages(model)
  yield
  roads(model)
  yield
  orchards(model)
  yield
  pines(model, (x, z) => ROADS.some((way) => way.some(([px, pz], k) => { const q = way[k + 1]; if (!q) return false; const dx = q[0] - px, dz = q[1] - pz, t = Math.min(1, Math.max(0, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - px - dx * t, z - pz - dz * t) < 10 })))
  const things = model.index.length
  yield
  hill(model)
  yield
  yield* land(model)
  yield

  const { count, at, face, lit, index } = model, geometry = new THREE.BufferGeometry(), strip = new THREE.BufferGeometry(), group = Object.assign(new THREE.Group(), { name: 'sierra' })
  geometry.setAttribute('position', new THREE.BufferAttribute(at.slice(0, count * 3), 3))
  geometry.setAttribute('aFace', new THREE.BufferAttribute(face.slice(0, count * 4), 4, true))
  geometry.setAttribute('aLit', new THREE.BufferAttribute(lit.slice(0, count * 4), 4, true))
  geometry.setIndex(new THREE.BufferAttribute(count > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1))
  geometry.addGroup(0, things, 0)
  geometry.addGroup(things, index.length - things, 1)
  const ring: number[] = [], seam: number[] = []
  for (let i = 0; i <= 40; i += 1) {
    const a = ((MIDDLE - WIDE / 2 + (i / 40) * WIDE) * Math.PI) / 180
    for (const y of [900, -2600]) ring.push(Math.sin(a) * SEAL_AT, y, -Math.cos(a) * SEAL_AT)
    if (i < 40) seam.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  }
  strip.setAttribute('position', new THREE.Float32BufferAttribute(ring, 3))
  strip.setIndex(seam)
  const add = (shape: THREE.BufferGeometry, order: number, material: THREE.ShaderMaterial | THREE.ShaderMaterial[]): void => {
    const mesh = new THREE.Mesh(shape, material)
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = order
    group.add(mesh)
  }
  const uniforms = { ...shared, uTowns }
  add(geometry, -20, [new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }), new THREE.ShaderMaterial({ uniforms, vertexShader: LAND_VERTEX, fragmentShader: LAND_FRAGMENT })])
  add(strip, -19, new THREE.ShaderMaterial({ vertexShader: SEAL_VERTEX, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide, colorWrite: false, depthFunc: THREE.GreaterDepth }))
  return group
}
