/** Santo Domingo: two fronts that turn their backs to each other, a church between a square and the theatre's, and the chapel of the Rosary at its side. */
import type { Mason } from './mason'
import { body } from './santoDomingoBody'
import { chapel } from './santoDomingoChapel'
import { Frame } from './santoDomingoKit'
import { towers } from './santoDomingoTowers'
import { west } from './santoDomingoWest'

export function santoDomingo(m: Mason): void {
  /** Of the whole church: from the south corner of the towers to the north one. */
  const f = new Frame([-96.4, -313.2], [-101.9, -332.2])
  towers(m, f)
  body(m, f)
  chapel(m)
  west(m)
}
