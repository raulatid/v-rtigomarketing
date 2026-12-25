/**
 * The last picture of the scene one leaves, over the first ones of the scene one comes to, and growing as what one flies at grows. At the change both have it
 * in the same place and of the same size (`lookout.ts`), so the one melts into the other in full flight and there is nothing to be seen of it.
 */
import * as THREE from 'three'

export class Veil {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly uPicture: { value: THREE.Texture | null } = { value: null }
  private readonly uMuch = { value: 0 }
  private readonly uGrown = { value: 1 }
  private picture: THREE.FramebufferTexture | null = null
  private far = 1

  constructor() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { uPicture: this.uPicture, uMuch: this.uMuch, uGrown: this.uGrown },
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      // It comes from the canvas, so its colours are already those of a screen.
      fragmentShader: /* glsl */ `
uniform sampler2D uPicture;
uniform float uMuch;
uniform float uGrown;
varying vec2 vAt;
void main() {
  vec2 at = vAt / uGrown, left = 1.0 - abs(at);
  // On the way back it gets smaller than the screen: the more it does, the softer its edges.
  float edge = smoothstep(0.0, max(0.001, 2.0 / uGrown - 2.0), min(left.x, left.y));
  gl_FragColor = vec4(texture2D(uPicture, at * 0.5 + 0.5).rgb, uMuch * edge);
}`,
      transparent: true, depthTest: false, depthWrite: false,
    }))
    this.mesh.name = 'veil'
    this.mesh.frustumCulled = false
    // Under the snow that goes by.
    this.mesh.renderOrder = 97
    this.mesh.visible = false
  }

  get taken(): boolean { return this.picture !== null }
  /** Copies what has just been drawn. `far`: metres from the eye to what is in the middle of it. */
  take(renderer: THREE.WebGLRenderer, far: number): void {
    const { width, height } = renderer.domElement, { picture } = this
    if (!picture || picture.image.width !== width || picture.image.height !== height) {
      this.drop()
      this.picture = Object.assign(new THREE.FramebufferTexture(width, height), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
      this.uPicture.value = this.picture
    }
    renderer.copyFramebufferToTexture(this.picture!)
    this.far = far
  }
  /** `much` of it over what there is, from one to nothing, with the eye `far` from the same thing. */
  show(much: number, far: number): void {
    this.uMuch.value = much
    this.uGrown.value = this.far / Math.max(far, 1e-3)
    this.mesh.visible = this.taken && much > 0.003
  }
  /** It is as large as the canvas: it is kept for no longer than it is seen. */
  drop(): void {
    this.mesh.visible = false
    this.uPicture.value = null
    this.picture?.dispose()
    this.picture = null
  }
  dispose(): void {
    this.drop()
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
