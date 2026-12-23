/**
 * The buildings of the packed city that are built by hand instead. The city's
 * worker keeps of each what is said here, so that nothing of the old one (its
 * walls, its roof, the balconies that `street.ts` hangs from them) comes through
 * the new. Told by a spot under its roof and not by its number, which changes
 * every time the city is packed.
 */
import type { CityIndex } from '../format'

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
  // Santa Clara la Real, whole (`santaClara.ts`)
  [-185.3, -415, 0], [-140, -434, 0], [-154, -383.5, 0], [-154.5, -446, 0], [-170, -439, 0],
]
/**
 * Fronts drawn by hand on buildings whose roofs and yards stay as they were packed:
 * each from its left end to its right one, as seen from the street. Whatever wall
 * lies along one is not built, nor anything hung from it.
 */
export const REFACED: readonly (readonly [ax: number, az: number, bx: number, bz: number])[] = [
  // San Fulgencio: to the river, by the bishop's palace and by Hacienda (`seminary.ts`)
  [-57.3, 147.5, 5.9, 170.4], [-54.8, 130.2, -57.3, 147.5], [5.9, 170.4, 10.2, 159.8],
]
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
