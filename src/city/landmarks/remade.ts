/**
 * The buildings of the packed city that are built by hand instead. The city's
 * worker keeps of each what is said here, so that nothing of the old one (its
 * walls, its roof, the balconies that `street.ts` hangs from them) comes through
 * the new. Told by a spot under its roof and not by its number, which changes
 * every time the city is packed.
 */
import type { CityIndex } from '../format'
import { CORNERS } from './officePlan'

/** x, z, and how many of its floors stay: 1 keeps the shops and their signs, 0 keeps nothing. */
export const REMADE: readonly (readonly [x: number, z: number, floors: 0 | 1])[] = [
  // Against the nave of Santo Domingo, over the lane of the arch (`santoDomingoHouses.ts`, like all of its square)
  [-142, -292, 1], [-122, -296, 1],
  // The block of flats between that lane and the Romea's square
  [-148, -270, 1], [-140, -265, 1], [-126, -272, 1], [-130, -255, 1], [-128, -259, 1], [-133, -263, 1],
  // The school beside the church
  [-110, -345, 0], [-114, -358, 0], [-118, -370, 0], [-125, -343, 0],
  // The house of the Pagán, at the start of Trapería, with what was raised in its yards
  [-75, -270, 1], [-58, -277, 1], [-64, -270, 1], [-68, -262, 1], [-68, -276, 1],
  // Red brick and white, next to Casa Cerdá
  [-62, -350, 1], [-60, -365, 1], [-69.5, -360, 1],
  // The row that closes the square to the south, from west to east
  [-56, -286, 1], [-48.5, -291, 1], [-41, -294.5, 1], [-36, -296, 1], [-31, -298, 1],
  // The old Hacienda and La Convalecencia, by the river (`flomesta.ts`)
  [30, 174, 0], [35, 150, 0], [47.6, 177.4, 0], [62, 175, 0], [110, 207, 0], [125, 212.5, 0],
  // The old station of Zaraíche: its two platforms, its head and the skylight on it (`zaraiche.ts`)
  [-308.5, -998.5, 0], [-255, -969, 0], [-264, -962, 0],
  // The Puente Viejo itself, that the cadastre counts as a building of one floor (`oldBridge.ts`)
  [-264, 184, 0],
  // The block between Martínez Tornel and the town hall, but for what its new roof covers (`tornel.ts`)
  [-242.5, 78.5, 0], [-259.1, 76.6, 0], [-233.3, 72.3, 0], [-234.2, 76.9, 0], [-237.4, 87.5, 0], [-205.2, 80.4, 0], [-228.1, 95.1, 0], [-237.2, 71.5, 0], [-229, 92.3, 0], [-210.6, 82.5, 0], [-228.6, 82.2, 0], [-203.5, 91.6, 0],
  // La Constancia, the flats around it and the two blocks by the bridge, across the river: the shops of those stay (`constancia.ts`)
  [-111.5, 286.5, 0], [-92.6, 262.8, 0], [-110, 269.2, 0], [-132.1, 289, 0], [-103.7, 271.1, 0], [-124.8, 279.4, 0], [-122.6, 273.1, 0], [-130.9, 260.5, 0], [-127.6, 266.7, 0], [-76.9, 275.4, 1], [-62.1, 282.7, 0], [-84.3, 293.4, 0],
  // The yellow house where it lands (`yellowHouse.ts`)
  [-240, 222, 0],
  // The Hispania, that the cadastre cuts in five by their floors (`hispania.ts`)
  [-328.5, -552.7, 0], [-342.3, -561.8, 0], [-338.3, -568, 0], [-347.9, -553.1, 0], [-331.9, -563.6, 0],
  // Santa Clara la Real, whole (`santaClara.ts`)
  [-185.3, -415, 0], [-140, -434, 0], [-154, -383.5, 0], [-154.5, -446, 0], [-170, -439, 0],
  // San Juan Bautista, that the cadastre counts as one low hall (`bautista.ts`)
  [257, 125, 0],
  // Round the Torres Fuertes: the shopping centre at their feet, and the car dealer's two halls across the street (`atalayas.ts`)
  [963.1, -834.2, 0], [904.3, -845.5, 0], [953.9, -787.9, 0], [904.6, -782.1, 0], [924.7, -723.1, 0], [969.4, -725.2, 0], [974.9, -734.2, 0],
  // Parish churches of the neighbourhoods (`barrio.ts`): the Capuchinos and its porch, Cristo Rey, Santa María Madre with its tower, and the four pieces of the Pasos de Santiago
  [-180.9, -1004.3, 0], [-181.5, -981.4, 0], [701.5, -1039.1, 0], [689.5, -1032.1, 0], [49.6, -1237.9, 0], [56.4, -1248.1, 0], [-620.8, -495.5, 0], [-613.8, -488.4, 0], [-622.7, -507, 0], [-625, -486.5, 0],
  // The old Palacio de Justicia (`courts.ts`)
  [493.9, 259.2, 0], [476.1, 253.8, 0], [510.1, 254, 0], [492.9, 252.2, 0], [504, 254, 0], [499.1, 267.9, 0],
  // The Biblioteca Regional (`library.ts`)
  [-823.2, -1539.2, 0],
  // The Palacio de los Deportes (`sportsPalace.ts`)
  [1309.7, -1077.4, 0], [1343.7, -1138.8, 0], [1337.5, -1049.4, 0], [1305.9, -1112.8, 0], [1362.4, -1101.4, 0],
  // The Pabellón Príncipe de Asturias (`asturias.ts`)
  [-763.7, -1456.2, 0],
  // The swimming hall by the artillery barracks, its pools counted apart (`inacua.ts`)
  [-646.5, 700.5, 0], [-651.1, 663.3, 0], [-663.6, 672.1, 0], [-678.3, 680.8, 0], [-668.6, 704, 0],
  // The Hospital Reina Sofía, that the cadastre cuts in ten by their floors (`reinaSofia.ts`)
  [698.4, 210.5, 0], [646.4, 219.3, 0], [628.2, 225.1, 0], [728.9, 172.1, 0], [705.9, 210.5, 0], [719.8, 174.7, 0], [713.9, 211.1, 0], [665.9, 214.7, 0], [736.4, 144.5, 0], [709.3, 191.3, 0],
]
/**
 * Fronts drawn by hand on buildings whose roofs and yards stay as they were packed:
 * each from its left end to its right one, as seen from the street. Whatever wall
 * lies along one is not built, nor anything hung from it.
 */
export type Front = readonly [ax: number, az: number, bx: number, bz: number]
/** San Fulgencio: to the river, by the bishop's palace and by Hacienda (`seminary.ts`). */
export const SEMINARY: readonly Front[] = [[-57.3, 147.5, 5.9, 170.4], [-54.8, 130.2, -57.3, 147.5], [5.9, 170.4, 10.2, 159.8]]
/** The chapel at the end of the old bridge and the house it is part of: to the river, to the road and to the west (`oldBridge.ts`). */
export const PERILS: readonly Front[] = [[-260.4, 213.1, -286, 218.4], [-258.3, 222.5, -260.4, 213.1], [-286, 218.4, -285.7, 223.7]]
/** Vértigo's office on the avenida de la Libertad and the houses at its sides, all three in one line (`libertad.ts`). */
export const LIBERTAD: Front = [...CORNERS[0], ...CORNERS[3]]
export const REFACED: readonly Front[] = [...SEMINARY, ...PERILS, LIBERTAD]
/** Whether a wall lies along one of them. */
export function refaced(x0: number, z0: number, x1: number, z1: number): boolean {
  return REFACED.some(([ax, az, bx, bz]) => {
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l
    const on = (x: number, z: number): boolean => { const u = (x - ax) * ux + (z - az) * uz; return Math.abs((x - ax) * uz - (z - az) * ux) < 0.4 && u > -0.4 && u < l + 0.4 }
    return on(x0, z0) && on(x1, z1)
  })
}

/** For whoever is left alone. */
export const WHOLE = 255

/** How many floors each building keeps, by its number in this packing. */
export function floorsKept(index: CityIndex, bin: ArrayBuffer): Uint8Array {
  const view = new DataView(bin), kept = new Uint8Array(index.sections.buildings[1]).fill(WHOLE)
  for (const tile of index.tiles) {
    // Of the packed squares, the few whose roofs reach one of those spots.
    let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity
    for (let i = 0, at = tile[4]!; i < tile[5]!; i += 1, at += 8) {
      const x = view.getInt16(at, true) / 10, z = view.getInt16(at + 2, true) / 10
      if (x < west) west = x
      if (x > east) east = x
      if (z < north) north = z
      if (z > south) south = z
    }
    if (!REMADE.some(([x, z]) => x >= west && x <= east && z >= north && z <= south)) continue
    const corner = (i: number, k: number): number => view.getInt16(tile[4]! + i * 8 + k * 2, true) / 10
    const roof = new Uint16Array(bin, tile[6]!, tile[7]!)
    for (let i = 0; i < roof.length; i += 3) {
      const a = roof[i]!, b = roof[i + 1]!, c = roof[i + 2]!, ax = corner(a, 0), az = corner(a, 1)
      for (const [x, z, floors] of REMADE) {
        if (Math.abs(x - ax) > 90 || Math.abs(z - az) > 90 || !covers(ax, az, corner(b, 0), corner(b, 1), corner(c, 0), corner(c, 1), x, z)) continue
        kept[view.getUint16(tile[4]! + a * 8 + 4, true)] = floors
      }
    }
  }
  return kept
}

function covers(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, x: number, z: number): boolean {
  const p = (bx - ax) * (z - az) - (bz - az) * (x - ax), q = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), r = (ax - cx) * (z - cz) - (az - cz) * (x - cx)
  return Math.abs(p + q + r) > 0.05 && ((p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0))
}
