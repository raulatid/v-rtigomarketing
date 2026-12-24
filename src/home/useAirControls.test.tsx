// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { City } from '../city/createCity'
import { useAirControls } from './useAirControls'

const air = { turn: vi.fn(), zoom: vi.fn(), pan: vi.fn(), over: vi.fn(() => 'services'), away: vi.fn(), visit: vi.fn(), point: vi.fn(), worth: vi.fn(() => false), back: vi.fn(() => true) }
const visits = { id: null as string | null, turn: vi.fn(), release: vi.fn(), press: vi.fn(), over: vi.fn(), go: vi.fn(), leave: vi.fn() }
const city = { air, visits } as unknown as City, enter = vi.fn()
let surface: HTMLElement, root: Root

function Page() { useAirControls(city, surface, true, enter); return null }
const send = (type: string, x: number, y: number, at: number, pointerType = 'touch', pointerId = 1): void => {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 })
  Object.defineProperties(event, { pointerId: { value: pointerId }, pointerType: { value: pointerType }, timeStamp: { value: at } })
  surface.dispatchEvent(event)
}
beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  surface = document.createElement('div')
  surface.setPointerCapture = () => {}
  visits.id = null
  root = createRoot(document.createElement('div'))
  act(() => root.render(<Page />))
})
afterEach(() => { act(() => root.unmount()); vi.clearAllMocks() })

describe('Murcia under a finger', () => {
  it('opens a building with a tap that trembles', () => {
    send('pointerdown', 100, 100, 0)
    for (const [x, y] of [[104, 97], [99, 104], [105, 102], [101, 108]]) send('pointermove', x!, y!, 40)
    send('pointerup', 101, 108, 90)
    expect(enter).toHaveBeenCalledWith('services')
    expect(air.turn).not.toHaveBeenCalled()
  })
  it('turns the city with a drag, from where it began to be one, and opens nothing', () => {
    send('pointerdown', 100, 100, 0)
    send('pointermove', 130, 100, 20)
    expect(air.turn).not.toHaveBeenCalled()
    send('pointermove', 140, 100, 40)
    expect(air.turn).toHaveBeenCalledTimes(1)
    send('pointerup', 140, 100, 60)
    expect(enter).not.toHaveBeenCalled()
  })
  it('a mouse needs far less to drag', () => {
    send('pointerdown', 100, 100, 0, 'mouse')
    send('pointermove', 107, 100, 20, 'mouse')
    send('pointermove', 109, 100, 40, 'mouse')
    expect(air.turn).toHaveBeenCalledTimes(1)
  })
  it('two fingers are never a tap', () => {
    send('pointerdown', 100, 100, 0)
    send('pointerdown', 200, 200, 10, 'touch', 2)
    send('pointerup', 200, 200, 30, 'touch', 2)
    send('pointerup', 100, 100, 40)
    expect(enter).not.toHaveBeenCalled()
  })
  it.each([['cases', 1], ['services', 1], ['blog', 0]])('goes on with a stroke upwards in %s', (id, times) => {
    visits.id = id as string
    send('pointerdown', 180, 500, 0)
    for (const y of [470, 430, 380]) send('pointermove', 182, y, 60)
    send('pointerup', 182, 380, 120)
    expect(visits.go).toHaveBeenCalledTimes(times as number)
    if (times) expect(visits.go).toHaveBeenCalledWith(1)
  })
  it('holds what it takes inside a building, and the view stays', () => {
    const grab = vi.fn(() => true), pull = vi.fn(), key = vi.fn((name: string) => name === ' ')
    Object.assign(visits, { id: 'belfry', grab, pull, key })
    send('pointerdown', 100, 100, 0)
    send('pointermove', 140, 100, 40)
    send('pointermove', 180, 100, 60)
    expect(pull).toHaveBeenCalledTimes(2)
    expect(visits.turn).not.toHaveBeenCalled()
    send('pointerup', 180, 100, 90)
    expect(visits.release).toHaveBeenCalled()
    expect(visits.press).not.toHaveBeenCalled()
    // Its own keys, and the way out that all of them have.
    for (const name of [' ', 'Escape']) window.dispatchEvent(Object.defineProperty(new KeyboardEvent('keydown', { key: name }), 'target', { value: document.body }))
    expect(key).toHaveBeenCalledTimes(2)
    expect(visits.leave).toHaveBeenCalledTimes(1)
    for (const name of ['grab', 'pull', 'key']) delete (visits as Record<string, unknown>)[name]
  })
})
