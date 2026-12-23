/**
 * Shaders written without stopping the picture. Asked for all at once, the thirty of a building keep the card busy for the
 * best part of a second, and nothing else is drawn meanwhile: they are asked for a couple at a time, and the city goes on
 * moving in between.
 */
import * as THREE from 'three'

/** How many may be on their way at once, if nobody says otherwise. */
const TOGETHER = 2
/** Pictures waited for one of them; from there on it is written when it is drawn, as it would be without all this. */
const PATIENCE = 240

type Programs = { currentProgram?: { isReady(): boolean } }
export const programsOf = (renderer: THREE.WebGLRenderer, { material }: THREE.Mesh) => [material].flat().map((one) => (renderer.properties.get(one) as Programs).currentProgram)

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

export interface Writer { renderer: THREE.WebGLRenderer; camera: THREE.Camera; /** Until the next picture. */ rest(): Promise<unknown>; /** How many at once: more when somebody is waiting for them. */ together?(): number }

/** `what`: a piece, or one of each of its `kinds`. `scene`: where it will be drawn. `target`: on what, if it is not the screen. */
export async function writeShaders({ renderer, camera, rest, together = () => TOGETHER }: Writer, what: THREE.Object3D | readonly THREE.Mesh[], scene: THREE.Object3D, target: THREE.WebGLRenderTarget | null = null): Promise<void> {
  let coming: { mesh: THREE.Mesh; since: number }[] = [], turn = 0
  const arrived = (): void => { coming = coming.filter(({ mesh, since }) => turn - since < PATIENCE && !programsOf(renderer, mesh).every((one) => !one || one.isReady())) }
  const wait = async (most: () => number): Promise<void> => { while (coming.length > most()) { await rest(); turn += 1; arrived() } }
  for (const mesh of what instanceof THREE.Object3D ? kinds(what) : what) {
    const { children } = mesh, drawing = renderer.getRenderTarget()
    // On its own: what hangs from it has its turn.
    mesh.children = []
    renderer.setRenderTarget(target)
    try { renderer.compile(mesh, camera, scene as THREE.Scene) } finally { mesh.children = children; renderer.setRenderTarget(drawing) }
    coming.push({ mesh, since: turn })
    arrived()
    await wait(() => together() - 1)
  }
  await wait(() => 0)
}
