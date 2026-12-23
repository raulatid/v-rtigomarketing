import { type MouseEvent, useEffect, useState } from 'react'
import { isPlainClick } from '../app/plainClick'

export type SectionId = 'services' | 'cases' | 'blog'

/**
 * The site's sections, in the order they are offered. Each has an address, so
 * they open from the blog, from a landing or in another tab: the home reads the
 * hash and flies into that building (`sectionAsked`).
 */
export const SECTIONS: readonly { id: SectionId; label: string; href: string; /** In the menu: its whole name, what is in it and the building it lives in. */ full: string; says: string; shot: string }[] = [
  { id: 'services', label: 'Servicios', href: '/#servicios', full: 'Servicios', says: 'GEO, SEO y Diseño web', shot: '/city/menu-romea.webp' },
  { id: 'cases', label: 'Casos', href: '/#casos', full: 'Casos de éxito', says: 'Marcas que ya crecen con nosotros', shot: '/city/menu-toros.webp' },
  { id: 'blog', label: 'Blog', href: '/blog', full: 'Blog', says: 'Lo que funciona hoy en Google y en la IA', shot: '/city/menu-fuertes.webp' },
]

/** The section an address asks the home for. */
export const sectionAsked = (hash: string): SectionId | null =>
  SECTIONS.find(({ id, href }) => hash.length > 1 && (href.endsWith(hash) || hash === `#${id}`))?.id ?? null

interface Props {
  current?: SectionId | null
  /** In the phone's menu each one is a view of its building instead of a word (`siteMenu.css`). */
  pictured?: boolean
  /** Goes there without leaving the page. Without it, the links are links. */
  onGo?: (id: SectionId) => void
  /** Which one the hand or the keyboard is on. */
  onPoint?: (id: SectionId | null) => void
}

/** Milliseconds the menu's pictures let the page's own go first. The first touch calls them sooner. */
const MANNERS = 6000

export function SiteNav({ current = null, pictured = false, onGo, onPoint }: Props) {
  const [called, setCalled] = useState(false)
  useEffect(() => {
    if (!pictured || called) return
    const call = (): void => setCalled(true), wait = setTimeout(call, MANNERS)
    addEventListener('pointerdown', call, { once: true, capture: true, passive: true })
    return () => { clearTimeout(wait); removeEventListener('pointerdown', call, { capture: true }) }
  }, [pictured, called])
  return (
    <nav className="site-nav" data-pictured={pictured || undefined} aria-label="Secciones">
      {SECTIONS.map(({ id, label, href, full, says, shot }) => (
        <a
          key={id}
          href={href}
          aria-current={id === current ? 'page' : undefined}
          onClick={(event: MouseEvent<HTMLAnchorElement>) => {
            if (!onGo || !isPlainClick(event)) return
            event.preventDefault()
            onGo(id)
          }}
          onPointerEnter={() => onPoint?.(id)}
          onPointerLeave={() => onPoint?.(null)}
          onFocus={() => onPoint?.(id)}
          onBlur={() => onPoint?.(null)}
        >
          {pictured ? (
            <>
              <img className="site-nav__shot" src={called ? shot : undefined} alt="" width={900} height={645} decoding="async" fetchPriority="low" draggable={false} />
              <span className="site-nav__words"><strong>{full}</strong><span>{says}</span></span>
              <svg className="site-nav__arrow" viewBox="0 0 32 24" aria-hidden="true"><path d="M1 12h28M19 2l10 10-10 10" /></svg>
            </>
          ) : label}
        </a>
      ))}
    </nav>
  )
}
