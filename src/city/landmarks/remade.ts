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
  // Parish churches of the neighbourhoods (`barrio.ts`): the Capuchinos and its porch, Cristo Rey, Santa María Madre with its tower, the four pieces of the Pasos de Santiago, San Francisco Javier and its house, the five of Fátima, the four of San Benito, San Basilio, Santiago el Mayor, the six of San Pío X, the five of La Purísima with its house, San Antonio Abad, the ten of the Capuchinas, and the two of the Ermita del Pilar
  [-180.9, -1004.3, 0], [-181.5, -981.4, 0], [701.5, -1039.1, 0], [689.5, -1032.1, 0], [49.6, -1237.9, 0], [56.4, -1248.1, 0], [-620.8, -495.5, 0], [-613.8, -488.4, 0], [-622.7, -507, 0], [-625, -486.5, 0],
  [-910.5, -631.3, 0], [-943.1, -622.7, 0], [931.1, -5.9, 0], [936.7, 7.5, 0], [943, 5.1, 0], [926.9, 9.7, 0], [916.8, -16.5, 0], [553.6, 686.9, 0], [564.9, 669.2, 0], [568.5, 675.2, 0], [554, 711.4, 0], [-1258.3, -1049.9, 0], [-1246, -1053.9, 0],
  [561.7, 1302.7, 0], [-586.7, 1345.9, 0], [-565.4, 1351.7, 0], [-569, 1336.4, 0], [-571.7, 1349.6, 0], [-597.9, 1356.7, 0], [-600.5, 1338.4, 0], [-1086.1, 1040.7, 0], [-1098, 1030.1, 0], [-1107, 1056.5, 0], [-1079.2, 1037.1, 0], [-1101.7, 1057.1, 0], [-918, -535, 0],
  [-1105.6, 424.5, 0], [-1098.8, 429.8, 0], [-1096.9, 425.2, 0], [-1092.3, 418.3, 0], [-1091, 393.9, 0], [-1108.9, 419.9, 0], [-1106.2, 400.4, 0], [-1097.7, 393.3, 0], [-1099.2, 398.3, 0], [-1093.9, 399.2, 0], [-630.3, -36.8, 0], [-639, -46.9, 0],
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
  // The bus station, with its shed to the west (`busStation.ts`)
  [-984.7, -113.4, 0], [-952.8, -111, 0], [-940.8, -194.9, 0], [-996.7, -184, 0], [-953.9, -189.7, 0], [-982.6, -184.1, 0], [-1029.9, -107.6, 0],
  // The old prison (`oldPrison.ts`), and the house of Díaz Cassou (`diazCassou.ts`)
  [-322, -894.7, 0], [-323.9, -928.6, 0], [-335.6, -910.5, 0], [-350.3, -921.1, 0], [-361.2, -885.6, 0], [-363.4, -907.1, 0], [-376.4, -913.7, 0], [-346.6, -860.2, 0], [-365.8, -919.7, 0], [-583.9, -270.7, 0], [-601.2, -278.4, 0],
  // The market of San Andrés (`sanAndresMarket.ts`), and Santa Florentina (`santaFlorentina.ts`)
  [-974.9, -220.1, 0], [-649.3, -257.4, 0], [-606.9, -248.5, 0], [-621.8, -266.9, 0], [-628, -266.6, 0],
  // The Hospital Morales Meseguer (`moralesMeseguer.ts`)
  [-53.8, -1197, 0], [-61.7, -1072.4, 0], [-84.8, -1247.6, 0], [-82.2, -1087.1, 0], [-93.4, -1139.2, 0], [-107.3, -1109.3, 0], [-109.1, -1064.4, 0], [-102.4, -1082, 0],
  [-122.7, -1128.1, 0], [-122.2, -1231.4, 0], [-166.4, -1209.7, 0], [-48.1, -1166.7, 0], [-51.7, -1197.4, 0], [-83.6, -1067.6, 0], [-128.3, -1195.4, 0], [-101.3, -1164, 0],
  [-113.6, -1102.7, 0], [-128.8, -1158.1, 0], [-141.8, -1217.1, 0], [-49.4, -1149.7, 0], [-58.4, -1198.1, 0], [-76.2, -1180.2, 0], [-92.3, -1176.3, 0], [-149.2, -1159.9, 0],
  [-59.6, -1172.5, 0], [-70.4, -1155.2, 0], [-85.7, -1165.9, 0], [-114.1, -1157.8, 0], [-142.6, -1149.6, 0], [-47.1, -1197, 0], [-60.1, -1157, 0], [-115, -1142.4, 0],
  [-111.8, -1096.6, 0], [-71.3, -1131.8, 0], [-96.7, -1111.8, 0], [-137.9, -1119.1, 0], [-82.8, -1103.5, 0], [-79.5, -1152.2, 0], [-96.6, -1127.3, 0], [-138.3, -1134.9, 0],
  [-90.4, -1182.5, 0], [-147.3, -1166.1, 0], [-118.2, -1172.1, 0],
  // The barracks of Artillery (`barracks.ts`)
  [-597.2, 670.2, 0], [-458.1, 600.1, 0], [-492, 688.2, 0], [-555.8, 688.9, 0], [-582.8, 713.4, 0], [-546.1, 628.6, 0], [-551.2, 622.5, 0], [-527, 615.6, 0], [-549.6, 635.9, 0], [-542, 625.2, 0], [-498.8, 582.3, 0], [-485, 624.5, 0],
  // The school of Jesús-María (`jesusMaria.ts`)
  [-66.4, -515.3, 0], [-69.2, -531.1, 0], [-92.2, -518.3, 0], [-49.4, -523.1, 0], [-51.4, -531.5, 0], [-70.0, -523.0, 0], [-66.3, -513.9, 0], [-69.5, -532.7, 0], [-111.9, -515.1, 0],
  [-50.7, -526.4, 0], [-77.0, -513.3, 0], [-79.2, -529.9, 0], [-53.7, -524.6, 0], [-81.5, -512.6, 0], [-83.6, -529.2, 0], [-103.4, -516.6, 0], [-87.2, -521.6, 0], [-97.3, -518.3, 0],
  // The Centrofama (`centrofama.ts`)
  [54.8, -680.9, 0], [35.7, -686.8, 0], [-7.6, -648.4, 0], [10.4, -659.0, 0], [7.8, -678.3, 0], [42.2, -611.2, 0], [3.5, -607.4, 0], [43.3, -645.5, 0], [35.8, -626.5, 0],
  // The Rincón de Pepe and its tower (`rincon.ts`)
  [198.6, 36.4, 0], [180.4, 36.9, 0], [149.6, 55.5, 0], [157.1, 58.2, 0], [154.8, 54.8, 0], [158.2, 53.2, 0],
  // The Chamber of Commerce (`chamber.ts`)
  [-166.2, -60.4, 0], [-179.1, -80.6, 0], [-202.9, -66.7, 0], [-182.1, -67.2, 0], [-190.4, -92.7, 0], [-189.6, -81.4, 0], [-204.1, -77.5, 0], [-212.9, -72.0, 0], [-170.9, -59.9, 0],
  [-209.0, -73.7, 0], [-185.1, -73.7, 0],
  // The Cine Rex (`rex.ts`)
  [146.6, -107.7, 0], [141.1, -97.5, 0], [164.9, -101.0, 0], [155.3, -97.5, 0],
  // The museum of Ramón Gaya (`gaya.ts`)
  [-372.6, -91.1, 0], [-372.8, -88.3, 0], [-364.2, -88.2, 0],
  // The Nueve Pisos (`nineFloors.ts`)
  [-549.4, -370.7, 0], [-552.3, -392.3, 0], [-549.1, -362.2, 0], [-544.4, -381.0, 0], [-557.1, -379.3, 0], [-565.1, -391.2, 0], [-555.9, -369.8, 0], [-543.3, -398.8, 0], [-563.1, -395.4, 0],
  [-539.3, -370.6, 0], [-559.7, -368.2, 0],
  // The hotel of the Siete Coronas (`sevenCrowns.ts`)
  [407.5, 233.8, 0], [385.6, 255.8, 0], [391.9, 252.5, 0], [390.2, 234.5, 0], [400.8, 251.2, 0], [387.9, 248.2, 0], [374.8, 246.0, 0], [358.2, 234.3, 0], [394.2, 243.7, 0],
  // The Confederación Hidrográfica del Segura (`waterBoard.ts`)
  [-589.0, -329.1, 0], [-578.1, -335.2, 0], [-589.8, -336.0, 0],
  // The post office by the Plaza Circular (`postOffice.ts`)
  [-290.7, -937.1, 0], [-300.9, -892.2, 0], [-316.6, -938.6, 0], [-310.3, -915.2, 0], [-297.7, -920.5, 0], [-306.2, -928.2, 0],
  // The hospital of La Vega (`laVega.ts`)
  [-420.7, -944.0, 0], [-458.0, -932.9, 0], [-473.3, -928.4, 0], [-421.8, -947.8, 0], [-459.2, -936.8, 0], [-473.2, -932.6, 0], [-426.4, -941.3, 0], [-436.0, -939.4, 0], [-429.2, -941.2, 0], [-446.9, -936.6, 0], [-464.8, -930.1, 0], [-424.0, -925.0, 0], [-437.1, -943.2, 0], [-445.2, -926.1, 0], [-448.6, -947.9, 0], [-422.6, -950.5, 0], [-459.6, -938.0, 0], [-468.7, -947.6, 0], [-473.6, -933.9, 0], [-418.5, -959.4, 0], [-429.8, -948.4, 0], [-416.5, -952.4, 0], [-443.8, -956.3, 0], [-471.2, -948.1, 0], [-431.1, -960.0, 0],
  // The diocesan seminary, and the hall that closes its yard (`diocesan.ts`)
  [658.0, -3.3, 0], [610.9, 59.6, 0], [619.7, 28.6, 0], [686.0, 49.0, 0],
  // The school of Alfonso X el Sabio (`alfonsoX.ts`)
  [241.5, -1198.5, 0], [214.9, -1240.0, 0], [197.3, -1242.2, 0], [211.5, -1191.7, 0],
  // The church of Verónicas (`veronicasChurch.ts`)
  [-499.8, 47.9, 0], [-489.4, 47.2, 0], [-486.2, 56.9, 0], [-506.5, 47.7, 0], [-504.2, 53.8, 0],
  // The old station of El Carmen, its wings and the canopy that went over all its platforms (`carmenStation.ts`)
  [15.4, 1092.9, 0], [-177.6, 1053.4, 0], [-185.6, 1075.7, 0], [-263.6, 1072.8, 0], [-240.3, 1068.1, 0], [-156.2, 1051.2, 0],
  // The library of Santiago el Mayor (`southLibrary.ts`)
  [290.4, 1358.6, 0],
  // The Archivo General and its yard (`generalArchive.ts`)
  [-873.7, -1466.8, 0], [-888.7, -1466.7, 0], [-853.3, -1460.6, 0], [-872.6, -1443.6, 0], [-864.5, -1446, 0], [-906.8, -1469.7, 0],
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
    // Only those are asked about, roof by roof: the list grows with every building made anew, and all of it against every roof was a quarter of a second.
    const here = REMADE.filter(([x, z]) => x >= west && x <= east && z >= north && z <= south)
    if (!here.length) continue
    const corner = (i: number, k: number): number => view.getInt16(tile[4]! + i * 8 + k * 2, true) / 10
    const roof = new Uint16Array(bin, tile[6]!, tile[7]!)
    for (let i = 0; i < roof.length; i += 3) {
      const a = roof[i]!, b = roof[i + 1]!, c = roof[i + 2]!, ax = corner(a, 0), az = corner(a, 1)
      for (const [x, z, floors] of here) {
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
