import { expect, it } from 'vitest'
import { DOORS, isDoor } from './doors'
import { GATES } from './venue'

it('knows what is pressed in the city from what is in the menu, and says what each does', () => {
  for (const id of Object.keys(GATES)) expect(isDoor(id)).toBe(false)
  const labels = Object.values(DOORS).map(({ label }) => label)
  for (const id of Object.keys(DOORS)) expect(isDoor(id)).toBe(true)
  expect(new Set(labels).size).toBe(labels.length)
  for (const label of labels) expect(label).toMatch(/^[A-ZÁÉÍÓÚÑ][^—]{5,48}$/)
})
