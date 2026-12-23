/**
 * What the city does not need in order to open: it is not in the picture it opens on, or nobody would miss it there. Each
 * piece is built while the page has nothing better to do, its shaders are written aside, and it joins the city between two
 * pictures. Half of the wait was for things that nobody could see yet.
 */
import type * as THREE from 'three'
import type { Extra } from './extra'

interface Stage {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.Camera
  /** Until the next picture, or a moment if nobody is drawing. */
  pause(): Promise<void>
  /** It is in the city: from now on it is told of every picture. */
  joined(extra: Extra): void
}

/** Draws something on a corner that the next picture paints over, wherever it is and whether it is seen or not: only to have it on the card. */
export function send(renderer: THREE.WebGLRenderer, camera: THREE.Camera, object: THREE.Object3D): void {
  const culled: THREE.Object3D[] = [], { visible } = object
  object.visible = true
  object.traverse((one) => { if (one.frustumCulled) { one.frustumCulled = false; culled.push(one) } })
  renderer.setScissor(0, 0, 8, 8)
  renderer.setScissorTest(true)
  renderer.render(object, camera)
  renderer.setScissorTest(false)
  for (const one of culled) one.frustumCulled = true
  object.visible = visible
}

/**
 * What the first picture is made of, sent one by one as their shaders are written. The card finishes each shader the first
 * time it draws with it, and in Safari that is as long again as writing them: all at once it was two seconds with
 * nothing moving.
 */
export function createVanguard(renderer: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene) {
  const left: THREE.Mesh[] = []
  scene.traverse((one) => { if ((one as THREE.Mesh).material) left.push(one as THREE.Mesh) })
  const written = ({ material }: THREE.Mesh): boolean => [material].flat().every((one) =>
    (renderer.properties.get(one) as { currentProgram?: { isReady(): boolean } }).currentProgram?.isReady())
  /** Sends the next one that can go. False if there is none. */
  return (): boolean => {
    const i = left.findIndex(written)
    if (i < 0) return false
    const [mesh] = left.splice(i, 1) as [THREE.Mesh], { children } = mesh
    // Those that hang from it have shaders of their own.
    mesh.children = []
    try { send(renderer, camera, mesh) } finally { mesh.children = children }
    return true
  }
}

export function createArrivals({ renderer, scene, camera, pause, joined }: Stage, builders: readonly (() => Extra | Promise<Extra>)[]) {
  const waiting: Extra[] = [], fresh: THREE.Object3D[] = []
  let next = 0, all: Promise<void> | null = null
  /** Builds the next one. False when there are none left. */
  const ahead = async (): Promise<boolean> => {
    const build = builders[next]
    if (!build) return false
    next += 1
    try { waiting.push(await build()) } catch (error) { console.error('[city] a piece was left out', error) }
    return true
  }
  const bring = async (): Promise<void> => {
    while (waiting.length || await ahead()) {
      const extra = waiting.shift()
      await pause()
      if (!extra) continue
      await renderer.compileAsync(extra.object, camera, scene)
      scene.add(extra.object)
      fresh.push(extra.object)
      joined(extra)
      await pause()
    }
  }
  return {
    ahead,
    all: (): Promise<void> => (all ??= bring()),
    /**
     * Before a picture, on a corner of it that it will paint over: sends the last one that joined to the card, the part behind
     * the visitor too, or the first turn of the head would stop to wait for it.
     */
    warm(): void {
      const object = fresh.shift()
      if (object) send(renderer, camera, object)
    },
  }
}
