/**
 * What comes made for a place one goes up to (`*.bin.gz`, by `scripts/murcia-forms/pack.py`): each piece in columns of whole numbers, each told by how
 * far it is from the one before, so that they weigh little; and the pictures that go on them, with what is finer than their points.
 */
import * as THREE from 'three'
import type { Turns } from '../turns'

/** `low` and `span`: what its numbers stand for, from the least to the most. A normal has neither: it is folded in two (octahedral). `raw`: bytes that go to the card as they are. */
interface Column { name: string; parts: number; wide: 1 | 2; low?: number[]; span?: number[]; raw?: true; from: number }
interface Piece { name: string; points: number; corners: number; index: number; columns: Column[] }

export class FormPack {
  readonly pieces: readonly Piece[]
  private readonly bytes: Uint8Array
  constructor(buffer: ArrayBuffer) {
    const long = new DataView(buffer).getUint32(0, true)
    this.pieces = (JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long))) as { pieces: Piece[] }).pieces
    this.bytes = new Uint8Array(buffer, 4 + long)
  }

  private numbers(from: number, many: number, wide: 1 | 2): Int32Array {
    const { bytes } = this, out = new Int32Array(many), full = wide === 1 ? 0xff : 0xffff
    let last = 0
    for (let i = 0; i < many; i += 1) out[i] = last = (last + bytes[from + i]! + (wide > 1 ? bytes[from + many + i]! << 8 : 0)) & full
    return out
  }

  *geometry(name: string): Turns<THREE.BufferGeometry> {
    const piece = this.pieces.find((one) => one.name === name)
    if (!piece) throw new Error(`[city] there is no ${name} in it`)
    const { points, corners, columns } = piece, geometry = new THREE.BufferGeometry()
    for (const { name: title, parts, wide, low, span, raw, from } of columns) {
      const top = wide === 1 ? 255 : 65535, read = Array.from({ length: parts }, (_, k) => this.numbers(from + k * points * wide, points, wide))
      if (low && span) {
        const out = new Float32Array(points * parts)
        for (let k = 0; k < parts; k += 1) { const one = read[k]!, a = low[k]!, b = span[k]! / top; for (let i = 0; i < points; i += 1) out[i * parts + k] = a + one[i]! * b }
        geometry.setAttribute(title, new THREE.BufferAttribute(out, parts))
      } else if (raw) {
        const out = new Uint8Array(points * parts)
        for (let k = 0; k < parts; k += 1) { const one = read[k]!; for (let i = 0; i < points; i += 1) out[i * parts + k] = one[i]! }
        geometry.setAttribute(title, new THREE.BufferAttribute(out, parts, true))
      } else {
        const out = new Int16Array(points * 3), [a, b] = read as [Int32Array, Int32Array]
        for (let i = 0; i < points; i += 1) {
          let x = (a[i]! / top) * 2 - 1, y = (b[i]! / top) * 2 - 1
          const z = 1 - Math.abs(x) - Math.abs(y)
          if (z < 0) { const s = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(s)) * (y < 0 ? -1 : 1) }
          const l = 32767 / Math.hypot(x, y, z)
          out[i * 3] = Math.round(x * l)
          out[i * 3 + 1] = Math.round(y * l)
          out[i * 3 + 2] = Math.round(z * l)
        }
        geometry.setAttribute(title, new THREE.BufferAttribute(out, 3, true))
      }
      yield
    }
    // Each corner by how far it is behind the newest point there has been.
    const { bytes } = this, wide = points > 65535 ? 3 : 2, index = points > 65535 ? new Uint32Array(corners) : new Uint16Array(corners), at = piece.index
    let newest = 0
    for (let j = 0; j < corners; j += 1) {
      const back = bytes[at + j]! + (bytes[at + corners + j]! << 8) + (wide > 2 ? bytes[at + corners * 2 + j]! << 16 : 0)
      index[j] = newest - back
      if (!back) newest += 1
    }
    geometry.setIndex(new THREE.BufferAttribute(index, 1))
    geometry.computeBoundingSphere()
    return geometry
  }
}

/** A picture whose numbers are not colours. It is let go as soon as the card has it. */
export async function formPicture(url: string): Promise<THREE.Texture> {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(`[city] ${url}: ${answer.status}`)
  const image = await createImageBitmap(await answer.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), texture = new THREE.Texture(image)
  texture.flipY = false
  texture.colorSpace = THREE.NoColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.anisotropy = 4
  texture.needsUpdate = true
  texture.onUpdate = () => { image.close(); texture.onUpdate = () => {} }
  return texture
}
