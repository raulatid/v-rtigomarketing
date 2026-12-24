/**
 * Some shaders only save the card work: what they draw looks the same with a longer one that the city needs anyway. In Safari
 * shaders are written one after another, and the first visit waits for every one, so the city opens with the longer ones
 * alone, and each piece changes to its own when it is there.
 */
import type * as THREE from 'three'

export class Sparing {
  /** Whether the short ones are on the card. */
  ready = false
  private readonly waiting: { mesh: THREE.Mesh; own: THREE.Material; first: THREE.Material }[] = []

  /** What `mesh` is to be drawn with for now: `first`, until `own` is there. */
  begin(mesh: THREE.Mesh, own: THREE.Material, first: THREE.Material): void {
    if (own === first) return
    if (this.ready) { mesh.material = own; return }
    mesh.material = first
    this.waiting.push({ mesh, own, first })
  }
  /** One piece of each, to have their shaders written with. */
  get kinds(): { geometry: THREE.BufferGeometry; own: THREE.Material }[] {
    const seen = new Map(this.waiting.map(({ mesh: { geometry }, own }) => [own, { geometry, own }]))
    return [...seen.values()]
  }
  /** They are written. Whatever is drawn with something else by now, because somebody is visiting it, is left as it is. */
  end(): void {
    this.ready = true
    for (const { mesh, own, first } of this.waiting) if (mesh.material === first) mesh.material = own
    this.waiting.length = 0
  }
}
