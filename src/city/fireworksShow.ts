/**
 * What is set off for the new year, second by second: nine rockets that go up from the roofs, one for each letter of
 * FELIZ 2027, others beside them, and the golden rain it all ends in. Only numbers: who draws them is `fireworks.ts`.
 */
import { seeded } from './shape'

type Spot = readonly [number, number]
type Rgb = readonly [number, number, number]
type Stroke = readonly Spot[]

const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, steps = 14): Spot[] =>
  Array.from({ length: steps + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as const })

/** Each letter as one would draw it with a sparkler, one high. */
const LETTERS: Readonly<Record<string, { wide: number; strokes: readonly Stroke[] }>> = {
  F: { wide: 0.52, strokes: [[[0, 0], [0, 1], [0.52, 1]], [[0.07, 0.53], [0.43, 0.53]]] },
  E: { wide: 0.54, strokes: [[[0.54, 1], [0, 1], [0, 0], [0.54, 0]], [[0.07, 0.52], [0.45, 0.52]]] },
  L: { wide: 0.5, strokes: [[[0, 1], [0, 0], [0.5, 0]]] },
  I: { wide: 0, strokes: [[[0, 0], [0, 1]]] },
  Z: { wide: 0.58, strokes: [[[0, 1], [0.58, 1], [0, 0], [0.58, 0]]] },
  2: { wide: 0.56, strokes: [[...arc(0.28, 0.72, 0.28, 0.28, 168, -32), [0, 0], [0.56, 0]]] },
  0: { wide: 0.6, strokes: [arc(0.3, 0.5, 0.3, 0.5, 90, 450, 30)] },
  7: { wide: 0.56, strokes: [[[0, 1], [0.56, 1], [0.2, 0]]] },
}
const GAP = 0.27, WORD = 0.62, LEADING = 0.36
const WORDS = ['FELIZ', '2027'] as const

const wideOf = (word: string): number => [...word].reduce((sum, one) => sum + LETTERS[one]!.wide, GAP * (word.length - 1))

export interface Placed { strokes: readonly Stroke[]; x: number; y: number }
/** The nine letters about their middle, in one line or in two, in heights of a letter. */
export function typeset(lines: 1 | 2): { letters: Placed[]; wide: number; high: number } {
  const wide = lines === 1 ? wideOf(WORDS[0]) + WORD + wideOf(WORDS[1]) : Math.max(...WORDS.map(wideOf)), high = lines === 1 ? 1 : 2 + LEADING
  const letters: Placed[] = []
  let x = -wide / 2
  WORDS.forEach((word, row) => {
    if (lines === 2) x = -wideOf(word) / 2
    for (const one of word) {
      const { strokes, wide: across } = LETTERS[one]!, left = x, foot = lines === 1 ? -0.5 : row ? -high / 2 : high / 2 - 1
      letters.push({ strokes: strokes.map((stroke) => stroke.map(([a, b]) => [left + a, foot + b] as const)), x: left + across / 2, y: foot + 0.5 })
      x += across + GAP
    }
    x += WORD - GAP
  })
  return { letters, wide, high }
}

/** Points along a stroke, as far from each other as they are told and never closer: a star to each. */
export function dots(stroke: Stroke, apart: number): Spot[] {
  const long = stroke.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - stroke[i]![0], y - stroke[i]![1]), 0)
  const closed = Math.hypot(stroke[0]![0] - stroke[stroke.length - 1]![0], stroke[0]![1] - stroke[stroke.length - 1]![1]) < 1e-6
  const many = Math.max(1, Math.round(long / apart)), out: Spot[] = []
  let i = 0, done = 0
  for (let k = 0; k < many + (closed ? 0 : 1); k += 1) {
    const at = (long * k) / many
    for (;;) {
      const [a, b] = [stroke[i]!, stroke[i + 1]!], step = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (at > done + step && i < stroke.length - 2) { done += step; i += 1; continue }
      const t = Math.min(1, (at - done) / step)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      break
    }
  }
  return out
}

/** Numbers of one spark, five by four: where and when it is let go; how far it gets, and how long it lives; its light and its size; how it goes; what becomes of it. */
export const PARTS = ['aBorn', 'aWay', 'aLook', 'aHow', 'aThen'] as const
/** What a spark is: one that burns, the flash of a burst, or the smoke it leaves. */
export const STAR = 0, FLASH = 1, SMOKE = 2
/** Room for the largest show. */
export const MOST = 5800

interface Spark {
  at: readonly [number, number, number]; time: number
  way: readonly [number, number, number]; life: number
  light: Rgb; size: number
  /** How soon the air stops it; the metres a second it ends up falling at; the seconds of its tail. */
  drag: number; fall: number; tail: number
  /** Seconds before it begins to fall; how much it glitters; how white it is born. */
  droops?: number; glitter?: number; kind?: number; hot?: number
}

export class Sparks {
  readonly parts = PARTS.map(() => new Float32Array(MOST * 4))
  count = 0
  /** The last of it is out. */
  ends = 0
  private readonly random = seeded(2027)
  clear(): void { this.count = this.ends = 0 }
  add({ at, time, way, life, light, size, drag, fall, tail, droops = 0, glitter = 0, kind = STAR, hot = 1 }: Spark): void {
    if (this.count >= MOST) return
    const i = this.count * 4, [born, far, look, how, then] = this.parts as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array]
    born.set([...at, time], i)
    far.set([...way, life], i)
    look.set([...light, size], i)
    how.set([drag, fall, tail, this.random()], i)
    then.set([droops, glitter, kind, hot], i)
    this.count += 1
    this.ends = Math.max(this.ends, time + life)
  }
}

/** Where it goes off: the middle of the letters, which way is right, and how many metres a letter is high. Heights are the city's. */
export interface Stage {
  x: number; y: number; z: number
  right: Spot
  letter: number
  lines: 1 | 2
  /** Metres to each side that are in the picture, and the heights between which there is room for the others. */
  room: number; low: number; high: number
  /** Fewer of everything, for a telephone. */
  few: boolean
}
export interface Burst { time: number; light: number; tint: Rgb }

const GOLD: Rgb = [1.35, 0.6, 0.13], PALE: Rgb = [1.4, 0.82, 0.32], RUBY: Rgb = [1.6, 0.09, 0.1], SKY: Rgb = [0.1, 0.36, 1.7], VIOLET: Rgb = [0.85, 0.14, 1.45], EMERALD: Rgb = [0.1, 1.15, 0.36]
/** Seconds that a rocket takes to get there. */
const RISE = 1.9
/** When the letters let go, and all of it begins to rain. */
export const LETS_GO = 9.2
/** Before the first rocket, for the eye to begin to look up. */
const WAITS = 0.5

/** Fills `into` with the whole show, and says when each burst lights the city. */
export function compose(stage: Stage, into: Sparks): Burst[] {
  const { letter, room, few } = stage, random = seeded(311226), bursts: Burst[] = []
  into.clear()
  const swing = (reach: number): number => (random() * 2 - 1) * reach
  /** `x` to the right of the middle and `deep` metres beyond it, at a height. */
  const at = (x: number, y: number, deep = 0): [number, number, number] => [stage.x + stage.right[0] * x + stage.right[1] * deep, y, stage.z + stage.right[1] * x - stage.right[0] * deep]
  const way = (x: number, y: number, deep: number): [number, number, number] => [stage.right[0] * x + stage.right[1] * deep, y, stage.right[1] * x - stage.right[0] * deep]
  /** What is drawn in letters is as large as they are. */
  const k = letter / 100

  /** Up from the roofs, leaving a tail of embers, and gone in the flash of its burst. */
  const rocket = (x: number, y: number, time: number, tint: Rgb, light: number): void => {
    const from = x * 0.72 + swing(6), ground = 4, slows = 1.15, whole = 1 - Math.exp(-slows * RISE), bow = swing(7)
    const along = (age: number): [number, number] => { const t = (1 - Math.exp(-slows * age)) / whole; return [from + (x - from) * t + bow * Math.sin(Math.PI * t), ground + (y - ground) * t] }
    into.add({ at: at(from, ground), time, way: way((x - from) / whole, (y - ground) / whole, 0), life: RISE, light: [2.1, 1.5, 0.85], size: 2.9 * k, drag: slows, fall: 0, tail: 0.26, hot: 0.8 })
    into.add({ at: at(from, 12), time, way: [0, 0, 0], life: 0.45, light: [0.42, 0.25, 0.1], size: 30, drag: 1, fall: 0, tail: 0, kind: FLASH })
    const embers = few ? 20 : 42
    for (let i = 0; i < embers; i += 1) {
      const age = RISE * ((i + random()) / embers) ** 0.9, [ex, ey] = along(age), weak = 0.35 + 0.65 * random()
      into.add({ at: at(ex + swing(0.5), ey), time: time + age, way: way(swing(2.6 * k), -random() * 3 * k, swing(2.6 * k)), life: 0.35 + 0.6 * random(), light: [1.25 * weak, 0.62 * weak, 0.18 * weak], size: (1.1 + random()) * k, drag: 3, fall: 9 * k, tail: 0.09, glitter: 0.7, hot: 0.4 })
    }
    const when = time + RISE
    into.add({ at: at(x, y), time: when, way: [0, 0, 0], life: 0.5, light: [0.9 * tint[0], 0.8 * tint[1] + 0.12, 0.8 * tint[2] + 0.08], size: 74 * k * light, drag: 1, fall: 0, tail: 0, kind: FLASH })
    into.add({ at: at(x, y), time: when + 0.05, way: way(14 + swing(6), 9 + swing(4), 8), life: 6 + random(), light: [0.03 + 0.016 * tint[0], 0.031 + 0.014 * tint[1], 0.036 + 0.012 * tint[2]], size: 92 * k, drag: 0.35, fall: 0, tail: 0, kind: SMOKE })
    bursts.push({ time: when, light, tint })
  }

  // The letters: each star goes straight to its place, hangs there glittering, and at the end they all weep.
  const { letters } = typeset(stage.lines), apart = few ? 0.05 : 0.036
  letters.forEach(({ strokes, x, y }, i) => {
    const time = WAITS + (i < 5 ? i * 0.17 : 1.05 + (i - 5) * 0.17), when = time + RISE, tint = i < 5 ? PALE : GOLD
    rocket(x * letter, stage.y + y * letter, time, tint, 0.55)
    const goes = LETS_GO + i * 0.07 - when
    for (const stroke of strokes) for (const [a, b] of dots(stroke, apart)) for (let twin = 0; twin < 2; twin += 1) {
      // One that draws, and a smaller one beside it that only glitters.
      const loose = twin ? 0.026 : 0.008, size = twin ? 1.3 + random() * 1.1 : 2.3 + random() * 1.9, dim = twin ? 0.6 : 0.8 + random() * 0.4, bold = few ? 1.35 : 1
      into.add({
        at: at(x * letter, stage.y + y * letter), time: when,
        way: way((a + swing(loose) - x) * letter, (b + swing(loose) - y) * letter, swing(5)),
        life: goes + 1.5 + random() * 1.5, light: [tint[0] * dim, tint[1] * dim, tint[2] * dim], size: size * bold * k,
        drag: 4.2 + random() * 1.1, fall: (15 + random() * 9) * k, tail: 0.15, droops: goes + random() * 0.25, glitter: twin ? 1 : 0.5, hot: 0.8,
      })
    }
    // While they hang there they burn, and what burns drips.
    const line = strokes.flatMap((stroke) => dots(stroke, 0.03)), drops = few ? 62 : 150
    for (let n = 0; n < drops; n += 1) {
      const [a, b] = line[Math.floor(random() * line.length)]!, born = when + 0.5 + random() * (goes - 0.5), weak = 0.3 + 0.9 * random() ** 2
      into.add({
        at: at((a + swing(0.02)) * letter, stage.y + (b + swing(0.02)) * letter - 0.9 * (born - when), swing(5)), time: born, way: way(swing(4 * k), swing(3 * k), swing(4 * k)), life: 0.6 + random() * 1.1,
        light: [1.5 * weak, 0.62 * weak, 0.13 * weak], size: (1.2 + random() * 1.1) * k, drag: 2.4, fall: (17 + random() * 9) * k, tail: 0.11, glitter: 0.8, hot: 0.5,
      })
    }
  })

  /** A round one, opening every way at once; `willow`, one that burns long and falls like its branches. */
  const flower = (x: number, y: number, time: number, reach: number, tint: Rgb, heart: Rgb | null, willow = false): void => {
    rocket(x, y, time, tint, willow ? 1.25 : 1)
    const many = Math.round((willow ? 170 : 130) * (few ? 0.55 : 1)), when = time + RISE
    const shell = (count: number, wide: number, light: Rgb): void => {
      for (let i = 0; i < count; i += 1) {
        const up = 1 - (2 * (i + 0.5)) / count, round = i * 2.39996 + swing(0.14), flat = Math.sqrt(1 - up * up), r = wide * (0.9 + 0.14 * random()), dim = 0.7 + 0.5 * random()
        into.add({
          at: at(x, y), time: when, way: way(Math.cos(round) * flat * r, up * r + (willow ? 0.12 * wide : 0), Math.sin(round) * flat * r),
          life: willow ? 3 + random() * 1.5 : 1.6 + random() * 0.8, light: [light[0] * dim, light[1] * dim, light[2] * dim], size: (willow ? 1.75 : 2.3) * k,
          drag: willow ? 1.35 : 2, fall: (willow ? 30 : 18) * k, tail: willow ? 0.5 : 0.26, droops: willow ? 0.15 : 0.35, glitter: willow ? 0.8 : 0.4, hot: willow ? 0.35 : 0.6,
        })
      }
    }
    shell(many, reach, tint)
    if (heart) shell(Math.round(many * 0.35), reach * 0.42, heart)
  }
  // Beside the letters while they hang there; and under them, clear of every one, where there is nowhere beside.
  const upright = stage.lines === 2, side = room * (upright ? 0.66 : 0.83), mid = upright ? stage.low : (stage.low + stage.high) / 2, step = upright ? 0.12 * letter : 0.4 * letter
  const reach = Math.min(88 * k, room * (upright ? 0.21 : 0.3)), from = WAITS + 2.4
  flower(-side, mid + 0.4 * step, from, reach, RUBY, PALE)
  flower(side * 1.02, mid + 0.9 * step, from + 0.45, reach, SKY, PALE)
  flower(side * 0.88, mid - step, from + 1.35, reach * 0.8, VIOLET, null)
  flower(-side * 0.92, mid - step, from + 1.75, reach * 0.8, EMERALD, GOLD)
  flower(-side * 1.04, mid + step, from + 2.8, reach * 0.95, GOLD, RUBY)
  flower(side * 0.96, mid + 0.25 * step, from + 3.2, reach * 1.05, RUBY, GOLD)
  // And as they weep, the great ones.
  const last = LETS_GO - RISE, great = Math.min(88 * k, room * 0.3)
  flower(-room * 0.52, stage.high - 0.62 * letter, last + 0.3, great * 1.5, GOLD, null, true)
  flower(room * 0.5, stage.high - 0.5 * letter, last + 0.7, great * 1.5, GOLD, null, true)
  flower(0, stage.high - 0.4 * letter, last + 1.25, great * 1.7, PALE, RUBY, true)
  return bursts
}

/** What it all gives the city at `t`, from nothing to a little over one: it comes up fast and goes down slowly, and never goes off and on. */
export function gleam(bursts: readonly Burst[], t: number, into: [number, number, number]): [number, number, number] {
  into[0] = into[1] = into[2] = 0
  for (const { time, light, tint } of bursts) {
    const age = t - time
    if (age <= 0 || age > 6) continue
    const now = light * (1 - Math.exp(-age * 5)) * (0.5 * Math.exp(-age * 1.5) + 0.15 * Math.exp(-age * 0.5))
    for (let c = 0; c < 3; c += 1) into[c] = into[c]! + tint[c]! * now
  }
  for (let c = 0; c < 3; c += 1) into[c] = 1.4 * (1 - Math.exp(-into[c]! / 1.4))
  return into
}
