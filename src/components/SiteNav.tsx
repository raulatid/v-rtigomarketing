import type { MouseEvent } from 'react'
import { isPlainClick } from '../app/plainClick'

export type SectionId = 'services' | 'cases' | 'blog'

/**
 * The site's sections, in the order they are offered. Each has an address, so
 * they open from the blog, from a landing or in another tab: the home reads the
 * hash and flies into that building (`sectionAsked`).
 */
export const SECTIONS: readonly { id: SectionId; label: string; href: string }[] = [
  { id: 'services', label: 'Servicios', href: '/#servicios' },
  { id: 'cases', label: 'Casos', href: '/#casos' },
  { id: 'blog', label: 'Blog', href: '/blog' },
]

/** The section an address asks the home for. */
export const sectionAsked = (hash: string): SectionId | null =>
  SECTIONS.find(({ href }) => hash !== '' && href === `/${hash}`)?.id ?? null

interface Props {
  current?: SectionId | null
  /** Goes there without leaving the page. Without it, the links are links. */
  onGo?: (id: SectionId) => void
  /** Which one the hand or the keyboard is on. */
  onPoint?: (id: SectionId | null) => void
}

export function SiteNav({ current = null, onGo, onPoint }: Props) {
  return (
    <nav className="site-nav" aria-label="Secciones">
      {SECTIONS.map(({ id, label, href }) => (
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
          {label}
        </a>
      ))}
    </nav>
  )
}
