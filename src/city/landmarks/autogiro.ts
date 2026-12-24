/**
 * The monument to Juan de la Cierva, who invented the autogiro: two tall slabs of pale stone, ribbed like the blades of a
 * rotor, a man of bronze who takes off between them, and to the avenue a long panel with his portrait. Places and heights,
 * from the aerial photograph and the shadow of the first slab in it; the other is as tall in the photographs, and where it
 * stands is less sure.
 */
import { type Mason, paint, type Point } from './mason'
import { closer, facing, limb, plinth, type Spot } from './sculpt'

const STONE = paint(0xcbbd9d, 'plaster'), RIB = paint(0xc2b290, 'plaster'), WHITE = paint(0xd0cabb, 'plaster'), BRONZE = paint(0x55675c, 'metal'), DARK = paint(0x26272a, 'metal')
const deg = (a: number): number => (a * Math.PI) / 180

export function autogiro(m: Mason): void {
  m.flood = { colour: [0.6, 0.52, 0.38], from: [0], reach: 9 }
  blade(m, [454.2, 307.4], deg(125), 10.6)
  blade(m, [462, 309], deg(205), 10.8)
  flying(m)
  // The panel leans on its low wall, and looks at the avenue.
  const spot: Point = [446, 301.8]
  m.flood = { colour: [0.5, 0.45, 0.36], from: [0], reach: 4 }
  plinth(m, spot, 0, [[2.1, 0.45, 0], [2.1, 0.45, 0.7], [0, 0, 0.7]], WHITE)
  m.block(-2.2, 2.2, 0.95, 2.65, -0.15, 0.15, WHITE)
  m.panel(-0.75, 2.1, 1.02, 2.58, 0.17, DARK)
  m.block(-0.6, 0.6, 0.7, 0.95, -0.1, 0.1, WHITE)
}

/** Flat behind, and hollow in front, in courses that come forward one over another. */
function blade(m: Mason, spot: Point, heading: number, h: number): void {
  facing(m, spot, heading)
  const half = (y: number): number => 1.32 - (0.18 * y) / h, deep = 0.95
  m.quad([half(0), 0, -deep], [-half(0), 0, -deep], [-half(h), h, -deep], [half(h), h, -deep], STONE)
  for (const s of [-1, 1]) {
    const a: Spot = [s * half(0), 0, -deep], b: Spot = [s * half(0), 0, 0.3], c: Spot = [s * half(h), h, 0.3], e: Spot = [s * half(h), h, -deep]
    if (s > 0) m.quad(b, a, e, c, STONE)
    else m.quad(a, b, c, e, STONE)
  }
  m.quad([-half(h), h, 0.3], [half(h), h, 0.3], [half(h), h, -deep], [-half(h), h, -deep], STONE)
  const n = 13, step = h / n
  for (let i = 0; i < n; i += 1) {
    const y = i * step, v = y + step, w = half(y), q = half(v)
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-w, 0] : [0, w], [c, e] = s < 0 ? [-q, 0] : [0, q], edge = 0.3, hollow = -0.12
      m.quad([a, y, s < 0 ? edge - 0.14 : hollow - 0.14], [b, y, s < 0 ? hollow - 0.14 : edge - 0.14], [e, v, s < 0 ? hollow : edge], [c, v, s < 0 ? edge : hollow], RIB, 0.5, [0.6, 0.6, 1, 1])
    }
  }
}

/** He rises on his toes, and leans on the air with arms that are already wings. */
function flying(m: Mason): void {
  facing(m, [458.2, 306], deg(160))
  m.flood = { colour: [0.6, 0.52, 0.38], from: [0], reach: 7 }
  limb(m, [0.1, 0, 0], [0.05, 1.5, 0], 0.13, 0.17, BRONZE)
  limb(m, [0.05, 1.45, 0], [0, 2.75, 0], 0.19, 0.27, BRONZE)
  limb(m, [0, 2.6, 0], [-0.35, 3.45, 0.1], 0.28, 0.3, BRONZE)
  limb(m, [-0.3, 3.3, 0.1], [-1.55, 3.95, 0.2], 0.34, 0.24, BRONZE)
  for (const s of [-1, 1]) {
    const wing = [[-0.9, 3.7, 0.15], [-1.9, 4, 0.15 + s * 0.3], [-2.1, 4.45, 0.15 + s * 0.75], [-0.7, 4, 0.15 + s * 0.55]] as const
    m.quad(wing[0], wing[1], wing[2], wing[3], BRONZE)
    closer(m, 1, () => limb(m, [0.1, 3.4, s * 0.12], [0.75, 3.35, s * 0.35], 0.13, 0.04, BRONZE, 5))
  }
}
