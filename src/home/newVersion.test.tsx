// @vitest-environment jsdom
import { act, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Kept } from './Kept'
import { followVersions } from './newVersion'

const reload = vi.fn()
let stop: () => void
const fail = (): void => { window.dispatchEvent(Object.assign(new Event('vite:preloadError'), { payload: new Error('Unable to preload CSS for /old/BlogSurface.css') })) }
const page = (version: string, rest = ''): void => { document.body.innerHTML = `<script type="module" src="/${version}/index.js"></script>${rest}` }
/** The same tab, loaded again. */
const again = (): void => { stop(); stop = followVersions(reload) }

beforeEach(() => { sessionStorage.clear(); history.replaceState(null, '', '/'); page('one'); stop = followVersions(reload) })
afterEach(() => { stop(); vi.restoreAllMocks(); reload.mockClear() })

describe('a page whose version is gone', () => {
  it('is loaded again once, however many pieces are missing', () => {
    fail()
    fail()
    expect(reload).toHaveBeenCalledTimes(1)
    again()
    fail()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('is loaded again when another version comes after', () => {
    fail()
    again()
    page('two')
    fail()
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it.each([['services', '#servicios'], ['cases', '#casos'], ['blog', '#blog']])('goes back into %s', (id, hash) => {
    page('one', `<div class="app__scene" data-hidden="false"><div class="home-visit" data-show="${id}"></div></div>`)
    fail()
    expect(location.hash).toBe(hash)
  })

  it('goes back to the article by its own address', () => {
    history.replaceState(null, '', '/blog/15-seo-tips')
    page('one', '<div class="app__scene" data-hidden="true"><div class="home-visit" data-show="blog"></div></div>')
    fail()
    expect(reload).toHaveBeenCalled()
    expect(location.pathname + location.hash).toBe('/blog/15-seo-tips')
  })

  it('does not lose what was being written', () => {
    page('one', '<form><input /><textarea></textarea></form>')
    const field = document.querySelector('textarea')!
    field.value = 'Hola'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    fail()
    expect(reload).not.toHaveBeenCalled()
    field.value = ''
    field.dispatchEvent(new Event('input', { bubbles: true }))
    fail()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('stays as it is where nothing can be noted', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full') })
    fail()
    expect(reload).not.toHaveBeenCalled()
  })

  it('keeps the rest of the page when a piece does not come', async () => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Gone = lazy(() => Promise.reject(new Error('404'))), onMissing = vi.fn(), box = document.createElement('div'), root = createRoot(box)
    await act(async () => { root.render(<><p>Murcia</p><Kept onMissing={onMissing}><Suspense fallback={null}><Gone /></Suspense></Kept></>) })
    expect(box.textContent).toBe('Murcia')
    expect(onMissing).toHaveBeenCalledTimes(1)
    act(() => root.unmount())
  })
})
