/**
 * The front of Santo Domingo over the theatre's square: golden limestone, three
 * doors between fluted pilasters, and over them an altarpiece under a pediment
 * whose shoulders fall in two curves. Measured on photographs of the square.
 */
import { type Mason, type Opening, paint } from './mason'
import { bow, closer, curtain, Frame, strip } from './santoDomingoKit'
import { PALE, VOID } from './santoDomingoTowers'
import { weathered } from './weather'

const GOLD = paint(0xcfa66c), DEEP = paint(0xb98d56), DRESSED = paint(0xd6b27c), PLINTH = paint(0xb09a7c), DOOR = paint(0x4a2d1a, 'wood'), STUD = paint(0x2a2320, 'metal')
/** The first order's crown, the foot of the pediment, and half the width of the body between the shoulders. */
const ORDER = 7.5, ENTABLATURE = 15.3, HALF = 5.4

/** From the altarpiece down to the end of the front, left to right as it is seen. */
function shoulder(c: number, s: number, end: number): (readonly [number, number])[] {
  const line = Array.from({ length: 10 }, (_, i): readonly [number, number] => { const t = i / 9; return [c + s * (HALF + t * (end - HALF)), 10.6 + 4.2 * (1 - t) ** 2.2] })
  return s < 0 ? line.reverse() : line
}

export function west(m: Mason): void {
  const f = new Frame([-151.5, -319.4], [-146.3, -299.4]), l = f.length, c = l / 2, at = (o: number): number => c + o
  f.stand(m, 'front', 0, l, -1, 0)
  m.flood = { colour: [1, 0.76, 0.46], from: [0, 8.2], reach: 6 }
  m.weather = { cell: 1.8, at: weathered({ lamps: [-9.7, -7.4, -2.3, 2.3, 7.4, 9.7].map(at), levels: [0, 8.2], ledges: [ORDER, ENTABLATURE - 0.1, 18.5], dirt: 1 }) }
  // --- The doors and the order that holds them ---
  const main: Opening = { u: c, y0: 0.3, y1: 5.8, w: 3.1, arch: 1.55, depth: 0.95, back: DOOR, joinery: null }, sides = [-6.1, 6.1].map((o): Opening => ({ u: at(o), y0: 0.3, y1: 4.8, w: 2.4, arch: 1.2, depth: 0.7, back: DOOR, joinery: null }))
  const niches = [-3.35, 3.35].map((o): Opening => ({ u: at(o), y0: 2.6, y1: 5, w: 0.95, arch: 0.47, depth: 0.45, back: DEEP, joinery: null }))
  m.wall(0, l, 0, ORDER, 0, GOLD, [main, ...sides, ...niches])
  m.box(0, l, 0, 0.3, 0, 0.5, PLINTH)
  for (const o of [main, ...sides]) {
    const half = o.w / 2, spring = o.y1 - o.arch!, deep = -o.depth!
    m.arch(o.u, spring, half, o.arch!, 0.34, 0, 0.16, DRESSED)
    for (const s of [-1, 1]) {
      const u = o.u + s * (half + 0.17)
      closer(m, 1, () => { m.box(u - 0.17, u + 0.17, 0.3, spring, 0, 0.14, DRESSED); m.mould(u - 0.22, u + 0.22, spring - 0.1, [[0.14, 0], [0.24, 0.08], [0, 0.18]], DRESSED) })
    }
    m.box(o.u - 0.2, o.u + 0.2, o.y1 - 0.05, o.y1 + 0.6, 0, 0.26, DRESSED)
    // The leaves: a joint down the middle, rails and rows of studs.
    m.box(o.u - 0.04, o.u + 0.04, 0.3, o.y1 - 0.1, deep, deep + 0.05, STUD)
    const least = m.least
    m.least = 1
    for (let y = 0.8; y < spring; y += 0.62) {
      m.box(o.u - half, o.u + half, y, y + 0.05, deep, deep + 0.04, STUD)
      for (let u = -half + 0.25; u < half; u += 0.42) m.box(o.u + u - 0.05, o.u + u + 0.05, y + 0.28, y + 0.38, deep, deep + 0.07, STUD)
    }
    m.least = least
  }
  for (const o of niches) { m.arch(o.u, o.y1 - 0.47, 0.47, 0.47, 0.16, 0, 0.1, DRESSED); m.box(o.u - 0.62, o.u + 0.62, 2.4, 2.6, 0, 0.24, DRESSED); m.relief(o.u, 5.85, 1.2, 0.6, 0.02, DRESSED, 10) }
  const piers = [-9.75, -8.05, -4.35, -2.4, 2.4, 4.35, 8.05, 9.75].map(at)
  for (const u of piers) {
    m.box(u - 0.35, u + 0.35, 1.75, ORDER, 0, 0.2, DRESSED)
    closer(m, 1, () => { m.box(u - 0.46, u + 0.46, 0.3, 1.75, 0, 0.36, DRESSED); m.pilaster(u, 0.7, 1.75, ORDER, 0, 0.22, DRESSED, 0.85) })
    for (const e of [-0.2, -0.07, 0.07, 0.2]) m.box(u + e - 0.022, u + e + 0.022, 2.3, ORDER - 1.1, 0.215, 0.23, DEEP, 0.5)
  }
  m.wall(0, l, ORDER, 8.2, 0.1, DRESSED)
  m.cornice(-0.2, l + 0.2, 7.85, 0.55, 0.75, DRESSED, 0.1)
  closer(m, 1, () => {
    for (const u of piers) m.box(u - 0.44, u + 0.44, ORDER, 8, 0.1, 0.32, DRESSED)
    for (let u = 0.1; u < l; u += 0.46) m.box(u, u + 0.22, 7.98, 8.12, 0.1, 0.55, DRESSED)
  })
  // --- Over it: the altarpiece, a window at each side, and the shoulders ---
  const niche: Opening = { u: c, y0: 9.4, y1: 12.5, w: 1.5, arch: 0.75, depth: 0.6, back: DEEP, joinery: null }, panes = [-3.7, 3.7].map((o): Opening => ({ u: at(o), y0: 9.7, y1: 11.9, w: 1.2, joinery: null }))
  m.wall(at(-HALF), at(HALF), 8.2, ENTABLATURE, 0, GOLD, [niche, ...panes])
  closer(m, 1, () => { for (const o of panes) { m.surround(o, 0.24, 0, 0.12, DRESSED); m.pediment(o.u - 0.95, o.u + 0.95, 12.3, 0.5, 0.02, 0.26, DRESSED, GOLD) } })
  for (const s of [-1, 1]) {
    m.pilaster(at(s * 1.35), 0.42, 9.1, 12.7, 0, 0.3, DRESSED, 0.5)
    m.pilaster(at(s * 2.35), 0.5, 8.5, ENTABLATURE, 0, 0.2, DRESSED, 0.75)
    m.pilaster(at(s * 5), 0.62, 8.5, ENTABLATURE, 0, 0.2, DRESSED, 0.75)
    m.statue(at(s * 0.42), 9.45, -0.18, 1.35, PALE)
  }
  m.statue(c, 10.2, -0.34, 1.85, PALE)
  m.box(at(-1.75), at(1.75), 8.75, 9.1, 0, 0.34, DRESSED)
  m.arch(c, 11.75, 0.75, 0.75, 0.24, 0, 0.18, DRESSED)
  m.mould(at(-1.75), at(1.75), 12.75, [[0, 0], [0.3, 0.1], [0.4, 0.3], [0, 0.36]], DRESSED)
  closer(m, 1, () => m.arms(c, 14.1, 1.7, 1.9, 0.06, DRESSED))
  m.wall(at(-HALF), at(HALF), ENTABLATURE, 16.1, 0.06, DRESSED)
  m.cornice(at(-HALF) - 0.3, at(HALF) + 0.3, 15.85, 0.55, 0.7, DRESSED, 0.06)
  closer(m, 1, () => { for (let u = at(-HALF); u < at(HALF); u += 0.46) m.box(u, u + 0.22, 15.95, 16.1, 0.06, 0.5, DRESSED) })
  m.pediment(at(-HALF) - 0.45, at(HALF) + 0.45, 16.4, 2.7, 0.06, 0.6, DRESSED, GOLD)
  m.disc(c, 17.4, 0.48, 0.1, VOID)
  m.ring(c, 17.4, 0.48, 0.2, 0.08, 0.2, DRESSED)
  for (const s of [-1, 1]) {
    const line = shoulder(c, s, l / 2), u = at(s * 7.9), pane: Opening = { u, y0: 8.9, y1: 10.05, w: 1.15, joinery: null }
    m.wall(line[0]![0], line[9]![0], 8.2, 10.6, 0, GOLD, [pane])
    m.surround(pane, 0.2, 0, 0.1, DRESSED)
    bow(m, u, 10.3, 0.95, 0.35, 0, 0.26, DRESSED)
    curtain(m, line, 10.55, 0, GOLD)
    strip(m, line, 0.3, -0.7, 0.28, DRESSED)
    m.box(at(s * 9.95) - 0.34, at(s * 9.95) + 0.34, 10.7, 11.7, -0.5, 0.24, DRESSED)
    m.turned(at(s * 9.95), -0.14, 11.7, [[0.3, 0], [0.16, 0.16], [0.34, 0.5], [0.3, 0.85], [0.1, 1.15], [0.16, 1.35], [0, 1.6]], DRESSED, 9)
  }
  m.weather = null
  // The cross, and the back of it all, which the air sees over the chapels.
  m.box(c - 0.07, c + 0.07, 19, 20.6, 0.1, 0.24, STUD)
  m.box(c - 0.42, c + 0.42, 19.95, 20.08, 0.1, 0.24, STUD)
  m.flood = { colour: [0.5, 0.36, 0.22], from: [8], reach: 8 }
  f.stand(m, 'back', 0, l, -0.7, 0)
  m.panel(at(-HALF), at(HALF), 8, 16.4, 0, GOLD)
  m.quad([at(-HALF - 0.4), 16.4, 0], [at(HALF + 0.4), 16.4, 0], [c, 19, 0], [c, 19, 0], GOLD)
  for (const s of [-1, 1]) curtain(m, shoulder(c, s, l / 2), 8, 0, GOLD)
}
