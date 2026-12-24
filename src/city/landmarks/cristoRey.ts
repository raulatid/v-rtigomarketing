/**
 * Cristo Rey (La Flota): four rings of pale brick that open like a fan round a
 * drum, each a step lower than the one behind, and a bell tower that is only its
 * frame. Plan, the cadastre's, which draws every ring round one centre; the cross
 * on the drum and how high all of it goes, from the shadows of the aerial
 * photograph, and it agrees with the width of the front in a photograph.
 */
import { MILK, tube } from './barrioKit'
import { LAMPLIT } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, facing, sweep } from './sculpt'

const BRICK = paint(0xc6ab8e, 'brick'), COPING = paint(0xcfc8ba, 'plaster'), DARK = paint(0x15181d, 'glass'), CONCRETE = paint(0xbdb5a6, 'plaster'), GRAVEL = paint(0xa39c8f, 'plaster'), BRONZE = paint(0x3f3a2c, 'metal')
const CENTRE: Point = [703, -1048.5]
/** Outer radius, where it starts and ends (degrees clockwise from the east), and height. */
const RINGS = [[23.1, 61, 151.4, 7.4], [18.1, 57.7, 146, 8.4], [13.8, 51.5, 154, 9.3], [9.8, 35, 187, 10.3]] as const
/** The drum: where it stands, how high its middle is and how much more or less at the ends. */
const DRUM: Point = [703.4, -1049.2], MIDDLE = 16.5, TILT = 2.6
const rad = (a: number): number => (a * Math.PI) / 180
const at = (r: number, a: number): Point => [CENTRE[0] + Math.cos(a) * r, CENTRE[1] + Math.sin(a) * r]

export function cristoRey(m: Mason): void {
  m.flood = { colour: [0.66, 0.54, 0.38], from: [0], reach: 6 }
  RINGS.forEach(([r, from, to, h], i) => {
    const a = rad(from), b = rad(to), inner = RINGS[i + 1]?.[0] ?? 5.6, n = Math.round(((b - a) * r) / 2.4)
    sweep(m, CENTRE, a, b, n, [[r, 0], [r, h - 0.35]], BRICK)
    sweep(m, CENTRE, a, b, n, [[r + 0.1, h - 0.35], [r + 0.1, h], [r - 0.35, h]], COPING)
    sweep(m, CENTRE, a, b, n, [[r - 0.35, h], [r - 0.35, h - 0.3], [inner - 0.1, h - 0.3]], GRAVEL)
    for (const [k, [p, q]] of ([[at(inner - 1, b), at(r, b)], [at(r, a), at(inner - 1, a)]] as const).entries()) {
      const l = m.at(p, q)
      m.block(0, l, 0, h, -0.3, 0, BRICK)
      // To the east there is a slit of glass between one ring and the next.
      if (k && i < 3) closer(m, 1, () => m.panel(l - 2, l - 1.1, 0.4, h - 0.4, 0.02, DARK))
    }
  })
  // Round windows, one after another along the front.
  for (let k = 0; k < 6; k += 1) {
    const a = rad(72.5 + k * 11.7), [x, z] = at(23.13, a)
    facing(m, [x, z], a + Math.PI / 2)
    m.disc(0, 5.6, 0.72, 0.02, k === 2 || k === 3 ? MILK : DARK, 0.5, 12)
    closer(m, 1, () => m.ring(0, 5.6, 0.72, 0.14, 0, 0.1, COPING))
  }
  // The two doors, in the shade of the first ring.
  for (const [from, to] of [[122, 114], [112.5, 104]] as const) {
    const door = m.at(at(23.2, rad(from)), at(23.2, rad(to)))
    m.panel(0, door, 0, 3, 0.02, DARK)
    if (from < 114) m.panel(0.3, door - 0.3, 0, 2.6, 0.04, LAMPLIT)
    m.box(-0.2, door + 0.2, 3, 3.3, 0, 0.5, CONCRETE)
  }
  // The drum is cut aslant: it goes up to the north, away from who comes in.
  const lid = (z: number): number => MIDDLE - ((z - DRUM[1]) * TILT) / 5.85
  tube(m, DRUM, 5.85, 0, (a) => MIDDLE - Math.sin(a) * TILT, 28, BRICK, GRAVEL, 0.35)
  closer(m, 1, () => { for (const a of [-32, -20, -8]) { facing(m, [DRUM[0] + Math.cos(rad(a)) * 5.85, DRUM[1] + Math.sin(rad(a)) * 5.85], rad(a) + Math.PI / 2); m.panel(-0.2, 0.2, MIDDLE - 1.9, MIDDLE - 0.5 - Math.sin(rad(a)), 0.05, DARK) } })
  // The cross on its roof, that lies as the roof does.
  m.at([0, 0], [1, 0])
  const [ux, uz] = [0.2917, -0.9565], on = (u: number, d: number): readonly [number, number, number] => { const z = DRUM[1] + u * uz + d * ux; return [DRUM[0] + u * ux - d * uz, lid(z) - 0.42, z] }
  for (const [u0, u1, d0, d1] of [[-3.3, 4.6, -0.32, 0.32], [0.4, 1.05, -3.7, 3.7]] as const) m.quad(on(u0, d1), on(u1, d1), on(u1, d0), on(u0, d0), MILK)
  bells(m)
  m.at([0, 0], [1, 0])
}

/** Four posts tied three times, and over them a lid that leans. */
function bells(m: Mason): void {
  const w = 1.3, t = 0.42, foot = 7, top = 18.4
  facing(m, [712.4, -1030.1], rad(61 + 90))
  m.flood = { colour: [0.8, 0.66, 0.46], from: [7.4], reach: 13 }
  // Thick enough to be there from afar too, or its floors would hang in the air.
  m.across = true
  for (const u of [-1, 1]) for (const d of [-1, 1]) m.block(u * (w - t / 2) - t / 2, u * (w - t / 2) + t / 2, foot, top, d * (w - t / 2) - t / 2, d * (w - t / 2) + t / 2, CONCRETE)
  for (const y of [10.6, 14, 17.4]) for (const s of [-1, 1]) {
    const e = s * (w - t / 2)
    m.block(-w, w, y - 0.4, y, e - t / 2, e + t / 2, CONCRETE)
    m.block(e - t / 2, e + t / 2, y - 0.4, y, -w, w, CONCRETE)
  }
  const [low, high] = [top - 0.1, top + 0.9], e = w + 0.15
  m.quad([-e, low, w], [e, high, w], [e, high, -w], [-e, low, -w], COPING)
  m.quad([-e, low - 0.35, -w], [e, high - 0.35, -w], [e, high - 0.35, w], [-e, low - 0.35, w], CONCRETE, 0.5, 0.5)
  m.quad([-e, low - 0.35, w], [e, high - 0.35, w], [e, high, w], [-e, low, w], COPING)
  m.quad([e, high - 0.35, -w], [-e, low - 0.35, -w], [-e, low, -w], [e, high, -w], COPING)
  m.quad([e, high - 0.35, w], [e, high - 0.35, -w], [e, high, -w], [e, high, w], COPING)
  m.quad([-e, low - 0.35, -w], [-e, low - 0.35, w], [-e, low, w], [-e, low, -w], COPING)
  m.across = false
  closer(m, 1, () => m.turned(0, 0, 9.3, [[0.42, 0], [0.34, 0.3], [0.2, 0.65], [0, 0.75]], BRONZE, 9))
}
