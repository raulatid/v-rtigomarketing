import { STEEP, type Creases } from './creases'
import { EYE, LIGHTS, STRIDE, type Sheet, type Size } from './sheet'

/** One ink on each side of the paper, a byte a point: what the outside is decorated with, and the words inside. The same red as `--ink` in the stylesheet. */
export interface Prints { width: number; height: number; fine: number; outer: Uint8Array; inner: Uint8Array }
/** The sweet seen from above, already lit, `wide` radiuses across. */
export interface Picture { size: number; wide: number; data: Uint8ClampedArray }
export interface SweetPose { x: number; y: number; z: number; turn: number; tilt: number; size: number; bitten: number }
export interface Crumb { x: number; y: number; z: number; r: number; seed: number; sugar: boolean }
export interface Tone { key: number[]; sky: number[]; up: number[]; under: number[]; sweet: number[]; shade: number[]; dark: number }

/** The table's light: the tower's lamps on one side and the evening on the other, or a day by a window. */
export const DUSK: Tone = { key: [0.74, 0.56, 0.355], sky: [0.125, 0.18, 0.31], up: [0.1, 0.125, 0.195], under: [0.09, 0.06, 0.035], sweet: [1, 1, 1], shade: [3, 6, 16], dark: 0.58 }
export const DAY: Tone = { key: [0.92, 0.85, 0.77], sky: [0.31, 0.33, 0.37], up: [0.29, 0.305, 0.335], under: [0.17, 0.16, 0.15], sweet: [0.98, 1.03, 1.14], shade: [44, 40, 52], dark: 0.3 }

const PAPER = [0.93, 0.915, 0.885], INK = [0.49, 0.063, 0.137], DOUGH = [0.74, 0.5, 0.25], THROUGH = [0.03, 0.13, 0.33]
/** CSS pixels to a cell of the two maps of heights. */
const CELL = 4, GRID = 36

const TONE = new Uint8ClampedArray(2049)
for (let i = 0; i <= 2048; i++) { const l = 1 - Math.exp(-(i / 1024) * 2.25), s = l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055; TONE[i] = Math.round(s * 255) }
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => { const s = i / 255, l = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; return -Math.log(1 - Math.min(0.988, l)) / 2.25 })
const shown = (v: number): number => TONE[v < 0 ? 0 : v > 2 ? 2048 : (v * 1024) | 0]

export interface Look {
  /** How much of the notice is printed on it, and how high it all is, for its shadow. */
  words: number; air?: number
  /** The sheet is as it was last time: only the sweet and the crumbs are drawn again. */
  still?: boolean
}
export interface Painter {
  width: number; height: number; pixels: Uint8ClampedArray<ArrayBuffer>
  /** Draws one frame and says which part of the picture has changed, in pixels. */
  frame(sheet: Sheet | null, sweet: SweetPose | null, crumbs: readonly Crumb[], look: Look): [number, number, number, number]
}

export function newPainter(size: Size, wide: number, tall: number, ratio: number, tone: Tone, creases: Creases, prints: Prints, pictures: readonly Picture[]): Painter {
  const width = Math.ceil(wide * ratio), height = Math.ceil(tall * ratio), pixels = new Uint8ClampedArray(width * height * 4), depth = new Float32Array(width * height)
  const mw = Math.ceil(wide / CELL) + 24, mh = Math.ceil(tall / CELL) + 24, cells = mw * mh
  const cast = new Float32Array(cells), cast2 = new Float32Array(cells), above = new Float32Array(cells), spare = new Float32Array(cells), ground = new Float32Array(cells)
  const { w, h } = size, half = h / 2, [L] = LIGHTS, slipX = L[0] / L[2], slipY = L[1] / L[2]
  const { slope, cloud, fine: cf, width: cw, height: ch } = creases, { outer, inner, fine: pf, width: pw, height: ph } = prints
  let dirty: [number, number, number, number] = [0, 0, 0, 0]

  /** The highest thing over each cell of a map. */
  const heights = (map: Float32Array, ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number): void => {
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-4) return
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(mw - 1, Math.ceil(Math.max(ax, bx, cx)))
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(mh - 1, Math.ceil(Math.max(ay, by, cy)))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area, q = 1 - u - v
      if (u < -0.12 || v < -0.12 || q < -0.12) continue
      const z = u * az + v * bz + q * cz, i = y * mw + x
      if (z > map[i]) map[i] = z
    }
  }
  const both = (P: ArrayLike<number>, a: number, b: number, c: number): void => {
    const e = 12
    // What is high up takes the sky from nobody.
    const low = (z: number): number => z * Math.max(0, 1 - z / 170)
    heights(above, P[a] / CELL + e, P[a + 1] / CELL + e, low(P[a + 2]), P[b] / CELL + e, P[b + 1] / CELL + e, low(P[b + 2]), P[c] / CELL + e, P[c + 1] / CELL + e, low(P[c + 2]))
    heights(cast, (P[a] - P[a + 2] * slipX) / CELL + e, (P[a + 1] - P[a + 2] * slipY) / CELL + e, P[a + 2], (P[b] - P[b + 2] * slipX) / CELL + e, (P[b + 1] - P[b + 2] * slipY) / CELL + e, P[b + 2], (P[c] - P[c + 2] * slipX) / CELL + e, (P[c + 1] - P[c + 2] * slipY) / CELL + e, P[c + 2])
  }
  const blur = (map: Float32Array, r: number): void => {
    const n = 1 / (r * 2 + 1)
    for (let y = 0; y < mh; y++) {
      let sum = 0
      const row = y * mw
      for (let x = -r; x <= r; x++) sum += map[row + Math.max(0, x)]
      for (let x = 0; x < mw; x++) { spare[row + x] = sum * n; sum += map[row + Math.min(mw - 1, x + r + 1)] - map[row + Math.max(0, x - r)] }
    }
    for (let x = 0; x < mw; x++) {
      let sum = 0
      for (let y = -r; y <= r; y++) sum += spare[Math.max(0, y) * mw + x]
      for (let y = 0; y < mh; y++) { map[y * mw + x] = sum * n; sum += spare[Math.min(mh - 1, y + r + 1) * mw + x] - spare[Math.max(0, y - r) * mw + x] }
    }
  }
  /** Between the cells of a map, at a point of the stage. */
  const read = (map: Float32Array, x: number, y: number): number => {
    const X = x / CELL + 12, Y = y / CELL + 12, i = X | 0, j = Y | 0
    if (i < 0 || j < 0 || i >= mw - 1 || j >= mh - 1) return 0
    const f = X - i, g = Y - j, o = j * mw + i
    return (map[o] * (1 - f) + map[o + 1] * f) * (1 - g) + (map[o + mw] * (1 - f) + map[o + mw + 1] * f) * g
  }
  /** How much of the key light gets to a point, softly; tissue lets some through. */
  const lit = (x: number, y: number, z: number, slack: number): number => {
    const X = x - z * slipX, Y = y - z * slipY, m = read(cast, X, Y), d = m - z - slack
    if (d <= 0) return 1
    const spread = Math.max(1.5, read(cast2, X, Y) - m * m), p = spread / (spread + d * d)
    return p < 0.18 ? 0 : (p - 0.18) / 0.82
  }
  const shut = (x: number, y: number, z: number, reach: number): number => { const d = read(above, x, y) - z - 1; return d <= 0 ? 0 : d / (d + reach) }

  const P = new Float64Array(14), GX = new Float64Array(14), GY = new Float64Array(14), seal = size.r + 14
  let words = 0, S = new Float32Array(0), back = 0, inside = 0
  /**
   * The light is settled at the points of the mesh, on whichever side of the paper is up there: a colour, and how it
   * changes with the slope of a crease along the sheet and across it. What is left for each pixel is adding.
   */
  const shade = ({ points, cols, rows }: Sheet): void => {
    if (S.length !== points.length) S = new Float32Array(points.length)
    for (let i = 0, o = 0; i <= cols; i++) for (let j = 0; j < rows; j++, o += STRIDE) {
      const x = points[o], y = points[o + 1], z = points[o + 2], side = points[o + 9] >= 0 ? 1 : -1, near = lit(x, y, z, 2.4), dim = 1 - 0.7 * shut(x, y, z, 22)
      const key = points[o + 3] * side, sky = points[o + 6] * side, up = points[o + 9] * side
      // Lit from in front it shines; lit from behind it glows, less.
      const k = key > 0 ? 0.12 + 0.88 * near : -0.42 * (0.35 + 0.65 * near), h = sky > 0 ? 1 : -0.4
      // Where it lies on the sweet, tissue lets its colour through.
      const t = Math.abs((j / (rows - 1) - 0.5) * size.h), warm = side > 0 ? 0 : 1 - Math.max(0, Math.min(1, (t - size.r + 14) / 14))
      S[o] = x; S[o + 1] = y; S[o + 2] = z
      for (let c = 0; c < 3; c++) {
        const a = k * tone.key[c], b = h * tone.sky[c], d = 0.5 * dim * (tone.up[c] - tone.under[c]), body = PAPER[c] * (1 - THROUGH[c] * warm)
        S[o + 3 + c] = body * (key * a + sky * b + up * d + 0.5 * dim * (tone.up[c] + tone.under[c]))
        S[o + 6 + c] = -side * body * (points[o + 4] * a + points[o + 7] * b + points[o + 10] * d) * back
        S[o + 9 + c] = -side * body * (points[o + 5] * a + points[o + 8] * b + points[o + 11] * d) * back
      }
    }
  }
  /** One triangle of the sheet: `s` and `t` are where its corners are on the paper. */
  const paper = (a: number, b: number, c: number, sa: number, ta: number, sb: number, tb: number, sc: number, tc: number): void => {
    const x0 = S[a] * ratio, y0 = S[a + 1] * ratio, x1 = S[b] * ratio, y1 = S[b + 1] * ratio, x2 = S[c] * ratio, y2 = S[c + 1] * ratio
    const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
    if (Math.abs(area) < 1e-3) return
    const top = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5)), low = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2) - 0.5))
    if (low < top) return
    const inv = 1 / area, seen = area > 0
    for (let k = 0; k < 12; k++) {
      const u = k < 10 ? S[a + 2 + k] : k === 10 ? sa : ta, v = (k < 10 ? S[b + 2 + k] : k === 10 ? sb : tb) - u, q = (k < 10 ? S[c + 2 + k] : k === 10 ? sc : tc) - u
      GX[k] = (v * (y2 - y0) - q * (y1 - y0)) * inv
      GY[k] = (q * (x1 - x0) - v * (x2 - x0)) * inv
      P[k] = u - GX[k] * x0 - GY[k] * y0
    }
    const zx = GX[0], ax = GX[1], bx = GX[2], cx = GX[3], dx = GX[4], ex = GX[5], fx = GX[6], gx = GX[7], hx = GX[8], ix = GX[9], sx = GX[10], tx = GX[11]
    const rough = Math.max(Math.abs(ta), Math.abs(tb), Math.abs(tc)) > half - 7 || Math.min(sa, sb, sc) < 2 || Math.max(sa, sb, sc) > w - 2
    for (let y = top; y <= low; y++) {
      const Y = y + 0.5
      let from = Infinity, to = -Infinity
      if ((y0 <= Y) !== (y1 <= Y)) { const x = x0 + ((Y - y0) / (y1 - y0)) * (x1 - x0); from = x; to = x }
      if ((y1 <= Y) !== (y2 <= Y)) { const x = x1 + ((Y - y1) / (y2 - y1)) * (x2 - x1); if (x < from) from = x; if (x > to) to = x }
      if ((y2 <= Y) !== (y0 <= Y)) { const x = x2 + ((Y - y2) / (y0 - y2)) * (x0 - x2); if (x < from) from = x; if (x > to) to = x }
      const left = Math.max(0, Math.ceil(from - 0.5)), right = Math.min(width - 1, Math.ceil(to - 0.5) - 1)
      if (right < left) continue
      const X = left + 0.5
      let z = P[0] + zx * X + GY[0] * Y, r0 = P[1] + ax * X + GY[1] * Y, g0 = P[2] + bx * X + GY[2] * Y, b0 = P[3] + cx * X + GY[3] * Y
      let rs = P[4] + dx * X + GY[4] * Y, gs = P[5] + ex * X + GY[5] * Y, bs = P[6] + fx * X + GY[6] * Y
      let rt = P[7] + gx * X + GY[7] * Y, gt = P[8] + hx * X + GY[8] * Y, bt = P[9] + ix * X + GY[9] * Y
      let s = P[10] + sx * X + GY[10] * Y, t = P[11] + tx * X + GY[11] * Y + half
      for (let x = left, i = y * width + left; x <= right; x++, i++, z += zx, r0 += ax, g0 += bx, b0 += cx, rs += dx, gs += ex, bs += fx, rt += gx, gt += hx, bt += ix, s += sx, t += tx) {
        if (z <= depth[i]) continue
        let rim = 1
        if (rough) {
          // Pinked at both ends, cut straight along the sides.
          const saw = s * 0.142857, tooth = Math.abs(saw - Math.floor(saw) - 0.5) * 7, end = (t < half ? t : h - t) - tooth, side = s < w - s ? s : w - s
          rim = (end < side ? end : side) * ratio + 0.5
          if (rim <= 0.04) continue
        }
        const u = (s * cf) | 0, v = (t * cf) | 0, o = (v < 0 ? 0 : v >= ch ? ch - 1 : v) * cw + (u < 0 ? 0 : u >= cw ? cw - 1 : u), along = slope[o * 2], across = slope[o * 2 + 1], fibre = 1 + (cloud[o] - 128) * 0.0007
        let r = r0 + rs * along + rt * across, g = g0 + gs * along + gt * across, b = b0 + bs * along + bt * across
        // However steep, a crease in white paper is never half as light as the paper round it.
        if (r < r0 * 0.5) r = r0 * 0.5
        if (g < g0 * 0.52) g = g0 * 0.52
        if (b < b0 * 0.56) b = b0 * 0.56
        r *= fibre; g *= fibre; b *= fibre
        const p = i * 4
        let R = TONE[r < 0 ? 0 : r > 2 ? 2048 : (r * 1024) | 0], G = TONE[g < 0 ? 0 : g > 2 ? 2048 : (g * 1024) | 0], B = TONE[b < 0 ? 0 : b > 2 ? 2048 : (b * 1024) | 0]
        // The ink, from this side or through the paper: multiplied as shown, the way the page lays its own words over it.
        const pu = (s * pf) | 0, pv = (t * pf) | 0, n = (pv < 0 ? 0 : pv >= ph ? ph - 1 : pv) * pw + (pu < 0 ? 0 : pu >= pw ? pw - 1 : pu), out = outer[n], into = inner[n]
        if (out + into > 0) {
          const far = t - half, ink = (seen ? Math.max(out * (far > seal || far < -seal ? 0.7 : 0.05), into * words) : Math.max(out, into * words * 0.1)) * 0.0039 * fibre
          R *= 1 + (INK[0] - 1) * ink; G *= 1 + (INK[1] - 1) * ink; B *= 1 + (INK[2] - 1) * ink
        }
        if (rim >= 1) { depth[i] = z; pixels[p] = R; pixels[p + 1] = G; pixels[p + 2] = B; pixels[p + 3] = 255 }
        else {
          if (rim > 0.5) depth[i] = z
          const under = (pixels[p + 3] / 255) * (1 - rim), all = rim + under, k = rim / all
          pixels[p] = pixels[p] * (1 - k) + R * k; pixels[p + 1] = pixels[p + 1] * (1 - k) + G * k; pixels[p + 2] = pixels[p + 2] * (1 - k) + B * k; pixels[p + 3] = all * 255
        }
      }
    }
  }

  // The sweet: its picture laid over its own shape, so it can tip and turn.
  const lumps = pictures.map(({ size: n, wide: across, data }) => Float32Array.from({ length: (GRID + 1) ** 2 }, (_, k) => {
    const u = (k % (GRID + 1)) / GRID, v = Math.floor(k / (GRID + 1)) / GRID, far = Math.hypot(u - 0.5, v - 0.5) * across
    const there = data[(Math.min(n - 1, Math.round(v * n)) * n + Math.min(n - 1, Math.round(u * n))) * 4 + 3] / 255
    return size.tall * Math.max(0, 1 - far ** 7) ** 0.42 * there
  }))
  const cake = new Float32Array((GRID + 1) ** 2 * 3), eyed = new Float32Array((GRID + 1) ** 2 * 3)
  const shapeSweet = (pose: SweetPose, sheet: Sheet | null): void => {
    const lump = lumps[pose.bitten], across = pictures[pose.bitten].wide * size.r, c = Math.cos(pose.turn), si = Math.sin(pose.turn), ct = Math.cos(pose.tilt), st = Math.sin(pose.tilt), seat = sheet?.sweet
    for (let k = 0; k < lump.length; k++) {
      const u = ((k % (GRID + 1)) / GRID - 0.5) * across * pose.size, v = (Math.floor(k / (GRID + 1)) / GRID - 0.5) * across * pose.size, z = lump[k] * pose.size
      let X = u * c - v * si, Z = z
      const Y = u * si + v * c, x1 = X * ct - Z * st
      Z = X * st + Z * ct + Math.abs(st) * size.r * pose.size * 0.9; X = x1
      if (seat) sheet.place(seat.x + X * seat.cos - Z * seat.sin + pose.x, Y + pose.y, seat.z + X * seat.sin + Z * seat.cos + pose.z, cake, k * 3)
      else { cake[k * 3] = size.x + size.at + X + pose.x; cake[k * 3 + 1] = size.y + Y + pose.y; cake[k * 3 + 2] = Z + pose.z }
      const near = EYE / (EYE - cake[k * 3 + 2])
      eyed[k * 3] = size.x + w / 2 + (cake[k * 3] - size.x - w / 2) * near
      eyed[k * 3 + 1] = size.y + (cake[k * 3 + 1] - size.y) * near
      eyed[k * 3 + 2] = cake[k * 3 + 2]
    }
  }
  const crust = (picture: Picture, a: number, b: number, c: number, ua: number, va: number, ub: number, vb: number, uc: number, vc: number): void => {
    const x0 = eyed[a] * ratio, y0 = eyed[a + 1] * ratio, x1 = eyed[b] * ratio, y1 = eyed[b + 1] * ratio, x2 = eyed[c] * ratio, y2 = eyed[c + 1] * ratio
    const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
    if (area < 1e-3) return
    const n = picture.size, data = picture.data
    const top = Math.max(0, Math.floor(Math.min(y0, y1, y2))), low = Math.min(height - 1, Math.ceil(Math.max(y0, y1, y2))), left = Math.max(0, Math.floor(Math.min(x0, x1, x2))), right = Math.min(width - 1, Math.ceil(Math.max(x0, x1, x2)))
    for (let y = top; y <= low; y++) for (let x = left; x <= right; x++) {
      const X = x + 0.5, Y = y + 0.5, p = ((x1 - X) * (y2 - Y) - (y1 - Y) * (x2 - X)) / area, q = ((x2 - X) * (y0 - Y) - (y2 - Y) * (x0 - X)) / area, r = 1 - p - q
      if (p < 0 || q < 0 || r < 0) continue
      const z = p * eyed[a + 2] + q * eyed[b + 2] + r * eyed[c + 2] + 0.6, i = y * width + x
      if (z <= depth[i]) continue
      const U = Math.max(0, Math.min(n - 1.001, (p * ua + q * ub + r * uc) * n - 0.5)), V = Math.max(0, Math.min(n - 1.001, (p * va + q * vb + r * vc) * n - 0.5)), iu = U | 0, iv = V | 0, f = U - iu, g = V - iv
      const o = (iv * n + iu) * 4, w1 = (1 - f) * (1 - g), w2 = f * (1 - g), w3 = (1 - f) * g, w4 = f * g, e = n * 4
      const alpha = (data[o + 3] * w1 + data[o + 7] * w2 + data[o + e + 3] * w3 + data[o + e + 7] * w4) / 255
      if (alpha < 0.03) continue
      if (x < inside) continue
      const near = lit((x + 0.5) / ratio, (y + 0.5) / ratio, z, 9), shade = 0.42 + 0.58 * near, j = i * 4
      if (alpha > 0.5) depth[i] = z
      for (let k = 0; k < 3; k++) {
        const value = shown(LINEAR[(data[o + k] * w1 + data[o + 4 + k] * w2 + data[o + e + k] * w3 + data[o + e + 4 + k] * w4) | 0] * tone.sweet[k] * (k === 2 ? 0.7 * shade + 0.3 : shade))
        pixels[j + k] = pixels[j + 3] ? pixels[j + k] * (1 - alpha) + value * alpha : value
      }
      pixels[j + 3] = Math.max(pixels[j + 3], alpha * 255)
    }
  }

  const bake = (picture: Picture): void => {
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const a = (j * (GRID + 1) + i) * 3, b = a + 3, d = a + (GRID + 1) * 3, c = d + 3, u = i / GRID, v = j / GRID, e = 1 / GRID
      crust(picture, a, b, c, u, v, u + e, v, u + e, v + e); crust(picture, a, c, d, u, v, u + e, v + e, u, v + e)
    }
  }

  const speck = ({ x, y, z: over, r, seed, sugar }: Crumb): void => {
    const under = Math.round(y * ratio) * width + Math.round(x * ratio), z = Math.max(over, (depth[under] ?? 0) + r * 0.5)
    const near = EYE / (EYE - z), X = (size.x + w / 2 + (x - size.x - w / 2) * near) * ratio, Y = (size.y + (y - size.y) * near) * ratio, R = r * near * ratio
    const dot = (cx: number, cy: number, radius: number, paint: (i: number, u: number, v: number, a: number) => void): void => {
      for (let j = Math.max(0, Math.floor(cy - radius)); j <= Math.min(height - 1, Math.ceil(cy + radius)); j++) for (let k = Math.max(0, Math.floor(cx - radius)); k <= Math.min(width - 1, Math.ceil(cx + radius)); k++) {
        const u = (k + 0.5 - cx) / radius, v = (j + 0.5 - cy) / radius, turn = Math.atan2(v, u), edge = 0.78 + 0.13 * Math.sin(turn * 3 + seed * 9) + 0.09 * Math.sin(turn * 5 + seed * 31), a = Math.min(1, (edge - Math.hypot(u, v)) * radius + 0.5)
        if (a > 0) paint(j * width + k, u, v, a)
      }
    }
    if (!sugar) dot((x - (z - (depth[under] ?? 0)) * slipX - r * 0.3) * ratio, (y - (z - (depth[under] ?? 0)) * slipY + r * 0.35) * ratio, R * 1.15, (i, _u, _v, a) => { const k = i * 4, s = a * 0.24 * Math.max(0.2, 1 - (z - (depth[under] ?? 0)) / 90); if (pixels[k + 3] > 128) for (let c = 0; c < 3; c++) pixels[k + c] *= 1 - s; else pixels[k + 3] = Math.max(pixels[k + 3], s * 150) })
    dot(X, Y, Math.max(0.7, R), (i, u, v, a) => {
      if (z + r < depth[i] - 4) return
      const grain = 0.8 + 0.35 * Math.abs(Math.sin(seed * 77 + u * 7.3 + v * 9.1) * Math.sin(v * 8.7 - u * 5.1 + seed * 13)), up = Math.sqrt(Math.max(0, 1 - u * u - v * v)), key = Math.max(0, u * L[0] + v * L[1] + up * L[2]), k = i * 4, fade = sugar ? a * 0.75 : a
      for (let c = 0; c < 3; c++) {
        const value = shown((sugar ? 0.95 : DOUGH[c] * grain) * (key * tone.key[c] * 1.15 + up * tone.sky[c] + tone.up[c] * 0.7))
        pixels[k + c] = pixels[k + 3] ? pixels[k + c] * (1 - fade) + value * fade : value
      }
      pixels[k + 3] = Math.max(pixels[k + 3], fade * 255)
    })
  }

  let kept: { pixels: Uint8ClampedArray; depth: Float32Array; words: number; area: typeof dirty } | null = null
  /** The part drawn over a sheet that lies still, last time; null when the last frame was a whole one. */
  let spot: typeof dirty | null = null
  const join = (a: typeof dirty, b: typeof dirty): typeof dirty => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]
  const frame: Painter['frame'] = (sheet, sweet, crumbs, look) => {
    const [ox, oy, oX, oY] = dirty
    if (look.still && kept?.words === look.words && sweet) {
      cast.fill(0); cast2.fill(0)
      shapeSweet(sweet, sheet)
      let a = wide, b = tall, c = 0, d = 0
      const reach = (x: number, y: number): void => { a = Math.min(a, x - 24); b = Math.min(b, y - 24); c = Math.max(c, x + 24); d = Math.max(d, y + 24) }
      for (let k = 0; k < eyed.length; k += 3) reach(eyed[k], eyed[k + 1])
      // A crumb and its shadow are apart by as much as it is high.
      for (const { x, y, z } of crumbs) { reach(x - z, y - z * 0.4); reach(x + z * 0.3, y + z * 0.7) }
      const next: typeof dirty = [Math.max(0, Math.floor(a * ratio)), Math.max(0, Math.floor(b * ratio)), Math.min(width, Math.ceil(c * ratio)), Math.min(height, Math.ceil(d * ratio))]
      const now = spot ? join(spot, next) : [0, 0, width, height] as typeof dirty
      for (let y = now[1]; y < now[3]; y++) {
        const from = y * width + now[0], to = y * width + now[2]
        pixels.set(kept.pixels.subarray(from * 4, to * 4), from * 4)
        depth.set(kept.depth.subarray(from, to), from)
      }
      bake(pictures[sweet.bitten])
      for (const crumb of crumbs) speck(crumb)
      spot = next
      dirty = join(kept.area, next)
      return now
    }
    spot = null
    for (let y = oy; y < oY; y++) pixels.fill(0, (y * width + ox) * 4, (y * width + oX) * 4)
    for (let y = oy; y < oY; y++) depth.fill(0, y * width + ox, y * width + oX)
    cast.fill(0); above.fill(0)
    words = look.words; back = 1 / STEEP
    let x0 = wide, y0 = tall, x1 = 0, y1 = 0
    const reach = (x: number, y: number, z: number): void => { x0 = Math.min(x0, x - z * slipX - 20, x - 20); y0 = Math.min(y0, y - 20); x1 = Math.max(x1, x + 20); y1 = Math.max(y1, y - z * slipY + 20, y + 20) }
    if (sheet) {
      const { points, cols, rows } = sheet, R = rows * STRIDE
      for (let i = 0; i < cols; i += 2) for (let j = 0; j < rows - 1; j += 2) {
        const i2 = Math.min(cols, i + 2) * R, j2 = Math.min(rows - 1, j + 2) * STRIDE, a = i * R + j * STRIDE, b = i2 + j * STRIDE, c = i2 + j2, d = i * R + j2
        both(points, a, b, c); both(points, a, c, d)
        reach(points[a], points[a + 1], points[a + 2]); reach(points[c], points[c + 1], points[c + 2])
      }
    }
    if (sweet) {
      shapeSweet(sweet, sheet)
      for (let j = 0; j < GRID; j += 2) for (let i = 0; i < GRID; i += 2) {
        const a = (j * (GRID + 1) + i) * 3, b = a + 6, d = a + (GRID + 1) * 6, c = d + 6
        // The foot of the picture is not the foot of the sweet: only what stands up is in the way of the light.
        if (lumps[sweet.bitten][a / 3] + lumps[sweet.bitten][b / 3] + lumps[sweet.bitten][c / 3] + lumps[sweet.bitten][d / 3] < 12) continue
        both(cake, a, b, c); both(cake, a, c, d)
        reach(cake[a], cake[a + 1], cake[a + 2]); reach(cake[c], cake[c + 1], cake[c + 2])
      }
    }
    for (const { x, y, z } of crumbs) reach(x, y, z)
    for (let i = 0; i < cells; i++) cast2[i] = cast[i] * cast[i]
    const far = 1 + Math.min(9, Math.round((look.air ?? 0) / 32)), dark = tone.dark / (1 + (look.air ?? 0) / 260)
    for (let n = 0; n < 2; n++) { blur(cast, far); blur(cast2, far); blur(above, 2) }

    if (sheet) {
      const { cols, rows } = sheet, R = rows * STRIDE, ds = w / cols, dt = h / (rows - 1)
      shade(sheet)
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows - 1; j++) {
        const a = i * R + j * STRIDE, b = a + R, c = b + STRIDE, d = a + STRIDE, s = i * ds, t = j * dt - half
        paper(a, b, c, s, t, s + ds, t, s + ds, t + dt); paper(a, c, d, s, t, s + ds, t + dt, s, t + dt)
      }
    }
    x0 = Math.max(0, Math.floor(x0 * ratio)); y0 = Math.max(0, Math.floor(y0 * ratio)); x1 = Math.min(width, Math.ceil(x1 * ratio)); y1 = Math.min(height, Math.ceil(y1 * ratio))
    // What it all does to the table: nothing but shade.
    for (let j = 0, o = 0; j < mh; j++) for (let i = 0; i < mw; i++, o++) {
      const X = (i - 12) * CELL, Y = (j - 12) * CELL, d = above[o]
      ground[o] = d < 0.01 && cast[o] < 0.01 ? 0 : dark * (1 - (0.1 + 0.9 * lit(X, Y, 0, 0.4)) * (1 - 0.6 * (d / (d + 12))))
    }
    for (let y = y0; y < y1; y++) for (let x = x0, i = y * width + x0; x < x1; x++, i++) {
      const p = i * 4, there = pixels[p + 3]
      if (there === 255) continue
      const all = there + (1 - there / 255) * read(ground, (x + 0.5) / ratio, (y + 0.5) / ratio) * 255
      if (all < 1) continue
      const k = there / all
      for (let c = 0; c < 3; c++) pixels[p + c] = tone.shade[c] * (1 - k) + pixels[p + c] * k
      pixels[p + 3] = all
    }
    if (look.still) kept = { pixels: pixels.slice(), depth: depth.slice(), words, area: [x0, y0, x1, y1] }
    if (sweet) {
      inside = 0
      if (sheet?.rolling) { inside = width; for (let i = 0; i <= sheet.cols; i++) inside = Math.min(inside, sheet.points[(i * sheet.rows + (sheet.rows >> 1)) * STRIDE] * ratio + 1.5) }
      bake(pictures[sweet.bitten])
    }
    for (const crumb of crumbs) speck(crumb)
    const now: typeof dirty = [Math.min(ox, x0), Math.min(oy, y0), Math.max(oX, x1), Math.max(oY, y1)]
    dirty = x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : [0, 0, 0, 0]
    return now
  }
  return { width, height, pixels, frame }
}
