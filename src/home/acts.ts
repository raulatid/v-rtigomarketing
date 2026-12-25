import type { CaseStudy, Service } from '../content/types'
import { type Act, type SetName, STARS, type Win } from '../city/venues/theatreCue'

/**
 * What each service says on the stage of the Romea, and the clients it has
 * worked for (Raúl, December 2026). Known by the title: the CMS renames its
 * services and keeps their ids, so an id says nothing.
 */
const SAYS: readonly (readonly [Exclude<SetName, 'plain'>, RegExp])[] = [
  ['answer', /\b(geo|aeo|chatgpt)\b|\bposicionamiento\b.*\bia\b/],
  ['results', /\b(seo|posicionamiento)\b/],
  ['page', /\b(disen\w+|desarrollo|paginas?)\b.*\bwebs?\b|\bweb design\b|^webs?$/],
]
const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
export const setFor = (title: string): SetName => SAYS.find(([, says]) => says.test(plain(title)))?.[0] ?? 'plain'

const logo = (file: string, width: number, height: number): Win['logo'] => ({ src: `/textures/theatre/${file}`, width, height })
/** A client, and how the CMS may call it. */
interface Client extends Win { known: RegExp | null }

const WRITTEN: Readonly<Record<Exclude<SetName, 'plain'>, Pick<Act, 'headline' | 'claim' | 'lead' | 'proof'> & { wins: readonly Client[] }>> = {
  answer: {
    headline: 'GEO',
    claim: 'Cuando pregunten a la IA, que te nombre a ti.',
    lead: 'Hacemos que ChatGPT, Gemini, Perplexity y Google recomienden tu empresa justo cuando tu cliente está eligiendo.',
    proof: 'Somos nuestro primer caso de éxito.',
    wins: [
      { name: 'Gesa Mediación', known: /\bgesa\b/, figure: '+105%', label: 'de crecimiento en IA', line: 'La correduría de seguros que ya es referencia en la IA.', logo: logo('gesa.webp', 319, 88) },
      // Both work on the two at once, and their figures are of the two: neither is said to come from the AI alone.
      { name: 'PentestingTeam', known: /\bpentesting ?team\b/, figure: '+114%', label: 'en búsquedas de marca', line: 'Referente en ciberseguridad en España y Latinoamérica.', logo: logo('pentestingteam.webp', 317, 104) },
      { name: 'Fiscalisy', known: /\bfiscalisy\b/, figure: '+262,9%', label: 'de crecimiento', line: 'La asesoría fiscal que crece con SEO y GEO a la vez.', logo: logo('fiscalisy.webp', 419, 92) },
    ],
  },
  results: {
    headline: 'SEO',
    claim: 'Primero tú. Después, tu competencia.',
    lead: 'SEO en tu ciudad, en toda España y en otros países, para que te encuentren quienes ya buscan lo que vendes.',
    proof: null,
    wins: [
      { name: 'PcComponentes Fibra y Móvil', short: 'PcComponentes', known: /\bpc ?componentes\b/, figure: '+450%', label: 'en leads', line: 'Multiplicamos los contactos de su servicio de fibra y móvil.', logo: logo('pccomponentes.svg', 138, 48) },
      { name: 'Fiscalisy', known: /\bfiscalisy\b/, figure: '+262,9%', label: 'de crecimiento', line: 'La asesoría que Murcia encuentra en la primera página de Google.', logo: logo('fiscalisy.webp', 419, 92) },
      { name: 'PentestingTeam', known: /\bpentesting ?team\b/, figure: '+114%', label: 'en búsquedas de marca', line: 'Empezó en Murcia y hoy crece en Argentina, México y Perú.', logo: logo('pentestingteam.webp', 317, 104) },
      { name: 'Locking.es', known: /\blocking\b/, figure: '+70%', label: 'en leads cualificados', line: 'Visible en toda España y con contactos listos para contratar.', logo: logo('locking.webp', 239, 91) },
    ],
  },
  page: {
    headline: 'Diseño web',
    claim: 'Tu web no debería parecer la de todo el mundo.',
    lead: 'Diseño a medida, rápido y pensado para que quien entra acabe llamando.',
    proof: 'Esto que estás viendo también es una web nuestra.',
    wins: [
      { name: 'Mudanzas Grupo Unión', known: /\bgrupo union\b/, figure: '+312%', label: 'en leads', line: 'Una web nueva y muchas más solicitudes de mudanza.', logo: logo('grupounion.webp', 188, 150) },
      { name: 'Jairo B.', known: null, figure: STARS, label: 'en su reseña de Google', line: 'Me hicieron web optimizada a SEO y ya estoy en segunda posición en menos de 2 meses', logo: null, said: true },
    ],
  },
}

/** What the CMS says of a client wins over what is written here, but for a figure they both have: then the words are ours. */
function figured({ known, ...win }: Client, cases: readonly CaseStudy[]): Win {
  const metrics = known ? (cases.find(({ name }) => known.test(plain(name)))?.metrics ?? []) : []
  const [first] = metrics
  return !first || metrics.some(({ value }) => value.trim() === win.figure) ? win : { ...win, figure: first.value.trim(), label: first.label }
}

/** The services with their parts. One that none of the three sets is for keeps its own words. */
export function staged(services: readonly Service[], cases: readonly CaseStudy[]): Act[] {
  return services.map((service) => {
    const set = setFor(service.title)
    if (set === 'plain') return { ...service, set, headline: service.title, claim: null, lead: service.body.split(/\n\s*\n/)[0]!.trim(), proof: null, wins: [] }
    const { wins, ...words } = WRITTEN[set]
    return { ...service, set, ...words, wins: wins.map((win) => figured(win, cases)) }
  })
}
