/**
 * Stone by stone: the solids the landmarks are made of. Everything is said in
 * the façade's own terms, `u` along it from its left end as seen from the
 * street, `y` up and `d` out towards whoever looks. The floodlights are fixed,
 * so their light is worked out here once and kept with each vertex.
 */
import * as carving from './carving'
import { GLASS, KINDS, RAIL, type Paint } from './paint'
import type { Point } from './ring'
import { triangles } from './triangles'

export * from './paint'

export type { Point } from './ring'
export { sides, tidy } from './ring'
type Local = readonly [number, number, number]

/** Lamps on the ground, or on a ledge, some metres in front of the wall and looking up at it. */
export interface Flood { colour: readonly [number, number, number]; from: readonly number[]; reach: number }
const DARK: Flood = { colour: [0, 0, 0], from: [0], reach: 1 }

export interface Opening {
  /** Centre along the wall. */
  u: number
  y0: number
  y1: number
  w: number
  /** Height of the curved head, inside y1. Half of `w` is a round arch. */
  arch?: number
  depth?: number
  back?: Paint
  /** Colour of the joinery; none for a bare hole. */
  joinery?: Paint | null
}

/** What a wall has gone through at one spot: its share of the floodlights, how much dirt and shade lie on it, and how far its paint has faded (or, under nought, not). */
export interface Wear { light: number; shade: number; faded: number; /** What a lantern hung close by leaves there, whichever way it faces. */ lamp?: number }

/** How many of a landmark's indices to draw from across the city, from afar, from the middle distance and from its foot. */
export type DrawnUpTo = [number, number, number, number]

/** A landmark carved and ready to be drawn: plain arrays, to be carried from one thread to another. */
export interface Stone { position: Float32Array; face: Int8Array; paint: Uint8Array; wash: Uint8Array; index: Uint32Array; upTo: DrawnUpTo }

/** A list of numbers that grows as it is written: over two million corners go through these, and plain arrays took three times as long. */
class Growing<T extends Float32Array | Int8Array | Uint8Array | Uint32Array> {
  length = 0
  constructor(public array: T) {}
  /** Makes room for `more` and answers where they go. */
  add(more: number): number {
    const at = this.length
    this.length += more
    if (this.length > this.array.length) {
      const wider = new (this.array.constructor as new (length: number) => T)(Math.max(this.length, this.array.length * 2))
      wider.set(this.array)
      this.array = wider
    }
    return at
  }
  done(): T { return this.array.slice(0, this.length) as T }
}
const byte = (v: number): number => Math.round((v < 0 ? 0 : v > 1 ? 1 : v) * 255)

/** Less than a pixel from 420 metres. */
const SLIGHT = 0.37

/** Metres of what is under a pixel from across the city, some 500 metres away; and, for what is only told from afar, how many times what is left out of it. */
const SLIM = 0.2, SLIMMER = 1.3

export class Mason {
  private position = new Growing(new Float32Array(3072))
  private face = new Growing(new Int8Array(4096))
  private paints = new Growing(new Uint8Array(4096))
  private wash = new Growing(new Uint8Array(4096))
  /** The window whose glass is being laid. */
  private window: Opening | null = null
  /** Triangles by the distance they are worth drawing from: any, 420 metres, 150 metres. */
  private readonly index = [new Growing(new Uint32Array(1536)), new Growing(new Uint32Array(1536)), new Growing(new Uint32Array(1536)), new Growing(new Uint32Array(1536))] as const
  private ox = 0; private oz = 0; private ux = 1; private uz = 0
  private seed = 1
  flood: Flood = DARK
  /** Set, flat walls are laid in pieces no wider than this and every corner answers for its own spot. */
  weather: { cell: number; at(u: number, y: number, d: number, facing: Local): Wear } | null = null
  /** What follows is drawn from no further than this: 0 wherever it is, 1 from 270 metres, 2 from 150. */
  least: 0 | 1 | 2 = 0
  /** Set, what follows is told from across the city however thin it is: the cables of a bridge are nothing but thin. */
  across = false
  /** Set, what follows is told from no further than what is slim: the dark windows of a big building, that are many. */
  slim = false
  /** Anything narrower is not worth drawing beyond 270 metres. */
  private slight = 0.1
  /** The same, of what stands out on all sides. */
  private readonly slighter: number
  /** A wall is being laid. */
  private walling = false
  /** What the lamps leave at the foot of a wall that starts on a ledge: more, the thinner it is. */
  ledge = 0.32

  /**
   * `finest`: what is only drawn from nearer than that is not even carved, as in `least`. `afar`: nobody will see it from close by, and
   * what is under so many metres is not told (`NEAR`, in `afar.ts`): what is laid on something else is left out, and what is round gets
   * as many sides as can be told. Never a piece of wall: one would see through it.
   */
  constructor(private readonly finest: 0 | 1 | 2 = 2, private readonly afar = 0) { this.slighter = afar || SLIGHT }

  /** Stands before the wall from `a` to `b`, `a` on the left. Answers its length. */
  at(a: Point, b: Point): number {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    this.ox = a[0]
    this.oz = a[1]
    this.ux = (b[0] - a[0]) / length
    this.uz = (b[1] - a[1]) / length
    return length
  }

  random(): number {
    this.seed = (this.seed * 16807) % 2147483647
    return this.seed / 2147483647
  }

  private vertex(u: number, y: number, d: number, nu: number, ny: number, nd: number, p: Paint, tone: number, shade: number): number {
    const { ux, uz, flood } = this
    const at = this.position.add(3), i = at / 3, four = i * 4
    const pane = p.kind === KINDS.glass || p.kind === KINDS.pane, worn = this.weather && !pane ? this.weather.at(u, y, d, [nu, ny, nd]) : null
    if (worn) shade = Math.min(1, shade * worn.shade)
    else if (shade > 1) shade = 1
    const { array: position } = this.position
    position[at] = this.ox + ux * u - uz * d
    position[at + 1] = y
    position[at + 2] = this.oz + uz * u + ux * d
    this.face.add(4)
    const { array: face } = this.face
    face[four] = Math.round((ux * nu - uz * nd) * 127)
    face[four + 1] = Math.round(ny * 127)
    face[four + 2] = Math.round((uz * nu + ux * nd) * 127)
    face[four + 3] = p.kind
    this.paints.add(4)
    const { array: paints } = this.paints
    for (let k = 0; k < 3; k += 1) {
      const c = p.rgb[k]!
      paints[four + k] = Math.round(Math.sqrt(Math.min(1, worn ? c + (worn.faded > 0 ? 0.8 - c : c) * worn.faded : c)) * 255)
    }
    paints[four + 3] = Math.round(tone * 255)
    this.wash.add(4)
    const { array: wash } = this.wash
    wash[four + 3] = Math.round(shade * 255)
    if (pane) {
      // Glass shines with what is behind it, so instead of floodlights it carries how far it is from the middle and the sill of its window.
      const w = this.window
      if (w) { wash[four] = byte((u - w.u) / 4 + 0.5); wash[four + 1] = byte((y - w.y0) / 5); wash[four + 2] = 255 }
      return i
    }
    let level = flood.from[0]!
    for (const from of flood.from) if (from <= y + 0.05) level = from
    // The lamp stands five metres off: undersides catch it, tops do not.
    const h = Math.max(0, y - level) + 0.6, far = Math.sqrt(25 + h * h)
    const facing = Math.max(0, (nd * 5 - ny * h) / far) * 0.85 + 0.15 * Math.max(0, 1 - ny)
    const strength = (facing * shade * (worn?.light ?? 1)) / (1 + (h / flood.reach) ** 2) + (worn?.lamp ?? 0)
    for (let k = 0; k < 3; k += 1) wash[four + k] = Math.round(Math.sqrt(Math.min(1, (flood.colour[k]! * strength) / 2)) * 255)
    return i
  }

  /** What `draw` lays is there only for who stands nearer than 270 metres, if `fine`. */
  private nearer(fine: boolean, draw: () => void): void {
    const { least } = this
    if (fine && !least) this.least = 1
    draw()
    this.least = least
  }

  /** Four corners, anticlockwise as seen from outside. */
  quad(a: Local, b: Local, c: Local, d: Local, p: Paint, tone: number | readonly [number, number, number, number] = 0.5, shade: number | readonly [number, number, number, number] = 1, normals?: readonly [Local, Local, Local, Local]): void {
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = d[0] - a[0], fy = d[1] - a[1], fz = d[2] - a[2]
    const { weather, finest } = this
    // The gravest measure first: most of what is carved is small, and from afar none of it is wanted.
    if (this.least > finest) return
    let nx = 0, ny = 0, nz = 1
    if (!normals) {
      nx = ey * fz - ez * fy
      ny = ez * fx - ex * fz
      nz = ex * fy - ey * fx
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      nx /= l
      ny /= l
      nz /= l
    }
    if (weather && !normals && nz > 0.99 && a[1] === b[1] && c[1] === d[1] && a[0] === d[0] && b[0] === c[0]) {
      const cell = weather.cell * (this.afar ? 2 : 1), nu = Math.ceil((b[0] - a[0]) / cell), nv = Math.ceil((d[1] - a[1]) / cell)
      if (nu > 1 || nv > 1) { this.sheet(a, c, nu, nv, p, tone, typeof shade === 'number' ? [shade, shade, shade, shade] : shade); return }
    }
    const wide = Math.sqrt(ex * ex + ey * ey + ez * ez), up = Math.sqrt(fx * fx + fy * fy + fz * fz)
    const size = Math.max(wide, up), thin = Math.min(wide, up)
    // Under a pixel at 150 metres, and at 270 (`trimTo`).
    const level = Math.max(this.least, size < 0.3 || thin < 0.09 ? 2 : size < 0.45 || thin < this.slight ? 1 : 0) as 0 | 1 | 2
    if (level > finest || (this.afar && !this.across && !this.walling && (size < this.afar || thin < this.afar / 2))) return
    const corner = (q: Local, o: 0 | 1 | 2 | 3): number => {
      const n = normals?.[o], t = typeof tone === 'number' ? tone : tone[o], s = typeof shade === 'number' ? shade : shade[o]
      return n ? this.vertex(q[0], q[1], q[2], n[0], n[1], n[2], p, t, s) : this.vertex(q[0], q[1], q[2], nx, ny, nz, p, t, s)
    }
    const i = corner(a, 0), j = corner(b, 1), k = corner(c, 2), l = corner(d, 3), slim = this.afar * SLIMMER || SLIM, into = this.index[level || this.across || (this.afar > 0 && this.walling) || (!this.slim && thin >= slim && size >= 2 * slim) ? (level + (level && 1)) as 0 | 2 | 3 : 1]
    // Two corners in one spot make a triangle, and half of it would be nothing.
    const foot = wide > 1e-4, head = up > 1e-4 && Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2]) > 1e-4, at = into.add(foot && head ? 6 : 3), { array } = into
    if (foot) {
      array[at] = i
      array[at + 1] = j
      array[at + 2] = k
    }
    if (head || !foot) {
      const from = foot ? at + 3 : at
      array[from] = i
      array[from + 1] = k
      array[from + 2] = l
    }
  }

  /** A flat piece of wall in `nu` by `nv` pieces that share their corners. */
  private sheet(a: Local, c: Local, nu: number, nv: number, p: Paint, tone: number | readonly [number, number, number, number], [s0, s1, s2, s3]: readonly [number, number, number, number]): void {
    const thin = Math.min(c[0] - a[0], c[1] - a[1]), level = Math.max(this.least, thin < 0.09 ? 2 : thin < this.slight ? 1 : 0) as 0 | 1 | 2
    if (level > this.finest) return
    const at = Array.from({ length: (nu + 1) * (nv + 1) }, (_, k) => {
      const s = (k % (nu + 1)) / nu, t = Math.floor(k / (nu + 1)) / nv
      return this.vertex(a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * t, a[2], 0, 0, 1, p, typeof tone === 'number' ? tone : (tone[0] * (1 - s) + tone[1] * s) * (1 - t) + (tone[3] * (1 - s) + tone[2] * s) * t, (s0 * (1 - s) + s1 * s) * (1 - t) + (s3 * (1 - s) + s2 * s) * t)
    })
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) {
      const k = j * (nu + 1) + i
      this.corner(level, at[k]!, at[k + 1]!, at[k + nu + 2]!)
      this.corner(level, at[k]!, at[k + nu + 2]!, at[k + nu + 1]!)
    }
  }

  private corner(level: 0 | 1 | 2, a: number, b: number, c: number): void {
    const into = this.index[level && (level + 1) as 2 | 3], at = into.add(3)
    into.array[at] = a
    into.array[at + 1] = b
    into.array[at + 2] = c
  }

  /** All that `draw` lays is glass of this window, and knows its place in it. */
  glaze(o: Opening, draw: () => void): void {
    this.window = o
    draw()
    this.window = null
  }

  panel(u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, tone = 0.5, shade = 1): void {
    if (u1 - u0 > 0.001 && y1 - y0 > 0.001) this.quad([u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d], p, tone, shade)
  }

  /** A block standing out from the wall; its back is never seen. */
  /** The side that looks away from the street, from the ground of `d`. */
  back(u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, shade = 1): void {
    this.quad([u1, y0, d], [u0, y0, d], [u0, y1, d], [u1, y1, d], p, 0.5, shade)
  }
  /** Against a wall: what it is fixed to is not drawn. */
  box(u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint, shade = 1): void {
    this.slight = this.slighter
    this.hull(u0, u1, y0, y1, d0, d1, p, shade)
    this.quad([u0, y0, d0], [u1, y0, d0], [u1, y0, d1], [u0, y0, d1], p, 0.5, shade * 0.8)
    this.slight = 0.1
  }
  /** Standing on something and seen from all round: a back, and no underside, which would fight with what it stands on. */
  block(u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint, shade = 1): void {
    this.slight = this.slighter
    this.hull(u0, u1, y0, y1, d0, d1, p, shade)
    this.back(u0, u1, y0, y1, d0, p, shade)
    this.slight = 0.1
  }
  private hull(u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint, shade: number): void {
    this.panel(u0, u1, y0, y1, d1, p, 0.5, shade)
    this.quad([u0, y0, d0], [u0, y0, d1], [u0, y1, d1], [u0, y1, d0], p, 0.5, shade)
    this.quad([u1, y0, d1], [u1, y0, d0], [u1, y1, d0], [u1, y1, d1], p, 0.5, shade)
    this.quad([u0, y1, d1], [u1, y1, d1], [u1, y1, d0], [u0, y1, d0], p, 0.5, shade)
  }

  /** A moulding: a profile of (out, up) steps, bottom to top, run along the wall and closed at both ends. From afar, only its steps from `bold` on. */
  mould(u0: number, u1: number, y: number, profile: readonly Point[], p: Paint, base = 0, bold = 0): void {
    const span = (k: 0 | 1): number => Math.max(...profile.map((q) => q[k])) - Math.min(...profile.map((q) => q[k])), small = Math.max(span(0), span(1)) < (this.afar || 0.4)
    for (let i = 0; i + 1 < profile.length; i += 1) {
      const [d0, h0] = profile[i]!, [d1, h1] = profile[i + 1]!
      this.nearer(small || i < bold, () => this.quad([u0, y + h0, base + d0], [u1, y + h0, base + d0], [u1, y + h1, base + d1], [u0, y + h1, base + d1], p, p.kind === KINDS.stone ? 0 : 0.5))
      this.nearer(true, () => {
        this.quad([u0, y + h0, base], [u0, y + h0, base + d0], [u0, y + h1, base + d1], [u0, y + h1, base], p)
        this.quad([u1, y + h0, base + d0], [u1, y + h0, base], [u1, y + h1, base], [u1, y + h1, base + d1], p)
      })
    }
  }
  /** The usual crown: bed, dentils' shadow, corona and top. */
  cornice(u0: number, u1: number, y: number, h: number, out: number, p: Paint, base = 0, dentils = false): void {
    this.mould(u0, u1, y, [[0, 0], [out * 0.22, h * 0.12], [out * 0.3, h * 0.4], [out * 0.85, h * 0.48], [out * 0.85, h * 0.74], [out, h * 0.9], [out, h], [0, h * 1.06]], p, base, 3)
    if (!dentils) return
    // As a whole for who stands near: a hand wide each, and with the front of most left out before their sides.
    const { least } = this
    this.least = 2
    for (let u = u0 + 0.2; u < u1 - 0.1; u += 0.42) this.box(u, u + 0.2, y + h * 0.2, y + h * 0.46, base, base + out * 0.6, p)
    this.least = least
  }

  private head(o: Opening, steps: number): Point[] {
    const { arch = 0, w, u, y1 } = o
    if (!arch) return [[u - w / 2, y1], [u + w / 2, y1]]
    const out: Point[] = []
    for (let i = 0; i <= steps; i += 1) { const a = Math.PI * (1 - i / steps); out.push([u + (Math.cos(a) * w) / 2, y1 - arch + Math.sin(a) * arch]) }
    return out
  }

  /**
   * A wall with its openings, all of them between y0 and y1. Lit from below, so
   * the ledge it starts on keeps its first metre in shadow.
   */
  wall(u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, openings: readonly Opening[] = [], tone = 0.5): void {
    this.walling = true
    const shadow = 1.3, { ledge } = this, lit = (y: number): number => y0 < 0.5 ? 1 : ledge + (1 - ledge) * Math.min(1, (y - y0) / shadow)
    const plain = (a: number, b: number, low: number, high: number): void => {
      if (b - a < 0.001 || high - low < 0.001) return
      const cut = y0 + shadow, levels = low < cut && high > cut && y0 >= 0.5 && ledge < 1 ? [low, cut, high] : [low, high]
      for (let i = 0; i + 1 < levels.length; i += 1) {
        const l = levels[i]!, h = levels[i + 1]!
        this.quad([a, l, d], [b, l, d], [b, h, d], [a, h, d], p, tone, [lit(l), lit(l), lit(h), lit(h)])
      }
    }
    let from = u0
    for (const o of [...openings].sort((a, b) => a.u - b.u)) {
      const l = o.u - o.w / 2, r = o.u + o.w / 2, depth = o.depth ?? 0.34, head = this.head(o, this.afar && o.w < 6 ? 4 : 10), spring = o.y1 - (o.arch ?? 0)
      plain(from, l, y0, y1)
      plain(l, r, y0, o.y0)
      for (let i = 0; i + 1 < head.length; i += 1) {
        const [ua, ya] = head[i]!, [ub, yb] = head[i + 1]!
        this.quad([ua, ya, d], [ub, yb, d], [ub, y1, d], [ua, y1, d], p, tone)
        this.nearer(depth < 0.45, () => this.quad([ua, ya, d - depth], [ub, yb, d - depth], [ub, yb, d], [ua, ya, d], p, tone, 0.8))
      }
      this.nearer(depth < 0.45, () => {
        this.quad([l, o.y0, d], [l, o.y0, d - depth], [l, spring, d - depth], [l, spring, d], p, tone, 0.6)
        this.quad([r, o.y0, d - depth], [r, o.y0, d], [r, spring, d], [r, spring, d - depth], p, tone, 0.6)
        this.quad([l, o.y0, d], [r, o.y0, d], [r, o.y0, d - depth], [l, o.y0, d - depth], p, tone, 0.8)
      })
      // From afar an opening has no sides: its pane goes on behind the wall as far as it stands in from it, or one would see past its edge.
      const on = depth < 0.45 ? depth : 0
      this.pane(o, d - depth, [Math.min(l, Math.max(u0, l - on)), Math.max(r, Math.min(u1, r + on)), Math.min(o.y0, Math.max(y0, o.y0 - on)), Math.max(o.y1, Math.min(y1, o.y1 + on))])
      from = r
    }
    plain(from, u1, y0, y1)
    this.walling = false
  }

  /** One sheet up to over the head of its opening, for the wall before it gives it its shape. */
  private pane(o: Opening, d: number, [west, east, foot, top]: readonly [number, number, number, number]): void {
    const tone = this.random(), spring = o.y1 - (o.arch ?? 0), l = o.u - o.w / 2, r = o.u + o.w / 2
    this.window = o
    this.panel(west, east, foot, top, d, o.back ?? GLASS, tone)
    this.window = null
    if (!o.joinery) return
    const t = 0.07, j = o.joinery
    this.box(l, l + t, o.y0, spring, d, d + 0.08, j)
    this.box(r - t, r, o.y0, spring, d, d + 0.08, j)
    this.box(o.u - t * 0.7, o.u + t * 0.7, o.y0, o.y1 - (o.arch ? 0.06 : 0), d, d + 0.09, j)
    this.box(l, r, spring - t, spring, d, d + 0.08, j)
    if (spring - o.y0 > 2) this.box(l, r, spring - (spring - o.y0) * 0.27, spring - (spring - o.y0) * 0.27 + t, d, d + 0.08, j)
  }

  /** A band round an opening: jambs, head and sill. */
  surround(o: Opening, width: number, d: number, out: number, p: Paint, sill = true): void {
    const l = o.u - o.w / 2, r = o.u + o.w / 2, spring = o.y1 - (o.arch ?? 0)
    this.box(l - width, l, o.y0, spring, d, d + out, p)
    this.box(r, r + width, o.y0, spring, d, d + out, p)
    if (o.arch) this.arch(o.u, spring, o.w / 2, o.arch, width, d, d + out, p)
    else this.box(l - width, r + width, o.y1, o.y1 + width, d, d + out, p)
    if (sill) this.box(l - width * 1.2, r + width * 1.2, o.y0 - width * 0.8, o.y0, d, d + out * 1.7, p)
  }
  /** Half a ring over a span; `rise` flattens it. */
  arch(u: number, y: number, half: number, rise: number, width: number, d0: number, d1: number, p: Paint, steps = this.afar && half < 6 ? 6 : 12): void {
    const inner = (a: number): Point => [u + Math.cos(a) * half, y + Math.sin(a) * rise]
    const outer = (a: number): Point => [u + Math.cos(a) * (half + width), y + Math.sin(a) * (rise + width)]
    for (let i = 0; i < steps; i += 1) {
      const a = Math.PI * (1 - i / steps), b = Math.PI * (1 - (i + 1) / steps), [ia, ib, oa, ob] = [inner(a), inner(b), outer(a), outer(b)]
      this.nearer(Math.abs(width) < this.slighter, () => this.quad([...ia, d1], [...ib, d1], [...ob, d1], [...oa, d1], p))
      this.nearer(Math.abs(width) < this.slighter || d1 - d0 < this.slighter, () => {
        this.quad([...oa, d1], [...ob, d1], [...ob, d0], [...oa, d0], p)
        this.quad([...ia, d0], [...ib, d0], [...ib, d1], [...ia, d1], p)
      })
    }
  }
  disc(u: number, y: number, r: number, d: number, p: Paint, tone = 0.5, steps = 20): void {
    if (this.afar) { if (r < this.afar / 2) return; steps = r < 3 ? 8 : steps }
    for (let i = 0; i < steps; i += 2) {
      const at = (k: number): Local => { const a = (k / steps) * Math.PI * 2; return [u + Math.cos(a) * r, y + Math.sin(a) * r, d] }
      this.quad([u, y, d], at(i), at(i + 1), at(i + 2), p, tone)
    }
  }
  ring(u: number, y: number, r: number, width: number, d0: number, d1: number, p: Paint): void {
    this.arch(u, y, r, r, width, d0, d1, p)
    this.arch(u, y, -r, -r, -width, d0, d1, p)
  }

  /** A turned solid on its own foot: (radius, height) pairs from the bottom. */
  turned(u: number, d: number, y: number, profile: readonly Point[], p: Paint, sides = 12, flutes = 0, squash = 1): void {
    if (this.afar) {
      const wide = Math.max(...profile.map(([r]) => r))
      if (wide < this.afar / 2 && !this.across) return
      sides = Math.min(sides, Math.max(6, Math.ceil(Math.PI / Math.acos(1 - Math.min(0.5, 0.2 / wide)))))
      flutes = 0
      let last = profile[0]!
      profile = profile.filter((q, i) => { const kept = !i || i === profile.length - 1 || Math.abs(q[0] - last[0]) > this.afar / 2 || Math.abs(q[1] - last[1]) > this.afar; if (kept) last = q; return kept })
    }
    const put = (k: number, [r, h]: Point, f: number): Local => {
      const a = (k / sides) * Math.PI * 2, s = r * (1 - (k % 2 ? f : 0))
      return [u + Math.cos(a) * s, y + h, d + Math.sin(a) * s * squash]
    }
    // Stone of no tone is one piece: whatever is turned has no courses in it.
    const tone = p.kind === KINDS.stone ? 0 : 0.5, { least } = this
    if (!least && profile.every(([r]) => r < 0.25)) this.least = 1
    for (let i = 0; i + 1 < profile.length; i += 1) {
      const low = profile[i]!, high = profile[i + 1]!
      const slope = Math.atan2(low[0] - high[0], high[1] - low[1]), ny = Math.sin(slope), nr = Math.cos(slope)
      for (let k = 0; k < sides; k += 1) {
        const normal = (at: number): Local => { const a = (at / sides) * Math.PI * 2; return [Math.cos(a) * nr, ny, Math.sin(a) * nr] }
        // Anticlockwise from outside: the angle grows to the left.
        this.quad(put(k + 1, low, flutes), put(k, low, flutes), put(k, high, flutes), put(k + 1, high, flutes), p, tone, 1,
          flutes ? undefined : [normal(k + 1), normal(k), normal(k), normal(k + 1)])
      }
    }
    this.least = least
  }
  /** Base, shaft and a Corinthian block of a capital. */
  column(u: number, d: number, y0: number, y1: number, r: number, p: Paint, sides = 16, flutes = 0.07): void {
    const h = y1 - y0, cap = r * 2.3, foot = r * 0.9
    this.box(u - r * 1.4, u + r * 1.4, y0, y0 + foot * 0.4, d - r * 1.4, d + r * 1.4, p)
    this.nearer(r < 0.7, () => this.turned(u, d, y0 + foot * 0.4, [[r * 1.35, 0], [r * 1.35, foot * 0.25], [r * 1.12, foot * 0.4], [r * 1.18, foot * 0.55], [r, foot * 0.65]], p, 12))
    const shaft = h - cap - foot
    // In more drums where every spot is worn in its own way.
    this.turned(u, d, y0 + foot, this.weather ? [[r, 0], [r, shaft * 0.1], [r * 0.99, shaft * 0.25], [r * 0.975, shaft * 0.45], [r * 0.93, shaft * 0.7], [r * 0.86, shaft]] : [[r, 0], [r * 0.98, h * 0.4], [r * 0.86, shaft]], p, sides, flutes)
    this.turned(u, d, y1 - cap, [[r * 0.88, 0], [r * 1.0, 0.02], [r * 0.95, cap * 0.3], [r * 1.16, cap * 0.38], [r * 1.0, cap * 0.62], [r * 1.42, cap * 0.86]], p, 8, 0.16)
    this.box(u - r * 1.4, u + r * 1.4, y1 - cap * 0.14, y1, d - r * 1.4, d + r * 1.4, p)
    // Its leaves are for those who stand under it.
    const least = this.least
    this.least = 2
    carving.acanthus(this, u, d, y1 - cap, r, cap, p)
    this.least = least
  }
  pilaster(u: number, w: number, y0: number, y1: number, d: number, out: number, p: Paint, capital = 0.6): void {
    this.box(u - w * 0.58, u + w * 0.58, y0, y0 + w * 0.5, d, d + out * 1.4, p)
    this.box(u - w / 2, u + w / 2, y0 + w * 0.5, y1 - capital, d, d + out, p)
    this.mould(u - w * 0.6, u + w * 0.6, y1 - capital, [[out, 0], [out * 1.25, capital * 0.2], [out * 1.1, capital * 0.5], [out * 1.7, capital * 0.85], [out * 1.7, capital], [0, capital]], p, d)
  }

  /** Triangular, with its raking cornices. */
  pediment(u0: number, u1: number, y: number, h: number, d: number, out: number, p: Paint, field: Paint): void {
    const m = (u0 + u1) / 2, t = Math.min(0.55, h * 0.24), { least } = this
    if (!least && h < 0.7) this.least = 1
    // Clear of the wall it leans on, which is often in that very plane.
    const f = d + Math.min(0.12, out * 0.3)
    this.quad([u0, y, f], [u1, y, f], [m, y + h, f], [m, y + h, f], field)
    for (const [ua, ub] of [[u0, m], [m, u1]] as const) {
      const ya = ua === u0 ? y : y + h, yb = ub === u1 ? y : y + h
      this.quad([ua, ya, d + out], [ub, yb, d + out], [ub, yb + t, d + out], [ua, ya + t, d + out], p)
      this.quad([ua, ya, d], [ub, yb, d], [ub, yb, d + out], [ua, ya, d + out], p)
      this.quad([ua, ya + t, d + out], [ub, yb + t, d + out], [ub, yb + t, d - 0.6], [ua, ya + t, d - 0.6], p)
    }
    this.least = least
  }
  railing(u0: number, u1: number, y: number, h: number, d0: number, d1: number, p: Paint = RAIL): void {
    this.panel(u0, u1, y, y + h, d1, p)
    this.quad([u0, y, d0], [u0, y, d1], [u0, y + h, d1], [u0, y + h, d0], p)
    this.quad([u1, y, d1], [u1, y, d0], [u1, y + h, d0], [u1, y + h, d1], p)
  }
  /** Slab, brackets and iron. */
  balcony(u: number, w: number, y: number, out: number, d: number, slab: Paint, h = 0.98): void {
    this.mould(u - w / 2, u + w / 2, y - 0.24, [[out * 0.7, 0], [out * 0.92, 0.1], [out, 0.14], [out, 0.24], [0, 0.24]], slab, d)
    this.railing(u - w / 2 + 0.05, u + w / 2 - 0.05, y, h, d, d + out - 0.06)
  }
  /** Pedestals with turned balusters between them. */
  balustrade(u0: number, u1: number, y: number, h: number, d: number, p: Paint, every = 4, finial = 0): void {
    const n = Math.max(1, Math.round((u1 - u0) / every)), step = (u1 - u0) / n
    const turned: Paint = { rgb: p.rgb, kind: KINDS.baluster }
    for (let i = 0; i <= n; i += 1) {
      const u = u0 + i * step
      this.block(u - 0.3, u + 0.3, y, y + h * 1.08, d - 0.5, d, p)
      if (finial) this.turned(u, d - 0.25, y + h * 1.08, [[0.24, 0], [0.1, finial * 0.12], [0.24, finial * 0.35], [0.2, finial * 0.6], [0.06, finial * 0.75], [0.1, finial * 0.88], [0, finial]], p, 7)
      if (i === n) break
      this.block(u + 0.3, u + step - 0.3, y, y + h * 0.16, d - 0.42, d - 0.06, p)
      this.block(u + 0.3, u + step - 0.3, y + h * 0.84, y + h, d - 0.42, d - 0.06, p)
      this.panel(u + 0.3, u + step - 0.3, y + h * 0.16, y + h * 0.84, d - 0.24, turned)
    }
  }
  /** A robed figure: from the square nobody sees more than its folds and its gesture. */
  statue(u: number, y: number, d: number, h: number, p: Paint): void { carving.statue(this, u, y, d, h, p) }
  /** Carving: leaves round an oval, or along a stem. */
  relief(u: number, y: number, w: number, h: number, d: number, p: Paint, lobes = 14): void { carving.relief(this, u, y, w, h, d, p, lobes) }


  /** A fan of leaves that stands on a ledge, `h` high, the way they crown a window. */
  palmette(u: number, y: number, h: number, d: number, p: Paint, leaves = 7): void {
    for (let i = 0; i < leaves; i += 1) {
      const a = Math.PI * (0.04 + (0.92 * i) / (leaves - 1)), c = Math.cos(a), long = h * (0.62 + 0.38 * Math.sin(a) ** 2)
      carving.leaf(this, u + c * h * 0.04, y, a, long, (h * 2.1) / leaves, d, p, c > 0.05 ? -0.5 : c < -0.05 ? 0.5 : 0)
    }
  }
  /** A coat of arms: the shield on its cartouche, a crown over it and leaves that fall at both sides. */
  arms(u: number, y: number, w: number, h: number, d: number, p: Paint): void {
    const outline = [[-0.5, 1], [0.5, 1], [0.52, 0.5], [0.4, 0.2], [0, 0], [-0.4, 0.2], [-0.52, 0.5]] as const
    const plate = (k: number, d0: number, d1: number, shade: number): void => {
      const at = ([a, b]: Point): Point => [u + a * w * k, y + h * 0.35 + (b - 0.5) * h * 0.7 * k]
      outline.forEach((q, i) => {
        const a = at(q), b = at(outline[(i + 1) % outline.length]!)
        this.quad([...a, d1], [...b, d1], [...b, d0], [...a, d0], p, 0.5, shade)
        this.quad([u, y + h * 0.35, d1], [...b, d1], [...a, d1], [...a, d1], p, 0.5, shade)
      })
    }
    plate(1, d, d + 0.14, 0.85)
    plate(0.78, d + 0.1, d + 0.2, 1)
    this.box(u - 0.02, u + 0.02, y + h * 0.12, y + h * 0.6, d + 0.2, d + 0.225, p)
    this.box(u - w * 0.36, u + w * 0.36, y + h * 0.36, y + h * 0.39, d + 0.2, d + 0.225, p)
    this.box(u - w * 0.4, u + w * 0.4, y + h * 0.71, y + h * 0.79, d, d + 0.24, p)
    for (let i = -2; i <= 2; i += 1) { this.box(u + i * w * 0.17 - w * 0.055, u + i * w * 0.17 + w * 0.055, y + h * 0.79, y + h * (0.93 - 0.02 * Math.abs(i)), d + 0.05, d + 0.2, p); this.turned(u + i * w * 0.17, d + 0.13, y + h * (0.92 - 0.02 * Math.abs(i)), [[0, 0], [w * 0.05, w * 0.05], [0, w * 0.1]], p, 5) }
    for (const s of [-1, 1]) for (const [q, t] of [[0.62, 0.1], [0.7, 0.34], [0.64, 0.58]] as const) this.palmette(u + s * w * q, y + h * t, h * 0.2, d, p, 5)
  }

  /** A flat shape hung on the wall, its outline and then its holes: whole, or not drawn, whatever the size of its pieces. */
  figure(rings: readonly (readonly Point[])[], d: number, p: Paint): void {
    if (this.least > this.finest) return
    const all = rings.flat(), at = all.map(([u, y]) => this.vertex(u, y, d, 0, 0, 1, p, 0.5, 1))
    for (const [a, b, c] of triangles(rings[0]!, rings.slice(1))) {
      const [p0, p1, p2] = [all[a]!, all[b]!, all[c]!], turn = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0])
      this.corner(this.least, at[a]!, at[turn > 0 ? b : c]!, at[turn > 0 ? c : b]!)
    }
  }

  /** A flat roof, or any level polygon, in city coordinates. The less it looks `up`, the more of the snow on it has melted. */
  slab(ring: readonly Point[], y: number, p: Paint, up = 1): void {
    const saved = [this.ox, this.oz, this.ux, this.uz] as const
    ;[this.ox, this.oz, this.ux, this.uz] = [0, 0, 1, 0]
    const base = this.position.length / 3
    const side = Math.sqrt(1 - up * up)
    for (const [x, z] of ring) this.vertex(x, y, z, side * 0.58, up, side * 0.81, p, 0.5, up < 1 ? 0.8 : 0.6)
    for (const [a, b, c] of triangles(ring)) this.corner(0, base + a, base + b, base + c)
    ;[this.ox, this.oz, this.ux, this.uz] = saved
  }

  carve(): Stone {
    const index = new Uint32Array(this.index.reduce((sum, { length }) => sum + length, 0)), upTo: DrawnUpTo = [0, 0, 0, 0]
    let end = 0
    this.index.forEach((part, k) => { index.set(part.done(), end); upTo[k] = end += part.length })
    return {
      position: this.position.done(), face: this.face.done(), paint: this.paints.done(), wash: this.wash.done(), index, upTo,
    }
  }
}
