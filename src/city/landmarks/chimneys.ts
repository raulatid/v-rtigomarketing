/**
 * The brick chimneys that the factories left when they were pulled down. Where each one stands is the map's and the aerial
 * photograph's. La Molinera and El Salitre are as tall as their shadows on it are long, and as thick; La Seda, by the width
 * of its foot in a photograph of the garden. That of La Flota, whose shadow cannot be told from the house beside it, is a
 * guess: as tall as La Molinera, which it looks like.
 */
import { type Flood, IRON, type Mason, paint, type Paint, type Point, RAIL } from './mason'
import { plinth, ROUND, sweep } from './sculpt'

interface Chimney {
  at: Point
  /** Which way a side of its foot looks. */
  heading: number
  /** Of the whole. */
  h: number
  /** Half a side of the foot, how high it goes and what it is made of. */
  foot: number
  shaft: number
  stone: Paint
  brick: Paint
  /** Radius of the shaft at its foot and at its mouth. */
  wide: number
  mouth: number
}

const CREAM = paint(0xcfc5b0), LIME = paint(0xdcd6c8, 'plaster'), SOOT = paint(0x14100e, 'plaster')
const PINK = paint(0xb98a6e, 'brick'), RED = paint(0x8f5d49, 'brick'), BURNT = paint(0x6b4a3b, 'brick'), OCHRE = paint(0xbb8157, 'brick'), ROSE = paint(0xb97a68, 'brick')
const LAMPS: Flood = { colour: [0.34, 0.25, 0.15], from: [0], reach: 14 }

const SEDA: Chimney = { at: [-944.8, -467.2], heading: 0.44, h: 26, foot: 1.6, shaft: 4, stone: CREAM, brick: PINK, wide: 1.25, mouth: 0.68 }
const SALITRE: Chimney = { at: [-713.4, -598], heading: 0.05, h: 13.4, foot: 0.7, shaft: 2.4, stone: RED, brick: RED, wide: 0.46, mouth: 0.32 }
const MOLINERA: Chimney = { at: [-796.6, 792], heading: 0.1, h: 29.5, foot: 1.6, shaft: 4.2, stone: LIME, brick: OCHRE, wide: 1.35, mouth: 0.6 }
const FLOTA: Chimney = { at: [493.6, -868.9], heading: 0.3, h: 29.5, foot: 1.6, shaft: 3.4, stone: ROSE, brick: ROSE, wide: 1.25, mouth: 0.55 }

export function chimneys(m: Mason): void {
  m.flood = LAMPS
  for (const one of [SEDA, SALITRE, MOLINERA, FLOTA]) chimney(m, one)
  // La Seda's stands on a step of its own, in the garden that took the name of the factory.
  plinth(m, SEDA.at, SEDA.heading, [[2.9, 2.9, 0], [2.9, 2.9, 0.42], [2.98, 2.98, 0.44], [2.98, 2.98, 0.54], [1.6, 1.6, 0.56]], CREAM)
  // And that of El Salitre behind a round railing among the tables, how wide is a guess.
  sweep(m, SALITRE.at, 0, ROUND, 16, [[2.5, 0.06], [2.5, 0.95]], RAIL, false, 1, 0.7)
  sweep(m, SALITRE.at, 0, ROUND, 16, [[2.5, 0.95], [2.5, 0.06]].map(([r, y]): Point => [r! - 0.02, y!]), RAIL, false, 1, 0.7)
  sweep(m, SALITRE.at, 0, ROUND, 16, [[2.53, 0.93], [2.53, 0.99], [2.47, 0.99], [2.47, 0.93]], IRON, false)
}

function chimney(m: Mason, { at, heading, h, foot, shaft, stone, brick, wide, mouth }: Chimney): void {
  const s = foot / 1.6, out = 0.14 * s
  // Its foot, with a base and a cornice, and the step where the square turns round.
  plinth(m, at, heading, [[foot + out, foot + out, 0], [foot + out, foot + out, 0.5 * s], [foot, foot, 0.62 * s], [foot, foot, shaft - 0.42 * s], [foot + out, foot + out, shaft - 0.3 * s], [foot + out * 1.7, foot + out * 1.7, shaft - 0.2 * s], [foot + out * 1.7, foot + out * 1.7, shaft - 0.06 * s], [wide * 0.8, wide * 0.8, shaft]], stone)
  const collar = 1.5 * (mouth / 0.65), top = h - collar, r = (y: number): number => wide + ((mouth - wide) * (y - shaft)) / (top - shaft)
  // Straight, but in several drums: the light and the years change along it.
  const drums = [shaft - 0.02, shaft + (top - shaft) * 0.3, shaft + (top - shaft) * 0.65, top].map((y): Point => [r(y), y])
  sweep(m, at, 0, ROUND, 16, [[wide * 1.14, shaft - 0.02], [wide * 1.14, shaft + 0.3 * s], [wide, shaft + 0.5 * s], ...drums.slice(1)], brick)
  // The crown swells out in courses and draws in again; inside, it is black.
  const c = (k: number): number => top + collar * k
  // From afar its courses are too thin to be drawn: there, a plain one stands for them.
  sweep(m, at, 0, ROUND, 6, [[mouth * 0.96, c(0)], [mouth * 1.22, c(0.7)], [mouth * 1.22, c(0.98)], [mouth * 0.8, c(0.98)]], at === SEDA.at ? BURNT : brick)
  sweep(m, at, 0, ROUND, 16, [[mouth, c(0)], [mouth * 1.14, c(0.06)], [mouth * 1.14, c(0.16)], [mouth * 1.04, c(0.2)], [mouth * 1.1, c(0.5)], [mouth * 1.34, c(0.74)], [mouth * 1.34, c(0.92)], [mouth * 1.2, c(1)], [mouth * 0.8, c(1)]], at === SEDA.at ? BURNT : brick)
  sweep(m, at, 0, ROUND, 16, [[mouth * 0.82, c(1)], [mouth * 0.8, c(0.4)], [0, c(0.4)]], SOOT)
}
