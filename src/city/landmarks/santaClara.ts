/** Santa Clara la Real, that the city calls Las Claras: the church and its slatted towers on Alfonso X, and the convent round its pool behind. */
import type { Mason } from './mason'
import { church } from './santaClaraChurch'
import { cloister } from './santaClaraCloister'
import { DEEP, front, W } from './santaClaraFront'
import { yard } from './santaClaraPortal'
import { house } from './conventKit'
import { paint } from './mason'
import { Frame } from './santoDomingoKit'

const CREAM = paint(0xd9c2a4, 'plaster'), TILE = paint(0x9a7453, 'tile'), EAVE = paint(0x69523a, 'plaster'), VOID = paint(0x0e0b0a, 'plaster')

export function santaClara(m: Mason): void {
  const f = new Frame([-150.9, -391.8], [-135.5, -392.2])
  front(m, f)
  church(m, f)
  yard(m)
  cloister(m)
  // What the nuns built on to the end of the church, one house a floor lower than the other.
  m.flood = { colour: [0.92, 0.68, 0.42], from: [0], reach: 4.6 }
  const end = -DEEP - 23.2, small = { rows: [{ y0: 1.6, y1: 3 }, { y0: 4.9, y1: 6.2 }], every: 4, w: 1 }
  house(m, f, [0.2, 9, end - 14.6, end], 9.8, 11.9, CREAM, TILE, EAVE, { back: { rows: [{ y0: 1.6, y1: 3 }, { y0: 4.9, y1: 6.2 }, { y0: 8, y1: 9 }], every: 3.6, w: 1 } }, VOID)
  house(m, f, [9, W - 0.4, end - 22, end], 7.2, 9, CREAM, TILE, EAVE, { right: small, back: small, left: small }, VOID)
}
