import type { CaseStudy, CaseStudyMetric } from '../content/types'

/**
 * Figures the agency gave by hand (23-12-2026) for clients whose case has none in the CMS yet.
 * Provisional: whatever the CMS says wins, so each line stops counting the day its case is filled in there.
 */
const GIVEN: Readonly<Record<string, readonly CaseStudyMetric[]>> = {
  'Gesa Mediación': [{ value: '+105%', label: 'Crecimiento en IA' }],
  PcComponentes: [{ value: '+450%', label: 'Leads' }],
  Locking: [{ value: '+70%', label: 'Leads cualificados' }],
}

export const withFigures = (cases: readonly CaseStudy[]): CaseStudy[] =>
  cases.map((one) => (one.metrics.length || !GIVEN[one.name] ? one : { ...one, metrics: [...GIVEN[one.name]!] }))
