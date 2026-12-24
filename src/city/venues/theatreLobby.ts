/**
 * What is between the doors and the stalls, from its photographs: a floor of
 * black and ivory marble, salmon panels between dark pilasters, ivory columns
 * with gilded heads, great mirrors, and the crimson curtains of the way in.
 */
import * as THREE from 'three'
import { BACK } from './theatreHall'
import { Carver, finish, type Finish, type Lamp, type Line, type Spot } from './theatreSolids'
import { DOORS } from './theatreDoors'

const IVORY = finish(0xe2d8c6, { rough: 0.42 }), GOLD = finish(0xc9993f, { rough: 0.32, metal: 0.9 }), FLOORING = finish(0xffffff, { rough: 0.12, pattern: 'marble' }), RUNNER = finish(0x7a0d15, { rough: 0.98, sheen: 0.3, pattern: 'runner' })
const SALMON = finish(0xb0836c, { rough: 0.22, pattern: 'veined' }), DARK = finish(0x3c433b, { rough: 0.16, pattern: 'veined' }), CREAMY = finish(0xd9ccb4, { rough: 0.2, pattern: 'veined' })
const FRIEZE = finish(0xcfc0a2, { rough: 0.5, pattern: 'scroll' }), BEADS = finish(0xd8ccb2, { rough: 0.45, pattern: 'beads' }), GARLAND = finish(0xd8ccb2, { rough: 0.45, pattern: 'garland' }), PAINTED = finish(0xffffff, { rough: 0.75, pattern: 'painting' })
const GLOBE = finish(0xffe2b0, { rough: 0.3, glow: 1 }), CLOTH = finish(0xb01c2a, { rough: 0.95, sheen: 0.8, pattern: 'drape' }), VELVET = finish(0x8a101d, { rough: 0.9, sheen: 0.9 }), MIRROR = finish(0xffffff, { rough: 0.02, metal: 1, pattern: 'cloth' })
const LEAF = finish(0x3f6b34, { rough: 0.45 }), EARTH = finish(0x2c2018, { rough: 1 })
// Its floor is a step over the square, or the paving of the city would show through it.
const WIDE = 3.5, HIGH = 4.56, NEAR = DOORS - 0.08, FAR = BACK + 0.12, GROUND = 0.06
/** Half the way in, and its height. */
const GAP = 1.05, LOW = 2.68
/** Where the lamps of the walls hang, from the middle of the room. */
const SIDE = 1.55

export interface Lobby { solid: THREE.BufferGeometry; curtains: readonly [THREE.BufferGeometry, THREE.BufferGeometry] }

export function buildLobby(): Lobby {
  const c = new Carver(), middle = (NEAR + FAR) / 2, lamps: Lamp[] = [{ at: [0, 3.3, middle], power: 5.2, tier: -1 }, { at: [0, 3.2, NEAR - 1.2], power: 1.3, tier: -1 }, { at: [0, 3, FAR + 0.9], power: 0.8, tier: -1 }]
  for (const z of [middle - SIDE, middle + SIDE]) for (const s of [-1, 1]) lamps.push({ at: [s * (WIDE - 0.42), 2.3, z], power: 0.62, tier: -1 })
  c.lamps = lamps
  // --- Underfoot ---
  // As far as the doors in the middle, and short of them at the sides: there it would come out into the porch.
  c.sheet([-WIDE, GROUND, NEAR], [WIDE, GROUND, NEAR], [WIDE, GROUND, BACK], [-WIDE, GROUND, BACK], FLOORING, 16, 18, WIDE * 2, NEAR - FAR)
  c.sheet([-GAP - 0.2, GROUND, NEAR + 0.1], [GAP + 0.2, GROUND, NEAR + 0.1], [GAP + 0.2, GROUND, NEAR], [-GAP - 0.2, GROUND, NEAR], FLOORING, 6, 1, GAP * 2 + 0.4, 0.1)
  c.sheet([-0.78, GROUND + 0.012, NEAR], [0.78, GROUND + 0.012, NEAR], [0.78, GROUND + 0.012, BACK], [-0.78, GROUND + 0.012, BACK], RUNNER, 2, 18, 1.56, NEAR - FAR)
  c.box(-GAP, GAP, GROUND, GROUND + 0.014, NEAR + 0.02, NEAR + 0.1, GOLD)

  // --- The walls, walked with the room on the right ---
  /** From one point of the plan to another, in pieces for its light. */
  const run = (ax: number, az: number, bx: number, bz: number): Line => {
    const long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 0.55)), nx = (bz - az) / long, nz = -(bx - ax) / long
    return Array.from({ length: n + 1 }, (_, i) => ({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n, nx, nz, s: (long * i) / n }))
  }
  const left = run(-WIDE, NEAR, -WIDE, FAR), right = run(WIDE, FAR, WIDE, NEAR), jamb = GAP + 0.2
  const low = [left, run(-WIDE, FAR, -jamb, FAR), run(jamb, FAR, WIDE, FAR), right], high = [left, run(-WIDE, FAR, WIDE, FAR), right]
  for (const line of low) {
    c.sweep(line, 0, [[-0.07, GROUND], [-0.07, 0.2], [-0.045, 0.24], [-0.035, 0.26], [-0.035, 0.86], [-0.06, 0.875], [-0.085, 0.9], [-0.085, 0.93], [-0.05, 0.95], [0, 0.96]], [DARK, GOLD, DARK, DARK, IVORY, IVORY, GOLD, IVORY, IVORY], 1)
    c.sweep(line, 0, [[0, 0.96], [0, 1.6], [0, 2.3], [0, 3], [0, 3.5]], [IVORY, IVORY, IVORY, IVORY], 1)
  }
  c.sweep(run(-jamb, FAR, jamb, FAR), 0, [[0, LOW], [0, 3.5]], [IVORY], 1)
  for (const line of high) {
    c.sweep(line, 3.44, [[0, 0], [-0.03, 0.02], [-0.045, 0.05], [-0.035, 0.08], [-0.03, 0.09]], [GOLD, GOLD, GOLD, IVORY], 1)
    c.sweep(line, 3.44, [[-0.03, 0.09], [-0.03, 0.39]], [FRIEZE], 3.6)
    c.sweep(line, 3.83, [[-0.03, 0], [-0.07, 0.03], [-0.07, 0.06], [-0.13, 0.09]], [GOLD, GOLD, IVORY], 1)
    c.sweep(line, 3.83, [[-0.13, 0.09], [-0.15, 0.17]], [BEADS], 1.6)
    c.sweep(line, 4, [[-0.15, 0], [-0.24, 0.03], [-0.25, 0.09], [-0.27, 0.1], [-0.29, 0.2], [-0.36, 0.33], [-0.48, 0.43], [-0.64, 0.5], [-0.72, 0.51], [-0.74, 0.55], [-0.8, 0.56]], [IVORY, IVORY, GOLD, IVORY, IVORY, IVORY, IVORY, GOLD, GOLD, IVORY], 1)
  }

  /** A flat piece against a wall: `s` says which, `from` and `to` go along it as the eye meets it, and `out` leaves it. */
  type Wall = 'left' | 'right' | 'end'
  const put = (w: Wall, along: number, y: number, out: number): Spot => (w === 'end' ? [along, y, FAR + out] : w === 'left' ? [-WIDE + out, y, middle - along] : [WIDE - out, y, middle + along])
  const plate = (w: Wall, a: number, b: number, y0: number, y1: number, out: number, f: Finish, n = 1, m = 1, u = b - a, v = y1 - y0): number => {
    const from = c.corners
    c.sheet(put(w, a, y0, out), put(w, b, y0, out), put(w, b, y1, out), put(w, a, y1, out), f, n, m, u, v)
    return from
  }
  /** A stick with a face and two slanted cheeks: what frames a panel. */
  const stick = (w: Wall, a: number, b: number, y0: number, y1: number, t: number, f: Finish): void => {
    const e = Math.min(t, (b - a) / 3, (y1 - y0) / 3), base = 0.004
    plate(w, a + e, b - e, y0 + e, y1 - e, base + t, f)
    c.sheet(put(w, a, y0, base), put(w, a + e, y0 + e, base + t), put(w, a + e, y1 - e, base + t), put(w, a, y1, base), f)
    c.sheet(put(w, b - e, y0 + e, base + t), put(w, b, y0, base), put(w, b, y1, base), put(w, b - e, y1 - e, base + t), f)
    c.sheet(put(w, a, y0, base), put(w, b, y0, base), put(w, b - e, y0 + e, base + t), put(w, a + e, y0 + e, base + t), f)
    c.sheet(put(w, a + e, y1 - e, base + t), put(w, b - e, y1 - e, base + t), put(w, b, y1, base), put(w, a, y1, base), f)
  }
  const framed = (w: Wall, a: number, b: number, y0: number, y1: number, inside: Finish, t = 0.05, frame = GOLD): void => {
    plate(w, a + t * 0.6, b - t * 0.6, y0 + t * 0.6, y1 - t * 0.6, 0.006, inside, 3, 5)
    for (const [p, q, h0, h1] of [[a, b, y0, y0 + t], [a, b, y1 - t, y1], [a, a + t, y0 + t * 0.7, y1 - t * 0.7], [b - t, b, y0 + t * 0.7, y1 - t * 0.7]] as const) stick(w, p, q, h0, h1, t * 0.42, frame)
  }
  /** Dark marble with a gilded head and foot. */
  const pilaster = (w: Wall, at: number, half = 0.17): void => {
    stick(w, at - half - 0.05, at + half + 0.05, 0.94, 1.12, 0.05, IVORY)
    stick(w, at - half - 0.02, at + half + 0.02, 1.12, 1.17, 0.045, GOLD)
    plate(w, at - half, at + half, 1.16, 3.12, 0.04, DARK, 1, 5)
    for (const e of [-1, 1]) { const a = put(w, at + e * half, 1.16, 0), b = put(w, at + e * half, 1.16, 0.04), t = put(w, at + e * half, 3.12, 0.04), o = put(w, at + e * half, 3.12, 0); if (e < 0) c.sheet(a, b, t, o, DARK); else c.sheet(b, a, o, t, DARK) }
    stick(w, at - half - 0.02, at + half + 0.02, 3.1, 3.15, 0.045, GOLD)
    // Its capital: leaves of the relief sheet between two mouldings.
    const cap = plate(w, at - half - 0.02, at + half + 0.02, 3.15, 3.38, 0.055, finish(0xcaa65a, { rough: 0.4, metal: 0.5, pattern: 'crest' }))
    for (let i = 0; i < 4; i += 1) c.retouch(cap + i, [0, 0.19, 0, 0.19][i]!, [0, 0, 1, 1][i]!)
    stick(w, at - half - 0.07, at + half + 0.07, 3.38, 3.46, 0.075, GOLD)
  }
  for (const w of ['left', 'right'] as const) {
    for (const at of [-3.3, -SIDE - 0.36, SIDE + 0.36, 3.3]) pilaster(w, at)
    // Salmon between them, and in the middle a mirror from the dado to the frieze.
    for (const e of [-1, 1]) framed(w, Math.min(e * 2.2, e * 3.02), Math.max(e * 2.2, e * 3.02), 1.12, 3.3, SALMON)
    plate(w, -1.62, 1.62, 1.02, 3.38, 0.003, SALMON, 4, 5)
    framed(w, -1.02, 1.02, 1.06, 3.2, MIRROR, 0.11)
    const top = plate(w, -0.62, 0.62, 3.14, 3.42, 0.09, finish(0xd9c89c, { rough: 0.4, metal: 0.6, pattern: 'crest' }))
    for (let i = 0; i < 4; i += 1) c.retouch(top + i, [0, 0.25, 0, 0.25][i]!, [0, 0, 1, 1][i]!)
    // A bench under it, buttoned.
    const seat = finish(0x8f1420, { rough: 0.85, sheen: 0.7, pattern: 'tufted' })
    const near = 0.1, deep = 0.52, [x0, x1] = w === 'left' ? [-WIDE + near, -WIDE + near + deep] : [WIDE - near - deep, WIDE - near]
    c.box(x0, x1, 0.3, 0.46, middle - 0.95, middle + 0.95, VELVET)
    c.sheet([x0, 0.48, middle + 0.95], [x1, 0.48, middle + 0.95], [x1, 0.48, middle - 0.95], [x0, 0.48, middle - 0.95], seat, 2, 6, deep, 1.9)
    c.box(x0 - 0.01, x1 + 0.01, 0.27, 0.31, middle - 0.97, middle + 0.97, GOLD)
    for (const x of [x0 + 0.04, x1 - 0.04]) for (const z of [middle - 0.9, middle, middle + 0.9]) c.turned(x, GROUND, z, [[0.016, 0], [0.024, 0.02], [0.014, 0.05], [0.026, 0.17], [0.03, 0.2]], GOLD, 7)
    // Lamps at both sides of the mirror: an arm that opens in three, and its globes.
    const s = w === 'left' ? -1 : 1
    for (const z of [middle - SIDE, middle + SIDE]) {
      const x = s * WIDE
      c.turned(x - s * 0.03, 1.92, z, [[0, 0], [0.05, 0.04], [0.07, 0.12], [0.045, 0.2], [0.06, 0.3], [0, 0.36]], GOLD, 9)
      for (const e of [-1, 0, 1]) {
        const reach = e ? 0.26 : 0.36, end: Spot = [x - s * reach, e ? 2.2 : 2.34, z + e * 0.2]
        c.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x - s * 0.05, 2.06, z], [x - s * reach * 0.55, 1.96, z + e * 0.1], [x - s * reach * 0.98, 2.04, z + e * 0.19], [end[0], end[1] - 0.03, end[2]]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 10, 0.011, 6), null, GOLD)
        c.turned(end[0], end[1] - 0.04, end[2], [[0.012, 0], [0.045, 0.02], [0.05, 0.035]], GOLD, 9)
        c.add(new THREE.SphereGeometry(0.072, 14, 10), new THREE.Matrix4().makeTranslation(end[0], end[1] + 0.055, end[2]), GLOBE)
      }
    }
  }

  // --- The way to the stalls: a frame of ivory with its garland, two columns, and a panel over it ---
  for (const s of [-1, 1]) {
    const a = s < 0 ? -GAP - 0.24 : GAP, b = a + 0.24
    c.box(a, b, GROUND, LOW + 0.24, FAR - 0.02, FAR + 0.1, IVORY)
    const from = c.corners
    c.sheet([a + 0.04, 0.3, FAR + 0.104], [b - 0.04, 0.3, FAR + 0.104], [b - 0.04, LOW + 0.02, FAR + 0.104], [a + 0.04, LOW + 0.02, FAR + 0.104], GARLAND, 1, 6)
    c.stretch(from, (x, y) => [y / 3.2, (x - a - 0.04) / 0.16])
    for (const x of [a + 0.02, b - 0.02]) c.box(x - 0.014, x + 0.014, GROUND, LOW + 0.2, FAR + 0.1, FAR + 0.118, GOLD)
    c.box(a - 0.02, b + 0.02, GROUND, 0.28, FAR, FAR + 0.13, DARK)
    // Free-standing, on its own foot.
    const x = s * (GAP + 0.62), z = FAR + 0.42
    c.box(x - 0.24, x + 0.24, GROUND, 0.42, z - 0.24, z + 0.24, DARK)
    c.box(x - 0.26, x + 0.26, 0.42, 0.47, z - 0.26, z + 0.26, IVORY)
    c.turned(x, 0.47, z, [[0.225, 0], [0.235, 0.03], [0.215, 0.06], [0.19, 0.075], [0.2, 0.1], [0.19, 0.125], [0.172, 0.14]], GOLD, 20)
    c.turned(x, 0.6, z, [[0.17, 0], [0.171, 0.6], [0.166, 1.4], [0.15, 2.36]], CREAMY, 24)
    c.turned(x, 2.95, z, [[0.152, 0], [0.17, 0.015], [0.17, 0.035], [0.15, 0.05], [0.165, 0.13], [0.2, 0.2], [0.175, 0.22], [0.2, 0.31], [0.245, 0.38], [0.21, 0.4]], GOLD, 16)
    // Leaves standing out of the capital, in two rows.
    for (let k = 0; k < 16; k += 1) { const q = ((k + 0.5 * Math.floor(k / 8)) / 8) * Math.PI * 2, y = k < 8 ? 3.05 : 3.18, r = k < 8 ? 0.185 : 0.215; c.add(new THREE.SphereGeometry(1, 6, 5), new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(q) * r, y, z + Math.sin(q) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -q, -0.45)), new THREE.Vector3(0.022, 0.075, 0.04)), GOLD) }
    c.box(x - 0.25, x + 0.25, 3.35, 3.44, z - 0.25, z + 0.25, IVORY)
    // The entablature breaks forward over it.
    c.box(x - 0.23, x + 0.23, 3.44, 3.84, FAR, z + 0.2, IVORY, FRIEZE)
    for (const [y0, y1, o] of [[3.44, 3.5, 0.03], [3.84, 3.92, 0.05], [3.92, 4.02, 0.12]] as const) c.box(x - 0.23 - o, x + 0.23 + o, y0, y1, FAR, z + 0.2 + o, y0 > 3.9 ? IVORY : GOLD)
    // A palm in a brass pot, in the corner.
    palm(c, s * (WIDE - 0.62), FAR + 0.62, s)
  }
  c.box(-GAP - 0.24, GAP + 0.24, LOW, LOW + 0.24, FAR - 0.02, FAR + 0.1, IVORY)
  const lintel = c.corners
  c.sheet([-GAP - 0.2, LOW + 0.04, FAR + 0.104], [GAP + 0.2, LOW + 0.04, FAR + 0.104], [GAP + 0.2, LOW + 0.2, FAR + 0.104], [-GAP - 0.2, LOW + 0.2, FAR + 0.104], GARLAND, 6, 1)
  c.stretch(lintel, (x, y) => [x / 3.2, (y - LOW - 0.04) / 0.16])
  for (const [y0, y1, o] of [[LOW + 0.01, LOW + 0.035, 0.018], [LOW + 0.21, LOW + 0.24, 0.03], [LOW + 0.24, LOW + 0.31, 0.1], [LOW + 0.31, LOW + 0.35, 0.15]] as const) c.box(-GAP - 0.24 - o, GAP + 0.24 + o, y0, y1, FAR, FAR + 0.1 + o, y0 > LOW + 0.23 && y0 < LOW + 0.3 ? IVORY : GOLD)
  const over = c.corners
  c.sheet([-0.86, LOW + 0.35, FAR + 0.05], [0.86, LOW + 0.35, FAR + 0.05], [0.86, 3.43, FAR + 0.05], [-0.86, 3.43, FAR + 0.05], finish(0x7e2118, { rough: 0.6, pattern: 'cartouche' }), 4, 1)
  c.stretch(over, (x, y) => [0.125 + x / 6.9, (y - LOW - 0.35) / (3.08 - LOW)])
  for (const e of [-1, 1]) framed('end', Math.min(e * 2.02, e * 2.95), Math.max(e * 2.02, e * 2.95), 1.12, 3.3, SALMON)

  // --- Overhead: a painted oval in its frame, and the crown of globes ---
  c.sheet([-WIDE + 0.78, HIGH, FAR + 0.78], [WIDE - 0.78, HIGH, FAR + 0.78], [WIDE - 0.78, HIGH, NEAR - 0.68], [-WIDE + 0.78, HIGH, NEAR - 0.68], IVORY, 10, 12)
  const oval = (k: number, lift: number, f: Finish, u?: (a: number) => readonly [number, number]): number => {
    const from = c.corners
    for (let i = 0; i <= 40; i += 1) { const a = (i / 40) * Math.PI * 2, [p, q] = u ? u(a) : [i / 5, 0]; c.vertex(Math.cos(a) * 1.7 * k, HIGH - lift, middle + Math.sin(a) * 2.35 * k, 0, -1, 0, f, p, q) }
    return from
  }
  const join = (a: number, b: number): void => { for (let i = 0; i < 40; i += 1) { c.face(a + i, a + i + 1, b + i + 1); c.face(a + i, b + i + 1, b + i) } }
  const heart = c.vertex(0, HIGH - 0.012, middle, 0, -1, 0, PAINTED, 0.36, 0.42), sky = oval(1, 0.012, PAINTED, (a) => [0.36 + Math.cos(a) * 0.2, 0.42 + Math.sin(a) * 0.3])
  for (let i = 0; i < 40; i += 1) c.face(heart, sky + i, sky + i + 1)
  join(oval(0.985, 0.012, GOLD), oval(1.0, 0.05, GOLD))
  join(oval(1.0, 0.05, GOLD), oval(1.045, 0.05, GOLD))
  const inner = oval(1.045, 0.03, BEADS, (a) => [a * 1.2, 0]), outer = oval(1.12, 0.03, BEADS, (a) => [a * 1.2, 1])
  join(inner, outer)
  join(oval(1.12, 0.045, GOLD), oval(1.135, 0.005, GOLD))
  crown(c, middle)

  const solid = new THREE.BufferGeometry()
  c.fill(solid)
  // Its curtains, each from its own jamb: drawn back they are the same cloth in a third of the width.
  const curtains = ([-1, 1] as const).map((s) => {
    const cloth = new Carver(), geometry = new THREE.BufferGeometry()
    cloth.lamps = lamps
    const from = cloth.corners, n = 48, rows = [GROUND + 0.02, 0.5, 1.35, 2.1, LOW]
    for (const y of rows) for (let i = 0; i <= n; i += 1) { const x = (i / n) * (GAP + 0.03), a = x * 26 + 0.5 * Math.sin(y * 1.3); cloth.vertex(-s * x, y, 0.05 * Math.sin(a), 0.7 * Math.cos(a) * -s, 0, 0.72, CLOTH, x * 0.6, y) }
    cloth.net(from, n, rows.length - 1)
    const hem = cloth.corners, FRINGE = finish(0xd0a452, { rough: 0.6, pattern: 'fringe' })
    for (const [y, v] of [[GROUND + 0.015, 0], [GROUND + 0.17, 1]] as const) for (let i = 0; i <= n; i += 1) { const x = (i / n) * (GAP + 0.03), a = x * 26 + 0.5 * Math.sin(y * 1.3); cloth.vertex(-s * x, y, 0.05 * Math.sin(a) + 0.012, 0.7 * Math.cos(a) * -s, 0, 0.72, FRINGE, x * 1.2, v) }
    cloth.net(hem, n, 1)
    cloth.fill(geometry)
    return geometry
  }) as [THREE.BufferGeometry, THREE.BufferGeometry]
  return { solid, curtains }
}

/** Two rings of globes on arms of gilded bronze, from a baluster. */
function crown(c: Carver, middle: number): void {
  c.turned(0, 2.98, middle, [[0, 0], [0.035, 0.02], [0.05, 0.06], [0.02, 0.1], [0.09, 0.2], [0.13, 0.3], [0.06, 0.42], [0.045, 0.6], [0.09, 0.7], [0.05, 0.8], [0.022, 0.86], [0.022, 1.48], [0.09, 1.5], [0.13, 1.56]], GOLD, 14)
  c.add(new THREE.TorusGeometry(0.44, 0.012, 6, 36), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 3.28, middle), GOLD)
  for (let i = 0; i < 12; i += 1) {
    const low = i < 8, a = low ? (i / 8) * Math.PI * 2 : ((i - 8 + 0.5) / 4) * Math.PI * 2, r = low ? 0.62 : 0.32, y = low ? 3.44 : 3.86, k = Math.cos(a), s = Math.sin(a)
    const at = (q: number, h: number): THREE.Vector3 => new THREE.Vector3(k * r * q, h, middle + s * r * q)
    c.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(0.1, y - 0.12), at(0.42, y - 0.24), at(0.82, y - 0.21), at(1, y - 0.06)]), 9, 0.012, 6), null, GOLD)
    c.turned(k * r, y - 0.07, middle + s * r, [[0.01, 0], [0.04, 0.012], [0.055, 0.03], [0.05, 0.04]], GOLD, 9)
    c.add(new THREE.SphereGeometry(low ? 0.088 : 0.075, 14, 10), new THREE.Matrix4().makeTranslation(k * r, y + 0.04, middle + s * r), GLOBE)
  }
}

/** Long fronds that open and bend under their own weight, leaflet by leaflet. */
function palm(c: Carver, x: number, z: number, side: number): void {
  c.turned(x, GROUND, z, [[0.15, 0], [0.17, 0.03], [0.21, 0.24], [0.235, 0.42], [0.26, 0.44], [0.26, 0.47], [0.22, 0.48]], GOLD, 16)
  c.turned(x, GROUND + 0.42, z, [[0.22, 0], [0, 0.02]], EARTH, 12)
  for (let i = 0; i < 13; i += 1) {
    const a = i * 2.39996 + side, long = 1.15 + 0.5 * ((i * 7) % 5) / 5, lean = 0.28 + 0.07 * (i % 5), dx = Math.cos(a), dz = Math.sin(a), n = 15
    const spine = (t: number): THREE.Vector3 => new THREE.Vector3(x + dx * long * lean * (t + 0.9 * t * t), GROUND + 0.45 + long * (1.35 * t - 0.62 * t * t * (0.7 + lean)), z + dz * long * lean * (t + 0.9 * t * t))
    c.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(spine(0), spine(0.5).multiplyScalar(2).sub(spine(0).add(spine(1)).multiplyScalar(0.5)), spine(1)), 8, 0.007, 4), null, LEAF)
    for (let k = 3; k < n; k += 1) for (const e of [-1, 1]) {
      const t = k / n, root = spine(t), ahead = spine(Math.min(1, t + 0.06)).sub(spine(t - 0.02)).normalize(), l = 0.34 * Math.sin(Math.PI * (0.18 + 0.75 * t)), across = new THREE.Vector3(-dz * e, 0, dx * e)
      const tip = root.clone().addScaledVector(ahead, l * 0.62).addScaledVector(across, l * 0.72).add(new THREE.Vector3(0, -l * 0.34, 0)), half = root.clone().lerp(tip, 0.45).add(new THREE.Vector3(0, l * 0.07, 0)), w = ahead.clone().multiplyScalar(0.014)
      const spot = (v: THREE.Vector3): Spot => [v.x, v.y, v.z]
      c.sheet(spot(root), spot(half.clone().sub(w)), spot(tip), spot(half.clone().add(w)), LEAF)
    }
  }
}
/** Where the curtains hang, and how far to each side. */
export const WAY_IN = { z: FAR + 0.06, side: GAP } as const
