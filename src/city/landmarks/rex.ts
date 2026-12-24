/**
 * The Cine Rex: a long blind hall with its entrance to the west, cream over a foot of stone.
 * Plan and floors are the cadastre's, and the roof, a ridge along the hall behind the wall of
 * the calle Vara de Rey, is off the aerial photograph. The heights are by eye. Its doors, its
 * narrow windows and its lamps on arms are placed as they are seen from the street, from both
 * ends; half of its front is behind the house next door, and the south is plain. Neither its sign nor its posters are drawn.
 */
import { heightOf, PARAPET } from '../format'
import { type Mason, paint, type Point } from './mason'
import { exit, flat, grille, lifts, light, pipes, shutter } from './publicKit'
import { closer, curtain, Frame } from './santoDomingoKit'

const CREAM = paint(0xdcc190, 'plaster'), PALE = paint(0xd6cbb4, 'plaster'), STONE = paint(0xa6926d, 'ashlar'), LEDGE = paint(0x84714f, 'plaster'), TRIM = paint(0xa87d4a, 'plaster'), BRONZE = paint(0x4b3523, 'plaster'), ROOF = paint(0xb5a987, 'plaster'), GREY = paint(0x8f8d86, 'plaster'), RED = paint(0x9c2f35, 'plaster'), BULB = paint(0xffe0ae, 'glow'), FOYER = paint(0x7a5a34, 'glow'), IRON = paint(0x24221f, 'iron')
const FOOT = 4.1, FRONT = 13.2, SCREEN = 10.2, EAVES = 10.8, RIDGE = 12.9, DEEP = 7.3, OPEN = 9.5
/** The front looks west, and `d` runs back along the hall; past `OPEN` the house next door stands against it. */
const f = new Frame([127.6, -100.5], [135.6, -83.6]), L = f.length, BACK = -38.6

export function rex(m: Mason): void {
  m.flood = { colour: [0.5, 0.37, 0.22], from: [0], reach: 5 }
  entrance(m)
  screen(m)
  hall(m)
}

function foot(m: Mason, u0: number, u1: number): void {
  m.box(u0, u1, 0, FOOT, 0, 0.12, STONE); closer(m, 1, () => m.box(u0, u1, FOOT, FOOT + 0.25, 0, 0.28, LEDGE))
}
/** A window with its frame of painted wood, in so many lights. */
function framed(m: Mason, u: number, w: number, y0: number, y1: number, lights = 1): void {
  m.box(u - w / 2 - 0.2, u + w / 2 + 0.2, y0 - 0.2, y1 + 0.2, 0, 0.1, TRIM)
  for (let i = 0; i < lights; i += 1) light(m, u - w / 2 + ((i + 0.5) * w) / lights, w / lights - 0.08, y0, y1, 4, undefined, 0.07)
}
/** A gate that folds, shut. */
function folding(m: Mason, u: number, w: number, y1: number): void {
  m.box(u - w / 2 - 0.25, u + w / 2 + 0.25, 0, y1 + 0.25, 0.1, 0.22, TRIM); m.panel(u - w / 2, u + w / 2, 0.05, y1, 0.24, BRONZE)
  closer(m, 2, () => { for (let k = u - w / 2 + 0.2; k < u + w / 2; k += 0.35) m.panel(k, k + 0.09, 0.05, y1, 0.27, TRIM) })
}

function entrance(m: Mason): void {
  // The parapet goes down one step on its way from the corner.
  let l = f.stand(m, 'front', 0, L, -DEEP, 0)
  lifts(m, 0, OPEN, 0, FRONT, CREAM); m.panel(OPEN, l, 0, FRONT, 0, PALE); m.back(0, l, 12, FRONT, -0.3, CREAM); m.quad([0, FRONT, 0], [l, FRONT, 0], [l, FRONT, -0.3], [0, FRONT, -0.3], PALE)
  foot(m, 0, OPEN)
  m.box(0, OPEN, FRONT - 0.75, FRONT - 0.55, 0, 0.14, CREAM)
  m.block(0, 6.5, FRONT, FRONT + 0.7, -0.35, 0.06, CREAM)
  folding(m, 4.8, 4.2, 3.3)
  m.panel(2.85, 6.75, 0.4, 3, 0.25, FOYER)
  for (const u of [1.4, 8.2]) { m.box(u - 0.65, u + 0.65, 1, 3.3, 0.1, 0.24, TRIM); m.panel(u - 0.5, u + 0.5, 1.15, 3.15, 0.26, FOYER) }
  framed(m, 3.6, 1.3, 9.4, 11.3, 2); framed(m, 6, 1.3, 9.4, 11.3, 2); framed(m, 4.8, 1.5, 4.8, 7.1, 2)
  // The canopy bows out over the doors.
  const n = 8, rim = Array.from({ length: n + 1 }, (_, i): Point => { const t = (i / n) * 2 - 1; return [4.8 + t * 4.1, 0.9 + 1.3 * (1 - t * t)] })
  flat(m, f, [[0.7, 0], ...rim, [8.9, 0]], 4.5, GREY, 0.9)
  rim.slice(1).forEach((b, i) => { const a = rim[i]!; m.panel(0, m.at(f.at(...a), f.at(...b)), 4.15, 4.5, 0, LEDGE) })
  for (const [a, b] of [[[0.7, 0], rim[0]!], [rim[n]!, [8.9, 0]]] as const) m.panel(0, m.at(f.at(a[0], a[1]), f.at(b[0], b[1])), 4.15, 4.5, 0, LEDGE)
  // To the street of the side, the same block with its big window over two narrow ones, and the first gate.
  l = f.stand(m, 'left', 0, L, -DEEP, 0)
  lifts(m, 0, l, 0, FRONT, CREAM); m.back(0, l, 12, FRONT, -0.3, CREAM); m.quad([0, FRONT, 0], [l, FRONT, 0], [l, FRONT, -0.3], [0, FRONT, -0.3], PALE)
  m.box(0, l, FRONT - 0.75, FRONT - 0.55, 0, 0.14, CREAM); m.block(0, 0.7, FRONT, FRONT + 0.5, -0.35, 0.06, CREAM); m.block(l - 1.6, l, FRONT, FRONT + 0.7, -0.35, 0.06, CREAM)
  foot(m, 0, l); folding(m, 4.4, 2.6, 3.2)
  framed(m, 3.9, 3.4, 9.2, 10.8, 5); framed(m, 3.2, 0.55, 5, 7.3); framed(m, 4.6, 0.55, 5, 7.3)
  l = f.stand(m, 'back', 0, L, -DEEP, 0)
  m.panel(0, l, SCREEN - 3, FRONT, 0, PALE); m.back(0, l, 12, FRONT, -0.3, PALE); m.quad([0, FRONT, 0], [l, FRONT, 0], [l, FRONT, -0.3], [0, FRONT, -0.3], PALE)
  l = f.stand(m, 'right', 0, L + 0.7, -DEEP, 0)
  m.panel(0, l, 0, FRONT, 0, PALE); m.back(0, l, 12, FRONT, -0.3, PALE); m.quad([0, FRONT, 0], [l, FRONT, 0], [l, FRONT, -0.3], [0, FRONT, -0.3], PALE)
  flat(m, f, [[0, 0], [L, 0], [L + 0.7, -DEEP], [0, -DEEP]], 12.1, GREY, 0.9)
}

/** The wall to Vara de Rey, that hides the roof and climbs at its far end. */
function screen(m: Mason): void {
  const a: Point = [0.2, -DEEP], b: Point = [1.2, BACK + 0.6], l = m.at(f.at(...b), f.at(...a)), line: Point[] = [[0, 12.8], [2.6, 12.8], [4, 11.9], [6, 11], [8.5, 10.4], [11.5, SCREEN], [l, SCREEN]]
  m.quad([0, 0, -0.35], [0, 0, 0.05], [0, 12.8, 0.05], [0, 12.8, -0.35], PALE)
  curtain(m, line, FOOT, 0, CREAM); m.panel(0, l, 0, FOOT, 0, CREAM); foot(m, 0, l)
  for (let i = 0; i + 1 < line.length; i += 1) { const [u0, y0] = line[i]!, [u1, y1] = line[i + 1]!; m.quad([u0, y0, 0.05], [u1, y1, 0.05], [u1, y1, -0.3], [u0, y0, -0.3], PALE) }
  for (const u of [l - 5, l - 11.5, l - 18, l - 24.5]) framed(m, u, 0.6, 4.9, 7.4)
  folding(m, l - 6.2, 1.5, 2.8); folding(m, l - 19.5, 1.8, 2.8); folding(m, l - 25.5, 1.8, 2.8)
  // The window where the tickets were sold, under its little roof.
  m.panel(l - 3.4, l - 2.5, 1.5, 2.8, 0.15, BRONZE); m.box(l - 3.9, l - 2, 3.1, 3.25, 0.1, 0.6, RED)
  closer(m, 1, () => { for (let u = l - 3.2; u > 3; u -= 6.4) { m.box(u - 0.04, u + 0.04, 5.3, 5.38, 0, 1.5, IRON); m.box(u - 0.35, u + 0.35, 5.02, 5.28, 1, 1.6, BULB) } })
  pipes(m, [9.2, l - 15], FOOT, SCREEN)
  m.at(f.at(...a), f.at(...b))
  curtain(m, line.map(([u, y]): Point => [l - Math.max(u, 0.3), y]).reverse(), 6, 0.3, PALE)
}

function hall(m: Mason): void {
  const [u0, u1, d0, d1] = [3, L + 1.8, BACK, -DEEP] as const
  flat(m, f, [[0.4, d1], [u0, d1], [u0, d0 + 1.5], [1.4, d0 + 1.5]], 7, GREY)
  let l = f.stand(m, 'left', u0, u1, d0, d1)
  m.panel(0, l, 7, EAVES, 0, PALE)
  l = f.stand(m, 'right', u0, u1, d0, d1)
  lifts(m, 0, l, 0, EAVES, PALE); pipes(m, [6, 16, 26], 0, EAVES)
  // The house to the south is a floor higher, and shows its wall over the roof.
  m.panel(0, m.at([155.2, -90.8], [149.9, -88.6]), EAVES - 1, heightOf(4) + PARAPET, 0, PALE)
  f.gabledAcross(m, u0, u1, d0 + 0.4, d1, EAVES, RIDGE, ROOF, 0.3)
  const mid = (u0 + u1) / 2
  closer(m, 1, () => { for (let d = d0 + 3; d < d1 - 1; d += 3.4) for (const [a, ya, b, yb] of [[u0, EAVES, mid, RIDGE], [mid, RIDGE, u1, EAVES]] as const) f.slope(m, [[a, ya + 0.06, d], [b, yb + 0.06, d], [b, yb + 0.06, d + 0.14], [a, ya + 0.06, d + 0.14]], GREY, 0.5, 0.75) })
  // The end of it, with two rows of small windows over the awnings of a terrace.
  l = m.at(f.at(u1, BACK), f.at(1.2, BACK + 0.6))
  lifts(m, 0, l, 0, EAVES + 0.5, PALE); foot(m, 0, l); m.box(0, l, EAVES + 0.3, EAVES + 0.5, 0, 0.3, LEDGE); m.back(0, l, EAVES - 0.4, EAVES + 0.5, -0.1, PALE)
  const slope = l - (mid - 1.2)
  for (const [a, b] of [[2.2, l - 1.8], [l - 1.8, 2.2]] as const) m.quad([a, EAVES, -0.4], [b, EAVES, -0.4], [slope, RIDGE, -0.4], [slope, RIDGE, -0.4], PALE)
  for (const y of [5.9, 8.5]) for (const u of [8.6, 11.5, 15]) grille(m, u - 0.8, u + 0.8, y, y + 0.75)
  pipes(m, [5.4, 11.6], FOOT, EAVES)
  for (const u of [2, 5.8, 9.6]) shutter(m, u - 1.2, u + 1.2, 0.05, 2.9, 0.12)
  exit(m, 13.5)
  for (const u of [0.6, 4.4, 8.2]) { m.quad([u, 2.75, 2.2], [u + 3.6, 2.75, 2.2], [u + 3.6, 3.4, 0.13], [u, 3.4, 0.13], RED); closer(m, 1, () => m.panel(u, u + 3.6, 2.5, 2.75, 2.2, RED)) }
}
