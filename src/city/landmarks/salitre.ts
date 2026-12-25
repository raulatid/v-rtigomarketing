/**
 * The pond of the Jardín del Salitre, with its island and its two footbridges, and the paved corner over
 * the car park, with the rings of brick one walks round. Water and island are off OpenStreetMap; paving,
 * rings, benches and parasols, off the aerial photograph. The height of kerbs, rings and rails is by eye.
 */
import { type Mason, paint, type Point, RAIL, sides } from './mason'
import { trail, UNLIT } from './publicKit'
import { closer, Frame, WORLD } from './santoDomingoKit'
import { sweep } from './squares'

const WATER = paint(0x18262e, 'glow'), KERB = paint(0xb9ae9c, 'plaster'), GRASS = paint(0x565a3e, 'plaster'), WALK = paint(0xb7a288, 'plaster'), PLANK = paint(0xa8917a, 'plaster')
const PAVING = paint(0xc6beaf, 'plaster'), RED = paint(0x9c6b5a, 'plaster'), RING = paint(0x7d4c3f, 'brick'), CLOTH = paint(0xe6e3dc, 'plaster')
const POND: readonly Point[] = [[-738.2, -651.5], [-749.4, -654.8], [-761.7, -655.7], [-766.5, -654.4], [-773.8, -650], [-780.2, -644.6], [-783, -639.3], [-783.5, -633.5], [-782.1, -627.4], [-782, -622.1], [-783.5, -618.3], [-783.3, -611.5], [-775.6, -595.8], [-774.8, -586.6], [-772.7, -584.3], [-768.1, -584.3], [-756.1, -587.9], [-744.4, -599.9], [-731.9, -601.8], [-721.9, -605.8], [-720.2, -612.4], [-720.8, -629.9], [-722.3, -631.2], [-726.7, -629.2]]
const ISLE: readonly Point[] = [[-758.7, -593.8], [-752.9, -598.8], [-747.7, -606.8], [-746.8, -612.4], [-747.4, -614.5], [-755.8, -625.6], [-757.4, -632.7], [-755.8, -638.1], [-755.4, -643.7], [-757.6, -646.8], [-763.5, -648.9], [-772, -645.9], [-778.5, -638.7], [-779.1, -635.8], [-777.9, -627.2], [-779.4, -616.4], [-776.4, -607.9], [-769.3, -594.2], [-766.8, -593], [-763.2, -592.5]]
const PLAZA: readonly Point[] = [[-726.8, -683.4], [-726.8, -671.8], [-738.4, -656], [-738.2, -651.7], [-727.3, -631], [-709.5, -641.8], [-702.7, -656.4], [-693.6, -657.3], [-690, -680.5], [-701.8, -693.6]]
const BAND: readonly Point[] = [[-698.2, -685.5], [-704.5, -677.3], [-709, -667.3], [-711.8, -658.2], [-713.2, -648.2], [-713.2, -640]], RINGS: Point = [-725.5, -649.5]

/** As level as it says it is: walked over, it keeps no more snow than the paths round it. */
const TRODDEN = 0.53

export function salitre(m: Mason): void {
  m.flood = UNLIT
  m.slab(POND, 0.14, WATER)
  m.slab(ISLE, 0.42, GRASS, TRODDEN)
  // Its kerb, seen from the water and from above.
  for (const [ring, out] of [[POND, -1], [ISLE, 1]] as const) {
    for (const [a, b] of sides(ring)) { const l = m.at(out > 0 ? a : b, out > 0 ? b : a); m.panel(0, l, 0.14, 0.45, 0, KERB); if (out < 0) closer(m, 1, () => m.back(0, l, 0, 0.45, -0.5, KERB)) }
    trail(m, [...ring, ring[0]!, ring[1]!], out > 0 ? -0.4 : 0, out > 0 ? 0 : 0.5, 0.45, KERB)
  }
  // The walk along the open side of the island, and that between the pond and the terrace of its bar.
  trail(m, ISLE.slice(1, 11), -2.7, -0.4, 0.5, WALK, TRODDEN)
  trail(m, POND.slice(16, 20), 0.5, 3.2, 0.12, WALK, TRODDEN)
  for (const [a, b, w] of [[[-775, -642.9], [-781.6, -649.2], 1], [[-757.4, -598], [-749.2, -590.5], 1.4]] as const) {
    const g = new Frame(a, b), l = g.length, up = l / 4, y = 1.1
    for (const [u0, u1, y0, y1] of [[0, up, 0.45, y], [up, l - up, y, y], [l - up, l, y, 0.45]] as const) {
      g.slope(m, [[u0, y0, w], [u1, y1, w], [u1, y1, -w], [u0, y0, -w]], PLANK)
      for (const s of [1, -1] as const) {
        const [p, q] = s > 0 ? [[u0, y0], [u1, y1]] as const : [[l - u1, y1], [l - u0, y0]] as const
        m.at(g.at(s > 0 ? 0 : l, w * s), g.at(s > 0 ? l : 0, w * s))
        m.quad([p[0], p[1] - 0.3, 0], [q[0], q[1] - 0.3, 0], [q[0], q[1], 0], [p[0], p[1], 0], PLANK)
        m.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1] + 1, 0], [p[0], p[1] + 1, 0], RAIL)
      }
    }
  }
  corner(m)
}

function corner(m: Mason): void {
  m.slab(PLAZA, 0.12, PAVING, TRODDEN)
  trail(m, BAND, -1.85, 1.85, 0.22, RED, 0.45)
  trail(m, [[-695.5, -676.4], [-701, -658]], -1.3, 1.3, 0.22, RED, 0.45)
  trail(m, [[-727, -682], [-703, -691.6]], -1.4, 1.4, 0.22, RED, 0.45)
  m.slab(Array.from({ length: 24 }, (_, k): Point => [RINGS[0] + 8.7 * Math.cos((k * Math.PI) / 12), RINGS[1] - 8.7 * Math.sin((k * Math.PI) / 12)]), 0.22, RED, 0.45)
  // Five rings, each with its gaps where the one before has none.
  ;[1.6, 3.1, 4.6, 6.2, 7.8].forEach((r, k) => {
    for (const s of [0, 1]) sweep(m, RINGS, k * 1.1 + s * Math.PI, k * 1.1 + s * Math.PI + 2.55, 5 + k, [[r + 0.2, 0.2], [r + 0.2, 0.7], [r - 0.2, 0.7], [r - 0.2, 0.2]], RING, false, 1, 0.5, 0.5)
  })
  // Benches across the band, and a parasol or two at the bar.
  closer(m, 1, () => { for (let i = 0; i + 1 < BAND.length; i += 1) for (const t of [0.2, 0.7]) { const a = BAND[i]!, b = BAND[i + 1]!, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; WORLD.block(m, x - 2.3, x + 2.3, z - 0.25, z + 0.25, 0.1, 0.62, RING); WORLD.slope(m, [[x - 2.3, 0.62, z + 0.25], [x + 2.3, 0.62, z + 0.25], [x + 2.3, 0.62, z - 0.25], [x - 2.3, 0.62, z - 0.25]], RING) } })
  m.at([0, 0], [1, 0])
  for (const [x, z] of [[-718.4, -602], [-721.2, -599.8]] as const) { m.turned(x, z, 2.3, [[1.9, 0], [0, 0.7]], CLOTH, 4); m.turned(x, z, 0, [[0.05, 0], [0.05, 2.6]], KERB, 5) }
}
