/** Chimneys, fountains and statues all over the city, in one mesh: no one of them is big enough to be asked for by itself. */
import { bombas } from './bombas'
import { caballero } from './caballero'
import { cactuses } from './cactuses'
import { chimneys } from './chimneys'
import { floridablanca } from './floridablanca'
import type { Mason } from './mason'
import { santaIsabel } from './santaIsabel'
import { statues } from './statues'
import { threeCups } from './threeCups'
import { waterTower } from './waterTower'

export function works(m: Mason): void {
  for (const draw of [chimneys, santaIsabel, waterTower, cactuses, threeCups, statues, caballero, floridablanca, bombas]) draw(m)
  m.at([0, 0], [1, 0])
}
