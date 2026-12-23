import { describe, expect, it } from 'vitest'
import type { CaseStudy } from '../content/types'
import { withFigures } from './clientFigures'

const of = (name: string, metrics: CaseStudy['metrics'] = []): CaseStudy => ({ name, metrics }) as unknown as CaseStudy

describe('the figures given by hand', () => {
  it('fill the cases that have none, and only those', () => {
    const [gesa, pc, locking, other] = withFigures([of('Gesa Mediación'), of('PcComponentes'), of('Locking'), of('Otro cliente')])
    expect([gesa, pc, locking].map((one) => one!.metrics[0]!.value)).toEqual(['+105%', '+450%', '+70%'])
    expect(other!.metrics).toEqual([])
  })

  it('give way to the CMS', () => {
    const own = [{ value: '+500%', label: 'Leads' }]
    expect(withFigures([of('PcComponentes', own)])[0]!.metrics).toBe(own)
  })
})
