/**
 * When Murcia wears its lights and its snow. One season, not a rule for every
 * year: on the 7th of January the city goes back to a plain winter night by
 * itself, with no deploy.
 */
const FROM = new Date(2026, 11, 1), TO = new Date(2027, 0, 7)

export function isChristmas(now: Date): boolean {
  return now >= FROM && now < TO
}

/** The great tree: over the fountain of the Plaza Circular, where it stands every year (`circular.ts`). Thirty-five metres and its star; twenty-three across. */
export const GREAT_TREE = { x: -192.2, z: -874.6, height: 36, radius: 11.5 } as const
