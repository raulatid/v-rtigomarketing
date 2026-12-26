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

/** All of them at once, and the rest of what there is to go into: the city of the home from high up, with its names (`venues/overview.ts`). Only the home has it. */
export const MAP = { href: '/#mapa', label: 'Mapa', says: 'Toda Murcia desde el aire' } as const
export const MapIcon = () => <svg className="site-nav__map" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20ZM9 4v13.5M15 6.5V20" /></svg>

/** The section an address asks the home for. */
export const sectionAsked = (hash: string): SectionId | null =>
  SECTIONS.find(({ id, href }) => hash.length > 1 && (href.endsWith(hash) || hash === `#${id}`))?.id ?? null

interface Props {
  current?: SectionId | null
  /** In the phone's menu each one is a view of its building instead of a word (`siteMenu.css`). */
  pictured?: boolean
  /** The city as a map: whether it is one now, and what pressing it does. */
  map?: { on: boolean; onPress: () => void }
  /** Goes there without leaving the page. Without it, the links are links. */
  onGo?: (id: SectionId) => void
  /** Which one the hand or the keyboard is on. */
  onPoint?: (id: SectionId | null) => void
}

/** Milliseconds the menu's pictures let the page's own go first. The first touch calls them sooner. */
const MANNERS = 6000

export function SiteNav({ current = null, pictured = false, map, onGo, onPoint }: Props) {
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
      {map && (
        <a
          href={MAP.href}
          data-map
          aria-current={map.on ? 'page' : undefined}
          onClick={(event: MouseEvent<HTMLAnchorElement>) => { if (isPlainClick(event)) { event.preventDefault(); map.onPress() } }}
        >
          {pictured ? <><MapIcon /><span className="site-nav__words"><strong>{MAP.label}</strong><span>{MAP.says}</span></span></> : MAP.label}
        </a>
      )}
    </nav>
  )
}
