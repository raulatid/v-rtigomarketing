/**
 * Murcia, from the packed data to a picture every frame. Two ways to be in it:
 * the tour, a slow flight round the cathedral, and the ride, on a scooter.
 */
import * as THREE from 'three'
import { createArrivals, createVanguard } from './arrivals'
import type { Closeups } from './closeups'
import { coast } from './coast'
import { buildChristmas } from './christmas'
import type { CityData, Reply } from './cityWorker'
import type { Door, Extra, ExtraHost } from './extra'
import { BIN_BYTES, MAP_MIN, MAP_SIZE, picturesFor, TELEPHONE } from './format'
import type { Landmark } from './landmarks'
import { AfarLandmarks } from './landmarks/afar'
import { type Beside, type Finer, finer, stand, trimTo } from './landmarks/raise'
import type { Order, Seen } from './landmarksWorker'
import { createMaterials, createShared } from './materials'
import { byTurns, LOADING, type Turns } from './turns'
import { readPaths, Terrain } from './paths'
import { createQuality, type Quality } from './quality'
import { createSteady } from './steady'
import { createUnseen } from './unseen'
import { nextPicture, Press, whileUp, writeShaders } from './shaders'
import { handOverPicture } from './shape'
import { Orbit, type Pose } from './orbit'
import { createNamer, PLACES, type Place } from './places'
import { advance, nearestFree, type Controls, type Ride } from './ride'
import { facadeTexture } from './facades'
import { buildRiver, buildSky, buildSnowfall, buildTiles } from './scenery'
import { buildHorizon } from './horizon'
import { hangMoon } from './moon'
import { facesSierra } from './sierra'
import { catchUp } from './spill'
import { buildStreet } from './street'
import { traceMaterial } from './trace'
import { clearTramway } from './tramClear'
import { plant } from './trees'
import { buildBeacons } from './venues/beacons'
import { type DoorId, DOORS, isDoor } from './venues/doors'
import { type Gate, GATES, type Items, type ItemsOf, type PlaceId, type VenueId } from './venues/venue'
import { byPieces, createVisits, NOTHING, venueUnder, type VisitState } from './venues/visits'
import { clearWheel } from './wheelRoom'
import { loadImage, loadSurfaces, paintNoise, paintSigns } from './surfaces'
import { cardOf, type Strength, strengthOf } from './strength'

/** The processor pretends to be the card: a picture every second or two is worse than none, and it is no use asking again. */
export class NoCard extends Error { override name = 'NoCard' }

export interface CityOptions {
  canvas: HTMLCanvasElement
  /** Folder of the packed city, with its slash. */
  base: string
  /** No flight, no sway: for whoever asked their system for less motion. */
  still: boolean
  /** Lights, tree and snow. */
  festive: boolean
  /** Says in the console what is wrong with a shader: for whoever is writing them. */
  checked?: boolean
  /** How much city, for whoever measures: otherwise the graphics card says. */
  strength?: Strength
  onProgress(share: number): void
  /** Once a frame, while riding. */
  onRide?(ride: Readonly<Ride>): void
  /** The visitor went into a building, has another thing before them in it, or came out. */
  onVisit?(state: VisitState | null): void
  /** Pressed what a building has in front. */
  onChoose?(id: VenueId, index: number): void
  /** Up at one of the windows worth going up to, or back in the air. */
  onNear?(near: boolean): void
  /** The city is a map now, with the names of all there is to go into (`venues/overview.ts`), or not any more. */
  onMap?(on: boolean): void
}

/**
 * Pixels drawn: the most, past which nobody sees them and everybody pays; the least, for whoever goes at jolts otherwise; with
 * how many it begins, until it is known what they cost here; and those under which it is seen to be soft. Before that, snow and
 * people are left out: a sharp city with fewer of them is better than a full one that is not.
 */
const PIXELS = { full: [3_400_000, 1_300_000, 2_200_000, 2_000_000], light: [2_600_000, 700_000, 1_300_000, 1_300_000], phone: [2_300_000, 1_050_000, 1_300_000, 1_050_000] } as const
/**
 * The same inside a building, which is a room and not a city: it costs far less, and there is small print to be read. It has
 * its own count, or whoever arrives from a city that had to be drawn coarse would read it coarse too.
 */
const INDOORS = { full: [4_200_000, 1_400_000, 3_000_000, 1_400_000], light: [3_200_000, 1_100_000, 2_100_000, 1_100_000], phone: [3_000_000, 1_000_000, 2_300_000, 1_000_000] } as const
/** And aboard of something that goes about the city, as the wheel, each on its own: so that the city is not left coarse on getting off. */
const ABOARD = { full: [2_600_000, 1_100_000, 1_600_000, 1_600_000], light: [1_800_000, 600_000, 1_000_000, 1_000_000], phone: [1_900_000, 600_000, 1_000_000, 900_000] } as const
/** No screen shows more than this many of them for each of its CSS pixels, however fine it is: in the city, and indoors. */
const FINEST = { phone: [2.6, 3], desk: [2, 2] } as const
/** Metres from which a telephone is spared what is painted on the roads. */
const LANES = 230
const EYE = 1.76
const TAKE_OFF = 2.4
/** Degrees up and down of an upright window on the scooter and on the map. */
const ACTION_LENS = 78
/** Seconds that the city takes to become a map, and to stop being one: no longer than the shortest flight to a gate. How much of the way up is done when its names begin; and how near one comes, of how far it is seen from, for it to be over. */
const UNFOLDS = 1.4, NAMED = 0.7, MAP_ENDS = 0.7
/**
 * Metres from the eye at which the picture begins: down in the street, and up in the air, where there is nothing nearer. What tells
 * one thing from another behind it is this distance: with the first, a panel three centimetres off its wall is as far as the wall at
 * four hundred metres, and with an eye that never stops now one is seen and now the other.
 */
const CLOSE = 0.3, ALOFT = 2
/** Milliseconds without a hand on the city before working on what nobody has asked for yet. */
const QUIET = 700
/** And before something joins it; and how long the hand is waited for. */
const LET_GO = 160, ENOUGH = 1500
/** With how many pieces in the city there is nothing else to see from its first picture; and in how many pictures the places one goes into are taken further with a hand on it. */
const SOON = 3, SLOWER = 6
/** Seconds of a hand resting on a place, and metres from it, that say one is about to go in. */
const LEANS = 0.25, BESIDE = 200
/** Seconds, at the most, that a telephone goes into a room with as many pixels as it had for the city. */
const FITS = 0.4
/** Milliseconds that a finger on a place says that one is about to go in: after that it is there for something else. */
const HOLDS = 1500
/** Milliseconds since a hand was last on the city for it to go on its own again; and how fast the eye goes where it is asked to look, in shares a second. */
const LEFT_ALONE = 5000, GAZES = 2.4
/** Milliseconds since the city opened, and since there was a hand or a pointer over it, that make a moment nobody minds. */
const SETTLED = 20_000, IDLE = 1200
/** What a picture costs once `relieve` has done its part, of what it costs when the city opens: measured on an M1. */
const RELIEVED = 0.86
/** Milliseconds that the curtain waits for the last two shaders, those of the pictures of the trees. */
const PATIENCE = 2000

/** The second of the flight the home opens on: the tower with the river below and the Fuertes towers behind it. */
export const ENTRY = 14.9

/** Lets the page answer and paint between one piece of the city and the next. */
const breathe = (): Promise<void> => new Promise((done) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => { port1.close(); done() }
  port2.postMessage(0)
})

export async function createCity(options: CityOptions) {
  const { canvas, base } = options
  const phone = Math.min(screen.width, screen.height) < TELEPHONE
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })
  // What is flat in a triangle is taken from its last corner, and Apple's cards only know how to take it from the first: they
  // had to write every list of triangles again. Here all three corners say the same.
  const corners = renderer.getContext().getExtension('WEBGL_provoking_vertex') as { FIRST_VERTEX_CONVENTION_WEBGL: number; provokingVertexWEBGL(mode: number): void } | null
  corners?.provokingVertexWEBGL(corners.FIRST_VERTEX_CONVENTION_WEBGL)
  const strength = options.strength ?? strengthOf(cardOf(renderer.getContext()), { phone, memory: (navigator as { deviceMemory?: number }).deviceMemory, cores: navigator.hardwareConcurrency })
  if (strength === 'none') {
    renderer.dispose()
    throw new NoCard()
  }
  /** The city of the telephones, for whatever cannot move the other. */
  const small = strength === 'light'
  // Asking each shader how it went makes the page wait for it, half a second in all.
  renderer.debug.checkShaderErrors = options.checked ?? false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.25
  renderer.autoClear = false
  renderer.info.autoReset = false
  const shared = createShared()
  const materials = createMaterials(shared, small)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, CLOSE, 4200)
  camera.rotation.order = 'YXZ'

  // --- What has to come down --------------------------------------------------------------
  const worker = new Worker(new URL('./cityWorker.ts', import.meta.url), { type: 'module' })
  let painted!: (light: Uint8Array) => void, unpainted!: (error: Error) => void
  /** The light of its streets is painted while the rest is put in its place. */
  const painting = new Promise<Uint8Array>((resolve, reject) => { painted = resolve; unpainted = reject })
  painting.then(() => worker.terminate(), () => {})
  const reading = new Promise<CityData>((resolve, reject) => {
    worker.onerror = (event) => { const error = new Error(event.message); reject(error); unpainted(error) }
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.type === 'progress') options.onProgress(data.share * 0.6)
      else if (data.type === 'light') painted(data.light)
      else resolve(data.data)
    }
  })
  const folder = new URL(base, location.href).href, lightAcross = small ? 1024 : 2048
  worker.postMessage({ base: folder, bytes: BIN_BYTES, light: lightAcross, modest: small })
  const masons = new Worker(new URL('./landmarksWorker.ts', import.meta.url), { type: 'module' }), order = (what: Order): void => masons.postMessage(what)
  /** The landmarks in detail, as each is finished, and `null` after the last: those that one goes into come during the load. */
  const finished: (Landmark | null)[] = []
  let put = (one: Landmark | null): void => { finished.push(one) }
  const carving = new Promise<Seen>((resolve, reject) => {
    masons.onerror = (event) => reject(new Error(event.message))
    masons.onmessage = ({ data }: MessageEvent<Seen | Landmark | null>) => { if (data && 'river' in data) resolve(data); else put(data) }
  })
  order({ base: folder, small })
  // If the card lets go before it is finished, whoever asked for it builds another, and nobody would send these two home.
  canvas.addEventListener('webglcontextlost', () => { worker.terminate(); masons.terminate() }, { once: true })
  const [sheet, above] = picturesFor(base, phone), pictures = Promise.all([loadSurfaces(sheet, breathe), loadImage(above)])
  // Whoever is still building when one of them fails is told of it further down.
  for (const one of [reading, carving, pictures]) one.catch(() => {})

  // --- What needs nothing of it, meanwhile ----------------------------------------------------
  const empty = new THREE.BufferGeometry()
  /**
   * Has the card write the shaders of what is there already, and of whatever is going to be made of these: a crowd of something
   * needs one of its own. Without asking how it goes: in Safari they are written one after another, and whoever asks for anything
   * waits for all of them.
   */
  const announcing = function* (soon: readonly (THREE.Material | THREE.Mesh)[]): Turns<void> {
    for (const one of [...scene.children, ...soon]) { renderer.compile(one instanceof THREE.Material ? new THREE.Mesh(empty, one) : one, camera, scene); yield }
  }
  const announce = (...soon: (THREE.Material | THREE.Mesh)[]): Promise<void> => byTurns(announcing(soon), breathe, LOADING)
  await breathe()
  await announce(materials.farWall, materials.roof, materials.farGround, materials.laceFar, materials.water, materials.bulb)
  await breathe()
  hangMoon(materials.sky, canvas.clientHeight > canvas.clientWidth)
  const { uMoon, uMoonSun } = materials.sky.uniforms, horizon = await byTurns(buildHorizon(shared, { uMoon: uMoon!, uMoonSun: uMoonSun! }, small), breathe, LOADING)
  scene.add(buildSky(materials), horizon.group)
  shared.uSnow.value = options.festive ? 1 : 0
  const snowfall = options.festive ? [buildSnowfall(materials, 34, small ? 3500 : 7000), buildSnowfall(materials, 150, small ? 2500 : 7000)] : []
  scene.add(...snowfall)
  await announce()
  await breathe()
  shared.uSigns.value = paintSigns()
  shared.uNoise.value = await byTurns(paintNoise(), breathe, LOADING)
  await breathe()
  const planted = await byTurns(plant(materials, shared, small), breathe, LOADING)
  await announce(planted.far.material, ...(options.festive ? [new THREE.InstancedMesh(empty, materials.prop, 1), traceMaterial(materials.bulb.uniforms)] : []))
  await breathe()
  const giveUp = (error: unknown): never => {
    worker.terminate()
    masons.terminate()
    renderer.dispose()
    throw error
  }

  const [data, [surfaces, aerial]] = await Promise.all([reading, pictures]).catch(giveUp)
  options.onProgress(0.65)
  const afterwards = import('./afterwards')
  let arrived = false
  // If it does not come, whoever builds with it is told.
  afterwards.then(() => { arrived = true }, () => {})

  // --- What the city opens on ---------------------------------------------------------------
  const light = new THREE.DataTexture(null, lightAcross, lightAcross)
  light.magFilter = THREE.LinearFilter
  light.minFilter = THREE.LinearMipmapLinearFilter
  light.generateMipmaps = true
  let lit = false
  // Those that bring lamps of their own add them to it: none is built before.
  const lighting = painting.then((map) => {
    // Christmas may have been hung by now, and what it leaves on the streets goes with it.
    catchUp(map, data.light)
    data.light = map
    light.image = { data: map, width: lightAcross, height: lightAcross }
    light.needsUpdate = lit = true
  })
  lighting.catch(() => {})
  const photo = new THREE.Texture(aerial)
  photo.flipY = false
  photo.anisotropy = 4
  photo.needsUpdate = true
  handOverPicture(photo)
  shared.uLight.value = light
  shared.uSurface.value = handOverPicture(surfaces)
  shared.uAerial.value = photo
  shared.uFacade.value = facadeTexture(data.facades)

  const paths = readPaths(data.index), terrain = new Terrain(data.mask)
  await byTurns(clearTramway(data), breathe, LOADING)
  if (options.festive) clearWheel(data)
  await breathe()
  const street = await byTurns(buildStreet(data, materials, shared, small, planted), breathe, LOADING)
  await breathe()
  const christmas = await byTurns(buildChristmas(data, paths, terrain, materials, options.festive, small), breathe, LOADING)
  await breathe()
  const tiles = buildTiles(data, materials, small)
  scene.add(tiles.group, street.group, christmas)
  await announce()
  // The stone takes longer than all that.
  const carved = await carving.catch(giveUp), river = buildRiver(data.index, carved.river, materials, small)
  await breathe()
  const landmarks = new THREE.Group(), afar = carved.afar && new AfarLandmarks(carved.afar, materials)
  await breathe()
  const alone = carved.landmarks.map(({ name, stone, cut }) => Object.assign(stand(stone, materials, cut), { name })), each = afar?.meshes ?? alone
  for (const one of afar ? [afar.group] : alone) landmarks.add(one)
  // Each in the place of the plain one it opened with.
  const better = (one: Landmark): Finer => afar?.finer(one) ?? finer(alone.find(({ name }) => name === one.name)!, one)
  const place = (one: Landmark | null): void => { if (one) better(one).swap() }
  put = place
  finished.forEach(place)
  scene.add(landmarks, river.group)

  // --- What joins it later -------------------------------------------------------------------
  const host: ExtraHost = { data, lamps: carved.river.lamps, materials, shared, festive: options.festive, still: options.still, small, tall: canvas.clientHeight > canvas.clientWidth, watch: () => watch() }
  const extras: Extra[] = [], beacons = buildBeacons(shared, options.still)
  let life: import('./life').Life | null = null, sierra: THREE.Group | null = null, roads: THREE.Group | null = null
  /** It has been taken down. */
  let over = false
  const picture = whileUp(nextPicture, () => over), breath = whileUp(breathe, () => over)
  /** Nothing joins the city while a hand is turning it: it would be felt in the hand. But whoever never lets go gets it all the same. Nor while somebody is on the way somewhere, until they are seated: the card is all theirs. */
  const calm = async (): Promise<void> => {
    const since = performance.now()
    do await (running ? picture() : breath()); while (visits.onTheWay || (performance.now() - touched < LET_GO && performance.now() - since < ENOUGH))
  }
  let named = (): void => {}
  const soon = new Promise<void>((done) => { named = done })
  const arrivals = createArrivals({ renderer, scene, camera, calm, pause: () => (running ? picture() : breath()), joined: (extra) => { extras.push(extra); if (extras.length === SOON) named() } }, [
    () => ({ object: beacons.group }),
    function* () { return { object: (sierra = yield* horizon.sierra()) } },
    async () => (await afterwards).buildBelfryDoor(host),
    ...(['buildHeavens', 'buildWheel', 'buildCircular', 'buildStore', 'buildRiverLights', 'buildBoatDoor', 'buildHeliDoor', 'buildChristDoor', 'buildSantoDomingo', 'buildClocks', 'buildOffice', 'buildPlayer', 'buildHispania'] as const).map((build) => async () => (await afterwards)[build](host)),
    async () => { const { buildRoads } = await afterwards; return (function* () { return { object: (roads = yield* buildRoads(data, paths, terrain, materials, small)) } })() },
    async () => { const { buildLife } = await afterwards; return (function* () { return { object: (life = yield* buildLife(paths, terrain, materials, small, data)).group } })() },
    async () => (await afterwards).buildCourts(host),
    async () => (await afterwards).buildTram(host, life!.drivers),
    async () => (await afterwards).overview.buildNames(host, beacons.signs),
    () => ({ object: new THREE.Group().add(tiles.rooftops, river.banks()) }),
    () => ({ object: street.trunks }),
  ])
  /** The rest of the landmarks again, with all their detail. */
  const polish = (): Promise<void> => new Promise((done, failed) => {
    masons.onerror = (event) => failed(new Error(event.message))
    /** The card has it before it is seen. Met for the first time on the way to a building that is writing its shaders, it stood the city still for a quarter of a second. */
    const lay = async (one: Landmark): Promise<void> => {
      const { aside, swap } = better(one)
      await arrivals.sendAll(aside)
      await calm()
      swap()
    }
    // One at a time, however many come at once.
    let line = Promise.resolve()
    put = (one) => { line = line.then(calm).then(() => { if (one) return lay(one); masons.terminate(); done() }).catch(failed) }
    order({ modest: small })
  })
  let gathered: Promise<void> | null = null, whole: Promise<void> | null = null, complete = false
  /** Nobody has a hand on the city, nor is anybody on the way to anywhere. */
  const still = (): boolean => landing >= 1 && visits.id === null && performance.now() - touched > QUIET
  const asked = new Map<() => void, () => boolean>()
  /** Until a picture in which it is so. They are asked in each one (`near`): a clock of their own would hold on to a city that has gone. */
  const when = (so: () => boolean): Promise<void> => new Promise((done) => { asked.set(done, so) })
  const unhurried = (): Promise<void> => when(still)
  /** What was left out of the opening because something else does the same with more work. */
  const relieve = async (): Promise<void> => {
    for (const { geometry, own } of materials.sparing.kinds) {
      const one = new THREE.Mesh(geometry, own)
      await writeShaders({ renderer, camera, rest: picture }, one, scene)
      await arrivals.sendAll(one)
    }
    materials.sparing.end()
  }
  /** Every piece in its place. */
  const gather = (): Promise<void> => (gathered ??= (async () => {
    const all = arrivals.all()
    // The names of the places first; then what makes all the rest lighter.
    await Promise.race([soon, all])
    // Its code, for whoever goes straight there: what one looks at all the way down is made with it, and it would be waited for in the air.
    visits.fetch('services')
    await relieve()
    await all
    // Some brought their own lamps, at Christmas and out of it: the map of the light goes to the card again.
    light.needsUpdate = true
    await polish()
    complete = true
    if (phone) for (const { door } of extras) if (door) visits.fetch(door.id)
  })().catch((error: unknown) => console.error('[city] it stays as it is', error)))
  /**
   * The long shaders, for what is seen from close by. Each is the longest stop there is: one at a time, and only with nobody
   * turning the city. Until they are here the short ones are drawn.
   */
  let sharpened = false
  const sharpen = async (): Promise<void> => {
    const near = [materials.ground, materials.monument, materials.lace]
    const plain = landmarks.getObjectByName('landmarks-afar') ?? landmarks.children[0], samples = [tiles.group.children.find((one) => (one as THREE.Mesh).material === materials.farGround), plain, plain]
    for (const [i, material] of near.entries()) {
      // One triangle is enough for that, and it hangs from the ground of the whole city, or from all its landmarks.
      const { attributes, index, boundingBox, boundingSphere } = (samples[i] as THREE.Mesh).geometry
      const one = new THREE.Mesh(Object.assign(new THREE.BufferGeometry(), { attributes, index, boundingBox, boundingSphere }), material)
      one.geometry.setDrawRange(0, 3)
      await unhurried()
      await writeShaders({ renderer, camera, rest: unhurried }, one, scene)
      // And drawn with once, on something small, or the first street would stop to wait for it.
      await arrivals.sendAll(one)
    }
    sharpened = true
    materials.beside.ready = !spared
  }
  const finish = (): Promise<void> => (whole ??= gather().then(() => { void closer().catch((error: unknown) => console.error('[city] it stays as it is', error)) }))

  // --- What only whoever comes down can tell ---------------------------------------------
  const stone: Beside = materials.beside
  let approached = false
  /**
   * Somebody is close enough to a tree or to a wall for what is drawn of it from the air to be too little, or is about to be. Most never
   * are, and the shaders for it are the longest of all: they stood everybody's city still for half a second, to be drawn by nobody.
   */
  const approach = (): void => { approached = true }
  const closer = async (): Promise<void> => {
    // Not while somebody is inside, or on the way: it is outside that they are missed.
    const outside = async (): Promise<void> => { await when(() => visits.id === null && landing >= 1); await calm() }
    // The lamps and the hand rails of the streets are short ones, and there is a moment for those before anybody comes.
    const spare = async (): Promise<void> => { await when(() => approached || idle()); await outside() }
    await spare()
    await arrivals.later(function* () { return { object: yield* street.nearby() } }, spare)
    await when(() => approached)
    await outside()
    await arrivals.later(() => street.leaves, outside)
    if (!small) await sharpen()
  }

  // --- What only the street needs -------------------------------------------------------
  // The pavements' furniture and those on foot: fetched and built the first time somebody goes down there, so
  // whoever stays in the air never pays for them.
  let furniture: import('./furniture').Furniture | null = null, dressing: Promise<void> | null = null
  const dress = (): Promise<void> => (dressing ??= (async () => {
    approach()
    const [{ buildFurniture }, { buildPeople }] = await Promise.all([import('./furniture'), import('./crowds'), gather()])
    const benches = await buildFurniture(data, materials, small, breath)
    await breath()
    const people = buildPeople(paths, terrain, materials, small)
    // Compiled before they are in the scene: otherwise the next frame waits for their shaders.
    for (const { group } of [benches, people]) await writeShaders({ renderer, camera, rest: picture }, group, scene)
    furniture = benches
    scene.add(benches.group)
    life?.populate(people)
  })().catch((error: unknown) => { dressing = null; throw error }))
  // The hands and the scooter, on top of that, for whoever rides.
  type Ground = { rider: ReturnType<typeof import('./rider').createRider> }
  let ground: Ground | null = null, fetching: Promise<void> | null = null
  const prepare = (): Promise<void> => (fetching ??= (async () => {
    const [{ createRider, paintSurroundings }] = await Promise.all([import('./rider'), dress()])
    const rider = createRider()
    rider.light(paintSurroundings(renderer))
    ground = { rider }
    resize()
    await renderer.compileAsync(rider.scene, rider.camera)
  })().catch((error: unknown) => { fetching = null; throw error }))

  // --- The picture's size ---------------------------------------------------------------
  const counted = ([most, least, start, soft]: readonly [number, number, number, number], things?: number): Quality => (phone ? createSteady : createQuality)(most, least, start, soft, things), sort = phone ? 'phone' : strength
  const quality = counted(PIXELS[sort]), room = counted(INDOORS[sort], 0), cabins = new Map<DoorId, Quality>(), finest = FINEST[phone ? 'phone' : 'desk']
  const cabin = (id: DoorId): Quality => { const own = cabins.get(id) ?? counted(ABOARD[sort]); cabins.set(id, own); return own }
  let ratio = 0, spared = 0, now = quality
  /** The size has to be looked at again, before the next picture. After one it would wipe it, and what is shown is what there is: a black flash. */
  let unfit = false
  /** Since when there is something to change that this telephone asked for; a computer does it in the next picture. */
  let due = 0
  const unseen = createUnseen(phone ? undefined : 0)
  /** Whose count goes for the city: indoors, the one it was left with. */
  const city = (): Quality => (now === room ? quality : now)
  /** On a telephone what has been left out stays out, also on getting on and off of what has a count of its own. */
  const toSpare = (): number => (phone ? Math.max(spared, city().spared) : city().spared)
  /** What is left out so that the picture is not soft: first what falls and what goes about, and then what is told from close by. */
  const spare = (): void => {
    spared = toSpare()
    for (const { geometry } of snowfall) geometry.setDrawRange(0, Math.round(geometry.getAttribute('position').count / (1 + spared)))
    life?.spare(spared)
    tiles.street.plain = spared > 0
    materials.beside.ready = sharpened && !spared
    if (!phone) for (const cell of roads?.children ?? []) cell.visible = true
  }
  const resize = (): void => {
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight)
    // Under one of each, on a slow computer with a large screen, before going at jolts.
    ratio = Math.max(0.6, Math.min(devicePixelRatio, finest[now === room ? 1 : 0], Math.sqrt(now.pixels / (width * height))))
    // All at once, and only if it is another: each time it is asked for, all its memory is, and the picture there was goes with it.
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) renderer.setDrawingBufferSize(width, height, ratio)
    camera.aspect = width / height
    // Upright screens keep the width of what they see, not its height.
    const tall = camera.aspect < 1
    camera.fov = lens()
    camera.updateProjectionMatrix()
    // On its side, or in another window, the map is another.
    if (charting && framed && framed !== width) frameMap()
    if (ground) {
      const { camera: hands } = ground.rider
      hands.aspect = camera.aspect
      hands.fov = tall ? 74 : 62
      hands.updateProjectionMatrix()
    }
    shared.uHeight.value = canvas.height
  }

  // --- Being there ------------------------------------------------------------------------
  let riding = false, flight = 0, tour = ENTRY, lookYaw = 0, lookPitch = 0, lookedAt = -10
  const controls: Controls = { throttle: 0, steer: 0, boost: false }
  const ride: Ride = { x: 0, z: 0, yaw: 0, speed: 0, steer: 0, stuck: 0 }
  const goTo = ({ x, z, look }: Place): void => {
    const free = nearestFree(terrain, x, z)
    Object.assign(ride, free, { yaw: Math.atan2(look[0] - free.x, look[1] - free.z), speed: 0, stuck: 0 })
  }
  goTo(PLACES[0]!)
  /** What it was still going at when it set off back up. */
  const carried = new THREE.Vector3()
  const fromPosition = new THREE.Vector3(), fromTurn = new THREE.Quaternion()
  const toTurn = new THREE.Quaternion(), pose = new THREE.Euler(0, 0, 0, 'YXZ'), riderAt = new THREE.Vector3()
  const inverse = materials.sky.uniforms.uInverse!.value as THREE.Matrix4
  const lamp: [number, number, number] = [0, 0, 0]

  const fly = (seconds: number): void => {
    // The whole city from beyond the river, round the tower and back, never quite the same height.
    const a = 2.16 + Math.sin(seconds * 0.021) * 0.55, r = 410 + Math.sin(seconds * 0.033) * 50
    camera.position.set(Math.cos(a) * r, 128 + Math.sin(seconds * 0.027 + 1) * 24, Math.sin(a) * r)
    camera.lookAt(0, lookingAt(), 0)
  }
  const lookingAt = (): number => (camera.aspect > 1.1 ? 40 : 28)

  /**
   * The city as a map: whether it is asked for; how much of one the picture is, from 0 to 1; how many metres higher its middle is looked at, for
   * the Christ to be in it; how wide the window was, 0 until there has been a map; and how near one comes, going down by hand, for it to be over.
   */
  let charting = false, charted = 0, raised = 0, framed = 0, ends = 0
  let overview: typeof import('./venues/overview') | null = null
  const chart = (): number => charted * charted * (3 - 2 * charted)
  /** Degrees up and down. A phone opens its eye for the map, or it would have to go so far back that the city would be lost in the air. */
  const lens = (tall = camera.aspect < 1): number => (riding ? (tall ? ACTION_LENS : 62) : tall ? THREE.MathUtils.lerp(62, ACTION_LENS, chart()) : 46)

  // The flight is on its own until somebody takes hold of the city; from then on it is theirs.
  const orbit = new Orbit()
  let held = false, landing = 1, climb = TAKE_OFF, touched = 0
  const hold = (): Orbit => {
    touched = performance.now()
    if (!held) {
      const { x, y, z } = camera.position
      orbit.take({ x, y, z, atX: 0, atY: lookingAt(), atZ: 0 })
      held = true
    }
    return orbit
  }
  const sight = new THREE.Vector3()
  /** The windows worth going up to come with those who live in them. */
  let closeups: Closeups | null = null
  afterwards.then(({ createCloseups, overview: code }) => { closeups = createCloseups(camera, data.wallList, options.still); overview = code }, () => {})
  /** From a window back to where the city was being looked at from. */
  const back = (): boolean => {
    if (!closeups?.on) return false
    closeups.drop()
    rise()
    options.onNear?.(false)
    return true
  }
  /** The same, for whoever goes on to somewhere else; and the map is over, wherever one is. */
  const forget = (): void => {
    if (closeups?.on) { closeups.drop(); options.onNear?.(false) }
    unmap()
  }
  const unmap = (): void => { if (charting) { charting = false; options.onMap?.(false) } }
  let pointed: PlaceId | null = null, hovered = 0
  /** What there is a finger on, and since when. */
  let pressing: PlaceId | null = null, pressedAt = 0
  /** All of the city is there, and nobody has a hand or a pointer over it: a short stop is nobody's. */
  const idle = (): boolean => complete && landing >= 1 && visits.id === null && performance.now() - opened > SETTLED && performance.now() - Math.max(touched, hovered) > IDLE
  /** How much it is looking up, in radians: there is something to be seen up there. */
  let gazing = 0
  const gaze = (elapsed: number): void => {
    const asked = charting || closeups?.on || landing < 1 ? 0 : extras.reduce((most, one) => Math.max(most, one.gaze ?? 0), 0)
    gazing += (asked - gazing) * (1 - Math.exp(-elapsed * GAZES))
    if (gazing < 1e-5) gazing = 0
    else if (!closeups?.on) camera.rotateX(gazing)
  }
  const watch = (): ReturnType<ExtraHost['watch']> => {
    if (charting) return 'map'
    if (charted > 0 || closeups?.on || riding || pointed || landing < 1 || visits.onTheWay) return 'busy'
    return visits.id === null && (!touched || performance.now() - touched > LEFT_ALONE) ? 'flight' : 'hand'
  }
  const air = {
    turn: (right: number, down: number): void => { if (closeups?.on) closeups.lean(right, down); else hold().turn(right, down) },
    zoom: (times: number): void => {
      if (closeups?.on) { if (!closeups.zoom(times)) back(); return }
      hold().zoom(times)
      // Going down into the city is a way out of the map as good as any.
      if (charting && orbit.reach < ends) unmap()
    },
    pan: (right: number, down: number): void => { if (!closeups?.on) hold().pan(right, down) },
    /** The building that opens, if there is one under that point of the picture (-1 to 1 both ways). Its searchlights answer. */
    over(right: number, up: number): PlaceId | null {
      hovered = performance.now()
      if (closeups?.on) return (pointed = null)
      return (pointed = beacons.under(right, up, canvas.clientHeight, camera.aspect) ?? venueUnder(camera.position, sight.set(right, up, 0.5).unproject(camera).sub(camera.position))
        ?? extras.find(({ door }) => door?.under(right, up, camera, canvas.clientHeight, small))?.door!.id ?? null)
    },
    /** A finger has come down there: if what is under it opens, it is begun already. Only begun, because it may be the start of a drag. */
    press(right: number, up: number): void {
      const id = air.over(right, up), items = id && (isDoor(id) ? NOTHING : offered[id])
      if (!id || !items) return
      pressing = id
      pressedAt = performance.now()
      visits.expect(id, items as ItemsOf<PlaceId>, lends)
    },
    /** Whether a press there goes up to a window. */
    worth: (right: number, up: number): boolean => !charting && !!closeups?.under(right, up, canvas.clientHeight, small),
    /** Leaves the window one is at, or the map. False if there is neither. */
    back(): boolean {
      if (back()) return true
      if (!charting) return false
      air.map(false)
      return true
    },
    /** Up until everywhere one can go into is in the picture, each under its name, from wherever one is; and back down to the picture the city opens on. */
    map(on: boolean): void {
      if (on === charting) return
      touched = performance.now()
      if (on) forget()
      charting = on
      options.onMap?.(on)
      // Out of the building first: from its gate one goes on up, or not (`onOut`).
      if (visits.id) { if (on) visits.leave() } else if (on) ascend(); else home()
    },
    away(): void { pointed = pressing = null },
    /** Named somewhere else, as in the header: its searchlights answer the same. */
    point(id: PlaceId | null): void { pointed = id },
    /** Goes to the ground under a point of the picture, and somewhat closer to it. */
    visit(right: number, up: number): void {
      // On the map a finger that misses a name goes nowhere.
      if (charting) return
      // Up at a window, a press is the way out; on the way there, the second half of a double one.
      if (closeups?.on) { if (!closeups.moving) back(); return }
      const window = closeups?.under(right, up, canvas.clientHeight, small)
      if (window) { hold(); closeups!.go(window); options.onNear?.(true); return }
      sight.set(right, up, 0.5).unproject(camera).sub(camera.position)
      if (sight.y > -0.02 * sight.length()) return
      const share = camera.position.y / -sight.y
      hold().centre(camera.position.x + sight.x * share, camera.position.z + sight.z * share)
      orbit.zoom(0.7)
    },
  }
  /** Where the orbit has the eye. */
  const aim = (): Pose => orbit.pose(lookingAt() + raised * chart())
  const hover = (elapsed: number): void => {
    if (charting) orbit.rest()
    orbit.step(elapsed, options.still)
    const { x, y, z, atX, atY, atZ } = aim()
    camera.position.set(x, y, z)
    camera.lookAt(atX, atY, atZ)
    if (landing >= 1) return
    // Back up from the street, to the air over it.
    landing = Math.min(1, landing + elapsed / (options.still ? 0.01 : climb))
    const t = landing * landing * (3 - 2 * landing)
    // A long way back goes over the roofs, not through them.
    sight.copy(fromPosition).addScaledVector(carried, coast(1, landing * climb))
    camera.position.lerpVectors(sight, riderAt.copy(camera.position), t).y += Math.sin(Math.PI * t) * Math.max(0, climb - TAKE_OFF) * 45
    camera.quaternion.slerpQuaternions(fromTurn, toTurn.copy(camera.quaternion), t)
  }

  // --- The three buildings that open ----------------------------------------------------
  let waited = 0
  /** A computer with little to spare has no room for one more building than those it always has. */
  const lends = phone || !small
  const visits = createVisits({ scene, camera, renderer, materials, shared, data, still: options.still, small, warm: arrivals.sendAll }, {
    // With a hand on the city they go on all the same, only slower: whoever turned it and then went in was kept waiting at the doors.
    // The theatre is thirty short stops: one by one, with nobody there. The belfry has some as long as ten of those, and they are for whoever is about to go up.
    // A finger on the glass is not a hand at rest: it is there to do something, and it would feel it.
    // Over the map the hand goes from name to name to read them: a piece to each picture is all it may cost, and the rest waits for the flight.
    spare: (id) => !charting && ((landing >= 1 && leaning === id && leant > LEANS && (!phone || performance.now() - Math.max(touched, hovered) > IDLE)) || (id === 'services' && idle())),
    pressed: (id) => (phone ? pressing === id && performance.now() - pressedAt < HOLDS : charting && landing >= 1 && leaning === id && leant > LEANS && byPieces(id)) || (charting && id === 'services' && idle()),
    aloft: phone,
    quiet: () => landing >= 1 && (performance.now() - touched > LET_GO || (waited = (waited + 1) % SLOWER) === 0),
    onVisit: (state) => {
      options.onVisit?.(state)
    },
    onChoose: (id, index) => options.onChoose?.(id, index),
    onOut(x, z, pace) {
      // An upright screen shows little to the sides: back to the opening picture, the one with the three names in it.
      if (camera.aspect < 1) home(pace)
      else {
        // Up into the air over the building, looking the way it was being looked at.
        const way = Math.atan2(camera.position.z - z, camera.position.x - x)
        orbit.take({ x: x + Math.cos(way) * 250, y: 165, z: z + Math.sin(way) * 250, atX: x, atY: 0, atZ: z })
        rise(pace)
      }
      if (charting) ascend(pace)
      resize()
    },
  })
  /** From where the eye is to where the orbit has it. */
  const rise = (pace?: THREE.Vector3): void => {
    if (pace) carried.copy(pace); else carried.set(0, 0, 0)
    held = true
    landing = 0
    const { x, y, z } = aim()
    climb = Math.max(TAKE_OFF, Math.min(3.8, 1.4 + camera.position.distanceTo(riderAt.set(x, y, z)) / 500))
    fromPosition.copy(camera.position)
    // It goes on looking up as much as it was on top of that.
    fromTurn.copy(camera.quaternion).multiply(toTurn.setFromAxisAngle(sight.set(1, 0, 0), -gazing))
  }
  /** To the opening picture, from where one is and from where one was looking. */
  const home = (pace?: THREE.Vector3): void => {
    const { position, quaternion } = camera, from = position.clone(), turned = quaternion.clone()
    fly(ENTRY)
    orbit.take({ x: position.x, y: position.y, z: position.z, atX: 0, atY: lookingAt(), atZ: 0 })
    position.copy(from)
    quaternion.copy(turned)
    rise(pace)
  }
  /** Has the orbit hold the city as the map does, in this window. */
  const frameMap = (): void => {
    const { clientWidth: width, clientHeight: height } = canvas, pose = overview!.overlook(options.festive, width, height, width < height ? ACTION_LENS : 46)
    framed = width
    raised = pose.atY - lookingAt()
    ends = overview!.reachOf(pose) * MAP_ENDS
    orbit.take(pose)
  }
  /** Up to the map. Its code comes just after the city: until then one goes on where one was. */
  const ascend = (pace?: THREE.Vector3): void => {
    const go = (): void => {
      if (!charting || visits.id !== null) return
      if (riding) { riding = false; resize() }
      frameMap()
      rise(pace)
    }
    if (overview) go(); else afterwards.then(go).catch(unmap)
  }
  const enter = <K extends VenueId>(id: K, items: Items[K]): void => {
    pointed = null
    forget()
    if (riding) { riding = false; resize() }
    // Its square has its lamps, its terraces and its benches. Not on a telephone: it goes by in half a second, and they would stop the flight there.
    if (id === 'services' && !phone) void dress().catch(() => {})
    visits.open(id, items)
  }

  const doorOf = (id: PlaceId | null): Door | undefined => extras.find(({ door }) => door?.id === id && id)?.door
  /** Into one of `DOORS`, by the side one is looking at it from. */
  const climbTo = (id: Door['id']): void => { const door = doorOf(id); if (door) { pointed = null; forget(); visits.climb(id, door.gate(camera.position)) } }

  let before = 0, begins = CLOSE
  /** What only exists round the eye: balconies, lamps, trees, benches. */
  const near = (): void => {
    street.update(camera.position, camera)
    if (street.wanted || stone.wanted) approach()
    for (const [done, so] of asked) if (so()) { asked.delete(done); done() }
    furniture?.update(camera.position)
    trimTo(Math.min(1, canvas.height / 1300) * (small ? 0.5 : 1) * (1 - 0.3 * spared), camera.position, each)
    afar?.choose(camera.position)
    if (sierra) sierra.visible = facesSierra(camera)
    // Further off, a telephone's screen does not tell a lane from the next.
    if (phone || spared) for (const cell of roads?.children ?? []) {
      const { center, radius } = (cell as THREE.Mesh).geometry.boundingSphere!
      cell.visible = camera.position.distanceTo(center) - radius < LANES
    }
  }
  /** What there is to see in the buildings, as far as the page has said so. */
  const offered: Partial<Items> = {}
  let leaning: PlaceId | null = null, leant = 0
  /** The building one has come up to, if any. */
  const beside = (): VenueId | null => {
    let found: VenueId | null = null, nearest = BESIDE
    for (const [id, { look: at }] of Object.entries(GATES) as [VenueId, Gate][]) {
      const far = camera.position.distanceTo(sight.set(...at))
      if (far < nearest) { nearest = far; found = id }
    }
    return found
  }
  /**
   * Whoever rests the hand on a place, or comes up to it, is likely to go in: it is got ready from then on, and no other is. Got ready
   * for nobody, the theatre and the belfry took fifty shaders and twenty seconds of everybody's first look at the city.
   */
  const lean = (to: PlaceId | null, elapsed: number): void => {
    if (to !== leaning) { leaning = to; leant = 0 }
    const before = leant
    leant += elapsed
    if (!to || before > LEANS || leant <= LEANS) return
    // From the map there is no tree and no wall any nearer, and their shaders are the longest of all.
    if (!charting) approach()
    const items = isDoor(to) ? NOTHING : offered[to]
    if (items) visits.expect(to, items as ItemsOf<PlaceId>, lends)
  }
  const step = (seconds: number, elapsed: number): void => {
    shared.uTime.value = seconds
    let under: PlaceId | null = null
    const mapped = Number(charting && framed > 0 && visits.id === null)
    if (charted !== mapped) {
      charted = options.still ? mapped : Math.max(0, Math.min(1, charted + (mapped ? elapsed : -elapsed) / UNFOLDS))
      // Before whoever has the camera by now: they find it, as always, with the lens of the air.
      if (camera.aspect < 1) { camera.fov = lens(); camera.updateProjectionMatrix() }
    }
    // Whoever carries a light of their own lights it again in each picture.
    shared.uBeam.value.w = 0
    if (visits.step(elapsed, seconds)) {
      // The camera is theirs.
      gazing = 0
    } else if (riding && ground) {
      const { rider } = ground
      advance(ride, controls, terrain, elapsed)
      if (ride.stuck > 2.5) { Object.assign(ride, nearestFree(terrain, ride.x, ride.z), { stuck: 0 }) }
      // Whoever looks aside and rides on ends up looking ahead again.
      if (seconds - lookedAt > 1.6 && Math.abs(ride.speed) > 1) {
        const ease = Math.min(1, elapsed * 1.8)
        lookYaw -= lookYaw * ease
        lookPitch -= lookPitch * ease
      }
      const sway = options.still ? 0 : 1
      const lean = ride.steer * Math.min(1, Math.abs(ride.speed) / 6) * 0.05 * sway
      const bump = Math.sin(seconds * 21) * Math.min(1, Math.abs(ride.speed) / 7) * 0.004 * sway
      riderAt.set(ride.x, EYE + bump - (terrain.kind(ride.x, ride.z) === 3 ? 0.13 : 0), ride.z)
      pose.set(-0.055 + lookPitch, ride.yaw + Math.PI + lookYaw, lean)
      toTurn.setFromEuler(pose)
      flight = Math.min(1, flight + elapsed / (options.still ? 0.01 : TAKE_OFF))
      const t = flight * flight * (3 - 2 * flight)
      camera.position.lerpVectors(fromPosition, riderAt, t)
      camera.quaternion.slerpQuaternions(fromTurn, toTurn, t)
      sampleLamp(ride.x, ride.z)
      rider.update(elapsed, seconds, ride.speed, ride.steer, lamp, sway)
      rider.camera.rotation.set(lookPitch - 0.055, lookYaw, 0)
      const fx = Math.sin(ride.yaw), fz = Math.cos(ride.yaw)
      shared.uBeam.value.set(ride.x + fx * 0.4, 0.95, ride.z + fz * 0.4, 1.5 * t)
      shared.uBeamTo.value.set(fx, -0.12, fz).normalize()
      options.onRide?.(ride)
    } else {
      under = pointed
      if (closeups?.on) { closeups.step(elapsed); if (closeups.moving) touched = performance.now() } else if (held) hover(elapsed)
      else {
        if (!options.still) tour += elapsed
        fly(tour)
      }
      gaze(elapsed)
    }
    if (!visits.id && !riding && landing >= 1) lean(under ?? beside(), elapsed)
    for (const { door } of extras) door?.point(under === door.id)
    beacons.update(elapsed, !riding && visits.id === null && !closeups?.on, under, camera, chart(), charted === 1 && landing > NAMED)
    // Only when it is another: aboard of something, it is for whoever drives it to say.
    const from = riding || visits.id !== null || closeups?.on ? CLOSE : ALOFT
    if (from !== begins) { begins = camera.near = from; camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
    if (visits.indoors) return
    inverse.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert()
    near()
    life?.update(camera.position, riding && flight > 0.6 ? riderAt : null, elapsed, camera)
    for (const extra of extras) extra.update?.(seconds, elapsed, camera.position)
  }
  const sampleLamp = (x: number, z: number): void => {
    const i = Math.floor(((x - MAP_MIN.x) / MAP_SIZE) * lightAcross), j = Math.floor(((z - MAP_MIN.z) / MAP_SIZE) * lightAcross)
    for (let c = 0; c < 3; c += 1) {
      const value = ((data.light[(j * lightAcross + i) * 4 + c] ?? 0) / 255) ** 2 * 1.6
      lamp[c]! += (value - lamp[c]!) * 0.12
    }
  }
  const draw = (): void => {
    renderer.info.reset()
    // It chooses once and for all what it reflects: when everything is there.
    if (!visits.indoors && complete) river.reflect(renderer, scene, camera, visits.id === 'boat' || (!small && !spared), visits.id === 'boat')
    renderer.clear()
    renderer.render(visits.indoors ?? scene, camera)
    visits.drawn()
    if (riding && ground && flight > 0.72) {
      const { rider } = ground
      renderer.clearDepth()
      rider.scene.position.y = -(1 - Math.min(1, (flight - 0.72) / 0.28)) * 0.5
      renderer.render(rider.scene, rider.camera)
    }
  }

  // --- The clock ------------------------------------------------------------------------------
  let frame = 0, running = false, opened = Infinity
  /** Since when there is a picture of another size to be asked for, with the card busy writing. */
  let fitting = 0, aside = false
  /** Nobody has anything else written until it is done: what is on its way is all it waits for. */
  const standAside = (): void => {
    if (aside) return
    aside = true
    void Press.for(renderer).send(async () => { do await picture(); while (fitting && running) }).finally(() => { aside = false })
  }
  const tick = (time: number): void => {
    frame = requestAnimationFrame(tick)
    const seconds = time / 1000, gap = seconds - before
    before = seconds
    if (unfit || (due && unseen.may(due, seconds))) {
      if (due && toSpare() !== spared) spare()
      unfit = false
      due = 0
      resize()
    }
    const elapsed = Math.min(0.05, Math.max(0.001, gap))
    step(seconds, elapsed)
    if (phone) unseen.look(camera, elapsed, visits.onTheWay || !!visits.indoors)
    arrivals.warm()
    const there = visits.indoors ? room : visits.id && isDoor(visits.id) && DOORS[visits.id].aboard && !visits.coming ? cabin(visits.id) : quality
    // On a telephone not while something is being written: a picture of another size takes its place at the end of that line, and the room stood still for it.
    const waits = now !== there && phone && Press.for(renderer).busy && seconds - (fitting ||= seconds) < FITS
    if (waits) standAside()
    else fitting = 0
    if (now !== there && !waits) {
      // The pictures of the change say nothing of either place.
      now = there
      now.frame(Infinity)
      resize()
    }
    draw()
    // While things are still coming, a late picture says nothing of what this computer can do.
    if (complete && !due && !waits && !visits.coming && !arrivals.sending && now.frame(gap * 1000)) due = seconds
    if (toSpare() !== spared) { if (phone) due ||= seconds; else spare() }
  }
  resize()
  fly(ENTRY)
  // Every shader ready before the curtain goes up; and while the card writes them, the page gets on with what comes after,
  // if its code is here: the curtain does not wait for that.
  let written = false
  const writing = renderer.compileAsync(scene, camera).then(() => { written = true })
  // Last: they are written one after another, and the curtain waits for all the others but not for these.
  planted.far.ask(renderer)
  const vanguard = createVanguard(renderer, camera, scene)
  while (!written) {
    const programs = (renderer.info.programs ?? []) as unknown as { isReady(): boolean }[]
    options.onProgress(0.7 + 0.29 * (programs.filter((one) => one.isReady()).length / Math.max(1, programs.length)))
    await (arrived && lit && await arrivals.ahead() ? breathe() : new Promise((done) => setTimeout(done, 25)))
  }
  await writing
  await lighting
  // Nothing is left to wait for: the curtain may begin to go up while the card gets the last of it.
  options.onProgress(1)
  await breathe()
  // Those that the trees are photographed with are in no scene, and nobody else waits for them: drawn before they come, they stopped the last of the lights.
  // But not for ever: a card that never answers would keep the city behind its curtain.
  for (const since = performance.now(); !planted.far.written(renderer) && performance.now() - since < PATIENCE;) await new Promise((done) => setTimeout(done, 25))
  await byTurns(planted.far.developing(renderer), breathe)
  while (vanguard()) await breathe()

  /**
   * The first picture sends the whole city to the graphics card, and the ones after it say what this computer can do:
   * behind the curtain, so that nobody sees it find out.
   */
  const settling = function* (): Turns<void> {
    const gl = renderer.getContext(), pixel = new Uint8Array(4)
    const picture = (): number => {
      const start = performance.now()
      draw()
      // Reading it back waits until it is finished.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return performance.now() - start
    }
    step(performance.now() / 1000, 0.001)
    // The river chooses here what it reflects, going by what may be left out: before that is touched.
    picture()
    yield
    // What is behind the visitor goes too, or the first turn of the head would stop to wait for it. On a corner of the picture: it is only sent.
    const culled: THREE.Object3D[] = []
    scene.traverse((object) => { if (object.frustumCulled) { object.frustumCulled = false; culled.push(object) } })
    renderer.setScissor(0, 0, 8, 8)
    renderer.setScissorTest(true)
    picture()
    renderer.setScissorTest(false)
    for (const object of culled) object.frustumCulled = true
    yield
    picture()
    yield
    let least = Infinity
    for (let i = 0; i < 3; i += 1) { least = Math.min(least, picture()); yield }
    // And drawn again: the curtain is already going up, and it would do so on an empty picture.
    if (quality.measured(least * RELIEVED)) { resize(); draw() }
  }
  // A picture at a time: the last lights are drawn by somebody else, with the same card.
  const first = settling()
  await byTurns(first, breathe)
  /** Whatever is left of it, for whoever is about to show the city. */
  const settle = (): void => { while (!first.next().done); }

  return {
    renderer, scene, camera, data, paths, terrain, ride, controls, shared, visits,
    /** Brings what is still missing. It is done by itself once the clock runs; whoever draws by hand waits for it. */
    finish,
    get life() { return life },
    get rider(): Ground['rider'] | null { return ground?.rider ?? null },
    prepare,
    nameAt: createNamer(paths),
    /** The window has changed. */
    resize(): void { if (running) unfit = true; else resize() },
    step, near, draw, settle, air, enter, climbTo,
    /** What there is in a building, for whoever comes up to it to find it ready; and once all of the city is there it is made ready for whoever may come, and the belfry with it. */
    expect: async <K extends VenueId>(id: K, items: ItemsOf<K>): Promise<void> => {
      offered[id] = items as Items[K]
      await gather()
      visits.expect(id, items)
      visits.expect('belfry', NOTHING)
    },
    /** Pixels drawn, for whoever measures. */
    get pixels(): number { return now.pixels },
    run(on: boolean): void {
      if (on === running) return
      running = on
      if (on) opened = Math.min(opened, performance.now())
      if (on) { before = performance.now() / 1000; frame = requestAnimationFrame(tick); void finish() } else cancelAnimationFrame(frame)
    },
    /** Getting on needs `prepare` to have finished. */
    setRiding(on: boolean): void {
      if (on === riding || (on && !ground)) return
      riding = on
      if (!on) {
        // Whoever gets off goes up over where they were, looking the same way.
        const behind = Math.atan2(-Math.cos(ride.yaw), -Math.sin(ride.yaw))
        orbit.take({ x: ride.x + Math.cos(behind) * 230, y: 150, z: ride.z + Math.sin(behind) * 230, atX: ride.x, atY: 0, atZ: ride.z })
        rise()
      }
      flight = 0
      fromPosition.copy(camera.position)
      fromTurn.copy(camera.quaternion)
      Object.assign(controls, { throttle: 0, steer: 0, boost: false })
      ride.speed = 0
      lookYaw = lookPitch = 0
      resize()
    },
    goTo,
    look(dx: number, dy: number): void {
      lookYaw = Math.max(-2.6, Math.min(2.6, lookYaw - dx))
      lookPitch = Math.max(-1.25, Math.min(1.1, lookPitch - dy))
      lookedAt = shared.uTime.value
    },
    dispose(): void {
      over = true
      cancelAnimationFrame(frame)
      masons.terminate()
      visits.dispose()
      for (const root of ground ? [scene, ground.rider.scene] : [scene]) {
        root.traverse((object) => {
          const { geometry, material } = object as THREE.Mesh
          geometry?.dispose()
          for (const one of Array.isArray(material) ? material : material ? [material] : []) {
            for (const { value } of Object.values((one as THREE.ShaderMaterial).uniforms ?? {})) if (value instanceof THREE.Texture) value.dispose()
            one.dispose()
          }
        })
      }
      for (const texture of [light, photo, surfaces, shared.uSigns.value, shared.uFacade.value, shared.uNoise.value, shared.uLeaves.value]) texture?.dispose()
      // Before the card goes: what it draws on is as large as the window, and nobody can make it smaller afterwards.
      renderer.setSize(1, 1, false)
      renderer.dispose()
      // Not when the browser gets round to it: it is half a gigabyte.
      renderer.forceContextLoss()
    },
  }
}
export type City = Awaited<ReturnType<typeof createCity>>
