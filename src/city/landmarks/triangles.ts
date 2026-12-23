// These two files and not the whole of three: this runs in the workers.
import { ShapeUtils } from 'three/src/extras/ShapeUtils.js'
import { Vector2 } from 'three/src/math/Vector2.js'

/** Any flat polygon, cut into triangles that name its corners. */
export const triangles = (ring: readonly (readonly [number, number])[]): [number, number, number][] =>
  ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), []) as [number, number, number][]
