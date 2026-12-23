/** The square of Santo Domingo, all the year round: its ground and what its lamps leave on it. What stands on it is stone (`santoDomingoPlaza.ts`); its Christmas, `santoDomingoNavidad.ts`. */
import * as THREE from 'three'
import type { Extra, ExtraHost } from '../extra'
import { spill } from '../spill'
import { Trace, traceMaterial } from '../trace'
import { squareGround } from './santoDomingoGround'
import { GROUP, GROVE, KIOSKS, LANTERNS } from './santoDomingoPlan'

export function buildSantoDomingo({ data, shared, materials }: ExtraHost): Extra {
  const object = new THREE.Group(), lamps = new Trace()
  for (const [x, z, nx, nz, y] of LANTERNS) {
    lamps.dot([x + nx * 0.75, y + 0.2, z + nz * 0.75], [1.25, 0.76, 0.36], 1.5)
    spill(data.light, [x + nx * 1.6, z + nz * 1.6], 9, [0.62, 0.42, 0.21])
  }
  for (const { x, z, look } of KIOSKS) spill(data.light, [x + Math.cos(look) * 2.4, z + Math.sin(look) * 2.4], 8, [0.8, 0.55, 0.28])
  // The floodlights at the foot of the church, of the bronze and of the great fig.
  for (const [x, z] of [[-94.2, -316], [-97.6, -328.4], [-95, -298]] as const) spill(data.light, [x, z], 12, [0.66, 0.46, 0.25])
  spill(data.light, [GROUP[0], GROUP[1]], 7, [0.4, 0.32, 0.22])
  spill(data.light, [GROVE.x, GROVE.z], 19, [0.34, 0.3, 0.17])
  object.add(squareGround(shared), lamps.build(traceMaterial(materials.bulb.uniforms)))
  object.matrixAutoUpdate = false
  return { object }
}
