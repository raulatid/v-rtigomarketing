/**
 * What the city does not need in order to open: it is not in the picture it opens on, or nobody would miss it there. Each
 * piece is built while the page has nothing better to do, its shaders are written aside, and it joins the city between two
 * pictures. Half of the wait was for things that nobody could see yet.
 */
import type * as THREE from 'three'
import type { Extra } from './extra'
import { Press, programsOf, writeShaders } from './shaders'
import { byTurns, type Turns } from './turns'

interface Stage {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.Camera
  /** Until the next picture, or a moment if nobody is drawing. */
  pause(): Promise<void>
  /** Until the hand lets go of the city, or it has been waited for long enough. */
  calm?(): Promise<void>
  /** It is in the city: from now on it is told of every picture. */
  joined(extra: Extra): void
}

/**
 * Draws something on a corner that the next picture paints over, wherever it is and whether it is seen or not: only to have
 * it on the card. One of whatever there are none of yet: what is only put out near the visitor (a hand rail, the leaves of a
 * tree) would otherwise be met for the first time on the way down to it.
 */
export function send(renderer: THREE.WebGLRenderer, camera: THREE.Camera, object: THREE.Object3D): void {
  const undo: (() => void)[] = []
  object.traverse((one) => {
    const { visible, frustumCulled, onBeforeRender } = one, mesh = one as THREE.InstancedMesh<THREE.InstancedBufferGeometry>, { geometry, count } = mesh
    one.visible = true
    one.frustumCulled = false
    // It may be there to say how many are near.
    one.onBeforeRender = () => {}
    undo.push(() => Object.assign(one, { visible, frustumCulled, onBeforeRender }))
    if (mesh.isInstancedMesh && !count) { mesh.count = 1; undo.push(() => { mesh.count = count }) }
    if (geometry?.isInstancedBufferGeometry && !geometry.instanceCount) { geometry.instanceCount = 1; undo.push(() => { geometry.instanceCount = 0 }) }
  })
  renderer.setScissor(0, 0, 8, 8)
  renderer.setScissorTest(true)
  try { renderer.render(object, camera) } finally {
    renderer.setScissorTest(false)
    for (const one of undo) one()
  }
}

/** On its own: what hangs from it has shaders of its own. */
export function sendAlone(renderer: THREE.WebGLRenderer, camera: THREE.Camera, mesh: THREE.Object3D): void {
  const { children } = mesh
  mesh.children = []
  try { send(renderer, camera, mesh) } finally { mesh.children = children }
}

const drawn = (root: THREE.Object3D): THREE.Mesh[] => {
  const all: THREE.Mesh[] = []
  root.traverse((one) => { if ((one as THREE.Mesh).material) all.push(one as THREE.Mesh) })
  return all
}

/**
 * What the first picture is made of, sent one by one as their shaders are written. The card finishes each shader the first
 * time it draws with it, and in Safari that is as long again as writing them: all at once it was two seconds with
 * nothing moving.
 */
export function createVanguard(renderer: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene) {
  const left = drawn(scene)
  /** Sends the next one that can go. False if there is none. */
  return (): boolean => {
    const i = left.findIndex((mesh) => programsOf(renderer, mesh).every((one) => one?.isReady()))
    if (i < 0) return false
    sendAlone(renderer, camera, left.splice(i, 1)[0]!)
    return true
  }
}

export function createArrivals({ renderer, scene, camera, pause, calm = pause, joined }: Stage, builders: readonly (() => Extra | Turns<Extra> | Promise<Extra | Turns<Extra>>)[]) {
  const press = Press.for(renderer), waiting: Extra[] = [], line: THREE.Mesh[] = [], known = new WeakSet<object>()
  let next = 0, all: Promise<void> | null = null
  /** Builds the next one, a little in each picture if it can be left halfway. False when there are none left. */
  const ahead = async (): Promise<boolean> => {
    const build = builders[next]
    if (!build) return false
    next += 1
    try { waiting.push(await byTurns(await build(), pause)) } catch (error) { console.error('[city] a piece was left out', error) }
    return true
  }
  /** Before a picture, on a corner of it that it will paint over: a few of those in line, and no more than one that the card has to get ready for. */
  const warm = (): void => {
    if (!line.length || press.busy) return
    for (let few = 0; few < 4 && line.length; few += 1) {
      const mesh = line[0]!, fresh = programsOf(renderer, mesh).filter((one) => one && !known.has(one)) as object[]
      if (fresh.length && few) return
      line.shift()
      for (const one of fresh) known.add(one)
      // Only a rehearsal: whatever is wrong with one piece, the picture of the city still comes after it.
      try { sendAlone(renderer, camera, mesh) } catch (error) { console.error('[city] a piece was not sent ahead', error) }
      if (fresh.length) return
    }
  }
  /**
   * Sends every piece of this to the card, a little in each picture, whether it is in the city yet or not. Its shaders are written.
   * `turn`: until some of it may go, and how many pieces of it. Nobody stands aside meanwhile.
   */
  const sendAll = async (object: THREE.Object3D, turn: () => Promise<number> = async () => Infinity): Promise<void> => {
    const all = drawn(object)
    while (all.length) {
      const few = await turn()
      await press.send(async () => {
        line.push(...all.splice(0, few))
        while (line.length) {
          const before = line.length
          await pause()
          // Nobody is drawing.
          if (line.length === before) warm()
        }
      })
    }
  }
  const bring = async (): Promise<void> => {
    let first = true
    while (waiting.length || await ahead()) {
      const extra = waiting.shift()
      // The first are the names of the places: those are missed.
      await (first ? pause() : calm())
      first = false
      if (!extra) continue
      await writeShaders({ renderer, camera, rest: pause }, extra.object, scene)
      await calm()
      await press.send(async () => {
        await sendAll(extra.object)
        scene.add(extra.object)
        joined(extra)
        await pause()
      })
    }
  }
  /** One more after all of those, when it is known that it is wanted. `turn`: until one piece of it may be drawn for the first time. */
  const later = async (build: () => Extra | Turns<Extra>, turn: () => Promise<void>): Promise<void> => {
    const extra = await byTurns(build(), pause)
    await writeShaders({ renderer, camera, rest: pause }, extra.object, scene)
    await sendAll(extra.object, async () => { await turn(); return 1 })
    await calm()
    scene.add(extra.object)
    joined(extra)
  }
  return {
    ahead, later,
    all: (): Promise<void> => (all ??= bring()),
    /** Something is being drawn for the first time: the pictures of meanwhile say nothing of what this device can do. */
    get sending(): boolean { return press.sending },
    warm, sendAll,
  }
}
