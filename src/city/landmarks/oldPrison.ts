/**
 * The old prison of 1929 on the avenue Primo de Rivera, now a public garden with its
 * buildings in it: the pavilion at the entrance, of pale brick and boxes of masonry
 * round a yard, and behind it the arms that meet at the watch tower. Plans are off the
 * cadastre and the aerial photograph; the height of the eaves and the ridges keeps the
 * proportion of the elevation its architects published. The tower is as they are to
 * rebuild it, and which walls are left is told by the works; the windows of the arms
 * and the height of the low naves are a guess.
 */
import { type Mason, type Opening, paint, type Paint, type Point } from './mason'
import { grid, late, pane, UNLIT } from './publicKit'
import { closer, Frame, type Four, type Local } from './santoDomingoKit'

const BRICK = paint(0xb98f63, 'brick'), STONE = paint(0x9d9585, 'ashlar'), TILE = paint(0x9a6547, 'tile'), WOOD = paint(0x3a2418, 'wood'), IRON = paint(0x1d1d1f, 'iron'), PLAIN = paint(0xb7a078, 'plaster'), BASE = paint(0x8f897d, 'ashlar'), BLACK = paint(0x24272b, 'plaster'), SLAT = paint(0x5b6168, 'plaster')

/** The avenue, from the west; `d` is negative towards the prison. */
const f = new Frame([-348.6, -844.5], [-311.9, -854.9])
const LONG = 38.15, EAVES = 9.3, RIDGE = 11.5, BAND = 4.6
type Box = readonly [u0: number, u1: number, d0: number, d1: number]

export function oldPrison(m: Mason): void {
  m.flood = UNLIT
  pavilion(m)
  arms(m)
  tower(m)
  walls(m)
}

/** A slope of black slats, from its foot (left, right) to its top (right, left). They are told steeper than they are, for no snow to stay on them but on the gutter at their foot. */
function slats(m: Mason, [a, b, c, d]: Four, courses: number): void {
  const STEEP = 0.33, between = (p: Local, q: Local, t: number, up: number): Local => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + up, p[2] + (q[2] - p[2]) * t]
  const course = (from: number, to: number, up: number): Four => [between(a, d, from, up), between(b, c, from, up), between(b, c, to, up), between(a, d, to, up)]
  f.slope(m, [a, b, c, d], BLACK, 0.5, STEEP)
  closer(m, 1, () => {
    for (let k = 1; k < courses; k += 1) f.slope(m, course(k / courses, (k + 0.62) / courses, 0.07), SLAT, 0.5, STEEP)
    f.slope(m, course(0, 0.55 / courses, 0.09), SLAT)
  })
}

/** Two slopes on a nave; each end is a hip, a gable, or goes in under something else. */
function covered(m: Mason, [u0, u1, d0, d1]: Box, eaves: number, ridge: number, along: 'u' | 'd', ends: readonly ['hip' | 'gable' | 'none', 'hip' | 'gable' | 'none'], wall: Paint, hip: Paint = TILE, over = 0.5): void {
  // As if it always ran along `d`: `s` is the way across and `t` the way along.
  const [s0, s1, t0, t1] = along === 'd' ? [u0, u1, d0, d1] : [d0, d1, u0, u1], mid = (s0 + s1) / 2, half = (s1 - s0) / 2, drop = (over * (ridge - eaves)) / half, low = eaves - drop
  const spot = (s: number, y: number, t: number): Local => (along === 'd' ? [s, y, t] : [t, y, s]), a = ends[0] === 'hip' ? half : 0, b = ends[1] === 'hip' ? half : 0, o0 = ends[0] === 'none' ? 0 : over, o1 = ends[1] === 'none' ? 0 : over
  const r0 = t0 + a - (a ? 0 : o0), r1 = t1 - b + (b ? 0 : o1)
  for (const [s, e] of [[s0, -over], [s1, over]] as const) f.slope(m, [spot(s + e, low, t0 - o0), spot(s + e, low, t1 + o1), spot(mid, ridge, r1), spot(mid, ridge, r0)], TILE)
  ends.forEach((end, k) => {
    const t = k ? t1 : t0, out = k ? over : -over
    const four: Four = [spot(s0 - over, low, t + out), spot(s1 + over, low, t + out), spot(mid, ridge, k ? r1 : r0), spot(mid, ridge, k ? r1 : r0)]
    if (end === 'hip') { if (hip === TILE) f.slope(m, four, TILE); else slats(m, four, 14) }
    if (end === 'gable') { const l = f.stand(m, along === 'd' ? (k ? 'front' : 'back') : k ? 'right' : 'left', u0, u1, d0, d1); m.quad([0, eaves, 0], [l, eaves, 0], [l / 2, ridge, 0], [l / 2, ridge, 0], wall) }
  })
  closer(m, 1, () => {
    f.comb(m, spot(mid, ridge, r0), spot(mid, ridge, r1), TILE)
    ends.forEach((end, k) => { if (end === 'hip') for (const s of [s0 - over, s1 + over]) f.comb(m, spot(s, low, k ? t1 + over : t0 - over), spot(mid, ridge, k ? r1 : r0), TILE) })
  })
}

/** One of the fronts of the pavilion: an arched window with its bars under a square one, and masonry between the piers of brick. */
function front(m: Mason, l: number, d: number, columns: readonly number[], door = -1): void {
  const low = columns.map((u, i): Opening => ({ u, y0: i === door ? 0.1 : 1.5, y1: 3.3, w: 1.5, arch: 0.35, depth: 0.35, joinery: i === door ? WOOD : IRON })), high = columns.map((u): Opening => ({ u, y0: 5.9, y1: 8.1, w: 1.3, depth: 0.3, joinery: IRON }))
  m.wall(0, l, 0, BAND, d, BRICK, low)
  m.wall(0, l, BAND, EAVES, d, BRICK, high)
  m.box(0, l, 0, 0.9, d, d + 0.12, BASE)
  m.panel(0, l, BAND - 0.1, BAND + 0.5, d + 0.05, STONE)
  m.box(0, l, EAVES - 0.45, EAVES - 0.1, d, d + 0.3, BRICK)
  closer(m, 1, () => {
    // The boxes of masonry, that leave a frame of brick round every opening.
    const edges = [0, ...columns, l]
    for (let i = 0; i + 1 < edges.length; i += 1) {
      const a = edges[i]! + (i ? 1.05 : 0.45), b = edges[i + 1]! - (i + 2 < edges.length ? 1.05 : 0.45)
      if (b - a > 0.4) for (const [y0, y1] of [[1.2, 4.1], [5.5, 8.4]] as const) m.panel(a, b, y0, y1, d + 0.04, STONE)
    }
  })
  closer(m, 2, () => {
    for (const o of low) if (o.y0 > 1) for (const e of [-0.45, -0.15, 0.15, 0.45]) m.box(o.u + e - 0.02, o.u + e + 0.02, o.y0, o.y1 + 0.2, d - 0.12, d - 0.08, IRON)
    for (let u = 0.3; u < l - 0.2; u += 0.55) m.box(u - 0.12, u + 0.12, EAVES - 0.75, EAVES - 0.45, d, d + 0.18, BRICK)
  })
}

function pavilion(m: Mason): void {
  const U = [0, 12.2, 26.05, LONG] as const, BACK = -22.8, spread = (l: number, n: number): number[] => Array.from({ length: n }, (_, i) => ((i + 0.5) * l) / n)
  for (const [a, b] of [[U[0], U[1]], [U[2], U[3]]] as const) { const l = f.stand(m, 'front', a, b, BACK, 0); front(m, l, 0, spread(l, 3)) }
  for (const [side, a, b] of [['left', U[0], U[1]], ['right', U[2], U[3]]] as const) { const l = f.stand(m, side, a, b, BACK, 0); front(m, l, 0, spread(l, 7), side === 'right' ? 2 : -1) }
  // Between the wings, a step back: a window on each side of the gate.
  const l = f.stand(m, 'front', U[1], U[2], -7.4, -1.2), c = 6.9
  front(m, l, 0, [2.2, l - 2.2])
  gate(m, c)
  for (const [side, a, b] of [['right', U[0], U[1]], ['left', U[2], U[3]]] as const) m.panel(0, f.stand(m, side, a, b, -1.2, 0), 0, EAVES, 0, BRICK)
  const w = f.stand(m, 'back', 0, LONG, BACK, 0)
  m.panel(0, w, 0, EAVES, 0, BRICK)
  m.panel(0, w, BAND - 0.1, BAND + 0.5, 0.05, STONE)
  for (const u of [w * 0.3, w * 0.7]) pane(m, u, 1.1, { y0: 6.4, y1: 7.6 }, 0.05, late(m, 6))
  // The yard, from above.
  const yard: Box = [U[1], U[2], -14.3, -7.4]
  for (const [side, u0, u1, d0, d1] of [['front', yard[0], yard[1], -30, yard[2]], ['back', yard[0], yard[1], yard[3], 0], ['right', 0, yard[0], yard[2], yard[3]], ['left', yard[1], LONG, yard[2], yard[3]]] as const) {
    const s = f.stand(m, side, u0, u1, d0, d1)
    m.panel(0, s, 0, EAVES, 0, PLAIN)
    for (const u of [s * 0.25, s * 0.75]) pane(m, u, 1.6, { y0: 5.6, y1: 8 }, 0.05, late(m, 3))
  }
  // Roofs: the hips of the two wings over the avenue are of black slats, and so is a strip behind the yard.
  covered(m, [U[1] - 4, U[2] + 4, -7.4, -1.2], EAVES, EAVES + 1.25, 'u', ['none', 'none'], BRICK)
  covered(m, [U[1] - 4, U[2] + 4, BACK, -14.3], EAVES, EAVES + 1.65, 'u', ['none', 'none'], BRICK)
  for (const [a, b] of [[U[0], U[1]], [U[2], U[3]]] as const) covered(m, [a, b, BACK, 0], EAVES, RIDGE, 'd', ['hip', 'hip'], BRICK, SLAT)
  for (const [d, s] of [[BACK, -1], [-14.3, 1]] as const) slats(m, [[17, EAVES - 0.02, d + s * 0.4], [20.4, EAVES - 0.02, d + s * 0.4], [20.4, EAVES + 1.8, (BACK - 14.3) / 2], [17, EAVES + 1.8, (BACK - 14.3) / 2]], 8)
}

/** The gate: an arch of dark wood between two piers, the arms of the town over it, and its pediment. */
function gate(m: Mason, c: number): void {
  const half = 2.5, d = 0.02
  m.wall(c - half, c + half, 0, EAVES + 0.3, 0.3, BRICK, [{ u: c, y0: 0.05, y1: 3.9, w: 2.6, arch: 1.3, depth: 0.25, joinery: WOOD, back: WOOD }])
  for (const s of [-1, 1]) { m.box(c + s * 2.05 - 0.45, c + s * 2.05 + 0.45, 0, EAVES - 0.4, 0.3, 0.5, STONE); m.quad([c + s * half, 0, s < 0 ? d : 0.3], [c + s * half, 0, s < 0 ? 0.3 : d], [c + s * half, EAVES + 0.3, s < 0 ? 0.3 : d], [c + s * half, EAVES + 0.3, s < 0 ? d : 0.3], BRICK) }
  m.pediment(c - half - 0.25, c + half + 0.25, EAVES + 0.3, 1.3, 0.3, 0.3, STONE, BRICK)
  m.quad([c + half + 0.25, EAVES + 0.3, 0.28], [c - half - 0.25, EAVES + 0.3, 0.28], [c, EAVES + 1.6, 0.28], [c, EAVES + 1.6, 0.28], BRICK)
  closer(m, 1, () => { m.arch(c, 2.6, 1.3, 1.3, 0.4, 0.3, 0.42, STONE, 10); m.arms(c, 5.3, 1.5, 2, 0.34, STONE) })
}

/** The naves of the prison itself: two rows of small barred windows on plain walls. */
function arms(m: Mason): void {
  const E = 9.6, R = 13.2, HIGH = [{ y0: 2.2, y1: 3.4 }, { y0: 6.3, y1: 7.6 }], LOW = [{ y0: 1.6, y1: 3 }]
  const nave = (box: Box, eaves: number, ridge: number, along: 'u' | 'd', ends: Parameters<typeof covered>[5], faces: readonly ('front' | 'right' | 'back' | 'left')[]): void => {
    for (const side of faces) {
      const l = f.stand(m, side, ...box), tall = eaves > 8
      m.panel(0, l, 0, eaves, 0, PLAIN)
      m.panel(0, l, 0, 0.8, 0.05, BASE)
      if (tall) closer(m, 1, () => m.panel(0, l, 4.6, 4.95, 0.05, BRICK))
      grid(m, { from: 0.6, to: l - 0.6, columns: Math.max(2, Math.round(l / 3.6)), w: tall ? 0.95 : 1.2, rows: tall ? HIGH : LOW, sill: BRICK, one: 9 })
    }
    covered(m, box, eaves, ridge, along, ends, PLAIN)
  }
  nave([9.5, 28.9, -67, -38], E, R, 'd', ['none', 'hip'], ['left', 'right', 'front'])
  nave([-5.5, 14.5, -82.5, -65.8], E, R - 0.4, 'u', ['gable', 'none'], ['front', 'back', 'left'])
  nave([24, 44.4, -82.5, -65.8], E, R - 0.4, 'u', ['none', 'gable'], ['front', 'back', 'right'])
  nave([10.5, 27.7, -102.4, -79], E, R - 0.3, 'd', ['gable', 'none'], ['left', 'right', 'back'])
  nave([-11.9, 9.6, -47.9, -37.5], 5.6, 7.5, 'u', ['hip', 'none'], ['front', 'back', 'left'])
  nave([28.8, 49.7, -48, -37.4], 5.6, 7.5, 'u', ['none', 'hip'], ['front', 'back', 'right'])
  nave([10.8, 27.5, -38.2, -28.4], 5, 6.6, 'u', ['hip', 'hip'], ['front', 'left', 'right'])
  nave([-11.5, 50.1, -110.8, -102.2], 4.8, 6.5, 'u', ['hip', 'hip'], ['front', 'back', 'left', 'right'])
}

/** Where the arms meet: eight walls with a window in each, and their roof of eight slopes. */
function tower(m: Mason): void {
  const ring: readonly Point[] = [[13.3, -77], [13.3, -71.2], [16.3, -68.1], [22, -68.2], [25.3, -71.2], [25.2, -76.9], [22.1, -80], [16.4, -80]], C: Point = [19.3, -74.1], TOP = 15.8
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, l = m.at(f.at(...a), f.at(...b)), out = ([u, d]: Point): Local => [C[0] + (u - C[0]) * 1.08, TOP - 0.1, C[1] + (d - C[1]) * 1.08]
    m.panel(0, l, 9, TOP, 0, PLAIN)
    m.panel(0, l, TOP - 0.4, TOP, 0.08, BRICK)
    pane(m, l / 2, 1.7, { y0: 13.4, y1: 15 }, 0.05, late(m, 3))
    f.slope(m, [out(a), out(b), [C[0], 18, C[1]], [C[0], 18, C[1]]], TILE)
  })
}

/** What is left of the wall of the precinct, with its sentry box on the corner, and the rows of black blades that stand where the rest of it ran. */
function walls(m: Mason): void {
  const TALL = 6
  for (const [u0, u1, d0, d1] of [[-16.5, -15.9, -113.4, -84], [-15.9, 13, -113.4, -112.8]] as const) {
    f.block(m, u0, u1, d0, d1, 0, TALL, PLAIN)
    m.slab([f.at(u0, d1), f.at(u1, d1), f.at(u1, d0), f.at(u0, d0)], TALL, BASE)
  }
  m.at(f.at(0, 0), f.at(1, 0))
  m.turned(-16.2, -113.1, TALL - 1.4, [[0.3, 0], [1.25, 1.4], [1.25, 3.7], [1.5, 3.7], [0, 5]], PLAIN, 10)
  closer(m, 1, () => {
    for (const [u0, u1] of [[-13, -1.4], [39.6, 51]] as const) for (let u = u0; u < u1; u += 0.9) f.block(m, u - 0.05, u + 0.05, -24.4, -23.9, 0, 3.4, IRON)
  })
}
