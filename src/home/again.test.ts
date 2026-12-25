import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAgain } from './again'

const stage = () => {
  const heard = new Set<() => void>()
  const page = { hidden: false, addEventListener: (_: string, hear: () => void) => { heard.add(hear) }, removeEventListener: (_: string, hear: () => void) => { heard.delete(hear) } }
  const again = createAgain(page as unknown as Document, () => Date.now()), build = vi.fn()
  return { again, build, heard, show: (shown: boolean) => { page.hidden = !shown; for (const hear of [...heard]) hear() } }
}
beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('building the city again', () => {
  it('tries at once, then later, then much later, and then leaves it', () => {
    const { again, build } = stage()
    for (const [wait, times] of [[1500, 1], [20_000, 2], [130_000, 3]] as const) {
      again.fell(build)
      vi.advanceTimersByTime(wait - 1)
      expect(build).toHaveBeenCalledTimes(times - 1)
      vi.advanceTimersByTime(1)
      expect(build).toHaveBeenCalledTimes(times)
    }
    again.fell(build)
    vi.advanceTimersByTime(3_600_000)
    expect(build).toHaveBeenCalledTimes(3)
  })
  it('gives them all back to a city that has stood for a while', () => {
    const { again, build } = stage()
    for (let day = 1; day <= 6; day += 1) {
      again.stands()
      vi.advanceTimersByTime(31_000)
      again.fell(build)
      vi.advanceTimersByTime(1500)
      expect(build).toHaveBeenCalledTimes(day)
    }
  })
  it('does not give them back to one that came down straight away', () => {
    const { again, build } = stage()
    again.fell(build)
    vi.advanceTimersByTime(1500)
    again.stands()
    vi.advanceTimersByTime(2000)
    again.fell(build)
    vi.advanceTimersByTime(19_999)
    expect(build).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(build).toHaveBeenCalledTimes(2)
  })
  it('waits until somebody is looking', () => {
    const { again, build, heard, show } = stage()
    show(false)
    again.fell(build)
    vi.advanceTimersByTime(60_000)
    expect(build).not.toHaveBeenCalled()
    show(true)
    expect(build).toHaveBeenCalledTimes(1)
    expect(heard.size).toBe(0)
  })
  it('does nothing once nobody waits for it', () => {
    const { again, build, show } = stage()
    again.fell(build)
    again.stop()
    vi.advanceTimersByTime(60_000)
    show(false)
    again.fell(build)
    vi.advanceTimersByTime(60_000)
    again.stop()
    show(true)
    expect(build).not.toHaveBeenCalled()
  })
})
