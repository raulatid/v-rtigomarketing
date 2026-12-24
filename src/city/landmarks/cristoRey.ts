/**
 * Cristo Rey (La Flota): four rings of pale brick that open like a fan round a
 * drum, each a step lower than the one behind, and a bell tower that is only its
 * frame. Plan, the cadastre's, which draws every ring round one centre; the cross
 * on the drum, from the aerial photograph; heights, by proportion from the street.
 */
import { MILK, tube } from './barrioKit'
import { LAMPLIT } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, facing, sweep } from './sculpt'

const BRICK = paint(0xc6ab8e, 'brick'), COPING = paint(0xcfc8ba, 'plaster'), DARK = paint(0x15181d, 'glass'), CONCRETE = paint(0xbdb5a6, 'plaster'), GRAVEL = paint(0xa39c8f, 'plaster')
const CENTRE: Point = [703, -1048.5]
/** Outer radius, where it starts and ends (degrees clockwise from the east), and height. */
const RINGS = [[23.1, 61, 151.4, 6.4], [18.1, 57.7, 146, 7.7], [13.8, 51.5, 154, 9], [9.8, 35, 187, 10.3]] as const
const rad = (a: number): number => (a * Math.PI) / 180
const at = (r: number, a: number): Point => [CENTRE[0] + Math.cos(a) * r, CENTRE[1] + Math.sin(a) * r]

export function cristoRey(m: Mason): void {
  m.flood = { colour: [0.66, 0.54, 0.38], from: [0], reach: 6 }
  RINGS.forEach(([r, from, to, h], i) => {
    const a = rad(from), b = rad(to), inner = RINGS[i + 1]?.[0] ?? 5.6, n = Math.round(((b - a) * r) / 2.4)
    sweep(m, CENTRE, a, b, n, [[r, 0], [r, h - 0.35]], BRICK)
    sweep(m, CENTRE, a, b, n, [[r + 0.1, h - 0.35], [r + 0.1, h], [r - 0.35, h]], COPING)
    sweep(m, CENTRE, a, b, n, [[r - 0.35, h], [r - 0.35, h - 0.3], [inner - 0.1, h - 0.3]], GRAVEL)
    for (const [p, q] of [[at(inner - 1, b), at(r, b)], [at(r, a), at(inner - 1, a)]] as const) {
      const l = m.at(p, q)
      m.block(0, l, 0, h, -0.3, 0, BRICK)
    }
  })
  // Round windows, one after another along the front.
  for (let k = 0; k < 6; k += 1) {
    const a = rad(67 + k * 12.4), [x, z] = at(23.13, a)
    facing(m, [x, z], a + Math.PI / 2)
    m.disc(0, 4.5, 0.72, 0.02, k === 2 || k === 3 ? MILK : DARK, 0.5, 12)
    closer(m, 1, () => m.ring(0, 4.5, 0.72, 0.14, 0, 0.1, COPING))
  }
  // The doors, in the shade of the first ring.
  const door = m.at(at(23.2, rad(128)), at(23.2, rad(116)))
  m.panel(0, door, 0, 2.6, 0.02, LAMPLIT)
  m.box(-0.4, door + 0.4, 2.6, 2.9, 0, 1.6, CONCRETE)
  tube(m, [703.4, -1049.2], 5.85, 0, () => 12.2, 28, BRICK, GRAVEL, 0.35)
  // The cross on its roof.
  m.at([703.4, -1049.2], [705.9, -1057.4])
  for (const [u0, u1, d0, d1] of [[-3.3, 4.6, -0.32, 0.32], [0.4, 1.05, -3.7, 3.7]] as const) { m.block(u0, u1, 11.7, 12.05, d0, d1, COPING); m.quad([u0, 12.07, d1], [u1, 12.07, d1], [u1, 12.07, d0], [u0, 12.07, d0], MILK) }
  bells(m)
  m.at([0, 0], [1, 0])
}

/** A shaft, and over it four storeys of nothing but corners. */
function bells(m: Mason): void {
  const spot: Point = [713.7, -1029.4], w = 1.05
  facing(m, spot, rad(61 + 90))
  m.block(-w, w, 0, 7.5, -w, w, COPING)
  m.flood = { colour: [0.8, 0.66, 0.46], from: [7.5], reach: 9 }
  // Thick enough to be there from afar too, or its four floors would hang in the air.
  m.across = true
  for (const u of [-1, 1]) for (const d of [-1, 1]) m.block(u * (w - 0.2) - 0.2, u * (w - 0.2) + 0.2, 7.5, 15.4, d * (w - 0.2) - 0.2, d * (w - 0.2) + 0.2, COPING)
  m.across = false
  for (let k = 1; k <= 4; k += 1) m.block(-w, w, 7.5 + k * 1.97 - 0.4, 7.5 + k * 1.97, -w, w, COPING)
}
