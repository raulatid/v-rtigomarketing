import { useEffect, useState } from 'react'

/** Where the header folds into the burger. `siteHeader.css` and `siteMenu.css` say the same. */
export const PHONE_QUERY = '(max-width: 767px)'

export function usePhone(): boolean {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE_QUERY).matches)
  useEffect(() => {
    const query = window.matchMedia(PHONE_QUERY)
    const onChange = (event: MediaQueryListEvent): void => setPhone(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return phone
}
