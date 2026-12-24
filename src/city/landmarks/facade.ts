/** The common run of a historic façade: storeys of equal bays between a base and a cornice. */
import { type Flood, type Mason, type Opening, type Paint, type Point } from './mason'

export interface Storey {
  /** Floor level and height. */
  y: number
  h: number
  /** Sill and head, from the floor. */
  sill: number
  head: number
  w: number
  arch?: number
  balcony?: number
  hood?: 'flat' | 'gable' | 'carved'
  back?: Paint
  wall?: Paint
  /** Slatted shutters folded against the wall. */
  shutters?: Paint
}
export interface Skin {
  wall: Paint
  trim: Paint
  joinery: Paint
  bay: number
  storeys: readonly Storey[]
  frame: number
  cornice: { h: number; out: number; dentils?: boolean }
  base?: { h: number; paint: Paint }
  bands?: boolean
  quoins?: boolean
  flood: Flood
}

export const heightOf = (skin: Skin): number => { const s = skin.storeys[skin.storeys.length - 1]!; return s.y + s.h }

/** Draws one side from corner to corner, leaving `gap` for whatever stands in its middle. */
export function facade(m: Mason, a: Point, b: Point, skin: Skin, gap?: readonly [number, number]): number {
  const length = m.at(a, b), top = heightOf(skin)
  m.flood = skin.flood
  const runs = gap ? [[0, gap[0]], [gap[1], length]] as const : [[0, length]] as const
  for (const [from, to] of runs) {
    if (to - from < 0.4) continue
    const n = Math.floor((to - from) / skin.bay + 0.5), step = (to - from) / Math.max(1, n)
    for (const s of skin.storeys) {
      const openings: Opening[] = []
      for (let i = 0; i < n && step > s.w + 0.7; i += 1) {
        openings.push({ u: from + (i + 0.5) * step, y0: s.y + s.sill, y1: s.y + s.head, w: s.w, arch: s.arch, joinery: skin.joinery, back: s.back })
      }
      m.wall(from, to, s.y, s.y + s.h, 0, s.wall ?? skin.wall, openings)
      for (const o of openings) dress(m, o, s, skin)
      if (skin.bands && s.y > 1) m.mould(from, to, s.y - 0.16, [[0, 0], [0.09, 0.04], [0.13, 0.2], [0.13, 0.3], [0, 0.34]], skin.trim)
    }
    if (skin.base) m.box(from, to, 0, skin.base.h, 0, 0.09, skin.base.paint)
    m.cornice(from - (from === 0 ? skin.cornice.out : 0), to + (to === length ? skin.cornice.out : 0), top - skin.cornice.h * 0.2, skin.cornice.h, skin.cornice.out, skin.trim, 0, skin.cornice.dentils)
    m.back(from, to, top, top + skin.cornice.h * 0.8, -0.03, skin.trim) // from the roof
  }
  const { least } = m
  if (!least) m.least = 1
  if (skin.quoins) for (const [u, side] of [[0, 1], [length, -1]] as const) {
    for (let y = 0, i = 0; y < top - 0.5; y += 0.52, i += 1) {
      const w = i % 2 ? 0.52 : 0.82
      m.box(Math.min(u, u + side * w), Math.max(u, u + side * w), y, y + 0.49, 0, 0.06, skin.trim)
    }
  }
  m.least = least
  return length
}

export function dress(m: Mason, o: Opening, s: Storey, skin: Skin): void {
  const f = skin.frame, l = o.u - o.w / 2 - f, r = o.u + o.w / 2 + f, head = o.y1 + (o.arch ? f : 0)
  if (f) m.surround(o, f, 0, 0.085, skin.trim, !s.balcony) // its edges, thinner than `Mason` draws from the middle distance
  if (s.shutters) for (const side of [-1, 1]) {
    const w = o.w * 0.5, u = o.u + side * (o.w / 2 + w / 2)
    m.box(u - w / 2, u + w / 2, o.y0, o.y1, 0.02, 0.1, s.shutters)
  }
  if (s.hood) {
    const y = head + f + 0.12
    if (s.hood === 'carved') { m.palmette(o.u, y + 0.54, 0.5, 0.06, skin.trim); m.box(l + 0.1, r - 0.1, head + f, y + 0.3, 0, 0.05, skin.trim, 0.9) }
    if (s.hood === 'gable') m.pediment(l - 0.12, r + 0.12, y, o.w * 0.24, 0.02, 0.22, skin.trim, skin.trim)
    else m.cornice(l - 0.14, r + 0.14, y + (s.hood === 'carved' ? 0.3 : 0), 0.24, 0.26, skin.trim)
  }
  if (s.balcony) m.balcony(o.u, o.w + f * 2 + 0.5, o.y0, s.balcony, 0, skin.trim)
}
