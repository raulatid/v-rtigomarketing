/**
 * The museum of science and water, in what were the tanks of the city's old
 * waterworks: one low storey, painted all round in blues and greens, and on its
 * roof a row of saw teeth between two of round skylights. The plan is the
 * aerial photograph's; the mural is only its colours, one to each bay.
 */
import { GLASS, type Mason, paint, type Point } from './mason'
import { light } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const PAINTED = [0x3d7da6, 0x5aa3b8, 0x2f6390, 0x67a58c, 0x82b6c0].map((hex) => paint(hex, 'plaster')), RIM = paint(0xcbbd9f, 'plaster'), GREY = paint(0x7f827c, 'plaster'), WHITE = paint(0xdedcd4, 'plaster'), STONE = paint(0xb89f7c, 'ashlar'), LIGHT = paint(0xe6e8e8, 'plaster')
const f = new Frame([-453, 446], [-425, 472]), W = 38.2, DEEP = -56, TOP = 4.5

/** Its foot, that nobody walks through. */
export const AGUA: readonly Point[] = ([[0, 0], [W, 0], [W, DEEP], [0, DEEP]] as const).map(([u, d]) => f.at(u, d))

export function agua(m: Mason): void {
  m.weather = null
  m.flood = { colour: [0.62, 0.55, 0.42], from: [0], reach: 3.6 }
  for (const side of ['front', 'left', 'back', 'right'] as const) {
    const l = f.stand(m, side, 0, W, DEEP, 0), n = Math.round(l / 3.2), step = l / n
    if (side === 'right') m.panel(0, l, 0, TOP, 0, STONE)
    else for (let i = 0; i < n; i += 1) {
      const u = i * step, p = PAINTED[(i * 3 + (i >> 1)) % 5]!
      m.panel(u, u + step, 0, TOP, 0, p)
      closer(m, 1, () => { light(m, u + step / 2, 1, 1.5, 3, 4); m.box(u - 0.17, u + 0.17, 0, TOP, 0, 0.12, PAINTED[(i * 2 + 1) % 5]!) })
    }
    m.box(0, l, TOP, TOP + 0.4, -0.3, 0.12, side === 'right' ? STONE : RIM)
    m.quad([l, TOP, -0.3], [0, TOP, -0.3], [0, TOP + 0.4, -0.3], [l, TOP + 0.4, -0.3], RIM)
  }
  const y = TOP + 0.02, flat = (d0: number, d1: number, p: typeof GREY): void => f.slope(m, [[0.2, y, d0], [W - 0.2, y, d0], [W - 0.2, y, d1], [0.2, y, d1]], p, 0.5, 0.6)
  flat(-0.2, -23.4, GREY)
  flat(-23.4, -41.4, WHITE)
  flat(-41.4, DEEP + 0.2, GREY)
  // The teeth lie askew to the walls: glass to the north, and a white slope down to the foot of the next.
  for (let k = 0; k < 5; k += 1) {
    const at = (s: number, d: number): number => Math.min(W - 0.3, s + k * 5.97 + (d ? 10.8 : 0)), a = at(1.8, 0), b = at(1.8, 1), c = at(7.3, 1), e = at(7.3, 0)
    f.slope(m, [[a, y + 1.5, -23.4], [b, y + 1.5, -34.4], [c, y + 0.05, -34.4], [e, y + 0.05, -23.4]], WHITE)
    const l = m.at(f.at(b, -34.4), f.at(a, -23.4))
    m.panel(0, l, y, y + 1.5, 0, GLASS, 0.35)
  }
  closer(m, 1, () => { for (const d of [-13.3, -46.5]) for (let i = 0; i < 6; i += 1) { const u = 8 + i * 4.6; m.at(f.at(u, d), f.at(u + 1, d)); m.turned(0, 0, y, [[0.85, 0], [0.85, 0.35], [0.5, 0.62], [0, 0.72]], LIGHT, 8) } })
}
