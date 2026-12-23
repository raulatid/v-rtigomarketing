import { dice, smooth, type Size } from './sheet'

/** The slope of the paper's creases, two bytes a point: along the sheet and across it. `fine` points to the pixel. */
export interface Creases { width: number; height: number; fine: number; slope: Int8Array; cloud: Uint8Array }

/** A slope of 1 is this many units. None gets past 0.8: at a sharp fold paper stands up, it does not go black. */
export const STEEP = 150

/**
 * Tissue that has been round a sweet: a crease wherever the twist gathered it, a softer one at each corner of the
 * roll, and the small facets of having been handled. Quieter where the words are.
 */
export function crease({ w, h, at, r }: Size, fine: number): Creases {
  const width = Math.ceil(w * fine) + 1, height = Math.ceil(h * fine) + 1, H = new Float32Array(width * height), chance = dice(29), half = h / 2
  const between = (a: number, b: number): number => a + (b - a) * chance()

  /** One crease from a point to another: a ridge that falls away on both sides, one side quicker than the other. */
  const ridge = (x0: number, y0: number, x1: number, y1: number, high: number, wide: number, lean: number): void => {
    const lx = x1 - x0, ly = y1 - y0, long = Math.hypot(lx, ly) || 1, ux = lx / long, uy = ly / long, pad = wide * 3.2
    const fromX = Math.max(0, Math.floor((Math.min(x0, x1) - pad) * fine)), toX = Math.min(width - 1, Math.ceil((Math.max(x0, x1) + pad) * fine))
    const fromY = Math.max(0, Math.floor((Math.min(y0, y1) - pad) * fine)), toY = Math.min(height - 1, Math.ceil((Math.max(y0, y1) + pad) * fine))
    const p = chance() * 6.3
    for (let Y = fromY; Y <= toY; Y++) for (let X = fromX; X <= toX; X++) {
      const dx = X / fine - x0, dy = Y / fine - y0, a = (dx * ux + dy * uy) / long
      if (a <= 0 || a >= 1) continue
      const off = -dx * uy + dy * ux + Math.sin(a * 5 + p) * wide * 0.35, side = off > 0 ? wide * (1 + lean) : wide * (1 - lean), d = Math.abs(off) / side
      if (d > 3.2) continue
      H[Y * width + X] += high * Math.exp(-d * 1.5) * Math.sqrt(a * (1 - a)) * 2
    }
  }

  // Facets: the sheet folded lightly along a few long lines.
  const folds = Array.from({ length: 17 }, () => { const a = chance() * Math.PI, x = chance() * w, y = (chance() - 0.5) * h; return { nx: Math.cos(a), ny: Math.sin(a), d: x * Math.cos(a) + y * Math.sin(a), k: between(-0.1, 0.1), far: between(26, 90) } })
  for (let Y = 0; Y < height; Y++) for (let X = 0; X < width; X++) {
    const s = X / fine, t = Y / fine - half
    let z = 0
    for (const f of folds) { const d = Math.abs(s * f.nx + t * f.ny - f.d); z += f.k * f.far * Math.exp(-d / f.far) }
    H[Y * width + X] = z
  }

  // Gathered at both necks, all along the sheet, fanning out to the edge and dying towards the sweet.
  const belly = r + 3, neck = belly + (half - belly) * 0.36
  for (const way of [-1, 1]) {
    for (let s = -4; s < w + 4; s += between(3.5, 10)) {
      const x = s, y = half + way * neck, out = between(0.45, 1.05) * (half - neck), into = between(0.25, 1) * (neck - belly) + (chance() < 0.3 ? between(10, 46) : 0)
      ridge(x, y - way * 3, x + between(-16, 16), y + way * out, between(-1.5, 1.7), between(1.1, 3.4), between(-0.5, 0.5))
      ridge(x, y + way * 2, x + between(-9, 9), y - way * into, between(-1.2, 1.3), between(1, 3), between(-0.5, 0.5))
    }
    for (let s = 0; s < w; s += between(9, 24)) ridge(s, half + way * (neck + between(-3, 3)), s + between(8, 22), half + way * (neck + between(-4, 4)), between(-0.8, 0.9), between(1, 2.2), 0)
  }
  // The corners of the roll, lap after lap.
  const face = r * 0.62, corner = r * 0.5, lap = (face + corner) * 4 + 30
  for (let s = at + face + corner * 0.5; s < w; s += lap / 4) ridge(s + between(-3, 3), 0, s + between(-3, 3), h, 0.75, 5, between(-0.4, 0.4))
  // Handled.
  for (let n = 0; n < 54; n++) {
    const x = chance() * w, y = chance() * h, a = chance() * Math.PI, l = between(18, 88), quiet = 0.4 + 0.6 * smooth(half * 0.5, half * 0.85, Math.abs(y - half))
    ridge(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, between(-0.75, 0.85) * quiet, between(0.9, 2.8), between(-0.6, 0.6))
  }

  const slope = new Int8Array(width * height * 2), cloud = new Uint8Array(width * height)
  const bite = (v: number): number => Math.round((v * 1.7 * STEEP) / (1 + Math.abs(v) * 2.1))
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x, l = x ? i - 1 : i, g = x < width - 1 ? i + 1 : i, u = y ? i - width : i, d = y < height - 1 ? i + width : i
    slope[i * 2] = bite((H[g] - H[l]) * fine * 0.5)
    slope[i * 2 + 1] = bite((H[d] - H[u]) * fine * 0.5)
  }
  // The fibres: tissue held to the light is never even.
  const grid = (n: number): Float32Array => Float32Array.from({ length: n * n }, () => chance())
  const coarse = grid(64), small = grid(128)
  const read = (g: Float32Array, n: number, x: number, y: number): number => {
    const X = Math.floor(x), Y = Math.floor(y), f = x - X, q = y - Y, a = (Y % n) * n, b = ((Y + 1) % n) * n, c = X % n, e = (X + 1) % n
    return (g[a + c] * (1 - f) + g[a + e] * f) * (1 - q) + (g[b + c] * (1 - f) + g[b + e] * f) * q
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const X = x / fine, Y = y / fine
    cloud[y * width + x] = 128 + (read(coarse, 64, X / 5.5, Y / 4) - 0.5) * 110 + (read(small, 128, X / 1.1, Y / 1.6) - 0.5) * 90
  }
  return { width, height, fine, slope, cloud }
}
