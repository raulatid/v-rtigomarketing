/**
 * Shaders written without stopping the picture. Asked for all at once, the thirty of a building keep the card busy for the
 * best part of a second, and nothing else is drawn meanwhile: they are asked for a couple at a time, and the city goes on
 * moving in between.
 */
import * as THREE from 'three'

/** How many may be on their way at once, if nobody says otherwise. */
const TOGETHER = 2
/** With this many at once, somebody is waiting for them. */
const HURRIED = 4
/** Pictures waited for one of them; from there on it is written when it is drawn, as it would be without all this. */
const PATIENCE = 240
/** And milliseconds the others stand aside for it. */
const LOST = 4000
/** Pictures one stands aside for whoever is sending. */
const STANDS = 90

type Programs = { currentProgram?: { isReady(): boolean } }
export const programsOf = (renderer: THREE.WebGLRenderer, { material }: THREE.Mesh) => [material].flat().map((one) => (renderer.properties.get(one) as Programs).currentProgram)

/**
 * The card has one line for everything: the shaders to be written, and what is drawn for the first time, which takes its place at the
 * end of it. With a couple of long ones being written, the first picture of anything new stood still for a quarter of a second, and
 * the city with it. So they take turns: nothing new is drawn while something is being written, and the other way round.
 */
export class Press {
  private static readonly of = new WeakMap<object, Press>()
  static for(renderer: object): Press { return this.of.get(renderer) ?? this.of.set(renderer, new Press()).get(renderer)! }
  /** How many are sending what they have to the card. */
  private senders = 0
  private readonly writing = new Map<{ isReady(): boolean }, number>()

  get sending(): boolean { return this.senders > 0 }
  /** Asked for, and on its way. */
  asked(programs: Iterable<{ isReady(): boolean } | undefined>): void { for (const one of programs) if (one) this.writing.set(one, performance.now()) }
  /** Whether something is being written. One that never comes is not waited for. */
  get busy(): boolean {
    for (const [one, since] of this.writing) if (one.isReady() || performance.now() - since > LOST) this.writing.delete(one)
    return this.writing.size > 0
  }
  /** Nobody asks for anything new until this is over. */
  async send(work: () => Promise<void>): Promise<void> {
    this.senders += 1
    try { await work() } finally { this.senders -= 1 }
  }
  /** Until nothing is being written. */
  async clear(rest: () => Promise<unknown>): Promise<void> { while (this.busy) await rest() }
}

/** One of each: two pieces of the same material may need two shaders, if one is a crowd or has colours of its own. */
export function kinds(object: THREE.Object3D): THREE.Mesh[] {
  const found = new Map<string, THREE.Mesh>()
  object.traverse((one) => {
    const mesh = one as THREE.InstancedMesh
    if (!mesh.material) return
    const key = [...[mesh.material].flat().map(({ uuid }) => uuid), !!mesh.isInstancedMesh, !!mesh.instanceColor, ...Object.keys(mesh.geometry?.attributes ?? {}).sort()].join()
    if (!found.has(key)) found.set(key, mesh)
  })
  return [...found.values()]
}

/** Until the next picture. */
export const nextPicture = (): Promise<void> => new Promise((done) => { requestAnimationFrame(() => done()) })
/**
 * The same wait, for as long as there is something to wait for. After that it never comes: whatever was being prepared stays
 * where it was and goes with the rest, instead of asking for one picture after another for a city that is gone.
 */
export const whileUp = (wait: () => Promise<void>, over: () => boolean) => (): Promise<void> => wait().then(() => (over() ? new Promise<void>(() => {}) : undefined))

export interface Writer { renderer: THREE.WebGLRenderer; camera: THREE.Camera; /** Until the next picture. */ rest(): Promise<unknown>; /** How many at once: more when somebody is waiting for them. */ together?(): number }

/** `what`: a piece, or one of each of its `kinds`. `scene`: where it will be drawn. `target`: on what, if it is not the screen. */
export async function writeShaders({ renderer, camera, rest, together = () => TOGETHER }: Writer, what: THREE.Object3D | readonly THREE.Mesh[], scene: THREE.Object3D, target: THREE.WebGLRenderTarget | null = null): Promise<void> {
  const press = Press.for(renderer)
  let coming: { programs: ({ isReady(): boolean } | undefined)[]; since: number }[] = [], turn = 0
  const arrived = (): void => { coming = coming.filter(({ programs, since }) => turn - since < PATIENCE && !programs.every((one) => !one || one.isReady())) }
  const wait = async (most: () => number): Promise<void> => { while (coming.length > most()) { await rest(); turn += 1; arrived() } }
  for (const mesh of what instanceof THREE.Object3D ? kinds(what) : what) {
    // With somebody waiting at the door, nobody is waited for; and never for long: whoever is sending may be waiting for a hand to rest.
    for (let stood = 0; press.sending && together() < HURRIED && stood < STANDS; stood += 1) { await rest(); turn += 1; arrived() }
    const { children } = mesh, drawing = renderer.getRenderTarget()
    // On its own: what hangs from it has its turn.
    mesh.children = []
    renderer.setRenderTarget(target)
    try { renderer.compile(mesh, camera, scene as THREE.Scene) } finally { mesh.children = children; renderer.setRenderTarget(drawing) }
    // These, and not whichever the material has later on: what is on the screen already goes back to its own in the next picture.
    const programs = programsOf(renderer, mesh)
    coming.push({ programs, since: turn })
    press.asked(programs)
    arrived()
    await wait(() => together() - 1)
  }
  await wait(() => 0)
}
