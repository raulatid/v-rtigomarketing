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
      if (!object) return
      const culled: THREE.Object3D[] = [], { visible } = object
      object.visible = true
      object.traverse((one) => { if (one.frustumCulled) { one.frustumCulled = false; culled.push(one) } })
      renderer.setScissor(0, 0, 8, 8)
      renderer.setScissorTest(true)
      renderer.render(object, camera)
      renderer.setScissorTest(false)
      for (const one of culled) one.frustumCulled = true
      object.visible = visible
    },
  }
}
