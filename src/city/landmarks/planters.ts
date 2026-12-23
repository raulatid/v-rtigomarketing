/**
 * The planters of the avenue before the department store: a kerb of pale stone to sit on, a clipped hedge inside it
 * and low green round the orange trees, that the data plants. Outlines, the ones of the map; what grows, by eye.
 */
import { clump } from './glorieta'
import { type Flood, type Mason, paint, type Point } from './mason'
import { hedge } from './plano'
import { inset, within } from './roofs'
import { closer } from './santoDomingoKit'

/** Clockwise on a map with the north on top. */
const BEDS: readonly (readonly Point[])[] = [
  [[-502.8, -667.6], [-503.6, -667.5], [-507.3, -670.3], [-508, -671.7], [-508, -672.3], [-507.1, -673], [-506.4, -672.9], [-502.2, -669.7], [-502, -669], [-497.9, -665.6], [-497.4, -665.6], [-496.4, -664.4], [-496.4, -663.5], [-497.6, -662.8], [-498.7, -663.3], [-499.4, -664.8]],
  [[-421.1, -589.6], [-420, -589.8], [-412.2, -583.3], [-412.1, -582.4], [-412.7, -581.7], [-415.7, -582], [-421.3, -586.4], [-421.7, -587.6], [-421.6, -588.9]],
  [[-390.6, -558.2], [-394.7, -561.5], [-395, -562.1], [-394, -562.8], [-392.4, -562.5], [-387.1, -558.2], [-383.7, -551.4], [-383.6, -550.4], [-384.3, -549.7], [-384.9, -549.7], [-387.5, -551.7]],
  [[-459.8, -630.2], [-459.6, -630.8], [-458.9, -631.2], [-454.3, -630.7], [-443, -621.6], [-441.7, -617.5], [-441.7, -616.8], [-442.5, -616.2], [-443.2, -616.3], [-444.3, -617.1], [-445.8, -620.6], [-449.5, -623.6], [-453.3, -624.6], [-459.6, -629.5]],
  [[-495.8, -644.6], [-494.8, -644.7], [-486.2, -637.8], [-482, -637.1], [-479.8, -636.3], [-478.1, -635], [-477.9, -634.4], [-478.4, -633.3], [-479.2, -633], [-487.8, -634.5], [-495.5, -640.4], [-496.4, -642], [-496.6, -643.4], [-496.4, -644.1]],
  [[-435, -590.9], [-435.5, -590.7], [-442.3, -592.4], [-454.8, -602.6], [-454.9, -604.1], [-453.1, -604.6], [-450.7, -604.1], [-435.1, -591.4]],
  [[-434.6, -609.4], [-434.8, -609.8], [-434.6, -610.5], [-434, -610.7], [-431.2, -610.6], [-429.7, -610], [-419.7, -602.1], [-418.9, -602.5], [-406, -592.1], [-405.7, -591.6], [-405.7, -590.8], [-406.4, -590.3], [-407.2, -590.4], [-409.7, -592], [-410, -593.3], [-413.1, -595.8], [-414.7, -596], [-417.5, -598.1], [-422, -599.1], [-422.8, -599.5]],
  [[-527, -676.5], [-527.1, -677.1], [-526.8, -677.6], [-526.1, -677.6], [-524.6, -676.7], [-504.5, -660], [-503.2, -657], [-503.2, -655.7], [-504.4, -655.1], [-505.3, -655.2], [-506.7, -658.7], [-518.3, -667.9], [-523.3, -668], [-523.9, -668.2], [-525, -669.4], [-527.3, -675.8]],
]
const STONE = paint(0xcfc8ba, 'plaster'), GREEN = [0x3f5a22, 0x476327, 0x36501d].map((hex) => paint(hex, 'leaf')), LOW = [0x5f7434, 0x7f8c4a, 0x4a6428].map((hex) => paint(hex, 'leaf'))
const LAMPS: Flood = { colour: [0.2, 0.16, 0.1], from: [0], reach: 6 }
/** The kerb: how wide and how high; and what grows low, almost level with it. */
const WIDE = 0.34, HIGH = 0.38, FULL = 0.35

export function planters(m: Mason): void {
  m.flood = LAMPS
  for (const bed of BEDS) {
    const edge = inset(bed, WIDE)
    m.at([0, 0], [1, 0])
    bed.forEach((a, i) => {
      const j = (i + 1) % bed.length, b = bed[j]!, c = edge[i]!, d = edge[j]!
      m.quad([b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], HIGH, a[1]], [b[0], HIGH, b[1]], STONE)
      m.quad([b[0], HIGH, b[1]], [a[0], HIGH, a[1]], [c[0], HIGH, c[1]], [d[0], HIGH, d[1]], STONE)
    })
    // From above the beds are green to the middle, and leaning enough for the snow not to lie on them from afar: white, they pass for more pavement.
    m.slab(edge, FULL, LOW[2]!, 0.5)
    closer(m, 1, () => {
      hedge(m, bed, WIDE + 0.02, 0.62, 0.62, GREEN)
      const [x0, z0] = bed[0]!, middle = inset(bed, 1.3)
      middle.forEach(([x, z], i) => { if (i % 2 && within(bed, x, z) && Math.hypot(x - x0, z - z0) > 1) clump(m, x, z, 0.36 + 0.12 * m.random(), 0.36, LOW[i % 3]!, FULL - 0.1) })
    })
  }
}
