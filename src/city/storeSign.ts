/**
 * The three green signs of the department store, in longhand: light boxes bent by hand, with their body, standing off the
 * wall. The strokes are drawn here, one by one. The owner asked for the name; a line in `store.ts` takes them all away.
 */
import * as THREE from 'three'
import { DECK, EDGE, LONG, SOUTH } from './landmarks/storePlan'
import { part, tube, weld } from './shape'
import { front } from './storeParts'

/** x y, x y…: in heights of a small letter, over the line they are written on. */
const STROKES: readonly string[] = [
  // E and l
  '1.3 1.72 1 2.1 .5 2.04 .28 1.62 .62 1.2 .98 1.14 .52 1.06 .06 .66 .16 .14 .68 -.04 1.24 .3 1.66 1.1 1.88 1.98 1.7 2.26 1.52 1.86 1.5 .66 1.66 .06 1.98 .12 2.2 .42',
  // Corte
  '4.16 1.62 3.96 2.08 3.52 2.14 3.06 1.6 2.9 .86 3.14 .14 3.7 -.04 4.2 .24 4.62 .84 4.92 1 4.6 .86 4.5 .4 4.76 .02 5.12 .14 5.26 .62 5 1 5.3 .86 5.58 1.06 5.7 1.2 5.78 .96 6.06 .98 6.08 .6 6.06 .16 6.24 0 6.5 .3 6.8 1.2 6.9 1.84 6.8 1.1 6.78 .3 6.94 0 7.2 .14 7.46 .5 7.74 .84 7.64 1.04 7.38 .9 7.32 .4 7.58 0 7.94 .12 8.2 .44',
  '6.42 1.3 6.8 1.32 7.22 1.44',
  // Inglés
  '8.76 1.56 8.9 2.12 9.26 2.5 9.4 1.9 9.34 .5 9.22 -.56 8.96 -.98 8.78 -.66 9.08 -.12 9.56 .42 9.76 1.02 9.8 .5 9.8 .04 9.94 .7 10.2 1.02 10.4 .8 10.4 .2 10.56 .02 10.8 .34 11.24 1.02 10.98 1 10.82 .5 11.02 .08 11.28 .36 11.4 .98 11.38 .1 11.28 -.7 11.02 -1.02 10.84 -.7 11.2 -.14 11.68 .4 11.98 1.24 12.14 2.08 11.98 2.3 11.84 1.88 11.84 .6 12 .04 12.26 .16 12.52 .52 12.8 .84 12.7 1.04 12.44 .9 12.38 .4 12.64 0 13 .16 13.32 .8 13.44 1.12 13.46 .76 13.68 .36 13.46 -.02 13.12 .1',
  '12.72 1.46 12.86 1.7 13.04 1.96',
]
const WIDE = 14.1

/** Over the canopy, before the corner; and high on both of its long walls. */
export function storeSign(material: THREE.Material): THREE.InstancedMesh {
  const written = weld(STROKES.map((stroke) => {
    const n = stroke.split(' ').map(Number), points: [number, number, number][] = []
    // It leans, as a quick hand does.
    for (let i = 0; i < n.length; i += 2) points.push([n[i]! + n[i + 1]! * 0.16 - WIDE / 2, n[i + 1]!, 0])
    return front(part(tube(points, 0.155, Math.round(points.length * 2.1), 5), [0, 0, 0], { scale: [1, 1, 1.5] }))
  }))
  // The front is lit; the sides are the tin it is folded from, green in its own light.
  const normal = written.getAttribute('normal'), colour = written.getAttribute('aColor')
  for (let i = 0; i < normal.count; i += 1) { const lit = Math.max(0, Math.min(1, normal.getZ(i) * 1.6 + 0.35)); colour.setXYZW(i, 0.002 + 0.006 * lit, 0.05 + 0.24 * lit, 0.008 + 0.026 * lit, 0.35 + 0.42 * lit) }
  const mesh = new THREE.InstancedMesh(written, material, 3), up = new THREE.Vector3(0, 1, 0)
  const places = [[EDGE.south, EDGE.east, 7.5, DECK + 0.62, 0.1, 9.8], [LONG[0], LONG[1], 16, 14.8, 0.62, 12.6], [SOUTH[0], SOUTH[1], 108, 14.8, 0.62, 12.6]] as const
  places.forEach(([[ax, az], [bx, bz], u, y, d, long], i) => {
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, size = long / WIDE
    mesh.setMatrixAt(i, new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), up, new THREE.Vector3(-uz, 0, ux)).scale(new THREE.Vector3(size, size, size)).setPosition(ax + ux * u - uz * d, y, az + uz * u + ux * d))
  })
  mesh.computeBoundingSphere()
  return mesh
}
