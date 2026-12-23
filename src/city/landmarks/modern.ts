/** The department store at the end of the Gran Vía in its Christmas lights, and the Auditorio by the river, measured on the cadastre and their photographs. */
import { type Flood, GLASS, type Mason, paint, type Paint, type Point, sides } from './mason'
import { sweep } from './squares'
import { BACK, DECK, EAVES, EDGE, FRONT, LEDGE, LONG, NOTCH, PLAIN, PROW, SOUTH } from './storePlan'

/** Rooms seen through their glass: the glow of the floor, and the ceiling with its lamps. */
const ROOM = [paint(0x8a6238, 'glow'), paint(0x7a5530, 'glow'), paint(0x9a7446, 'glow')] as const, CEILING = paint(0xe3b679, 'glow')
const UNLIT: Flood = { colour: [0, 0, 0], from: [0], reach: 1 }
const VOID = paint(0x0b0a0a, 'plaster'), ROOF = paint(0x8d8578), STEEL = paint(0x5b5a57, 'iron')

/** A wall with a row of its vertices on every ledge that has lamps, so each storey is lit alike. */
function clad(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint): void {
  const cuts = [y0, ...m.flood.from.filter((y) => y > y0 + 0.3 && y < y1 - 0.3), y1]
  for (let i = 0; i + 1 < cuts.length; i += 1) m.panel(u0, u1, cuts[i]!, cuts[i + 1]!, d, p)
}
function prism(m: Mason, ring: readonly Point[], y0: number, y1: number, p: Paint, top: Paint = ROOF): void {
  for (const [a, b] of sides(ring)) clad(m, 0, m.at(a, b), y0, y1, 0, p)
  m.slab(ring, y1 - 0.02, top)
}
/** The same with a parapet: the roof lies lower than the wall. */
function block(m: Mason, ring: readonly Point[], y0: number, y1: number, p: Paint, sunk: number): void {
  for (const [a, b] of sides(ring)) {
    const l = m.at(a, b)
    clad(m, 0, l, y0, y1, 0, p)
    m.quad([0, y1, 0], [l, y1, 0], [l, y1, -0.4], [0, y1, -0.4], p)
    m.quad([l, y1 - sunk, -0.4], [0, y1 - sunk, -0.4], [0, y1, -0.4], [l, y1, -0.4], p, 0.5, 0.7)
  }
  m.slab(ring, y1 - sunk, ROOF)
}

// --- The store: three blind storeys of travertine over a deep canopy ---------------------------------------
const TRAVERTINE = paint(0xd2cbbb, 'plaster'), JOINT = paint(0xb0a999, 'plaster'), BRONZE = paint(0x4a4641, 'plaster')
const DIM_GOLD = paint(0xb87a36, 'glow')
const REAR = [[-489.5, -590.8], [-485.4, -591.7], [-477.8, -601.2]] as const
const SODIUM: Flood = { colour: [0.5, 0.4, 0.27], from: [0, DECK], reach: 13 }

export function departmentStore(m: Mason, plan: readonly Point[]): void {
  const main: Point[] = [LEDGE[1], LEDGE[0], [-533, -581.8], REAR[1], REAR[2], [-409.8, -547.8]]
  // Loading bays, one storey high, round the back.
  m.flood = { colour: [0.2, 0.17, 0.13], from: [0], reach: 7 }
  block(m, [plan[0]!, plan[1]!, plan[2]!, plan[3]!, LONG[1], REAR[0], [-533, -581.8], SOUTH[0], plan[6]!], 0, DECK, TRAVERTINE, 0.9)
  const back = m.at(plan[0]!, plan[6]!)
  for (let u = 6; u < back - 8; u += 11) {
    m.panel(u, u + 5, 0, 4.1, 0.03, BRONZE)
    for (let y = 0.4; y < 4; y += 0.45) m.panel(u, u + 5, y, y + 0.05, 0.05, VOID)
  }
  m.flood = { ...SODIUM, colour: [0.24, 0.2, 0.15] }
  block(m, main, DECK - 1, BACK, TRAVERTINE, 1.3)
  m.slab([LONG[0], LONG[1], REAR[0], REAR[1], REAR[2], [-409.8, -547.8], [-407.2, -536.8], PROW[0], PROW[1], NOTCH], FRONT - 1, ROOF)
  joints(m, LEDGE[0], LEDGE[1], FRONT, BACK, 3)
  joints(m, [-533, -581.8], LEDGE[0], DECK, BACK, 6)
  plant(m)

  // The wall over the Gran Vía, ribbed as the other one, and the ledge that runs before the storey behind.
  const south = m.at(SOUTH[0], SOUTH[1])
  m.flood = { ...SODIUM, colour: [0.86, 0.4, 0.08] }
  clad(m, 0, south, DECK - 1, FRONT, 0, TRAVERTINE)
  clad(m, south - 10, south, 0, DECK - 1, 0, TRAVERTINE)
  for (let u = 1.4; u < south; u += 1.45) m.box(u - 0.05, u + 0.05, DECK, FRONT - 0.2, 0, 0.09, TRAVERTINE)
  m.quad([0, FRONT, 0], [south, FRONT, 0], [south, FRONT, -0.5], [0, FRONT, -0.5], TRAVERTINE)
  m.quad([south, FRONT - 0.8, -0.5], [0, FRONT - 0.8, -0.5], [0, FRONT, -0.5], [south, FRONT, -0.5], TRAVERTINE)
  clad(m, 0, m.at(LEDGE[0], SOUTH[0]), DECK - 1, FRONT, 0, TRAVERTINE)
  m.slab([SOUTH[0], PROW[0], LEDGE[1], LEDGE[0]], FRONT - 0.8, ROOF)
  // The front over the avenue, lit from the canopy.
  const long = m.at(LONG[0], LONG[1])
  m.flood = { ...SODIUM, colour: [0.86, 0.4, 0.08] }
  m.quad([PLAIN, DECK, 0], [long, DECK, 0], [long, FRONT, 0], [PLAIN, FRONT, 0], TRAVERTINE)
  for (let u = PLAIN + 1.4; u < long; u += 1.45) m.box(u - 0.05, u + 0.05, DECK, FRONT - 0.2, 0, 0.09, TRAVERTINE)
  for (const u of [47, 56, 65]) { m.box(u, u + 1.5, 8, 17.4, 0.3, 0.36, paint(0x9c1a20, 'plaster')); m.box(u - 0.06, u, 7.4, 18, 0.1, 0.34, STEEL) }
  m.quad([0, FRONT, 0], [long, FRONT, 0], [long, FRONT, -0.6], [0, FRONT, -0.6], TRAVERTINE)
  m.quad([long, FRONT - 1, -0.6], [0, FRONT - 1, -0.6], [0, FRONT, -0.6], [long, FRONT, -0.6], TRAVERTINE)
  bare(m, PLAIN)
  // Its other end, that looks away from the Gran Vía, with its parapet: without it the roof of the front has nothing under it.
  const end = m.at(LONG[1], REAR[0])
  m.flood = { ...SODIUM, colour: [0.24, 0.2, 0.15] }
  clad(m, 0, end, DECK - 1, FRONT, 0, TRAVERTINE)
  m.quad([0, FRONT, 0], [end, FRONT, 0], [end, FRONT, -0.4], [0, FRONT, -0.4], TRAVERTINE)
  m.quad([end, FRONT - 1, -0.4], [0, FRONT - 1, -0.4], [0, FRONT, -0.4], [end, FRONT, -0.4], TRAVERTINE, 0.5, 0.7)
  joints(m, LONG[1], REAR[0], DECK, FRONT, 6)
  // The end of that wall, that looks south, and the recess beside it.
  const turn = m.at(NOTCH, LONG[0])
  bare(m, turn)
  bare(m, m.at(PROW[1], NOTCH))
  prow(m)
  street(m)
}

/** Slabs of travertine as tall as a man, told apart by their joints. */
function joints(m: Mason, a: Point, b: Point, y0: number, y1: number, every: number): void {
  const l = m.at(a, b)
  for (let y = y0 + 1.5; y < y1 - 0.5; y += 1.5) m.panel(0, l, y, y + 0.035, 0.012, JOINT)
  for (let u = every; u < l; u += every) m.panel(u, u + 0.035, y0, y1, 0.012, JOINT)
}

/** The wall the curtain of lights hangs from every December: the curtain itself is in `../store.ts`. */
function bare(m: Mason, l: number): void {
  m.flood = SODIUM
  clad(m, 0, l, DECK, FRONT, 0, TRAVERTINE)
}

/** The corner itself: dark glass between ten blades of steel. */
function prow(m: Mason): void {
  const l = m.at(PROW[0], PROW[1]), top = FRONT - 0.8, step = l / 10
  m.flood = SODIUM
  m.panel(0, l, DECK, top, -0.35, paint(0x1b2329, 'glass'), 0.3)
  m.quad([0, top, -0.35], [l, top, -0.35], [l, top, -1.6], [0, top, -1.6], STEEL)
  m.box(0, l, top - 0.35, top, -0.35, 0.05, STEEL)
  for (const y of [9.2, 12.5, 15.9]) m.panel(0, l, y, y + 0.24, -0.3, BRONZE)
  for (let i = 0; i <= 10; i += 1) for (const [low, high] of [[DECK, 9], [9, 12.5], [12.5, 16], [16, top + 0.45]] as const) m.box(i * step - 0.11, i * step + 0.11, low, high, -0.35, 0.4, paint(0xaeb2b2, 'plaster'))
}

/** The canopy. What is under it, glass, pillars and pavement, is in `../storeShop.ts`. */
function street(m: Mason): void {
  const warm: Flood = { colour: [1.0, 0.74, 0.44], from: [0], reach: 9 }
  const { north, east, south, west } = EDGE
  // Fascias, from left to right as they are seen.
  for (const [a, b] of [[SOUTH[0], west], [west, south], [south, east], [east, north], [north, LONG[1]]] as const) {
    const l = m.at(a, b)
    m.flood = { ...warm, colour: [0.2, 0.15, 0.1] }
    m.panel(0, l, EAVES, DECK, 0, BRONZE)
    m.box(0, l, DECK - 0.16, DECK + 0.04, 0, 0.07, STEEL)
    m.panel(0, l, EAVES, EAVES + 0.07, 0.02, DIM_GOLD)
  }
  m.slab([north, east, south, west, SOUTH[0], [-407.2, -536.8], NOTCH, LONG[0], LONG[1]], DECK, ROOF)
}

/** Air conditioning: what the store looks like from the air. */
function plant(m: Mason): void {
  m.flood = UNLIT
  const y = BACK - 1.3, along: Point = [0.975, -0.224], metal = paint(0xa8a69f, 'plaster'), pale = paint(0xd9dad8, 'plaster')
  const lay = (x: number, z: number, w: number, deep: number, h: number, p: Paint, base = y): void => {
    const corner = (s: number, t: number): Point => [x + along[0] * w * s - along[1] * deep * t, z + along[1] * w * s + along[0] * deep * t]
    prism(m, [corner(-0.5, -0.5), corner(0.5, -0.5), corner(0.5, 0.5), corner(-0.5, 0.5)], base, base + h, p, p)
  }
  for (const [x, z, w, d, h] of [
    [-524.1, -579, 7, 6, 2.6], [-509.9, -583.2, 5, 4, 2.2], [-492.8, -583.8, 5, 5, 2.4], [-485.2, -584.3, 5, 5, 2.6], [-478.6, -589.5, 4, 4, 2.4], [-469.1, -571.4, 6, 7, 3.4],
    [-500.4, -566.6, 5, 4, 2.2], [-505.2, -553.4, 6, 6, 3], [-490, -556.2, 7, 6, 3.2], [-483.3, -569.5, 6, 5, 2.4], [-473.8, -560, 6, 7, 3], [-458.1, -562.9, 7, 8, 3.4], [-454.3, -572.8, 5, 5, 2.2],
    [-427.3, -554.3, 5, 6, 2.8], [-454.8, -544.8, 6, 6, 2.4], [-510.9, -526.8, 5, 5, 2.4], [-513.7, -515.4, 5, 4, 2], [-421.6, -541.4, 9, 4, 2.2],
  ] as const) lay(x, z, w, d, h, metal)
  // Ducts, and the ten white hoods over the chillers.
  for (const [x, z, w, d] of [[-513.7, -570, 1.6, 15], [-497.6, -571.6, 1.6, 22], [-487.2, -570.8, 1.6, 21], [-474.7, -577.1, 1.6, 26], [-465.2, -577.5, 1.6, 20], [-438, -556, 13, 1.6], [-444, -538.5, 22, 1.6]] as const) lay(x, z, w, d, 1.5, pale)
  for (let i = 0; i < 10; i += 1) { const t = (i - 4.5) * 4.4; lay(-482.3 + along[0] * t, -537.2 + along[1] * t, 3.2, 9, 2.6, pale, y + 1.2) }
}

// --- Auditorio Víctor Villegas: a white drum over two wings of sandstone ----------------------------------------
const SANDSTONE = paint(0xcfb387, 'plaster'), WHITE = paint(0xe4dfd6, 'plaster'), CONCRETE = paint(0xd6cdbb, 'plaster'), SEAM = paint(0xb4aea4, 'plaster'), SLATS = paint(0x6d4730, 'wood')
/** Centre of its arcs, and the headings between which they turn. */
const HUB: Point = [1290.5, 101.9], FROM = -1.546, TO = -0.44
const LOBBY = 10.3, SHOULDER = 15.4, DRUM = 22, STAGE = 23.6
const SOFT: Flood = { colour: [0.5, 0.42, 0.31], from: [0], reach: 9 }

export function auditorium(m: Mason, plan: readonly Point[]): void {
  m.flood = SOFT
  // Both shoulders, the stage that stands over them, and the hall.
  block(m, [[1268.3, 57.2], [1283.8, 53.8], [1291.1, 53.4], [1290.8, 58], [1282.6, 59.2], [1288, 84.1], [1286.3, 87], [1281.9, 90.7], [1277.6, 97.8]], 0, SHOULDER, SANDSTONE, 0.7)
  block(m, [[1300.7, 112.2], [1305.1, 105], [1306.5, 99.8], [1308.5, 96.7], [1332.9, 91.3], [1331.5, 86.4], [1336.1, 83.4], [1337.3, 86.4], [1340.6, 103]], 0, SHOULDER, SANDSTONE, 0.7)
  m.flood = { colour: [0.42, 0.36, 0.28], from: [0, SHOULDER], reach: 16 }
  for (const [a, b] of [[[1282.6, 59.2], [1288, 84.1]], [[1308.5, 96.7], [1332.9, 91.3]]] as const) {
    const l = m.at(a, b)
    clad(m, 0, l, SHOULDER - 0.8, DRUM - 0.5, 0, WHITE)
    m.quad([0, DRUM - 0.5, 0], [l, DRUM - 0.5, 0], [l, DRUM - 0.5, -0.4], [0, DRUM - 0.5, -0.4], WHITE)
    for (const t of [0.25, 0.5, 0.75]) m.panel(l * t, l * t + 0.05, SHOULDER, DRUM - 0.6, 0.015, SEAM)
  }
  stage(m)
  drum(m)
  // From the door outwards, one and the other.
  const [tip, door, far, end] = [plan[0]!, plan[1]!, plan[7]!, plan[8]!]
  wing(m, [tip, door, plan[2]!, [1291, 53.3], [1274, 55.9], [1268.3, 57.2]], [door, tip], false, [[1269.8, 37.6], [1290.8, 50.7], [1291.1, 53.2], [1274, 55.9]], [[1290.8, 50.7], [1269.8, 37.6]])
  wing(m, [far, end, [1340.6, 103], [1337.3, 86.4], [1334.8, 80.6], plan[6]!], [end, far], true, [[1336.8, 79.5], [1358.6, 93], [1339.6, 97.3], [1337.3, 86.4], [1334.8, 80.6]], [[1358.6, 93], [1336.8, 79.5]])
  yard(m)
}

/** What gives on to the avenue and the river: nearly blind walls. */
function yard(m: Mason): void {
  m.flood = SOFT
  for (const [a, b] of [[[1268.3, 57.2], [1277.6, 97.8]], [[1300.7, 112.2], [1340.6, 103]]] as const) {
    const l = m.at(a, b), mirrored = a[0] > 1290, at = (u: number): number => mirrored ? l - u : u
    // A great louvred window under its slab of concrete, and a ledge from end to end.
    m.panel(Math.min(at(24), at(33)), Math.max(at(24), at(33)), 11.7, 14.2, 0.05, SLATS)
    for (let y = 11.9; y < 14.2; y += 0.24) m.panel(Math.min(at(24), at(33)), Math.max(at(24), at(33)), y, y + 0.09, 0.08, VOID)
    m.box(Math.min(at(23.2), at(33.8)), Math.max(at(23.2), at(33.8)), 14.2, 14.6, 0, 0.75, CONCRETE)
    m.box(Math.min(at(17), at(39)), Math.max(at(17), at(39)), 10.3, 10.75, 0, 1.1, paint(0x6f675a, 'plaster'))
    m.box(Math.min(at(8), at(10.6)), Math.max(at(8), at(10.6)), 12.8, 15.9, 0, 0.8, WHITE)
    for (const [u, y0, y1] of [[4, 2, 3.4], [9, 2, 3.4], [14, 5.6, 6.5], [21, 5.6, 6.5], [22, 1.8, 3.4], [29, 1.8, 3.4]] as const) {
      m.panel(at(u) - 0.9, at(u) + 0.9, y0, y1, 0.03, GLASS, m.random() * 0.8)
      m.box(at(u) - 1, at(u) + 1, y0 - 0.12, y0, 0, 0.14, CONCRETE)
    }
  }
}

function stage(m: Mason): void {
  const ring: Point[] = [[1300.6, 112.3], [1293.3, 107.6], [1286.5, 109], [1284.5, 102.2], [1277.6, 97.8], [1281.9, 90.7], [1280.2, 83.2], [1286.3, 87], [1306.5, 99.8], [1312.2, 103.4], [1305.1, 105]]
  m.flood = { colour: [0.62, 0.52, 0.38], from: [0, 8, SHOULDER], reach: 12 }
  block(m, ring, 0, STAGE, SANDSTONE, 0.8)
  // Its southern cheek is white, and a hair taller.
  let l = m.at([1293.3, 107.6], [1300.6, 112.3])
  clad(m, 0, l, 0, STAGE + 0.5, 0.06, WHITE)
  m.box(0, l, STAGE, STAGE + 0.5, -0.5, 0.06, WHITE)
  l = m.at([1300.6, 112.3], [1305.1, 105])
  clad(m, 0, l, 0, STAGE + 0.5, 0.06, WHITE)
  // The outline of the door the scenery goes through.
  l = m.at([1286.5, 109], [1293.3, 107.6])
  for (const u of [0.9, l - 0.9]) m.panel(u - 0.05, u + 0.05, 0, 19.6, 0.02, SEAM)
  m.panel(0.9, l - 0.9, 19.5, 19.6, 0.02, SEAM)
  m.panel(1, l - 1, 0, 5.2, 0.02, SLATS)
  // Pairs of slits up the corner.
  m.at([1277.6, 97.8], [1284.5, 102.2])
  for (let y = 9; y < 22; y += 2.6) for (const o of [0, 0.7]) m.panel(1.3, 1.62, y + o, y + o + 0.26, 0.02, VOID)
  // The rail on the roof.
  m.railing(1, 7, STAGE, 1, -0.3, -0.25, paint(0xb8b8b4, 'rail'))
}

function drum(m: Mason): void {
  const turn = TO - FROM, bays = 11, glazed = (k: number, n: number, r: number, y0: number, y1: number, lit: boolean): void => {
    const a = FROM + (k / n) * turn, b = FROM + ((k + 1) / n) * turn, y = y1 - (y1 - y0) * 0.24
    sweep(m, HUB, a, b, 1, [[r, y0], [r, lit ? y : y1]], lit ? ROOM[Math.floor(m.random() * 3)]! : GLASS, true, 1, 0.3)
    if (lit) sweep(m, HUB, a, b, 1, [[r, y], [r, y1]], CEILING)
  }
  const post = (t: number, half: number, r0: number, r1: number, y0: number, y1: number, p: Paint): void => {
    const a = FROM + t * turn
    m.at(HUB, [HUB[0] + Math.sin(a), HUB[1] - Math.cos(a)])
    m.box(-half, half, y0, y1, r0, r1, p)
  }
  const ring = (profile: readonly Point[], p: Paint, n = 32): void => sweep(m, HUB, FROM, TO, n, profile, p)
  // The doors, set back under the first balcony.
  m.flood = { colour: [0.95, 0.72, 0.46], from: [0, 4], reach: 7 }
  for (let k = 0; k < 22; k += 1) glazed(k, 22, 46.4, 0, 2.95, k % 7 !== 3)
  for (let k = 0; k <= 22; k += 1) post(k / 22, k % 2 ? 0.05 : 0.22, 46.4, 46.75, 0, 2.95, k % 2 ? STEEL : SANDSTONE)
  ring([[46.4, 2.95], [48.7, 2.95], [48.7, 4.05], [48.45, 4.05], [48.45, 3.4]], CONCRETE)
  for (let k = 0; k < 22; k += 1) glazed(k, 22, 46.9, 3.4, 6.95, k % 9 !== 2)
  for (let k = 0; k <= 22; k += 1) post(k / 22, k % 2 ? 0.05 : 0.09, 46.9, 47.12, 3.4, 6.95, WHITE)
  ring([[46.9, 6.95], [49.35, 7.1], [49.35, 7.95], [46.2, 8.05]], CONCRETE)
  for (let k = 0; k < bays; k += 1) glazed(k, bays, 46.2, 8.05, 9.25, m.random() > 0.55)
  for (let k = 0; k <= bays * 2; k += 1) post(k / (bays * 2), k % 2 ? 0.06 : 0.55, 46.1, 46.45, 8.05, 9.25, SANDSTONE)
  ring([[46.2, 9.25], [47.9, 9.3], [47.9, LOBBY - 0.1], [44.6, LOBBY]], CONCRETE)
  // White pillars, white panels, and the great blind crown they carry.
  m.flood = { colour: [0.72, 0.64, 0.52], from: [0, LOBBY], reach: 8 }
  ring([[44.6, LOBBY], [44.6, 12.6], [44.6, 14.95]], WHITE)
  for (let k = 0; k <= bays; k += 1) post(k / bays, 0.3, 44.5, 45.45, LOBBY, 14.95, WHITE)
  for (let k = 0; k < bays; k += 1) sweep(m, HUB, FROM + ((k + 0.03) / bays) * turn, FROM + ((k + 0.97) / bays) * turn, 2, [[44.62, 14.4], [44.9, 14.5], [44.9, 14.95]], WHITE)
  m.flood = { colour: [0.5, 0.45, 0.37], from: [0, 14], reach: 8 }
  ring([[44.6, 14.95], [45.6, 15], [45.6, 18], [45.6, DRUM], [45.1, DRUM], [45.1, DRUM - 0.7]], WHITE)
  for (let k = 0; k < 33; k += 1) {
    const a = FROM + ((k + 0.5) / 33) * turn
    m.at(HUB, [HUB[0] + Math.sin(a), HUB[1] - Math.cos(a)])
    m.panel(-0.17, 0.17, 15.85, 16.19, 45.6, VOID)
    m.panel(0.76, 0.79, 15.05, DRUM, 45.57, SEAM)
  }
  m.slab([...Array.from({ length: 17 }, (_, i): Point => { const a = FROM + (i / 16) * turn; return [HUB[0] + Math.cos(a) * 45.2, HUB[1] + Math.sin(a) * 45.2] }), [1332.9, 91.3], [1308.5, 96.7], [1306.5, 99.8], [1286.3, 87], [1288, 84.1], [1282.6, 59.2]], DRUM - 0.7, ROOF)
  // It ends in a pier at each side, one step back.
  for (const [a, b, last] of [[[1290.8, 58], [1282.6, 59.2], 1], [[1332.9, 91.3], [1330.3, 83.4], 0]] as const) {
    const l = m.at(a, b), u = last ? l - 0.6 : 0.6
    clad(m, 0, l, LOBBY, DRUM - 0.5, 0.05, WHITE)
    m.box(u - 0.6, u + 0.6, LOBBY, DRUM - 0.1, -0.8, 0.55, WHITE)
  }
}

/** Sandstone below, a run of glass above, and a roof that flies over it; then the same again, smaller, a step back. */
function wing(m: Mason, ring: readonly Point[], [a, b]: readonly [Point, Point], tipFirst: boolean, upper: readonly Point[], [c, d]: readonly [Point, Point]): void {
  m.flood = SOFT
  const front = (p: Point, q: Point): boolean => Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.1 && Math.hypot(q[0] - b[0], q[1] - b[1]) < 0.1
  for (const [p, q] of sides(ring)) {
    const l = m.at(p, q)
    if (!front(p, q)) { m.panel(0, l, 0, 8.4, 0, SANDSTONE); continue }
    // `u` counted from the door.
    const at = (u: number): number => tipFirst ? l - u : u, span = (u0: number, u1: number): [number, number] => [Math.min(at(u0), at(u1)), Math.max(at(u0), at(u1))]
    const [g0, g1] = span(5.5, l - 9)
    m.wall(0, l, 0, 4.6, 0, SANDSTONE, Array.from({ length: 6 }, (_, i) => ({ u: at(l * 0.3 + i * 2.7), y0: 1.75, y1: 3.35, w: 1.35, depth: 0.45, joinery: null })))
    for (const [u0, u1] of [span(0, 5.5), span(l - 9, l)]) m.panel(u0, u1, 4.6, 7.8, 0, SANDSTONE)
    const [w0] = span(l - 6, l - 4.2)
    m.panel(w0, w0 + 1.8, 5, 6.9, 0.02, GLASS, 0.8)
    glazing(m, g0, g1, 4.6, 7.8)
    m.box(...span(-1.6, l + 0.6), 7.8, 8.5, -1, 2.1, CONCRETE)
  }
  m.slab(ring, 8.45, ROOF)
  m.flood = { ...SOFT, from: [0, 8.4] }
  prism(m, upper, 8.4, 11.2, SANDSTONE)
  const l = m.at(c, d)
  glazing(m, 0.6, l - 0.6, 8.75, 10.7)
  m.box(-1, l + 1, 10.75, 11.35, -0.6, 1.7, CONCRETE)
}
function glazing(m: Mason, u0: number, u1: number, y0: number, y1: number): void {
  const n = Math.round((u1 - u0) / 2.3), step = (u1 - u0) / n, y = y1 - (y1 - y0) * 0.22
  for (let i = 0; i <= n; i += 1) {
    const u = u0 + i * step
    if (i < n && i % 9 === 4) m.panel(u, u + step, y0, y1, 0.02, GLASS, 0.3)
    else if (i < n) { m.panel(u, u + step, y0, y, 0.02, ROOM[Math.floor(m.random() * 3)]!); m.panel(u, u + step, y, y1, 0.02, CEILING) }
    m.box(u - 0.055, u + 0.055, y0, y1, 0.02, 0.2, WHITE)
  }
  m.box(u0, u1, y0 - 0.12, y0, 0, 0.24, CONCRETE)
}
