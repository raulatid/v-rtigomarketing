import { describe, expect, it } from 'vitest'
import { createPace } from './pace'

/** A flight told by the picture: how many pieces may go in each, and nothing else. */
function flight(allowed: (picture: number) => number, evenly = true) {
  let picture = 0
  const frame = async (): Promise<void> => { picture += 1 }, pace = createPace({ evenly, clear: async () => {}, covered: async (asked) => { expect(asked).toBe(evenly); return allowed(picture) }, together: () => 2, frame })
  /** The pictures in which each of so many things was drawn. */
  const draw = async (many: number, now = false): Promise<number[]> => {
    const at: number[] = []
    while (at.length < many && await pace.turn(now)) { at.push(picture); await frame() }
    return at
  }
  return { pace, draw, frame, at: () => picture }
}

describe('what is met on the way to a building', () => {
  it('leaves a picture in peace after each', async () => {
    expect(await flight(() => 1).draw(4)).toEqual([0, 2, 4, 6])
  })
  it('goes one after another with nobody moving', async () => {
    expect(await flight(() => 3).draw(4)).toEqual([0, 1, 2, 3])
  })
  it('stops for the last metres, and is told so if it has something else to do meanwhile', async () => {
    const road = (picture: number): number => (picture < 3 ? 1 : picture < 9 ? 0 : 3)
    expect(await flight(road).draw(4)).toEqual([0, 2, 9, 10])
    const one = flight(road)
    expect(await one.draw(4, true)).toEqual([0, 2])
    expect(one.at()).toBeLessThan(5)
  })
  it('is written a few at a time, and its sheets wait like anything else', async () => {
    const { pace } = flight(() => 0)
    expect(pace.few()).toBe(2)
    expect(await pace.sheet(true)).toBe(false)
  })
  it('goes as it always did on a telephone: all written at once, a new thing in each picture, and the sheets as soon as they are there', async () => {
    const { pace, draw } = flight(() => 1, false)
    expect([1, 2, 3].splice(0, pace.few())).toEqual([1, 2, 3])
    expect(await draw(4)).toEqual([0, 1, 2, 3])
    expect(await flight(() => 0, false).pace.sheet()).toBe(true)
  })
  it('does not rest after what the card had already', async () => {
    const { pace, frame, at } = flight(() => 1)
    await pace.turn()
    pace.known()
    await frame()
    await pace.turn()
    expect(at()).toBe(1)
  })
})
