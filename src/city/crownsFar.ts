/**
 * The trees that are too far to be worth their leaves: a card each, with a picture of the very tree that stands there when
 * one comes closer. The pictures are taken once, from all round and from four heights, behind the curtain of the first
 * frame; the light is not in them, only the shade of the leaves on one another.
 */
import * as THREE from 'three'
import type { Grown } from './crownsGrow'
import { CROWN_FRAGMENT, CROWN_VERTEX, CUT_FRAGMENT, CUT_VERTEX, FAR_FRAGMENT, FAR_VERTEX, ROUND, STOREYS } from './crownsShader'
import { programsOf } from './shaders'
import { atOnce, type Turns } from './turns'

const PICTURES = ROUND * STOREYS
type Uniforms = Record<string, THREE.IUniform>

/** What the shaders have to know of every kind. */
export const kindsOf = (grown: readonly Grown[]): Uniforms => ({
  uCard: { value: grown.map(({ card }) => card) },
  uBox: { value: grown.map(({ box, crowned }) => new THREE.Vector4(...box, crowned ? 1 : 0)) },
  uModel: { value: grown.map(({ radius, height }) => new THREE.Vector2(1 / radius, 1 / height)) },
  uCore: { value: grown.map(({ core }) => new THREE.Vector3(...core)) },
})

/** The card of a tree, with its middle cut out of it: eight corners round it, and eight round the middle. */
export function card(): { rim: THREE.BufferGeometry; middle: THREE.BufferGeometry } {
  const corners: number[] = [], rim: number[] = [], middle: number[] = []
  // Nothing of a tree is ever in the corners of its picture, and least of all in the lower ones.
  const outline = [[1, -0.35], [1, 0.62], [0.72, 1], [-0.72, 1], [-1, 0.62], [-1, -0.35], [-0.55, -1], [0.55, -1]] as const
  outline.forEach(([x, y], i) => {
    const next = (i + 1) % 8
    corners.push(x, y, 0, x, y, 1)
    rim.push(i * 2, next * 2, i * 2 + 1, i * 2 + 1, next * 2, next * 2 + 1)
    if (i > 1) middle.push(1, i * 2 - 1, i * 2 + 1)
  })
  const position = new THREE.Float32BufferAttribute(corners, 3)
  return { rim: new THREE.BufferGeometry().setAttribute('position', position).setIndex(rim), middle: new THREE.BufferGeometry().setAttribute('position', position).setIndex(middle) }
}

/** `opaque`: how the cards are cut, by the samples of each pixel. */
export function farMaterial(grown: readonly Grown[], uniforms: Uniforms, small: boolean, opaque: THREE.ShaderMaterialParameters): { material: THREE.ShaderMaterial; solid: THREE.ShaderMaterial; ask: (renderer: THREE.WebGLRenderer) => void; written: (renderer: THREE.WebGLRenderer) => boolean; developing: (renderer: THREE.WebGLRenderer) => Turns<void>; develop: (renderer: THREE.WebGLRenderer) => void } {
  const side = small ? 96 : 160
  const album = new THREE.WebGLArrayRenderTarget(side, side, PICTURES * grown.length, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })
  const material = new THREE.ShaderMaterial({ ...opaque, vertexShader: FAR_VERTEX, fragmentShader: FAR_FRAGMENT })
  const solid = new THREE.ShaderMaterial({ vertexShader: FAR_VERTEX, fragmentShader: FAR_FRAGMENT, defines: { SOLID: '' } })
  material.uniforms = solid.uniforms = { ...uniforms, uPictures: { value: album.texture } }
  material.addEventListener('dispose', () => album.dispose())

  /** What the pictures are taken with, until they are. */
  const studio = () => {
    const atlas = new THREE.WebGLRenderTarget(side * 2 * ROUND, side * 2 * STOREYS, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    const bake = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: CROWN_VERTEX, fragmentShader: CROWN_FRAGMENT, defines: { BAKE: '' } })
    const box = { value: new THREE.Vector4() }, size = { value: new THREE.Vector3() }, frame = { value: 0 }
    bake.uniforms = { ...uniforms, uBox: box, uSize: size }
    const cut = new THREE.ShaderMaterial({ vertexShader: CUT_VERTEX, fragmentShader: CUT_FRAGMENT, uniforms: { uAtlas: { value: atlas.texture }, uFrame: frame }, depthTest: false, depthWrite: false })
    const sitter = new THREE.InstancedBufferGeometry(), stage = new THREE.Mesh(sitter, bake), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cut), eye = new THREE.Camera()
    stage.frustumCulled = sheet.frustumCulled = false
    sitter.instanceCount = PICTURES
    return { atlas, bake, box, size, frame, cut, sitter, stage, sheet, eye }
  }
  let taken = false, open: ReturnType<typeof studio> | null = null
  /** Has its shaders written, for whoever has something else to do meanwhile. */
  const ask = (renderer: THREE.WebGLRenderer): void => {
    open ??= studio()
    const before = renderer.getRenderTarget(), mapping = renderer.toneMapping
    renderer.toneMapping = THREE.NoToneMapping
    for (const [one, target] of [[open.stage, open.atlas], [open.sheet, album]] as const) {
      renderer.setRenderTarget(target)
      renderer.compile(one, open.eye)
    }
    renderer.toneMapping = mapping
    renderer.setRenderTarget(before)
  }
  /** Whether they are. A card that has been lost says yes to everything, and so it does of one that came out wrong. */
  const written = (renderer: THREE.WebGLRenderer): boolean => !open || [open.stage, open.sheet].every((one) => programsOf(renderer, one).every((program) => !program || program.isReady()))
  /** A kind at a time, with the card free for others in between. */
  const developing = function* (renderer: THREE.WebGLRenderer): Turns<void> {
    if (taken) return
    taken = true
    const { atlas, bake, box, size, frame, cut, sitter, stage, sheet, eye } = open ?? studio()
    open = null
    for (const [kind, { near, radius, height, box: [half, low, high], crowned }] of grown.entries()) {
      // This may well be in the middle of another picture: everything is left as it was.
      const before = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), mapping = renderer.toneMapping
      renderer.toneMapping = THREE.NoToneMapping
      renderer.setClearColor(0, 0)
      sitter.index = near.index
      for (const name of Object.keys(near.attributes)) sitter.setAttribute(name, near.getAttribute(name))
      box.value.set(half, low, high, crowned ? 1 : 0)
      size.value.set(radius, height, kind)
      renderer.setRenderTarget(atlas)
      renderer.state.buffers.depth.setMask(true)
      renderer.clear()
      renderer.render(stage, eye)
      for (let i = 0; i < PICTURES; i += 1) {
        frame.value = i
        if (kind === grown.length - 1 && i === PICTURES - 1) album.texture.generateMipmaps = true
        renderer.setRenderTarget(album, kind * PICTURES + i)
        renderer.render(sheet, eye)
      }
      renderer.setClearColor(clear, alpha)
      renderer.toneMapping = mapping
      renderer.setRenderTarget(before)
      yield
    }
    atlas.dispose()
    bake.dispose()
    cut.dispose()
    sheet.geometry.dispose()
  }
  /** All of them at once, for whoever is about to draw one. */
  const develop = (renderer: THREE.WebGLRenderer): void => { if (!taken) atOnce(developing(renderer)) }
  return { material, solid, ask, written, developing, develop }
}
