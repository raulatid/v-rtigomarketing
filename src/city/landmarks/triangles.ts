// These two files and not the whole of three: this runs in the workers.
import { ShapeUtils } from 'three/src/extras/ShapeUtils.js'
import { Vector2 } from 'three/src/math/Vector2.js'

type Ring = readonly (readonly [number, number])[]
const corners = (ring: Ring): Vector2[] => ring.map(([x, y]) => new Vector2(x, y))

/** Any flat polygon, cut into triangles that name its corners: the outline's first and then those of each hole. */
export const triangles = (ring: Ring, holes: readonly Ring[] = []): [number, number, number][] =>
  ShapeUtils.triangulateShape(corners(ring), holes.map(corners)) as [number, number, number][]
