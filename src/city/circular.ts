/**
 * The Plaza Circular. At Christmas, the great tree as it stands there: strings
 * of lamps hung from a golden mast down to the rim of the fountain, a star of
 * twenty points, the ring of light round it, the market and the corral of
 * projectors that point at the sky. The rest of the year, its fountain. Always,
 * its garden, the masts of the tram and the red letters (`circularGarden.ts`).
 */
import * as THREE from 'three'
import { buildCorral } from './circularBeams'
import { bushes } from './circularGarden'
import { hedges } from './circularHedge'
import { CENTRE, HOOP, plazaLamps, plazaWater } from './circularLamps'
import { fountainSolids, market, treeSolids } from './circularSolids'
import type { Extra, ExtraHost } from './extra'
import { spill } from './spill'

export function buildCircular(host: ExtraHost): Extra {
  const { data, festive, still, materials, shared, small } = host
  const object = new THREE.Group()
  // Its own clock, that stands still for whoever asked for no motion.
  const clock = { value: 6 }
  const stalls = festive ? market(data) : []
  const solids = new THREE.InstancedMesh(festive ? treeSolids(stalls) : fountainSolids(), materials.prop, 1)
  solids.setMatrixAt(0, new THREE.Matrix4().makeTranslation(CENTRE.x, 0, CENTRE.z))
  const garden = hedges(shared, bushes(), [CENTRE.x, CENTRE.z], 66), far = (solids.geometry.userData as { far?: number }).far ?? 0
  object.add(solids, garden)
  if (festive) {
    const corral = buildCorral(shared, clock)
    object.add(plazaLamps(shared, clock, corral.feet, stalls, small), corral.mesh)
    // The tree lights its square: the ground, the crowns and the fronts read the same map as under the street lamps.
    spill(data.light, [CENTRE.x, CENTRE.z], 62, [0.42, 0.36, 0.44])
    spill(data.light, [CENTRE.x, CENTRE.z], HOOP.radius + 9, [0.95, 1.0, 1.15])
    for (const [x, z, a] of stalls) spill(data.light, [CENTRE.x + x - Math.sin(a) * 2.4, CENTRE.z + z - Math.cos(a) * 2.4], 7, [0.5, 0.33, 0.16])
  } else {
    object.add(plazaWater(shared, clock))
    spill(data.light, [CENTRE.x, CENTRE.z], 24, [0.5, 0.52, 0.5])
  }
  for (const child of object.children) child.matrixAutoUpdate = false
  return { object, update: (_seconds, elapsed, eye) => {
    if (!still) clock.value += elapsed
    const near = Math.hypot(eye.x - CENTRE.x, eye.z - CENTRE.z) < 520
    garden.visible = near
    solids.geometry.setDrawRange(0, near ? Infinity : far)
  } }
}
