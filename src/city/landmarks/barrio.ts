/** The parish churches of the neighbourhoods, in one mesh: apart from each other, and none of them big enough to be asked for by itself. */
import { capuchinos } from './capuchinos'
import { cristoRey } from './cristoRey'
import { mariaMadre } from './mariaMadre'
import type { Mason } from './mason'
import { pasosSantiago } from './pasosSantiago'

export function barrio(m: Mason): void {
  for (const draw of [capuchinos, cristoRey, mariaMadre, pasosSantiago]) draw(m)
}
