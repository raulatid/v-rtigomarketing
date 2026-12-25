/** What covers the great flat roofs under the flight of the helicopter, off the aerial photograph: solar panels in rows, and the long skylights and the dark sheet of the shopping centre of Atalayas. */
import { heightOf } from '../format'
import { type Mason, paint, type Point } from './mason'
import { field, halfway } from './publicKit'
import { type Local, WORLD } from './santoDomingoKit'

/** Their first corner; which way the rows go; how long they are and how much room they take together; pieces to a row, rows; and the floors under them. */
type Panels = readonly [x: number, z: number, ux: number, uz: number, long: number, deep: number, across: number, rows: number, floors: number]
const FIELDS: readonly Panels[] = [
  // Santa María de Gracia.
  [400.4, -901, 0.924, -0.383, 30, 6.4, 8, 4, 4],
  // The hotel behind the Torres Fuertes, a sports hall and what is by it.
  [1038.2, -620.4, 0.72, -0.69, 8.2, 20, 1, 7, 9], [1163, -495.6, 0.996, -0.089, 12.4, 17.6, 4, 8, 2], [1176.6, -496.8, 0.996, -0.089, 12.4, 17.6, 4, 8, 2], [1190.2, -498, 0.996, -0.089, 12.4, 17.6, 4, 8, 2],
  [1153.4, -377, 1, 0.03, 13, 14.6, 1, 6, 1], [1024, -841.4, 0.998, 0.06, 12.4, 17.6, 2, 6, 1],
  // Beside the Circular: a school, and the offices to the north.
  [-196.6, -1036.6, 0.99, 0.1, 15, 11, 4, 6, 5], [-130.5, -1097, 0.966, -0.258, 26, 6, 7, 2, 8], [-117.5, -1061, 0.958, -0.287, 17, 11, 4, 6, 2], [-95, -1065.5, 0.93, -0.37, 24, 3.6, 7, 2, 2], [-109.4, -1132, 0.985, -0.17, 12, 17, 5, 9, 9],
]
/** The three groups of skylights: where each starts, how long, and how many. */
const SKYLIGHTS = [[1286.8, -845.5, 22, 5], [1327.6, -872, 26, 5], [1378.8, -889.5, 26, 5]] as const
const ALONG: Point = [0.894, -0.449], SHEET = paint(0x3b3d41, 'plaster'), GLAZED = paint(0x9ba3a8, 'plaster')
const CENTRE = heightOf(1) + 0.05

export function arrays(m: Mason): void {
  m.slab([[1222, -819.8], [1276.8, -847.5], [1296.6, -807.8], [1290.8, -804.8], [1303.4, -778], [1297.8, -774.8], [1245, -748.7], [1235.6, -773.4], [1228.6, -788.8], [1231.9, -800.4]], CENTRE, SHEET, 0.55)
  halfway(m, () => {
    for (const [x, z, ux, uz, long, deep, across, rows, floors] of FIELDS) field(m, [x, z], [ux, uz], long, deep, across, rows, heightOf(floors))
    const [ux, uz] = ALONG, spot = (x: number, z: number, u: number, v: number, y: number): Local => [x + ux * u - uz * v, y, z + uz * u + ux * v]
    for (const [x, z, long, n] of SKYLIGHTS) for (let k = 0; k < n; k += 1) {
      const from = k === 0 || k === n - 1 ? 5 : 0, v = k * 4.1, y = CENTRE + 0.1
      for (const [a, b, up, down] of [[0, 1.5, 0, 1.3], [1.5, 3, 1.3, 0]] as const) WORLD.slope(m, [spot(x, z, from, v + b, y + down), spot(x, z, long, v + b, y + down), spot(x, z, long, v + a, y + up), spot(x, z, from, v + a, y + up)], GLAZED)
    }
    // The panels of its other half go round the skylights and what airs it, in blocks of five or six rows.
    for (let i = 0; i < 13; i += 1) for (let j = 0; j < 6; j += 1) {
      const u = i * 10.4, v = j * 11 + (i % 2) * 2.5, [x, , z] = spot(1307, -806, u, v, 0)
      if (m.random() < 0.88 && x < 1432 && z < -762 - Math.max(0, x - 1384) * 0.5) field(m, [x, z], ALONG, 7.6, 7.6, 1, 4, CENTRE)
    }
  })
}
