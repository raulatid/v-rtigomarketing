import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { plazaLamps } from './circularLamps'
import { GLINT } from './glint'
import { BULB_FRAGMENT, BULB_VERTEX } from './glsl'
import { traceMaterial } from './trace'

type Core = readonly [sharp: number, strength: number]
/** The sums of the shaders themselves, read from their text: all of it here is arithmetic that both languages write alike. */
const smoothstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const sums = (names: string, text: string): ((...given: unknown[]) => never) => {
  const written = text.replace(/\bvCore\.x/g, 'vCore[0]').replace(/\bvCore\.y/g, 'vCore[1]').replace(/\b(?:float|vec2) (?=\w+ =)/g, 'let ')
  const made = new Function('smoothstep', 'vec2', 'sqrt', 'exp', 'clamp', 'min', ...names.split(' '), written) as (...all: unknown[]) => never
  return (...given) => made(smoothstep, (x: number, y: number) => [x, y], Math.sqrt, Math.exp, (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), Math.min, ...given)
}
const found = (source: string, what: RegExp): string => { const [, one] = what.exec(source) ?? []; if (!one) throw new Error(`not in the shader: ${what}`); return one }
const glint = sums('across drawn sharp line', found(GLINT, /\{([\s\S]*)\}/)) as unknown as (across: number, drawn: number, sharp: number, line: boolean) => Core

/** What a screen shows of a light of this strength added over the night, which is where it is cut off. */
const encode = (x: number): number => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055), decode = (x: number): number => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
const NIGHT = 0.16, seen = (light: number): number => decode(Math.min(1, NIGHT + encode(light))) - decode(NIGHT)
/** A light wherever it may fall on the pixels: how much there is of it, and how far it goes up and down. */
const roam = (radius: number, light: (r: number) => number, line: boolean): { mean: number; sway: number } => {
  let sum = 0, squares = 0
  const many = 600
  for (let k = 0; k < many; k += 1) {
    const x = 6 + ((k * 0.6180339) % 1), y = 6 + ((k * 0.7548777) % 1)
    let all = 0
    for (let i = 0; i < 13; i += 1) for (let j = 0; j < (line ? 1 : 13); j += 1) {
      const r = Math.hypot(i + 0.5 - x, line ? 0 : j + 0.5 - y) / radius
      if (r < 1) all += seen(light(r))
    }
    sum += all
    squares += all * all
  }
  const mean = sum / many
  return { mean, sway: Math.sqrt(Math.max(0, squares / many - mean * mean)) / mean }
}

const { vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT } = traceMaterial({})
const tree = plazaLamps({ uHeight: { value: 1 }, uFogDensity: { value: 0 } } as never, { value: 0 }, [], [], true).material as THREE.ShaderMaterial
const KINDS = [
  { name: 'a bulb', vertex: BULB_VERTEX, fragment: BULB_FRAGMENT, sharp: 60, strong: 1.6, halo: 0.2, hot: 0.3, power: 3, line: false, least: 2 },
  { name: 'a lamp of the great tree', vertex: tree.vertexShader, fragment: tree.fragmentShader, sharp: 42, strong: 1.5, halo: 0.24, hot: 0.28, power: 3, line: false, least: 2 },
  { name: 'a garland', vertex: LINE_VERTEX, fragment: LINE_FRAGMENT, sharp: 22, strong: 1, halo: 0.16, hot: 0.16, power: 2, line: true, least: 2.2 },
] as const

describe.each(KINDS)('$name', ({ vertex, fragment, sharp, strong, halo, hot, power, line, least }) => {
  const core = sums('r vCore', `return ${found(fragment, /core = (exp[^;,]*(?:\([^)]*\))?[^;,]*)[;,]/)}`) as unknown as (r: number, vCore: Core) => number
  const floor = Number(found(vertex, /clamp\((?:wanted|half_), ([\d.]+),/)) * (line ? 2 : 1)
  /** As it was, and as it is, `across` pixels, with a light of `bright`. */
  const both = (across: number, bright: number) => {
    const then = Math.max(least, across), now = Math.max(floor, across), into = glint(across, now, sharp, line), share = (drawn: number): number => Math.min(1, across / drawn) ** (line ? 1 : 2)
    const glow = (r: number, middle: number): number => bright * (middle * (1 + hot) + (1 - r) ** power * halo)
    return {
      before: roam(then / 2, (r) => share(then) * glow(r, Math.exp(-r * r * sharp) * strong), line),
      after: roam(now / 2, (r) => share(now) * glow(r, core(r, into)), line),
    }
  }
  it('does not flicker any more under two pixels', () => {
    for (const across of [0.6, 1, 1.5, 2]) for (const bright of [0.4, 1.1]) {
      const { before, after } = both(across, bright)
      expect(before.sway).toBeGreaterThan(0.35)
      expect(after.sway).toBeLessThan(0.2)
    }
  })
  it('gives about the light it gave, and never less', () => {
    for (const across of [0.6, 1, 1.5, 2, 2.6, 3.2]) for (const bright of [0.4, 1.1]) {
      const { before, after } = both(across, bright), times = after.mean / before.mean
      expect(times).toBeGreaterThan(0.93)
      expect(times).toBeLessThan(1.36)
    }
  })
  it('never flickers more than it did, on the way', () => {
    for (let across = 0.5; across <= 4; across += 0.25) { const { before, after } = both(across, 0.4); expect(after.sway).toBeLessThan(before.sway + 0.02) }
  })
  it('is as it was from four pixels', () => { for (const across of [4, 5, 12, 80]) expect(glint(across, across, sharp, line)).toEqual([sharp, 1]) })
  it('says it to the middle, and in the words that are read here', () => {
    expect(vertex).toMatch(line ? /vCore = middleOf\(half_ \* 2\.0, shown \* 2\.0, 22\.0, !dot_\);/ : new RegExp(`vCore = middleOf\\(wanted, size, ${sharp}\\.0, false\\);`))
    expect(vertex.split('varying vec2 vCore;')).toHaveLength(2)
    expect(fragment.split('varying vec2 vCore;')).toHaveLength(2)
    // A variable of the same name would hide it, and the shader would not be written.
    expect(vertex.match(/\bmiddleOf\b/g)).toHaveLength(2)
  })
})
