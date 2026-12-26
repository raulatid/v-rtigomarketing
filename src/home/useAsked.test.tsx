// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Asked, useAsked } from './useAsked'

const roots: Root[] = []
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
afterEach(() => { act(() => roots.splice(0).forEach((root) => root.unmount())); history.replaceState(null, '', '/') })

const open = (there: boolean) => {
  const go = vi.fn<(id: Asked) => void>(), root = createRoot(document.createElement('div')), result = {} as { current: ReturnType<typeof useAsked> }
  function Page({ there }: { there: boolean }) { result.current = useAsked(there, go); return null }
  const rerender = (props: { there: boolean }): void => act(() => root.render(<Page {...props} />))
  roots.push(root)
  rerender({ there })
  return { go, result, rerender }
}

describe('a section asked for in the header', () => {
  it('is gone into at once when there is a city', () => {
    const { go, result } = open(true)
    act(() => result.current.ask('cases'))
    expect(go.mock.calls).toEqual([['cases']])
    expect(result.current.asked).toBeNull()
  })

  it('waits for the city while it loads, and is said meanwhile', () => {
    const { go, result, rerender } = open(false)
    act(() => result.current.ask('services'))
    expect(go).not.toHaveBeenCalled()
    expect(result.current.asked).toBe('services')
    rerender({ there: true })
    expect(go.mock.calls).toEqual([['services']])
    expect(result.current.asked).toBeNull()
  })

  it('is the last one pressed, and none if they went for something else', () => {
    const { go, result, rerender } = open(false)
    act(() => result.current.ask('services'))
    act(() => result.current.ask('blog'))
    rerender({ there: true })
    expect(go.mock.calls).toEqual([['blog']])
    const other = open(false)
    act(() => other.result.current.ask('services'))
    act(() => other.result.current.forget())
    other.rerender({ there: true })
    expect(other.go).not.toHaveBeenCalled()
  })

  it('may be the map, that comes in the address as well', () => {
    history.replaceState(null, '', '/#mapa')
    const { go, result, rerender } = open(false)
    expect(result.current.asked).toBe('map')
    rerender({ there: true })
    expect(go.mock.calls).toEqual([['map']])
    expect(location.hash).toBe('')
    history.replaceState(null, '', '/#')
    expect(open(false).result.current.asked).toBeNull()
  })

  it('comes in the address too, once', () => {
    history.replaceState(null, '', '/?x=1#casos')
    const { go, rerender } = open(false)
    rerender({ there: true })
    rerender({ there: true })
    expect(go.mock.calls).toEqual([['cases']])
    expect(location.pathname + location.search + location.hash).toBe('/?x=1')
  })
})
