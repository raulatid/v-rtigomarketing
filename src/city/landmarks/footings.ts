/** Where the landmarks stand, apart from how they are carved: the city's own worker needs this and none of the rest. */
import { type CityIndex, MAP_SIZE } from '../format'
import { raster } from '../raster'
import { DYKE_LINE, DYKE_NORTH, DYKE_SOUTH } from '../grounds'
import { ZARAICHE } from './dials'
import type { Point } from './mason'
import { SQUARE_SOLIDS } from './santoDomingoPlan'
import { triangles } from './triangles'
import { CUTTINGS, outline, WELLS } from './underpassPlan'
import { WORKS_FEET, WORKS_WALLS } from './worksPlan'

/** The fence of the bullring: its end by the avenue, its corner and its end by the lane (`bullring.ts`). */
export const FORECOURT: readonly [Point, Point, Point] = [[485.2, -73], [502.3, -42], [536.8, -52.4]]

/** What stands on ground of its own that no plan of the cadastre tells: the raised square over the car park (`europa.ts`), the museum of water (`agua.ts`) and the dig of San Esteban (`digs.ts`). */
const SITES: readonly (readonly Point[])[] = [
  [[126.4, -186.6], [169.2, -202.2], [158.6, -231.5], [152.4, -232.4], [115.5, -219], [116.7, -213]],
  [[-453, 446], [-425, 472], [-386.9, 431], [-414.9, 405]],
  [[-524.5, -491.5], [-431, -513.5], [-412.5, -495], [-383, -486], [-384, -404], [-413, -402.5], [-417, -418], [-448.5, -417], [-452.5, -449.5], [-462, -447], [-462.5, -441.2], [-503.5, -433.2], [-516.5, -436.5]],
]
/** Where the motorway goes over a street (OpenStreetMap): on the ground here, but nobody parks or walks across it. */
const OVERPASSES: readonly (readonly Point[])[] = [
  [[-1009, 225], [-964, 293], [-906, 375], [-886, 362], [-943, 280], [-988, 212]],
  [[-880, 367], [-871, 364], [-877, 345], [-876, 306], [-869, 280], [-878, 277], [-888, 315], [-888, 337]],
  [[-790, 552], [-749, 641], [-725, 632], [-768, 541]],
  [[-702, 1228], [-675, 1147], [-658, 1039], [-657, 904], [-684, 905], [-685, 1040], [-701, 1142], [-726, 1218]],
  [[-1524, -642], [-1471, -679], [-1479, -690], [-1531, -653]],
]
/** The feet of all of them, on the map of what cannot be ridden or walked through. */
export function standLandmarks(index: CityIndex, mask: Uint8Array): void {
  // The Banco de España's plan counts the vault under the pavement: there one walks.
  for (const [name, plans] of Object.entries(index.plans)) for (const plan of plans) stand(name === 'banco' ? plan.map(([x, z]): Point => [Math.max(x, -300.3), z]) : plan, mask)
  for (const basin of index.fountains) stand(basin, mask)
  // The fountain of Las Flores and the column of the Inmaculada.
  for (const [x, z, r] of [[-405.5, -27.6, 3.4], [-372.2, -64, 2.6]] as const) stand(Array.from({ length: 10 }, (_, i): Point => [x + Math.cos(i * 0.6283) * r, z + Math.sin(i * 0.6283) * r]), mask)
  // The orange trees before the porch of the Romea.
  stand([[-197.3, -293.2], [-184.6, -292.9], [-184.6, -291.7], [-197.3, -292]], mask)
  // Of Santa Clara, the wing over the lane, that the cadastre does not draw, and the yard before the church.
  stand([[-202.3, -383], [-187.4, -382.6], [-188.4, -445], [-203.9, -444.6]], mask)
  stand([[-149, -379.3], [-134.2, -383], [-133.7, -391.2], [-135.5, -397], [-149.6, -392]], mask)
  stand([ZARAICHE.west, ZARAICHE.east, ZARAICHE.back, ZARAICHE.home], mask)
  // What the fence of the bullring closes, as far as its wall.
  stand([...FORECOURT, [527, -70], [495, -76]], mask)
  for (const ring of OVERPASSES) stand(ring, mask)
  for (const ring of SITES) stand(ring, mask)
  // San León Magno and its tower (`leonMagno.ts`).
  stand([[-390.8, -654.5], [-372.6, -641.7], [-366.3, -648.8], [-360.9, -656.5], [-362.1, -663.3], [-377.2, -673.9]], mask)
  // The porch of the Palacio de los Deportes and its two stairs, to the north (`sportsPalace.ts`): its other side is off the map.
  stand([[1377.4, -1152.5], [1314.3, -1120.9], [1311.6, -1126.2], [1374.7, -1157.9]], mask)
  stand([[1355.3, -1148.1], [1348.9, -1144.9], [1343.4, -1156], [1349.8, -1159.2]], mask)
  stand([[1337.5, -1139.2], [1331, -1136], [1325.5, -1147], [1331.9, -1150.3]], mask)
  // The stairs behind the Pabellón Príncipe de Asturias, its ramp, and its terrace and courts to the park (`asturias.ts`).
  stand([[-805.3, -1464.2], [-765.9, -1497.9], [-773.7, -1507.0], [-813.1, -1473.3]], mask)
  stand([[-773.0, -1503.0], [-769.0, -1506.5], [-776.5, -1515.2], [-780.5, -1511.8]], mask)
  stand([[-755.9, -1400.2], [-711.8, -1437.9], [-720.8, -1448.4], [-764.8, -1410.7]], mask)
  stand([[-758.7, -1497.3], [-755.6, -1499.9], [-758.6, -1503.4], [-761.6, -1500.8]], mask)
  // The cuttings and the holes of the underpass of Atalayas: one drives down there, and nobody else falls in.
  for (const ring of [...CUTTINGS.map((line) => outline(line, 0.4)), ...WELLS]) stand(ring, mask)
  // The chimneys, the fountains and the pedestals.
  for (const [x, z, r] of WORKS_FEET) stand(Array.from({ length: 10 }, (_, i): Point => [x + Math.cos(i * 0.6283) * r, z + Math.sin(i * 0.6283) * r]), mask)
  for (const ring of WORKS_WALLS) stand(ring, mask)
  // The planters, the stands and the fence of Santo Domingo.
  for (const ring of SQUARE_SOLIDS) stand(ring, mask)
  // The Malecón is a wall as wide as a street.
  DYKE_LINE.forEach((b, i) => {
    const a = DYKE_LINE[i - 1]
    if (!a) return
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l
    stand([[a, DYKE_NORTH], [b, DYKE_NORTH], [b, DYKE_SOUTH], [a, DYKE_SOUTH]].map(([p, d]) => [(p as Point)[0] + nx * (d as number), (p as Point)[1] + nz * (d as number)]), mask)
  })
  stand([[-466, 179.5], [-452, 174], [-444, 173.4], [-439.5, 176.5], [-440.5, 183.5], [-447.5, 187], [-461, 192]], mask)
}

function stand(ring: readonly Point[], mask: Uint8Array): void {
  const flat = new Float32Array(ring.length * 3)
  ring.forEach(([x, z], i) => flat.set([x, 0, z], i * 3))
  for (const [a, b, c] of triangles(ring)) raster(mask, MAP_SIZE, flat, a * 3, b * 3, c * 3, 1)
}
