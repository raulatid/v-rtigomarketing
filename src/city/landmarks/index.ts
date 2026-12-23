/** Every building with a name of its own: one piece each, so what is behind the eye is not drawn. */
import type { CityIndex } from '../format'
import { cathedral } from './cathedral'
import { santoDomingo } from './churches'
import { bishopsPalace, bullring, moneo, townHall, victoria } from './civic'
import { Mason, type Point, type Stone } from './mason'
import { consejo } from './consejo'
import { condomina } from './condomina'
import { dyke } from './dyke'
import { flomesta } from './flomesta'
import { glorieta } from './glorieta'
import { oldBridge } from './oldBridge'
import { almudi, casino, circo, veronicas } from './palaces'
import { elCarmen, laMerced, sanBartolome, sanJuan, sanLorenzo, sanNicolas, sanPedro, santaCatalina } from './parishes'
import { sanEsteban, sanMiguel, santaAna, santaEulalia } from './parishes2'
import { agustinas, museoSalzillo, sanAndres, sanAntolin } from './parishes3'
import { bancoDeEspana, campuzano, delegacion, vinader } from './civic2'
import { arqueologico, derecho, mubam, palacioSanEsteban } from './civic3'
import { auditorium, departmentStore } from './modern'
import { riverside } from './riverside'
import { romea } from './romea'
import { casaCerda } from './santoDomingoCerda'
import { houses } from './santoDomingoHouses'
import { almodovar } from './santoDomingoPalace'
import { plaza } from './santoDomingoPlaza'
import { flowerFountain, fountains, immaculate } from './squares'
import { santaClara } from './santaClara'
import { twinTowers } from './twinTowers'
import { zaraiche } from './zaraiche'

const BUILDERS: Record<string, (m: Mason, plan: readonly Point[], courts: readonly (readonly Point[])[]) => void> = {
  catedral: cathedral, ayuntamiento: townHall, episcopal: bishopsPalace, moneo, romea, almodovar, victoria, domingo: santoDomingo,
  toros: bullring, fuertes: twinTowers, casino, almudi, veronicas, circo, catalina: santaCatalina, sanpedro: sanPedro, sannicolas: sanNicolas,
  sanbartolome: sanBartolome, sanlorenzo: sanLorenzo, merced: laMerced, sanjuan: sanJuan, carmen: elCarmen,
  eulalia: santaEulalia,
  sanmiguel: sanMiguel,
  sanesteban: sanEsteban,
  santaana: santaAna,
  sanandres: sanAndres,
  salzillo: museoSalzillo,
  sanantolin: sanAntolin,
  agustinas,
  banco: bancoDeEspana,
  campuzano,
  vinader,
  delegacion,
  mubam,
  arqueologico,
  palaciosanesteban: palacioSanEsteban,
  derecho,
  almacenes: departmentStore,
  auditorio: auditorium,
}

export interface Landmark { name: string; stone: Stone }

/** Over a second of arithmetic on a good computer: `landmarksWorker.ts` does it while the rest of the city comes down. */
export function carveLandmarks(index: CityIndex): Landmark[] {
  const all: Landmark[] = []
  const carve = (name: string, draw: (m: Mason) => void): void => {
    const mason = new Mason()
    draw(mason)
    all.push({ name, stone: mason.carve() })
  }
  for (const [name, plans] of Object.entries(index.plans)) {
    if (name === 'consejo') continue // by the gates of the dyke, and with them
    if (name === 'cerda') carve(name, casaCerda)
    // Its square goes with the town hall: they are seen together, and it is one mesh less.
    else carve(name, (m) => { BUILDERS[name]?.(m, plans[0]!, index.courts[name] ?? []); if (name === 'ayuntamiento') glorieta(m) })
  }
  carve('puente', oldBridge)
  carve('condomina', condomina)
  carve('zaraiche', zaraiche)
  carve('santaclara', santaClara)
  carve('ribera', (m) => { riverside(m, index); dyke(m); const plan = index.plans.consejo?.[0]; if (plan) consejo(m, plan) })
  carve('fuentes', (m) => fountains(m, index.fountains))
  carve('flores', flowerFountain)
  carve('inmaculada', immaculate)
  carve('santodomingo', (m) => { houses(m); plaza(m) })
  carve('flomesta', flomesta)
  return all
}
