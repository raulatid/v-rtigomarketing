import { describe, expect, it } from 'vitest'
import { standAt } from './belfry'
import { HUNG, ROOM } from './belfryBells'
import { HANDS, strokes } from './belfryHand'

describe('what can be read in the belfry', () => {
  it.each(Object.entries(HANDS))('is written whole and inside its paper: %s', (_, hand) => {
    const { points } = strokes(hand), { x, y, w, h } = hand.paper
    // A stroke for each letter at least: none is missing from the alphabet.
    expect(points.length).toBeGreaterThanOrEqual(hand.lines.join('').replaceAll(' ', '').length)
    for (const [a, b] of points.flat()) {
      expect(a).toBeGreaterThan(x + 8)
      expect(a).toBeLessThan(x + w - 8)
      expect(b).toBeGreaterThan(y + 8)
      expect(b).toBeLessThan(y + h - 8)
    }
  })
  it('never makes the same letter twice alike', () => {
    const { points } = strokes({ ...HANDS.knife, lines: ['oo'] }), [a, b] = points as [number, number][][]
    const from = (one: [number, number][]): number[] => one.flatMap(([u, v]) => [u - one[0]![0], v - one[0]![1]])
    expect(from(a!)).not.toEqual(from(b!))
  })
  it('has both papers in the half of the picture where nothing else is blue, and apart', () => {
    const { knife, pencil } = HANDS
    expect(knife.paper.x + knife.paper.w).toBeLessThanOrEqual(pencil.paper.x)
    for (const { paper } of [knife, pencil]) expect(paper.y + paper.h).toBeLessThanOrEqual(512)
  })
})

describe('whoever turns round to read it', () => {
  it('is never so close to the stair that the camera cuts it', () => {
    for (const upright of [false, true]) HUNG.forEach((_, k) => { const { x, z } = standAt(k, upright); expect(Math.hypot(x, z) - ROOM.column).toBeGreaterThan(0.4) })
  })
})
