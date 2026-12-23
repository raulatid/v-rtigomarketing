/**
 * Who rides the tram. The same people as on the pavements, dressed and posed,
 * portrayed once on a sheet that `saloon` in `tramShader.ts` stands behind the
 * glass: a tram full of them then costs what the panes cost.
 */
import * as THREE from 'three'
import type { Materials } from './materials'
import type { Arms, Kind } from './people'
import { seeded } from './shape'

/** Figures on the sheet, the first ones on their feet and the rest sitting, looking to +x; the shader says the same. */
const FIGURES = 12, STANDING = 7
/** Dots of each figure's cell, and to the metre. */
const WIDE = 128, TALL = 256, DOTS = 116
const CAST: readonly (readonly [Kind, Arms, number, number])[] = [
  // kind, what their arms do, which way they look, and how high the right hand goes to a bar
  ['man', 'pockets', 0.5, 0], ['longCoat', 'swing', 1.25, 2.35], ['puffer', 'swing', 3.5, 2.5], ['jacket', 'phone', -0.35, 0], ['elder', 'pockets', -1.2, 0], ['man', 'swing', 2.2, 2.4], ['longCoat', 'phone', -2.0, 0],
  ['jacket', 'pockets', 1.57, 0], ['man', 'phone', 1.45, 0], ['puffer', 'pockets', 1.7, 0], ['longCoat', 'phone', 1.5, 0], ['elder', 'pockets', 1.6, 0],
]

export class Riders {
  /** Empty until they have been portrayed. */
  readonly sheet: THREE.IUniform<THREE.Texture>
  private target: THREE.WebGLRenderTarget | null = null
  private asked = false
  constructor(private readonly materials: Materials) {
    const nobody = new THREE.DataTexture(new Uint8Array(4), 1, 1)
    nobody.needsUpdate = true
    this.sheet = { value: nobody }
  }

  /** Called while a tram is being drawn from near; the work is done between that frame and the next ones. */
  portray(renderer: THREE.WebGLRenderer): void {
    if (this.asked) return
    this.asked = true
    void this.paint(renderer).catch(() => { this.asked = false })
  }

  private async paint(renderer: THREE.WebGLRenderer): Promise<void> {
    const [{ dress, POSE, stand, Troupe }, { PEOPLE_FRAGMENT, PEOPLE_VERTEX, WEARS }] = await Promise.all([import('./people'), import('./peopleShader')])
    const random = seeded(41), pose = new Float32Array(POSE)
    // An even light, that of the saloon's ceiling, instead of the street's.
    const even = new THREE.DataTexture(new Uint8Array([206, 210, 204, 255]), 1, 1)
    even.needsUpdate = true
    const material = new THREE.ShaderMaterial({
      uniforms: { ...this.materials.prop.uniforms, uLight: { value: even }, uFogDensity: { value: 0 }, uSnow: { value: 0 }, uBeam: { value: new THREE.Vector4() } },
      vertexShader: PEOPLE_VERTEX, fragmentShader: PEOPLE_FRAGMENT, side: THREE.DoubleSide,
    })
    const looks = CAST.map(([kind, arms]) => {
      const look = dress(kind, random)
      if (arms === 'phone') look.wears += 2 ** WEARS.phone
      return look
    })
    const troupe = new Troupe(looks, material), scene = new THREE.Scene(), cell = WIDE / DOTS
    troupe.start()
    for (const [i, [, arms, yaw, grip]] of CAST.entries()) {
      const look = looks[i]!
      stand(pose, look, arms, 3 + i * 5, i % 3 ? 0.2 : -0.15, 0.05)
      if (grip) { pose[12] = grip; pose[13] = 0.08; pose[14] = 0.3; pose[15] = 0.1 }
      if (i >= STANDING) {
        // Thighs level, shins down, and the hips at the height of a seat.
        for (const leg of [0, 2]) { pose[leg] = 1.42 + leg * 0.04; pose[leg + 1] = 1.4 - leg * 0.05 }
        pose[4] = pose[5] = 0
        pose[6] = 0.03
        pose[18] = 0
        pose[20] = 0.44
      }
      troupe.add(look, pose, (i + 0.5) * cell, 0, 0, yaw, 1)
    }
    troupe.finish()
    scene.add(troupe.group)
    const camera = new THREE.OrthographicCamera(0, cell * FIGURES, TALL / DOTS - 0.02, -0.02, 1, 30)
    camera.position.set(0, 0, 14)
    camera.updateMatrixWorld()
    const target = (this.target = new THREE.WebGLRenderTarget(WIDE * FIGURES, TALL, { samples: 4, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 2 }))
    const into = <T>(work: () => T): T => {
      const before = renderer.getRenderTarget(), colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha()
      renderer.setRenderTarget(target)
      renderer.setClearColor(0, 0)
      try { return work() } finally {
        renderer.setRenderTarget(before)
        renderer.setClearColor(colour, alpha)
      }
    }
    await into(() => renderer.compileAsync(scene, camera))
    into(() => { renderer.clear(); renderer.render(scene, camera) })
    this.sheet.value.dispose()
    this.sheet.value = target.texture
    material.dispose()
    even.dispose()
    troupe.group.traverse((object) => { if (object instanceof THREE.Mesh) (object.geometry as THREE.BufferGeometry).dispose() })
  }
  dispose(): void {
    this.sheet.value.dispose()
    this.target?.dispose()
  }
}
