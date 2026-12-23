import { expect, it } from 'vitest'
import { offered } from './offered'

const service = (title: string) => ({ id: title, title, body: '' })

it('offers GEO, SEO and web design, in that order, whatever else the CMS lists', () => {
  const listed = ['Diseño web', 'Software & IA a medida', 'SEM', 'GEO', 'SEO '].map(service)
  expect(offered(listed).map(({ title }) => title.trim())).toEqual(['GEO', 'SEO', 'Diseño web'])
})

it('shows what there is when none of them is listed', () => {
  expect(offered([service('Analítica web')])).toHaveLength(1)
})
