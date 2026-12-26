/** Every building with a name of its own: one piece each, so what is behind the eye is not drawn. */
import type { CityIndex } from '../format'
import { cathedral } from './cathedral'
import { santoDomingo } from './churches'
import { bishopsPalace, bullring, moneo, townHall, victoria } from './civic'
import { alfonsoX } from './alfonsoX'
import { arrays } from './arrays'
import { apart, type Cut } from './cut'
import { layered } from './layers'
import { Mason, type Point, type Stone } from './mason'
import { consejo } from './consejo'
import { atalayas } from './atalayas'
import { barrio, outskirts } from './barrio'
import { bautista } from './bautista'
import { condomina } from './condomina'
import { constancia } from './constancia'
import { courts } from './courts'
import { dyke } from './dyke'
import { flomesta } from './flomesta'
import { glorieta } from './glorieta'
import { hispania } from './hispania'
import { oldBridge } from './oldBridge'
import { plano } from './plano'
import { planters } from './planters'
import { almudi, casino, circo, veronicas } from './palaces'
import { elCarmen, laMerced, sanBartolome, sanJuan, sanLorenzo, sanNicolas, sanPedro, santaCatalina } from './parishes'
import { sanEsteban, sanMiguel, santaAna, santaEulalia } from './parishes2'
import { agustinas, museoSalzillo, sanAndres, sanAntolin } from './parishes3'
import { bancoDeEspana, campuzano, delegacion, vinader } from './civic2'
import { arqueologico, derecho, mubam, palacioSanEsteban } from './civic3'
import { auditorium, departmentStore } from './modern'
import { riverside, upstream } from './riverside'
import { romea } from './romea'
import { casaCerda } from './santoDomingoCerda'
import { houses } from './santoDomingoHouses'
import { almodovar } from './santoDomingoPalace'
import { plaza } from './santoDomingoPlaza'
import { flowerFountain, fountains, immaculate } from './squares'
import { santaClara } from './santaClara'
import { CLAY, ridged, riverTiles, RING_TILES, tiles, TORNEL_TILES, TOWERS_HOUSES, TOWERS_TILES } from './tiles'
import { folded } from './folded'
import { laFama } from './laFama'
import { leonMagno } from './leonMagno'
import { sportsPalace } from './sportsPalace'
import { libertad } from './libertad'
import { library } from './library'
import { asturias } from './asturias'
import { generalArchive } from './generalArchive'
import { carmenStation } from './carmenStation'
import { southLibrary } from './southLibrary'
import { salitre } from './salitre'
import { busStation } from './busStation'
import { diazCassou } from './diazCassou'
import { oldPrison } from './oldPrison'
import { sanAndresMarket } from './sanAndresMarket'
import { santaFlorentina } from './santaFlorentina'
import { inacua } from './inacua'
import { barracks } from './barracks'
import { agua } from './agua'
import { digs } from './digs'
import { diocesan } from './diocesan'
import { chamber } from './chamber'
import { europa } from './europa'
import { gaya } from './gaya'
import { laVega } from './laVega'
import { nineFloors } from './nineFloors'
import { pergola } from './pergola'
import { postOffice } from './postOffice'
import { rex } from './rex'
import { sevenCrowns } from './sevenCrowns'
import { veronicasChurch } from './veronicasChurch'
import { waterBoard } from './waterBoard'
import { centrofama } from './centrofama'
import { jesusMaria } from './jesusMaria'
import { rincon } from './rincon'
import { besideVictoria } from './victoriaRoof'
import { moralesMeseguer } from './moralesMeseguer'
import { reinaSofia } from './reinaSofia'
import { tornel } from './tornel'
import { twinTowers } from './twinTowers'
import { yellowHouse } from './yellowHouse'
import { underpass } from './underpass'
import { works } from './works'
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

/** The ones that go in the mesh of a neighbour, for being seen together: one thing less to draw each. */
export const JOINED: Record<string, string> = { delegacion: 'sanjuan', campuzano: 'vinader', banco: 'vinader', consejo: 'malecon' }

/** `cut`: its triangles already told apart, what is solid from what can be seen through. */
export interface Landmark { name: string; stone: Stone; cut: Cut }

/** How fine each landmark is carved: 0 what is seen from across the city, 2 down to its last leaf (`least` in `Mason`), `null` not at all. */
export type Fineness = (name: string) => 0 | 1 | 2 | null

/** Most of a second of arithmetic on a good computer with all its detail, and a fifth of it without: `landmarksWorker.ts` does it while the rest of the city comes down. */
export function carveLandmarks(index: CityIndex, finest: Fineness = () => 2, each?: (landmark: Landmark) => void, afar = 0): Landmark[] {
  const all: Landmark[] = []
  const carve = (name: string, draw: (m: Mason) => void): void => {
    const fineness = finest(name)
    if (fineness === null) return
    const mason = new Mason(fineness, afar)
    draw(mason)
    const stone = mason.carve(), landmark = { name, stone, cut: apart(stone, afar > 0) }
    layered(stone)
    if (each) each(landmark)
    else all.push(landmark)
  }
  for (const [name, plans] of Object.entries(index.plans)) {
    if (JOINED[name]) continue
    if (name === 'cerda') carve(name, casaCerda)
    // The square in front goes with the town hall and the roundabout with the Almudí: they are seen together, and it is one mesh less each.
    else carve(name, (m) => {
      BUILDERS[name]?.(m, plans[0]!, index.courts[name] ?? [])
      if (name === 'ayuntamiento') glorieta(m)
      if (name === 'almudi') plano(m)
      if (name === 'arqueologico') { moralesMeseguer(m); alfonsoX(m) }
      if (name === 'derecho') pergola(m)
      if (name === 'veronicas') veronicasChurch(m)
      if (name === 'sanlorenzo') { europa(m); rex(m) }
      if (name === 'sanbartolome') chamber(m)
      if (name === 'catalina') gaya(m)
      if (name === 'sanmiguel') { nineFloors(m); waterBoard(m) }
      if (name === 'santaana') { jesusMaria(m); centrofama(m) }
      if (name === 'sanjuan') rincon(m)
      if (name === 'palaciosanesteban') digs(m)
      if (name === 'sanandres') { busStation(m); sanAndresMarket(m) }
      if (name === 'sannicolas') { diazCassou(m); santaFlorentina(m) }
      if (name === 'almacenes') { planters(m); libertad(m); leonMagno(m); salitre(m) }
      for (const beside of Object.keys(JOINED)) if (JOINED[beside] === name && index.plans[beside]) BUILDERS[beside]!(m, index.plans[beside][0]!, index.courts[beside] ?? [])
    })
  }
  carve('puente', oldBridge)
  // Apart from the bridge: each by itself falls out of the opening view, and the two together do not.
  carve('amarilla', yellowHouse)
  carve('hispania', hispania)
  // Each with the roofs of tile of the houses round it.
  carve('tornel', (m) => { tornel(m); tiles(m, TORNEL_TILES); besideVictoria(m) })
  carve('constancia', constancia)
  carve('atalayas', (m) => { atalayas(m); tiles(m, TOWERS_TILES); ridged(m, TOWERS_HOUSES, CLAY); sportsPalace(m); underpass(m); arrays(m) })
  carve('condomina', (m) => { condomina(m); tiles(m, RING_TILES); laFama(m); folded(m); courts(m); reinaSofia(m); sevenCrowns(m); diocesan(m) })
  carve('zaraiche', (m) => { zaraiche(m); oldPrison(m); postOffice(m); laVega(m) })
  carve('santaclara', santaClara)
  carve('obras', works)
  carve('barrio', barrio)
  // Apart from the rest of the churches, for falling out of the opening flight.
  carve('afueras', outskirts)
  // Out of the opening view, and too far from everything else to share its mesh.
  carve('norte', (m) => { library(m); asturias(m); generalArchive(m) })
  // With the Malecón it would reach round the camera of the opening view, and be drawn there for nothing.
  carve('artilleria', (m) => { inacua(m); barracks(m) })
  // Behind the eye of the opening view.
  carve('estacion', (m) => { carmenStation(m); southLibrary(m) })
  carve('ribera', riverside)
  carve('malecon', (m) => { upstream(m); dyke(m); consejo(m, index.plans.consejo ?? []); agua(m) })
  carve('fuentes', (m) => fountains(m, index.fountains))
  carve('flores', flowerFountain)
  carve('inmaculada', immaculate)
  carve('santodomingo', (m) => { houses(m); plaza(m) })
  carve('flomesta', (m) => { flomesta(m); riverTiles(m); bautista(m) })
  return all
}
