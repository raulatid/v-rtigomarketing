// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createCrossing, LETS_GO, OPENS, SHUTS } from './crossing'

describe('the doorway', () => {
  let clock = 0, canvas: HTMLElement
  const door = (): HTMLElement => document.querySelector('.home-crossing')!
  beforeEach(() => {
    vi.useFakeTimers()
    clock = 0
    document.body.innerHTML = '<div><canvas></canvas><p></p></div>'
    canvas = document.querySelector('canvas')!
  })

  it('is nothing until it closes, lets nobody work before nobody sees, and opens on a place that has been drawn', () => {
    const crossing = createCrossing(canvas, () => clock)
    expect([door().dataset.door, crossing.shut, crossing.step(true)]).toEqual([undefined, false, true])
    crossing.close()
    expect([door().dataset.door, canvas.hasAttribute('data-nearing'), crossing.shut]).toEqual(['closing', true, false])
    expect(crossing.step(true)).toBe(false)
    clock = SHUTS * 1000
    expect([crossing.shut, crossing.step(false)]).toEqual([true, false])
    // Two pictures behind it, and it goes with the third.
    expect([crossing.step(true), crossing.step(true), crossing.step(true)]).toEqual([false, false, true])
    expect([door().dataset.door, canvas.hasAttribute('data-nearing'), crossing.shut]).toEqual(['opening', false, false])
    vi.advanceTimersByTime(OPENS * 1000 + 100)
    expect(door().dataset.door).toBeUndefined()
  })
  it('has the picture go on by itself towards what has no doors, and lets go of it little by little', () => {
    const crossing = createCrossing(canvas, () => clock)
    crossing.settle()
    expect(canvas.hasAttribute('data-settling')).toBe(false)
    crossing.near()
    crossing.near()
    expect([canvas.dataset.nearing, door().dataset.door, crossing.shut]).toEqual(['far', undefined, false])
    crossing.settle()
    crossing.settle()
    expect([canvas.hasAttribute('data-nearing'), canvas.dataset.settling]).toEqual([false, 'far'])
    vi.advanceTimersByTime(LETS_GO * 1000 + 100)
    expect(canvas.hasAttribute('data-settling')).toBe(false)
  })
  it('leaves nothing behind when somebody turns back, or the city goes', () => {
    const crossing = createCrossing(canvas, () => clock)
    crossing.close()
    crossing.clear()
    expect([door().dataset.door, canvas.hasAttribute('data-nearing')]).toEqual(['opening', false])
    // And closed again before it was gone, it stays.
    crossing.close()
    vi.advanceTimersByTime(2000)
    expect(door().dataset.door).toBe('closing')
    crossing.dispose()
    expect(door()).toBeNull()
  })
})
