import { MAP_MIN, MAP_SIZE } from './format'

/** One triangle seen from above, onto a square map of `size` cells: the highest value stays. */
export function raster(out: Uint8Array | Float32Array, size: number, p: Float32Array, a: number, b: number, c: number, value: number, onlyFree = false): void {
  const s = size / MAP_SIZE
  const ax = (p[a]! - MAP_MIN.x) * s, ay = (p[a + 2]! - MAP_MIN.z) * s
  const bx = (p[b]! - MAP_MIN.x) * s, by = (p[b + 2]! - MAP_MIN.z) * s
  const cx = (p[c]! - MAP_MIN.x) * s, cy = (p[c + 2]! - MAP_MIN.z) * s
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
  if (Math.abs(area) < 1e-6) return
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx)))
  const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy)))
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const px = x + 0.5, py = y + 0.5
      const u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area
      const v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area
      if (u < -0.001 || v < -0.001 || u + v > 1.001) continue
      const at = y * size + x
      if (onlyFree && out[at] !== 0) continue
      if (out[at]! < value || onlyFree) out[at] = value
    }
  }
}
