/**
 * The walls that a city already built has missing, for `retouch.py`: `npx vite-node scripts/murcia-city/gaps.ts -- gaps.json [folder]`.
 * Reads the city that is served, or the one of that folder; what counts as missing is what `unheld.ts` says, the same as in the tests.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { putBack } from '../../src/city/columns'
import type { CityIndex } from '../../src/city/format'
import { carveLandmarks } from '../../src/city/landmarks/index'
import { gaps } from '../../src/city/landmarks/unheld'

const args = process.argv.slice(2).filter((arg) => arg !== '--' && !arg.endsWith('gaps.ts')), [target = 'gaps.json', folder = 'public/city'] = args
const index = JSON.parse(gunzipSync(readFileSync(`${folder}/murcia.json.gz`)).toString()) as CityIndex, packed = gunzipSync(readFileSync(`${folder}/murcia.bin.gz`))
const found = gaps(carveLandmarks(index, () => 0), index, putBack(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length) as ArrayBuffer, index))
writeFileSync(target, JSON.stringify(found))
console.log('paredes que faltan', found.length, 'metros', Math.round(found.reduce((sum, { metres }) => sum + metres, 0)), 'memoria', Math.round(process.resourceUsage().maxRSS / 1024), 'MB')
