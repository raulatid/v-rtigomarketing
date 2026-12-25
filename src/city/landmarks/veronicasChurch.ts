/**
 * The church of Verónicas, today a hall for exhibitions, between its street and the back of the
 * market: a nave under brown tile, a taller body across its east end and a dome over the crossing
 * with a low hall to the south. Plan is the cadastre's and the roofs are off the aerial photograph;
 * its heights are by eye. Its street front has been seen: brown brick on a foot of ashlar under one
 * cornice, two great windows behind iron and, in the middle, a portal of stone in two bodies. The
 * other sides are taken to be plain brick.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { block, level, lifts, mass, pane } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const WALL = paint(0xa68d74, 'brick'), TILE = paint(0x7c5c45, 'tile'), TRIM = paint(0xd3c4a8, 'plaster'), CAP = paint(0x8d9696, 'plaster'), BASE = paint(0xb59c76, 'ashlar'), DOOR = paint(0x5a3a26, 'wood'), STONE = paint(0xc4ad86), NICHE = paint(0x5f5342, 'plaster'), DRUM = paint(0xd0c1a4, 'plaster')
const SKIN = { wall: WALL, coping: TRIM, roof: paint(0x98806a, 'plaster') }
/** The front that looks to the market, over the street. */
const f = new Frame([-511.4, 53.3], [-479.7, 67.8])
const NAVE = 11.6, ACROSS = 12.8, PITCH = 0.36, FOOT = 1.7
/** What the street front is as high as, all along. */
const FRONT = level(3)

export function veronicasChurch(m: Mason): void {
  m.flood = { colour: [0.46, 0.36, 0.23], from: [0], reach: 5 }
  // The nave, with its one ridge from the crossing to the body across.
  walls(m, 13.5, 26.2, -12.7, -3.7, NAVE, ['front', 'back'])
  f.gabled(m, 13.5, 26.2, -12.7, -3.7, NAVE, NAVE + 4.5 * PITCH, TILE, 0.4)
  walls(m, 26.2, 35.2, -15, 0, ACROSS, ['front', 'right', 'back', 'left'])
  f.gabledAcross(m, 26.2, 35.2, -15, 0, ACROSS, ACROSS + 4.5 * PITCH, TILE, 0.4)
  for (const side of ['front', 'back'] as const) { const l = f.stand(m, side, 26.2, 35.2, -15, 0); m.quad([0, ACROSS, 0], [l, ACROSS, 0], [l / 2, ACROSS + 4.5 * PITCH, 0], [l / 2, ACROSS + 4.5 * PITCH, 0], WALL) }
  let l = f.stand(m, 'left', 13.5, 26.2, -12.7, -3.7)
  m.panel(0, l, FRONT, NAVE, 0, WALL)
  m.quad([0, NAVE, 0], [l, NAVE, 0], [l / 2, NAVE + 4.5 * PITCH, 0], [l / 2, NAVE + 4.5 * PITCH, 0], WALL)
  l = f.stand(m, 'right', 26.2, 35.2, -15, 0)
  pane(m, l / 2, 1.6, { y0: 7, y1: 9.4 }, 0.05, 0.7)
  l = f.stand(m, 'front', 26.2, 35.2, -15, 0)
  grated(m, 3.6, 2.3, 3.4, 6.3)
  // The crossing and the dome over it, on eight sides.
  mass(m, f, block(4.1, 13.5, -13.4, 0), 0, FRONT, SKIN, undefined, 0.5)
  const [x, z] = f.at(8.95, -8.2), y = FRONT
  m.at([x, z], [x + 1, z])
  m.turned(0, 0, 0, [[4.9, y], [4.9, y + 3.7], [5.2, y + 3.8], [5.2, y + 4.05]], DRUM, 8, 0)
  // A window in each of its sides.
  for (let k = 0; k < 8; k += 1) { const [a, b] = [k, k + 1].map((i): Point => { const t = (i / 8) * Math.PI * 2; return [x + Math.cos(t) * 4.9, z + Math.sin(t) * 4.9] }) as [Point, Point], w = m.at(b, a); pane(m, w / 2, 1, { y0: y + 1.1, y1: y + 2.9 }, 0.05, m.random() * 0.6) }
  m.at([x, z], [x + 1, z])
  m.turned(0, 0, 0, [[5.2, y + 4.05], [3.9, y + 5.7], [2, y + 6.8], [0.5, y + 7.2], [0, y + 7.2]], CAP, 8, 0)
  mass(m, f, block(0, 4.1, -13.5, 0), (i) => (i === 1 ? Infinity : 0), FRONT, SKIN, undefined, 0.5)
  // The chapels, to the street of the market and behind.
  mass(m, f, block(13.5, 26.2, -3.7, 0), (i) => (i ? Infinity : 0), FRONT, SKIN, undefined, 0.5)
  mass(m, f, [[4.1, -13.4], [26.2, -12.7], [26.2, -16.7], [4.1, -16.9]], (i) => (i ? 0 : Infinity), level(2), SKIN, (_, i) => { if (i === 2) for (const u of [4, 11, 18]) pane(m, u, 1.1, { y0: 4.6, y1: 6 }, 0.05, 0.5) }, 0.5)
  // What runs along the whole front.
  l = m.at(f.at(0, 0), f.at(35.2, 0))
  lifts(m, 0, l, 0, FOOT, BASE, 0.06)
  m.mould(0, 26.2, FRONT - 0.5, [[0, 0], [0.12, 0.1], [0.2, 0.3], [0.45, 0.42], [0.45, 0.6], [0, 0.62]], TRIM, 0, 2)
  grated(m, 3.4, 2.1, 3.3, 5.9)
  grated(m, 3.4, 1.5, 7.2, 8.8)
  grated(m, 23.2, 0.7, 6.4, 7.8)
  portal(m, 17.6)
}

/** A great window behind iron, in a pale trim with a flat bow over it. */
function grated(m: Mason, u: number, w: number, y0: number, y1: number): void {
  closer(m, 1, () => { m.panel(u - w / 2 - 0.22, u + w / 2 + 0.22, y0 - 0.2, y1 + 0.15, 0.03, TRIM); m.quad([u - w / 2 - 0.22, y1 + 0.15, 0.03], [u + w / 2 + 0.22, y1 + 0.15, 0.03], [u + w * 0.3, y1 + 0.5, 0.03], [u - w * 0.3, y1 + 0.5, 0.03], TRIM) })
  pane(m, u, w, { y0, y1 }, 0.06, 0.35 + 0.35 * m.random())
  closer(m, 2, () => { for (let x = u - w / 2 + 0.2; x < u + w / 2 - 0.05; x += 0.28) m.panel(x - 0.02, x + 0.02, y0, y1, 0.13, IRON); for (let y = y0 + 0.3; y < y1; y += 0.36) m.panel(u - w / 2, u + w / 2, y - 0.02, y + 0.02, 0.14, IRON) })
}
const IRON = paint(0x4a4440, 'plaster')

/** The portal, of two bodies: pairs of columns by a round door, and over them three niches between smaller ones under a bow. */
function portal(m: Mason, u: number): void {
  const LOW = 5.9, HIGH = 9.3, half = 3, out = 0.45, paired = (y0: number, y1: number, r: number, p: Paint): void => { for (const s of [-1, 1]) for (const o of [half - 0.35, half - 1.15]) m.turned(u + s * o, out + 0.2, y0, [[r * 1.5, 0], [r * 1.5, 0.2], [r, 0.3], [r * 0.88, y1 - y0 - 0.35], [r * 1.5, y1 - y0 - 0.1], [r * 1.5, y1 - y0]], p, 8) }
  m.box(u - half, u + half, 0, LOW, 0, out, STONE)
  // The door under its arch, with leaves of studded wood.
  m.panel(u - 1.15, u + 1.15, 0, 3.7, out + 0.03, DOOR)
  m.quad([u - 1.15, 3.7, out + 0.03], [u + 1.15, 3.7, out + 0.03], [u + 0.62, 4.6, out + 0.03], [u - 0.62, 4.6, out + 0.03], DOOR)
  closer(m, 1, () => m.arch(u, 3.6, 1.15, 1.1, 0.4, out, out + 0.12, STONE, 8))
  closer(m, 2, () => { m.panel(u - 0.03, u + 0.03, 0, 4.6, out + 0.05, IRON); m.panel(u - 1.15, u + 1.15, 2.9, 3, out + 0.05, IRON) })
  for (const s of [-1, 1]) m.block(u + s * (half - 0.75) - 0.75, u + s * (half - 0.75) + 0.75, 0, 1, out, out + 0.5, STONE)
  paired(1, LOW - 0.55, 0.2, STONE)
  m.box(u - half - 0.25, u + half + 0.25, LOW - 0.55, LOW, 0, out + 0.6, STONE)
  // The body over it, narrower, with its three niches.
  m.box(u - half + 0.4, u + half - 0.4, LOW, HIGH, 0, 0.3, STONE)
  for (const [o, w, h] of [[-1.55, 0.7, 1.9], [0, 1, 2.3], [1.55, 0.7, 1.9]] as const) {
    m.panel(u + o - w / 2, u + o + w / 2, LOW + 0.45, LOW + 0.45 + h, 0.33, NICHE)
    closer(m, 1, () => { m.turned(u + o, 0.42, LOW + 0.45, [[0.2, 0], [0.24, 0.3], [0.17, h * 0.5], [0.2, h * 0.62], [0.09, h * 0.7], [0.12, h * 0.8], [0, h * 0.88]], TRIM, 6); for (const s of [-1, 1]) m.box(u + o + s * (w / 2 + 0.16) - 0.09, u + o + s * (w / 2 + 0.16) + 0.09, LOW + 0.2, HIGH - 0.3, 0.3, 0.5, STONE) })
  }
  m.box(u - half + 0.1, u + half - 0.1, HIGH - 0.35, HIGH, 0, 0.75, STONE)
  closer(m, 1, () => m.arch(u, HIGH, 1.5, 1, 0.3, 0, 0.6, STONE, 8))
  m.quad([u - 1.5, HIGH, 0.25], [u + 1.5, HIGH, 0.25], [u + 0.9, HIGH + 1, 0.25], [u - 0.9, HIGH + 1, 0.25], STONE)
}

function walls(m: Mason, u0: number, u1: number, d0: number, d1: number, y: number, faces: readonly ('front' | 'right' | 'back' | 'left')[]): void {
  for (const side of faces) { const l = f.stand(m, side, u0, u1, d0, d1); lifts(m, 0, l, 0, y, WALL); m.box(0, l, y - 0.4, y, 0, 0.3, TRIM) }
}
