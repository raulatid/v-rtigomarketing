/** The parish churches of the neighbourhoods, in one mesh: apart from each other, and none of them big enough to be asked for by itself. */
import { antonioAbad } from './antonioAbad'
import { basilio } from './basilio'
import { benito } from './benito'
import { capuchinos } from './capuchinos'
import { cristoRey } from './cristoRey'
import { fatima } from './fatima'
import { javier } from './javier'
import { mariaMadre } from './mariaMadre'
import type { Mason } from './mason'
import { pasosSantiago } from './pasosSantiago'
import { pioX } from './pioX'
import { purisima } from './purisima'
import { santiagoMayor } from './santiagoMayor'

export function barrio(m: Mason): void {
  for (const draw of [capuchinos, cristoRey, mariaMadre, pasosSantiago, javier, fatima, benito, basilio, santiagoMayor, pioX, purisima, antonioAbad]) draw(m)
}
