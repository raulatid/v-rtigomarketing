/**
 * Santa María Madre de la Iglesia: walls of thin brick with no windows, that go
 * down in steps from two round towers, the broad one cut aslant and the thin one
 * for the bells. Plan, the cadastre's; heights, by the width of the towers in a photograph;
 * the bands of the roof, from the aerial photograph.
 */
import { flat, outwards, tube } from './barrioKit'
import { type Mason, paint, type Point } from './mason'
import { closer, facing, limb } from './sculpt'

const BRICK = paint(0xae9280, 'brick'), COPING = paint(0x6b5a4e, 'plaster'), ZINC = paint(0x86857f, 'metal'), SEAM = paint(0x67675f, 'metal'), DARK = paint(0x16181c, 'glass'), CONCRETE = paint(0xb1aa9c, 'plaster'), BRONZE = paint(0x4a4334, 'metal')
const DRUM: Point = [56.4, -1248], BELLS: Point = [59.5, -1243.3]
/** Each band of the roof: its long side to the north, from west to east, what goes round to the other one, and how high it is. */
const BANDS: readonly (readonly [north: readonly [Point, Point], rest: readonly Point[], number])[] = [
  [[[43.4, -1247.2], [58.9, -1240.4]], [[58.9, -1236.1], [37.3, -1244.6]], 10.9],
  [[[37.3, -1244.6], [58.9, -1236.1]], [[58.7, -1232.4], [40.4, -1235.3]], 10],
  [[[40.4, -1235.3], [58.7, -1232.4]], [[58.4, -1228.4], [43.2, -1230.7], [41.2, -1233.4]], 9.1],
  [[[43.2, -1230.7], [58.4, -1228.4]], [[54.6, -1227.8], [52.2, -1227.2], [46.7, -1224.5], [45.2, -1224.3], [44.1, -1224.5], [43.1, -1225.1], [42.5, -1225.8], [42, -1226.9], [45.8, -1228.7]], 8.2],
]
/** The walls to the street, one before another like the leaves of a screen, from the bells to the corner. */
const SCREEN: readonly (readonly [Point, Point, number])[] = [[[59.1, -1244.5], [60.4, -1240.8], 11.9], [[59.4, -1240.5], [60, -1238.7], 10.9], [[59.1, -1238.4], [59.8, -1236.5], 9.8], [[58.9, -1236.2], [59.6, -1234.2], 9.3], [[58.6, -1233.8], [59.7, -1230.6], 8.8]]

export function mariaMadre(m: Mason): void {
  m.flood = { colour: [0.56, 0.47, 0.35], from: [0], reach: 7 }
  // What lies low between the first band and the drum.
  flat(m, [[43.4, -1247.2], [58.9, -1240.4], [59.1, -1244.5], [59.5, -1249.7], [57.9, -1253.3]], 0, 7.4, BRICK, SEAM, 0.3)
  BANDS.forEach(([[w, e], rest, h], i) => {
    flat(m, [w, e, ...rest], 0, h, BRICK, ZINC, 0.25)
    // The seams of the sheets run with the band, between whichever sides it has there.
    if (i < 3) closer(m, 1, () => {
      const l = m.at(w, e), u = (p: Point): number => ((p[0] - w[0]) * (e[0] - w[0]) + (p[1] - w[1]) * (e[1] - w[1])) / l, d = (p: Point): number => ((p[1] - w[1]) * (e[0] - w[0]) - (p[0] - w[0]) * (e[1] - w[1])) / l
      const right = rest[0]!, left = rest[1]!, far = Math.min(d(right), d(left))
      for (let k = 1.1; k < far - 0.5; k += 1.2) { const a = (u(left) * k) / d(left) + 0.6, b = l + ((u(right) - l) * k) / d(right) - 0.6; m.quad([a, h - 0.24, k + 0.09], [b, h - 0.24, k + 0.09], [b, h - 0.1, k], [a, h - 0.1, k], SEAM) }
    })
  })
  for (const [a, b, h] of SCREEN) {
    // From south to north, for whoever looks from the street.
    const l = m.at(b, a)
    m.block(0, l, 0, h - 0.2, -0.45, 0, BRICK)
    m.block(-0.06, l + 0.06, h - 0.2, h, -0.5, 0.06, COPING)
  }
  // The rounded corner by which it is entered.
  const corner = outwards([[59.7, -1230.6], [59.7, -1229.6], [59.2, -1228.8], [58.2, -1228.2], [57.4, -1229.4], [58.2, -1231]])
  flat(m, corner, 0, 8.4, BRICK, ZINC, 0.2)
  // Highest away from the bells: the heading runs clockwise from the east, and the north is at three quarters.
  tube(m, DRUM, 3.45, 0, (a) => 15.6 - Math.sin(a) * 1.45, 24, BRICK, DARK, 0.75)
  for (const [k, a] of [-34, -4, 24].entries()) {
    const t = (a * Math.PI) / 180, y = 14.1 - Math.sin(t) * 1.3
    facing(m, [DRUM[0] + Math.cos(t) * 3.46, DRUM[1] + Math.sin(t) * 3.46], t + Math.PI / 2)
    m.disc(0, y, 0.34, 0.03, k === 1 ? COPING : DARK, 0.5, 10)
  }
  tube(m, BELLS, 1.2, 0, (a) => 14.7 - Math.sin(a) * 0.35, 14, BRICK, COPING, 0.3)
  for (const a of [-50, 45, 150]) {
    const t = (a * Math.PI) / 180
    facing(m, [BELLS[0] + Math.cos(t) * 1.19, BELLS[1] + Math.sin(t) * 1.19], t + Math.PI / 2)
    m.panel(-0.24, 0.24, 11.5, 13.1, 0.05, DARK)
    closer(m, 1, () => { m.disc(0, 13.1, 0.24, 0.05, DARK, 0.5, 10); limb(m, [0, 11.9, 0.09], [0, 12.4, 0.09], 0.2, 0.08, BRONZE, 6) })
  }
  pergola(m)
  m.at([0, 0], [1, 0])
}

/** The beam that finishes the curve of the parish house, in the air on its posts. */
function pergola(m: Mason): void {
  const line: readonly Point[] = [[46.6, -1224.2], [50.3, -1226.3], [53.2, -1227.4], [56.6, -1228], [59.6, -1228.1]], y = 18.9
  m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
  line.slice(1).forEach((a, i) => {
    const l = m.at(a, line[i]!)
    m.block(-0.05, l + 0.05, y, y + 0.55, -0.45, 0, CONCRETE)
    m.block(0, 0.3, 17.2, y, -0.4, -0.1, CONCRETE)
  })
}
