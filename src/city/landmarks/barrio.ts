/** The parish churches of the neighbourhoods, in two meshes: apart from each other, and none of them big enough to be asked for by itself. */
import { antonioAbad } from './antonioAbad'
import { basilio } from './basilio'
import { benito } from './benito'
import { capuchinas } from './capuchinas'
import { capuchinos } from './capuchinos'
import { cristoRey } from './cristoRey'
import { fatima } from './fatima'
import { javier } from './javier'
import { mariaMadre } from './mariaMadre'
import type { Mason } from './mason'
import { pasosSantiago } from './pasosSantiago'
import { pilar } from './pilar'
import { pioX } from './pioX'
import { purisima } from './purisima'
import { santiagoMayor } from './santiagoMayor'

export function barrio(m: Mason): void {
  for (const draw of [capuchinos, cristoRey, mariaMadre, pasosSantiago, javier, fatima, benito, basilio, santiagoMayor, antonioAbad, pilar]) draw(m)
}

/** Those to the south-west, by themselves: together they never come into the flight that the home opens on. */
export function outskirts(m: Mason): void {
  for (const draw of [pioX, purisima, capuchinas]) draw(m)
}
