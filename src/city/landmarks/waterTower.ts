/**
 * The water tower of the old artillery barracks: eight pillars of white concrete tied by rings of ochre beams, and a tank
 * with horseshoe arches picked out in glazed tile under a painted dome. Its place, its width and the 25 metres it stands
 * are from the aerial photograph and its shadow; how they are shared out, from a photograph from the street.
 */
import { IRON, type Mason, paint, type Point, RAIL } from './mason'
import { closer, facing, limb, plinth, ROUND, sweep } from './sculpt'

const SPOT: Point = [-583, 661.1]
const WHITE = paint(0xe4e0d5, 'ashlar'), LIME = paint(0xe4e0d5, 'plaster'), OCHRE = paint(0xc08a3c, 'plaster'), OXBLOOD = paint(0x6c2a22, 'plaster')
const TILE = paint(0xa8452c, 'plaster'), GREEN = paint(0x3f6b46, 'plaster'), GREY = paint(0xb9b4a8, 'plaster'), LEAF = paint(0x3c5524, 'leaf')
/** How far out the pillars stand, the tank reaches, and where it starts and ends. */
const LEGS = 3.3, TANK = 3.72, FOOT = 19.6, BRIM = 23.1
const TIES = [2.5, 6, 9.5, 13, 16.5] as const

export function waterTower(m: Mason): void {
  m.flood = { colour: [0.5, 0.43, 0.32], from: [0, 16], reach: 13 }
  sweep(m, SPOT, 0, ROUND, 8, [[4.9, 0], [4.9, 0.4], [4.98, 0.42], [4.98, 0.52], [0, 0.54]], GREY, false)
  closer(m, 1, () => sweep(m, SPOT, 0, ROUND, 8, [[4.75, 0.5], [4.7, 0.95], [4.1, 1], [4.05, 0.5]], LEAF, false, 0.8, 0))
  const pillar = (k: number, r = LEGS): Point => { const a = ((k + 0.5) * Math.PI) / 4; return [SPOT[0] + Math.sin(a) * r, SPOT[1] - Math.cos(a) * r] }
  for (let k = 0; k < 8; k += 1) {
    const heading = ((k + 0.5) * Math.PI) / 4
    plinth(m, pillar(k), heading, [[0.36, 0.36, 0.5], [0.36, 0.36, 2.35], [0.3, 0.3, 2.4]], OXBLOOD)
    plinth(m, pillar(k), heading, [[0.3, 0.3, 2.35], [0.3, 0.3, FOOT + 0.1]], WHITE)
  }
  for (const y of TIES) {
    // One face from afar, and from near a beam with its four.
    sweep(m, SPOT, 0, ROUND, 8, [[LEGS + 0.1, y - 0.2], [LEGS + 0.1, y + 0.2]], OCHRE, false)
    sweep(m, SPOT, 0, ROUND, 8, [[LEGS - 0.22, y + 0.2], [LEGS - 0.22, y - 0.2]], OCHRE, false)
    sweep(m, SPOT, 0, ROUND, 8, [[LEGS + 0.1, y + 0.2], [LEGS - 0.22, y + 0.2]], OCHRE, false)
    closer(m, 1, () => {
      sweep(m, SPOT, 0, ROUND, 8, [[LEGS - 0.22, y - 0.2], [LEGS + 0.1, y - 0.2]], OCHRE, false, 0.7)
      // What braces it across, from pillar to pillar.
      for (let k = 0; k < 4; k += 1) { const l = m.at(pillar(k), pillar(k + 4)); m.block(0.2, l - 0.2, y - 0.12 + k * 0.012, y + 0.12 + k * 0.012, -0.11, 0.11, LIME) }
    })
  }
  // The ladder inside, with its hoops.
  closer(m, 2, () => {
    m.at([SPOT[0] - 0.9, SPOT[1] + 1], [SPOT[0], SPOT[1] + 1])
    for (const u of [0, 0.42]) m.block(u - 0.03, u + 0.03, 0.5, FOOT, -0.03, 0.03, IRON)
    for (let y = 0.85; y < FOOT; y += 0.35) m.block(0.03, 0.39, y, y + 0.035, -0.02, 0.02, IRON)
  })
  // --- The tank -----------------------------------------------------------------------------------------------------------
  sweep(m, SPOT, 0, ROUND, 24, [[0, FOOT - 0.12], [LEGS + 0.35, FOOT - 0.12], [LEGS + 0.35, FOOT + 0.12], [TANK, FOOT + 0.3], [TANK, BRIM]], LIME)
  sweep(m, SPOT, 0, ROUND, 24, [[TANK, BRIM - 0.04], [TANK + 0.3, BRIM + 0.12], [TANK + 0.3, BRIM + 0.4], [TANK - 0.1, BRIM + 0.46]], OCHRE)
  sweep(m, SPOT, 0, ROUND, 24, [[TANK - 0.08, BRIM + 0.42], [TANK * 0.86, BRIM + 1], [TANK * 0.6, BRIM + 1.55], [TANK * 0.3, BRIM + 1.85], [0, BRIM + 1.95]], LIME)
  sweep(m, SPOT, 0, ROUND, 24, [[TANK + 0.02, FOOT + 0.34], [TANK + 0.05, FOOT + 0.36], [TANK + 0.05, FOOT + 0.6], [TANK, FOOT + 0.62]], TILE)
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4, before = (heading: number, r: number): void => facing(m, [SPOT[0] + Math.sin(heading) * r, SPOT[1] - Math.cos(heading) * r], heading)
    before(a, TANK)
    closer(m, 1, () => horseshoe(m, FOOT + 1.95))
    // The edge of the cornice goes in waves, a red tile under each.
    closer(m, 2, () => { for (const t of [-0.27, 0, 0.27]) { before(a + t, TANK + 0.3); m.disc(0, BRIM + 0.14, 0.24, 0.03, TILE, 0.5, 8) } })
    closer(m, 1, () => painted(m, a, k % 2 ? GREEN : TILE))
  }
  // A small balcony where the ladder comes out.
  closer(m, 1, () => {
    m.at([SPOT[0] - TANK * 0.94, SPOT[1] - 0.6], [SPOT[0] - TANK * 0.94, SPOT[1] + 0.6])
    m.block(0, 1.2, FOOT + 0.3, FOOT + 0.42, 0, 0.95, GREY)
    m.panel(0, 1.2, FOOT + 0.42, FOOT + 1.4, 0.93, RAIL, 0.2)
    m.box(0, 1.2, FOOT + 1.4, FOOT + 1.45, 0.89, 0.95, IRON)
    for (const u of [0.03, 1.17]) limb(m, [u, FOOT + 0.42, 0.9], [u, FOOT + 1.42, 0.9], 0.03, 0.03, IRON, 4)
  })
}

/** Rather more than half a ring, a course of ochre inside one of red. The wall is round, and it stands out enough to clear it. */
function horseshoe(m: Mason, y: number): void {
  const n = 14, turn = (k: number): number => -0.62 + (k / n) * (Math.PI + 1.24)
  for (const [r0, r1, d, p] of [[0.62, 0.84, 0.03, OCHRE], [0.84, 1.06, 0.03, TILE]] as const) for (let k = 0; k < n; k += 1) {
    const at = (r: number, a: number): readonly [number, number, number] => { const u = Math.cos(a) * r; return [u, y + Math.sin(a) * r, d - TANK + Math.sqrt(TANK * TANK - u * u)] }
    m.quad(at(r0, turn(k)), at(r1, turn(k)), at(r1, turn(k + 1)), at(r0, turn(k + 1)), p)
  }
}

/** A tree on the dome, or what goes between two of them. */
function painted(m: Mason, a: number, p: typeof TILE): void {
  m.at(SPOT, [SPOT[0] + Math.cos(a), SPOT[1] + Math.sin(a)])
  // Up the fall of the dome, a hand over it.
  const low = [TANK * 0.86, BRIM + 1] as const, high = [TANK * 0.6, BRIM + 1.55] as const, up = 0.03
  const at = (t: number, u: number): readonly [number, number, number] => { const r = low[0] + (high[0] - low[0]) * t; return [u, low[1] + (high[1] - low[1]) * t + up + u * u * 0.02, -(r - (u * u) / (2 * r))] }
  const n = [0, 0.3, -0.95] as const
  for (const [t0, t1, w0, w1] of [[0.02, 0.3, 0.05, 0.05], [0.3, 0.62, 0.42, 0.3], [0.62, 0.96, 0.3, 0.04]] as const) m.quad(at(t0, w0), at(t0, -w0), at(t1, -w1), at(t1, w1), p, 0.5, 0.3, [n, n, n, n])
}
