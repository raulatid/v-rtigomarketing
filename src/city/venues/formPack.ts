/**
 * What comes made for a place one goes up to (`*.bin.gz`, by `scripts/murcia-forms/pack.py`): each piece in columns of whole numbers, each told by how
 * far it is from the one before, so that they weigh little; and the pictures that go on them, with what is finer than their points.
 */
import * as THREE from 'three'
import type { Turns } from '../turns'
import { openPicture } from './formOpen'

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
      const top = wide === 1 ? 255 : 65535, read: Int32Array[] = []
      for (let k = 0; k < parts; k += 1) { read.push(this.numbers(from + k * points * wide, points, wide)); yield }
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
      if (j % 40000 === 39999) yield
    }
    geometry.setIndex(new THREE.BufferAttribute(index, 1))
    geometry.computeBoundingSphere()
    return geometry
  }
}

/** Milliseconds for the other thread to open one: past them it is not going to. */
const LOST = 3000

/** On a thread of its own: Safari opens a picture where it is asked for, and one four thousand points wide is a tenth of a second with the city still. If it cannot be there, it is here and in one piece, as ever. */
function opener() {
  let worker: Worker | null = null
  try { worker = new Worker(new URL('./formWorker.ts', import.meta.url), { type: 'module' }) } catch { /* Then here. */ }
  const close = (): void => { worker?.terminate(); worker = null }
  const aside = (blob: Blob): Promise<ImageBitmap[] | null> => new Promise((done) => {
    if (!worker) { done(null); return }
    const late = setTimeout(() => done(null), LOST), say = (strips: ImageBitmap[] | null): void => { clearTimeout(late); done(strips) }
    worker.onmessage = ({ data }: MessageEvent<ImageBitmap[] | null>) => say(data?.[0]?.width ? data : null)
    worker.onerror = () => say(null)
    worker.postMessage(blob)
  })
  return { close, open: async (blob: Blob): Promise<ImageBitmap[]> => { const strips = await aside(blob); if (strips) return strips; close(); return [await openPicture(blob)] } }
}

/** `lays`: what puts it on the card, a strip each, in order. Handed over whole it is as long again as opening it. */
export interface Print { texture: THREE.Texture; lays: ((renderer: THREE.WebGLRenderer) => void)[] }
function print(strips: ImageBitmap[]): Print {
  const width = strips[0]!.width, height = strips.reduce((all, one) => all + one.height, 0), texture = new THREE.DataTexture(null, width, height)
  texture.generateMipmaps = true
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.anisotropy = 4
  // Only its place on the card: what goes there comes after.
  texture.source.dataReady = false
  texture.needsUpdate = true
  texture.addEventListener('dispose', () => { for (const one of strips) one.close() })
  const at = new THREE.Vector2()
  let high = 0
  return {
    texture,
    lays: [(renderer) => renderer.initTexture(texture), ...strips.map((strip, i) => (renderer: THREE.WebGLRenderer) => {
      // Its smaller ones, once, when it is all there.
      texture.generateMipmaps = i === strips.length - 1
      renderer.copyTextureToTexture(new THREE.Texture(strip), texture, null, at.set(0, high))
      high += strip.height
      strip.close()
    })],
  }
}

/** All of them on the card, a strip to each picture: that much any of them can spare. The last of each, with its smaller ones, or the whole of it if it came in one piece, waits until nobody would see it stop. */
export async function layDown(prints: readonly Print[], { renderer, rest, covered }: { renderer: THREE.WebGLRenderer; rest(): Promise<void>; covered(): Promise<unknown> }): Promise<void> {
  for (const { lays } of prints) for (const [i, lay] of lays.entries()) {
    if (i === lays.length - 1) await covered()
    lay(renderer)
    await rest()
  }
}

/** Pictures whose numbers are not colours. One is opened after the other, so that a telephone never holds more than it did; and each strip is let go as soon as the card has it, or when nobody wants it. */
export async function formPictures(urls: readonly string[]): Promise<Print[]> {
  const blobs = await Promise.all(urls.map(async (url) => { const answer = await fetch(url); if (!answer.ok) throw new Error(`[city] ${url}: ${answer.status}`); return answer.blob() }))
  const { open, close } = opener(), prints: Print[] = []
  try {
    for (const blob of blobs) prints.push(print(await open(blob)))
    return prints
  } catch (error) { for (const { texture } of prints) texture.dispose(); throw error } finally { close() }
}
