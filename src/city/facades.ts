/**
 * What each building's front is like: one record of twelve RGBA texels, packed
 * by `scripts/murcia-city/facades.py` from the Catastro's own photographs. The
 * wall shader reads it as a texture; the balconies hung close by read the bytes.
 */
import * as THREE from 'three'
import { FACADE_BYTES } from './format'

const ACROSS = 64

export function facadeTexture(records: Uint8Array): THREE.DataTexture {
  const count = records.length / FACADE_BYTES, rows = Math.max(1, Math.ceil(count / ACROSS))
  const data = new Uint8Array(rows * ACROSS * FACADE_BYTES)
  data.set(records)
  const texture = new THREE.DataTexture(data, ACROSS * (FACADE_BYTES / 4), rows)
  texture.needsUpdate = true
  return texture
}

/** 0 window, 1 balcony, 2 glazed bay, 3 terrace, 4 French window, 5 ribbon, 6 curtain wall, 7 nothing. */
export type Opening = number
export type Rail = 0 | 1 | 2 | 3
export type Rgb = readonly [number, number, number]

export class Facade {
  private readonly at: number
  constructor(private readonly bytes: Uint8Array, record: number) { this.at = record * FACADE_BYTES }

  private colour(texel: number): Rgb {
    const linear = (k: number): number => (this.bytes[this.at + texel * 4 + k]! / 255) ** 2.2 * 1.12
    return [linear(0), linear(1), linear(2)]
  }
  get trim(): Rgb { return this.colour(1) }
  get joinery(): Rgb { return this.colour(2) }
  get railing(): Rgb { return this.colour(5) }
  get rail(): Rail { return this.bytes[this.at + 15]! as Rail }
  get joined(): boolean { return (this.bytes[this.at + 11]! & 16) !== 0 }
  /** 0 tall, 1 usual, 2 wide, 3 round-headed. */
  get shape(): number { return this.bytes[this.at + 11]! & 3 }
  get spacing(): number { return this.bytes[this.at + 47]! / 10 }

  /** The shader's own sums (`opening` in FAR_WALL_FRAGMENT), so that both see the same bay. */
  opening(floor: number, floors: number, bay: number, bays: number): Opening {
    const row = floor > 1 && floor > floors - 1.5 ? 2 : floor === 1 ? 1 : 0
    const length = Math.max(1, this.bytes[this.at + 44 + row]!), k = (bays - 1 - bay) % length
    const pair = this.bytes[this.at + 32 + row * 4 + (k >> 1)]!
    return k % 2 === 0 ? pair & 15 : pair >> 4
  }
  /** Half the width of an opening down to the floor, in a bay `wide` metres across. */
  half(wide: number): number {
    const { shape } = this
    const plain = shape === 0 || shape === 3 ? Math.min(0.56, wide * 0.3) : shape === 1 ? Math.min(0.72, wide * 0.32) : Math.min(1.15, wide * 0.38)
    return Math.max(plain, shape === 0 ? 0.5 : 0.62)
  }
}
