/**
 * The Almodóvar palace: a low floor of stone and two of pale brick behind their
 * balconies, and over the door two wild men with clubs who have guarded it for
 * three centuries. Its roofs go round a court, as the aerial photograph has them.
 */
import { boss, limb } from './carving'
import { facade, type Skin } from './facade'
import { type Mason, type Opening, paint, type Point, sides, tidy } from './mason'
import { lantern } from './santoDomingoChapel'
import { closer, Frame } from './santoDomingoKit'
import { weathered } from './weather'

const BRICK = paint(0xc3a684, 'brick'), STONE = paint(0xcabda4), LOW = paint(0xb3a68f, 'ashlar'), PLINTH = paint(0x8d877c), CREAM = paint(0xe2dccb, 'lacquer'), WOOD = paint(0x3a2618, 'wood'), PALE = paint(0xd8cfbd), RENDER = paint(0xb99c7c, 'plaster')
const TILE = paint(0x8a5638, 'tile'), IRONWORK = paint(0x16181b, 'metal'), GREY = paint(0x9b948a)
const FIRST = 5.6, SECOND = 10.4, TOP = 14.3
const FLOOD = { colour: [1, 0.78, 0.5], from: [0, FIRST], reach: 6 } as const

const SKIN: Skin = {
  wall: BRICK, trim: STONE, joinery: CREAM, bay: 3.45, frame: 0.3, bands: true,
  storeys: [
    { y: 0, h: FIRST, sill: 1.55, head: 4.6, w: 1.3, wall: LOW }, { y: FIRST, h: SECOND - FIRST, sill: 0.15, head: 3, w: 1.3, balcony: 0.65, hood: 'flat' },
    { y: SECOND, h: TOP - SECOND, sill: 0.15, head: 2.45, w: 1.2, balcony: 0.5 },
  ],
  cornice: { h: 0.75, out: 0.8 }, base: { h: 0.95, paint: PLINTH }, flood: FLOOD,
}
/** What gives to the lane and to the neighbours: the same floors, without their iron. */
const PLAIN: Skin = { ...SKIN, wall: RENDER, frame: 0, bands: false, bay: 4.2, storeys: SKIN.storeys.map(({ y, h, w, sill, head, wall }) => ({ y, h, w: w * 0.85, sill: sill + (y ? 0.8 : 0.4), head: y ? head : 3.4, wall: wall && LOW })) }

export function almodovar(m: Mason, plan: readonly Point[]): void {
  const f = new Frame([-89.2, -256.5], [-97.6, -288.6]), length = f.length, c = length / 2, half = 2.85
  const aged = (every: number, cell: number, l = length): Mason['weather'] => ({ cell, at: weathered({ lamps: Array.from({ length: Math.ceil(l / every) + 1 }, (_, i) => i * every), levels: [0, FIRST], ledges: [FIRST - 0.2, SECOND - 0.2, TOP - 0.2], dirt: 1 }) })
  for (const [a, b] of sides(tidy(plan))) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l > 30) continue
    m.weather = aged(5, 4.2, l)
    facade(m, a, b, l > 17.6 && l < 18.2 ? { ...PLAIN, wall: BRICK, frame: 0.26, bands: true } : PLAIN)
  }
  m.weather = aged(3.45, 1.35)
  facade(m, f.at(0, 0), f.at(length, 0), SKIN, [c - half, c + half])
  closer(m, 1, () => {
    // Under the eaves, brackets; under the windows of the ground floor, a ledge at half their height.
    for (let u = 0.2; u < length; u += 0.62) m.box(u, u + 0.24, TOP - 0.1, TOP + 0.3, 0, 0.5, STONE)
    const step = (c - half) / 4
    for (let i = 0; i < 8; i += 1) { const u = (i < 4 ? 0 : c + half) + ((i % 4) + 0.5) * step; m.box(u - 1, u + 1, 1.2, 1.45, 0, 0.22, STONE); m.box(u - 0.62, u + 0.62, 3.05, 3.13, -0.3, -0.12, CREAM) }
    m.arms(length - 1.05, 7.3, 1.1, 1.7, 0.04, PALE)
    for (const u of [c - half - 0.4, c + half + 0.4, 3.4, length - 3.4]) lantern(m, u, 3.9)
  })
  portal(m, c, half)
  m.weather = null
  roofs(m, f, length)
}

/** Points of a diamond, cut in the stone. */
function diamond(m: Mason, u: number, y: number, w: number, h: number, d: number, out: number): void {
  const at = [[u - w, y - h, d], [u + w, y - h, d], [u + w, y + h, d], [u - w, y + h, d]] as const, tip = [u, y, d + out] as const
  for (let i = 0; i < 4; i += 1) m.quad(at[i]!, at[(i + 1) % 4]!, tip, tip, STONE)
}

function portal(m: Mason, c: number, half: number): void {
  const door: Opening = { u: c, y0: 0, y1: 4.6, w: 2.6, arch: 1.3, depth: 0.55, back: WOOD, joinery: null }, out = 0.16
  m.wall(c - half, c + half, 0, FIRST, out, STONE, [door])
  closer(m, 1, () => {
    for (const s of [-1, 1]) {
      m.box(c + s * 2.1 - 0.5, c + s * 2.1 + 0.5, 0, 0.95, out, out + 0.3, PLINTH)
      m.box(c + s * 2.1 - 0.42, c + s * 2.1 + 0.42, 0.95, 5, out, out + 0.14, STONE)
      for (let y = 1.3; y < 4.9; y += 0.62) diamond(m, c + s * 2.1, y, 0.38, 0.28, out + 0.14, 0.2)
    }
    // The voussoirs, and the fan of iron over the leaves.
    for (let i = 0; i < 9; i += 1) { const a = (Math.PI * (i + 0.5)) / 9; diamond(m, c + Math.cos(a) * 1.55, 3.3 + Math.sin(a) * 1.55, 0.21, 0.21, out + 0.04, 0.16) }
    m.arch(c, 3.3, 1.3, 1.3, 0.5, out, out + 0.05, STONE)
    for (let i = 0; i < 7; i += 1) { const a = (Math.PI * (i + 0.5)) / 7; limb(m, [c, 3.35, -0.3], [c + Math.cos(a) * 1.25, 3.35 + Math.sin(a) * 1.25, -0.3], 0.02, 0.02, IRONWORK, 3) }
    m.box(c - 1.3, c + 1.3, 3.26, 3.36, -0.39, -0.26, IRONWORK)
    m.box(c - 0.03, c + 0.03, 0, 3.3, -0.39, -0.32, IRONWORK)
  })
  m.cornice(c - half - 0.1, c + half + 0.1, 5.05, 0.6, 0.62, STONE, out)
  m.wall(c - half, c + half, FIRST, SECOND, 0, BRICK, [{ u: c, y0: 5.75, y1: 8.7, w: 1.5, joinery: CREAM }])
  m.wall(c - half, c + half, SECOND, TOP, 0, BRICK, [{ u: c, y0: SECOND + 0.35, y1: SECOND + 2.5, w: 1.25, joinery: CREAM }])
  m.cornice(c - half, c + half, TOP - 0.15, 0.75, 0.8, STONE)
  m.box(c - half, c + half, 5.62, 5.76, 0, 1.15, STONE)
  m.railing(c - 1.1, c + 1.1, 5.76, 1, 0, 1.1)
  closer(m, 1, () => {
    m.surround({ u: c, y0: 5.75, y1: 8.7, w: 1.5 }, 0.34, 0, 0.18, PALE, false)
    m.surround({ u: c, y0: SECOND + 0.35, y1: SECOND + 2.5, w: 1.25 }, 0.3, 0, 0.12, STONE)
    m.relief(c, 9.35, 1.5, 0.85, 0.05, PALE, 12)
    m.mould(c - 1.45, c + 1.45, 9.75, [[0, 0], [0.24, 0.1], [0.34, 0.24], [0, 0.3]], PALE)
    for (const s of [-1, 1]) {
      m.turned(c + s * 1.2, 0.18, 10.05, [[0.2, 0], [0.24, 0.1], [0.02, 0.75], [0, 0.76]], PALE, 4)
      wildMan(m, c + s * 1.85, 5.76, 0.62, 2.5, s)
    }
  })
}

/** Covered in hair from head to foot, a club on the ground at his outer side and a jar at the inner one. */
function wildMan(m: Mason, u: number, y: number, d: number, h: number, s: number): void {
  const at = (a: number, b: number, e = 0): readonly [number, number, number] => [u + a * s * h, y + b * h, d + e * h]
  m.box(u - 0.42, u + 0.42, y, y + 0.16, d - 0.4, d + 0.34, PALE)
  for (const e of [-0.075, 0.085]) { limb(m, at(e, 0.06, 0.02), at(e * 1.1, 0.27, 0.03), 0.034 * h, 0.05 * h, PALE, 7); limb(m, at(e * 1.1, 0.27, 0.03), at(e * 0.75, 0.5), 0.05 * h, 0.075 * h, PALE, 7) }
  limb(m, at(0, 0.46), at(0, 0.66), 0.115 * h, 0.12 * h, PALE, 9)
  limb(m, at(0, 0.66), at(0, 0.82), 0.12 * h, 0.075 * h, PALE, 9)
  // His beard falls on his chest.
  boss(m, u, y + 0.9 * h, 0.06 * h, 0.08 * h, d - 0.02 * h, 0.09 * h, PALE, 9)
  boss(m, u, y + 0.79 * h, 0.06 * h, 0.1 * h, d + 0.02 * h, 0.09 * h, PALE, 8)
  limb(m, at(0.12, 0.76), at(0.2, 0.58, 0.05), 0.042 * h, 0.034 * h, PALE, 7)
  limb(m, at(0.2, 0.58, 0.05), at(0.18, 0.46, 0.13), 0.034 * h, 0.028 * h, PALE, 7)
  limb(m, at(-0.12, 0.76), at(-0.19, 0.57), 0.042 * h, 0.034 * h, PALE, 7)
  limb(m, at(-0.19, 0.57), at(-0.08, 0.5, 0.12), 0.034 * h, 0.028 * h, PALE, 7)
  limb(m, at(0.2, 0.07, 0.14), at(0.17, 0.5, 0.14), 0.05 * h, 0.024 * h, STONE, 7)
  m.turned(u - s * 0.24 * h, d + 0.12, y, [[0.1, 0], [0.19, 0.16], [0.2, 0.32], [0.11, 0.46], [0.15, 0.52], [0, 0.53]], PALE, 9)
}

/** Four ranges round the court and a low one to the south, each under its own ridge. */
function roofs(m: Mason, f: Frame, length: number): void {
  const eaves = TOP + 0.55
  f.hipped(m, 0, length, -7.8, 0, eaves, eaves + 2.5, TILE, 0.7)
  f.hipped(m, 28.9, length + 0.2, -26, -4, eaves, eaves + 1.7, TILE, 0.4)
  f.hipped(m, 16.4, length + 0.4, -26.3, -16.7, eaves, eaves + 2.4, TILE, 0.4)
  f.hipped(m, 9.4, 15.4, -23.6, -4, eaves, eaves + 1.6, TILE, 0.35)
  f.slope(m, [[2, eaves - 0.4, -11.2], [9.6, eaves - 0.4, -19], [9.6, eaves + 0.1, -7], [2, eaves + 0.1, -7]], TILE)
  // The court: its four walls, seen only from above, and the light of whoever is in.
  m.flood = { colour: [0.95, 0.66, 0.38], from: [4.5], reach: 7 }
  for (const [side, u0, u1, d0, d1] of [['front', 15.4, 28.9, -20, -16.7], ['back', 15.4, 28.9, -7.7, 0], ['right', 0, 15.4, -16.7, -7.7], ['left', 28.9, length, -16.7, -7.7]] as const) {
    const l = f.stand(m, side, u0, u1, d0, d1), n = Math.round(l / 3.2)
    m.wall(0, l, 4.5, eaves, 0, RENDER, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * l) / n, y0: 10.6, y1: 12.8, w: 1.2, joinery: null })))
  }
  f.slope(m, [[15.4, 4.5, -16.7], [28.9, 4.5, -16.7], [28.9, 4.5, -7.7], [15.4, 4.5, -7.7]], GREY)
  for (const [u, d, y] of [[5.2, -2.4, 16.6], [12.6, -5.6, 16.4], [22, -2.2, 16.4], [29.5, -5.4, 16.6], [31.2, -13.5, 16.2], [21, -19.4, 16.6], [12.3, -15.5, 16]] as const) f.chimney(m, u, d, y - 1.4, y + 1.1, RENDER, GREY)
}
