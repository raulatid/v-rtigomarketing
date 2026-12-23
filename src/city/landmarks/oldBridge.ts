/** The Puente Viejo: two arches of grey stone over the Segura, a rail of iron crosses, and the Virgin of the Perils at its southern end. */
import { heightOf, PARAPET, WATER_LEVEL } from '../format'
import { facade, type Skin } from './facade'
import { type Flood, GLASS, IRON, type Mason, type Opening, paint, type Point } from './mason'
import { type Front, PERILS } from './remade'
import { closer } from './santoDomingoKit'

/** Both faces, left end first as seen from the water. */
const EAST: readonly [Point, Point] = [[-251, 203.6], [-263.5, 160.2]], WEST: readonly [Point, Point] = [[-277, 164.1], [-264.9, 206.1]]
const STONE = paint(0xa39682), RING = paint(0xb3a68f, 'plaster'), LAMP = paint(0xffd9a0, 'glow')
const WIDTH = 13.9, HALF = 9.4, CROWN = -1.35

export function oldBridge(m: Mason): void {
  const stone = STONE, pale = RING
  const light: Flood = { colour: [0.8, 0.64, 0.44], from: [WATER_LEVEL], reach: 7 }
  m.flood = light
  for (const [i, [a, b]] of [EAST, WEST].entries()) {
    const l = m.at(a, b), pier = l / 2, centres = [pier - HALF - 2, pier + HALF + 2]
    const vault = (u: number): number => {
      const c = centres.find((x) => Math.abs(u - x) < HALF)
      return c === undefined ? WATER_LEVEL - 0.4 : Math.max(WATER_LEVEL - 0.4, WATER_LEVEL + 0.3 + Math.sqrt(1 - ((u - c) / HALF) ** 2) * (CROWN - WATER_LEVEL - 0.3))
    }
    const steps = 96
    for (let k = 0; k < steps; k += 1) {
      const u0 = (k * l) / steps, u1 = ((k + 1) * l) / steps, y0 = vault(u0), y1 = vault(u1)
      m.quad([u0, y0, 0], [u1, y1, 0], [u1, 0, 0], [u0, 0, 0], stone)
      // The vault itself, once.
      if (i === 0 && (y0 > WATER_LEVEL || y1 > WATER_LEVEL)) m.quad([u0, y0, -WIDTH], [u1, y1, -WIDTH], [u1, y1, 0], [u0, y0, 0], stone, 0.5, 0.5)
    }
    for (const c of centres) m.arch(c, WATER_LEVEL + 0.3, HALF, CROWN - WATER_LEVEL - 0.3, 0.75, 0, 0.14, pale, 26)
    // Cutwater, with its hood, and the balcony it carries.
    m.turned(pier, 0, WATER_LEVEL - 0.4, [[2.1, 0], [2.1, 3.2], [2.35, 3.3], [2.35, 3.6], [1.2, 4.6], [0, 5.1]], pale, 20)
    m.cornice(-0.2, l + 0.2, -0.32, 0.5, 0.35, pale)
    parapet(m, l, pier, i === 0)
  }
  perils(m)
}

/** Iron from end to end, hung out over the cornice on brackets: crosses between posts, and a carved pedestal with its lamps at each end and on the pier. */
function parapet(m: Mason, l: number, pier: number, east: boolean): void {
  const n = Math.round(l / 1.55), step = l / n, out = 0.34, low = 0.16, high = 1.12
  for (const d of [out, out - 0.05]) {
    // The same bars from the river and from the road.
    const bar = (a: Point, b: Point, w: number): void => {
      const s = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / s) * w, y = ((b[0] - a[0]) / s) * w, q = [[a[0] - x, a[1] - y, d], [b[0] - x, b[1] - y, d], [b[0] + x, b[1] + y, d], [a[0] + x, a[1] + y, d]] as const
      if (d === out) m.quad(q[0], q[1], q[2], q[3], IRON)
      else m.quad(q[1], q[0], q[3], q[2], IRON)
    }
    closer(m, 1, () => {
      for (let k = 0; k < n; k += 1) {
        const u = k * step
        bar([u + 0.05, low], [u + step - 0.05, high], 0.022)
        bar([u + 0.05, high], [u + step - 0.05, low], 0.022)
      }
    })
  }
  for (const y of [low - 0.05, high]) { m.box(0, l, y, y + 0.09, out - 0.08, out + 0.03, IRON); m.quad([l, y, out - 0.08], [0, y, out - 0.08], [0, y + 0.09, out - 0.08], [l, y + 0.09, out - 0.08], IRON) }
  closer(m, 1, () => { for (let k = 0; k <= n; k += 1) { const u = k * step; m.box(u - 0.045, u + 0.045, 0, high, out - 0.09, out + 0.02, IRON); m.quad([u + 0.045, 0, out - 0.09], [u - 0.045, 0, out - 0.09], [u - 0.045, high, out - 0.09], [u + 0.045, high, out - 0.09], IRON); if (k % 2) m.quad([u - 0.05, -0.32, 0.02], [u + 0.05, -0.32, 0.02], [u + 0.05, 0, out], [u - 0.05, 0, out], IRON) } })
  for (const [u, big] of [[east ? 0.5 : 0.2, true], [pier, false], [east ? l - 0.2 : l - 0.5, true]] as const) lamp(m, u, big ? -0.1 : 0.1, big)
}
/** A pedestal of worn stone, and a post of iron with one lantern on top and three round it. */
function lamp(m: Mason, u: number, d: number, big: boolean): void {
  const h = big ? 1.75 : 1.3, w = big ? 0.5 : 0.36
  m.turned(u, d, 0, [[w * 1.5, 0], [w * 1.5, 0.22], [w * 1.2, 0.34], [w * 1.12, h * 0.72], [w * 1.42, h * 0.84], [w * 1.42, h], [0, h]], RING, big ? 8 : 6)
  m.turned(u, d, h, [[0.26, 0], [0.12, 0.3], [0.07, 0.6], [0.06, 1.9], [0.12, 2], [0.04, 2.12]], IRON, 7)
  const lantern = (x: number, y: number, z: number, r: number): void => { m.turned(x, z, y, [[r * 0.55, 0], [r, r * 2.1]], LAMP, 6); m.turned(x, z, y + r * 2.1, [[r * 1.25, 0], [r * 0.4, r * 0.8], [0, r * 1.4]], IRON, 6) }
  lantern(u, h + 2.1, d, 0.23)
  closer(m, 1, () => { for (let k = 0; k < 3; k += 1) { const a = 0.5 + (k * Math.PI * 2) / 3, x = u + Math.cos(a) * 0.5, z = d + Math.sin(a) * 0.5; m.box(Math.min(u, x), Math.max(u, x), h + 1.5, h + 1.56, z - 0.02, z + 0.02, IRON); lantern(x, h + 1.58, z, 0.18) } })
}

// --- The Virgin of the Perils ---------------------------------------------------------------------------
/** Its roof starts where the packed city lays it: on top of the parapet of three floors. */
const TOP = heightOf(3) + PARAPET, CHAPEL = 9.2, OUT = 0.35
const CREAM = paint(0xcbbfa6, 'ashlar'), SMOOTH = paint(0xd8cdb4, 'plaster'), OCHRE = paint(0xc0ab86, 'plaster'), WOOD = paint(0x4a3022, 'wood')
const STREET: Flood = { colour: [0.56, 0.45, 0.31], from: [0], reach: 9 }
/** Next to it, and under the same roof: rose plaster, pale stone and iron balconies. */
const ROSE: Skin = {
  wall: paint(0xd8b7a8, 'plaster'), trim: paint(0xe3d9c8, 'plaster'), joinery: paint(0xe6e0d2, 'lacquer'), bay: 3.4, frame: 0.2, bands: true, quoins: true, flood: STREET, cornice: { h: 0.6, out: 0.5 }, base: { h: 0.9, paint: paint(0xb9a98e, 'ashlar') },
  storeys: [
    { y: 0, h: heightOf(1), sill: 1.3, head: 3.5, w: 1.15 },
    { y: heightOf(1), h: 3.4, sill: 0.12, head: 2.55, w: 1.15, balcony: 0.5, hood: 'flat' },
    { y: heightOf(1) + 3.4, h: TOP - heightOf(1) - 3.4, sill: 0.12, head: 2.45, w: 1.1, balcony: 0.4 },
  ],
}

/**
 * The corner that looks along the bridge: four tall columns on a plain floor of
 * stone, the image in an arch between them, and a pediment with its cross. The
 * lettering of the frieze is left out.
 */
function perils(m: Mason): void {
  const [river, road, west] = PERILS as readonly [Front, Front, Front]
  const l = Math.hypot(river[2] - river[0], river[3] - river[1]), at = (u: number): Point => [river[0] + ((river[2] - river[0]) * u) / l, river[1] + ((river[3] - river[1]) * u) / l]
  facade(m, at(CHAPEL), at(l), ROSE)
  // A glazed bay on the middle one, and stone balusters along the roof.
  { const u = (l - CHAPEL) / 2, y = heightOf(1) + 3.4; m.box(u - 1.05, u + 1.05, y - 0.1, y + 0.15, 0, 0.85, SMOOTH); m.glaze({ u, y0: y + 0.15, y1: y + 2.6, w: 1.9 }, () => m.panel(u - 0.95, u + 0.95, y + 0.15, y + 2.6, 0.78, GLASS, 0.4)); m.box(u - 1, u + 1, y + 2.6, y + 2.85, 0, 0.88, SMOOTH); closer(m, 1, () => { for (const s of [-0.97, -0.33, 0.33, 0.97]) m.box(u + s - 0.05, u + s + 0.05, y + 0.15, y + 2.6, 0, 0.84, ROSE.joinery) }) }
  m.balustrade(0.2, l - CHAPEL - 0.2, TOP + 0.05, 0.85, 0.1, SMOOTH, 3.4)
  facade(m, [west[0], west[1]], [west[2], west[3]], { ...ROSE, quoins: false })

  // To the road: the same stone, three floors of windows.
  m.flood = STREET
  const w = m.at([road[0], road[1]], [road[2], road[3]]), rows = [[1.3, 3.4], [5.1, 7.0], [8.2, 10]] as const
  rows.forEach(([y0, y1], i) => { const at = [w * 0.24, w * 0.55].map((u): Opening => ({ u, y0, y1, w: 1.05, joinery: WOOD })); m.wall(0, w, [0, 4.2, 7.6][i]!, [4.2, 7.6, TOP][i]!, 0, CREAM, at); for (const o of at) m.surround(o, 0.18, 0, 0.08, SMOOTH) })
  m.cornice(0, w + 0.4, TOP - 0.5, 0.5, 0.45, SMOOTH)

  m.at(at(0), at(CHAPEL))
  m.flood = { ...STREET, colour: [0.72, 0.58, 0.41] }
  const c = CHAPEL / 2, foot = 2.7, head = 9.1, niche: Opening = { u: c, y0: 4.7, y1: 8, w: 1.9, arch: 0.95, depth: 1, back: paint(0xb98242, 'glow'), joinery: null }
  m.panel(0, CHAPEL, 0, foot, OUT, CREAM)
  m.mould(-0.1, CHAPEL + 0.1, foot - 0.2, [[0, 0], [0.75, 0.08], [0.75, 0.24], [0, 0.28]], SMOOTH, OUT)
  m.wall(0, CHAPEL, foot, head, OUT, OCHRE, [niche])
  for (const u of [0, CHAPEL]) { const a = u ? OUT : 0, b = u ? 0 : OUT; m.quad([u, 0, a], [u, 0, b], [u, TOP, b], [u, TOP, a], CREAM) }
  m.surround(niche, 0.3, OUT, 0.16, SMOOTH, false)
  m.statue(c, 4.85, OUT - 0.5, 1.8, paint(0xe9dcc4, 'plaster'))
  m.balcony(c, 2.6, 4.45, 0.55, OUT, SMOOTH, 0.8)
  closer(m, 1, () => m.relief(c, 3.65, 1.5, 0.7, OUT + 0.05, SMOOTH, 10))
  for (const s of [-1, 1]) for (const u of [1.75, 3.6]) m.column(c + s * u, OUT + 0.36, foot + 0.05, head, 0.31, SMOOTH, 14)
  // Frieze, pediment and what closes it behind, over the roof.
  m.box(-0.05, CHAPEL + 0.05, head, TOP - 0.45, 0, OUT + 0.72, SMOOTH)
  m.cornice(-0.35, CHAPEL + 0.35, TOP - 0.5, 0.5, 0.42, SMOOTH, OUT + 0.7, true)
  m.pediment(-0.4, CHAPEL + 0.4, TOP, 1.75, OUT + 0.68, 0.46, SMOOTH, OCHRE)
  m.disc(c, TOP + 0.75, 0.36, OUT + 0.71, GLASS, 0.3, 12)
  m.quad([CHAPEL + 0.4, TOP, OUT - 0.4], [-0.4, TOP, OUT - 0.4], [c, TOP + 2.17, OUT - 0.4], [c, TOP + 2.17, OUT - 0.4], CREAM)
  m.box(c - 0.3, c + 0.3, TOP + 2.05, TOP + 2.5, OUT, OUT + 0.6, SMOOTH)
  m.box(c - 0.05, c + 0.05, TOP + 2.5, TOP + 3.9, OUT + 0.25, OUT + 0.35, IRON)
  m.box(c - 0.42, c + 0.42, TOP + 3.3, TOP + 3.4, OUT + 0.25, OUT + 0.35, IRON)
}
