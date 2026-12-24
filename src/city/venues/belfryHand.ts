/**
 * The two things on the belfry that can be read, each by a hand of its own: letters drawn stroke by stroke, as somebody standing there
 * would, and never twice the same. Painted by `belfryMarks.ts` in the blue of its upper half, that nothing else uses there, and laid on
 * the stone by `belfryShader.ts`.
 */
import { seeded } from '../shape'
import { ROOM } from './belfryBells'

type Point = readonly [number, number]
/** How far on the next letter starts, and the strokes: across, and up from the line. The small ones are 1 tall. */
type Letter = readonly [wide: number, ...strokes: (readonly Point[])[]]
const LETTERS: Readonly<Record<string, Letter>> = {
  A: [1.2, [[0, 0], [0.35, 1], [0.62, 1.9]], [[0.62, 1.9], [0.85, 1], [1.15, -0.05]], [[0.15, 0.7], [0.6, 0.72], [1.02, 0.78]]],
  J: [1.02, [[0.2, 1.85], [0.5, 1.9], [0.95, 1.86]], [[0.62, 1.88], [0.64, 1], [0.55, 0.15], [0.25, -0.1], [0.02, 0.25]]],
  N: [1.2, [[0.08, 0], [0.1, 1], [0.12, 1.85]], [[0.12, 1.85], [0.5, 1], [0.92, 0.02]], [[0.92, 0.02], [0.94, 1], [0.98, 1.95]]],
  P: [0.95, [[0.12, 0], [0.12, 1], [0.15, 1.85]], [[0.02, 1.76], [0.6, 1.92], [0.92, 1.5], [0.65, 1.02], [0.14, 0.92]]],
  b: [0.88, [[0.1, 1.95], [0.08, 1], [0.1, 0.05]], [[0.1, 0.6], [0.35, 0.98], [0.7, 0.85], [0.76, 0.35], [0.4, -0.02], [0.1, 0.15]]],
  c: [0.76, [[0.68, 0.82], [0.4, 1], [0.1, 0.7], [0.12, 0.2], [0.42, 0], [0.72, 0.15]]],
  e: [0.8, [[0.12, 0.48], [0.45, 0.53], [0.72, 0.68], [0.55, 0.99], [0.22, 0.86], [0.09, 0.4], [0.35, 0], [0.74, 0.18]]],
  h: [0.88, [[0.1, 1.95], [0.1, 1], [0.08, 0]], [[0.1, 0.6], [0.4, 1], [0.66, 0.8], [0.68, 0.4], [0.7, 0]]],
  i: [0.36, [[0.12, 0.95], [0.1, 0.5], [0.14, 0.02]], [[0.13, 1.38], [0.18, 1.44]]],
  n: [0.88, [[0.1, 0.95], [0.1, 0.5], [0.08, 0]], [[0.1, 0.6], [0.4, 1], [0.66, 0.8], [0.68, 0.4], [0.7, 0]]],
  o: [0.88, [[0.5, 0.98], [0.12, 0.75], [0.1, 0.2], [0.45, -0.02], [0.78, 0.3], [0.72, 0.8], [0.4, 1.02]]],
  s: [0.7, [[0.6, 0.85], [0.35, 1.02], [0.1, 0.8], [0.3, 0.52], [0.58, 0.3], [0.42, 0], [0.04, 0.1]]],
  t: [0.74, [[0.35, 1.6], [0.3, 0.8], [0.34, 0.15], [0.55, 0], [0.72, 0.12]], [[0.02, 1.08], [0.35, 1.12], [0.7, 1.16]]],
  u: [0.9, [[0.08, 0.96], [0.08, 0.35], [0.3, 0], [0.62, 0.25], [0.68, 0.95]], [[0.68, 0.95], [0.67, 0.4], [0.76, 0]]],
  ú: [0.9, [[0.08, 0.96], [0.08, 0.35], [0.3, 0], [0.62, 0.25], [0.68, 0.95]], [[0.68, 0.95], [0.67, 0.4], [0.76, 0]], [[0.36, 1.28], [0.58, 1.62]]],
  v: [0.8, [[0.05, 0.95], [0.2, 0.5], [0.36, 0.02]], [[0.36, 0.02], [0.55, 0.55], [0.75, 1.02]]],
}

export interface Hand {
  lines: readonly string[]
  /** Its paper in the picture: where it starts, how big it is. */
  paper: { x: number; y: number; w: number; h: number }
  /** Where that goes on the stone, in metres: to its middle, along the wall and over the floor, and how wide. */
  on: { along: number; up: number; wide: number }
  /** How it is written: what it leans, how much it shakes, how thick it is and how fast the line climbs. */
  lean: number; shake: number; thick: number; climbs: number; seed: number
}
/** With a knife, on the stair, at one's back at the bell of the square; and with a pencil, small, on the pillar to the right of that bell. */
export const HANDS: Readonly<Record<'knife' | 'pencil', Hand>> = {
  knife: { lines: ['Above the Noise'], paper: { x: 0, y: 0, w: 1024, h: 256 }, on: { along: 0.36 * ROOM.column, up: 1.97, wide: 0.54 }, lean: 0.14, shake: 0.05, thick: 0.15, climbs: 0.035, seed: 15 },
  pencil: { lines: ['Jesús estuvo', 'en Piscis'], paper: { x: 1024, y: 0, w: 1024, h: 512 }, on: { along: 2.17, up: 1.72, wide: 0.5 }, lean: -0.05, shake: 0.075, thick: 0.13, climbs: -0.02, seed: 8 },
}

/** Every stroke of what it says, in the points of its paper. */
export function strokes({ lines, paper, lean, shake, climbs, seed }: Hand): { points: Point[][]; size: number } {
  const random = seeded(seed), off = (by: number): number => (random() - 0.5) * 2 * by, points: Point[][] = []
  const wide = (line: string): number => [...line].reduce((sum, one) => sum + (LETTERS[one]?.[0] ?? 0.62) + 0.1, 0)
  const row = 2.75, size = Math.min((paper.w * 0.9) / Math.max(...lines.map(wide)), (paper.h * 0.86) / (row * lines.length))
  lines.forEach((line, k) => {
    let x = paper.x + paper.w * 0.05 + off(0.1) * size + k * size * 0.7
    const foot = paper.y + paper.h / 2 + (k - (lines.length - 1) / 2) * row * size + 0.85 * size
    for (const one of line) {
      const letter = LETTERS[one], big = size * (1 + off(0.09)), turn = off(0.05), drop = off(0.09) * size
      if (letter) for (const stroke of letter.slice(1) as (readonly Point[])[]) points.push(stroke.map(([u, v]) => {
        const a = u + off(shake), b = v + off(shake), s = a + b * (lean + turn)
        return [x + s * big, foot + drop - (x - paper.x) * climbs - b * big]
      }))
      x += ((letter?.[0] ?? 0.62) + 0.1 + off(0.05)) * size
    }
  })
  return { points, size }
}

/** Both of them, in blue. */
export function write(g: CanvasRenderingContext2D): void {
  for (const hand of Object.values(HANDS)) {
    const { points, size } = strokes(hand), random = seeded(hand.seed + 1)
    g.strokeStyle = 'rgb(0 0 255)'
    for (const line of points) {
      g.lineWidth = hand.thick * size * (0.8 + 0.4 * random())
      g.beginPath()
      g.moveTo(...(line[0] as [number, number]))
      // Round every corner, from the middle of a side to the middle of the next.
      for (let i = 1; i + 1 < line.length; i += 1) { const [a, b] = line[i]!, [c, d] = line[i + 1]!, last = i + 2 === line.length; g.quadraticCurveTo(a, b, last ? c : (a + c) / 2, last ? d : (b + d) / 2) }
      if (line.length === 2) g.lineTo(...(line[1] as [number, number]))
      g.stroke()
    }
  }
}
