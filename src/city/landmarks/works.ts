/** Chimneys, fountains and statues all over the city, in one mesh: no one of them is big enough to be asked for by itself. */
import { autogiro } from './autogiro'
import { bombas } from './bombas'
import { caballero } from './caballero'
import { cactuses } from './cactuses'
import { chimneys } from './chimneys'
import { cityWall } from './cityWall'
import { floridablanca } from './floridablanca'
import type { Mason } from './mason'
import { mediterranean } from './mediterranean'
import { santaIsabel } from './santaIsabel'
import { statues } from './statues'
import { threeCups } from './threeCups'
import { waterTower } from './waterTower'

export function works(m: Mason): void {
  for (const draw of [chimneys, santaIsabel, waterTower, cactuses, threeCups, statues, caballero, floridablanca, bombas, mediterranean, autogiro, cityWall]) draw(m)
  m.at([0, 0], [1, 0])
}
