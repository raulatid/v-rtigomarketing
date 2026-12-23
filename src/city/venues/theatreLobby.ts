/** What is between the doors and the stalls: marble, cream walls, a lantern, and the crimson curtains of the way in. */
import * as THREE from 'three'
import { BACK } from './theatreHall'
import { Carver, finish, type Lamp, type Spot } from './theatreSolids'
import { DOORS } from './theatreDoors'

const CREAM = finish(0xdac6a6, { rough: 0.5 }), GOLD = finish(0xc9993f, { rough: 0.32, metal: 0.9 }), MARBLE = finish(0xffffff, { rough: 0.16, pattern: 'marble' }), CARPET = finish(0x7a0d15, { rough: 0.98, sheen: 0.3, pattern: 'carpet' })
const DADO = finish(0x7c2a2c, { rough: 0.6 }), FRIEZE = finish(0xcdb98f, { rough: 0.5, pattern: 'scroll' }), GLOBE = finish(0xffe2b0, { rough: 0.3, glow: 1 }), CLOTH = finish(0xb01c2a, { rough: 0.95, sheen: 0.8, pattern: 'drape' }), SILK = finish(0x8e1a24, { rough: 0.7, sheen: 0.35, pattern: 'cloth' })
// Its floor is a step over the square, or the paving of the city would show through it.
const WIDE = 3.5, HIGH = 4.6, NEAR = DOORS - 0.08, FAR = BACK + 0.12, GROUND = 0.06
/** Half the way in, and its height. */
const GAP = 1.05, LOW = 2.68

export interface Lobby { solid: THREE.BufferGeometry; curtains: readonly [THREE.BufferGeometry, THREE.BufferGeometry] }

export function buildLobby(): Lobby {
  const c = new Carver(), middle = (NEAR + FAR) / 2, lamps: Lamp[] = [{ at: [0, 3.55, middle], power: 5.5, tier: -1 }, { at: [0, 3.2, NEAR - 1.2], power: 1.6, tier: -1 }]
  for (const z of [NEAR - 2.1, FAR + 2.1]) for (const s of [-1, 1]) lamps.push({ at: [s * (WIDE - 0.3), 2.35, z], power: 0.5, tier: -1 })
  c.lamps = lamps
  c.sheet([-WIDE, GROUND, NEAR + 0.1], [WIDE, GROUND, NEAR + 0.1], [WIDE, GROUND, BACK], [-WIDE, GROUND, BACK], MARBLE, 14, 14, WIDE * 2, NEAR - FAR)
  c.sheet([-0.78, GROUND + 0.012, NEAR], [0.78, GROUND + 0.012, NEAR], [0.78, GROUND + 0.012, BACK], [-0.78, GROUND + 0.012, BACK], CARPET, 2, 14, 1.56, NEAR - FAR)
  c.sheet([-WIDE, HIGH, FAR], [WIDE, HIGH, FAR], [WIDE, HIGH, NEAR + 0.1], [-WIDE, HIGH, NEAR + 0.1], CREAM, 10, 10)
  /** A wall from the floor up, or from the top of a door: dado, field, frieze and cornice. */
  const wall = (a: readonly [number, number], b: readonly [number, number], n: number, from = 0): void => {
    const out = [-(b[1] - a[1]), b[0] - a[0]] as const, l = Math.hypot(...out), at = (p: readonly [number, number], y: number, k: number): Spot => [p[0] + (out[0] / l) * k, y, p[1] + (out[1] / l) * k]
    for (const [base, y1, k0, k1, f] of [[0, 0.9, 0.03, 0.03, DADO], [0.9, 0.98, 0.07, 0.05, GOLD], [0.98, 3.7, 0, 0, CREAM], [3.7, 3.76, 0.05, 0.05, GOLD], [3.76, 4.1, 0.02, 0.02, FRIEZE], [4.1, 4.2, 0.06, 0.12, GOLD], [4.2, HIGH, 0.12, 0.4, CREAM]] as const) {
      const y0 = Math.max(base, from)
      if (y0 < y1) c.sheet(at(a, y0, k0), at(b, y0, k0), at(b, y1, k1), at(a, y1, k1), f, n, y1 - y0 > 1 ? 6 : 1, f === FRIEZE ? l / 4 : l, f === FRIEZE ? 1 : y1 - y0)
    }
  }
  wall([-WIDE, NEAR + 0.1], [-WIDE, FAR], 12)
  wall([WIDE, FAR], [WIDE, NEAR + 0.1], 12)
  wall([-WIDE, FAR], [-GAP - 0.16, FAR], 5)
  wall([GAP + 0.16, FAR], [WIDE, FAR], 5)
  wall([-GAP - 0.16, FAR], [GAP + 0.16, FAR], 5, LOW)
  for (const s of [-1, 1]) {
    // Pilasters, and a tall panel of silk between them.
    for (const z of [NEAR - 0.7, NEAR - 2.75, FAR + 2.75, FAR + 0.7]) { const x = s * WIDE; c.box(Math.min(x, x - s * 0.12), Math.max(x, x - s * 0.12), 0.98, 3.7, z - 0.2, z + 0.2, CREAM); c.box(Math.min(x, x - s * 0.18), Math.max(x, x - s * 0.18), 3.42, 3.7, z - 0.25, z + 0.25, GOLD) }
    const x = s * (WIDE - 0.03), z0 = s < 0 ? middle + 0.9 : middle - 0.9, z1 = s < 0 ? middle - 0.9 : middle + 0.9
    c.sheet([x, 1.15, z0], [x, 1.15, z1], [x, 3.3, z1], [x, 3.3, z0], SILK, 6, 6, 1.8, 2.15)
    for (const [a, b, y0, y1] of [[-0.98, 0.98, 1.07, 1.15], [-0.98, 0.98, 3.3, 3.42], [-0.98, -0.9, 1.15, 3.3], [0.9, 0.98, 1.15, 3.3]] as const) c.box(Math.min(x, x - s * 0.05), Math.max(x, x - s * 0.05), y0, y1, middle + a, middle + b, GOLD)
    c.box(s * (GAP + 0.09) - 0.11, s * (GAP + 0.09) + 0.11, 0, LOW + 0.2, FAR - 0.02, FAR + 0.12, GOLD)
    for (const z of [NEAR - 2.1, FAR + 2.1]) for (const [y, r] of [[2.35, 0.1]] as const) { c.add(new THREE.SphereGeometry(r, 12, 8), new THREE.Matrix4().makeTranslation(s * (WIDE - 0.3), y, z), GLOBE); c.box(Math.min(s * WIDE, s * (WIDE - 0.3)), Math.max(s * WIDE, s * (WIDE - 0.3)), 2.2, 2.24, z - 0.02, z + 0.02, GOLD) }
  }
  c.box(-GAP - 0.2, GAP + 0.2, LOW, LOW + 0.2, FAR - 0.02, FAR + 0.14, GOLD)
  // A crown of globes under the ceiling.
  c.turned(0, 3.2, middle, [[0, 0], [0.12, 0.08], [0.05, 0.24], [0.03, 0.4], [0.03, HIGH - 3.2]], GOLD, 10)
  c.add(new THREE.TorusGeometry(0.62, 0.03, 6, 32), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 3.45, middle), GOLD)
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; c.add(new THREE.SphereGeometry(0.095, 10, 7), new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.62, 3.58, middle + Math.sin(a) * 0.62), GLOBE) }
  const solid = new THREE.BufferGeometry()
  c.fill(solid)
  // Its curtains, each from its own jamb: drawn back they are the same cloth in a third of the width.
  const curtains = ([-1, 1] as const).map((s) => {
    const cloth = new Carver(), geometry = new THREE.BufferGeometry()
    cloth.lamps = lamps
    const from = cloth.corners, n = 24
    for (const y of [0.02, 1.35, LOW]) for (let i = 0; i <= n; i += 1) { const x = (i / n) * (GAP + 0.03), a = x * 26; cloth.vertex(-s * x, y, 0.05 * Math.sin(a), 0.5 * Math.cos(a), 0, 0.87, CLOTH, x * 0.6, y) }
    cloth.net(from, n, 2)
    cloth.fill(geometry)
    return geometry
  }) as [THREE.BufferGeometry, THREE.BufferGeometry]
  return { solid, curtains }
}
/** Where the curtains hang, and how far to each side. */
export const WAY_IN = { z: FAR + 0.06, side: GAP } as const
