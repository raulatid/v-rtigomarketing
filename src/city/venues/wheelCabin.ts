/**
 * A cabin of the wheel as whoever sits in it sees it: posts and seals, two upholstered benches, a floor of chequered plate, a rail to
 * hold on to, a door of two leaves, a skylight in its frame and the snow that has settled outside. The seven nearest are this one, and are seen
 * from outside. Everything to the measures it is drawn with (`DRAWN`): the card makes it larger. From the pin it hangs by: `x` along the avenue, `z` along the axle, the door towards the river (`wheelPlan.ts`).
 */
import { seeded } from '../shape'
import type { Turns } from '../turns'
import { Clay, type Vec3 } from './belfryClay'
import { DRAWN, FRAME } from './wheelPlan'

/** What a face is of: `wheelShader.ts` knows each by its number. It goes in what the belfry's clay keeps for its bells. */
export const OF = { skin: 0, lining: 1, rubber: 2, hide: 3, deck: 4, steel: 5, lamp: 6, snow: 7, dark: 8, grille: 9, iron: 10, bolt: 11, channel: 12, post: 13 } as const
/** What it moves with: the cabin, a leaf of its door, or the back of a bench, that goes down behind its seat: the one towards the Malecón and the one towards the cathedral. */
export const BODY = 0, LEFT = 1, RIGHT = 2, HITHER = 3, YONDER = 4
/** How far down a back goes: in the rider's cabin, for the city to be seen over it; in the others the near one, for the bench beyond it to be seen. */
export const LOWERED = { mine: 0.305, near: 0.365 } as const
/** Along the bench: where one seat ends and the next begins, and the piping of its ends. */
export const SEAM = 0.238, HEM = 0.694
const { half, deep, ceiling, lintel, sill, floor, foot, door } = DRAWN
/** Its corners. */
const ROUND = 0.08, ARC = 5
/** The door hangs outside, and its leaves slide over the panes at its sides. */
const LEAF = { near: 0.818, far: 0.845 } as const

type Ring = { at: readonly [number, number]; out: readonly [number, number] }[]
/** Round it from one jamb of the door to the other by the back, or the whole way, so far outside its glass. */
function round(off: number, whole: boolean): Ring {
  const u = half + off, w = deep + off, r = Math.max(0.012, ROUND + off), ring: Ring = [{ at: [door, w], out: [0, 1] }]
  for (const [k, [a, b]] of ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).entries()) for (let i = 0; i <= ARC; i += 1) {
    const t = Math.PI / 2 - (k + i / ARC) * (Math.PI / 2), out = [Math.cos(t), Math.sin(t)] as const
    ring.push({ at: [a * (u - r) + out[0] * r, b * (w - r) + out[1] * r], out })
  }
  ring.push({ at: [-door, w], out: [0, 1] })
  if (whole) ring.push(ring[0]!)
  return ring
}
/** Drawn round it: `profile`, how far out and how high, one after another; its face is to the right of the way it goes. */
function band(clay: Clay, who: number, whole: boolean, profile: readonly (readonly [number, number])[]): void {
  clay.who = who
  const rings = profile.map(([off]) => round(off, whole)), many = rings[0]!.length - 1
  let far = 0
  const run = rings[0]!.map(({ at }, i, all) => { const from = all[i - 1]?.at ?? at; return (far += Math.hypot(at[0] - from[0], at[1] - from[1])) })
  const down = profile.map(() => 0)
  profile.forEach(([r, y], j) => { const [r0, y0] = profile[j - 1] ?? [r, y]; down[j] = (down[j - 1] ?? 0) + Math.hypot(r - r0, y - y0) })
  // Each stretch on its own, or a corner would be shaded as a curve.
  for (let j = 0; j + 1 < profile.length; j += 1) {
    clay.net(many, 1, (i, k) => { const { at } = rings[j + k]![i]!; return { p: [at[0], profile[j + k]![1], at[1]], u: run[i]!, v: down[j + k]! } })
  }
}
/** The same with its stretches run into each other: a skin with no edges. */
function shell(clay: Clay, who: number, whole: boolean, profile: readonly (readonly [number, number])[], rough: (i: number, j: number) => number = () => 0): void {
  clay.who = who
  const rings = profile.map(([off]) => round(off, whole)), many = rings[0]!.length - 1
  clay.net(many, profile.length - 1, (i, j) => { const { at, out } = rings[j]![i]!, h = rough(i % (many - (whole ? 1 : 0)), j); return { p: [at[0] + out[0] * h * 0.4, profile[j]![1] + h, at[1] + out[1] * h * 0.4], u: (at[0] - at[1]) * 0.8, v: profile[j]![1] + profile[j]![0] } })
}

/** The seals of an opening, inside and out: `wide` and `tall` from its lower left corner, seen from inside. */
function seal(clay: Clay, origin: Vec3, right: Vec3, back: Vec3, wide: number, tall: number): void {
  clay.who = OF.rubber
  clay.within(origin, right, [0, 1, 0], back, () => {
    for (const [z0, z1] of [[0.004, 0.017], [-0.018, -0.006]] as const) {
      clay.box(0, wide, 0, 0.013, z0, z1); clay.box(0, wide, tall - 0.013, tall, z0, z1)
      clay.box(0, 0.013, 0.013, tall - 0.013, z0, z1, 'yY'); clay.box(wide - 0.013, wide, 0.013, tall - 0.013, z0, z1, 'yY')
    }
  })
}

/** Its windows: where each begins, seen from inside, which way it runs and which way is in. The glass goes in them. */
interface Pane { origin: Vec3; right: Vec3; back: Vec3; wide: number; tall: number; moves: number }
const high = lintel - sill, side = deep - ROUND, front = half - ROUND, jamb = door + 0.045
const PANES: readonly Pane[] = [
  { origin: [half - 0.012, sill, -side], right: [0, 0, 1], back: [-1, 0, 0], wide: side * 2, tall: high, moves: BODY },
  { origin: [-half + 0.012, sill, side], right: [0, 0, -1], back: [1, 0, 0], wide: side * 2, tall: high, moves: BODY },
  { origin: [-front, sill, -deep + 0.012], right: [1, 0, 0], back: [0, 0, 1], wide: front * 2, tall: high, moves: BODY },
  { origin: [front, sill, deep - 0.012], right: [-1, 0, 0], back: [0, 0, -1], wide: front - jamb, tall: high, moves: BODY },
  { origin: [-jamb, sill, deep - 0.012], right: [-1, 0, 0], back: [0, 0, -1], wide: front - jamb, tall: high, moves: BODY },
]
/** Of the leaves of the door: nearly to the floor. */
const STILE = 0.034, LOW = floor + 0.1, TOP = lintel - 0.045
const LEAVES: readonly Pane[] = ([[LEFT, -STILE], [RIGHT, door - STILE + 0.012]] as const).map(([moves, from]) => ({ origin: [from, LOW, (LEAF.near + LEAF.far) / 2], right: [-1, 0, 0], back: [0, 0, -1], wide: door + 0.012 - STILE * 2, tall: TOP - LOW, moves }))
/** Half the skylight. */
const HATCH = 0.39

/** Its glass: each pane its size in the tone, and where one is on it in metres. Its lot is in `who`; the skylight, from 100. */
export function layGlass(clay: Clay): void {
  for (const [i, { origin: [x, y, z], right: [a, , c], wide, tall, moves }] of [...PANES, ...LEAVES].entries()) {
    clay.who = i + 1
    clay.what = moves
    clay.tone = [wide, tall, 1]
    clay.quad([x, y, z], [x + a * wide, y, z + c * wide], [x + a * wide, y + tall, z + c * wide], [x, y + tall, z], [0, 0])
  }
  const u = half - HATCH, w = deep - HATCH
  clay.who = 101
  clay.what = BODY
  clay.tone = [u * 2, w * 2, 1]
  clay.quad([-u, -0.262, w], [u, -0.262, w], [u, -0.262, -w], [-u, -0.262, -w], [0, 0])
}

/** `fine`: with its seats sunk where they are sewn and all the unevenness of its snow; without, on a telephone. */
export function* layCabin(clay: Clay, fine = true): Turns<void> {
  const random = seeded(71), lumps = Array.from({ length: 400 }, () => random())
  clay.what = BODY
  clay.tone = [1, 1, 1]
  // --- Its shell: what hangs under the windows, the band of light round it, and the roof with its skylight --------------------
  shell(clay, OF.skin, false, [[-0.13, foot], [-0.04, foot + 0.008], [-0.004, foot + 0.03], [0.012, foot + 0.075], [0.014, -1.69], [0.014, -1.66]])
  band(clay, OF.lamp, false, [[0.014, -1.655], [0.019, -1.65], [0.019, -1.625], [0.012, -1.62]])
  band(clay, OF.skin, false, [[0.014, -1.62], [0.012, sill - 0.006], [0.006, sill], [-FRAME, sill]])
  band(clay, OF.lining, false, [[-FRAME, sill], [-FRAME, floor + 0.05]])
  band(clay, OF.rubber, false, [[-FRAME - 0.006, floor + 0.05], [-FRAME - 0.012, floor]])
  // Its belly, that whoever goes up behind it has over their head: sheet, and the ribs that hold the floor.
  clay.who = OF.channel
  clay.quad([-0.72, foot + 0.002, -0.68], [0.72, foot + 0.002, -0.68], [0.72, foot + 0.002, 0.68], [-0.72, foot + 0.002, 0.68])
  for (const x of [-0.46, 0, 0.46]) clay.box(x - 0.022, x + 0.022, foot - 0.016, foot + 0.002, -0.62, 0.62, 'Y')
  clay.who = OF.deck
  clay.quad([-half + FRAME, floor, deep - FRAME], [half - FRAME, floor, deep - FRAME], [half - FRAME, floor, -deep + FRAME], [-half + FRAME, floor, -deep + FRAME], [0, 0])
  yield
  band(clay, OF.lining, true, [[-FRAME, ceiling], [-FRAME, -0.442]])
  band(clay, OF.lamp, true, [[-FRAME, -0.442], [-FRAME, -0.461]])
  band(clay, OF.lining, true, [[-FRAME, -0.461], [-FRAME, lintel], [0.004, lintel]])
  shell(clay, OF.skin, true, [[0.004, lintel], [0.022, -0.494], [0.03, -0.478]])
  band(clay, OF.lamp, true, [[0.03, -0.478], [0.034, -0.474], [0.034, -0.45], [0.03, -0.446]])
  shell(clay, OF.skin, true, [[0.03, -0.446], [0.028, -0.424], [0.012, -0.39], [-0.04, -0.345], [-0.15, -0.298], [-0.3, -0.27], [-0.36, -0.262]])
  band(clay, OF.rubber, true, [[-0.36, -0.262], [-0.366, -0.244], [-0.386, -0.244], [-0.392, -0.268]])
  // The well of the skylight, and the frame that finishes it under the ceiling.
  band(clay, OF.rubber, true, [[-HATCH - 0.012, -0.27], [-HATCH, -0.27], [-HATCH, -0.283]])
  band(clay, OF.lining, true, [[-HATCH, -0.283], [-HATCH, ceiling - 0.018]])
  band(clay, OF.post, true, [[-HATCH, ceiling - 0.018], [-HATCH + 0.008, ceiling - 0.026], [-HATCH + 0.066, ceiling - 0.026], [-HATCH + 0.08, ceiling]])
  band(clay, OF.lining, true, [[-HATCH + 0.08, ceiling], [-FRAME, ceiling]])
  yield
  // --- Its frame ----------------------------------------------------------------------------------------------------------------
  const outer = round(0, false), inner = round(-FRAME, false)
  for (let k = 0; k < 4; k += 1) {
    const from = 1 + k * (ARC + 1), post = (ring: Ring, flip: boolean): void => clay.net(ARC, 1, (i, j) => { const [u, w] = ring[from + i]!.at; return { p: [u, j ? lintel : sill, w], u: i * 0.02, v: j * high } }, flip)
    clay.who = OF.skin
    post(outer, false)
    clay.who = OF.post
    post(inner, true)
    for (const [i, turned] of [[from, false], [from + ARC, true]] as const) {
      const [a, b] = outer[i]!.at, [c, d] = inner[i]!.at, ends = [[a, b], [c, d]] as const, [p, q] = turned ? [ends[1], ends[0]] : ends
      clay.quad([q[0], sill, q[1]], [p[0], sill, p[1]], [p[0], lintel, p[1]], [q[0], lintel, q[1]], [0, 0])
    }
  }
  for (const s of [-1, 1]) { clay.who = OF.post; clay.box(Math.min(s * door, s * jamb), Math.max(s * door, s * jamb), floor, lintel, deep - FRAME, deep, 'yY') }
  for (const { origin, right, back, wide, tall } of PANES) seal(clay, origin, right, back, wide, tall)
  yield
  // --- The door: its sill, its rail outside, and two leaves with a seal where they meet ---------------------------------------
  clay.who = OF.steel
  clay.box(-door - 0.02, door + 0.02, foot + 0.012, floor + 0.006, deep - FRAME - 0.03, 0.85)
  clay.who = OF.skin
  clay.box(-half + 0.05, half - 0.05, lintel - 0.012, lintel + 0.05, 0.8, 0.857)
  for (const [k, { moves, origin, wide, tall, right, back }] of LEAVES.entries()) {
    const [u0, u1] = k ? [0.004, door + 0.012] : [-door - 0.012, -0.004]
    clay.what = moves
    clay.who = OF.lining
    clay.box(u0, u0 + STILE - 0.004, floor + 0.012, lintel, LEAF.near, LEAF.far, 'yY'); clay.box(u1 - STILE + 0.004, u1, floor + 0.012, lintel, LEAF.near, LEAF.far, 'yY')
    clay.box(u0, u1, floor + 0.012, LOW, LEAF.near, LEAF.far, 'y'); clay.box(u0, u1, TOP, lintel, LEAF.near, LEAF.far, 'Y')
    seal(clay, origin, right, back, wide, tall)
    clay.who = OF.rubber
    clay.box(k ? 0 : -0.004, k ? 0.004 : 0, floor + 0.012, lintel, LEAF.near + 0.004, LEAF.far - 0.004, 'yY')
    // What one pulls it by.
    const s = k ? 1 : -1, at = s * 0.062
    clay.who = OF.steel
    clay.rod([at, -1.62, LEAF.near - 0.045], [at, -1.18, LEAF.near - 0.045], 0.0095, 9)
    for (const y of [-1.6, -1.2]) clay.rod([at, y, LEAF.near - 0.045], [s * 0.02, y, LEAF.near + 0.002], 0.007, 7)
  }
  clay.what = BODY
  yield
  // --- Two upholstered benches, and a rail before the windows -------------------------------------------------------------------------------
  for (const s of [-1, 1] as const) {
    clay.who = OF.hide
    cushion(clay, s, SEAT, fine)
    clay.what = s < 0 ? HITHER : YONDER
    cushion(clay, s, BACK, fine)
    clay.what = BODY
    clay.who = OF.grille
    const u = s * 0.455
    if (s > 0) clay.quad([u, floor, -0.745], [u, floor, 0.745], [u, -1.74, 0.745], [u, -1.74, -0.745], [0, 0])
    else clay.quad([u, floor, 0.745], [u, floor, -0.745], [u, -1.74, -0.745], [u, -1.74, 0.745], [0, 0])
    rail(clay, [s * (half - 0.1), RAIL, -0.66], [s * (half - 0.1), RAIL, 0.66], [s, 0, 0], fine)
  }
  rail(clay, [-0.66, RAIL, -deep + 0.1], [0.66, RAIL, -deep + 0.1], [0, 0, -1], fine)
  yield
  // --- What it hangs by: two plates and a collar round the pin -------------------------------------------------------------------
  for (const w of [-0.52, 0.52]) {
    clay.who = OF.iron
    const wide = 0.27, thin = 0.075, y0 = -0.285, y1 = -0.02
    for (const z of [w - 0.011, w + 0.011]) { const out = z > w; const q: [Vec3, Vec3, Vec3, Vec3] = [[-wide, y0, z], [wide, y0, z], [thin, y1, z], [-thin, y1, z]]; if (out) clay.quad(...q); else clay.quad(q[1], q[0], q[3], q[2]) }
    for (const s of [-1, 1]) { const a: Vec3 = [s * wide, y0, w + s * 0.011], b: Vec3 = [s * wide, y0, w - s * 0.011], c: Vec3 = [s * thin, y1, w - s * 0.011], d: Vec3 = [s * thin, y1, w + s * 0.011]; clay.quad(a, b, c, d) }
    collar(clay, w, 0.05, 0.088)
    clay.who = OF.bolt
    for (const u of [-0.19, 0.19]) for (const s of [-1, 1]) collar(clay, w + s * 0.014, 0.008, 0.016, u, -0.235, 6)
  }
  yield
  // --- The snow of some hours: on the roof, round the skylight, and against the foot of each window ----------------------------
  const lump = (i: number, j: number): number => (lumps[(i * 13 + j * 7) % 400]! - 0.35) * 0.016
  shell(clay, OF.snow, true, [[0.0, -0.372], [-0.022, -0.34], [-0.06, -0.312], [-0.14, -0.272], [-0.24, -0.246], [-0.315, -0.238], [-0.35, -0.258]], (i, j) => (j === 0 || j === 6 ? 0 : lump(i, j)))
  clay.who = OF.snow
  const HEAP = fine ? 4 : 3
  for (const [n, { origin: [x, y, z], right: [a, , c], back: [e, , g], wide }] of PANES.entries()) {
    // Heaped by the wind: more in one corner than in the other, and thin where the glass is warm.
    const many = Math.round(wide * (fine ? 28 : 18)), at = (t: number): number => lumps[(Math.floor(t) + n * 31) % 400]!, wave = (t: number): number => { const k = t % 1, s = k * k * (3 - 2 * k); return at(t) * (1 - s) + at(t + 1) * s }
    const heap = (i: number): number => { const t = i / many, end = Math.min(1, 14 * Math.min(t, 1 - t)); return 0.004 + end * (0.008 + 0.05 * wave(t * wide * 5.2) * wave(t * wide * 2.1 + 40) + 0.006 * wave(t * wide * 17 + 90) + 0.03 * Math.exp(-(n % 2 ? t : 1 - t) * wide * 6)) }
    clay.net(many, HEAP, (i, j) => {
      const t = i / many, k = j / HEAP, out = 0.004 + 0.024 * k, h = heap(i) * Math.sqrt(1 - k * k * 0.98)
      return { p: [x + a * wide * t - e * out, y + 0.001 + h, z + c * wide * t - g * out], u: t * wide, v: k * 0.03 }
    }, true)
  }
}

/**
 * The two cushions of a bench, cut across: how far from the middle of the cabin and how high, from under its front edge over it and to
 * the end. `piped`: at which of its points its piping is sewn, and from there it is measured, `ahead` or back, over the side one sits on
 * or leans against. The seat, and a back that leans a little.
 */
interface Cut { way: readonly (readonly [number, number])[]; piped: number; ahead: 1 | -1 }
const SEAT: Cut = { way: [[0.385, -1.752], [0.366, -1.74], [0.36, -1.708], [0.366, -1.676], [0.384, -1.656], [0.42, -1.646], [0.54, -1.64], [0.65, -1.648], [0.72, -1.664]], piped: 4, ahead: 1 }
const BACK: Cut = { way: [[0.702, -1.7], [0.688, -1.61], [0.69, -1.5], [0.702, -1.36], [0.714, -1.25], [0.721, -1.218], [0.735, -1.2], [0.753, -1.197], [0.768, -1.207], [0.775, -1.232], [0.776, -1.55], [0.776, -1.71]], piped: 4, ahead: -1 }
/** One of them along the axle, on the side `s`: rounded at its ends, and sunk where it is sewn. */
function cushion(clay: Clay, s: -1 | 1, { way, piped, ahead }: Cut, fine: boolean): void {
  const end = 0.715, ends = fine ? [[-end, 0.02], [-end + 0.006, 0.008], [-end + 0.02, 0.001], [-end + 0.045, 0]] as const : [[-end, 0.02], [-end + 0.01, 0.004], [-end + 0.045, 0]] as const, sewn = [[SEAM - 0.02, 0], [SEAM, 0.008], [SEAM + 0.02, 0]] as const
  const half_ = [...ends, ...(fine ? [...sewn].reverse().map(([w, sunk]) => [-w, sunk] as const) : [])], rows = [...half_, ...[...half_].reverse().map(([w, sunk]) => [-w, sunk] as const)]
  const run = way.map(() => 0)
  way.forEach(([d, y], i) => { if (i) run[i] = run[i - 1]! + Math.hypot(d - way[i - 1]![0], y - way[i - 1]![1]) })
  /** From the piping, over the side one sits on or leans against. */
  const over = (i: number): number => ahead * (run[i]! - run[piped]!)
  // Which way is in, at each of its points.
  const inward = way.map((_, i) => { const [a, b] = way[Math.max(0, i - 1)]!, [c, d] = way[Math.min(way.length - 1, i + 1)]!, long = Math.hypot(c - a, d - b); return [(d - b) / long, (a - c) / long] as const })
  // The top corners of a back are rounded, seen from the front.
  const crown = Math.max(...way.map(([, y]) => y)), round_ = (w: number): number => { const k = Math.max(0, 0.045 - end + Math.abs(w)); return ahead < 0 ? 0.045 - Math.sqrt(Math.max(0, 0.045 ** 2 - k * k)) : 0 }
  const at = (i: number, j: number): Vec3 => { const [d, y] = way[i]!, [w, sunk] = rows[j]!, [a, b] = inward[i]!; return [s * (d + a * sunk), y + b * sunk - round_(w) * Math.max(0, 1 - (crown - y) / 0.12), w] }
  clay.net(way.length - 1, rows.length - 1, (i, j) => ({ p: at(i, j), u: rows[j]![0], v: over(i) }), s > 0)
  for (const [j, out] of [[0, -1], [rows.length - 1, 1]] as const) {
    const ring = way.map((_, i) => clay.vertex(at(i, j), [0, 0, out], out * end, over(i)))
    for (let i = 1; i + 1 < ring.length; i += 1) if (s * out > 0) clay.face(ring[0]!, ring[i + 1]!, ring[i]!); else clay.face(ring[0]!, ring[i]!, ring[i + 1]!)
  }
}
/** How high it is, and a tube before a window, on three feet that stand on its sill. */
const RAIL = -1.4
function rail(clay: Clay, from: Vec3, to: Vec3, out: Vec3, fine: boolean): void {
  clay.who = OF.steel
  clay.rod(from, to, 0.0165, fine ? 12 : 9)
  for (const t of [0.08, 0.5, 0.92]) { const p = from.map((c, i) => c + (to[i]! - c) * t) as [number, number, number]; clay.rod(p, [p[0] + out[0] * 0.044, sill - 0.004, p[2] + out[2] * 0.044], 0.008, fine ? 7 : 5) }
}
/** A disc with its edge, across the axle. */
export function collar(clay: Clay, w: number, wide: number, r: number, u = 0, y = 0, sides = 16): void {
  clay.rod([u, y, w - wide / 2], [u, y, w + wide / 2], r, sides)
  for (const s of [-1, 1]) {
    const middle = clay.vertex([u, y, w + (s * wide) / 2], [0, 0, s], 0, 0), first = clay.corners
    for (let i = 0; i < sides; i += 1) { const a = (i / sides) * Math.PI * 2; clay.vertex([u + Math.cos(a) * r, y + Math.sin(a) * r, w + (s * wide) / 2], [0, 0, s], Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < sides; i += 1) { const a = first + i, b = first + ((i + 1) % sides); if (s > 0) clay.face(middle, a, b); else clay.face(middle, b, a) }
  }
}
