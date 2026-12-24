/**
 * Santa Florentina, the old convent on the Calle Santa Teresa: three wings of brown tile round
 * a yard, a fourth to the east, and walls of brick with boxes of plaster. Its outline is off the
 * cadastre, and the ridges, the yard and the lantern off the aerial photograph. The height of
 * the eaves is by the shadow in the yard; the windows were counted from the street and spread
 * evenly; those of the yard and of the east are a guess.
 */
import { type Mason, type Opening, paint, type Point, RAIL } from './mason'
import { deck, flat, late, pane, UNLIT } from './publicKit'
import { closer, type Local, WORLD } from './santoDomingoKit'

const BRICK = paint(0xbd9b7c, 'brick'), PANEL = paint(0xddcabb, 'plaster'), RUBBLE = paint(0xb59c80, 'stone'), STONE = paint(0xcdbba2, 'ashlar'), TRIM = paint(0xe2d3c4, 'plaster')
const TILE = paint(0x86664c, 'tile'), WOOD = paint(0x4a3226, 'wood'), RED = paint(0x9a5444, 'plaster'), GREY = paint(0x9ba0a3, 'plaster'), WHITE = paint(0xe4e2dc, 'plaster')
const EAVES = 10.7, RIDGE = 12.9, MID = 4.4, TERRACE = 7.2

/** Its corners, against the clock from the north east, that is the way each wall runs with the street on its hand. */
const NE: Point = [-605.9, -282], NW: Point = [-658, -278.8], SW: Point = [-648.8, -233.7], END: Point = [-619.4, -242.7], EAST: Point = [-605.4, -246.1], FAR: Point = [-592.6, -248.9]
/** And those of the yard, in which the terrace stands to the east. */
const IN_NW: Point = [-644.3, -267.9], IN_NE: Point = [-624.7, -268.1], IN_SE: Point = [-624.7, -247.1], IN_SW: Point = [-641.4, -242.6]
/** Where the ridges meet. */
const R_NW: Point = [-650.8, -273.1], R_NE: Point = [-612.2, -275.8], R_SW: Point = [-644.3, -238.6], R_SE: Point = [-619.2, -245.6], R_E: Point = [-611.9, -252.8]

export function santaFlorentina(m: Mason): void {
  m.flood = UNLIT
  streets(m)
  yard(m)
  roofs(m)
  annexes(m)
}

interface Row { y0: number; y1: number; w: number; splay?: boolean }
/** A wall by floors: columns of windows with a frame of plaster round each, deep in the brick. */
function rows(m: Mason, l: number, columns: readonly number[], floors: readonly Row[], skip: (column: number, row: number) => boolean = () => false): void {
  columns.forEach((u, i) => floors.forEach(({ y0, y1, w, splay }, k) => {
    if (skip(i, k)) return
    pane(m, u, w, { y0, y1 }, 0.05, late(m, 6))
    closer(m, 1, () => {
      for (const [a, b, c, d] of [[u - w / 2 - 0.22, u + w / 2 + 0.22, y1, y1 + 0.25], [u - w / 2 - 0.22, u + w / 2 + 0.22, y0 - 0.2, y0], [u - w / 2 - 0.22, u - w / 2, y0, y1], [u + w / 2, u + w / 2 + 0.22, y0, y1]] as const) m.box(a, b, c, d, 0, 0.09, TRIM)
      if (splay) m.quad([u - w / 2, y1 + 0.25, 0.1], [u + w / 2, y1 + 0.25, 0.1], [u + w / 2 + 0.5, y1 + 0.95, 0.1], [u - w / 2 - 0.5, y1 + 0.95, 0.1], TRIM)
    })
    closer(m, 2, () => m.railing(u - w / 2, u + w / 2, y0, y1 - y0, 0.08, 0.13, RAIL))
  }))
  closer(m, 1, () => { m.box(0, l, EAVES - 0.35, EAVES - 0.05, 0, 0.22, TRIM); m.box(0, l, EAVES - 0.7, EAVES - 0.35, 0, 0.1, BRICK) })
}

function streets(m: Mason): void {
  // To the north: plaster below and brick above, with the portal towards the corner.
  const north = m.at(NE, NW), PORTAL = north - 13.5, DOOR: Opening = { u: PORTAL, y0: 0.1, y1: 3.9, w: 2.1, arch: 1.05, depth: 0.35, back: WOOD, joinery: WOOD }
  m.wall(0, north, 0, MID, 0, PANEL, [DOOR])
  m.panel(0, north, MID, EAVES, 0, BRICK)
  const free = [1.8, 7, 12.2, 17.4, 22.6, 27.8, 33, north - 19.5, north - 6]
  rows(m, north, free, [{ y0: 1.7, y1: 3.2, w: 1.1, splay: true }, { y0: 6.4, y1: 7.3, w: 1.1 }, { y0: 8.9, y1: 9.7, w: 1.2 }])
  portal(m, PORTAL, DOOR)
  // To the west: a base of stone, the brick, and what was filled with plaster under the eaves.
  const west = m.at(NW, SW)
  m.panel(0, west, 0, 1.5, 0.06, STONE)
  m.panel(0, west, 1.5, EAVES, 0, BRICK)
  closer(m, 1, () => { m.panel(0.6, 14.5, 6.6, 9.9, 0.04, PANEL); for (let i = 0; i < 8; i += 1) m.panel(16.5 + i * 3.6, 18.5 + i * 3.6, 7.6, 9.6, 0.04, PANEL) })
  const spread = Array.from({ length: 10 }, (_, i) => 7.6 + i * 4)
  rows(m, west, spread, [{ y0: 2.1, y1: 3.8, w: 1.05 }, { y0: 5.7, y1: 7.1, w: 0.95 }, { y0: 8.6, y1: 9.2, w: 0.8 }], (i, k) => k === 2 && i > 2)
  m.box(2.6, 4.9, 0, 4.1, 0, 0.12, TRIM)
  m.panel(2.85, 4.65, 0, 3.85, 0.14, WOOD)
  // To the south, two walls in line: rubble, brick, and boxes of plaster between piers.
  for (const [a, b, columns] of [[SW, END, [7, 13.4, 19.8, 26.2]], [END, EAST, [3.4, 9.8]]] as const) {
    const l = m.at(a, b)
    m.box(0, l, 0, 1.3, 0, 0.22, PANEL)
    m.panel(0, l, 1.3, EAVES, 0, BRICK)
    closer(m, 1, () => {
      for (let u = 4; u + 5.6 < l + 1; u += 6.4) {
        const e = Math.min(u + 5.6, l - 0.6)
        m.panel(u, e, 1.6, 4, 0.03, RUBBLE)
        m.panel(u, e, 4.6, 5.9, 0.03, PANEL)
        m.panel(u, e, 6.3, 9.8, 0.03, PANEL)
      }
    })
    rows(m, l, columns, [{ y0: 1.7, y1: 4, w: 1.5 }, { y0: 7, y1: 8.4, w: 1.3 }])
  }
}

/** Of worn stone: an arch between pilasters, and over the cornice the niche of the saint between two scrolls. */
function portal(m: Mason, u: number, door: Opening): void {
  m.surround(door, 0.45, 0, 0.2, STONE, false)
  for (const s of [-1, 1]) m.box(u + s * 2 - 0.3, u + s * 2 + 0.3, 0, 4.9, 0, 0.3, STONE)
  m.box(u - 2.5, u + 2.5, 4.9, 5.35, 0, 0.45, STONE)
  m.box(u - 1, u + 1, 5.35, 8.1, 0, 0.3, STONE)
  closer(m, 1, () => {
    m.box(u - 2.65, u + 2.65, 5.35, 5.55, 0, 0.62, STONE)
    m.box(u - 1.25, u + 1.25, 8.1, 8.4, 0, 0.45, STONE)
    m.pediment(u - 1.25, u + 1.25, 8.4, 0.6, 0.3, 0.3, STONE, STONE)
    m.panel(u - 0.5, u + 0.5, 5.9, 7.7, 0.32, paint(0x5d5348, 'plaster'))
    m.turned(u, 0.42, 5.9, [[0.3, 0], [0.24, 0.5], [0.28, 1], [0.12, 1.25], [0.15, 1.42], [0, 1.6]], WHITE, 7)
    for (const s of [-1, 1]) { m.box(u + s * 2.6 - 0.45, u + s * 2.6 + 0.45, 6.2, 7.9, 0, 0.12, STONE); m.disc(u + s * 1.5, 5.95, 0.4, 0.2, STONE) }
  })
}

function yard(m: Mason): void {
  for (const [a, b] of [[IN_NW, IN_NE], [IN_SW, IN_NW], [IN_SE, IN_SW]] as const) {
    const l = m.at(a, b), n = Math.max(2, Math.round(l / 4.2))
    m.panel(0, l, 0, EAVES, 0, PANEL)
    for (let i = 0; i < n; i += 1) for (const [y0, y1] of [[0.9, 2.9], [5, 6.8], [8.3, 9.4]] as const) pane(m, ((i + 0.5) * l) / n, 1.2, { y0, y1 }, 0.05, late(m, 6))
  }
  // The terrace over two floors to the east, with white beams across, and what is roofed beside it.
  const l = m.at(IN_NE, IN_SE), T = 8.6
  m.panel(0, T, 0, TERRACE + 0.9, 0, PANEL)
  m.back(0, T, TERRACE, TERRACE + 0.9, -0.2, PANEL)
  m.quad([0, TERRACE + 0.9, 0], [T, TERRACE + 0.9, 0], [T, TERRACE + 0.9, -0.2], [0, TERRACE + 0.9, -0.2], PANEL)
  m.panel(T, l, 0, 8.6, 0, PANEL)
  for (const u of [2.2, 6.4, 11, 15, 19]) for (const [y0, y1] of [[0.9, 2.9], [4.4, 6.2]] as const) pane(m, u, 1.2, { y0, y1 }, 0.05, late(m, 6))
  flat(m, WORLD, [[-624.7, -268.1], [-618.6, -268.1], [-618.6, -259.5], [-624.7, -259.5]], TERRACE, RED)
  closer(m, 1, () => { for (let i = 0; i < 4; i += 1) { const z = -266.6 + i * 2.1; WORLD.block(m, -624.6, -618.6, z, z + 0.2, TERRACE + 2.3, TERRACE + 2.5, WHITE); deck(m, WORLD, [-624.6, -618.6, z, z + 0.2], TERRACE + 2.5, WHITE) } for (let i = 0; i < 4; i += 1) WORLD.block(m, -624.65, -624.45, -266.6 + i * 2.1, -266.4 + i * 2.1, TERRACE + 0.9, TERRACE + 2.3, WHITE) })
  // The wings that rise over them, at both ends.
  m.panel(0, m.at([-624.7, -268.1], [-618.6, -268.1]), TERRACE, EAVES, 0, PANEL)
  m.panel(0, m.at([-619.4, -248.6], IN_SE), 8, EAVES, 0, PANEL)
  const w = m.at([-618.6, -268.1], [-618.6, -252.8])
  m.panel(0, w, TERRACE, EAVES, 0, PANEL)
  for (const u of [2.4, 6.2]) pane(m, u, 1.2, { y0: 7.3, y1: 9.4 }, 0.05, late(m, 4))
  // The end of that roof, to the terrace.
  const s = m.at([-618.6, -259.5], [-624.7, -259.5])
  m.quad([0, TERRACE, 0], [s, TERRACE, 0], [s, 8.6, 0], [0, 10.2, 0], PANEL)
  WORLD.slope(m, [[-625.1, 8.5, -259.7], [-625.1, 8.5, -247.1], [-618.6, 10.2, -248.8], [-618.6, 10.2, -259.7]], TILE)
  // A shed against the north side.
  WORLD.block(m, -644.2, -632.9, -267.8, -262.7, 0, 3, PANEL, ['front', 'right'])
  flat(m, WORLD, [[-644.2, -267.8], [-632.9, -267.8], [-632.9, -262.7], [-644.2, -262.7]], 3, RED)
}

function roofs(m: Mason): void {
  const low = ([x, z]: Point): Local => [x, EAVES, z], high = ([x, z]: Point): Local => [x, RIDGE, z]
  const nw: Point = [-658.7, -279.4], ne: Point = [-605.2, -282.7], sw: Point = [-649.3, -232.9], se: Point = [-619.2, -242], e: Point = [-604.8, -252.6]
  const inNW: Point = [-643.8, -267.3], inNE: Point = [-619.1, -267.5], inSE: Point = [-619.2, -249.2], inSW: Point = [-641.1, -243.3], inE: Point = [-619.1, -252.6]
  for (const [a, b, c, d] of [[ne, nw, R_NW, R_NE], [e, ne, R_NE, R_E], [nw, sw, R_SW, R_NW], [sw, se, R_SE, R_SW], [inNW, inNE, R_NE, R_NW], [inSW, inNW, R_NW, R_SW], [inSE, inSW, R_SW, R_SE], [inNE, inE, R_E, R_NE]] as const) WORLD.slope(m, [low(a), low(b), high(c), high(d)], TILE)
  // The gables where two of the wings stop, one to the east and one to the south.
  const g = m.at(END, [-619.4, -248.6])
  m.panel(0, g, 6, EAVES, 0, BRICK)
  m.quad([-0.7, EAVES, 0], [g + 0.6, EAVES, 0], [g / 2, RIDGE, 0], [g / 2, RIDGE, 0], BRICK)
  const s = m.at([-618.6, -252.8], [-605.4, -252.8])
  m.panel(0, s, 6, EAVES, 0, PANEL)
  m.quad([-0.5, EAVES, 0], [s + 0.6, EAVES, 0], [s / 2, RIDGE, 0], [s / 2, RIDGE, 0], PANEL)
  closer(m, 1, () => {
    for (const [a, b] of [[R_NW, R_NE], [R_NE, R_E], [R_NW, R_SW], [R_SW, R_SE]] as const) WORLD.comb(m, high(a), high(b), TILE)
    for (const [a, b] of [[nw, R_NW], [ne, R_NE], [sw, R_SW]] as const) WORLD.comb(m, low(a), high(b), TILE)
    WORLD.block(m, -654.4, -652.6, -271.6, -270.2, EAVES + 0.6, RIDGE + 0.9, BRICK)
    flat(m, WORLD, [[-654.5, -271.7], [-652.5, -271.7], [-652.5, -270.1], [-654.5, -270.1]], RIDGE + 0.9, TILE)
  })
}

/** What closes it to the south east: one slope, a flat roof with a lantern of glass, and a lower house on the end. */
function annexes(m: Mason): void {
  const A = -613.8, SOUTH = 10
  // Along its street the wall of `streets` ends at the eaves; here is what looks to the other sides.
  WORLD.slope(m, [[-619.4, SOUTH + 0.7, -242.4], [A, SOUTH + 0.7, -243.8], [A, 11.6, -252.8], [-619.4, 11.6, -252.8]], TILE)
  const v = m.at([-619.4, -252.8], [-619.4, -248.6])
  m.quad([0, 6, 0], [v, 6, 0], [v, 11.24, 0], [0, 11.6, 0], BRICK)
  m.panel(0, m.at([A, -252.8], [-619.4, -252.8]), 8, 11.6, 0, PANEL)
  flat(m, WORLD, [[A, -252.8], [-605.4, -252.8], [-605.4, -246.1], [A, -244.1]], EAVES, GREY)
  const x = (A - 605.4) / 2, z = -249.4
  WORLD.hipped(m, x - 2.6, x + 2.6, z - 2.2, z + 2.2, EAVES + 0.5, EAVES + 1.9, WHITE, 0)
  WORLD.block(m, x - 2.6, x + 2.6, z - 2.2, z + 2.2, EAVES, EAVES + 0.5, GREY)
  const step = m.at([A, -243.8], [A, -252.8])
  m.quad([0, EAVES, 0], [step, EAVES, 0], [step, 11.6, 0], [0, SOUTH + 0.7, 0], PANEL)
  const east = m.at(EAST, NE)
  m.panel(0, east, 0, EAVES, 0, PANEL)
  const n = 7
  for (let i = 0; i < n; i += 1) for (const [y0, y1] of [[4.6, 6], [8, 9.2]] as const) pane(m, 9 + (i * (east - 11)) / (n - 1), 1.1, { y0, y1 }, 0.05, late(m, 6))
  // The lower house.
  const LOW = 7.4, TOP = 8.9, a: Point = [-605.4, -254.8], b: Point = [-592.3, -255], mid = (LOW + TOP) / 2 + 0.75
  const s = m.at(EAST, FAR)
  m.box(0, s, 0, 1.3, 0, 0.18, PANEL)
  m.panel(0, s, 1.3, LOW, 0, PANEL)
  for (const u of [2, 5, 8, 11]) { pane(m, u, 0.9, { y0: 5.2, y1: 6.7 }, 0.05, late(m, 5)); pane(m, u, 0.8, { y0: 2, y1: 3.4 }, 0.05, late(m, 5)) }
  const t = m.at(FAR, b)
  m.panel(0, t, 0, LOW, 0, PANEL)
  m.quad([0, LOW, 0], [t, LOW, 0], [t / 2, mid, 0], [t / 2, mid, 0], PANEL)
  m.panel(0, m.at(b, a), 0, LOW, 0, PANEL)
  WORLD.slope(m, [[-605.4, LOW - 0.1, -245.6], [-592.2, LOW - 0.1, -248.4], [-592.2, mid, -252], [-605.4, mid, -250.6]], TILE)
  WORLD.slope(m, [[-592.2, LOW - 0.1, -255.4], [-605.4, LOW - 0.1, -255.2], [-605.4, mid, -250.6], [-592.2, mid, -252]], TILE)
}
