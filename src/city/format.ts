/**
 * The packed city (`scripts/murcia-city/build_city.py`): what each record holds
 * and how to read it. Metres, x east, z south, y up, origin at the foot of the
 * cathedral's tower. Lengths travel as int16 decimetres.
 */
export interface CityIndex {
  origin: [number, number]
  tile: number
  tiles: number[][]
  sections: Record<'buildings' | 'facades' | 'trees' | 'lamps' | 'crossings', [number, number]>
  /** How many of the trees, the first ones, are the map's; the rest were counted on the aerial photograph. */
  mapped: number
  storey: number
  ground: number
  river: [number, number][][]
  decks: [number, number][][]
  names: string[]
  /** Ground plans of what `landmarks/` builds, by name. */
  plans: Record<string, [number, number][][]>
  /** The cloisters and yards open to the sky inside some of them. */
  courts: Record<string, [number, number][][]>
  /** The basin of every fountain. */
  fountains: [number, number][][]
  pitches: Pitch[]
  /** The edge of every swimming pool. */
  pools: [number, number][][]
  /** name, festive, width, class, x z x z…, one way (1 along the line, -1 against it), lanes if known */
  streets: [number, 0 | 1, number, number, number[], -1 | 0 | 1, number][]
  /** Street furniture by kind, x z x z… */
  things: Record<string, number[]>
}

/**
 * Sport (0 football, 1 tennis, 2 padel, 3 basketball, 4 sand, 5 skating; ten more on turf; twenty more for each step of its paint: grey, red, green,
 * blue, bare earth), middle, unit vector along it, half length, half width.
 */
export type Pitch = [number, number, number, number, number, number, number]

/** The river lies this far below its streets, in metres. */
export const WATER_LEVEL = -5
/** Metres covered by the city's square maps (aerial, light, mask), north-west corner first. */
export const MAP_SIZE = 3072
export const MAP_MIN = { x: -1634, z: -(3072 - 1573) } as const

export const STOREY = 3.05
export const GROUND_FLOOR = 4.2
/** The top of `floors` storeys, without the parapet. */
export const heightOf = (floors: number): number =>
  floors <= 0 ? 0 : floors === 1 ? GROUND_FLOOR : GROUND_FLOOR + (floors - 1) * STOREY
export const PARAPET = 0.95

/** The size of `murcia.bin.gz`, for the bar that counts it in. Whoever repacks the city writes it here. */
export const BIN_BYTES = 2_282_749
export const WALL_BYTES = 17
/** Bytes per facade record. */
export const FACADE_BYTES = 48
/** Numbers per wall in `CityData.wallList`. */
export const WALL_FIELDS = 12
/** Streets classes whose carriageway takes vehicles: below this index. */
export const PEDESTRIAN_CLASS = 20

/** Both files change together, so both carry the same stamp: an old one in some cache never meets a new one. */
export const packed = (base: string, what: 'json' | 'bin'): string => `${base}murcia.${what}.gz?v=${BIN_BYTES}`

/** What the ground, the walls and the roofs are dressed with, and the bytes of each: that is the stamp it is asked for with, so that browsers may keep it for good. */
export const PICTURES = { surfaces: 716_504, 'surfaces-small': 202_616, 'aerial-1536': 356_426 } as const
const picture = (base: string, name: keyof typeof PICTURES): string => `${base}${name}.webp?v=${PICTURES[name]}`
/** The two of them a screen needs: the sheet of surfaces, of which a telephone has a third of the pixels, and the photograph from the air: at twice its size nobody could tell it on a roof, with or without snow. */
export const picturesFor = (base: string, small: boolean): [surfaces: string, aerial: string] => [
  picture(base, small ? 'surfaces-small' : 'surfaces'), picture(base, 'aerial-1536'),
]
/** Under this many CSS pixels on its shorter side, a screen is a telephone's. */
export const TELEPHONE = 700

export async function gunzip(url: string, onBytes?: (bytes: number) => void): Promise<ArrayBuffer> {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`[city] ${url}: ${response.status}`)
  let seen = 0
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(chunk, controller) {
        seen += chunk.byteLength
        onBytes?.(seen)
        controller.enqueue(chunk)
      },
    }),
  )
  const first = await peek(counted)
  // A server that labels the file `Content-Encoding: gzip` has already undone it.
  const stream = first.gzipped ? first.stream.pipeThrough(new DecompressionStream('gzip')) : first.stream
  return new Response(stream).arrayBuffer()
}

async function peek(stream: ReadableStream<Uint8Array<ArrayBuffer>>) {
  const reader = stream.getReader()
  const { value, done } = await reader.read()
  const gzipped = !!value && value[0] === 0x1f && value[1] === 0x8b
  return {
    gzipped,
    stream: new ReadableStream<Uint8Array<ArrayBuffer>>({
      start(controller) {
        if (value) controller.enqueue(value)
        if (done) controller.close()
      },
      async pull(controller) {
        const next = await reader.read()
        if (next.done) controller.close()
        else controller.enqueue(next.value)
      },
    }),
  }
}

/** Inside a worker: what goes wrong in an async listener never reaches whoever started it, who would wait for ever. This throws it again where it does. */
export const confess = (): void => self.addEventListener('unhandledrejection', ({ reason }) => { setTimeout(() => { throw reason }) })
