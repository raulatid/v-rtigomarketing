/**
 * The low sandstone house by the gates of the Malecón, of 2005: long courses, two
 * ribbons of glass that run along every front, the upper one behind upright fins
 * of steel, and a porch sunk in the side that looks at the walk.
 */
import { GLASS, type Mason, type Opening, paint, type Point, sides } from './mason'

const STONE = paint(0xcdb88e), TAN = paint(0xb79a6c), PALE = paint(0xd8cdb4, 'plaster'), STEEL = paint(0x8d9194, 'rail'), FRAME = paint(0x55595c, 'plaster'), CONCRETE = paint(0xa9a59c, 'plaster'), TILE = paint(0x9a5a42, 'plaster'), GRILLE = paint(0x2b2e30, 'rail')
const TOP = 8.8, ROOF = 8.05, LOW = 3.75, BAY = 3.9
/** The corner where the porch is, and how wide and deep it goes. */
const PORCH = { at: [-478.2, 208.2] as Point, u0: 0.35, u1: 4.15, deep: 2.9, floor: 0.45, head: 3.5 }

/** Every part the cadastre draws: the house of two floors, and the low room with a wavy front that fills its corner. */
export function consejo(m: Mason, parts: readonly (readonly Point[])[]): void {
  const reach = (p: readonly Point[]): number => Math.max(...p.map(([x]) => x)) - Math.min(...p.map(([x]) => x)), [plan, ...low] = [...parts].sort((a, b) => reach(b) - reach(a))
  if (!plan) return
  for (const [a, b] of sides(plan)) {
    const l = m.at(a, b), toPorch = (p: Point): boolean => Math.hypot(p[0] - PORCH.at[0], p[1] - PORCH.at[1]) < 0.6
    // Enough light at its feet for the stone to be seen clean.
    m.flood = { colour: [0.17, 0.14, 0.1], from: [0], reach: 6 }
    if (toPorch(a) && l > 9) { const { u0, u1 } = PORCH; front(m, u1, l); front(m, 0, u0); porch(m) }
    else if (toPorch(b) && l > 9) { const u0 = l - PORCH.u1; front(m, 0, u0); front(m, l - PORCH.u0, l); m.at([b[0] + ((a[0] - b[0]) / l) * PORCH.u1, b[1] + ((a[1] - b[1]) / l) * PORCH.u1], b); porch(m, 0, PORCH.u1 - PORCH.u0) }
    else front(m, 0, l)
  }
  // Red tile underfoot, and the skylight over the hall in the middle.
  m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
  m.slab(plan, ROOF, TILE)
  skylight(m, [-472.4, 212.8], [-466.8, 210.8])
  skylight(m, [-475.8, 227], [-471.3, 225.4])
  for (const room of low) corner(m, room, plan)
}

/** A square of glass on a kerb, on the inner side of the line. */
function skylight(m: Mason, a: Point, b: Point): void {
  const l = m.at(a, b), w = (l - 0.5) / 4
  m.box(0, l, ROOF, ROOF + 0.55, 0, l, PALE)
  m.quad([l, ROOF, 0], [0, ROOF, 0], [0, ROOF + 0.55, 0], [l, ROOF + 0.55, 0], PALE)
  for (let i = 0; i < 4; i += 1) { const u = 0.3 + i * w; m.quad([u, ROOF + 0.6, l - 0.34], [u + w - 0.12, ROOF + 0.6, l - 0.34], [u + w - 0.12, ROOF + 0.6, 0.34], [u, ROOF + 0.6, 0.34], GLASS, 0.9, 1, [[0, 0.3, 0.95], [0, 0.3, 0.95], [0, 0.3, 0.95], [0, 0.3, 0.95]]) }
}

/** One floor of glass on a wavy line, under a flat roof that closes the corner straight. */
function corner(m: Mason, room: readonly Point[], plan: readonly Point[]): void {
  const on = ([x, z]: Point): boolean => sides(plan).some(([[ax, az], [bx, bz]]) => { const l = Math.hypot(bx - ax, bz - az), t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l; return t > -0.1 && t < l + 0.1 && Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l < 0.15 })
  m.flood = { colour: [0.17, 0.14, 0.1], from: [0], reach: 6 }
  for (const [a, b] of sides(room)) {
    if (on(a) && on(b)) continue
    const l = m.at(a, b)
    m.box(0, l, 0, 0.4, -0.1, 0.05, TAN)
    m.panel(0, l, 0.4, LOW - 0.35, 0, GLASS, 0.8)
    m.box(l - 0.04, l + 0.04, 0.4, LOW - 0.35, -0.02, 0.06, FRAME)
  }
  // From the end of one wing to the end of the other, its underside with it.
  const [knee] = plan.filter((p) => room.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.1)), i = plan.indexOf(knee!), [p, q] = [plan[(i + 1) % plan.length]!, plan[(i + plan.length - 1) % plan.length]!]
  if (!knee) return
  m.slab([knee, p, q], LOW, CONCRETE)
  for (const [a, b] of sides([knee, p, q])) if (a !== knee && b !== knee) { const l = m.at(a, b); m.panel(0, l, LOW - 0.35, LOW, 0, PALE); m.quad([0, LOW - 0.35, -4], [l, LOW - 0.35, -4], [l, LOW - 0.35, 0], [0, LOW - 0.35, 0], PALE) }
}

function front(m: Mason, u0: number, u1: number): void {
  const l = u1 - u0
  if (l < 0.05) return
  const n = l < 2.6 ? 0 : Math.max(1, Math.round(l / BAY)), step = l / Math.max(1, n), w = step - 0.5
  const ribbon = (y0: number, y1: number): Opening[] => Array.from({ length: n }, (_, i) => ({ u: u0 + (i + 0.5) * step, y0, y1, w, depth: 0.28, joinery: null }))
  m.box(u0, u1, 0, 1.55, -0.1, 0.05, TAN)
  const low = ribbon(1.6, 2.6), high = ribbon(4.55, 6.5)
  m.wall(u0, u1, 1.55, 3.6, 0, STONE, low)
  m.wall(u0, u1, 3.6, TOP, 0, STONE, high)
  // Between floors the stone steps out by the width of a finger, and says where they are.
  m.box(u0, u1, 3.52, 3.62, 0, 0.05, PALE)
  for (const o of low) for (const k of [-0.5, -0.17, 0.17, 0.5]) m.box(o.u + k * (w - 0.05) - 0.025, o.u + k * (w - 0.05) + 0.025, o.y0, o.y1, -0.28, -0.22, FRAME)
  for (const o of high) {
    m.quad([o.u - w / 2, o.y0, -0.05], [o.u + w / 2, o.y0, -0.05], [o.u + w / 2, o.y1, -0.05], [o.u - w / 2, o.y1, -0.05], STEEL, 0.2)
    m.box(o.u - w / 2, o.u + w / 2, 5.45, 5.5, -0.28, -0.04, FRAME)
  }
  m.block(u0, u1, TOP, TOP + 0.08, -0.35, 0.06, PALE)
  m.quad([u1, ROOF, -0.35], [u0, ROOF, -0.35], [u0, TOP, -0.35], [u1, TOP, -0.35], PALE)
  m.quad([u0, TOP + 0.08, -0.2], [u1, TOP + 0.08, -0.2], [u1, TOP + 0.75, -0.2], [u0, TOP + 0.75, -0.2], STEEL, 0.2)
  m.quad([u0, TOP + 0.75, -0.2], [u1, TOP + 0.75, -0.2], [u1, TOP + 0.8, -0.2], [u0, TOP + 0.8, -0.2], STEEL, 0)
}

function porch(m: Mason, u0 = PORCH.u0, u1 = PORCH.u1): void {
  const { deep, floor, head } = PORCH
  m.quad([u0, floor, 0.1], [u1, floor, 0.1], [u1, floor, -deep], [u0, floor, -deep], CONCRETE)
  for (let k = 0; k < 3; k += 1) { const y = (k * floor) / 3; m.box(u0, u1, y, y + floor / 3, 0.1 + (1 - k) * 0.32, 0.42 + (1 - k) * 0.32, CONCRETE) }
  // Lit from its own ceiling.
  m.flood = { colour: [0.62, 0.5, 0.34], from: [floor], reach: 7 }
  m.quad([u0, floor, 0], [u0, floor, -deep], [u0, head, -deep], [u0, head, 0], STONE)
  m.quad([u1, floor, -deep], [u1, floor, 0], [u1, head, 0], [u1, head, -deep], STONE)
  m.panel(u0, u1, floor, head, -deep, GLASS, 0.8)
  for (let i = 0; i <= 3; i += 1) { const u = u0 + ((u1 - u0) * i) / 3; m.box(u - 0.04, u + 0.04, floor, head, -deep, -deep + 0.1, FRAME) }
  m.box(u0, u1, 2.65, 2.72, -deep, -deep + 0.1, FRAME)
  m.quad([u0, head, -deep], [u1, head, -deep], [u1, head, 0], [u0, head, 0], PALE)
  m.flood = { colour: [0.17, 0.14, 0.1], from: [0], reach: 6 }
  m.quad([u0, floor, -0.12], [u0 + 1.3, floor, -0.12], [u0 + 1.3, head, -0.12], [u0, head, -0.12], GRILLE, 0.2)
  // The slab that flies over it, and the wall above.
  m.box(u0 - 0.5, u1 + 0.5, head, head + 0.28, -0.1, 1.5, CONCRETE)
  m.quad([u0 - 0.5, head, 0], [u1 + 0.5, head, 0], [u1 + 0.5, head, 1.5], [u0 - 0.5, head, 1.5], CONCRETE)
  m.wall(u0, u1, head, TOP, 0, STONE, [{ u: (u0 + u1) / 2, y0: 4.55, y1: 6.5, w: u1 - u0 - 0.5, depth: 0.28, joinery: null }])
  m.quad([u0 + 0.25, 4.55, -0.05], [u1 - 0.25, 4.55, -0.05], [u1 - 0.25, 6.5, -0.05], [u0 + 0.25, 6.5, -0.05], STEEL, 0.2)
  m.block(u0, u1, TOP, TOP + 0.08, -0.35, 0.06, PALE)
  m.quad([u1, ROOF, -0.35], [u0, ROOF, -0.35], [u0, TOP, -0.35], [u1, TOP, -0.35], PALE)
}
