/** Where one can ask to be taken, and what the street under the wheels is called. */
import { Places } from './nearField'
import { along, type Path, type Spot } from './paths'

export interface Place { name: string; x: number; z: number; look: readonly [number, number] }

/** `look` is what lies ahead on arrival. */
export const PLACES: readonly Place[] = [
  { name: 'La Catedral', x: -104, z: 60, look: [-40, 48] },
  { name: 'Ayuntamiento', x: -152, z: 146, look: [-146, 114] },
  { name: 'Trapería', x: -72, z: -205, look: [-33, -36] },
  { name: 'Santo Domingo', x: -56, z: -316, look: [-100, -326] },
  { name: 'Teatro Romea', x: -189, z: -262, look: [-191, -294] },
  { name: 'Plaza de las Flores', x: -396, z: -20, look: [-412, -29] },
  { name: 'Gran Vía', x: -290, z: 6, look: [-322, -300] },
  { name: 'Puente Viejo', x: -258, z: 196, look: [-268, 160] },
  { name: 'Plaza Circular', x: -180, z: -802, look: [-194, -872] },
  { name: 'Torres Fuertes', x: 878, z: -742, look: [903, -783] },
]

const STEP = 8, REACH = 26

export function createNamer(paths: Path[]): (x: number, z: number) => string {
  const named = paths.filter((path) => path.name)
  const samples: number[] = []
  const spot: Spot = { x: 0, z: 0, dx: 0, dz: 0 }
  for (const [i, path] of named.entries()) {
    for (let s = 0; s <= path.length; s += STEP) { along(path, s, spot); samples.push(spot.x, spot.z, i) }
  }
  const places = new Places(new Float32Array(samples), 3)
  return (x, z) => {
    let best = Infinity, name = ''
    places.around(x, z, 0, REACH, (o) => {
      const path = named[places.data[o + 2]!]!
      // The avenue wins over the footpath that runs along it.
      const d = Math.hypot(places.data[o]! - x, places.data[o + 1]! - z) - path.width * 0.5
      if (d < best) { best = d; name = path.name }
    })
    return name
  }
}
