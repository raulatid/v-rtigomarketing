/**
 * The market of San Andrés, in front of the bus station: two flat halls, red to the west and
 * grey to the east, with a vault of red sheet between them that is glazed in strips. Outline,
 * light wells and strips are off the cadastre and the aerial photograph; the walls, as they are
 * seen from the street. The ends of the vault carry two murals of somebody's: here they are
 * left plain. The heights are by the shadows; that of the vault, by eye.
 */
import { type Mason, paint, type Point } from './mason'
import { deck, flat, pane, UNLIT } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const WHITE = paint(0xe2ddd3, 'plaster'), RED = paint(0x9c3f3a, 'brick'), PLINTH = paint(0x5b5654, 'plaster'), LOUVRE = paint(0x7d776d, 'plaster'), CLAY = paint(0xa86048, 'plaster'), ASH = paint(0xa59a88, 'plaster')
const SHEET = paint(0x8f3a38, 'plaster'), BLUE = paint(0x5d6f82, 'plaster'), GLAZING = paint(0x7d878b, 'plaster'), DOOR = paint(0x7a2a28, 'plaster'), AWNING = paint(0xd9cdb6, 'plaster')
/** From its corner on the west, along the street of the station; `d` is negative towards the north. */
const f = new Frame([-1010, -200.3], [-934.8, -215.5])
const LONG = 76.7, DEEP = -24.8, TOP = 4.6, V0 = 29.4, V1 = 46.7, SPRING = 5.5, CROWN = 8.4

export function sanAndresMarket(m: Mason): void {
  m.flood = UNLIT
  const box = [0, LONG, DEEP, 0] as const
  side(m, f.stand(m, 'front', ...box), 13, [38])
  side(m, f.stand(m, 'back', ...box), 13, [LONG - 38])
  side(m, f.stand(m, 'right', ...box), 4, [])
  shops(m, f.stand(m, 'left', ...box))
  hall(m, 0, V0, CLAY, [14.2, -12.8, 3.8, 3.2])
  hall(m, V1, LONG, ASH, [62.5, -12.6, 4.3, 2.9])
  vault(m)
}

/** Dark at the foot, red brick, and louvres under a white band, between white piers. */
function side(m: Mason, l: number, bays: number, gates: readonly number[]): void {
  m.panel(0, l, 0, 0.7, 0.05, PLINTH)
  m.panel(0, l, 0.7, 2.6, 0, RED)
  m.panel(0, l, 2.6, TOP + 0.35, 0, WHITE)
  const bay = l / bays
  for (let i = 0; i < bays; i += 1) {
    const u = (i + 0.5) * bay
    if (gates.some((g) => Math.abs(g - u) < bay)) continue
    m.panel(u - bay / 2 + 0.35, u + bay / 2 - 0.35, 2.8, 3.8, 0.03, LOUVRE)
  }
  closer(m, 1, () => { for (let i = 0; i <= bays; i += 1) m.box(Math.max(0, i * bay - 0.25), Math.min(l, i * bay + 0.25), 0.7, 3.9, 0, 0.1, WHITE) })
  for (const u of gates) {
    m.box(u - 2.9, u + 2.9, 0, TOP + 0.35, 0, 0.16, WHITE)
    m.panel(u - 2.4, u + 2.4, 0, 3.5, 0.18, WHITE, 0.62)
    closer(m, 1, () => { for (let i = 1; i < 6; i += 1) m.panel(u - 2.4, u + 2.4, i * 0.6 - 0.02, i * 0.6 + 0.02, 0.2, LOUVRE); m.panel(u - 2.4, u + 2.4, 3.05, 3.45, 0.2, LOUVRE) })
  }
}

/** To the west, where its bars open on the street: glass between red posts, under awnings, and the gate in the middle. */
function shops(m: Mason, l: number): void {
  const c = l / 2
  m.panel(0, l, 0, 0.7, 0.05, PLINTH)
  m.panel(0, l, 0.7, TOP + 0.35, 0, WHITE)
  for (const s of [-1, 1]) for (let i = 0; i < 2; i += 1) {
    const u = c + s * (4.9 + i * 5)
    pane(m, u, 4.4, { y0: 0.9, y1: 2.3 }, 0.05, 0.7 + 0.2 * m.random())
    m.panel(u - 2.2, u + 2.2, 3, 3.9, 0.04, LOUVRE)
    m.quad([u - 2.3, 2.45, 1.1], [u + 2.3, 2.45, 1.1], [u + 2.3, 2.95, 0.06], [u - 2.3, 2.95, 0.06], AWNING)
    closer(m, 1, () => { m.quad([u - 2.3, 2.2, 1.1], [u + 2.3, 2.2, 1.1], [u + 2.3, 2.45, 1.1], [u - 2.3, 2.45, 1.1], AWNING); m.box(u - 0.12, u + 0.12, 0.7, 2.4, 0, 0.12, DOOR) })
  }
  m.panel(c - 1.7, c + 1.7, 0, 3.9, 0.04, DOOR)
  closer(m, 1, () => { for (let i = 0; i < 7; i += 1) m.box(c - 1.5 + i * 0.5 - 0.04, c - 1.5 + i * 0.5 + 0.04, 0.1, 2.9, 0.05, 0.1, WHITE); m.disc(c, 3.2, 0.75, 0.14, GLAZING, 0.5, 12) })
}

/** A flat roof behind its parapet, with the kerb of its light well and a few vents. */
function hall(m: Mason, u0: number, u1: number, roof: typeof CLAY, [cu, cd, hu, hd]: readonly [number, number, number, number]): void {
  const w: readonly Point[] = [[u0, 0], [cu - hu, 0], [cu - hu, DEEP], [u0, DEEP]], e: readonly Point[] = [[cu + hu, 0], [u1, 0], [u1, DEEP], [cu + hu, DEEP]]
  for (const ring of [w, e]) flat(m, f, ring, TOP, roof)
  deck(m, f, [cu - hu, cu + hu, cd + hd, 0], TOP, roof)
  deck(m, f, [cu - hu, cu + hu, DEEP, cd - hd], TOP, roof)
  // The well: its four sides look inwards, and what is at the bottom is a roof too.
  for (const [a, b] of [[[cu - hu, cd - hd], [cu + hu, cd - hd]], [[cu + hu, cd - hd], [cu + hu, cd + hd]], [[cu + hu, cd + hd], [cu - hu, cd + hd]], [[cu - hu, cd + hd], [cu - hu, cd - hd]]] as [Point, Point][]) m.panel(0, m.at(f.at(...a), f.at(...b)), TOP - 2.2, TOP, 0, WHITE, 0.4)
  deck(m, f, [cu - hu, cu + hu, cd - hd, cd + hd], TOP - 2.2, roof)
  closer(m, 1, () => {
    // Inside of the parapets, that is what the aeroplane sees.
    for (const [a, b] of [[[u0, 0], [u1, 0]], [[u1, DEEP], [u0, DEEP]]] as [Point, Point][]) { const l = m.at(f.at(...a), f.at(...b)); m.back(0, l, TOP, TOP + 0.35, -0.2, WHITE); m.quad([0, TOP + 0.35, 0], [l, TOP + 0.35, 0], [l, TOP + 0.35, -0.2], [0, TOP + 0.35, -0.2], WHITE) }
    const s = u0 === 0 ? 0 : u1, o = u0 === 0 ? 0.2 : -0.2
    f.block(m, Math.min(s, s + o), Math.max(s, s + o), DEEP, 0, TOP, TOP + 0.35, WHITE, [u0 === 0 ? 'right' : 'left'])
    deck(m, f, [Math.min(s, s + o), Math.max(s, s + o), DEEP, 0], TOP + 0.35, WHITE)
    for (let i = 0; i < 6; i += 1) { const u = u0 + 3 + ((u1 - u0 - 6) * i) / 5, d = i % 2 ? -4.5 : -20.5; f.block(m, u - 0.5, u + 0.5, d - 0.35, d + 0.35, TOP, TOP + 0.6, WHITE); deck(m, f, [u - 0.5, u + 0.5, d - 0.35, d + 0.35], TOP + 0.6, WHITE) }
  })
}

/** Part of a circle on two low walls, with ten strips of glazing to each side of a ridge that has none. */
function vault(m: Mason): void {
  const c = (V0 + V1) / 2, half = (V1 - V0) / 2, rise = CROWN - SPRING, r = (half * half + rise * rise) / (2 * rise), n = 10, y = (u: number): number => SPRING + Math.sqrt(r * r - (u - c) ** 2) - (r - rise)
  const at = Array.from({ length: n + 1 }, (_, i) => V0 + (2 * half * i) / n)
  for (let i = 0; i < n; i += 1) { const a = at[i]!, b = at[i + 1]!; f.slope(m, a < c ? [[a, y(a), DEEP - 0.15], [a, y(a), 0.15], [b, y(b), 0.15], [b, y(b), DEEP - 0.15]] : [[b, y(b), 0.15], [b, y(b), DEEP - 0.15], [a, y(a), DEEP - 0.15], [a, y(a), 0.15]], SHEET) }
  // The strips, three slices of the ten each, just clear of the sheet; told that they are steep, for the snow to slide off them.
  for (const west of [true, false]) for (let k = 0; k < 10; k += 1) {
    const d = -1.5 - k * 2.42, w = 1.15
    for (let i = 1; i < 4; i += 1) {
      const a = at[west ? i : n - i]!, b = at[west ? i + 1 : n - i - 1]!, up = 0.06
      f.slope(m, west ? [[a, y(a) + up, d - w], [a, y(a) + up, d], [b, y(b) + up, d], [b, y(b) + up, d - w]] : [[a, y(a) + up, d], [a, y(a) + up, d - w], [b, y(b) + up, d - w], [b, y(b) + up, d]], GLAZING, 0.5, 0.33)
    }
  }
  for (const [d, face, p] of [[0, 1, BLUE], [DEEP, -1, ASH]] as const) {
    const l = m.at(f.at(face > 0 ? V0 : V1, d), f.at(face > 0 ? V1 : V0, d)), u = (t: number): number => (face > 0 ? V0 + t : V1 - t)
    m.panel(0, l, TOP + 0.35, SPRING - 0.3, 0, p)
    for (let i = 0; i < n; i += 1) { const a = (l * i) / n, b = (l * (i + 1)) / n; m.quad([a, SPRING - 0.3, 0], [b, SPRING - 0.3, 0], [b, y(u(b)), 0], [a, y(u(a)), 0], p) }
    closer(m, 1, () => { for (const t of [2.6, l - 2.6]) m.panel(t - 1.4, t + 1.4, SPRING - 0.4, SPRING + 0.4, 0.05, LOUVRE) })
  }
  m.panel(0, m.at(f.at(V0, DEEP), f.at(V0, 0)), TOP - 0.1, SPRING, 0, WHITE)
  m.panel(0, m.at(f.at(V1, 0), f.at(V1, DEEP)), TOP - 0.1, SPRING, 0, WHITE)
}
