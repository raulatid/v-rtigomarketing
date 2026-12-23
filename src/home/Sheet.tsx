import { useEffect, useRef, type ReactNode } from 'react'
import { trapTab } from '../components/focusTrap'

interface Props { title: string; onClose(): void; children: ReactNode }

/** A sheet from the right, over the city: Servicios, Casos, Créditos. */
export function Sheet({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement
    ref.current?.querySelector<HTMLElement>('h2')?.focus()
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { event.stopPropagation(); close.current() } else trapTab(event, ref.current)
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      if (before instanceof HTMLElement && before.isConnected) before.focus()
    }
  }, [])
  return (
    <div className="home-sheet" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div ref={ref} className="home-sheet__body" role="dialog" aria-modal="true" aria-labelledby="home-sheet-title">
        <header className="home-sheet__head">
          <h2 id="home-sheet-title" tabIndex={-1}>{title}</h2>
          <button type="button" className="home-sheet__close" aria-label="Cerrar" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}
