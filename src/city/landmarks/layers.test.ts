import { describe, expect, it } from 'vitest'
import { LAYER, layered } from './layers'
import { Mason, paint } from './mason'

const PANE = paint(0x10161c, 'glass'), WALL = paint(0xb57048, 'plaster')
/** How many each corner lies over, by what it is made of. */
const marks = (draw: (m: Mason) => void): number[][] => {
  const m = new Mason(2)
  m.at([900, 700], [904, 703])
  draw(m)
  const stone = m.carve()
  layered(stone)
  return Array.from({ length: stone.face.length / 4 }, (_, i) => [stone.face[i * 4 + 3]! % LAYER, Math.floor(stone.face[i * 4 + 3]! / LAYER)])
}

describe('one sheet over another', () => {
  it('puts the lit pane over the dark one, however thin the air between', () => {
    const all = marks((m) => { m.panel(0, 2, 0, 2, 0.003, PANE, 0.9); m.panel(0, 2, 0, 2, 0, PANE, 0.1) })
    expect(all.slice(0, 4).map(([, over]) => over)).toEqual([1, 1, 1, 1])
    expect(all.slice(4).map(([, over]) => over)).toEqual([0, 0, 0, 0])
  })
  it('puts the last one laid on top at the very same place, and counts them', () => {
    const all = marks((m) => { m.panel(0, 3, 0, 3, 0, WALL); m.panel(0, 2, 0, 2, 0, PANE, 0.1); m.panel(0, 1, 0, 1, 0, PANE, 0.9) })
    expect(all.map(([, over]) => over)).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2])
    expect(all.map(([kind]) => kind)).toEqual([1, 1, 1, 1, 3, 3, 3, 3, 3, 3, 3, 3])
  })
  it('keeps a window on its wall though the wall is laid after it', () => {
    const all = marks((m) => { m.panel(20, 21, 9, 10, 0, PANE, 0.9); m.panel(0, 30, 0, 18, 0, WALL) })
    expect(all.map(([, over]) => over)).toEqual([1, 1, 1, 1, 0, 0, 0, 0])
  })
  it('brings a window along with its wall, when the wall comes nearer', () => {
    const all = marks((m) => { m.panel(0, 30, 0, 18, 0, paint(0x808080, 'plaster')); m.panel(2, 28, 1, 16, 0.01, WALL); m.panel(4, 6, 3, 5, 0.08, PANE, 0.9) })
    expect(all.map(([, over]) => over)).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1])
  })
  it('leaves alone what stands beside, a hand before, or looks the other way', () => {
    expect(marks((m) => { m.panel(0, 2, 0, 2, 0, WALL); m.panel(2, 4, 0, 2, 0, PANE); m.panel(0, 2, 0, 2, 0.1, PANE); m.back(0, 2, 0, 2, 0, PANE) }).every(([, over]) => over === 0)).toBe(true)
  })
})
