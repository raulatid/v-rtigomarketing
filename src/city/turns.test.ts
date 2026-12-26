import { afterEach, describe, expect, it, vi } from 'vitest'
import { atOnce, byTurns, type Turns } from './turns'

afterEach(() => { vi.restoreAllMocks() })

describe('work that stops for breath', () => {
  it('rests between pictures as often as its share of them runs out, and gives back what was built', async () => {
    let now = 0
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    // Each step takes three milliseconds, and four are what it has.
    function* work(): Turns<string> { for (let i = 0; i < 6; i += 1) { now += 3; yield } return 'built' }
    const rest = vi.fn(async () => {})
    expect(await byTurns(work(), rest)).toBe('built')
    expect(rest).toHaveBeenCalledTimes(3)
  })

  it('goes from end to end for whoever has nobody waiting', () => {
    function* work(): Turns<number> { let sum = 0; for (let i = 0; i < 4; i += 1) { sum += i; yield } return sum }
    expect(atOnce(work())).toBe(6)
  })

  it('leaves alone what is built at once', async () => {
    const rest = vi.fn(async () => {}), piece = { object: 1 }
    expect(await byTurns(piece, rest)).toBe(piece)
    expect(rest).not.toHaveBeenCalled()
  })

  it('tells whoever waits that it failed halfway', async () => {
    function* work(): Turns<string> { yield; throw new Error('no stone') }
    await expect(byTurns(work(), async () => {})).rejects.toThrow('no stone')
  })
})
