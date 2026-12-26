// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAP, SECTIONS, SiteNav } from './SiteNav'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const roots: Root[] = []
afterEach(() => act(() => roots.splice(0).forEach((root) => root.unmount())))

function open(props: Parameters<typeof SiteNav>[0]): HTMLAnchorElement[] {
  const box = document.createElement('div'), root = createRoot(box)
  roots.push(root)
  act(() => root.render(<SiteNav {...props} />))
  return [...box.querySelectorAll('a')]
}
const press = (link: HTMLElement, held: MouseEventInit = {}): boolean => { let went = true; act(() => { went = link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...held })) }); return went }

describe('the sections of the site', () => {
  it('are the three there are where there is no city, as in the blog', () => {
    expect(open({ current: 'blog' }).map(({ textContent }) => textContent)).toEqual(SECTIONS.map(({ label }) => label))
  })

  it.each([false, true])('end in the map where there is one, on the line and in the menu of a phone (%s)', (pictured) => {
    const onPress = vi.fn(), link = open({ pictured, map: { on: false, onPress } }).at(-1)!
    expect(link.textContent).toContain('Mapa')
    expect(link.getAttribute('href')).toBe(MAP.href)
    expect(link.getAttribute('aria-current')).toBeNull()
    expect(press(link)).toBe(false)
    expect(onPress).toHaveBeenCalledOnce()
    // In another tab it is a link like the others.
    expect(press(link, { metaKey: true })).toBe(true)
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('say when the city is a map', () => {
    expect(open({ map: { on: true, onPress: () => {} } }).at(-1)!.getAttribute('aria-current')).toBe('page')
  })
})
