import { useCallback, useEffect, useState } from 'react'
import { MAP, type SectionId, sectionAsked } from '../components/SiteNav'

/** A section, or all of them with the city as a map. */
export type Asked = SectionId | 'map'
const askedIn = (hash: string): Asked | null => (MAP.href.endsWith(hash) && hash.length > 1 ? 'map' : sectionAsked(hash))

/**
 * What somebody asks for before there is a city to take them through: in the address they came by, or pressed in the
 * header while it loads. It is kept, and they are taken there as soon as they can be.
 *
 * `there`: the city has come, or it is known that it will not.
 */
export function useAsked(there: boolean, go: (id: Asked) => void) {
  const [asked, setAsked] = useState<Asked | null>(() => askedIn(location.hash))
  useEffect(() => {
    if (!asked || !there) return
    setAsked(null)
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
    go(asked)
  }, [asked, there, go])
  return {
    /** What is still to come. */
    asked,
    ask: useCallback((id: Asked): void => { if (there) go(id); else setAsked(id) }, [there, go]),
    /** They have gone for something else meanwhile. */
    forget: useCallback((): void => setAsked(null), []),
  }
}
