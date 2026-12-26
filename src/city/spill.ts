/** Lamplight added to the map of the streets' light (`paintLight` in `cityWorker.ts`), in time for its first trip to the card. */
import { MAP_MIN, MAP_SIZE } from './format'

/** Cells across it: a telephone keeps a coarser one. */
export const acrossOf = (light: Uint8Array): number => Math.sqrt(light.length / 4)

type Lamp = readonly [at: readonly [number, number], radius: number, rgb: readonly [number, number, number]]
/** What was spilt before there was a map to spill it on, by the empty one that kept its place. */
const early = new WeakMap<Uint8Array, Lamp[]>()

export function spill(light: Uint8Array, ...lamp: Lamp): void {
  if (!light.length) {
    const waiting = early.get(light)
    if (waiting) waiting.push(lamp); else early.set(light, [lamp])
    return
  }
  const [[x, z], radius, rgb] = lamp
  const across = acrossOf(light), scale = across / MAP_SIZE, px = (x - MAP_MIN.x) * scale, py = (z - MAP_MIN.z) * scale, reach = radius * scale
  for (let j = Math.max(0, Math.floor(py - reach)); j <= Math.min(across - 1, py + reach); j += 1) {
    for (let i = Math.max(0, Math.floor(px - reach)); i <= Math.min(across - 1, px + reach); i += 1) {
      // Of its reach, squared.
      const d = ((i + 0.5 - px) ** 2 + (j + 0.5 - py) ** 2) / (reach * reach)
      if (d >= 1) continue
      const fall = (1 - d) ** 2 / (1 + 3 * d), at = (j * across + i) * 4
      for (let c = 0; c < 3; c += 1) {
        // Out of the map's own scale, lit, and back into it.
        const before = Math.min(0.79, (light[at + c]! / 255) ** 2 / 1.25), value = before / (1 - before) + rgb[c]! * fall
        light[at + c] = Math.min(255, 255 * Math.sqrt(Math.min(1, (value / (1 + value)) * 1.25)) + Math.random())
      }
    }
  }
}

/** The map has come, and takes what was meant for it. Which of the two is ready first, the city or its light, changes from one load to the next. */
export function catchUp(light: Uint8Array, instead: Uint8Array): void {
  for (const lamp of early.get(instead) ?? []) spill(light, ...lamp)
  early.delete(instead)
}
