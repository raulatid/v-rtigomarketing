// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The banner reads the consent module, which caches the record at module level
// (the cursorSignal shape) — so every test starts from a fresh module registry,
// and React, the root and the component all come out of that SAME registry:
// a component from one copy of React rendered by another is the "invalid hook
// call" failure, not a test of anything.
async function load() {
  vi.resetModules()
  const [{ act }, { createRoot }, banner, consent] = await Promise.all([
    import('react'),
    import('react-dom/client'),
    import('./ConsentBanner'),
    import('../app/consent'),
  ])
  return { act, createRoot, ConsentBanner: banner.ConsentBanner, ...consent }
}

let reducedMotion = false
let finger = false
let container: HTMLDivElement
let unmount: (() => void) | undefined

beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  reducedMotion = finger = false
  localStorage.clear()
  vi.useFakeTimers()
  window.matchMedia = ((query: string) => ({
    matches: (query === '(prefers-reduced-motion: reduce)' && reducedMotion) || (query === '(pointer: coarse)' && finger),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  unmount?.()
  unmount = undefined
  container.remove()
  vi.useRealTimers()
})

async function mount(props: { onOpenLegal?: (doc: string) => void; idPrefix?: string } = {}) {
  const loaded = await load()
  const root = loaded.createRoot(container)
  const onOpenLegal = props.onOpenLegal ?? (() => {})
  loaded.act(() => {
    root.render(<loaded.ConsentBanner onOpenLegal={onOpenLegal} idPrefix={props.idPrefix} />)
  })
  unmount = () => loaded.act(() => root.unmount())
  return loaded
}

const banner = () => container.querySelector<HTMLElement>('.consent-banner')
const info = () => container.querySelector<HTMLButtonElement>('.consent-info')
const button = (name: string) =>
  Array.from(container.querySelectorAll('button')).find((b) => b.textContent === name)

describe('the consent banner', () => {
  it('renders only the policy icon when a choice is already stored', async () => {
    localStorage.setItem(
      'vertigo:consent',
      JSON.stringify({ v: 4, preferences: false, analytics: false, at: '2026-01-01T00:00:00.000Z' }),
    )
    await mount()
    expect(banner()).toBeNull()
    expect(info()?.getAttribute('aria-label')).toBe('Cookies y preferencias')
  })

  it('keeps the policy in reach through the icon', async () => {
    localStorage.setItem(
      'vertigo:consent',
      JSON.stringify({ v: 4, preferences: true, analytics: true, at: '2026-01-01T00:00:00.000Z' }),
    )
    const onOpenLegal = vi.fn()
    const { act } = await mount({ onOpenLegal })
    act(() => info()?.click())
    expect(onOpenLegal).toHaveBeenCalledWith('cookies')
  })

  it('shows no icon while it is still asking', async () => {
    await mount()
    expect(info()).toBeNull()
  })

  it('renders a labelled region with the two choices and the policy link', async () => {
    await mount()
    const region = banner()
    expect(region).not.toBeNull()
    expect(region?.getAttribute('role')).toBe('region')
    expect(region?.dataset.state).toBe('open')
    const title = container.querySelector('#consent-title')
    expect(title).not.toBeNull()
    expect(region?.getAttribute('aria-labelledby')).toBe('consent-title')
    expect(button('Aceptar todas')).toBeDefined()
    expect(button('Rechazar todas')).toBeDefined()
    expect(button('Configurar cookies')).toBeDefined()
  })

  it('does not take focus when it appears', async () => {
    await mount()
    expect(document.activeElement).toBe(document.body)
  })

  it('takes the id prefix the blog hands it', async () => {
    await mount({ idPrefix: 'blog-consent' })
    expect(container.querySelector('#blog-consent-title')).not.toBeNull()
    expect(banner()?.getAttribute('aria-labelledby')).toBe('blog-consent-title')
  })

  it('opens the cookies policy through the caller', async () => {
    const onOpenLegal = vi.fn()
    const { act } = await mount({ onOpenLegal })
    act(() => button('Configurar cookies')?.click())
    expect(onOpenLegal).toHaveBeenCalledWith('cookies')
    expect(banner()).not.toBeNull()
  })

  it('records acceptance, plays the exit, then leaves the icon in its place', async () => {
    const { act, readConsent } = await mount()
    act(() => button('Aceptar todas')?.click())
    expect(readConsent()?.analytics).toBe(true)
    expect(banner()?.dataset.state).toBe('leaving')
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(banner()).not.toBeNull()
    expect(info()).toBeNull()
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(banner()).toBeNull()
    expect(info()).not.toBeNull()
  })

  it('records a refusal the same way', async () => {
    const { act, readConsent } = await mount()
    act(() => button('Rechazar todas')?.click())
    expect(readConsent()?.analytics).toBe(false)
    expect(banner()?.dataset.state).toBe('leaving')
  })

  it('leaves at once under reduced motion', async () => {
    reducedMotion = true
    const { act } = await mount()
    act(() => button('Aceptar todas')?.click())
    act(() => {
      vi.advanceTimersByTime(60)
    })
    expect(banner()).toBeNull()
  })

  it('goes away when the other copy of it records a choice', async () => {
    const { act, writeConsent } = await mount()
    expect(banner()).not.toBeNull()
    act(() => {
      writeConsent({ analytics: true, preferences: false })
    })
    expect(banner()).toBeNull()
  })
})

// F13 of the 2026-11-18 accessibility audit: the button that made the choice
// unmounts with the banner, and the focus fell to <body>.
describe('the focus after the choice', () => {
  it('goes to the icon that takes the banner’s place', async () => {
    const { act } = await mount()
    const reject = button('Rechazar todas')!
    act(() => {
      reject.focus()
      reject.click()
    })
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(banner()).toBeNull()
    expect(document.activeElement).toBe(info())
  })

  it('is left alone when the choice did not come from the banner', async () => {
    const { act, writeConsent } = await mount()
    act(() => {
      writeConsent({ analytics: true, preferences: true })
    })
    expect(document.activeElement).not.toBe(info())
  })

  it('stays where the visitor moved it while the banner was leaving', async () => {
    const { act } = await mount()
    const accept = button('Aceptar todas')!
    act(() => {
      accept.focus()
      accept.click()
    })
    const elsewhere = document.body.appendChild(document.createElement('button'))
    act(() => elsewhere.focus())
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(document.activeElement).toBe(elsewhere)
    elsewhere.remove()
  })
})

describe('the two answers and the paper they come on', () => {
  const root = () => container.querySelector<HTMLElement>('.consent')
  const pass = (act: Awaited<ReturnType<typeof mount>>['act'], ms: number) => act(() => { vi.advanceTimersByTime(ms) })

  it('offers the same button twice, neither of them chosen beforehand', async () => {
    await mount()
    const [refuse, accept] = [button('Rechazar todas')!, button('Aceptar todas')!]
    expect(refuse.className).toBe(accept.className)
    expect(refuse.parentElement).toBe(accept.parentElement)
    for (const one of [refuse, accept]) {
      expect(one.getAttribute('style')).toBeNull()
      expect(one.disabled).toBe(false)
      expect(one.autofocus).toBe(false)
    }
    expect(localStorage.getItem('vertigo:consent')).toBeNull()
  })

  it('waits for the city, and does not wait for one that never comes', async () => {
    const scene = document.body.appendChild(document.createElement('div'))
    scene.className = 'app__scene'
    scene.innerHTML = '<div class="home-city" data-ready="false"><p role="progressbar"></p></div>'
    scene.append(container)
    const { act } = await mount()
    pass(act, 20_000)
    expect(root()?.dataset.scene).toBe('waiting')
    scene.querySelector('[role="progressbar"]')!.remove()
    pass(act, 1500)
    // No worker here: the words stand on their own paper.
    expect(root()?.dataset.scene).toBe('plain')
    document.body.append(container)
    scene.remove()
  })

  it('comes open to a finger, later and without being unwrapped, and still answers on the paper', async () => {
    finger = true
    vi.stubGlobal('Worker', class {})
    vi.stubGlobal('OffscreenCanvas', class {})
    Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', { configurable: true, value: () => ({}) })
    const play = vi.fn(), openStage = vi.fn(async (..._all: unknown[]) => { (_all[5] as { onWord(word: string): void }).onWord('read'); return { play, skip: vi.fn(), close: vi.fn() } })
    vi.doMock('./consent/stage', () => ({ openStage }))
    try {
      const { act } = await mount()
      expect(root()?.dataset.whole).toBe('true')
      pass(act, 1200)
      expect(root()?.dataset.scene).toBe('waiting')
      await act(async () => { await vi.advanceTimersByTimeAsync(800) })
      expect(openStage.mock.calls[0]!.slice(3, 5)).toEqual([false, true])
      expect(root()?.dataset.scene).toBe('open')
      act(() => button('Aceptar todas')!.click())
      expect(play).toHaveBeenCalledWith('accept')
    } finally {
      vi.doUnmock('./consent/stage')
      vi.unstubAllGlobals()
      delete (HTMLCanvasElement.prototype as { transferControlToOffscreen?: unknown }).transferControlToOffscreen
    }
  })

  it('keeps in the corner the sweet as each answer leaves it', async () => {
    const { act, writeConsent } = await mount()
    act(() => button('Rechazar todas')!.click())
    pass(act, 400)
    expect(info()?.dataset.kept).toBe('wrapped')
    expect(root()?.dataset.scene).toBe('kept')
    act(() => writeConsent({ analytics: false, preferences: true }))
    expect(info()?.dataset.kept).toBe('bitten')
  })

  it('hides the drawing from whoever listens to the page', async () => {
    await mount()
    expect(container.querySelector('.consent-stage')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('.consent-banner__sweet')?.getAttribute('aria-hidden')).toBe('true')
  })
})
