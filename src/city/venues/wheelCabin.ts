/**
 * A cabin of the wheel as whoever sits in it sees it: posts and seals, two benches of slats, a floor of chequered plate, a rail to
 * hold on to, a door of two leaves, a skylight and the snow that has settled outside. The seven nearest are this one, and are seen
 * from outside. Everything to the measures it is drawn with (`DRAWN`): the card makes it larger. From the pin it hangs by: `x` along the avenue, `z` along the axle, the door towards the river (`wheelPlan.ts`).
 */
import { seeded } from '../shape'
import type { Turns } from '../turns'
import { Clay, type Vec3 } from './belfryClay'
import { DRAWN } from './wheelPlan'

/** What a face is of: `wheelShader.ts` knows each by its number. It goes in what the belfry's clay keeps for its bells. */
export const OF = { skin: 0, lining: 1, rubber: 2, wood: 3, deck: 4, steel: 5, lamp: 6, snow: 7, dark: 8, grille: 9, iron: 10, bolt: 11, channel: 12 } as const
/** What it moves with: the cabin, or a leaf of its door. */
export const BODY = 0, LEFT = 1, RIGHT = 2
const { half, deep, ceiling, lintel, sill, floor, foot, door } = DRAWN
/** Its corners, and how thick its frame is. */
const ROUND = 0.08, FRAME = 0.055, ARC = 5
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

export function* layCabin(clay: Clay): Turns<void> {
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
  band(clay, OF.lining, true, [[-FRAME, ceiling], [-FRAME, -0.444]])
  band(clay, OF.lamp, true, [[-FRAME + 0.004, -0.444], [-FRAME + 0.004, -0.458]])
  band(clay, OF.lining, true, [[-FRAME, -0.458], [-FRAME, lintel], [0.004, lintel]])
  shell(clay, OF.skin, true, [[0.004, lintel], [0.022, -0.494], [0.03, -0.478]])
  band(clay, OF.lamp, true, [[0.03, -0.478], [0.034, -0.474], [0.034, -0.45], [0.03, -0.446]])
  shell(clay, OF.skin, true, [[0.03, -0.446], [0.028, -0.424], [0.012, -0.39], [-0.04, -0.345], [-0.15, -0.298], [-0.3, -0.27], [-0.36, -0.262]])
  band(clay, OF.rubber, true, [[-0.36, -0.262], [-0.366, -0.244], [-0.386, -0.244], [-0.392, -0.268]])
  band(clay, OF.lining, true, [[-HATCH, -0.268], [-HATCH, ceiling], [-FRAME, ceiling]])
  yield
  // --- Its frame ----------------------------------------------------------------------------------------------------------------
  const outer = round(0, false), inner = round(-FRAME, false)
  for (let k = 0; k < 4; k += 1) {
    const from = 1 + k * (ARC + 1), post = (ring: Ring, flip: boolean): void => clay.net(ARC, 1, (i, j) => { const [u, w] = ring[from + i]!.at; return { p: [u, j ? lintel : sill, w], u: i * 0.02, v: j * high } }, flip)
    clay.who = OF.skin
    post(outer, false)
    clay.who = OF.lining
    post(inner, true)
    for (const [i, turned] of [[from, false], [from + ARC, true]] as const) {
      const [a, b] = outer[i]!.at, [c, d] = inner[i]!.at, ends = [[a, b], [c, d]] as const, [p, q] = turned ? [ends[1], ends[0]] : ends
      clay.quad([q[0], sill, q[1]], [p[0], sill, p[1]], [p[0], lintel, p[1]], [q[0], lintel, q[1]], [0, 0])
    }
  }
  for (const s of [-1, 1]) { clay.who = OF.lining; clay.box(Math.min(s * door, s * jamb), Math.max(s * door, s * jamb), floor, lintel, deep - FRAME, deep, 'yY') }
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
  // --- Two benches, and a rail before the windows -------------------------------------------------------------------------------
  for (const s of [-1, 1]) {
    clay.who = OF.wood
    for (let k = 0; k < 5; k += 1) { const a = s * (0.392 + k * 0.081), b = s * (0.392 + k * 0.081 + 0.069), drop = k ? 0 : 0.004; plank(clay, Math.min(a, b), Math.max(a, b), -1.684 - drop, -1.66 - drop, -0.715, 0.715, k * 1.7 + (s + 1) * 5) }
    clay.who = OF.steel
    for (const w of [-0.6, 0, 0.6]) clay.box(Math.min(s * 0.4, s * 0.785), Math.max(s * 0.4, s * 0.785), -1.704, -1.6845, w - 0.02, w + 0.02, 'Y')
    clay.who = OF.grille
    const u = s * 0.455
    if (s > 0) clay.quad([u, floor, -0.745], [u, floor, 0.745], [u, -1.704, 0.745], [u, -1.704, -0.745], [0, 0])
    else clay.quad([u, floor, 0.745], [u, floor, -0.745], [u, -1.704, -0.745], [u, -1.704, 0.745], [0, 0])
    rail(clay, [s * (half - 0.1), -1.43, -0.66], [s * (half - 0.1), -1.43, 0.66], [s, 0, 0])
  }
  rail(clay, [-0.66, -1.43, -deep + 0.1], [0.66, -1.43, -deep + 0.1], [0, 0, -1])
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
  for (const [n, { origin: [x, y, z], right: [a, , c], back: [e, , g], wide }] of PANES.entries()) {
    // Heaped by the wind: more in one corner than in the other, and thin where the glass is warm.
    const many = Math.round(wide * 34), at = (t: number): number => lumps[(Math.floor(t) + n * 31) % 400]!, wave = (t: number): number => { const k = t % 1, s = k * k * (3 - 2 * k); return at(t) * (1 - s) + at(t + 1) * s }
    const heap = (i: number): number => { const t = i / many, end = Math.min(1, 14 * Math.min(t, 1 - t)); return 0.004 + end * (0.008 + 0.05 * wave(t * wide * 5.2) * wave(t * wide * 2.1 + 40) + 0.006 * wave(t * wide * 17 + 90) + 0.03 * Math.exp(-(n % 2 ? t : 1 - t) * wide * 6)) }
    clay.net(many, 4, (i, j) => {
      const t = i / many, k = j / 4, out = 0.004 + 0.024 * k, h = heap(i) * Math.sqrt(1 - k * k * 0.98)
      return { p: [x + a * wide * t - e * out, y + 0.001 + h, z + c * wide * t - g * out], u: t * wide, v: k * 0.03 }
    }, true)
  }
}

/** A slat with its edges eased. */
function plank(clay: Clay, u0: number, u1: number, y0: number, y1: number, w0: number, w1: number, at: number): void {
  const e = 0.005
  clay.quad([u0 + e, y1, w1], [u1 - e, y1, w1], [u1 - e, y1, w0], [u0 + e, y1, w0], [at, 0])
  clay.quad([u1 - e, y1, w1], [u1, y1 - e, w1], [u1, y1 - e, w0], [u1 - e, y1, w0], [at + 0.07, 0])
  clay.quad([u0, y1 - e, w1], [u0 + e, y1, w1], [u0 + e, y1, w0], [u0, y1 - e, w0], [at - 0.005, 0])
  clay.box(u0, u1, y0, y1 - e, w0, w1, 'Yy')
}
/** A tube before a window, on three feet. */
function rail(clay: Clay, from: Vec3, to: Vec3, out: Vec3): void {
  clay.who = OF.steel
  clay.rod(from, to, 0.0135, 10)
  for (const t of [0.08, 0.5, 0.92]) { const p = from.map((c, i) => c + (to[i]! - c) * t) as [number, number, number]; clay.rod(p, [p[0] + out[0] * 0.05, p[1] - 0.05, p[2] + out[2] * 0.05], 0.007, 7) }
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
