/** The yard before Santa Clara: the gate towards Alfonso X with its saint and its arms, the railing over the street and the cross in the middle. */
import { hedge, lit } from './conventKit'
import { type Mason, paint, type Point, RAIL } from './mason'
import { closer, curtain, Frame, strip } from './santoDomingoKit'

const RENDER = paint(0xd2b496, 'plaster'), COPING = paint(0xbba488), WOOD = paint(0x3e2415, 'wood'), IRONWORK = paint(0x17181b, 'metal'), LAMP = paint(0xffc890, 'glow'), EARTH = paint(0xa89478), PALE = paint(0xe3dccd)

/** A lantern of the old town on its arm. */
export function conventLantern(m: Mason, u: number, y: number): void {
  closer(m, 1, () => {
    m.box(u - 0.03, u + 0.03, y - 0.3, y - 0.24, 0.1, 0.75, IRONWORK)
    m.turned(u, 0.62, y - 0.2, [[0.07, 0], [0.2, 0.55]], LAMP, 6)
    m.turned(u, 0.62, y + 0.35, [[0.25, 0], [0.14, 0.14], [0.05, 0.24], [0, 0.34]], IRONWORK, 6)
  })
}

export function yard(m: Mason): void {
  m.flood = { colour: [0.95, 0.72, 0.46], from: [0], reach: 4.5 }
  const south: Point = [-134.3, -383.6], north: Point = [-133.9, -391]
  gate(m, new Frame(south, north))
  // A stretch of wall ties the gate to the corner of the tower.
  const tie = new Frame(north, [-135.6, -393])
  for (const side of ['front', 'back'] as const) { const l = tie.stand(m, side, 0, tie.length, -0.4, 0); m.panel(0, l, 0, 3.1, 0, RENDER); m.box(-0.05, l + 0.05, 3.1, 3.26, -0.45, 0.06, COPING) }
  // --- Towards the street of Santa Clara: a low wall, and iron on it ---
  const rail = new Frame([-148.7, -379.4], [-134.5, -383.2]), n = 6
  for (const side of ['front', 'back'] as const) { const l = rail.stand(m, side, 0, rail.length, -0.36, 0); m.panel(0, l, 0, 0.82, 0, RENDER); if (side === 'front') m.box(0, l, 0.82, 0.94, -0.42, 0.06, COPING) }
  rail.stand(m, 'front', 0, rail.length, -0.36, 0)
  m.panel(0, rail.length, 0.94, 2.25, -0.18, RAIL, 0.2)
  closer(m, 1, () => { for (let i = 0; i <= n; i += 1) { const u = Math.min(rail.length - 0.05, Math.max(0.05, (i * rail.length) / n)); m.box(u - 0.035, u + 0.035, 0.94, 2.4, -0.215, -0.145, IRONWORK) } })
  // The ground of the yard, its beds and the cross.
  m.flood = { colour: [0.5, 0.4, 0.28], from: [0], reach: 4 }
  m.slab([[-148.8, -391.6], [-135.4, -391.9], [-134.5, -391], [-134.6, -383.4], [-148.7, -379.7]], 0.03, EARTH, 0.72)
  const f = new Frame([-148.7, -379.4], [-134.7, -379.8])
  for (const [u0, u1, d0, d1] of [[0.5, 4.2, -5, -3.6], [9, 12.6, -8.6, -7.2], [0.5, 3.6, -11.4, -10.4]] as const) hedge(m, f, u0, u1, d0, d1, 0.8)
  const [x, z] = f.at(7.4, -6.2)
  m.at([x, z], [x + 1, z])
  m.turned(0, 0, 0, [[0.75, 0], [0.75, 0.22], [0.5, 0.24], [0.5, 0.5], [0.2, 0.55], [0.14, 0.9]], PALE, 8)
  m.box(-0.11, 0.11, 0.9, 3.1, -0.11, 0.11, PALE)
  m.box(-0.6, 0.6, 2.25, 2.47, -0.1, 0.1, PALE)
}

/** Rendered masonry, a shoulder at each side that climbs to a round head: in it the saint, open to the sky, and under her the arms. */
function gate(m: Mason, f: Frame): void {
  const wide = f.length, c = wide / 2, deep = 1.15, half = 1.5
  const line: Point[] = [[0, 4.35], [c - 2.8, 4.5], [c - 2.65, 4.75], [c - 1.95, 6.05], [c - 1.95, 6.4], [c - half, 6.45], ...Array.from({ length: 7 }, (_, i): Point => { const a = Math.PI * (1 - (i + 1) / 8); return [c + Math.cos(a) * half, 6.45 + Math.sin(a) * 0.62] }), [c + half, 6.45], [c + 1.95, 6.4], [c + 1.95, 6.05], [c + 2.65, 4.75], [c + 2.8, 4.5], [wide, 4.35]]
  for (const side of ['front', 'back'] as const) {
    f.stand(m, side, 0, wide, -deep, 0)
    lit(m, wide, [0], [3, 6.2], 2.6, 1.8, 0.9)
    m.wall(0, wide, 0, 3.1, 0, RENDER, [{ u: c, y0: 0, y1: 2.85, w: 2.5, depth: 0.5, back: WOOD, joinery: null }])
    m.wall(c - 1.95, c + 1.95, 3.1, 4.75, 0, RENDER)
    curtain(m, line.filter(([u]) => u <= c - 1.95 && u >= 0).slice(0, 4), 3.1, 0, RENDER)
    curtain(m, line.filter(([u]) => u >= c + 1.95).slice(-4), 3.1, 0, RENDER)
    m.wall(c - 1.95, c + 1.95, 4.75, 6.4, 0, RENDER, [{ u: c, y0: 4.85, y1: 6.3, w: 0.95, arch: 0.47, depth: 0.5, back: paint(0x1c2436, 'plaster'), joinery: null }])
    curtain(m, line.slice(5, -5), 6.4, 0, RENDER)
    m.box(0, wide, 0, 0.5, 0, 0.06, COPING)
  }
  m.weather = null
  for (const s of ['left', 'right'] as const) { const l = f.stand(m, s, 0, wide, -deep, 0); m.panel(0, l, 0, 4.35, 0, RENDER) }
  f.stand(m, 'front', 0, wide, -deep, 0)
  strip(m, line, 0.17, -deep - 0.14, 0.16, COPING)
  closer(m, 1, () => {
    m.box(c - 0.75, c + 0.75, 3.15, 4.6, 0, 0.05, COPING)
    m.disc(c, 3.85, 0.5, 0.1, COPING, 0.5, 14)
    m.box(c - 0.6, c + 0.6, 4.72, 4.86, 0, 0.16, COPING)
    m.statue(c, 4.86, -0.1, 1.2, COPING)
    // The volutes where the slope starts.
    for (const s of [-1, 1]) m.turned(c + s * 2.72, 0.02, 4.55, [[0.2, 0], [0.24, 0.12], [0.2, 0.24], [0, 0.24]], COPING, 8)
  })
  closer(m, 2, () => m.arms(c, 3.2, 0.9, 1.35, 0.05, COPING))
}
