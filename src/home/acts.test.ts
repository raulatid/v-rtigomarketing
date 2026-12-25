import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { CaseStudy, Service } from '../content/types'
import { setFor, staged } from './acts'

const service = (title: string, body = ''): Service => ({ id: 'whatever', title, body })
const client = (name: string, metrics: CaseStudy['metrics']): CaseStudy => ({ name, metrics }) as unknown as CaseStudy
const THREE = ['GEO', 'SEO', 'Diseño web'].map((title) => service(title))

describe('the acts of the Romea', () => {
  it('are known by the title, whatever the id, and any other service has a sober one', () => {
    expect(['GEO', 'SEO ', 'Diseño web', 'DISEÑO Y DESARROLLO WEB', 'Posicionamiento web', 'Geolocalización', 'Identidad de marca', ''].map(setFor)).toEqual(['answer', 'results', 'page', 'page', 'results', 'plain', 'plain', 'plain'])
    const [other] = staged([service('Identidad de marca', 'Primer párrafo.\n\nSegundo.')], [])
    expect(other).toMatchObject({ set: 'plain', headline: 'Identidad de marca', claim: null, lead: 'Primer párrafo.', wins: [] })
  })

  it('are called by the service in the largest letters, and GEO names its three clients', () => {
    const acts = staged(THREE, [])
    expect(acts.map(({ headline }) => headline)).toEqual(['GEO', 'SEO', 'Diseño web'])
    expect(acts.every(({ claim }) => claim)).toBe(true)
    expect(acts[0]!.wins.map(({ name }) => name)).toEqual(['Gesa Mediación', 'PentestingTeam', 'Fiscalisy'])
  })

  it('take the figure from the CMS when it has one, with its own label', () => {
    const seo = staged(THREE, [client('PcComponentes', [{ value: '+500%', label: 'Leads' }]), client('Fiscalisy', [])])[1]!
    expect(seo.wins[0]).toMatchObject({ figure: '+500%', label: 'Leads' })
    expect(seo.wins[1]).toMatchObject({ figure: '+262,9%', label: 'de crecimiento' })
  })

  it('keep their own words when the CMS has the same figure, in whichever place', () => {
    const page = staged(THREE, [client('Mudanzas Grupo Unión', [{ value: '+40%', label: 'Llamadas' }, { value: '+312%', label: 'Leads' }])])[2]!
    expect(page.wins[0]).toMatchObject({ figure: '+312%', label: 'en leads' })
  })

  it('bring every logo they name, and no long dash', () => {
    const acts = staged(THREE, [])
    for (const { logo } of acts.flatMap(({ wins }) => wins)) if (logo) expect(existsSync(`public${logo.src}`), logo.src).toBe(true)
    expect(JSON.stringify(acts)).not.toMatch(/[–—]/)
  })
})
