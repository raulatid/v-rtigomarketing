import type { Service } from '../content/types'

/**
 * What the agency offers on its home, in this order (Raúl, December 2026). The
 * CMS lists more for the older home, and it renames its services and keeps
 * their ids (`web-analysis` is SEO today), so they are known by their titles.
 */
const OFFERED = ['geo', 'seo', 'diseño web']

/** Those three; or, in a dataset that has none of them, whatever it has. */
export function offered(services: readonly Service[]): Service[] {
  const chosen = OFFERED.flatMap((title) => services.find((service) => service.title.trim().toLowerCase() === title) ?? [])
  return chosen.length > 0 ? chosen : [...services]
}
